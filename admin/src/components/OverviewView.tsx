import React, { useState, useEffect } from 'react';
import {
  getAdminOverviewMetrics,
  getRevisionSeedStatus,
  runRevisionSeedOnce,
} from '../api/client';
import { Skeleton, MetricsCardsSkeleton } from './common/Skeleton';
import DateFilterControl from './common/DateFilterControl';
import {
  DEFAULT_DATE_FILTER,
  DateFilterState,
  formatDateFilterLabel,
  isDateFilterActive,
  resolveDateBounds,
} from '../utils/dateFilter';

interface OverviewViewProps {
  onNavigate?: (tab: string, subView?: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ onNavigate }) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [seedStatus, setSeedStatus] = useState<{
    seeded: boolean;
    seededAt?: string | null;
    summary?: Record<string, number> | null;
    databaseConnected?: boolean;
  } | null>(null);
  const [isSeeding, setIsSeeding] = useState<boolean>(false);
  const [seedNotice, setSeedNotice] = useState<string | null>(null);
  const [metrics, setMetrics] = useState({
    grossPaymentsToday: '₹0',
    grossPaymentsDelta: '₹0 recorded today',
    paidOrdersBookings: 0,
    ordersBreakdown: '0 orders • 0 pujas • 0 consultations',
    kycReviewsAwaiting: 0,
    kycBreakdown: '0 astrologers • 0 pandits',
    activeShipments: '0',
    activeShipmentsBreakdown: '0 shipped • 0 open orders',
    weeklyRevenue: '₹0',
    weeklyGrowth: '0 sessions/orders (7d)',
    abandonedCartsCount: 0,
    abandonedCartsLast24h: 0,
    activeCouponsCount: 0,
    openPujaSlots: 0,
    dailyTrendBars: [] as Array<{ day: string; h1: number; h2: number; count?: number; amount?: number }>,
    serviceActivities: [] as Array<{
      service: string;
      completed: number;
      open: number;
      attention: string;
      pillClass: string;
      tab: string;
      subView?: string;
    }>,
    paymentIntegrity: {
      configured: true,
      environment: 'sandbox',
      paidGatewayCount: 0,
      pendingGatewayCount: 0,
      failedDroppedCount: 0,
      totalGatewayRefunded: 0,
      pendingPayoutsCount: 0,
    },
  });

  const dailyTrendBars = metrics.dailyTrendBars;
  const serviceActivities = metrics.serviceActivities;

  const actionQueue: Array<{
    id: string;
    icon: React.ReactNode;
    title: string;
    sub: string;
    action: string;
    tab: string;
    subView?: string;
  }> = [
    {
      id: 'queue-1',
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <polyline points="20 6 9 17 4 12" />
        </svg>
      ),
      title: 'Astrologer KYC',
      sub: `${metrics.kycReviewsAwaiting} awaiting review (${metrics.kycBreakdown})`,
      action: 'Review →',
      tab: 'astrologers',
    },
    {
      id: 'queue-3',
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="9" />
          <polyline points="12 7 12 12 15 14" />
        </svg>
      ),
      title: 'Puja slots',
      sub: `${metrics.openPujaSlots} open slot(s) configured`,
      action: 'Manage →',
      tab: 'online_puja',
      subView: 'configure',
    },
    {
      id: 'queue-4',
      icon: (
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <rect x="5" y="2" width="14" height="20" rx="2" ry="2" />
          <line x1="12" y1="18" x2="12.01" y2="18" />
        </svg>
      ),
      title: 'Abandoned checkouts',
      sub: `${metrics.abandonedCartsLast24h} in last 24h • ${metrics.abandonedCartsCount} total`,
      action: 'Recover →',
      tab: 'abandoned_carts',
    },
    {
      id: 'queue-5',
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M12 2l2.4 7.2L22 12l-7.6 2.8L12 22l-2.4-7.2L2 12l7.6-2.8z" />
        </svg>
      ),
      title: 'Homepage offers',
      sub: `${metrics.activeCouponsCount} active campaign(s)`,
      action: 'Review →',
      tab: 'promotions',
      subView: 'sections_coupons',
    },
  ];

  useEffect(() => {
    async function load() {
      try {
        const bounds = resolveDateBounds(dateFilter);
        const [res, seedRes] = await Promise.all([
          getAdminOverviewMetrics(
            isDateFilterActive(dateFilter)
              ? { from: bounds.fromIso, to: bounds.toIso }
              : undefined
          ),
          getRevisionSeedStatus().catch(() => null),
        ]);
        if (seedRes?.data) {
          setSeedStatus(seedRes.data);
        }
        if (res?.data) {
          setMetrics((prev) => ({
            ...prev,
            grossPaymentsToday: res.data.grossPaymentsToday ?? prev.grossPaymentsToday,
            grossPaymentsDelta: res.data.grossPaymentsDelta ?? prev.grossPaymentsDelta,
            paidOrdersBookings: res.data.paidOrdersBookings ?? prev.paidOrdersBookings,
            ordersBreakdown: res.data.ordersBreakdown ?? prev.ordersBreakdown,
            kycReviewsAwaiting: res.data.kycReviewsAwaiting ?? prev.kycReviewsAwaiting,
            kycBreakdown: res.data.kycBreakdown ?? prev.kycBreakdown,
            activeShipments: res.data.activeShipments ?? prev.activeShipments,
            activeShipmentsBreakdown: res.data.activeShipmentsBreakdown ?? prev.activeShipmentsBreakdown,
            weeklyRevenue: res.data.weeklyRevenue ?? prev.weeklyRevenue,
            weeklyGrowth: res.data.weeklyGrowth ?? prev.weeklyGrowth,
            abandonedCartsCount: res.data.abandonedCartsCount ?? prev.abandonedCartsCount,
            abandonedCartsLast24h: res.data.abandonedCartsLast24h ?? prev.abandonedCartsLast24h,
            activeCouponsCount: res.data.activeCouponsCount ?? prev.activeCouponsCount,
            openPujaSlots: res.data.openPujaSlots ?? prev.openPujaSlots,
            dailyTrendBars: Array.isArray(res.data.dailyTrendBars) ? res.data.dailyTrendBars : prev.dailyTrendBars,
            serviceActivities: Array.isArray(res.data.serviceActivities) ? res.data.serviceActivities : prev.serviceActivities,
            paymentIntegrity: res.data.paymentIntegrity
              ? {
                  ...prev.paymentIntegrity,
                  ...res.data.paymentIntegrity,
                }
              : prev.paymentIntegrity,
          }));
        }
      } catch (err) {
        console.warn('Overview metrics load error:', err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, [dateFilter]);

  const handleAction = (tab: string, subView?: string) => {
    if (onNavigate) {
      onNavigate(tab, subView);
    }
  };

  const handleSeedDemoOnce = async () => {
    if (seedStatus?.seeded || isSeeding) return;
    try {
      setIsSeeding(true);
      setSeedNotice(null);
      const res = await runRevisionSeedOnce();
      const data = res?.data;
      if (data) {
        setSeedStatus({
          seeded: Boolean(data.seeded),
          seededAt: data.seededAt || new Date().toISOString(),
          summary: data.summary || null,
          databaseConnected: true,
        });
      }
      setSeedNotice(res?.message || 'Revision demo data seeded once cleanly.');
    } catch (err: any) {
      setSeedNotice(err?.message || 'Unable to seed demo data right now.');
    } finally {
      setIsSeeding(false);
    }
  };

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        {/* Title Header Skeleton */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '45%' }}>
            <Skeleton width="55%" height="2rem" />
            <Skeleton width="85%" height="0.9rem" />
          </div>
        </div>

        {/* 3 Metric Cards Skeleton */}
        <MetricsCardsSkeleton count={3} />

        {/* Chart & Service Activities Skeleton Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '1.5rem', marginBottom: '1.75rem' }}>
          <div className="skeleton-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '280px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Skeleton width="40%" height="1.1rem" />
              <Skeleton width="20%" height="0.8rem" />
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', flex: 1, padding: '1rem 0' }}>
              {Array.from({ length: 7 }).map((_, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '0.5rem', flex: 1 }}>
                  <Skeleton width="28px" height={`${50 + (i % 3) * 25}%`} borderRadius={4} />
                  <Skeleton width="16px" height="0.75rem" />
                </div>
              ))}
            </div>
          </div>

          <div className="skeleton-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem', height: '280px' }}>
            <Skeleton width="50%" height="1.1rem" />
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', flex: 1 }}>
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Skeleton width="45%" height="0.85rem" />
                  <Skeleton width="20%" height="1.1rem" borderRadius={12} />
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Action Queue Skeleton */}
        <div className="skeleton-card" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          <Skeleton width="30%" height="1.1rem" />
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} style={{ padding: '0.85rem', border: '1px solid #EAE5DC', borderRadius: 8, display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <Skeleton width="70%" height="0.9rem" />
                <Skeleton width="50%" height="0.75rem" />
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      {/* Title Header */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Operations Dashboard</h1>
          <p className="view-main-subtitle">
            A live view of commerce, consultation and service operations.
          </p>
        </div>
        <div className="title-actions" style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
          <DateFilterControl
            value={dateFilter}
            onChange={setDateFilter}
            allLabel="All Time (Default)"
            ariaLabel="Filter dashboard metrics by date"
          />
          {seedStatus && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem', flexWrap: 'wrap' }}>
              {seedStatus.seeded ? (
                <span
                  className="status-pill active"
                  title={
                    seedStatus.seededAt
                      ? `Seeded once at ${new Date(seedStatus.seededAt).toLocaleString('en-IN')}`
                      : 'Seeded once in MongoDB'
                  }
                >
                  ✓ Revision Demo Seeded (Once)
                </span>
              ) : (
                <button
                  type="button"
                  className="primary-action-btn"
                  disabled={isSeeding || seedStatus.databaseConnected === false}
                  onClick={handleSeedDemoOnce}
                >
                  {isSeeding ? 'Seeding DB...' : '+ Seed Revision Demo Data (Once)'}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {seedNotice && (
        <div
          className="dashboard-card"
          style={{
            marginBottom: '1rem',
            padding: '0.75rem 1rem',
            backgroundColor: '#ECFDF5',
            borderColor: '#A7F3D0',
            color: '#065F46',
            fontSize: '0.85rem',
            fontWeight: 600,
          }}
        >
          {seedNotice}
        </div>
      )}

      {/* 3 Metric Top Cards */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem', gridTemplateColumns: 'repeat(3, 1fr)' }}>
        <div className="dashboard-card metric-box">
          <div className="metric-num" style={{ color: '#C2410C' }}>
            {metrics.grossPaymentsToday}
          </div>
          <div className="font-semibold text-dark" style={{ fontSize: '0.88rem' }}>
            {isDateFilterActive(dateFilter)
              ? `Gross payments (${formatDateFilterLabel(dateFilter)})`
              : 'Gross payments today'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '3px' }}>
            {metrics.grossPaymentsDelta}
          </div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num">{metrics.paidOrdersBookings}</div>
          <div className="font-semibold text-dark" style={{ fontSize: '0.88rem' }}>
            Paid orders & bookings
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '3px' }}>
            {metrics.ordersBreakdown}
          </div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num">{metrics.kycReviewsAwaiting}</div>
          <div className="font-semibold text-dark" style={{ fontSize: '0.88rem' }}>
            KYC reviews awaiting
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '3px' }}>
            {metrics.kycBreakdown}
          </div>
        </div>
      </div>

      {/* 2-Column Operations Layout */}
      <div className="puja-two-column-grid">
        {/* Left Column: Trends & Service Activity */}
        <div className="grid-column">
          {/* Card 1: Revenue & Booking Trends */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Revenue & booking trends</h2>
              <span className="card-tag gold">
                {isDateFilterActive(dateFilter)
                  ? formatDateFilterLabel(dateFilter).toUpperCase()
                  : 'LAST 7 DAYS'}
              </span>
            </div>

            {/* Stat Row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.25rem' }}>
              <span
                style={{
                  fontFamily: 'var(--font-sans)',
                  fontSize: '2rem',
                  fontWeight: 800,
                  color: '#1E293B',
                  letterSpacing: '-0.025em',
                }}
              >
                {metrics.weeklyRevenue}
              </span>
              <span
                className="status-pill status-ready"
                style={{ fontSize: '0.75rem', padding: '0.15rem 0.55rem' }}
              >
                {metrics.weeklyGrowth}
              </span>
            </div>
            <div className="text-muted" style={{ fontSize: '0.78rem', marginBottom: '1.25rem' }}>
              {isDateFilterActive(dateFilter)
                ? `Payment value (${formatDateFilterLabel(dateFilter)})`
                : '7-day payment value'}
            </div>

            {/* Bar Chart Visualization */}
            <div
              className="trends-chart-container"
              style={{
                display: 'flex',
                alignItems: 'flex-end',
                justifyContent: 'space-between',
                height: '150px',
                padding: '0 0.5rem 0.5rem 0.5rem',
                borderBottom: '1px solid #EAE5DC',
              }}
            >
              {dailyTrendBars.map((bar, idx) => (
                <div
                  key={idx}
                  style={{
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'center',
                    flex: 1,
                    gap: '4px',
                  }}
                >
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'flex-end',
                      gap: '4px',
                      height: '120px',
                    }}
                  >
                    <div
                      style={{
                        width: '14px',
                        height: `${bar.h1}%`,
                        background: 'linear-gradient(180deg, #FDBA74 0%, #EA580C 100%)',
                        borderRadius: '4px 4px 0 0',
                        transition: 'height 0.4s ease',
                      }}
                      title={`Bookings: ${bar.h1}%`}
                    />
                    <div
                      style={{
                        width: '14px',
                        height: `${bar.h2}%`,
                        background: 'linear-gradient(180deg, #EA580C 0%, #C2410C 100%)',
                        borderRadius: '4px 4px 0 0',
                        transition: 'height 0.4s ease',
                      }}
                      title={`Payments: ${bar.h2}%`}
                    />
                  </div>
                  <span
                    style={{
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      color: '#64748B',
                      marginTop: '6px',
                    }}
                  >
                    {bar.day}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Card 2: Service Activity Table */}
          <div className="dashboard-card" style={{ marginTop: '1.5rem' }}>
            <div className="card-top-header">
              <h2 className="card-heading">Service activity</h2>
              <span className="card-tag gold">
                {isDateFilterActive(dateFilter)
                  ? formatDateFilterLabel(dateFilter).toUpperCase()
                  : 'TODAY'}
              </span>
            </div>

            <div className="table-responsive-wrapper" style={{ marginTop: '0.5rem' }}>
              <table className="admin-data-table">
                <thead>
                  <tr>
                    <th>SERVICE</th>
                    <th>COMPLETED</th>
                    <th>OPEN</th>
                    <th>ATTENTION</th>
                  </tr>
                </thead>
                <tbody>
                  {serviceActivities.map((row, i) => (
                    <tr
                      key={i}
                      style={{ cursor: 'pointer' }}
                      onClick={() => handleAction(row.tab, row.subView)}
                    >
                      <td className="font-semibold text-dark">{row.service}</td>
                      <td className="font-medium text-dark">{row.completed}</td>
                      <td className="text-muted">{row.open}</td>
                      <td>
                        <span className={`status-pill ${row.pillClass}`}>
                          {row.attention}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Action Queue & Payment Integrity */}
        <div className="grid-column">
          {/* Card 3: Action Queue */}
          <div className="dashboard-card">
            <div className="card-top-header">
              <h2 className="card-heading">Action queue</h2>
              <span className="card-tag gold">NEEDS YOUR ATTENTION</span>
            </div>

            <div className="action-queue-list" style={{ marginTop: '0.5rem' }}>
              {actionQueue.map((item) => (
                <div
                  key={item.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0.85rem 0',
                    borderBottom: '1px solid var(--border-subtle)',
                  }}
                >
                  <div
                    style={{
                      width: '32px',
                      height: '32px',
                      borderRadius: '8px',
                      backgroundColor: '#FAF5EE',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      fontSize: '1rem',
                      marginRight: '12px',
                      color: 'var(--primary-btn, #C2410C)',
                      border: '1px solid #EAE5DC',
                      flexShrink: 0,
                    }}
                  >
                    {item.icon}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div className="font-semibold text-dark" style={{ fontSize: '0.88rem' }}>
                      {item.title}
                    </div>
                    <div className="text-muted" style={{ fontSize: '0.78rem' }}>
                      {item.sub}
                    </div>
                  </div>
                  <button
                    className="action-queue-btn"
                    onClick={() => handleAction(item.tab, item.subView)}
                  >
                    <span>{item.action.replace('→', '').trim()}</span>
                    <span className="btn-arrow-right">→</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Card 4: Payment Integrity */}
          {(() => {
            const integrity = metrics.paymentIntegrity;
            const envLabel = String(integrity?.environment || 'sandbox').toUpperCase();
            const isProd = envLabel === 'PRODUCTION';
            const isConfigured = integrity?.configured !== false;
            const paidCount = Number(integrity?.paidGatewayCount || 0);
            const pendingCount = Number(integrity?.pendingGatewayCount || 0);
            const refundedAmt = Number(integrity?.totalGatewayRefunded || 0);
            const pendingPayouts = Number(integrity?.pendingPayoutsCount || 0);
            const failedDropped = Number(integrity?.failedDroppedCount || 0);

            return (
              <div className="dashboard-card" style={{ marginTop: '1.5rem' }}>
                <div className="card-top-header">
                  <h2 className="card-heading">Payment integrity</h2>
                  <span className="card-tag gold">BACKEND VERIFIED</span>
                </div>

                <div className={`verified-gateway-banner${isConfigured ? '' : ' is-warning'}`}>
                  <div className="payment-integrity-status-group">
                    <span className="payment-integrity-icon" aria-hidden="true">
                      {isConfigured ? '✓' : '!'}
                    </span>
                    <span className="payment-integrity-status-text">
                      {isConfigured
                        ? 'Server-side Cashfree & Wallet verification active'
                        : 'Cashfree credentials missing — wallet verification active'}
                    </span>
                  </div>
                  <span className={`payment-integrity-env-pill${isProd ? ' is-prod' : ''}`}>
                    {envLabel}
                  </span>
                </div>

                <div className="payment-integrity-metrics">
                  <div className="payment-integrity-stat">
                    <div className={`payment-integrity-stat-value${paidCount > 0 ? ' is-paid' : ''}`}>
                      {paidCount}
                    </div>
                    <div className="payment-integrity-stat-label">Paid</div>
                  </div>
                  <div className="payment-integrity-stat">
                    <div className={`payment-integrity-stat-value${pendingCount > 0 ? ' is-pending' : ''}`}>
                      {pendingCount}
                    </div>
                    <div className="payment-integrity-stat-label">Pending</div>
                  </div>
                  <div className="payment-integrity-stat">
                    <div className="payment-integrity-stat-value">
                      ₹{refundedAmt.toLocaleString('en-IN')}
                    </div>
                    <div className="payment-integrity-stat-label">Refunded</div>
                  </div>
                  <div className="payment-integrity-stat">
                    <div className={`payment-integrity-stat-value${pendingPayouts > 0 ? ' is-payout' : ''}`}>
                      {pendingPayouts}
                    </div>
                    <div className="payment-integrity-stat-label">Payouts pending</div>
                  </div>
                </div>

                <div className="payment-integrity-footer">
                  <span className="payment-integrity-meta">
                    {failedDropped > 0
                      ? `${failedDropped} failed / dropped • Cashfree PG v3 synced`
                      : 'Cashfree PG v3 • Webhook & wallet ledger synced'}
                  </span>
                  {onNavigate && (
                    <button
                      type="button"
                      className="action-queue-btn"
                      onClick={() => onNavigate('payments')}
                    >
                      <span>Payments Suite</span>
                      <span className="btn-arrow-right">→</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })()}
        </div>
      </div>
    </div>
  );
};

export default OverviewView;
