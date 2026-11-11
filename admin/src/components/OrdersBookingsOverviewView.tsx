import React, { useState, useEffect } from 'react';
import { getAdminOrdersOverview } from '../api/client';
import { Skeleton, MetricsCardsSkeleton, TableSkeleton } from './common/Skeleton';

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
    refundRequests: '00',
  });

  const [orders, setOrders] = useState<any[]>([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedType, setSelectedType] = useState('All');
  const [selectedDate, setSelectedDate] = useState('All');
  const [selectedPayment, setSelectedPayment] = useState('All');
  const [selectedFulfilment, setSelectedFulfilment] = useState('All');

  useEffect(() => {
    async function loadOrders() {
      try {
        const res = await getAdminOrdersOverview();
        if (res?.data?.metrics) setMetrics(res.data.metrics);
        if (res?.data?.orders) setOrders(res.data.orders);
      } catch (err) {
        console.warn('Orders API offline fallback:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadOrders();
  }, []);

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
          Date: <em>${selectedDate}</em> |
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

  const filteredOrders = orders.filter((o) => {
    const matchesQuery =
      o.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.customer.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.itemService.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesType =
      selectedType === 'All' || o.orderType.toLowerCase().includes(selectedType.toLowerCase());
    const matchesPayment =
      selectedPayment === 'All' || o.payment.toLowerCase() === selectedPayment.toLowerCase();
    const matchesFulfilment =
      selectedFulfilment === 'All' || o.fulfilment.toLowerCase() === selectedFulfilment.toLowerCase();
    return matchesQuery && matchesType && matchesPayment && matchesFulfilment;
  });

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
          <button
            className="primary-publish-btn"
            onClick={() => alert('Add manual order note modal.')}
          >
            Create Manual Note
          </button>
        </div>
      </div>

      {/* 4 Metric Top Cards */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="dashboard-card metric-box">
          <div className="metric-num">{metrics.ordersToday}</div>
          <div className="font-semibold text-dark">Orders today</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>All categories</div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num" style={{ color: '#16A34A' }}>{metrics.paidValueToday}</div>
          <div className="font-semibold text-dark">Paid value today</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Cashfree verified</div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num" style={{ color: '#EA580C' }}>{metrics.awaitingFulfilment}</div>
          <div className="font-semibold text-dark">Awaiting fulfilment</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Puja + product</div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num" style={{ color: '#DC2626' }}>{metrics.refundRequests}</div>
          <div className="font-semibold text-dark">Refund requests</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Pending review</div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="dashboard-card">
        {/* Filters */}
        <div
          className="inventory-filter-bar"
          style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}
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

          <select
            className="filter-select-input"
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value)}
          >
            <option value="All">Products + Pujas</option>
            <option value="Online Puja">Online Puja</option>
            <option value="Product Order">Product Order</option>
          </select>

          <select
            className="filter-select-input"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
          >
            <option value="All">Date</option>
            <option value="Today">Today</option>
            <option value="Yesterday">Yesterday</option>
            <option value="Last 7 Days">Last 7 Days</option>
          </select>

          <select
            className="filter-select-input"
            value={selectedPayment}
            onChange={(e) => setSelectedPayment(e.target.value)}
          >
            <option value="All">Payment</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Refund">Refund</option>
          </select>

          <select
            className="filter-select-input"
            value={selectedFulfilment}
            onChange={(e) => setSelectedFulfilment(e.target.value)}
          >
            <option value="All">Fulfilment</option>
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
              {filteredOrders.map((o) => (
                <tr key={o.id}>
                  <td className="font-mono font-semibold text-dark">{o.id}</td>
                  <td className="font-medium text-dark">{o.customer}</td>
                  <td className="text-muted">{o.orderType}</td>
                  <td className="text-dark font-medium">{o.itemService}</td>
                  <td>
                    <span className={`status-pill ${o.paymentClass}`}>
                      {o.payment}
                    </span>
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
              ))}
            </tbody>
          </table>
        </div>

        {/* Warning Callout Box */}
        <div className="callout-alert-box" style={{ marginTop: '1.25rem' }}>
          <div className="callout-accent-bar" />
          <p className="callout-text">
            Filters support order type, status, date and customer. Do not fulfil unpaid or unverified transactions.
          </p>
        </div>
      </div>
    </div>
  );
};

export default OrdersBookingsOverviewView;
