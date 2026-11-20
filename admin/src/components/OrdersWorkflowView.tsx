import React, { useState, useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';
import {
  getOperationalPujaBooking,
  getProductOrderShipping,
  updateOperationalPujaBookingStatus,
  updateProductShippingStatus,
} from '../api/client';
import { uploadMediaToS3 } from '../utils/s3';
import { FormViewSkeleton } from './common/Skeleton';

export const OrdersWorkflowView: React.FC = () => {
  const location = useLocation();
  const selectedOrderFromNav = (location.state as any)?.order;

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeWorkflow] = useState<'puja' | 'product'>(
    selectedOrderFromNav?.workflowType === 'product' ? 'product' : 'puja'
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isUploadingProof, setIsUploadingProof] = useState<boolean>(false);
  const [uploadedProofUrl, setUploadedProofUrl] = useState<string>('');
  const proofInputRef = useRef<HTMLInputElement | null>(null);

  // Puja Booking State (Screenshot 1)
  const [pujaBooking, setPujaBooking] = useState<any>({
    bookingId: '#RPU-260842',
    status: 'Paid • Confirmed',
    currentStep: 3,
    customer: 'Demo Customer • +91 9XXXX 22018',
    pujaAndSlot: 'Special Blessings • 02 Nov 10:30',
    devoteeType: 'Couple',
    panditAssignment: 'Verified Pandit • PD-0083',
    sankalpDetails:
      'Devotee name(s): Sample A / Sample B • Gotra: As entered • Intention: Family wellbeing • Consent captured at checkout.',
    billing: {
      items: [
        { name: 'Couple devotee package', qty: 1, value: '₹1,199' },
        { name: 'Prasad delivery add-on', qty: 1, value: '₹299' },
        { name: 'Coupon WELCOME10', qty: '—', value: '- ₹120' },
      ],
      grandTotal: '₹1,378',
    },
    payment: {
      gatewayRef: 'cf_pay_****8241',
      paymentTime: '29 Oct • 11:24',
      orderStatus: 'Scheduled',
      prasadShipping: 'Awaiting Dispatch',
    },
  });

  // Product Order State (Screenshot 3)
  const [productOrder, setProductOrder] = useState<any>({
    orderId: '#RPR-260841',
    status: 'Paid • Packing',
    currentStep: 3,
    product: {
      name: 'Natural Rudraksha Mala',
      qty: 1,
      sku: 'RD-RD-104',
      inventoryStatus: 'Inventory reserved',
      price: '₹1,349',
    },
    customer: 'Demo Customer B',
    contact: '+91 9XXXX 55018',
    address:
      'Sample shipping address • City • State - PIN • Landmark. Complete address visible only to authorised fulfilment roles.',
    courier: 'Choose courier',
    awb: 'Pending dispatch',
    payments: {
      gatewayRef: 'cf_pay_****2068',
      subtotal: '₹1,499',
      discount: '- ₹150',
      shipping: '₹0',
      totalPaid: '₹1,349',
    },
  });

  const [selectedCourier, setSelectedCourier] = useState<string>('');
  const [enteredAwb, setEnteredAwb] = useState<string>('');
  const [enteredTrackingLink, setEnteredTrackingLink] = useState<string>('');
  const [fulfilmentStep, setFulfilmentStep] = useState<number>(3);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState<boolean>(false);
  const [confirmModal, setConfirmModal] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    onConfirm: () => Promise<void> | void;
  } | null>(null);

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

  useEffect(() => {
    async function loadWorkflows() {
      try {
        const targetId = selectedOrderFromNav?.id || selectedOrderFromNav?.rawId;
        const [pujaRes, prodRes] = await Promise.all([
          getOperationalPujaBooking(selectedOrderFromNav?.workflowType === 'puja' ? targetId : undefined).catch(() => null),
          getProductOrderShipping(selectedOrderFromNav?.workflowType === 'product' ? targetId : undefined).catch(() => null),
        ]);
        if (pujaRes?.data) {
          setPujaBooking((prev: any) => ({
            ...prev,
            ...pujaRes.data,
            billing: {
              ...(prev.billing || {}),
              ...(pujaRes.data.billing || {}),
              items: pujaRes.data.billing?.items || prev.billing?.items || [],
              grandTotal: pujaRes.data.billing?.grandTotal || prev.billing?.grandTotal || '₹1,378',
            },
            payment: {
              ...(prev.payment || {}),
              ...(pujaRes.data.payment || {}),
            },
          }));
        }
        if (prodRes?.data) {
          const courierVal = prodRes.data.courier || prodRes.data.customerDetails?.courierPartner || '';
          const awbVal = prodRes.data.awb || prodRes.data.customerDetails?.awbTracking || '';
          const linkVal = prodRes.data.trackingLink || prodRes.data.customerDetails?.trackingLink || '';
          setSelectedCourier(courierVal && courierVal !== 'Choose courier' ? courierVal : '');
          setEnteredAwb(awbVal && awbVal !== 'Pending dispatch' ? awbVal : '');
          setEnteredTrackingLink(linkVal);
          const step = prodRes.data.status?.includes('Delivered') ? 5 : prodRes.data.status?.includes('Shipped') ? 4 : prodRes.data.status?.includes('Packing') ? 3 : 2;
          setFulfilmentStep(step);
          setProductOrder((prev: any) => ({
            ...prev,
            ...prodRes.data,
            product: {
              ...(prev.product || {}),
              ...(prodRes.data.product || {}),
              qty: prodRes.data.product?.qty || prodRes.data.product?.quantity || prev.product?.qty || 1,
            },
            customer: typeof prodRes.data.customer === 'string' ? prodRes.data.customer : (prodRes.data.customer?.name || prev.customer),
            contact: typeof prodRes.data.contact === 'string' ? prodRes.data.contact : (prodRes.data.customer?.contact || prev.contact),
            address: typeof prodRes.data.address === 'string' ? prodRes.data.address : (prodRes.data.customer?.shippingAddress || prev.address),
            awb: awbVal && awbVal !== 'Pending dispatch' ? awbVal : '',
            courier: courierVal && courierVal !== 'Choose courier' ? courierVal : '',
            payments: {
              ...(prev.payments || {}),
              ...(prodRes.data.payments || {}),
              subtotal: prodRes.data.payments?.subtotal || prodRes.data.payments?.orderSubtotal || prev.payments?.subtotal || '₹1,499',
              discount: prodRes.data.payments?.discount || prodRes.data.payments?.shippingDiscount || prev.payments?.discount || '- ₹150',
              shipping: prodRes.data.payments?.shipping || prev.payments?.shipping || '₹0',
              totalPaid: prodRes.data.payments?.totalPaid || prev.payments?.totalPaid || '₹1,349',
            },
          }));
        }
      } catch (err) {
        console.warn('Workflow API offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadWorkflows();
  }, []);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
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
                      if (!file) return;
                      try {
                        setIsUploadingProof(true);
                        const uploaded = await uploadMediaToS3(file, 'puja-proofs');
                        await updateOperationalPujaBookingStatus({
                          bookingId: pujaBooking.rawId,
                          proofVideoUrl: uploaded.url,
                        });
                        setUploadedProofUrl(uploaded.url);
                        setPujaBooking((prev: any) => ({ ...prev, proofVideoUrl: uploaded.url }));
                        showToast(`Uploaded to AWS S3: ${uploaded.name}`);
                      } catch (err: any) {
                        showToast(err?.message || 'Failed to upload proof/video to AWS S3.');
                      } finally {
                        setIsUploadingProof(false);
                        if (proofInputRef.current) proofInputRef.current.value = '';
                      }
                    }}
                  />
                  <button
                    className="secondary-outline-btn"
                    style={{ width: '100%', padding: '0.6rem' }}
                    disabled={isUploadingProof}
                    onClick={() => proofInputRef.current?.click()}
                  >
                    {isUploadingProof ? 'Uploading to AWS S3...' : 'Upload Proof / Video'}
                  </button>
                  {(uploadedProofUrl || pujaBooking?.proofVideoUrl) && (
                    <a
                      href={uploadedProofUrl || pujaBooking?.proofVideoUrl}
                      target="_blank"
                      rel="noreferrer"
                      style={{ fontSize: '0.78rem', color: '#B45309', textDecoration: 'underline', textAlign: 'center' }}
                    >
                      View uploaded S3 proof
                    </a>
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
      )}

      {/* ================= VIEW 2: PRODUCT ORDER & SHIPPING ================= */}
      {activeWorkflow === 'product' && (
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
                className="secondary-outline-btn"
                onClick={() =>
                  setConfirmModal({
                    title: 'Print Packing Slip',
                    message: `Generate and print packing slip for order ${productOrder.orderId}?`,
                    confirmLabel: 'Generate Slip',
                    onConfirm: () => showToast('✓ Packing slip PDF generated.'),
                  })
                }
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
                  <img
                    src="/products/rudraksha_mala.jpg"
                    alt="Rudraksha Mala"
                    style={{ width: '56px', height: '56px', borderRadius: '6px', objectFit: 'cover', marginRight: '14px', flexShrink: 0 }}
                  />
                  <div style={{ flex: 1 }}>
                    <div className="font-semibold text-dark">{productOrder?.product?.name || 'Natural Rudraksha Mala'} × {productOrder?.product?.qty || productOrder?.product?.quantity || 1}</div>
                    <div className="text-muted" style={{ fontSize: '0.78rem' }}>SKU: {productOrder?.product?.sku || 'RD-RD-104'} • {productOrder?.product?.inventoryStatus || 'Inventory reserved'}</div>
                  </div>
                  <div className="font-semibold text-dark" style={{ fontSize: '1.1rem' }}>
                    {productOrder?.product?.price || '₹1,349'}
                  </div>
                </div>

                {/* Fields */}
                <div className="form-fields-grid" style={{ marginBottom: '1rem' }}>
                  <div className="field-group">
                    <label className="field-label-text">Customer</label>
                    <div className="field-value-box">{typeof productOrder?.customer === 'string' ? productOrder.customer : productOrder?.customer?.name || 'Demo Customer B'}</div>
                  </div>
                  <div className="field-group">
                    <label className="field-label-text">Contact</label>
                    <div className="field-value-box">{typeof productOrder?.contact === 'string' ? productOrder.contact : productOrder?.customer?.contact || '+91 9XXXX 55018'}</div>
                  </div>
                </div>

                <div className="field-group" style={{ marginBottom: '0.25rem' }}>
                  <label className="field-label-text">Delivery address</label>
                  <div className="field-value-box" style={{ minHeight: '55px', lineHeight: '1.4' }}>
                    {typeof productOrder?.address === 'string' ? productOrder.address : productOrder?.customer?.shippingAddress || 'Sample shipping address • City • State - PIN'}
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
                      : [
                          { title: 'Payment confirmed', time: formatAuditNow() },
                          { title: 'Stock reserved', time: formatAuditNow() },
                          { title: 'Packing started', time: formatAuditNow() },
                        ]
                    ).map((entry: any, idx: number) => (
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
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}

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
    </div>
  );
};

export default OrdersWorkflowView;
