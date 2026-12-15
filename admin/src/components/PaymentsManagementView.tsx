import React, { useCallback, useEffect, useState } from 'react';
import {
  getAdminPayments,
  getAdminPaymentDetails,
  reconcileAdminPayment,
  issueAdminPaymentRefund,
  syncAdminRefundStatus,
  getAdminPaymentSettings,
  updateAdminPaymentSettings,
  testCashfreeGatewayConnection,
  getAdminWalletPlans,
  createAdminWalletPlan,
  updateAdminWalletPlan,
  deleteAdminWalletPlan,
  getAdminAstrologerPayouts,
  processAdminAstrologerPayout,
} from '../api/client';
import DateFilterControl from './common/DateFilterControl';
import {
  DEFAULT_DATE_FILTER,
  DateFilterState,
  isDateFilterActive,
  resolveDateBounds,
} from '../utils/dateFilter';

type SubTab = 'transactions' | 'payouts' | 'plans' | 'settings';

const STATUS_BADGE_MAP: Record<string, string> = {
  PAID: 'status-ready',
  PARTIALLY_REFUNDED: 'status-scheduled',
  REFUNDED: 'status-review',
  PENDING: 'status-review',
  CREATED: 'status-scheduled',
  FAILED: 'status-review',
  USER_DROPPED: 'status-review',
  CANCELLED: 'status-review',
  EXPIRED: 'status-review',
};

