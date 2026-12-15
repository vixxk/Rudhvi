import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  getOperationalPujaBooking,
  getProductOrderShipping,
  updateOperationalPujaBookingStatus,
  updateProductShippingStatus,
  reconcileAdminPayment,
  issueAdminPaymentRefund,
} from '../api/client';
import { uploadMediaToS3 } from '../utils/s3';
import {
  downloadPackingSlipPdf,
  normalizePackingSlipOrder,
  printPackingSlip,
} from '../utils/packingSlip';
import { FormViewSkeleton } from './common/Skeleton';
import { AdminVideoPreviewModal } from './common/AdminVideoPreview';
import { useSearchFocusTarget } from '../utils/searchFocus';

export const OrdersWorkflowView: React.FC = () => {
  const location = useLocation();
  const { focusId, focusSubType, focusTs } = useSearchFocusTarget();
  const selectedOrderFromNav = (location.state as any)?.order;
  const resolvedWorkflowType =
    selectedOrderFromNav?.workflowType ||
    (focusSubType === 'product' || focusSubType === 'chadhava' || focusSubType === 'puja'
      ? focusSubType
      : '');

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeWorkflow, setActiveWorkflow] = useState<'puja' | 'chadhava' | 'product'>(
    resolvedWorkflowType === 'product'
      ? 'product'
      : resolvedWorkflowType === 'chadhava'
      ? 'chadhava'
      : 'puja'
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isUploadingProof, setIsUploadingProof] = useState<boolean>(false);
  const [uploadedProofUrl, setUploadedProofUrl] = useState<string>('');
  const [previewProofVideo, setPreviewProofVideo] = useState<{ url: string; title?: string } | null>(null);
  const proofInputRef = useRef<HTMLInputElement | null>(null);

  const isImageAssetUrl = (url: string) => {
    const clean = String(url || '').split('?')[0].toLowerCase();
    return /\.(jpg|jpeg|png|webp|gif|heic)$/.test(clean) || clean.startsWith('data:image/');
  };

  const isVideoAssetUrl = (url: string) => {
    const clean = String(url || '').split('?')[0].toLowerCase();
    return /\.(mp4|mov|webm|m4v|mkv|avi)$/.test(clean) || clean.startsWith('data:video/');
  };

  // Puja Booking State (populated strictly from database)
  const [pujaBooking, setPujaBooking] = useState<any>(null);

  // Product Order State (populated strictly from database)
  const [productOrder, setProductOrder] = useState<any>(null);

  const [selectedCourier, setSelectedCourier] = useState<string>('');
  const [enteredAwb, setEnteredAwb] = useState<string>('');
  const [enteredTrackingLink, setEnteredTrackingLink] = useState<string>('');
  const [fulfilmentStep, setFulfilmentStep] = useState<number>(3);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
  const [showPackingSlipModal, setShowPackingSlipModal] = useState<boolean>(false);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);

  const handleWorkflowReconcile = async (paymentOrderId: string, scope: 'puja' | 'product') => {
    if (!paymentOrderId) return;
    try {
      setIsUpdatingStatus(true);
      const res = await reconcileAdminPayment(paymentOrderId);
      setToastMessage(
        res?.success
          ? `Payment ${paymentOrderId} reconciled (${res?.data?.payment?.status || 'Synced'})`
          : res?.message || 'Reconciliation failed'
      );
      if (scope === 'puja') {
        const fresh = await getOperationalPujaBooking(pujaBooking?._id || undefined, pujaBooking?.moduleType).catch(() => null);
        if (fresh?.data) setPujaBooking(fresh.data);
      } else {
        const fresh = await getProductOrderShipping(productOrder?.orderId || selectedOrderFromNav?.id).catch(() => null);
        if (fresh?.data) setProductOrder(fresh.data);
      }
    } catch (err: any) {
      setToastMessage(err?.message || 'Reconciliation failed');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleWorkflowRefund = (paymentOrderId: string, maxAmount: number, scope: 'puja' | 'product') => {
    if (!paymentOrderId || maxAmount <= 0) return;
    setConfirmModal({
      title: 'Issue Full Refund',
      message: `Issue refund of ₹${maxAmount.toLocaleString('en-IN')} for Cashfree order ${paymentOrderId}? This will also cancel the booking/order.`,
      confirmLabel: `Refund ₹${maxAmount.toLocaleString('en-IN')}`,
      onConfirm: async () => {
        setConfirmModal(null);
        try {
          setIsUpdatingStatus(true);
          const res = await issueAdminPaymentRefund(paymentOrderId, {
            amount: maxAmount,
            reason: `Admin refund from ${scope} workflow`,
            refundTo: 'gateway',
          });
          setToastMessage(res?.success ? `Refund of ₹${maxAmount} initiated` : res?.message || 'Refund failed');
          if (scope === 'puja') {
            const fresh = await getOperationalPujaBooking(pujaBooking?._id || undefined, pujaBooking?.moduleType).catch(() => null);
            if (fresh?.data) setPujaBooking(fresh.data);
          } else {
            const fresh = await getProductOrderShipping(productOrder?.orderId || selectedOrderFromNav?.id).catch(() => null);
            if (fresh?.data) setProductOrder(fresh.data);
          }
        } catch (err: any) {
          setToastMessage(err?.message || 'Refund failed');
        } finally {
          setIsUpdatingStatus(false);
        }
      },
    });
  };

  const formatAuditNow = () =>
    new Date().toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });

  const executeProductAction = async (opts: {
    status?: string;
    step?: number;
    isTrackingAlert?: boolean;
    isTrackingSave?: boolean;
    toastText: string;
    auditTitle: string;
  }) => {
    try {
      setIsUpdatingStatus(true);
      const targetId = productOrder.orderId || selectedOrderFromNav?.id;
      await updateProductShippingStatus({
        orderId: targetId,
        status: opts.status,
        awbTracking: enteredAwb,
        courierPartner: selectedCourier,
        trackingLink: enteredTrackingLink,
        isTrackingAlert: opts.isTrackingAlert,
        isTrackingSave: opts.isTrackingSave,
      });
      const res = await getProductOrderShipping(targetId).catch(() => null);
      if (res?.data) {
        setProductOrder((prev: any) => ({ ...prev, ...res.data }));
      } else {
        setProductOrder((prev: any) => ({
          ...prev,
          ...(opts.status && !opts.isTrackingSave
            ? { status: opts.status === 'Delivered' ? 'Delivered' : `Paid • ${opts.status}` }
            : {}),
          awb: enteredAwb,
          courier: selectedCourier,
          trackingLink: enteredTrackingLink,
          auditActivity: [
            ...(Array.isArray(prev.auditActivity) ? prev.auditActivity : []),
            { title: opts.auditTitle, time: formatAuditNow() },
          ],
        }));
      }
      if (opts.step !== undefined) {
        setFulfilmentStep(opts.step);
      }
      showToast(opts.toastText);
    } catch (err: any) {
      showToast(`✕ ${err?.message || 'Failed to update order'}`);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const executeBookingAction = async (opts: {
    status?: string;
    fulfilmentStatus?: string;
    currentStep?: number;
    isTrackingSave?: boolean;
    isTrackingAlert?: boolean;
    toastText: string;
  }) => {
    if (!pujaBooking?.rawId) return;
    try {
      setIsUpdatingStatus(true);
      await updateOperationalPujaBookingStatus({
        bookingId: pujaBooking.rawId,
        status: opts.status,
        fulfilmentStatus: opts.fulfilmentStatus,
        currentStep: opts.currentStep,
        ...(opts.isTrackingSave || opts.isTrackingAlert
          ? {
              courierPartner: selectedCourier,
              awbTracking: enteredAwb,
              trackingLink: enteredTrackingLink,
              isTrackingSave: opts.isTrackingSave,
              isTrackingAlert: opts.isTrackingAlert,
            }
          : {}),
      });
      const targetModule = pujaBooking.moduleType === 'chadhava' ? 'chadhava' : 'puja';
      const fresh = await getOperationalPujaBooking(pujaBooking.rawId, targetModule).catch(() => null);
      if (fresh?.data?.rawId) {
        setPujaBooking(fresh.data);
      }
      showToast(opts.toastText);
    } catch (err: any) {
      showToast(`✕ ${err?.message || 'Failed to update status.'}`);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleProofFileUpload = async (file: File) => {
    if (!pujaBooking?.rawId) return;
    const isImg = file.type.startsWith('image/') || isImageAssetUrl(file.name);
    const folderPrefix = pujaBooking.moduleType === 'chadhava' ? 'chadhava-proofs' : 'puja-proofs';
    try {
      setIsUploadingProof(true);
      const uploaded = await uploadMediaToS3(file, `${folderPrefix}/${isImg ? 'images' : 'videos'}`);
      await updateOperationalPujaBookingStatus({
        bookingId: pujaBooking.rawId,
        ...(isImg ? { proofImageUrl: uploaded.url } : { proofVideoUrl: uploaded.url }),
      });
      if (!isImg) setUploadedProofUrl(uploaded.url);
      setPujaBooking((prev: any) =>
        prev
          ? {
              ...prev,
              ...(isImg ? { proofImageUrl: uploaded.url } : { proofVideoUrl: uploaded.url }),
            }
          : prev
      );
      const fresh = await getOperationalPujaBooking(
        pujaBooking.rawId,
        pujaBooking.moduleType === 'chadhava' ? 'chadhava' : 'puja'
      ).catch(() => null);
      if (fresh?.data?.rawId) {
        setPujaBooking(fresh.data);
      }
      showToast(`✓ Proof ${isImg ? 'photo' : 'video'} uploaded & devotee notified: ${uploaded.name}`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to upload proof media to AWS S3.');
    } finally {
      setIsUploadingProof(false);
      if (proofInputRef.current) proofInputRef.current.value = '';
    }
  };

  useEffect(() => {
    let cancelled = false;
    async function loadWorkflows() {
      try {
        setIsLoading(true);
        const targetId = selectedOrderFromNav?.rawId || selectedOrderFromNav?.id || focusId || undefined;
        const targetMod: 'puja' | 'chadhava' | undefined =
          resolvedWorkflowType === 'chadhava'
            ? 'chadhava'
            : resolvedWorkflowType === 'puja'
            ? 'puja'
            : undefined;
        if (resolvedWorkflowType === 'product' || resolvedWorkflowType === 'chadhava' || resolvedWorkflowType === 'puja') {
          setActiveWorkflow(resolvedWorkflowType);
        }
        const [pujaRes, prodRes] = await Promise.all([
          resolvedWorkflowType !== 'product'
            ? getOperationalPujaBooking(targetId, targetMod).catch(() => null)
            : Promise.resolve(null),
          resolvedWorkflowType === 'product' || (!selectedOrderFromNav && !focusId)
            ? getProductOrderShipping(resolvedWorkflowType === 'product' ? targetId : undefined).catch(() => null)
            : Promise.resolve(null),
        ]);
        if (cancelled) return;
        if (pujaRes?.data && pujaRes.data.rawId) {
          setPujaBooking(pujaRes.data);
          if (resolvedWorkflowType !== 'product') {
            setSelectedCourier(pujaRes.data.courierPartner || '');
            setEnteredAwb(pujaRes.data.awbTracking || '');
            setEnteredTrackingLink(pujaRes.data.trackingLink || '');
            if (!resolvedWorkflowType && pujaRes.data.moduleType === 'chadhava') {
              setActiveWorkflow('chadhava');
            }
          }
        } else {
          setPujaBooking(null);
        }
        if (prodRes?.data) {
          const courierVal = prodRes.data.courier || prodRes.data.customerDetails?.courierPartner || '';
          const awbVal = prodRes.data.awb || prodRes.data.customerDetails?.awbTracking || '';
          const linkVal = prodRes.data.trackingLink || prodRes.data.customerDetails?.trackingLink || '';
          setSelectedCourier(courierVal);
          setEnteredAwb(awbVal);
          setEnteredTrackingLink(linkVal);
          const step = prodRes.data.status?.includes('Delivered') ? 5 : prodRes.data.status?.includes('Shipped') ? 4 : prodRes.data.status?.includes('Packing') ? 3 : 2;
          setFulfilmentStep(step);
          setProductOrder({
            ...prodRes.data,
            product: {
              ...(prodRes.data.product || {}),
              qty: prodRes.data.product?.qty || prodRes.data.product?.quantity || 1,
            },
            customer:
              typeof prodRes.data.customer === 'string'
                ? prodRes.data.customer
                : prodRes.data.customer?.name || 'Devotee',
            contact:
              typeof prodRes.data.contact === 'string'
                ? prodRes.data.contact
                : prodRes.data.customer?.contact || '—',
            address:
              typeof prodRes.data.address === 'string'
                ? prodRes.data.address
                : prodRes.data.customer?.shippingAddress || '—',
            awb: awbVal,
            courier: courierVal,
            payments: {
              ...(prodRes.data.payments || {}),
              subtotal: prodRes.data.payments?.subtotal || prodRes.data.payments?.orderSubtotal || '₹0',
              discount: prodRes.data.payments?.discount || prodRes.data.payments?.shippingDiscount || '- ₹0',
              shipping: prodRes.data.payments?.shipping || '₹0',
              totalPaid: prodRes.data.payments?.totalPaid || '₹0',
            },
          });
        } else {
          setProductOrder(null);
        }
      } catch (err) {
        console.warn('Workflow API offline fallback:', err);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
          if (focusId) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }
      }
    }
    loadWorkflows();
    return () => {
      cancelled = true;
    };
  }, [selectedOrderFromNav?.rawId, selectedOrderFromNav?.id, resolvedWorkflowType, focusId, focusTs]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const getPackingSlipOverrides = () => ({
    courier: selectedCourier,
    awb: enteredAwb,
    trackingLink: enteredTrackingLink,
  });

  const handleDownloadPackingSlip = () => {
    if (!productOrder) return;
    try {
      const filename = downloadPackingSlipPdf(productOrder, getPackingSlipOverrides());
      showToast(`✓ Packing slip PDF downloaded (${filename}).`);
    } catch (err: any) {
      showToast(`✕ ${err?.message || 'Failed to generate packing slip PDF.'}`);
    }
  };

  const handlePrintPackingSlip = () => {
    if (!productOrder) return;
    try {
      printPackingSlip(productOrder, getPackingSlipOverrides());
      showToast('✓ Packing slip opened for printing / Save as PDF.');
    } catch (err: any) {
      showToast(`✕ ${err?.message || 'Failed to print packing slip.'}`);
    }
  };

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <FormViewSkeleton sections={2} />
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      {toastMessage && (
        <div className="admin-toast-banner">
          <span className="toast-text">{toastMessage.replace(/^[✓✕✔✖⚠️]\s*/, '')}</span>
        </div>
      )}

      {/* ================= VIEW 1: PUJA BOOKING WORKFLOW ================= */}
      {activeWorkflow === 'puja' && (
        !pujaBooking ? (
          <div className="dashboard-card" style={{ padding: '3rem', textAlign: 'center', color: '#64748B' }}>
            No online puja bookings found in the database yet.
          </div>
        ) : (
        <>
          <div className="view-title-header">
            <div>
              <h1 className="view-main-title">Puja Booking — Operational Workflow</h1>
              <p className="view-main-subtitle">
                Sankalp, add-on choices, payment verification and fulfilment in one record.
              </p>
            </div>
          </div>

          <div className="puja-two-column-grid">
            {/* Left Column */}
            <div className="grid-column">
              <div className="dashboard-card">
                <div className="card-top-header">
                  <h2 className="card-heading">Booking {pujaBooking.bookingId}</h2>
                  <span
                    className="status-pill"
                    style={{
                      backgroundColor:
                        pujaBooking?.status?.toLowerCase().includes('completed') ||
                        pujaBooking?.payment?.orderStatus?.toLowerCase() === 'completed'
                          ? '#DCFCE7'
                          : '#EFF6FF',
                      color:
                        pujaBooking?.status?.toLowerCase().includes('completed') ||
                        pujaBooking?.payment?.orderStatus?.toLowerCase() === 'completed'
                          ? '#166534'
                          : '#1D4ED8',
                      fontWeight: 600,
                    }}
                  >
                    {pujaBooking.status}
                  </span>
                </div>

                {/* 3-Step Stepper */}
                <div className="stepper-pills-bar" style={{ margin: '0.75rem 0 1.25rem 0' }}>
                  <div className="stepper-pill completed">
                    <span className="pill-check-icon">✓</span>
                    <span className="pill-label">Cart</span>
                  </div>
                  <div className="stepper-pill completed">
                    <span className="pill-check-icon">✓</span>
                    <span className="pill-label">Gateway Verified</span>
                  </div>
                  <div className={`stepper-pill ${pujaBooking.currentStep >= 4 || pujaBooking.status === 'completed' ? 'completed' : 'current'}`}>
                    <span className={pujaBooking.currentStep >= 4 || pujaBooking.status === 'completed' ? 'pill-check-icon' : 'pill-number-icon'}>
                      {pujaBooking.currentStep >= 4 || pujaBooking.status === 'completed' ? '✓' : '3'}
                    </span>
                    <span className="pill-label">Puja Complete</span>
                  </div>
                </div>

                {/* Fields */}
                <div className="form-fields-grid" style={{ marginBottom: '1rem' }}>
                  <div className="field-group">
                    <label className="field-label-text">Customer</label>
                    <div className="field-value-box">{pujaBooking.customer}</div>
                  </div>
                  <div className="field-group">
                    <label className="field-label-text">Puja & slot</label>
                    <div className="field-value-box">{pujaBooking.pujaAndSlot}</div>
                  </div>
                  <div className="field-group">
                    <label className="field-label-text">Devotee type</label>
                    <div className="field-value-box">{pujaBooking.devoteeType}</div>
                  </div>
                </div>

                {/* Sankalp Box */}
                <div className="field-group" style={{ marginBottom: '1.25rem' }}>
                  <label className="field-label-text">Sankalp / devotee details</label>
                  <div className="field-value-box" style={{ minHeight: '65px', lineHeight: '1.45' }}>
                    {String(pujaBooking.sankalpDetails || '')
                      .replace(/^Devotee\(s\):\s*/i, '')
                      .trim() || 'No devotee details provided.'}
                  </div>
                </div>

                {/* Billing Table */}
                <div className="table-responsive-wrapper">
                  <table className="admin-data-table">
                    <thead>
                      <tr>
                        <th>BILLING ITEM</th>
                        <th>QTY</th>
                        <th style={{ textAlign: 'right' }}>VALUE</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(pujaBooking?.billing?.items || []).map((item: any, i: number) => (
                        <tr key={i}>
                          <td className="font-semibold text-dark">{item.name}</td>
                          <td className="text-muted">{item.qty || '—'}</td>
                          <td className="font-semibold text-dark" style={{ textAlign: 'right' }}>
                            {item.value}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td className="font-bold text-dark" style={{ paddingTop: '1rem' }}>Grand total</td>
                        <td />
                        <td className="font-bold text-dark" style={{ textAlign: 'right', paddingTop: '1rem', fontSize: '1rem' }}>
                          {pujaBooking?.billing?.grandTotal || '₹1,378'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            {/* Right Column: Payment & execution controls */}
            <div className="grid-column">
              <div className="dashboard-card">
                <div className="card-top-header">
                  <h2 className="card-heading">Payment & execution controls</h2>
                  <span className="card-tag gold">AUDITABLE STATUS</span>
                </div>

                {/* Rows */}
                <div className="control-rows-container" style={{ marginTop: '0.5rem' }}>
                  <div className="control-row">
                    <span className="control-label">Gateway reference</span>
                    <span className="font-mono text-dark">{pujaBooking?.payment?.gatewayRef || '—'}</span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Payment status &amp; mode</span>
                    <span className="text-dark font-medium">
                      {pujaBooking?.payment?.paymentStatus || 'Paid'} • {pujaBooking?.payment?.paymentMethod || 'Online'}
                      {Number(pujaBooking?.payment?.walletPaidAmount || 0) > 0
                        ? ` (W: ₹${pujaBooking.payment.walletPaidAmount} / GW: ₹${pujaBooking.payment.gatewayPaidAmount || 0})`
                        : ''}
                    </span>
                  </div>
                  {Number(pujaBooking?.payment?.refundedAmount || 0) > 0 && (
                    <div className="control-row">
                      <span className="control-label">Refunded</span>
                      <span className="font-semibold" style={{ color: '#DC2626' }}>
                        ₹{Number(pujaBooking.payment.refundedAmount).toLocaleString('en-IN')} ({pujaBooking.payment.refundStatus || 'PARTIAL'})
                      </span>
                    </div>
                  )}
                  {pujaBooking?.payment?.paymentOrderId && (
                    <div className="control-row" style={{ gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button
                        className="secondary-outline-btn"
                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                        disabled={isUpdatingStatus}
                        onClick={() => handleWorkflowReconcile(pujaBooking.payment.paymentOrderId, 'puja')}
                      >
                        Reconcile
                      </button>
                      {pujaBooking?.payment?.paymentStatus !== 'Refunded' && (
                        <button
                          className="secondary-outline-btn"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem', borderColor: '#DC2626', color: '#DC2626' }}
                          disabled={isUpdatingStatus}
                          onClick={() =>
                            handleWorkflowRefund(
                              pujaBooking.payment.paymentOrderId,
                              Math.max(
                                0,
                                Number(
                                  pujaBooking.payment.walletPaidAmount || 0
                                ) +
                                  Number(pujaBooking.payment.gatewayPaidAmount || 0) -
                                  Number(pujaBooking.payment.refundedAmount || 0)
                              ) || Number(String(pujaBooking?.billing?.grandTotal || '0').replace(/[^0-9]/g, '')),
                              'puja'
                            )
                          }
                        >
                          Issue Refund
                        </button>
                      )}
                    </div>
                  )}
                  <div className="control-row">
                    <span className="control-label">Payment time</span>
                    <span className="text-dark font-medium">{pujaBooking?.payment?.paymentTime || '—'}</span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Order status</span>
                    <span
                      className="status-pill"
                      style={{
                        backgroundColor:
                          pujaBooking?.status?.toLowerCase().includes('completed') ||
                          pujaBooking?.payment?.orderStatus?.toLowerCase() === 'completed'
                            ? '#DCFCE7'
                            : '#EFF6FF',
                        color:
                          pujaBooking?.status?.toLowerCase().includes('completed') ||
                          pujaBooking?.payment?.orderStatus?.toLowerCase() === 'completed'
                            ? '#166534'
                            : '#1D4ED8',
                        fontWeight: 600,
                      }}
                    >
                      {pujaBooking?.payment?.orderStatus || 'Confirmed'}
                    </span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Prasad shipping</span>
                    <span className="status-pill status-review">
                      {pujaBooking?.payment?.prasadShipping || '—'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '1.25rem' }}>
                  {(() => {
                    const isCompleted =
                      Boolean(pujaBooking?.status?.toLowerCase().includes('completed')) ||
                      pujaBooking?.payment?.orderStatus?.toLowerCase() === 'completed' ||
                      (typeof pujaBooking?.currentStep === 'number' && pujaBooking.currentStep >= 4);

                    return (
                      <button
                        className={isCompleted ? 'secondary-outline-btn' : 'primary-publish-btn'}
                        style={{
                          width: '100%',
                          padding: '0.65rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                          transition: 'all 0.15s ease-in-out',
                          ...(isCompleted
                            ? {
                                backgroundColor: '#F0FDF4',
                                color: '#15803D',
                                borderColor: '#86EFAC',
                              }
                            : {}),
                        }}
                        onClick={async () => {
                          try {
                            const willBeCompleted = !isCompleted;
                            const newStatus = willBeCompleted ? 'completed' : 'confirmed';
                            const newStep = willBeCompleted ? 4 : 2;
                            await updateOperationalPujaBookingStatus({
                              bookingId: pujaBooking.rawId,
                              status: newStatus,
                              currentStep: newStep,
                            });
                            setPujaBooking({
                              ...pujaBooking,
                              currentStep: newStep,
                              status: willBeCompleted ? 'Paid • Completed' : 'Paid • Confirmed',
                              payment: {
                                ...pujaBooking.payment,
                                orderStatus: willBeCompleted ? 'Completed' : 'Confirmed',
                              },
                            });
                            showToast(
                              willBeCompleted
                                ? 'Puja marked completed. Devotee video download link unlocked.'
                                : 'Puja status reverted to Confirmed / In Progress.'
                            );
                          } catch (err: any) {
                            showToast(err?.message || 'Failed to update puja status.');
                          }
                        }}
                        title={isCompleted ? 'Click to mark as incomplete / in progress' : 'Click to mark as completed'}
                      >
                        {isCompleted ? '✓ Completed (Click to Undo)' : 'Mark Puja Completed'}
                      </button>
                    );
                  })()}
                  <input
                    ref={proofInputRef}
                    type="file"
                    accept="image/*,video/*"
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) await handleProofFileUpload(file);
                    }}
                  />
                  <button
                    className="secondary-outline-btn"
                    style={{ width: '100%', padding: '0.6rem' }}
                    disabled={isUploadingProof}
                    onClick={() => proofInputRef.current?.click()}
                  >
                    {isUploadingProof ? 'Uploading to AWS S3...' : 'Upload Proof Photo / Video'}
                  </button>
                  {(() => {
                    const imgUrl = pujaBooking?.proofImageUrl || (uploadedProofUrl && isImageAssetUrl(uploadedProofUrl) ? uploadedProofUrl : '');
                    const rawVidUrl = pujaBooking?.proofVideoUrl || (uploadedProofUrl && !isImageAssetUrl(uploadedProofUrl) ? uploadedProofUrl : '');
                    const vidIsActuallyImg = Boolean(rawVidUrl && isImageAssetUrl(rawVidUrl));
                    const effectiveImg = imgUrl || (vidIsActuallyImg ? rawVidUrl : '');
                    const effectiveVid = vidIsActuallyImg ? '' : rawVidUrl;

                    if (!effectiveImg && !effectiveVid) return null;
                    return (
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem', marginTop: '0.2rem' }}>
                        {effectiveImg && (
                          <div style={{ border: '1px solid #E5E7EB', borderRadius: '8px', padding: '0.5rem', background: '#FAF8F5' }}>
                            <img
                              src={effectiveImg}
                              alt="Proof"
                              style={{ width: '100%', maxHeight: '140px', objectFit: 'cover', borderRadius: '6px' }}
                            />
                            <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.35rem', fontSize: '0.78rem' }}>
                              <a href={effectiveImg} target="_blank" rel="noreferrer" style={{ color: '#B45309', textDecoration: 'underline' }}>
                                View uploaded proof image
                              </a>
                            </div>
                          </div>
                        )}
                        {effectiveVid && (
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', alignItems: 'center' }}>
                            {isVideoAssetUrl(effectiveVid) || !vidIsActuallyImg ? (
                              <button
                                type="button"
                                className="secondary-outline-btn"
                                style={{ width: '100%', padding: '0.42rem 0.65rem' }}
                                onClick={() =>
                                  setPreviewProofVideo({
                                    url: effectiveVid,
                                    title: pujaBooking?.pujaTitle || 'Pooja Proof Video',
                                  })
                                }
                              >
                                ▶ Play Proof Video
                              </button>
                            ) : null}
                            <a
                              href={effectiveVid}
                              target="_blank"
                              rel="noreferrer"
                              style={{ fontSize: '0.78rem', color: '#B45309', textDecoration: 'underline', textAlign: 'center' }}
                            >
                              View uploaded S3 proof video
                            </a>
                          </div>
                        )}
                      </div>
                    );
                  })()}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(pujaBooking?.sentOnWhatsapp)}
                    className="secondary-outline-btn"
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      ...(pujaBooking?.sentOnWhatsapp
                        ? { backgroundColor: '#F0FDF4', borderColor: '#86EFAC', color: '#15803D' }
                        : {}),
                    }}
                    onClick={async () => {
                      const nextValue = !pujaBooking?.sentOnWhatsapp;
                      try {
                        await updateOperationalPujaBookingStatus({
                          bookingId: pujaBooking.rawId,
                          sentOnWhatsapp: nextValue,
                        });
                        setPujaBooking((prev: any) => ({
                          ...prev,
                          sentOnWhatsapp: nextValue,
                          sentOnWhatsappAt: nextValue ? new Date().toISOString() : null,
                        }));
                        showToast(
                          nextValue
                            ? 'Marked as Sent on WhatsApp.'
                            : 'Unmarked Sent on WhatsApp.'
                        );
                      } catch (err: any) {
                        showToast(err?.message || 'Failed to update WhatsApp status.');
                      }
                    }}
                  >
                    <span>Sent on WhatsApp</span>
                    <span
                      style={{
                        width: '36px',
                        height: '20px',
                        borderRadius: '999px',
                        backgroundColor: pujaBooking?.sentOnWhatsapp ? '#16A34A' : '#CBD5E1',
                        position: 'relative',
                        display: 'inline-block',
                        transition: 'background-color 0.2s ease',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          top: '2px',
                          left: pujaBooking?.sentOnWhatsapp ? '18px' : '2px',
                          width: '16px',
                          height: '16px',
                          borderRadius: '50%',
                          backgroundColor: '#FFFFFF',
                          transition: 'left 0.2s ease',
                        }}
                      />
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
        )
      )}

      {/* ================= VIEW 1B: CHADHAVA FULFILMENT WORKFLOW ================= */}
      {activeWorkflow === 'chadhava' && (
        !pujaBooking ? (
          <div className="dashboard-card" style={{ padding: '3rem', textAlign: 'center', color: '#64748B' }}>
            No Chadhava offerings found in the database yet.
          </div>
        ) : (
        <>
          <div className="view-title-header">
            <div>
              <h1 className="view-main-title">Chadhava Offering — Operational Workflow</h1>
              <p className="view-main-subtitle">
                Confirmed offering → Sankalp chanted → Seva performed → Proof image/video upload → Devotee status notifications.
              </p>
            </div>
          </div>

          <div className="puja-two-column-grid">
            {/* Left Column */}
            <div className="grid-column">
              <div className="dashboard-card">
                <div className="card-top-header">
                  <h2 className="card-heading">Offering {pujaBooking.bookingId}</h2>
                  <span
                    className="status-pill"
                    style={{
                      backgroundColor:
                        pujaBooking?.fulfilmentStatus === 'Completed' ? '#DCFCE7' : '#FEF3C7',
                      color:
                        pujaBooking?.fulfilmentStatus === 'Completed' ? '#166534' : '#92400E',
                      fontWeight: 600,
                    }}
                  >
                    {pujaBooking.status}
                  </span>
                </div>

                {/* Clickable Chadhava Fulfilment Stepper */}
                {(() => {
                  const steps = pujaBooking.requiresShipping
                    ? ['Confirmed', 'Sankalp Chanted', 'Seva Performed', 'Prasad Packing', 'Prasad Shipped', 'Completed']
                    : ['Confirmed', 'Sankalp Chanted', 'Seva Performed', 'Completed'];
                  const currentStatus = pujaBooking.fulfilmentStatus || 'Confirmed';
                  const currentIdx = Math.max(0, steps.indexOf(currentStatus));
                  return (
                    <div className="stepper-pills-bar" style={{ margin: '0.75rem 0 1.25rem 0', flexWrap: 'wrap', gap: '0.4rem' }}>
                      {steps.map((stepLabel, idx) => {
                        const isDone = currentStatus === 'Completed' || idx < currentIdx;
                        const isCurrent = currentStatus !== 'Completed' && idx === currentIdx;
                        return (
                          <div
                            key={stepLabel}
                            className={`stepper-pill ${isDone ? 'completed' : isCurrent ? 'current' : 'text-muted'}`}
                            style={{ cursor: 'pointer' }}
                            onClick={() =>
                              setConfirmModal({
                                title: `Mark Chadhava as ${stepLabel}`,
                                message: `Confirm updating Chadhava ${pujaBooking.bookingId} to "${stepLabel}" and notifying the devotee?`,
                                confirmLabel: `Confirm ${stepLabel}`,
                                onConfirm: () =>
                                  executeBookingAction({
                                    fulfilmentStatus: stepLabel,
                                    currentStep: idx + 1,
                                    toastText: `✓ Status updated: ${stepLabel}. Devotee notified.`,
                                  }),
                              })
                            }
                          >
                            <span className={isDone ? 'pill-check-icon' : 'pill-number-icon'}>
                              {isDone ? '✓' : idx + 1}
                            </span>
                            <span className="pill-label">{stepLabel}</span>
                          </div>
                        );
                      })}
                    </div>
                  );
                })()}

                {/* Fields */}
                <div className="form-fields-grid" style={{ marginBottom: '1rem' }}>
                  <div className="field-group">
                    <label className="field-label-text">Devotee / Contact</label>
                    <div className="field-value-box">{pujaBooking.customer}</div>
                  </div>
                  <div className="field-group">
                    <label className="field-label-text">Temple &amp; offering date</label>
                    <div className="field-value-box">{pujaBooking.pujaAndSlot}</div>
                  </div>
                  <div className="field-group">
                    <label className="field-label-text">Temple location</label>
                    <div className="field-value-box">{pujaBooking?.pujaDetails?.templeLocation || '—'}</div>
                  </div>
                </div>

                {/* Sankalp Details */}
                <div className="field-group" style={{ marginBottom: '1.25rem' }}>
                  <label className="field-label-text">Sankalp / devotee details</label>
                  <div className="field-value-box" style={{ minHeight: '60px', lineHeight: '1.45' }}>
                    {String(pujaBooking.sankalpDetails || '').trim() || 'No devotee details provided.'}
                  </div>
                </div>

                {/* Itemized Chadhava Offerings Billing Table */}
                <div className="table-responsive-wrapper">
                  <table className="admin-data-table">
                    <thead>
                      <tr>
                        <th>CHADHAVA OFFERING</th>
                        <th>QTY</th>
                        <th style={{ textAlign: 'right' }}>AMOUNT</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(pujaBooking?.billing?.items || []).map((item: any, i: number) => (
                        <tr key={i}>
                          <td className="font-semibold text-dark">{item.name}</td>
                          <td className="text-muted">{item.qty || 1}</td>
                          <td className="font-semibold text-dark" style={{ textAlign: 'right' }}>
                            {item.value}
                          </td>
                        </tr>
                      ))}
                      <tr>
                        <td className="font-bold text-dark" style={{ paddingTop: '1rem' }}>Grand total</td>
                        <td />
                        <td className="font-bold text-dark" style={{ textAlign: 'right', paddingTop: '1rem', fontSize: '1rem' }}>
                          {pujaBooking?.billing?.grandTotal || '₹0'}
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>

              {(pujaBooking.requiresShipping || pujaBooking.deliveryAddress || selectedCourier || enteredAwb) && (
                <div className="dashboard-card" style={{ marginTop: '1.25rem' }}>
                  <div className="card-top-header" style={{ marginBottom: '0.85rem' }}>
                    <h2 className="card-heading">Prasad Shipping &amp; Tracking</h2>
                    <button
                      type="button"
                      className="primary-publish-btn"
                      style={{ padding: '0.45rem 1.1rem', fontSize: '0.85rem' }}
                      disabled={isUpdatingStatus}
                      onClick={() =>
                        setConfirmModal({
                          title: 'Save Prasad Tracking & Notify Devotee',
                          message: `Save courier partner (${selectedCourier || '—'}) & tracking ID (${enteredAwb || '—'}) for ${pujaBooking.bookingId} and notify the devotee?`,
                          confirmLabel: 'Save & Notify',
                          onConfirm: () =>
                            executeBookingAction({
                              isTrackingSave: true,
                              toastText: '✓ Prasad tracking saved & devotee notified.',
                            }),
                        })
                      }
                    >
                      Save &amp; Notify
                    </button>
                  </div>
                  {pujaBooking.deliveryAddress ? (
                    <div className="field-group" style={{ marginBottom: '0.85rem' }}>
                      <label className="field-label-text">Delivery address</label>
                      <div className="field-value-box" style={{ lineHeight: '1.4' }}>
                        {pujaBooking.deliveryAddress}
                      </div>
                    </div>
                  ) : null}
                  <div className="form-fields-grid" style={{ marginBottom: '0.85rem' }}>
                    <div className="field-group">
                      <label className="field-label-text">Courier partner</label>
                      <input
                        type="text"
                        className="admin-input-box"
                        value={selectedCourier}
                        onChange={(e) => setSelectedCourier(e.target.value)}
                        placeholder="Enter courier partner"
                      />
                    </div>
                    <div className="field-group">
                      <label className="field-label-text">AWB / tracking ID</label>
                      <input
                        type="text"
                        className="admin-input-box"
                        value={enteredAwb}
                        onChange={(e) => setEnteredAwb(e.target.value)}
                        placeholder="Enter AWB / tracking ID"
                      />
                    </div>
                  </div>
                  <div className="field-group">
                    <label className="field-label-text">Tracking link</label>
                    <input
                      type="url"
                      className="admin-input-box"
                      value={enteredTrackingLink}
                      onChange={(e) => setEnteredTrackingLink(e.target.value)}
                      placeholder="https://tracking.example.com/..."
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Right Column: Fulfilment Controls & Proof Photo/Video Upload */}
            <div className="grid-column">
              <div className="dashboard-card">
                <div className="card-top-header">
                  <h2 className="card-heading">Chadhava Proof &amp; Status Controls</h2>
                  <span className="card-tag gold">DEVOTEE NOTIFIED</span>
                </div>

                <div className="control-rows-container" style={{ marginTop: '0.5rem' }}>
                  <div className="control-row">
                    <span className="control-label">Gateway reference</span>
                    <span className="font-mono text-dark">{pujaBooking?.payment?.gatewayRef || '—'}</span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Payment status &amp; mode</span>
                    <span className="text-dark font-medium">
                      {pujaBooking?.payment?.paymentStatus || 'Paid'} • {pujaBooking?.payment?.paymentMethod || 'Online'}
                      {Number(pujaBooking?.payment?.walletPaidAmount || 0) > 0
                        ? ` (W: ₹${pujaBooking.payment.walletPaidAmount} / GW: ₹${pujaBooking.payment.gatewayPaidAmount || 0})`
                        : ''}
                    </span>
                  </div>
                  {Number(pujaBooking?.payment?.refundedAmount || 0) > 0 && (
                    <div className="control-row">
                      <span className="control-label">Refunded</span>
                      <span className="font-semibold" style={{ color: '#DC2626' }}>
                        ₹{Number(pujaBooking.payment.refundedAmount).toLocaleString('en-IN')} ({pujaBooking.payment.refundStatus || 'PARTIAL'})
                      </span>
                    </div>
                  )}
                  {pujaBooking?.payment?.paymentOrderId && (
                    <div className="control-row" style={{ gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button
                        className="secondary-outline-btn"
                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                        disabled={isUpdatingStatus}
                        onClick={() => handleWorkflowReconcile(pujaBooking.payment.paymentOrderId, 'puja')}
                      >
                        Reconcile
                      </button>
                      {pujaBooking?.payment?.paymentStatus !== 'Refunded' && (
                        <button
                          className="secondary-outline-btn"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem', borderColor: '#DC2626', color: '#DC2626' }}
                          disabled={isUpdatingStatus}
                          onClick={() =>
                            handleWorkflowRefund(
                              pujaBooking.payment.paymentOrderId,
                              Math.max(
                                0,
                                Number(
                                  pujaBooking.payment.walletPaidAmount || 0
                                ) +
                                  Number(pujaBooking.payment.gatewayPaidAmount || 0) -
                                  Number(pujaBooking.payment.refundedAmount || 0)
                              ) || Number(String(pujaBooking?.billing?.grandTotal || '0').replace(/[^0-9]/g, '')),
                              'puja'
                            )
                          }
                        >
                          Issue Refund
                        </button>
                      )}
                    </div>
                  )}
                  <div className="control-row">
                    <span className="control-label">Payment time</span>
                    <span className="text-dark font-medium">{pujaBooking?.payment?.paymentTime || '—'}</span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Current status</span>
                    <span
                      className="status-pill"
                      style={{
                        backgroundColor: pujaBooking?.fulfilmentStatus === 'Completed' ? '#DCFCE7' : '#FEF3C7',
                        color: pujaBooking?.fulfilmentStatus === 'Completed' ? '#166534' : '#92400E',
                        fontWeight: 600,
                      }}
                    >
                      {pujaBooking?.fulfilmentStatus || 'Confirmed'}
                    </span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Prasad delivery</span>
                    <span className="status-pill status-review">
                      {pujaBooking?.payment?.prasadShipping || 'Digital Darshan & Proof'}
                    </span>
                  </div>
                </div>

                {/* Quick Status Buttons */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginTop: '1rem' }}>
                  <button
                    type="button"
                    className="secondary-outline-btn"
                    style={{ padding: '0.55rem', fontWeight: 600 }}
                    disabled={isUpdatingStatus}
                    onClick={() =>
                      setConfirmModal({
                        title: 'Mark Sankalp Chanted 🙏',
                        message: `Notify devotee that sacred Sankalp has been chanted for ${pujaBooking.bookingId}?`,
                        confirmLabel: 'Confirm',
                        onConfirm: () =>
                          executeBookingAction({
                            fulfilmentStatus: 'Sankalp Chanted',
                            currentStep: 2,
                            toastText: '✓ Marked Sankalp Chanted. Devotee notified.',
                          }),
                      })
                    }
                  >
                    Sankalp Chanted 🙏
                  </button>
                  <button
                    type="button"
                    className="secondary-outline-btn"
                    style={{ padding: '0.55rem', fontWeight: 600 }}
                    disabled={isUpdatingStatus}
                    onClick={() =>
                      setConfirmModal({
                        title: 'Mark Seva Performed ✨',
                        message: `Notify devotee that Chadhava seva was performed at the temple for ${pujaBooking.bookingId}?`,
                        confirmLabel: 'Confirm',
                        onConfirm: () =>
                          executeBookingAction({
                            fulfilmentStatus: 'Seva Performed',
                            currentStep: 3,
                            toastText: '✓ Marked Seva Performed. Devotee notified.',
                          }),
                      })
                    }
                  >
                    Seva Performed ✨
                  </button>
                </div>

                {/* Complete Button + Upload Proof Photo/Video + WhatsApp Toggle */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '0.65rem' }}>
                  <button
                    type="button"
                    className={pujaBooking?.fulfilmentStatus === 'Completed' ? 'secondary-outline-btn' : 'primary-publish-btn'}
                    style={{
                      width: '100%',
                      padding: '0.65rem',
                      fontWeight: 600,
                      ...(pujaBooking?.fulfilmentStatus === 'Completed'
                        ? { backgroundColor: '#F0FDF4', color: '#15803D', borderColor: '#86EFAC' }
                        : {}),
                    }}
                    disabled={isUpdatingStatus}
                    onClick={() => {
                      const nextDone = pujaBooking?.fulfilmentStatus !== 'Completed';
                      setConfirmModal({
                        title: nextDone ? 'Mark Chadhava Completed 🪔' : 'Revert Chadhava to Seva Performed',
                        message: nextDone
                          ? `Mark ${pujaBooking.bookingId} as Completed and send completion notification to the devotee?`
                          : `Revert ${pujaBooking.bookingId} from Completed to Seva Performed?`,
                        confirmLabel: nextDone ? 'Mark Completed' : 'Revert Status',
                        onConfirm: () =>
                          executeBookingAction({
                            fulfilmentStatus: nextDone ? 'Completed' : 'Seva Performed',
                            currentStep: nextDone ? (pujaBooking.requiresShipping ? 6 : 4) : 3,
                            toastText: nextDone
                              ? '✓ Chadhava marked Completed 🪔. Devotee notified.'
                              : '✓ Reverted to Seva Performed.',
                          }),
                      });
                    }}
                  >
                    {pujaBooking?.fulfilmentStatus === 'Completed'
                      ? '✓ Completed (Click to Revert)'
                      : 'Mark Chadhava Completed 🪔'}
                  </button>

                  <input
                    ref={proofInputRef}
                    type="file"
                    accept="image/*,video/*"
                    style={{ display: 'none' }}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) await handleProofFileUpload(file);
                    }}
                  />
                  <button
                    type="button"
                    className="secondary-outline-btn"
                    style={{ width: '100%', padding: '0.6rem', fontWeight: 600 }}
                    disabled={isUploadingProof}
                    onClick={() => proofInputRef.current?.click()}
                  >
                    {isUploadingProof ? 'Uploading Proof to S3...' : 'Upload Proof Image / Video'}
                  </button>

                  {/* Show uploaded Proof Image & Proof Video independently */}
                  {pujaBooking?.proofImageUrl && (
                    <div style={{ border: '1px solid #E5E7EB', borderRadius: '10px', padding: '0.55rem', background: '#FAF8F5' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#374151', marginBottom: '0.35rem' }}>
                        Uploaded Chadhava Proof Photo
                      </div>
                      <img
                        src={pujaBooking.proofImageUrl}
                        alt="Chadhava Proof"
                        style={{ width: '100%', maxHeight: '160px', objectFit: 'cover', borderRadius: '6px' }}
                      />
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '0.4rem' }}>
                        <a
                          href={pujaBooking.proofImageUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{ fontSize: '0.78rem', color: '#B45309', textDecoration: 'underline' }}
                        >
                          Open Full Photo
                        </a>
                        <button
                          type="button"
                          className="secondary-outline-btn"
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem', color: '#DC2626' }}
                          onClick={async () => {
                            await updateOperationalPujaBookingStatus({
                              bookingId: pujaBooking.rawId,
                              proofImageUrl: '',
                            });
                            setPujaBooking((prev: any) => ({ ...prev, proofImageUrl: '' }));
                            showToast('Removed proof photo.');
                          }}
                        >
                          Remove Photo
                        </button>
                      </div>
                    </div>
                  )}

                  {pujaBooking?.proofVideoUrl && (
                    <div style={{ border: '1px solid #E5E7EB', borderRadius: '10px', padding: '0.55rem', background: '#FAF8F5' }}>
                      <div style={{ fontSize: '0.78rem', fontWeight: 600, color: '#374151', marginBottom: '0.35rem' }}>
                        Uploaded Chadhava Proof Video
                      </div>
                      <button
                        type="button"
                        className="secondary-outline-btn"
                        style={{ width: '100%', padding: '0.42rem 0.65rem', marginBottom: '0.35rem' }}
                        onClick={() =>
                          setPreviewProofVideo({
                            url: pujaBooking.proofVideoUrl,
                            title: pujaBooking?.pujaTitle || 'Chadhava Proof Video',
                          })
                        }
                      >
                        ▶ Play Proof Video
                      </button>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <a
                          href={pujaBooking.proofVideoUrl}
                          target="_blank"
                          rel="noreferrer"
                          style={{ fontSize: '0.78rem', color: '#B45309', textDecoration: 'underline' }}
                        >
                          Open S3 Video Link
                        </a>
                        <button
                          type="button"
                          className="secondary-outline-btn"
                          style={{ padding: '0.2rem 0.5rem', fontSize: '0.72rem', color: '#DC2626' }}
                          onClick={async () => {
                            await updateOperationalPujaBookingStatus({
                              bookingId: pujaBooking.rawId,
                              proofVideoUrl: '',
                            });
                            setPujaBooking((prev: any) => ({ ...prev, proofVideoUrl: '' }));
                            showToast('Removed proof video.');
                          }}
                        >
                          Remove Video
                        </button>
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    role="switch"
                    aria-checked={Boolean(pujaBooking?.sentOnWhatsapp)}
                    className="secondary-outline-btn"
                    style={{
                      width: '100%',
                      padding: '0.6rem 0.85rem',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      ...(pujaBooking?.sentOnWhatsapp
                        ? { backgroundColor: '#F0FDF4', borderColor: '#86EFAC', color: '#15803D' }
                        : {}),
                    }}
                    onClick={async () => {
                      const nextValue = !pujaBooking?.sentOnWhatsapp;
                      try {
                        await updateOperationalPujaBookingStatus({
                          bookingId: pujaBooking.rawId,
                          sentOnWhatsapp: nextValue,
                        });
                        setPujaBooking((prev: any) => ({
                          ...prev,
                          sentOnWhatsapp: nextValue,
                          sentOnWhatsappAt: nextValue ? new Date().toISOString() : null,
                        }));
                        showToast(nextValue ? 'Marked as Sent on WhatsApp.' : 'Unmarked Sent on WhatsApp.');
                      } catch (err: any) {
                        showToast(err?.message || 'Failed to update WhatsApp status.');
                      }
                    }}
                  >
                    <span>Sent on WhatsApp</span>
                    <span
                      style={{
                        width: '36px',
                        height: '20px',
                        borderRadius: '999px',
                        backgroundColor: pujaBooking?.sentOnWhatsapp ? '#16A34A' : '#CBD5E1',
                        position: 'relative',
                        display: 'inline-block',
                      }}
                    >
                      <span
                        style={{
                          position: 'absolute',
                          top: '2px',
                          left: pujaBooking?.sentOnWhatsapp ? '18px' : '2px',
                          width: '16px',
                          height: '16px',
                          borderRadius: '50%',
                          backgroundColor: '#FFFFFF',
                        }}
                      />
                    </span>
                  </button>
                </div>

                {/* Audit Activity */}
                <div style={{ marginTop: '1.35rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <div className="card-heading" style={{ fontSize: '0.95rem', marginBottom: '0.65rem' }}>
                    Audit activity
                  </div>
                  <div className="audit-activity-list">
                    {!(Array.isArray(pujaBooking.auditActivity) && pujaBooking.auditActivity.length > 0) ? (
                      <div className="text-muted" style={{ fontSize: '0.82rem', padding: '0.35rem 0' }}>
                        No activity logged yet.
                      </div>
                    ) : (
                      pujaBooking.auditActivity.map((entry: any, idx: number) => (
                        <div
                          key={idx}
                          className="audit-activity-item"
                          style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.4rem 0', fontSize: '0.82rem' }}
                        >
                          <span className="text-dark font-medium">{entry.title}</span>
                          <span className="text-muted" style={{ whiteSpace: 'nowrap', fontSize: '0.76rem' }}>
                            {entry.time || ''}
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
        )
      )}

      {/* ================= VIEW 2: PRODUCT ORDER & SHIPPING ================= */}
      {activeWorkflow === 'product' && (
        !productOrder ? (
          <div className="dashboard-card" style={{ padding: '3rem', textAlign: 'center', color: '#64748B' }}>
            No product orders found in the database yet.
          </div>
        ) : (
        <>
          <div className="view-title-header">
            <div>
              <h1 className="view-main-title">Product Order & Shipping Workflow</h1>
              <p className="view-main-subtitle">
                Customer purchase → verified payment → packing → dispatch → delivery.
              </p>
            </div>

            <div className="title-actions">
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={handleDownloadPackingSlip}
              >
                Download Packing Slip
              </button>
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setShowPackingSlipModal(true)}
              >
                Print Packing Slip
              </button>
            </div>
          </div>

          <div className="puja-two-column-grid">
            {/* Left Column */}
            <div className="grid-column">
              <div className="dashboard-card">
                <div className="card-top-header">
                  <h2 className="card-heading">Order {productOrder.orderId}</h2>
                  <span className="status-pill status-ready">{productOrder.status}</span>
                </div>

                {/* 5-Step Stepper */}
                <div className="stepper-pills-bar" style={{ margin: '0.75rem 0 1.25rem 0' }}>
                  <div
                    className={`stepper-pill ${fulfilmentStep >= 1 ? 'completed' : 'text-muted'}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      setConfirmModal({
                        title: 'Mark Order as Placed',
                        message: `Confirm updating order ${productOrder.orderId} to Placed and notifying the devotee?`,
                        confirmLabel: 'Confirm Placed',
                        onConfirm: () =>
                          executeProductAction({
                            status: 'Placed',
                            step: 1,
                            toastText: '✓ Status updated: Placed. Devotee notified.',
                            auditTitle: 'Marked as Placed',
                          }),
                      })
                    }
                  >
                    <span className="pill-check-icon">{fulfilmentStep > 1 ? '✓' : '1'}</span>
                    <span className="pill-label">Placed</span>
                  </div>
                  <div
                    className={`stepper-pill ${fulfilmentStep >= 2 ? 'completed' : 'text-muted'}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      setConfirmModal({
                        title: 'Mark Order as Verified',
                        message: `Confirm updating order ${productOrder.orderId} to Verified and notifying the devotee?`,
                        confirmLabel: 'Confirm Verified',
                        onConfirm: () =>
                          executeProductAction({
                            status: 'Verified',
                            step: 2,
                            toastText: '✓ Status updated: Verified. Devotee notified.',
                            auditTitle: 'Marked as Verified',
                          }),
                      })
                    }
                  >
                    <span className="pill-check-icon">{fulfilmentStep > 2 ? '✓' : '2'}</span>
                    <span className="pill-label">Verified</span>
                  </div>
                  <div
                    className={`stepper-pill ${fulfilmentStep === 3 ? 'current' : fulfilmentStep > 3 ? 'completed' : 'text-muted'}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      setConfirmModal({
                        title: 'Mark Order as Packing',
                        message: `Confirm updating order ${productOrder.orderId} to Packing and notifying the devotee?`,
                        confirmLabel: 'Confirm Packing',
                        onConfirm: () =>
                          executeProductAction({
                            status: 'Packing',
                            step: 3,
                            toastText: '✓ Status updated: Packing. Devotee notified.',
                            auditTitle: 'Marked as Packing',
                          }),
                      })
                    }
                  >
                    <span className="pill-number-icon">{fulfilmentStep > 3 ? '✓' : '3'}</span>
                    <span className="pill-label">Packing</span>
                  </div>
                  <div
                    className={`stepper-pill ${fulfilmentStep === 4 ? 'current' : fulfilmentStep > 4 ? 'completed' : 'text-muted'}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      setConfirmModal({
                        title: 'Mark Order as Shipped',
                        message: `Confirm marking order ${productOrder.orderId} as Shipped${selectedCourier ? ` via ${selectedCourier}` : ''} and notifying the devotee?`,
                        confirmLabel: 'Confirm Shipped',
                        onConfirm: () =>
                          executeProductAction({
                            status: 'Shipped',
                            step: 4,
                            toastText: '✓ Status updated: Shipped. Devotee notified.',
                            auditTitle: `Marked as Shipped${selectedCourier ? ` • ${selectedCourier}` : ''}`,
                          }),
                      })
                    }
                  >
                    <span className="pill-number-icon">{fulfilmentStep > 4 ? '✓' : '4'}</span>
                    <span className="pill-label">Shipped</span>
                  </div>
                  <div
                    className={`stepper-pill ${fulfilmentStep === 5 ? 'completed' : 'text-muted'}`}
                    style={{ cursor: 'pointer' }}
                    onClick={() =>
                      setConfirmModal({
                        title: 'Mark Order as Delivered',
                        message: `Confirm marking order ${productOrder.orderId} as Delivered and notifying the devotee?`,
                        confirmLabel: 'Confirm Delivered',
                        onConfirm: () =>
                          executeProductAction({
                            status: 'Delivered',
                            step: 5,
                            toastText: '✓ Status updated: Delivered. Devotee notified.',
                            auditTitle: 'Marked as Delivered',
                          }),
                      })
                    }
                  >
                    <span className="pill-number-icon">{fulfilmentStep === 5 ? '✓' : '5'}</span>
                    <span className="pill-label">Delivered</span>
                  </div>
                </div>

                {/* Product Banner Row */}
                <div className="product-order-banner" style={{ display: 'flex', alignItems: 'center', padding: '0.85rem', backgroundColor: '#FAF8F5', borderRadius: '8px', border: '1px solid #EAE5DC', marginBottom: '1.25rem' }}>
                  {productOrder?.product?.image ? (
                    <img
                      src={productOrder.product.image}
                      alt={productOrder?.product?.name || 'Order Item'}
                      style={{ width: '56px', height: '56px', borderRadius: '6px', objectFit: 'cover', marginRight: '14px', flexShrink: 0 }}
                    />
                  ) : (
                    <div style={{ width: '56px', height: '56px', borderRadius: '6px', backgroundColor: '#EDE9FE', display: 'flex', alignItems: 'center', justifyContent: 'center', marginRight: '14px', flexShrink: 0 }}>
                      📦
                    </div>
                  )}
                  <div style={{ flex: 1 }}>
                    <div className="font-semibold text-dark">{productOrder?.product?.name || 'Store Order'} × {productOrder?.product?.qty || productOrder?.product?.quantity || 1}</div>
                    <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                      {productOrder?.product?.sku ? `SKU: ${productOrder.product.sku} • ` : ''}
                      {productOrder?.product?.inventoryStatus || 'Database verified'}
                    </div>
                  </div>
                  <div className="font-semibold text-dark" style={{ fontSize: '1.1rem' }}>
                    {productOrder?.product?.price || '₹0'}
                  </div>
                </div>

                {/* Fields */}
                <div className="form-fields-grid" style={{ marginBottom: '1rem' }}>
                  <div className="field-group">
                    <label className="field-label-text">Customer</label>
                    <div className="field-value-box">{typeof productOrder?.customer === 'string' ? productOrder.customer : productOrder?.customer?.name || '—'}</div>
                  </div>
                  <div className="field-group">
                    <label className="field-label-text">Contact</label>
                    <div className="field-value-box">{typeof productOrder?.contact === 'string' ? productOrder.contact : productOrder?.customer?.contact || '—'}</div>
                  </div>
                </div>

                <div className="field-group" style={{ marginBottom: '0.25rem' }}>
                  <label className="field-label-text">Delivery address</label>
                  <div className="field-value-box" style={{ minHeight: '55px', lineHeight: '1.4' }}>
                    {typeof productOrder?.address === 'string' ? productOrder.address : productOrder?.customer?.shippingAddress || '—'}
                  </div>
                </div>
              </div>

              {/* Separate Section: Courier Partner, Tracking ID & Tracking Link */}
              <div className="dashboard-card" style={{ marginTop: '1.25rem' }}>
                <div className="card-top-header" style={{ marginBottom: '0.85rem' }}>
                  <h2 className="card-heading">Shipping &amp; Tracking Details</h2>
                  <button
                    type="button"
                    className="primary-publish-btn"
                    style={{ padding: '0.45rem 1.1rem', fontSize: '0.85rem' }}
                    disabled={isUpdatingStatus}
                    onClick={() =>
                      setConfirmModal({
                        title: 'Save Shipping & Tracking Details',
                        message: `Save courier partner (${selectedCourier || '—'}), tracking ID (${enteredAwb || '—'}), and tracking link for order ${productOrder.orderId} and update the devotee's My Orders card?`,
                        confirmLabel: 'Save',
                        onConfirm: () =>
                          executeProductAction({
                            isTrackingSave: true,
                            toastText: '✓ Shipping & tracking details saved and synced to My Orders.',
                            auditTitle: `Tracking details saved${selectedCourier ? ` • ${selectedCourier}` : ''}${enteredAwb ? ` (AWB: ${enteredAwb})` : ''}`,
                          }),
                      })
                    }
                  >
                    Save
                  </button>
                </div>

                <div className="form-fields-grid" style={{ marginBottom: '0.85rem' }}>
                  <div className="field-group">
                    <label className="field-label-text">Courier partner</label>
                    <input
                      type="text"
                      className="admin-input-box"
                      value={selectedCourier}
                      onChange={(e) => setSelectedCourier(e.target.value)}
                      placeholder="Enter courier partner"
                    />
                  </div>
                  <div className="field-group">
                    <label className="field-label-text">AWB / tracking ID</label>
                    <input
                      type="text"
                      className="admin-input-box"
                      value={enteredAwb}
                      onChange={(e) => setEnteredAwb(e.target.value)}
                      placeholder="Enter AWB / tracking ID"
                    />
                  </div>
                </div>

                <div className="field-group">
                  <label className="field-label-text">Tracking link</label>
                  <input
                    type="url"
                    className="admin-input-box"
                    value={enteredTrackingLink}
                    onChange={(e) => setEnteredTrackingLink(e.target.value)}
                    placeholder="https://tracking.example.com/..."
                  />
                </div>
              </div>
            </div>

            {/* Right Column: Payments, shipping & service */}
            <div className="grid-column">
              <div className="dashboard-card">
                <div className="card-top-header">
                  <h2 className="card-heading">Payments, shipping & service</h2>
                  <span className="card-tag gold">RECONCILED</span>
                </div>

                {/* Breakdown */}
                <div className="control-rows-container" style={{ marginTop: '1rem' }}>
                  <div className="control-row">
                    <span className="control-label">Order subtotal</span>
                    <span className="text-dark font-medium">{productOrder?.payments?.subtotal || '₹1,499'}</span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Discount</span>
                    <span className="text-dark font-medium">{productOrder?.payments?.discount || productOrder?.payments?.shippingDiscount || '- ₹150'}</span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Shipping</span>
                    <span className="text-dark font-medium">{productOrder?.payments?.shipping || '₹0'}</span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Gateway reference</span>
                    <span className="font-mono text-dark">{productOrder?.payments?.gatewayRef || '—'}</span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Payment status &amp; mode</span>
                    <span className="text-dark font-medium">
                      {productOrder?.payments?.paymentStatus || productOrder?.paymentStatus || 'Paid'} • {productOrder?.payments?.paymentMethod || productOrder?.paymentMethod || 'Online'}
                      {Number(productOrder?.payments?.walletPaidAmount || 0) > 0
                        ? ` (W: ₹${productOrder.payments.walletPaidAmount} / GW: ₹${productOrder.payments.gatewayPaidAmount || 0})`
                        : ''}
                    </span>
                  </div>
                  {Number(productOrder?.payments?.refundedAmount || 0) > 0 && (
                    <div className="control-row">
                      <span className="control-label">Refunded</span>
                      <span className="font-semibold" style={{ color: '#DC2626' }}>
                        ₹{Number(productOrder.payments.refundedAmount).toLocaleString('en-IN')} ({productOrder.payments.refundStatus || 'PARTIAL'})
                      </span>
                    </div>
                  )}
                  {productOrder?.payments?.paymentOrderId && (
                    <div className="control-row" style={{ gap: '0.5rem', justifyContent: 'flex-end' }}>
                      <button
                        className="secondary-outline-btn"
                        style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem' }}
                        disabled={isUpdatingStatus}
                        onClick={() => handleWorkflowReconcile(productOrder.payments.paymentOrderId, 'product')}
                      >
                        Reconcile
                      </button>
                      {productOrder?.payments?.paymentStatus !== 'Refunded' && (
                        <button
                          className="secondary-outline-btn"
                          style={{ padding: '0.3rem 0.65rem', fontSize: '0.75rem', borderColor: '#DC2626', color: '#DC2626' }}
                          disabled={isUpdatingStatus}
                          onClick={() =>
                            handleWorkflowRefund(
                              productOrder.payments.paymentOrderId,
                              Math.max(
                                0,
                                Number(productOrder.payments.walletPaidAmount || 0) +
                                  Number(productOrder.payments.gatewayPaidAmount || 0) -
                                  Number(productOrder.payments.refundedAmount || 0)
                              ) || Number(String(productOrder?.payments?.totalPaid || '0').replace(/[^0-9]/g, '')),
                              'product'
                            )
                          }
                        >
                          Issue Refund
                        </button>
                      )}
                    </div>
                  )}
                  <div className="control-row" style={{ borderBottom: 'none' }}>
                    <span className="control-label font-bold" style={{ fontSize: '1rem' }}>Total paid</span>
                    <span className="font-bold text-dark" style={{ fontSize: '1.05rem' }}>
                      {productOrder?.payments?.totalPaid || '₹1,349'}
                    </span>
                  </div>
                </div>

                {/* Available Actions */}
                <div style={{ marginTop: '1.25rem' }}>
                  <div className="card-heading" style={{ fontSize: '0.95rem', marginBottom: '0.65rem' }}>
                    Fulfilment Actions & Devotee Alerts
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <button
                      className="secondary-outline-btn"
                      style={{ padding: '0.6rem', fontWeight: 600 }}
                      disabled={isUpdatingStatus}
                      onClick={() =>
                        setConfirmModal({
                          title: 'Mark Order as Packed 📦',
                          message: `Are you sure you want to mark order ${productOrder.orderId} as Packed and send a notification to the devotee?`,
                          confirmLabel: 'Mark as Packed',
                          onConfirm: () =>
                            executeProductAction({
                              status: 'Packed',
                              step: 3,
                              toastText: '✓ Order marked as Packed 📦. Devotee notified and data refreshed.',
                              auditTitle: 'Marked as Packed',
                            }),
                        })
                      }
                    >
                      Mark as Packed 📦
                    </button>
                    <button
                      className="secondary-outline-btn"
                      style={{ padding: '0.6rem', fontWeight: 600 }}
                      disabled={isUpdatingStatus}
                      onClick={() =>
                        setConfirmModal({
                          title: 'Mark Order as Shipped 🚚',
                          message: `Are you sure you want to mark order ${productOrder.orderId} as Shipped${selectedCourier ? ` via ${selectedCourier}` : ''}${enteredAwb ? ` (AWB: ${enteredAwb})` : ''} and notify the devotee?`,
                          confirmLabel: 'Mark as Shipped',
                          onConfirm: () =>
                            executeProductAction({
                              status: 'Shipped',
                              step: 4,
                              toastText: '✓ Order marked as Shipped 🚚. Devotee notified and data refreshed.',
                              auditTitle: `Marked as Shipped${selectedCourier ? ` • ${selectedCourier}` : ''}`,
                            }),
                        })
                      }
                    >
                      Mark as Shipped 🚚
                    </button>
                  </div>

                  <div style={{ marginBottom: '0.5rem' }}>
                    <button
                      className="primary-publish-btn"
                      style={{ width: '100%', padding: '0.6rem' }}
                      disabled={isUpdatingStatus}
                      onClick={() =>
                        setConfirmModal({
                          title: 'Mark Order Delivered 🪔',
                          message: `Are you sure you want to mark order ${productOrder.orderId} as Delivered and send a delivery notification to the devotee?`,
                          confirmLabel: 'Mark Delivered',
                          onConfirm: () =>
                            executeProductAction({
                              status: 'Delivered',
                              step: 5,
                              toastText: '✓ Order marked as Delivered 🪔. Devotee notified and data refreshed.',
                              auditTitle: 'Marked as Delivered',
                            }),
                        })
                      }
                    >
                      Mark Delivered 🪔
                    </button>
                  </div>
                </div>

                {/* Audit Activity */}
                <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <div className="card-heading" style={{ fontSize: '0.95rem', marginBottom: '0.75rem' }}>
                    Audit activity
                  </div>
                  <div className="audit-activity-list">
                    {(Array.isArray(productOrder.auditActivity) && productOrder.auditActivity.length > 0
                      ? productOrder.auditActivity
                      : []
                    ).length === 0 ? (
                      <div className="text-muted" style={{ fontSize: '0.82rem', padding: '0.4rem 0' }}>
                        No audit activity logged yet.
                      </div>
                    ) : (
                      (productOrder.auditActivity || []).map((entry: any, idx: number) => (
                      <div
                        key={idx}
                        className="audit-activity-item"
                        style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.75rem', padding: '0.4rem 0', fontSize: '0.82rem' }}
                      >
                        <span className="text-dark font-medium">{entry.title}</span>
                        <span className="text-muted" style={{ whiteSpace: 'nowrap', fontSize: '0.76rem' }}>
                          {entry.time || (entry.timestamp ? new Date(entry.timestamp).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true }) : '')}
                        </span>
                      </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
        )
      )}

      {/* Packing Slip Preview, Download & Print Modal */}
      {showPackingSlipModal && productOrder && (() => {
        const slip = normalizePackingSlipOrder(productOrder, getPackingSlipOverrides());
        return (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(15, 10, 8, 0.55)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              zIndex: 9999,
              padding: '1rem',
            }}
            onClick={() => setShowPackingSlipModal(false)}
          >
            <div
              className="dashboard-card"
              style={{
                width: 'min(94vw, 760px)',
                maxHeight: '88vh',
                overflowY: 'auto',
                padding: '1.5rem',
                borderRadius: '14px',
                boxShadow: '0 20px 40px rgba(0,0,0,0.22)',
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  borderBottom: '2px solid #EA580C',
                  paddingBottom: '0.85rem',
                  marginBottom: '1rem',
                  gap: '1rem',
                  flexWrap: 'wrap',
                }}
              >
                <div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#EA580C' }}>
                    Rudhvi Sacred Store
                  </div>
                  <div style={{ fontSize: '0.95rem', fontWeight: 700, color: '#0F172A', marginTop: '2px' }}>
                    PACKING SLIP PREVIEW
                  </div>
                </div>
                <div style={{ textAlign: 'right', fontSize: '0.82rem', color: '#475569' }}>
                  <div style={{ fontWeight: 700, color: '#C2410C' }}>Order {slip.orderId}</div>
                  <div>Date: {slip.orderDate}</div>
                  <div>Status: {slip.status}</div>
                </div>
              </div>

              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                  gap: '0.85rem',
                  marginBottom: '1rem',
                }}
              >
                <div
                  style={{
                    backgroundColor: '#FAF8F5',
                    border: '1px solid #EAE5DC',
                    borderRadius: '8px',
                    padding: '0.85rem 1rem',
                    fontSize: '0.82rem',
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9A3412', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
                    Deliver To
                  </div>
                  <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.92rem' }}>{slip.customer}</div>
                  <div><strong>Phone:</strong> {slip.contact}</div>
                  {slip.customerEmail ? <div><strong>Email:</strong> {slip.customerEmail}</div> : null}
                  <div><strong>Address:</strong> {slip.address}</div>
                </div>

                <div
                  style={{
                    backgroundColor: '#FAF8F5',
                    border: '1px solid #EAE5DC',
                    borderRadius: '8px',
                    padding: '0.85rem 1rem',
                    fontSize: '0.82rem',
                    lineHeight: 1.5,
                  }}
                >
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9A3412', textTransform: 'uppercase', marginBottom: '0.3rem' }}>
                    Shipping &amp; Payment
                  </div>
                  <div><strong>Courier:</strong> {slip.courier}</div>
                  <div><strong>AWB / Tracking:</strong> {slip.awb}</div>
                  <div><strong>Payment:</strong> {slip.paymentStatus} ({slip.paymentMethod})</div>
                  {slip.trackingLink ? (
                    <div style={{ wordBreak: 'break-all' }}>
                      <strong>Track:</strong> {slip.trackingLink}
                    </div>
                  ) : null}
                </div>
              </div>

              <div className="table-responsive-wrapper" style={{ marginBottom: '1rem' }}>
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th style={{ width: '36px', textAlign: 'center' }}>#</th>
                      <th>ITEM DESCRIPTION</th>
                      <th>SKU / VARIANT</th>
                      <th style={{ textAlign: 'center' }}>QTY</th>
                      <th style={{ textAlign: 'right' }}>AMOUNT</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slip.items.map((item, idx) => (
                      <tr key={idx}>
                        <td style={{ textAlign: 'center', color: '#64748B' }}>{idx + 1}</td>
                        <td className="font-semibold text-dark">
                          {item.title}
                          {item.tag ? (
                            <span
                              style={{
                                marginLeft: '0.4rem',
                                fontSize: '0.7rem',
                                padding: '1px 6px',
                                borderRadius: '4px',
                                backgroundColor: '#FEF3C7',
                                color: '#92400E',
                              }}
                            >
                              {item.tag}
                            </span>
                          ) : null}
                        </td>
                        <td className="text-muted" style={{ fontSize: '0.78rem' }}>
                          {[item.sku ? `SKU: ${item.sku}` : '', item.variantLabel].filter(Boolean).join(' • ') || '—'}
                        </td>
                        <td style={{ textAlign: 'center', fontWeight: 600 }}>{item.quantity}</td>
                        <td style={{ textAlign: 'right', fontWeight: 600 }}>{item.totalPriceText}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'flex-end',
                  alignItems: 'flex-start',
                  marginBottom: '1.25rem',
                }}
              >
                <div
                  style={{
                    flex: '0 1 250px',
                    border: '1px solid #E2E8F0',
                    borderRadius: '8px',
                    padding: '0.75rem 1rem',
                    fontSize: '0.82rem',
                    width: '100%',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                    <span className="text-muted">Order subtotal</span>
                    <span>{slip.payments.subtotal}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                    <span className="text-muted">Discount</span>
                    <span>{slip.payments.discount}</span>
                  </div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 0' }}>
                    <span className="text-muted">Shipping</span>
                    <span>{slip.payments.shipping}</span>
                  </div>
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      borderTop: '1px solid #CBD5E1',
                      marginTop: '6px',
                      paddingTop: '6px',
                      fontWeight: 800,
                      color: '#0F172A',
                    }}
                  >
                    <span>Total paid</span>
                    <span>{slip.payments.totalPaid}</span>
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  className="secondary-outline-btn"
                  style={{ padding: '0.55rem 1rem' }}
                  onClick={() => setShowPackingSlipModal(false)}
                >
                  Close
                </button>
                <button
                  type="button"
                  className="secondary-outline-btn"
                  style={{ padding: '0.55rem 1.05rem' }}
                  onClick={handleDownloadPackingSlip}
                >
                  Download PDF
                </button>
                <button
                  type="button"
                  className="primary-publish-btn"
                  style={{ padding: '0.55rem 1.15rem' }}
                  onClick={() => {
                    setShowPackingSlipModal(false);
                    handlePrintPackingSlip();
                  }}
                >
                  Print Slip
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* Confirmation Popup Modal */}
      {confirmModal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 10, 8, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '1rem',
          }}
          onClick={() => !isUpdatingStatus && setConfirmModal(null)}
        >
          <div
            className="dashboard-card"
            style={{
              width: '100%',
              maxWidth: '420px',
              padding: '1.5rem',
              borderRadius: '14px',
              boxShadow: '0 20px 40px rgba(0,0,0,0.22)',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="card-heading" style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>
              {confirmModal.title}
            </h3>
            <p className="text-muted" style={{ fontSize: '0.9rem', lineHeight: 1.5, marginBottom: '1.25rem' }}>
              {confirmModal.message}
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.65rem' }}>
              <button
                type="button"
                className="secondary-outline-btn"
                style={{ padding: '0.55rem 1rem' }}
                disabled={isUpdatingStatus}
                onClick={() => setConfirmModal(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-publish-btn"
                style={{ padding: '0.55rem 1.15rem' }}
                disabled={isUpdatingStatus}
                onClick={async () => {
                  const action = confirmModal.onConfirm;
                  setConfirmModal(null);
                  await action();
                }}
              >
                {confirmModal.confirmLabel}
              </button>
            </div>
          </div>
        </div>
      )}

      <AdminVideoPreviewModal
        video={previewProofVideo}
        onClose={() => setPreviewProofVideo(null)}
      />
    </div>
  );
};

export default OrdersWorkflowView;
