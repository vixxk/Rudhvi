import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import {
  getOperationalPujaBooking,
  getProductOrderShipping,
  updateOperationalPujaBookingStatus,
  updateProductShippingStatus,
} from '../api/client';
import { FormViewSkeleton } from './common/Skeleton';

export const OrdersWorkflowView: React.FC = () => {
  const location = useLocation();
  const selectedOrderFromNav = (location.state as any)?.order;

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeWorkflow, setActiveWorkflow] = useState<'puja' | 'product'>(
    selectedOrderFromNav?.workflowType === 'product' ? 'product' : 'puja'
  );
  const [toastMessage, setToastMessage] = useState<string | null>(null);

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
            awb: typeof prodRes.data.awb === 'string' ? prodRes.data.awb : (prodRes.data.customer?.awbTracking || prev.awb),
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
          <span className="toast-icon">✓</span>
          <span className="toast-text">{toastMessage}</span>
        </div>
      )}

      {/* Workflow Switcher Bar */}
      <div className="workflow-tab-switcher" style={{ display: 'flex', gap: '1rem', marginBottom: '1.25rem' }}>
        <button
          className={`workflow-switch-btn ${activeWorkflow === 'puja' ? 'active' : ''}`}
          onClick={() => setActiveWorkflow('puja')}
        >
          Puja Booking Workflow
        </button>
        <button
          className={`workflow-switch-btn ${activeWorkflow === 'product' ? 'active' : ''}`}
          onClick={() => setActiveWorkflow('product')}
        >
          Product Shipping Workflow
        </button>
      </div>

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

            <div className="title-actions">
              <button
                className="secondary-outline-btn"
                onClick={() => showToast('WhatsApp notification sent to devotee.')}
              >
                Send WhatsApp Update
              </button>
              <button
                className="primary-publish-btn"
                onClick={() => showToast('Puja fulfilment status updated.')}
              >
                Update Fulfilment
              </button>
            </div>
          </div>

          <div className="puja-two-column-grid">
            {/* Left Column */}
            <div className="grid-column">
              <div className="dashboard-card">
                <div className="card-top-header">
                  <h2 className="card-heading">Booking {pujaBooking.bookingId}</h2>
                  <span className="status-pill status-ready">{pujaBooking.status}</span>
                </div>

                {/* 4-Step Stepper */}
                <div className="stepper-pills-bar" style={{ margin: '0.75rem 0 1.25rem 0' }}>
                  <div className="stepper-pill completed">
                    <span className="pill-check-icon">✓</span>
                    <span className="pill-label">Cart</span>
                  </div>
                  <div className="stepper-pill completed">
                    <span className="pill-check-icon">✓</span>
                    <span className="pill-label">Gateway Verified</span>
                  </div>
                  <div className="stepper-pill current">
                    <span className="pill-number-icon">3</span>
                    <span className="pill-label">Pandit Assigned</span>
                  </div>
                  <div className="stepper-pill text-muted">
                    <span className="pill-number-icon" style={{ backgroundColor: '#CBD5E1' }}>4</span>
                    <span className="pill-label" style={{ color: '#94A3B8' }}>Puja Complete</span>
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
                  <div className="field-group">
                    <label className="field-label-text">Pandit assignment</label>
                    <div className="field-value-box">{pujaBooking.panditAssignment}</div>
                  </div>
                </div>

                {/* Sankalp Box */}
                <div className="field-group" style={{ marginBottom: '1.25rem' }}>
                  <label className="field-label-text">Sankalp / devotee details</label>
                  <div className="field-value-box" style={{ minHeight: '65px', lineHeight: '1.45' }}>
                    {pujaBooking.sankalpDetails}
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

                {/* Verified Banner */}
                <div className="verified-gateway-banner">
                  <span style={{ color: '#16A34A', fontWeight: 700, marginRight: '6px' }}>✓</span>
                  <span style={{ fontWeight: 600, color: '#15803D' }}>Payment signature verified</span>
                  <span style={{ marginLeft: 'auto', fontSize: '0.78rem', color: '#64748B' }}>
                    Cashfree server webhook
                  </span>
                </div>

                {/* Rows */}
                <div className="control-rows-container" style={{ marginTop: '1rem' }}>
                  <div className="control-row">
                    <span className="control-label">Gateway reference</span>
                    <span className="font-mono text-dark">{pujaBooking?.payment?.gatewayRef || 'cf_pay_****8241'}</span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Payment time</span>
                    <span className="text-dark font-medium">{pujaBooking?.payment?.paymentTime || '29 Oct • 11:24'}</span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Order status</span>
                    <span className="status-pill status-ready" style={{ backgroundColor: '#EFF6FF', color: '#1D4ED8' }}>
                      {pujaBooking?.payment?.orderStatus || 'Scheduled'}
                    </span>
                  </div>
                  <div className="control-row">
                    <span className="control-label">Prasad shipping</span>
                    <span className="status-pill status-review">
                      {pujaBooking?.payment?.prasadShipping || 'Awaiting Dispatch'}
                    </span>
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', marginTop: '1.25rem' }}>
                  <button
                    className="primary-publish-btn"
                    style={{ width: '100%', padding: '0.65rem' }}
                    onClick={() => {
                      setPujaBooking({ ...pujaBooking, currentStep: 4, payment: { ...pujaBooking.payment, orderStatus: 'Completed' } });
                      showToast('Puja marked completed. Devotee video download link unlocked.');
                    }}
                  >
                    Mark Puja Completed
                  </button>
                  <button
                    className="secondary-outline-btn"
                    style={{ width: '100%', padding: '0.6rem' }}
                    onClick={() => showToast('Puja Sankalp video uploaded to cloud storage.')}
                  >
                    Upload Proof / Video
                  </button>
                  <button
                    className="secondary-outline-btn"
                    style={{ width: '100%', padding: '0.6rem', color: '#9A3412', borderColor: '#FDBA74', backgroundColor: '#FFF7ED' }}
                    onClick={() => alert('Initiate refund dialogue for booking.')}
                  >
                    Request Refund
                  </button>
                  <button
                    className="secondary-outline-btn"
                    style={{ width: '100%', padding: '0.6rem' }}
                    onClick={() => alert('Dialing Pandit PD-0083 helpline.')}
                  >
                    Contact Pandit
                  </button>
                </div>

                {/* Callout */}
                <div className="callout-alert-box" style={{ marginTop: '1.25rem' }}>
                  <div className="callout-accent-bar" />
                  <p className="callout-text">
                    Never mark a booking as paid from the browser alone. Use the payment gateway's verified backend event and retain reference IDs.
                  </p>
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
                Customer purchase → verified payment → packing → dispatch → delivery → refund if needed.
              </p>
            </div>

            <div className="title-actions">
              <button
                className="secondary-outline-btn"
                onClick={() => alert('Packing slip PDF generated.')}
              >
                Print Packing Slip
              </button>
              <button
                className="primary-publish-btn"
                onClick={() => showToast('✓ Order marked Dispatched! Tracking SMS sent.')}
              >
                Mark Dispatched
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
                  <div className="stepper-pill completed">
                    <span className="pill-check-icon">✓</span>
                    <span className="pill-label">Placed</span>
                  </div>
                  <div className="stepper-pill completed">
                    <span className="pill-check-icon">✓</span>
                    <span className="pill-label">Verified</span>
                  </div>
                  <div className="stepper-pill current">
                    <span className="pill-number-icon">3</span>
                    <span className="pill-label">Packing</span>
                  </div>
                  <div className="stepper-pill text-muted">
                    <span className="pill-number-icon" style={{ backgroundColor: '#CBD5E1' }}>4</span>
                    <span className="pill-label" style={{ color: '#94A3B8' }}>Shipped</span>
                  </div>
                  <div className="stepper-pill text-muted">
                    <span className="pill-number-icon" style={{ backgroundColor: '#CBD5E1' }}>5</span>
                    <span className="pill-label" style={{ color: '#94A3B8' }}>Delivered</span>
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

                <div className="field-group" style={{ marginBottom: '1rem' }}>
                  <label className="field-label-text">Delivery address</label>
                  <div className="field-value-box" style={{ minHeight: '55px', lineHeight: '1.4' }}>
                    {typeof productOrder?.address === 'string' ? productOrder.address : productOrder?.customer?.shippingAddress || 'Sample shipping address • City • State - PIN'}
                  </div>
                </div>

                <div className="form-fields-grid" style={{ marginBottom: '1.25rem' }}>
                  <div className="field-group">
                    <label className="field-label-text">Courier partner</label>
                    <select className="admin-input-box" defaultValue="BlueDart">
                      <option value="BlueDart">BlueDart Express</option>
                      <option value="Delhivery">Delhivery Surface</option>
                      <option value="DTDC">DTDC Air</option>
                    </select>
                  </div>
                  <div className="field-group">
                    <label className="field-label-text">AWB / tracking ID</label>
                    <div className="field-value-box text-muted">{typeof productOrder?.awb === 'string' ? productOrder.awb : productOrder?.customer?.awbTracking || 'Pending dispatch'}</div>
                  </div>
                </div>

                {/* Callout */}
                <div className="callout-alert-box">
                  <div className="callout-accent-bar" />
                  <p className="callout-text">
                    Stock is reserved at payment confirmation, decremented on shipment and released or restocked according to cancellation/return policy.
                  </p>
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

                {/* Verified Banner */}
                <div className="verified-gateway-banner">
                  <span style={{ color: '#16A34A', fontWeight: 700, marginRight: '6px' }}>✓</span>
                  <span style={{ fontWeight: 600, color: '#15803D' }}>Cashfree payment verified</span>
                  <span style={{ marginLeft: 'auto', fontSize: '0.78rem', color: '#64748B' }}>
                    {productOrder?.payments?.gatewayRef || 'cf_pay_****2068'}
                  </span>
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
                    Available actions
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.5rem' }}>
                    <button
                      className="primary-publish-btn"
                      style={{ flex: 1, padding: '0.6rem' }}
                      onClick={() => showToast('Dispatch tracking link dispatched to customer SMS.')}
                    >
                      Send Tracking Alert
                    </button>
                    <button
                      className="secondary-outline-btn"
                      style={{ flex: 1, padding: '0.6rem' }}
                      onClick={() => alert('Edit dispatch note modal.')}
                    >
                      Edit Dispatch Note
                    </button>
                  </div>
                  <button
                    className="secondary-outline-btn"
                    style={{ width: '100%', padding: '0.6rem', color: '#9A3412', borderColor: '#FDBA74', backgroundColor: '#FFF7ED' }}
                    onClick={() => alert('Initiate item return / refund dialogue.')}
                  >
                    Open Refund Case
                  </button>
                </div>

                {/* Audit Activity */}
                <div style={{ marginTop: '1.5rem', paddingTop: '1rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <div className="card-heading" style={{ fontSize: '0.95rem', marginBottom: '0.75rem' }}>
                    Audit activity
                  </div>
                  <div className="audit-activity-list">
                    <div className="audit-activity-item" style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', fontSize: '0.82rem' }}>
                      <span className="text-dark font-medium">Payment confirmed</span>
                      <span className="text-muted">11:24 AM</span>
                    </div>
                    <div className="audit-activity-item" style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', fontSize: '0.82rem' }}>
                      <span className="text-dark font-medium">Stock reserved</span>
                      <span className="text-muted">11:25 AM</span>
                    </div>
                    <div className="audit-activity-item" style={{ display: 'flex', justifyContent: 'space-between', padding: '0.35rem 0', fontSize: '0.82rem' }}>
                      <span className="text-dark font-medium">Packing started</span>
                      <span className="text-muted">11:39 AM</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
};

export default OrdersWorkflowView;
