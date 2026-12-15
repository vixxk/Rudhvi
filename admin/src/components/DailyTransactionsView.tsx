import React, { useEffect, useState } from 'react';
import { getDailyTransactions } from '../api/client';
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
} from '../utils/dateFilter';

interface TransactionItem {
  id: string;
  referenceId: string;
  category: 'Product Order' | 'Online Puja' | 'Wallet' | 'Consultation' | string;
  title: string;
  subtitle: string;
  customerName: string;
  customerContact: string;
  amount: number;
  paymentMethod: string;
  status: string;
  createdAt: string;
}

interface TransactionSummary {
  totalRevenue: number;
  todayRevenue: number;
  totalCount: number;
  ordersCount: number;
  pujasCount: number;
  walletCount: number;
  consultationsCount: number;
}

const CATEGORIES = [
  'All',
  'Product Order',
  'Online Puja',
  'Chadhava',
  'Wallet',
  'Consultation',
  'Gateway Attempt',
  'Refund',
  'Astrologer Payout',
];

const DailyTransactionsView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [summary, setSummary] = useState<TransactionSummary>({
    totalRevenue: 0,
    todayRevenue: 0,
    totalCount: 0,
    ordersCount: 0,
    pujasCount: 0,
    walletCount: 0,
    consultationsCount: 0,
  });
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const { focusId, focusTs, state: focusState } = useSearchFocusTarget();
  const focusRawId = String(focusState?.focusRawId || '');

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      setLoading(true);
      setError(null);
      const res = await getDailyTransactions();
      const data = res?.data || res;
      if (data?.summary) setSummary(data.summary);
      if (Array.isArray(data?.transactions)) setTransactions(data.transactions);
    } catch (err: any) {
      setError(err?.message || 'Failed to load daily transactions');
    } finally {
      setLoading(false);
    }
  };

  const filtered = transactions.filter((tx) => {
    const matchesCat = categoryFilter === 'All' || tx.category === categoryFilter;
    const q = searchQuery.trim().toLowerCase();
    const matchesQuery =
      !q ||
      tx.referenceId?.toLowerCase().includes(q) ||
      tx.title?.toLowerCase().includes(q) ||
      tx.customerName?.toLowerCase().includes(q) ||
      tx.customerContact?.toLowerCase().includes(q) ||
      tx.category?.toLowerCase().includes(q);

    const matchesDate = matchesDateFilter(tx.createdAt, dateFilter);

    return matchesCat && matchesQuery && matchesDate;
  }).sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const dateFilterActive = isDateFilterActive(dateFilter);
  const filteredRevenue = filtered.reduce((sum, tx) => {
    if (tx.category === 'Gateway Attempt') return sum;
    if (tx.status !== 'Successful' && tx.status !== 'Paid' && tx.status !== 'Partially Refunded') return sum;
    return sum + Math.max(0, (Number(tx.amount) || 0) - (Number((tx as any).refundedAmount) || 0));
  }, 0);

  useEffect(() => {
    if (!focusId || loading) return;
    const existsInAll = transactions.some((tx) =>
      matchesFocusId(focusId, tx.id, tx.referenceId, focusRawId)
    );
    const existsInFiltered = filtered.some((tx) =>
      matchesFocusId(focusId, tx.id, tx.referenceId, focusRawId)
    );
    if (existsInAll && !existsInFiltered) {
      setSearchQuery('');
      setCategoryFilter('All');
      setDateFilter(DEFAULT_DATE_FILTER);
    }
  }, [focusId, focusTs, loading, transactions]);

  useAutoScrollToFocusedElement(focusId, !loading && filtered.length > 0, focusTs, filtered.length);

  const formatDate = (iso: string) => {
    try {
      return new Date(iso).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return iso;
    }
  };

  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    const rowsHtml = filtered
      .map(
        (tx, idx) => `
      <tr>
        <td style="text-align: center; color: #64748b;">${idx + 1}</td>
        <td>
          <strong style="color: #0f172a; font-family: monospace;">${tx.referenceId}</strong><br/>
          <span style="font-size: 11px; color: #64748b;">${tx.title}</span>
        </td>
        <td>
          <strong style="color: #0f172a;">${tx.customerName}</strong><br/>
          <span style="font-size: 11px; color: #64748b;">${tx.customerContact || 'N/A'}</span>
        </td>
        <td>
          <span style="font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 4px; background-color: #f1f5f9; color: #334155;">
            ${tx.category}
          </span>
        </td>
        <td style="font-weight: 700; color: #0f172a;">₹${Number(tx.amount).toLocaleString('en-IN')}</td>
        <td>
          <span style="font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 9999px; background-color: #dcfce7; color: #166534;">
            ${tx.status}
          </span>
        </td>
        <td style="color: #64748b; font-size: 11px;">${formatDate(tx.createdAt)}</td>
      </tr>
    `
      )
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Daily Financial Transactions - Export</title>
        <style>
          @page { size: A4 landscape; margin: 1cm; }
          * { box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 20px; color: #1e293b; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #ea580c; padding-bottom: 12px; margin-bottom: 14px; }
          .brand { font-size: 20px; font-weight: 800; color: #ea580c; letter-spacing: 0.5px; }
          .title { font-size: 16px; font-weight: 600; color: #0f172a; margin-top: 2px; }
          .filter-bar { background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 8px 12px; font-size: 12px; color: #475569; margin-bottom: 16px; }
          .metrics-strip { display: flex; gap: 16px; margin-bottom: 16px; }
          .metric-card { flex: 1; padding: 10px 14px; background: #fafaf9; border: 1px solid #e2e8f0; border-radius: 6px; }
          .metric-val { font-size: 16px; font-weight: 800; color: #ea580c; }
          .metric-lbl { font-size: 11px; color: #64748b; margin-top: 2px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; }
          th { background-color: #f1f5f9; color: #334155; text-align: left; padding: 8px 10px; border-bottom: 1px solid #cbd5e1; font-size: 11px; text-transform: uppercase; letter-spacing: 0.05em; }
          td { padding: 8px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
          tr:nth-child(even) { background-color: #fafaf9; }
          .footer { margin-top: 24px; font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="brand">Rudhvi Admin</div>
            <div class="title">Daily Financial Transactions Report</div>
          </div>
          <div style="text-align: right; font-size: 12px; color: #64748b;">
            <div><strong>Generated:</strong> ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
            <div><strong>Total Records:</strong> ${filtered.length}</div>
          </div>
        </div>

        <div class="metrics-strip">
          <div class="metric-card">
            <div class="metric-val">₹${summary.totalRevenue.toLocaleString('en-IN')}</div>
            <div class="metric-lbl">Total Revenue</div>
          </div>
          <div class="metric-card">
            <div class="metric-val">₹${summary.todayRevenue.toLocaleString('en-IN')}</div>
            <div class="metric-lbl">Today's Revenue</div>
          </div>
          <div class="metric-card">
            <div class="metric-val">${filtered.length}</div>
            <div class="metric-lbl">Transactions Filtered</div>
          </div>
        </div>

        <div class="filter-bar">
          <strong>Applied Filters:</strong>
          Category: <em>${categoryFilter}</em> |
          Date Period: <em>${formatDateFilterLabel(dateFilter)}</em>
          ${searchQuery ? ` | Search: "<em>${searchQuery}</em>"` : ''}
        </div>

        <table>
          <thead>
            <tr>
              <th style="width: 30px; text-align: center;">#</th>
              <th>Reference ID & Description</th>
              <th>Customer</th>
              <th>Category</th>
              <th>Amount</th>
              <th>Status</th>
              <th>Timestamp</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="8" style="text-align:center; padding: 24px; color: #64748b;">No transactions match the applied filters.</td></tr>'}
          </tbody>
        </table>

        <div class="footer">
          <span>Confidential — Rudhvi Management Portal</span>
          <span>Printed on ${new Date().toLocaleDateString('en-IN')}</span>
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

  if (loading) {
    return (
      <div className="online-puja-view-container">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '50%' }}>
            <Skeleton width="65%" height="2rem" />
            <Skeleton width="85%" height="0.9rem" />
          </div>
          <div style={{ display: 'flex', gap: '0.75rem' }}>
            <Skeleton width="110px" height="2.25rem" borderRadius={8} />
          </div>
        </div>
        <MetricsCardsSkeleton count={4} />
        <TableSkeleton rows={6} columns={8} />
      </div>
    );
  }

  return (
    <div className="online-puja-view-container">
      {/* Title Header */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Daily Financial Transactions</h1>
          <p className="view-main-subtitle">
            All product orders, online puja bookings, wallet recharges, and billed consultations.
          </p>
        </div>

        <div className="title-actions">
          <button
            className="secondary-outline-btn"
            onClick={fetchTransactions}
            title="Refresh transactions"
          >
            ↻ Refresh
          </button>
          <button
            className="primary-publish-btn"
            onClick={handleExportPDF}
            title="Print or export filtered transactions report to PDF"
          >
            Export Transactions
          </button>
        </div>
      </div>

      {error && (
        <div style={{ padding: '0.85rem 1rem', borderRadius: '10px', backgroundColor: '#FEE2E2', color: '#B91C1C', marginBottom: '1rem' }}>
          {error}
        </div>
      )}

      {/* 4 Metric Top Cards */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="dashboard-card metric-box">
          <div className="metric-num">
            ₹{(dateFilterActive ? filteredRevenue : summary.totalRevenue).toLocaleString('en-IN')}
          </div>
          <div className="font-semibold text-dark">
            {dateFilterActive ? 'Filtered revenue' : 'Total revenue'}
          </div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>
            {dateFilterActive
              ? `${filtered.length} matching • ${formatDateFilterLabel(dateFilter)}`
              : `${summary.totalCount} total transactions`}
          </div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num" style={{ color: '#16A34A' }}>₹{summary.todayRevenue.toLocaleString('en-IN')}</div>
          <div className="font-semibold text-dark">Today's revenue</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>All payments marked successful</div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num" style={{ color: '#EA580C' }}>{summary.ordersCount + summary.pujasCount}</div>
          <div className="font-semibold text-dark">Orders &amp; pujas</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>{summary.ordersCount} store orders • {summary.pujasCount} pujas</div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num">{summary.walletCount + summary.consultationsCount}</div>
          <div className="font-semibold text-dark">Wallet &amp; consultations</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>{summary.walletCount} wallet • {summary.consultationsCount} consultations</div>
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
              placeholder="Search by ID, devotee, item, or contact..."
              className="search-globally-input"
              style={{ width: '100%' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="filter-select-input"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
          >
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat === 'All' ? 'All Categories' : cat}
              </option>
            ))}
          </select>

          <DateFilterControl
            value={dateFilter}
            onChange={setDateFilter}
            ariaLabel="Filter daily transactions by date"
          />
        </div>

        {filtered.length === 0 ? (
          <div style={{ padding: '2.5rem 1rem', textAlign: 'center', color: '#64748B' }}>
            No transactions found matching your criteria.
          </div>
        ) : (
          <div className="table-responsive-wrapper">
            <table className="admin-data-table">
              <thead>
                <tr>
                  <th>Ref ID</th>
                  <th>Category</th>
                  <th>Details</th>
                  <th>Devotee</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Date &amp; Time</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tx) => {
                  const isFocused = matchesFocusId(focusId, tx.id, tx.referenceId);
                  return (
                  <tr
                    key={`${tx.category}-${tx.id}`}
                    data-focus-match={isFocused ? 'true' : undefined}
                    className={isFocused ? 'search-focus-highlight' : undefined}
                  >
                    <td style={{ fontWeight: 600, fontFamily: 'monospace', fontSize: '0.85rem' }}>
                      {tx.referenceId}
                    </td>
                    <td>
                      <span className="status-pill" style={{ backgroundColor: '#F1F5F9', color: '#334155' }}>
                        {tx.category}
                      </span>
                    </td>
                    <td>
                      <div className="font-semibold text-dark">{tx.title}</div>
                      {tx.subtitle && (
                        <div className="text-muted" style={{ fontSize: '0.78rem' }}>{tx.subtitle}</div>
                      )}
                    </td>
                    <td>
                      <div className="font-semibold text-dark">{tx.customerName}</div>
                      {tx.customerContact && (
                        <div className="text-muted" style={{ fontSize: '0.78rem' }}>{tx.customerContact}</div>
                      )}
                    </td>
                    <td className="font-semibold text-dark">
                      ₹{Number(tx.amount || 0).toLocaleString('en-IN')}
                    </td>
                    <td>
                      <span
                        className="status-pill"
                        style={{
                          backgroundColor:
                            tx.status === 'Failed' || tx.status === 'Refunded'
                              ? '#FEE2E2'
                              : tx.status === 'Pending' || tx.status === 'Partially Refunded'
                              ? '#FEF3C7'
                              : '#DCFCE7',
                          color:
                            tx.status === 'Failed' || tx.status === 'Refunded'
                              ? '#B91C1C'
                              : tx.status === 'Pending' || tx.status === 'Partially Refunded'
                              ? '#B45309'
                              : '#166534',
                        }}
                      >
                        {tx.status || 'Successful'}
                      </span>
                    </td>
                    <td className="text-muted" style={{ fontSize: '0.82rem', whiteSpace: 'nowrap' }}>
                      {formatDate(tx.createdAt)}
                    </td>
                  </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default DailyTransactionsView;