export const PaymentsManagementView: React.FC = () => {
  const [activeSubTab, setActiveSubTab] = useState<SubTab>('transactions');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Gateway Transactions state
  const [payments, setPayments] = useState<any[]>([]);
  const [summary, setSummary] = useState<any>({});
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [purposeFilter, setPurposeFilter] = useState('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [ledgerDateFilter, setLedgerDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [payoutDateFilter, setPayoutDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [testingGateway, setTestingGateway] = useState(false);

  // Detail & Refund Modals
  const [inspectTx, setInspectTx] = useState<any | null>(null);
  const [refundModalTx, setRefundModalTx] = useState<any | null>(null);
  const [refundAmount, setRefundAmount] = useState('');
  const [refundTo, setRefundTo] = useState<'gateway' | 'wallet'>('gateway');
  const [refundReason, setRefundReason] = useState('');
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  // Payouts state
  const [payouts, setPayouts] = useState<any[]>([]);
  const [payoutStatusFilter, setPayoutStatusFilter] = useState('ALL');
  const [payoutActionTarget, setPayoutActionTarget] = useState<{
    payout: any;
    nextStatus: 'PAID' | 'REJECTED';
  } | null>(null);
  const [utrInput, setUtrInput] = useState('');
  const [adminNoteInput, setAdminNoteInput] = useState('');

  // Wallet Plans state
  const [walletPlans, setWalletPlans] = useState<any[]>([]);
  const [editingPlan, setEditingPlan] = useState<any | null>(null);
  const [planForm, setPlanForm] = useState({
    planId: '',
    title: '',
    subtitle: '',
    amount: '',
    bonusAmount: '0',
    popularTag: '',
    badgeColor: '#9E1B22',
    isActive: true,
  });

  // Payment Settings state
  const [settingsForm, setSettingsForm] = useState<any>({
    cashfreeEnabled: true,
    walletEnabled: true,
    hybridSplitEnabled: true,
    upiEnabled: true,
    cardsEnabled: true,
    netbankingEnabled: true,
    walletsEnabled: true,
    minRechargeAmount: 50,
    maxRechargeAmount: 50000,
    freeShippingThreshold: 499,
    flatShippingFee: 49,
    aiUnlockPrice: 19,
    minAstrologerPayout: 100,
    platformFeePercentage: 0,
    tdsPercentage: 0,
    refundWindowHours: 168,
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const showToast = (type: 'success' | 'error', text: string) => {
    setToast({ type, text });
    setTimeout(() => setToast(null), 4500);
  };

  const loadPaymentsData = useCallback(async () => {
    setLoading(true);
    try {
      const bounds = resolveDateBounds(ledgerDateFilter);
      const res = await getAdminPayments({
        status: statusFilter,
        purpose: purposeFilter,
        search: searchQuery.trim() || undefined,
        ...(isDateFilterActive(ledgerDateFilter)
          ? { from: bounds.fromIso, to: bounds.toIso }
          : {}),
      });
      if (res?.success && res?.data) {
        setPayments(Array.isArray(res.data.payments) ? res.data.payments : []);
        setSummary(res.data.summary || {});
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to load payments ledger');
    } finally {
      setLoading(false);
    }
  }, [statusFilter, purposeFilter, searchQuery, ledgerDateFilter]);

  const loadPayouts = useCallback(async () => {
    try {
      const bounds = resolveDateBounds(payoutDateFilter);
      const res = await getAdminAstrologerPayouts({
        status: payoutStatusFilter,
        ...(isDateFilterActive(payoutDateFilter)
          ? { from: bounds.fromIso, to: bounds.toIso }
          : {}),
      });
      if (res?.success && Array.isArray(res.data)) {
        setPayouts(res.data);
      }
    } catch {}
  }, [payoutStatusFilter, payoutDateFilter]);

  const loadPlans = useCallback(async () => {
    try {
      const res = await getAdminWalletPlans();
      if (res?.success && Array.isArray(res.data)) {
        setWalletPlans(res.data);
      }
    } catch {}
  }, []);

  const loadSettings = useCallback(async () => {
    try {
      const res = await getAdminPaymentSettings();
      if (res?.success && res?.data?.settings) {
        setSettingsForm((prev: any) => ({ ...prev, ...res.data.settings }));
      }
    } catch {}
  }, []);

  useEffect(() => {
    loadPaymentsData();
  }, [loadPaymentsData]);

  useEffect(() => {
    if (activeSubTab === 'payouts') loadPayouts();
    else if (activeSubTab === 'plans') loadPlans();
    else if (activeSubTab === 'settings') loadSettings();
  }, [activeSubTab, loadPayouts, loadPlans, loadSettings]);

  const handleTestGateway = async () => {
    setTestingGateway(true);
    try {
      const res = await testCashfreeGatewayConnection();
      if (res?.success) {
        showToast(
          'success',
          `Cashfree ${res.data?.environment?.toUpperCase()} reachable (${res.data?.latencyMs || 0}ms)`
        );
      } else {
        showToast('error', res?.message || 'Cashfree connectivity check failed');
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Cashfree health check failed');
    } finally {
      setTestingGateway(false);
    }
  };

  const handleReconcile = async (paymentOrderId: string) => {
    setActionBusyId(paymentOrderId);
    try {
      const res = await reconcileAdminPayment(paymentOrderId);
      if (res?.success) {
        showToast('success', `Reconciled ${paymentOrderId} -> ${res.data?.payment?.status || 'Synced'}`);
        await loadPaymentsData();
        if (inspectTx?.paymentOrderId === paymentOrderId && res.data?.payment) {
          setInspectTx(res.data.payment);
        }
      } else {
        showToast('error', res?.message || 'Reconciliation failed');
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Reconciliation failed');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleOpenInspect = async (tx: any) => {
    setInspectTx(tx);
    try {
      const res = await getAdminPaymentDetails(tx.paymentOrderId);
      if (res?.success && res?.data) {
        setInspectTx(res.data);
      }
    } catch {}
  };

  const handleOpenRefundModal = (tx: any) => {
    const remaining = Math.max(0, Number(tx.netPayableAmount || 0) - Number(tx.refundedAmount || 0));
    setRefundModalTx(tx);
    setRefundAmount(String(remaining));
    setRefundTo(Number(tx.gatewayAmount || 0) > 0 ? 'gateway' : 'wallet');
    setRefundReason('');
  };

  const handleSubmitRefund = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!refundModalTx) return;
    const amt = Number(refundAmount);
    if (!amt || amt <= 0) {
      showToast('error', 'Enter a valid positive refund amount');
      return;
    }
    setActionBusyId(refundModalTx.paymentOrderId);
    try {
      const res = await issueAdminPaymentRefund(refundModalTx.paymentOrderId, {
        amount: amt,
        reason: refundReason.trim() || 'Admin initiated refund',
        refundTo,
      });
      if (res?.success) {
        showToast('success', `Refund of ₹${amt} processed for ${refundModalTx.paymentOrderId}`);
        setRefundModalTx(null);
        await loadPaymentsData();
      } else {
        showToast('error', res?.message || 'Refund failed');
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Refund failed');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSyncRefund = async (paymentOrderId: string, refundId: string) => {
    setActionBusyId(refundId);
    try {
      const res = await syncAdminRefundStatus(paymentOrderId, refundId);
      if (res?.success && res?.data?.payment) {
        setInspectTx(res.data.payment);
        showToast('success', `Synced refund ${refundId}`);
        await loadPaymentsData();
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to sync refund');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleProcessPayout = async (
    payoutId: string,
    status: 'PROCESSING' | 'PAID' | 'REJECTED',
    utrReference?: string,
    adminNote?: string
  ) => {
    setActionBusyId(payoutId);
    try {
      const res = await processAdminAstrologerPayout(payoutId, {
        status,
        utrReference,
        adminNote,
      });
      if (res?.success) {
        showToast('success', `Payout ${payoutId} updated to ${status}`);
        setPayoutActionTarget(null);
        setUtrInput('');
        setAdminNoteInput('');
        await Promise.all([loadPayouts(), loadPaymentsData()]);
      } else {
        showToast('error', res?.message || 'Payout update failed');
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Payout update failed');
    } finally {
      setActionBusyId(null);
    }
  };

  const handleSavePlan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...planForm,
        amount: Number(planForm.amount),
        bonusAmount: Number(planForm.bonusAmount || 0),
      };
      const res = editingPlan
        ? await updateAdminWalletPlan(editingPlan.planId || editingPlan._id, payload)
        : await createAdminWalletPlan(payload);
      if (res?.success) {
        showToast('success', editingPlan ? 'Wallet plan updated' : 'Wallet plan created');
        setEditingPlan(null);
        setPlanForm({
          planId: '',
          title: '',
          subtitle: '',
          amount: '',
          bonusAmount: '0',
          popularTag: '',
          badgeColor: '#9E1B22',
          isActive: true,
        });
        await loadPlans();
      } else {
        showToast('error', res?.message || 'Failed to save plan');
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to save wallet plan');
    }
  };

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    try {
      const res = await updateAdminPaymentSettings({
        ...settingsForm,
        minRechargeAmount: Number(settingsForm.minRechargeAmount),
        maxRechargeAmount: Number(settingsForm.maxRechargeAmount),
        freeShippingThreshold: Number(settingsForm.freeShippingThreshold),
        flatShippingFee: Number(settingsForm.flatShippingFee),
        aiUnlockPrice: Number(settingsForm.aiUnlockPrice),
        minAstrologerPayout: Number(settingsForm.minAstrologerPayout),
        platformFeePercentage: Number(settingsForm.platformFeePercentage),
        tdsPercentage: Number(settingsForm.tdsPercentage),
        refundWindowHours: Number(settingsForm.refundWindowHours),
      });
      if (res?.success) {
        showToast('success', 'Payment gateway & fee settings saved');
      } else {
        showToast('error', res?.message || 'Failed to update settings');
      }
    } catch (err: any) {
      showToast('error', err?.message || 'Failed to save settings');
    } finally {
      setSavingSettings(false);
    }
  };

  return (
    <div className="online-puja-view-container">
      {/* Header */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Payments &amp; Cashfree Gateway</h1>
          <p className="view-main-subtitle">
            Reconcile Cashfree PG v3 transactions, split wallet orders, refunds, recharge packs, and astrologer payouts.
          </p>
        </div>

        <div className="title-actions">
          <button
            type="button"
            className="secondary-outline-btn"
            onClick={handleTestGateway}
            disabled={testingGateway}
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M22 12h-4l-3 9L9 3l-3 9H2" />
            </svg>
            {testingGateway ? 'Pinging Cashfree...' : 'Test Cashfree Connection'}
          </button>
          <button type="button" className="primary-publish-btn" onClick={loadPaymentsData}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="23 4 23 10 17 10" />
              <polyline points="1 20 1 14 7 14" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            Refresh Ledger
          </button>
        </div>
      </div>

      {toast && (
        <div
          style={{
            marginBottom: '1rem',
            padding: '0.75rem 1rem',
            borderRadius: '8px',
            backgroundColor: toast.type === 'success' ? '#DCFCE7' : '#FEE2E2',
            color: toast.type === 'success' ? '#166534' : '#991B1B',
            fontWeight: 600,
            border: `1px solid ${toast.type === 'success' ? '#86EFAC' : '#FCA5A5'}`,
          }}
        >
          {toast.text}
        </div>
      )}

      {/* Sub-Tabs */}
      <div className="admin-tabs-bar" role="tablist" aria-label="Payment and gateway categories">
        {[
          {
            id: 'transactions',
            label: 'Gateway Ledger',
            count: `${summary.totalTransactions || payments.length}`,
          },
          {
            id: 'payouts',
            label: 'Astrologer Payouts',
            count: `${summary.pendingPayoutsCount || 0} Pending`,
          },
          {
            id: 'plans',
            label: 'Wallet Recharge Plans',
          },
          {
            id: 'settings',
            label: 'Gateway & Fee Settings',
          },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeSubTab === tab.id}
            onClick={() => setActiveSubTab(tab.id as SubTab)}
            className={`admin-tab-pill ${activeSubTab === tab.id ? 'active' : ''}`}
          >
            <span>{tab.label}</span>
            {tab.count !== undefined && <span className="admin-tab-count">{tab.count}</span>}
          </button>
        ))}
      </div>

      {/* ==================== TAB 1: GATEWAY LEDGER ==================== */}
      {activeSubTab === 'transactions' && (
        <>
          <div className="overview-metrics-grid" style={{ marginBottom: '1.25rem' }}>
            <div className="dashboard-card metric-box">
              <div className="metric-num" style={{ color: '#16A34A' }}>
                ₹{Number(summary.netRevenue || 0).toLocaleString('en-IN')}
              </div>
              <div className="font-semibold text-dark">Net Collected Revenue</div>
              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                Gross ₹{Number(summary.grossCollected || 0).toLocaleString('en-IN')} • {summary.paidCount || 0} Paid
              </div>
            </div>
            <div className="dashboard-card metric-box">
              <div className="metric-num" style={{ color: '#EA580C' }}>
                ₹{Number(summary.gatewayCollected || 0).toLocaleString('en-IN')}
              </div>
              <div className="font-semibold text-dark">Cashfree Gateway Volume</div>
              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                Wallet Share: ₹{Number(summary.walletCollected || 0).toLocaleString('en-IN')}
              </div>
            </div>
            <div className="dashboard-card metric-box">
              <div className="metric-num" style={{ color: '#B45309' }}>{summary.pendingCount || 0}</div>
              <div className="font-semibold text-dark">Pending Checkouts</div>
              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                {summary.failedDroppedCount || 0} failed / dropped / cancelled
              </div>
            </div>
            <div className="dashboard-card metric-box">
              <div className="metric-num" style={{ color: '#DC2626' }}>
                ₹{Number(summary.totalRefunded || 0).toLocaleString('en-IN')}
              </div>
              <div className="font-semibold text-dark">Total Refunded</div>
              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                Today: ₹{Number(summary.todayRevenue || 0).toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div className="dashboard-card">
            <div style={{ display: 'flex', gap: '0.75rem', marginBottom: '1rem', flexWrap: 'wrap', alignItems: 'center' }}>
              <div className="search-globally-box" style={{ flex: 1, minWidth: '220px' }}>
                <span className="search-icon">🔍</span>
                <input
                  type="text"
                  className="search-globally-input"
                  placeholder="Search Order ID, Cashfree ID, customer or reference..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              <select className="filter-select-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="ALL">All Statuses</option>
                <option value="PAID">Paid</option>
                <option value="PENDING">Pending</option>
                <option value="CREATED">Created</option>
                <option value="PARTIALLY_REFUNDED">Partially Refunded</option>
                <option value="REFUNDED">Refunded</option>
                <option value="FAILED">Failed</option>
                <option value="USER_DROPPED">User Dropped</option>
                <option value="CANCELLED">Cancelled</option>
              </select>

              <select className="filter-select-input" value={purposeFilter} onChange={(e) => setPurposeFilter(e.target.value)}>
                <option value="ALL">All Purposes</option>
                <option value="wallet_recharge">Wallet Recharge</option>
                <option value="product_order">Product Order</option>
                <option value="puja_booking">Online Puja</option>
                <option value="chadhava_booking">Chadhava Offering</option>
                <option value="chadhava_subscription">Chadhava Subscription</option>
                <option value="ai_chat_unlock">AI Chat Top-up</option>
              </select>

              <DateFilterControl
                value={ledgerDateFilter}
                onChange={setLedgerDateFilter}
                ariaLabel="Filter payment transactions by date"
              />
            </div>

            {loading ? (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>Loading gateway ledger...</div>
            ) : payments.length === 0 ? (
              <div style={{ padding: '2.5rem', textAlign: 'center', color: '#64748B' }}>No matching gateway transactions found.</div>
            ) : (
              <div className="table-responsive-wrapper">
                <table className="admin-data-table">
                  <thead>
                    <tr>
                      <th>ORDER / REF</th>
                      <th>CUSTOMER</th>
                      <th>PURPOSE &amp; ITEM</th>
                      <th>SPLIT BREAKDOWN</th>
                      <th>CASHFREE REF</th>
                      <th>STATUS</th>
                      <th>REFUNDED</th>
                      <th style={{ textAlign: 'right' }}>ACTIONS</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payments.map((tx) => {
                      const canReconcile = ['CREATED', 'PENDING', 'FAILED', 'USER_DROPPED'].includes(tx.status);
                      const remainingRefund = Math.max(0, Number(tx.netPayableAmount || 0) - Number(tx.refundedAmount || 0));
                      const canRefund = ['PAID', 'PARTIALLY_REFUNDED'].includes(tx.status) && remainingRefund > 0;
                      return (
                        <tr key={tx.paymentOrderId}>
                          <td>
                            <div className="font-mono font-semibold text-dark">{tx.paymentOrderId}</div>
                            <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                              {tx.referenceId ? `${tx.referenceType || 'Ref'}: ${tx.referenceId}` : 'Awaiting fulfillment'}
                            </div>
                          </td>
                          <td>
                            <div className="font-medium text-dark">{tx.customerName || 'Devotee'}</div>
                            <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                              {tx.customerPhone || tx.userId}
                            </div>
                          </td>
                          <td>
                            <div className="font-medium text-dark">
                              {tx.businessPayload?.planTitle ||
                                tx.businessPayload?.pujaTitle ||
                                (Array.isArray(tx.businessPayload?.items) && tx.businessPayload.items.length
                                  ? `${tx.businessPayload.items[0].title}${tx.businessPayload.items.length > 1 ? ` +${tx.businessPayload.items.length - 1}` : ''}`
                                  : tx.purpose)}
                            </div>
                            <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                              {tx.purpose} • {tx.createdAt ? new Date(tx.createdAt).toLocaleString('en-IN') : ''}
                            </div>
                          </td>
                          <td>
                            <div className="font-semibold text-dark">₹{Number(tx.netPayableAmount || 0).toLocaleString('en-IN')}</div>
                            <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                              GW: ₹{tx.gatewayAmount || 0} | W: ₹{tx.walletUsedAmount || 0} ({tx.paymentMethod || tx.paymentMode})
                            </div>
                          </td>
                          <td>
                            <div className="font-mono" style={{ fontSize: '0.78rem' }}>{tx.cfPaymentId || '—'}</div>
                            <div className="text-muted" style={{ fontSize: '0.7rem' }}>
                              CF Order: {tx.cfOrderId || '—'}
                            </div>
                          </td>
                          <td>
                            <span className={`status-pill ${STATUS_BADGE_MAP[tx.status] || 'status-review'}`}>
                              {tx.status}
                            </span>
                          </td>
                          <td className="font-medium" style={{ color: Number(tx.refundedAmount || 0) > 0 ? '#DC2626' : '#64748B' }}>
                            ₹{Number(tx.refundedAmount || 0).toLocaleString('en-IN')}
                          </td>
                          <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                            <button className="table-link-btn" onClick={() => handleOpenInspect(tx)} style={{ marginRight: '0.45rem' }}>
                              Inspect
                            </button>
                            {canReconcile && (
                              <button
                                className="table-link-btn"
                                disabled={actionBusyId === tx.paymentOrderId}
                                onClick={() => handleReconcile(tx.paymentOrderId)}
                                style={{ marginRight: '0.45rem', color: '#B45309' }}
                              >
                                {actionBusyId === tx.paymentOrderId ? '...' : 'Reconcile'}
                              </button>
                            )}
                            {canRefund && (
                              <button
                                className="table-link-btn"
                                style={{ color: '#DC2626' }}
                                onClick={() => handleOpenRefundModal(tx)}
                              >
                                Refund
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {/* ==================== TAB 2: ASTROLOGER PAYOUTS ==================== */}
      {activeSubTab === 'payouts' && (
        <div className="dashboard-card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <h2 className="card-heading" style={{ margin: 0 }}>Astrologer Withdrawal Settlement Queue</h2>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
              <select className="filter-select-input" value={payoutStatusFilter} onChange={(e) => setPayoutStatusFilter(e.target.value)}>
                <option value="ALL">All Statuses</option>
                <option value="REQUESTED">Requested</option>
                <option value="PROCESSING">Processing</option>
                <option value="PAID">Paid</option>
                <option value="REJECTED">Rejected</option>
              </select>
              <DateFilterControl
                value={payoutDateFilter}
                onChange={setPayoutDateFilter}
                ariaLabel="Filter astrologer payouts by date"
              />
            </div>
          </div>

          <div className="table-responsive-wrapper">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>PAYOUT ID</th>
                  <th>ASTROLOGER</th>
                  <th>DESTINATION</th>
                  <th>REQUESTED / DEDUCTIONS</th>
                  <th>NET PAYABLE</th>
                  <th>STATUS / UTR</th>
                  <th style={{ textAlign: 'right' }}>ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                {payouts.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '2rem', color: '#64748B' }}>
                      No astrologer payout requests in this filter.
                    </td>
                  </tr>
                ) : (
                  payouts.map((po) => (
                    <tr key={po.payoutId}>
                      <td className="font-mono font-semibold text-dark">{po.payoutId}</td>
                      <td>
                        <div className="font-medium text-dark">{po.astrologerName}</div>
                        <div className="text-muted" style={{ fontSize: '0.72rem' }}>ID: {po.astrologerId}</div>
                      </td>
                      <td>
                        <div className="font-medium text-dark">{po.payoutMode}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {po.payoutMode === 'UPI' ? po.payoutUpiId : `${po.bankAccountNumber} (${po.bankIfscCode})`}
                        </div>
                      </td>
                      <td>
                        <div>₹{po.requestedAmount}</div>
                        <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                          Fee ₹{po.platformFeeAmount || 0} • TDS ₹{po.tdsAmount || 0}
                        </div>
                      </td>
                      <td className="font-bold text-dark">₹{po.netPayoutAmount}</td>
                      <td>
                        <span className={`status-pill ${po.status === 'PAID' ? 'status-ready' : po.status === 'REJECTED' ? 'status-review' : 'status-scheduled'}`}>
                          {po.status}
                        </span>
                        {po.utrReference && (
                          <div className="font-mono text-muted" style={{ fontSize: '0.72rem', marginTop: '2px' }}>
                            UTR: {po.utrReference}
                          </div>
                        )}
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        {['REQUESTED', 'PROCESSING'].includes(po.status) ? (
                          <>
                            {po.status === 'REQUESTED' && (
                              <button
                                className="table-link-btn"
                                style={{ marginRight: '0.45rem' }}
                                onClick={() => handleProcessPayout(po.payoutId, 'PROCESSING')}
                              >
                                Mark Processing
                              </button>
                            )}
                            <button
                              className="table-link-btn"
                              style={{ marginRight: '0.45rem', color: '#15803D' }}
                              onClick={() => {
                                setPayoutActionTarget({ payout: po, nextStatus: 'PAID' });
                                setUtrInput('');
                                setAdminNoteInput('');
                              }}
                            >
                              Settle (UTR)
                            </button>
                            <button
                              className="table-link-btn"
                              style={{ color: '#DC2626' }}
                              onClick={() => {
                                setPayoutActionTarget({ payout: po, nextStatus: 'REJECTED' });
                                setUtrInput('');
                                setAdminNoteInput('');
                              }}
                            >
                              Reject
                            </button>
                          </>
                        ) : (
                          <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                            {po.processedBy || 'Settled'}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ==================== TAB 3: WALLET PLANS ==================== */}
      {activeSubTab === 'plans' && (
        <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1.4fr) minmax(300px, 1fr)', gap: '1.25rem' }}>
          <div className="dashboard-card">
            <h2 className="card-heading">Active &amp; Archived Wallet Recharge Packs</h2>
            <div className="table-responsive-wrapper">
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>PACK</th>
                    <th>PRICE / BONUS</th>
                    <th>TOTAL CREDIT</th>
                    <th>STATUS</th>
                    <th style={{ textAlign: 'right' }}>ACTIONS</th>
                  </tr>
                </thead>
                <tbody>
                  {walletPlans.map((p) => (
                    <tr key={p.planId || p._id}>
                      <td>
                        <div className="font-semibold text-dark">{p.title}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>{p.subtitle}</div>
                      </td>
                      <td>
                        ₹{p.amount} (+₹{p.bonusAmount || 0})
                      </td>
                      <td className="font-bold" style={{ color: '#15803D' }}>₹{p.totalCredit}</td>
                      <td>
                        <span className={`status-pill ${p.isActive !== false ? 'status-ready' : 'status-review'}`}>
                          {p.isActive !== false ? 'Active' : 'Inactive'}
                        </span>
                      </td>
                      <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                        <button
                          className="table-link-btn"
                          style={{ marginRight: '0.45rem' }}
                          onClick={() => {
                            setEditingPlan(p);
                            setPlanForm({
                              planId: p.planId || '',
                              title: p.title || '',
                              subtitle: p.subtitle || '',
                              amount: String(p.amount || ''),
                              bonusAmount: String(p.bonusAmount || 0),
                              popularTag: p.popularTag || '',
                              badgeColor: p.badgeColor || '#9E1B22',
                              isActive: p.isActive !== false,
                            });
                          }}
                        >
                          Edit
                        </button>
                        <button
                          className="table-link-btn"
                          style={{ color: '#DC2626' }}
                          onClick={async () => {
                            await deleteAdminWalletPlan(p.planId || p._id);
                            showToast('success', 'Wallet plan deleted');
                            loadPlans();
                          }}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form className="dashboard-card" onSubmit={handleSavePlan}>
            <h2 className="card-heading">{editingPlan ? `Edit Pack: ${editingPlan.title}` : 'Create Wallet Recharge Pack'}</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <input
                required
                className="filter-select-input"
                placeholder="Pack Title (e.g. Vedic Seeker)"
                value={planForm.title}
                onChange={(e) => setPlanForm({ ...planForm, title: e.target.value })}
              />
              <input
                className="filter-select-input"
                placeholder="Subtitle"
                value={planForm.subtitle}
                onChange={(e) => setPlanForm({ ...planForm, subtitle: e.target.value })}
              />
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                <input
                  required
                  type="number"
                  min="1"
                  className="filter-select-input"
                  placeholder="Amount (₹)"
                  value={planForm.amount}
                  onChange={(e) => setPlanForm({ ...planForm, amount: e.target.value })}
                />
                <input
                  type="number"
                  min="0"
                  className="filter-select-input"
                  placeholder="Bonus (₹)"
                  value={planForm.bonusAmount}
                  onChange={(e) => setPlanForm({ ...planForm, bonusAmount: e.target.value })}
                />
              </div>
              <input
                className="filter-select-input"
                placeholder="Badge Tag (e.g. POPULAR, BEST VALUE)"
                value={planForm.popularTag}
                onChange={(e) => setPlanForm({ ...planForm, popularTag: e.target.value })}
              />
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
                <input
                  type="checkbox"
                  checked={planForm.isActive}
                  onChange={(e) => setPlanForm({ ...planForm, isActive: e.target.checked })}
                />
                Active in Mobile Recharge Screen
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button type="submit" className="primary-publish-btn" style={{ flex: 1 }}>
                  {editingPlan ? 'Save Changes' : 'Add Pack'}
                </button>
                {editingPlan && (
                  <button
                    type="button"
                    className="secondary-outline-btn"
                    onClick={() => {
                      setEditingPlan(null);
                      setPlanForm({
                        planId: '',
                        title: '',
                        subtitle: '',
                        amount: '',
                        bonusAmount: '0',
                        popularTag: '',
                        badgeColor: '#9E1B22',
                        isActive: true,
                      });
                    }}
                  >
                    Cancel
                  </button>
                )}
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ==================== TAB 4: GATEWAY & FEE SETTINGS ==================== */}
      {activeSubTab === 'settings' && (
        <form className="dashboard-card" onSubmit={handleSaveSettings}>
          <h2 className="card-heading">Checkout Modes, Shipping Thresholds &amp; Payout Rules</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
            {[
              { key: 'cashfreeEnabled', label: 'Cashfree Online Checkout' },
              { key: 'walletEnabled', label: 'Rudhvi Wallet Payments' },
              { key: 'hybridSplitEnabled', label: 'Wallet + Cashfree Split' },
              { key: 'upiEnabled', label: 'Cashfree UPI' },
              { key: 'cardsEnabled', label: 'Cashfree Debit / Credit Cards' },
              { key: 'netbankingEnabled', label: 'Cashfree NetBanking' },
              { key: 'walletsEnabled', label: 'Cashfree App Wallets' },
            ].map((toggle) => (
              <label
                key={toggle.key}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  padding: '0.75rem',
                  border: '1px solid #E5E7EB',
                  borderRadius: '8px',
                  fontSize: '0.85rem',
                  fontWeight: 600,
                }}
              >
                <span>{toggle.label}</span>
                <input
                  type="checkbox"
                  checked={Boolean(settingsForm[toggle.key])}
                  onChange={(e) => setSettingsForm({ ...settingsForm, [toggle.key]: e.target.checked })}
                />
              </label>
            ))}
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            {[
              { key: 'minRechargeAmount', label: 'Min Wallet Recharge (₹)' },
              { key: 'maxRechargeAmount', label: 'Max Wallet Recharge (₹)' },
              { key: 'freeShippingThreshold', label: 'Free Shipping Threshold (₹)' },
              { key: 'flatShippingFee', label: 'Flat Delivery Fee (₹)' },
              { key: 'aiUnlockPrice', label: 'AI Chat Unlock Price (₹)' },
              { key: 'minAstrologerPayout', label: 'Min Astrologer Payout (₹)' },
              { key: 'platformFeePercentage', label: 'Payout Platform Fee (%)' },
              { key: 'tdsPercentage', label: 'Payout TDS (%)' },
              { key: 'refundWindowHours', label: 'Self-Refund Window (Hours)' },
            ].map((field) => (
              <div key={field.key}>
                <label className="text-muted" style={{ display: 'block', fontSize: '0.75rem', marginBottom: '0.3rem', fontWeight: 600 }}>
                  {field.label}
                </label>
                <input
                  type="number"
                  className="filter-select-input"
                  style={{ width: '100%' }}
                  value={settingsForm[field.key] ?? 0}
                  onChange={(e) => setSettingsForm({ ...settingsForm, [field.key]: e.target.value })}
                />
              </div>
            ))}
          </div>

          <div style={{ marginTop: '1.25rem' }}>
            <button type="submit" className="primary-publish-btn" disabled={savingSettings}>
              {savingSettings ? 'Saving Settings...' : 'Save Payment Settings'}
            </button>
          </div>
        </form>
      )}

      {/* ==================== INSPECT MODAL ==================== */}
      {inspectTx && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999,
            padding: '1rem',
          }}
        >
          <div className="dashboard-card" style={{ width: '100%', maxWidth: '720px', maxHeight: '88vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <div>
                <h2 className="card-heading" style={{ margin: 0 }}>{inspectTx.paymentOrderId}</h2>
                <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                  {inspectTx.purpose} • {inspectTx.status}
                </div>
              </div>
              <button className="secondary-outline-btn" onClick={() => setInspectTx(null)}>Close</button>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem', fontSize: '0.85rem', marginBottom: '1rem' }}>
              <div><strong>CF Order ID:</strong> {inspectTx.cfOrderId || '—'}</div>
              <div><strong>CF Payment ID:</strong> {inspectTx.cfPaymentId || '—'}</div>
              <div><strong>Gross Amount:</strong> ₹{inspectTx.grossAmount || 0}</div>
              <div><strong>Coupon / Combo:</strong> -₹{(inspectTx.couponDiscount || 0) + (inspectTx.comboDiscount || 0)}</div>
              <div><strong>Delivery Fee:</strong> ₹{inspectTx.deliveryFee || 0}</div>
              <div><strong>Net Payable:</strong> ₹{inspectTx.netPayableAmount || 0}</div>
              <div><strong>Wallet Share:</strong> ₹{inspectTx.walletUsedAmount || 0} {inspectTx.walletRefundedOnFail ? '(Reversed)' : ''}</div>
              <div><strong>Cashfree Gateway Share:</strong> ₹{inspectTx.gatewayAmount || 0}</div>
            </div>

            {Array.isArray(inspectTx.refunds) && inspectTx.refunds.length > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '0.92rem', marginBottom: '0.5rem' }}>Refund Entries</h3>
                {inspectTx.refunds.map((rf: any, i: number) => (
                  <div key={rf.refundId || i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.5rem', border: '1px solid #E5E7EB', borderRadius: '6px', marginBottom: '0.4rem', fontSize: '0.8rem' }}>
                    <div>
                      <strong>{rf.refundId}</strong> • ₹{rf.amount} via {rf.refundTo} • <span>{rf.status}</span>
                      <div className="text-muted">{rf.reason}</div>
                    </div>
                    {rf.refundTo === 'gateway' && (
                      <button
                        className="table-link-btn"
                        disabled={actionBusyId === rf.refundId}
                        onClick={() => handleSyncRefund(inspectTx.paymentOrderId, rf.refundId)}
                      >
                        Sync Refund
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}

            {Array.isArray(inspectTx.webhookEvents) && inspectTx.webhookEvents.length > 0 && (
              <div style={{ marginBottom: '1rem' }}>
                <h3 style={{ fontSize: '0.92rem', marginBottom: '0.4rem' }}>Webhook Logs</h3>
                {inspectTx.webhookEvents.map((ev: any, idx: number) => (
                  <div key={idx} style={{ padding: '0.45rem', backgroundColor: '#F8FAFC', borderRadius: '6px', marginBottom: '0.35rem', fontSize: '0.75rem' }}>
                    <strong>{ev.eventType}</strong> ({ev.signatureVerified ? 'Verified HMAC' : 'Unverified'}) • {ev.receivedAt ? new Date(ev.receivedAt).toLocaleString('en-IN') : ''}
                  </div>
                ))}
              </div>
            )}

            {Array.isArray(inspectTx.auditLogs) && inspectTx.auditLogs.length > 0 && (
              <div>
                <h3 style={{ fontSize: '0.92rem', marginBottom: '0.4rem' }}>Audit Trail</h3>
                {inspectTx.auditLogs.map((a: any, idx: number) => (
                  <div key={idx} style={{ fontSize: '0.78rem', padding: '0.25rem 0', borderBottom: '1px solid #F1F5F9' }}>
                    <strong>{a.action}</strong> ({a.actor}) — {a.note} <span className="text-muted">({a.timestamp ? new Date(a.timestamp).toLocaleString('en-IN') : ''})</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ==================== REFUND MODAL ==================== */}
      {refundModalTx && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <form className="dashboard-card" style={{ width: '100%', maxWidth: '460px' }} onSubmit={handleSubmitRefund}>
            <h2 className="card-heading">Issue Full / Partial Refund</h2>
            <p className="text-muted" style={{ fontSize: '0.8rem', marginBottom: '0.85rem' }}>
              Order: <strong>{refundModalTx.paymentOrderId}</strong> • Remaining refundable: ₹
              {Math.max(0, Number(refundModalTx.netPayableAmount || 0) - Number(refundModalTx.refundedAmount || 0))}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <input
                type="number"
                required
                min="1"
                max={Math.max(1, Number(refundModalTx.netPayableAmount || 0) - Number(refundModalTx.refundedAmount || 0))}
                className="filter-select-input"
                value={refundAmount}
                onChange={(e) => setRefundAmount(e.target.value)}
                placeholder="Refund Amount (₹)"
              />
              <select
                className="filter-select-input"
                value={refundTo}
                onChange={(e) => setRefundTo(e.target.value as 'gateway' | 'wallet')}
              >
                {Number(refundModalTx.gatewayAmount || 0) > 0 && (
                  <option value="gateway">Cashfree Original Source (UPI / Card / NetBanking)</option>
                )}
                <option value="wallet">Instant Credit to Rudhvi Wallet</option>
              </select>
              <input
                type="text"
                className="filter-select-input"
                placeholder="Reason for refund"
                value={refundReason}
                onChange={(e) => setRefundReason(e.target.value)}
              />
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button type="button" className="secondary-outline-btn" onClick={() => setRefundModalTx(null)}>
                  Cancel
                </button>
                <button type="submit" className="primary-publish-btn" disabled={actionBusyId === refundModalTx.paymentOrderId}>
                  {actionBusyId === refundModalTx.paymentOrderId ? 'Processing...' : 'Confirm Refund'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {/* ==================== PAYOUT ACTION MODAL ==================== */}
      {payoutActionTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '1rem',
          }}
        >
          <div className="dashboard-card" style={{ width: '100%', maxWidth: '460px' }}>
            <h2 className="card-heading">
              {payoutActionTarget.nextStatus === 'PAID' ? 'Mark Payout Settled' : 'Reject Payout Request'}
            </h2>
            <p className="text-muted" style={{ fontSize: '0.82rem', marginBottom: '0.75rem' }}>
              {payoutActionTarget.payout.astrologerName} • Net Payable: ₹{payoutActionTarget.payout.netPayoutAmount}
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              {payoutActionTarget.nextStatus === 'PAID' && (
                <input
                  type="text"
                  className="filter-select-input"
                  placeholder="Bank / UPI UTR Reference Number"
                  value={utrInput}
                  onChange={(e) => setUtrInput(e.target.value)}
                />
              )}
              <input
                type="text"
                className="filter-select-input"
                placeholder={payoutActionTarget.nextStatus === 'PAID' ? 'Optional settlement note' : 'Rejection reason (refunds astrologer balance)'}
                value={adminNoteInput}
                onChange={(e) => setAdminNoteInput(e.target.value)}
              />
              <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                <button className="secondary-outline-btn" onClick={() => setPayoutActionTarget(null)}>
                  Cancel
                </button>
                <button
                  type="button"
                  className="primary-publish-btn"
                  disabled={actionBusyId === payoutActionTarget.payout.payoutId}
                  onClick={() =>
                    handleProcessPayout(
                      payoutActionTarget.payout.payoutId,
                      payoutActionTarget.nextStatus,
                      utrInput.trim() || undefined,
                      adminNoteInput.trim() || undefined
                    )
                  }
                >
                  Confirm {payoutActionTarget.nextStatus}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PaymentsManagementView;
