import React, { useState, useEffect } from 'react';
import { getAdminOrdersOverview } from '../api/client';
import { Skeleton, MetricsCardsSkeleton, TableSkeleton } from './common/Skeleton';
import {
  useSearchFocusTarget,
  matchesFocusId,
  useAutoScrollToFocusedElement,
} from '../utils/searchFocus';
import DateFilterControl from './common/DateFilterControl';
import {
  DEFAULT_DATE_FILTER,
  DateFilterState,
  formatDateFilterLabel,
  isDateFilterActive,
  matchesDateFilter,
  resolveDateBounds,
} from '../utils/dateFilter';

interface OrdersBookingsOverviewProps {
  onSelectOrder?: (order: any) => void;
}

export const OrdersBookingsOverviewView: React.FC<OrdersBookingsOverviewProps> = ({
  onSelectOrder,
}) => {
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [metrics, setMetrics] = useState({
    ordersToday: 0,
    paidValueToday: '₹0',
    awaitingFulfilment: 0,
    activeShipments: '0',
  });

  const [orders, setOrders] = useState<any[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [selectedPayment, setSelectedPayment] = useState('All');
  const [selectedFulfilment, setSelectedFulfilment] = useState('All');
  const [activeMetricFilter, setActiveMetricFilter] = useState<'today' | 'paid_today' | 'awaiting' | 'dispatches' | null>(null);
  const { focusId, focusTs } = useSearchFocusTarget();

  useEffect(() => {
    async function loadOrders() {
      try {
        const bounds = resolveDateBounds(dateFilter);
        const res = await getAdminOrdersOverview(
          isDateFilterActive(dateFilter)
            ? { from: bounds.fromIso, to: bounds.toIso }
            : undefined
        );
        if (res?.data?.metrics) setMetrics(res.data.metrics);
        if (res?.data?.orders) setOrders(res.data.orders);
      } catch (err) {
        console.warn('Orders API offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadOrders();
  }, [dateFilter]);

  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    const rowsHtml = filteredOrders
      .map(
        (o, idx) => `
      <tr>
        <td style="text-align: center; color: #64748b;">${idx + 1}</td>
        <td>
          <strong style="color: #0f172a;">${o.id}</strong><br/>
          <span style="color: #64748b; font-size: 11px;">${o.orderType}</span>
        </td>
        <td style="color: #475569;">${o.customer}</td>
        <td style="color: #0f172a;">${o.itemService}</td>
        <td>
          <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 600; ${
            o.payment === 'Paid' ? 'background-color: #DCFCE7; color: #166534;' : 'background-color: #FEF3C7; color: #92400E;'
          }">
            ${o.payment}
          </span>
        </td>
        <td>
          <span style="display: inline-block; padding: 2px 8px; border-radius: 9999px; font-size: 11px; font-weight: 600; ${
            o.fulfilment === 'Completed' ? 'background-color: #DCFCE7; color: #166534;' : 'background-color: #DBEAFE; color: #1E40AF;'
          }">
            ${o.fulfilment}
          </span>
        </td>
        <td style="font-weight: 600; color: #0f172a;">${o.total}</td>
      </tr>
    `
      )
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Orders & Bookings - Export</title>
        <style>
          @page { size: A4 portrait; margin: 1.2cm; }
          * { box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 24px; color: #1e293b; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #ea580c; padding-bottom: 12px; margin-bottom: 14px; }
          .brand { font-size: 20px; font-weight: 800; color: #ea580c; letter-spacing: 0.5px; }
          .title { font-size: 16px; font-weight: 600; color: #0f172a; margin-top: 2px; }
          .filter-bar { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; font-size: 12px; color: #475569; margin-bottom: 16px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background-color: #f1f5f9; color: #334155; text-align: left; padding: 8px 10px; border-bottom: 1px solid #cbd5e1; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
          td { padding: 9px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
          tr:nth-child(even) { background-color: #fafaf9; }
          .footer { margin-top: 24px; font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="brand">Rudhvi Admin</div>
            <div class="title">Orders & Bookings Report</div>
          </div>
          <div style="text-align: right; font-size: 12px; color: #64748b;">
            <div><strong>Generated:</strong> ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
            <div><strong>Total Orders:</strong> ${filteredOrders.length}</div>
          </div>
        </div>

        <div class="filter-bar">
          <strong>Applied Filters:</strong>
          Type: <em>${selectedType}</em> |
          Date: <em>${formatDateFilterLabel(dateFilter)}</em> |
          Payment: <em>${selectedPayment}</em> |
          Fulfilment: <em>${selectedFulfilment}</em>
          ${searchQuery ? ` | Search: "<em>${searchQuery}</em>"` : ''}
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 30px; text-align: center;">#</th>
              <th>Order ID & Type</th>
              <th>Customer</th>
              <th>Item / Service</th>
              <th>Payment</th>
              <th>Fulfilment</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="7" style="text-align:center; padding: 24px; color: #64748b;">No orders match the applied filters.</td></tr>'}
          </tbody>
        </table>

        <div class="footer">
          <span>Confidential — Rudhvi Management Portal</span>
          <span>Total Records: ${filteredOrders.length}</span>
        </div>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    setTimeout(() => {
      printWindow.print();
    }, 300);
  };

  const todayDateStr = new Date().toDateString();

  const filteredOrders = orders
    .filter((o) => {
      const matchesQuery =
        !searchQuery ||
        o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
        o.itemService.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesType =
        selectedType === 'All' || o.orderType.toLowerCase().includes(selectedType.toLowerCase());
      const matchesPayment =
        selectedPayment === 'All' || o.payment.toLowerCase() === selectedPayment.toLowerCase();
      const matchesFulfilment =
        selectedFulfilment === 'All' || o.fulfilment.toLowerCase() === selectedFulfilment.toLowerCase();
      const matchesDate = matchesDateFilter(o.raw?.createdAt || o.raw?.updatedAt || o.createdAt, dateFilter);

      // Metric Card Filter Logic
      let matchesMetric = true;
      if (activeMetricFilter === 'today') {
        const orderDate = new Date(o.raw?.createdAt || o.raw?.updatedAt || 0).toDateString();
        matchesMetric = orderDate === todayDateStr;
      } else if (activeMetricFilter === 'paid_today') {
        const orderDate = new Date(o.raw?.createdAt || o.raw?.updatedAt || 0).toDateString();
        matchesMetric = orderDate === todayDateStr && (o.payment || '').toLowerCase() === 'paid';
      } else if (activeMetricFilter === 'awaiting') {
        const ful = (o.fulfilment || '').toLowerCase();
        matchesMetric =
          ful === 'confirmed' ||
          ful === 'sankalp chanted' ||
          ful === 'seva performed' ||
          ful === 'prasad packing' ||
          ful === 'packing' ||
          ful === 'packed' ||
          ful === 'pending' ||
          ful === 'scheduled' ||
          ful === 'awaiting fulfilment' ||
          ful === 'processing';
      } else if (activeMetricFilter === 'dispatches') {
        const ful = (o.fulfilment || '').toLowerCase();
        matchesMetric =
          ful === 'shipped' ||
          ful === 'prasad shipped' ||
          ful === 'in transit' ||
          ful === 'out for delivery';
      }

      return matchesQuery && matchesType && matchesPayment && matchesFulfilment && matchesDate && matchesMetric;
    })
    .sort((a, b) => {
      const timeA = new Date(a.raw?.createdAt || a.raw?.updatedAt || 0).getTime();
      const timeB = new Date(b.raw?.createdAt || b.raw?.updatedAt || 0).getTime();
      return timeB - timeA;
    });

  useEffect(() => {
    if (!focusId || isLoading) return;
    const existsInAll = orders.some((o) => matchesFocusId(focusId, o.rawId, o.id));
    const existsInFiltered = filteredOrders.some((o) => matchesFocusId(focusId, o.rawId, o.id));
    if (existsInAll && !existsInFiltered) {
      setSearchQuery('');
      setSelectedType('All');
      setDateFilter(DEFAULT_DATE_FILTER);
      setSelectedPayment('All');
      setSelectedFulfilment('All');
      setActiveMetricFilter(null);
    }
  }, [focusId, focusTs, isLoading, orders]);

  useAutoScrollToFocusedElement(focusId, !isLoading && filteredOrders.length > 0, focusTs, filteredOrders.length);

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '50%' }}>
            <Skeleton width="65%" height="2rem" />
            <Skeleton width="85%" height="0.9rem" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Skeleton width="110px" height="2.25rem" borderRadius={8} />
            <Skeleton width="140px" height="2.25rem" borderRadius={8} />
          </div>
        </div>

        <MetricsCardsSkeleton count={4} />

        <TableSkeleton rows={6} columns={7} />
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      {/* Title Header */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Orders & Bookings</h1>
          <p className="view-main-subtitle">
            Unified control across physical-product checkout and online puja reservations.
          </p>
        </div>

        <div className="title-actions">
          <button
            className="secondary-outline-btn"
            onClick={handleExportPDF}
            title="Print or export filtered orders to PDF"
          >
            Export Orders
          </button>
        </div>
      </div>

      {/* 4 Metric Top Cards as Interactive Filters */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem' }}>
        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            border: activeMetricFilter === 'today' ? '2px solid #800000' : '1px solid #E5E7EB',
            backgroundColor: activeMetricFilter === 'today' ? '#FFF8F6' : '#FFFFFF',
            boxShadow: activeMetricFilter === 'today' ? '0 4px 14px rgba(128, 0, 0, 0.14)' : undefined,
            position: 'relative',
          }}
          onClick={() => setActiveMetricFilter(activeMetricFilter === 'today' ? null : 'today')}
          title="Click to filter by today's orders"
        >
          {activeMetricFilter === 'today' && (
            <span style={{ position: 'absolute', top: '8px', right: '10px', fontSize: '0.65rem', backgroundColor: '#800000', color: '#fff', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
              ACTIVE
            </span>
          )}
          <div className="metric-num">{metrics.ordersToday}</div>
          <div className="font-semibold text-dark">Orders today</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>All categories • Tap to filter</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            border: activeMetricFilter === 'paid_today' ? '2px solid #16A34A' : '1px solid #E5E7EB',
            backgroundColor: activeMetricFilter === 'paid_today' ? '#F0FDF4' : '#FFFFFF',
            boxShadow: activeMetricFilter === 'paid_today' ? '0 4px 14px rgba(22, 163, 74, 0.14)' : undefined,
            position: 'relative',
          }}
          onClick={() => setActiveMetricFilter(activeMetricFilter === 'paid_today' ? null : 'paid_today')}
          title="Click to filter by today's paid orders"
        >
          {activeMetricFilter === 'paid_today' && (
            <span style={{ position: 'absolute', top: '8px', right: '10px', fontSize: '0.65rem', backgroundColor: '#16A34A', color: '#fff', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
              ACTIVE
            </span>
          )}
          <div className="metric-num" style={{ color: '#16A34A' }}>{metrics.paidValueToday}</div>
          <div className="font-semibold text-dark">Paid value today</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Verified revenue • Tap to filter</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            border: activeMetricFilter === 'awaiting' ? '2px solid #EA580C' : '1px solid #E5E7EB',
            backgroundColor: activeMetricFilter === 'awaiting' ? '#FFF7ED' : '#FFFFFF',
            boxShadow: activeMetricFilter === 'awaiting' ? '0 4px 14px rgba(234, 88, 12, 0.14)' : undefined,
            position: 'relative',
          }}
          onClick={() => setActiveMetricFilter(activeMetricFilter === 'awaiting' ? null : 'awaiting')}
          title="Click to filter by awaiting fulfilment"
        >
          {activeMetricFilter === 'awaiting' && (
            <span style={{ position: 'absolute', top: '8px', right: '10px', fontSize: '0.65rem', backgroundColor: '#EA580C', color: '#fff', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
              ACTIVE
            </span>
          )}
          <div className="metric-num" style={{ color: '#EA580C' }}>{metrics.awaitingFulfilment}</div>
          <div className="font-semibold text-dark">Awaiting fulfilment</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Puja + product • Tap to filter</div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            border: activeMetricFilter === 'dispatches' ? '2px solid #0284C7' : '1px solid #E5E7EB',
            backgroundColor: activeMetricFilter === 'dispatches' ? '#F0F9FF' : '#FFFFFF',
            boxShadow: activeMetricFilter === 'dispatches' ? '0 4px 14px rgba(2, 132, 199, 0.14)' : undefined,
            position: 'relative',
          }}
          onClick={() => setActiveMetricFilter(activeMetricFilter === 'dispatches' ? null : 'dispatches')}
          title="Click to filter by active shipments"
        >
          {activeMetricFilter === 'dispatches' && (
            <span style={{ position: 'absolute', top: '8px', right: '10px', fontSize: '0.65rem', backgroundColor: '#0284C7', color: '#fff', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
              ACTIVE
            </span>
          )}
          <div className="metric-num" style={{ color: '#0284C7' }}>{metrics.activeShipments}</div>
          <div className="font-semibold text-dark">Active dispatches</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Shipped & in transit • Tap to filter</div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="dashboard-card">
        {/* Filters */}
        <div
          className="inventory-filter-bar"
          style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap', alignItems: 'center' }}
        >
          <div className="search-globally-box" style={{ flex: 1, minWidth: '220px' }}>
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Order ID, customer name, mobile or reference..."
              className="search-globally-input"
              style={{ width: '100%' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          {activeMetricFilter && (
            <button
              className="secondary-outline-btn"
              style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem', borderColor: '#800000', color: '#800000', fontWeight: 600 }}
              onClick={() => setActiveMetricFilter(null)}
            >
              ✕ Clear Card Filter ({activeMetricFilter === 'today' ? "Today's Orders" : activeMetricFilter === 'paid_today' ? 'Paid Today' : activeMetricFilter === 'awaiting' ? 'Awaiting Fulfilment' : 'Active Dispatches'})
            </button>
          )}

          <select
            className="filter-select-input"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <option value="All">All (Products + Pujas + Chadhavas)</option>
            <option value="Online Puja">Online Puja</option>
            <option value="Chadhava">Chadhava</option>
            <option value="Product Order">Product Order</option>
          </select>

          <DateFilterControl
            value={dateFilter}
            onChange={setDateFilter}
            ariaLabel="Filter orders and bookings by date"
          />

          <select
            className="filter-select-input"
            value={selectedPayment}
            onChange={(e) => setSelectedPayment(e.target.value)}
          >
            <option value="All">Payment</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Partially Refunded">Partially Refunded</option>
            <option value="Refunded">Refunded</option>
            <option value="Failed">Failed</option>
            <option value="Cancelled">Cancelled</option>
          </select>

          <select
            className="filter-select-input"
            value={selectedFulfilment}
            onChange={(e) => setSelectedFulfilment(e.target.value)}
          >
            <option value="All">Fulfilment</option>
            <option value="Confirmed">Confirmed</option>
            <option value="Sankalp Chanted">Sankalp Chanted</option>
            <option value="Seva Performed">Seva Performed</option>
            <option value="Prasad Packing">Prasad Packing</option>
            <option value="Prasad Shipped">Prasad Shipped</option>
            <option value="Scheduled">Scheduled</option>
            <option value="Packing">Packing</option>
            <option value="Shipped">Shipped</option>
            <option value="Completed">Completed</option>
          </select>
        </div>

        {/* Orders Table */}
        <div className="table-responsive-wrapper">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>ORDER ID</th>
                <th>CUSTOMER</th>
                <th>ORDER TYPE</th>
                <th>ITEM / SERVICE</th>
                <th>PAYMENT</th>
                <th>FULFILMENT</th>
                <th>TOTAL</th>
                <th style={{ textAlign: 'right' }}>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((o) => {
                const isFocused = matchesFocusId(focusId, o.rawId, o.id);
                return (
                <tr
                  key={o.id}
                  data-focus-match={isFocused ? 'true' : undefined}
                  className={isFocused ? 'search-focus-highlight' : undefined}
                >
                  <td className="font-mono font-semibold text-dark">{o.id}</td>
                  <td className="font-medium text-dark">{o.customer}</td>
                  <td className="text-muted">{o.orderType}</td>
                  <td className="text-dark font-medium">{o.itemService}</td>
                  <td>
                    <span className={`status-pill ${o.paymentClass}`}>
                      {o.payment}
                    </span>
                    {o.paymentMethod && (
                      <div className="text-muted" style={{ fontSize: '0.7rem', marginTop: '2px' }}>
                        {o.paymentMethod}
                        {Number(o.refundedAmount || 0) > 0 ? ` • Ref ₹${o.refundedAmount}` : ''}
                      </div>
                    )}
                  </td>
                  <td>
                    <span className={`status-pill ${o.fulfilmentClass}`}>
                      {o.fulfilment}
                    </span>
                  </td>
                  <td className="font-semibold text-dark">{o.total}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button
                      className="table-link-btn"
                      onClick={() => {
                        if (onSelectOrder) {
                          onSelectOrder(o);
                        } else {
                          alert(`Opening detailed workflow for ${o.id}`);
                        }
                      }}
                    >
                      {o.action}
                    </button>
                  </td>
                </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default OrdersBookingsOverviewView;
