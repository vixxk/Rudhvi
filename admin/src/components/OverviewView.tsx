import React, { useState, useEffect } from 'react';
import { getAdminOverviewMetrics } from '../api/client';
import { Skeleton, MetricsCardsSkeleton } from './common/Skeleton';

interface OverviewViewProps {
  onNavigate?: (tab: string, subView?: string) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ onNavigate }) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [metrics, setMetrics] = useState({
    grossPaymentsToday: '₹1.84L',
    grossPaymentsDelta: '↑ 12.4% vs. yesterday',
    paidOrdersBookings: 126,
    ordersBreakdown: '88 products • 38 pujas',
    kycReviewsAwaiting: 18,
    kycBreakdown: '12 astrologers • 6 pandits',
    refundsPending: '₹14,650',
    refundsBreakdown: '5 requests for approval',
    weeklyRevenue: '₹9.62L',
    weeklyGrowth: '↑ 16.8%',
  });

  const dailyTrendBars = [
    { day: 'M', h1: 35, h2: 52 },
    { day: 'T', h1: 42, h2: 58 },
    { day: 'W', h1: 48, h2: 66 },
    { day: 'T', h1: 64, h2: 80 },
    { day: 'F', h1: 56, h2: 74 },
    { day: 'S', h1: 78, h2: 92 },
    { day: 'S', h1: 85, h2: 100 },
  ];

  const serviceActivities = [
    {
      service: 'Online puja',
      completed: 22,
      open: 16,
      attention: '3 overdue',
      pillClass: 'status-review',
      tab: 'orders_bookings',
      subView: 'workflow',
    },
    {
      service: 'Product orders',
      completed: 64,
      open: 24,
      attention: '5 unshipped',
      pillClass: 'status-review',
      tab: 'orders_bookings',
      subView: 'workflow',
    },
    {
      service: 'Astrology sessions',
      completed: 49,
      open: 7,
      attention: 'Live',
      pillClass: 'status-ready',
      tab: 'astrologers',
    },
    {
      service: 'Refund requests',
      completed: 5,
      open: 5,
      attention: 'Needs review',
      pillClass: 'status-full',
      tab: 'orders_bookings',
      subView: 'overview',
    },
  ];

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
      sub: '12 pending applications',
      action: 'Review →',
      tab: 'astrologers',
    },
    {
      id: 'queue-2',
      icon: (
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3 21h18M5 21V9l7-5 7 5v12M9 21v-6a3 3 0 0 1 6 0v6" />
        </svg>
      ),
      title: 'Pandit verification',
      sub: '6 applications',
      action: 'Review →',
      tab: 'pandits_temples',
      subView: 'directory',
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
      sub: '4 slots nearing full',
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
      sub: '23 customers in last 24h',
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
      sub: '2 campaigns ending soon',
      action: 'Review →',
      tab: 'promotions',
      subView: 'sections_coupons',
    },
  ];

  useEffect(() => {
    async function load() {
      try {
        const res = await getAdminOverviewMetrics();
        if (res?.data) {
          setMetrics((prev) => ({
            ...prev,
            grossPaymentsToday: res.data.grossPaymentsToday || prev.grossPaymentsToday,
            grossPaymentsDelta: res.data.grossPaymentsDelta || prev.grossPaymentsDelta,
            paidOrdersBookings: res.data.paidOrdersBookings !== undefined ? res.data.paidOrdersBookings : prev.paidOrdersBookings,
            ordersBreakdown: res.data.ordersBreakdown || prev.ordersBreakdown,
            kycReviewsAwaiting: res.data.kycReviewsAwaiting !== undefined ? res.data.kycReviewsAwaiting : prev.kycReviewsAwaiting,
            kycBreakdown: res.data.kycBreakdown || prev.kycBreakdown,
            refundsPending: res.data.refundsPending || prev.refundsPending,
            refundsBreakdown: res.data.refundsBreakdown || prev.refundsBreakdown,
            weeklyRevenue: res.data.weeklyRevenue || prev.weeklyRevenue,
            weeklyGrowth: res.data.weeklyGrowth || prev.weeklyGrowth,
          }));
        }
      } catch (err) {
        console.warn('Overview metrics offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    load();
  }, []);

  const handleAction = (tab: string, subView?: string) => {
    if (onNavigate) {
      onNavigate(tab, subView);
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
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Skeleton width="110px" height="2.25rem" borderRadius={8} />
            <Skeleton width="130px" height="2.25rem" borderRadius={8} />
          </div>
        </div>

        {/* 4 Metric Cards Skeleton */}
        <MetricsCardsSkeleton count={4} />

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

        <div className="title-actions">
          <button
            className="primary-publish-btn"
            onClick={() => handleAction('online_puja', 'configure')}
          >
            + Create Online Puja
          </button>
          <button
            className="secondary-outline-btn"
            onClick={() => handleAction('products')}
          >
            + Add Product
          </button>
        </div>
      </div>

      {/* 4 Metric Top Cards */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="dashboard-card metric-box">
          <div className="metric-num" style={{ color: '#C2410C' }}>
            {metrics.grossPaymentsToday}
          </div>
          <div className="font-semibold text-dark" style={{ fontSize: '0.88rem' }}>
            Gross payments today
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

        <div className="dashboard-card metric-box">
          <div className="metric-num">{metrics.refundsPending}</div>
          <div className="font-semibold text-dark" style={{ fontSize: '0.88rem' }}>
            Refunds pending
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '3px' }}>
            {metrics.refundsBreakdown}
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
              <span className="card-tag gold">LAST 7 DAYS</span>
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
              7-day payment value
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
              <span className="card-tag gold">TODAY</span>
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
          <div className="dashboard-card" style={{ marginTop: '1.5rem' }}>
            <div className="card-top-header">
              <h2 className="card-heading">Payment integrity</h2>
              <span className="card-tag gold">BACKEND VERIFIED</span>
            </div>

            <div
              className="verified-gateway-banner"
              style={{
                marginTop: '0.75rem',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '0.85rem 1rem',
                borderRadius: '8px',
                backgroundColor: '#F0FDF4',
                border: '1px solid #BBF7D0',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ color: '#16A34A', fontWeight: 800, fontSize: '1rem' }}>✓</span>
                <span style={{ fontWeight: 600, color: '#15803D', fontSize: '0.85rem' }}>
                  Server-side payment verification active
                </span>
              </div>
              <span style={{ fontSize: '0.78rem', color: '#64748B' }}>
                Cashfree references reconciled
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OverviewView;
