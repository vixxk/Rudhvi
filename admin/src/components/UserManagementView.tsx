import React, { useEffect, useState } from 'react';
import {
  getAdminUsers,
  updateAdminUserStatus,
  adjustAdminUserWallet,
  getAdminUserActivity,
  deleteAdminUser,
} from '../api/client';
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
  matchesDateFilter,
} from '../utils/dateFilter';

interface DevoteeUser {
  id: string;
  userId: string;
  fullName: string;
  mobileNumber: string;
  countryCode: string;
  email: string;
  gender: string;
  preferredLanguage: string;
  gotra: string;
  walletBalance: number;
  avatarUrl: string;
  orderCount: number;
  pujaCount: number;
  consultationCount?: number;
  totalSpent: number;
  isOnline: boolean;
  lastOnlineLabel: string;
  lastActiveAt: string;
  accountStatus: 'Active' | 'Suspended' | 'Banned';
  registeredAt: string;
}

interface UserSummary {
  totalUsers: number;
  activeToday: number;
  totalWalletHoldings: number;
  totalOrdersCount: number;
}

export const UserManagementView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [users, setUsers] = useState<DevoteeUser[]>([]);
  const [summary, setSummary] = useState<UserSummary>({
    totalUsers: 0,
    activeToday: 0,
    totalWalletHoldings: 0,
    totalOrdersCount: 0,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [activityFilter, setActivityFilter] = useState('All');
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const { focusId, focusTs, state: focusState } = useSearchFocusTarget();
  const focusRawId = String(focusState?.focusRawId || '');

  // Modals state
  const [selectedUserForActivity, setSelectedUserForActivity] = useState<string | null>(null);
  const [activityData, setActivityData] = useState<any>(null);
  const [loadingActivity, setLoadingActivity] = useState(false);

  const [selectedUserForWallet, setSelectedUserForWallet] = useState<DevoteeUser | null>(null);
  const [statusConfirmUser, setStatusConfirmUser] = useState<DevoteeUser | null>(null);
  const [banConfirmUser, setBanConfirmUser] = useState<DevoteeUser | null>(null);
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<DevoteeUser | null>(null);
  const [isBanningUser, setIsBanningUser] = useState(false);
  const [isDeletingUser, setIsDeletingUser] = useState(false);
  const [walletAmount, setWalletAmount] = useState('100');
  const [walletNote, setWalletNote] = useState('Promotional / Devotee Goodwill');
  const [walletActionType, setWalletActionType] = useState<'credit' | 'debit'>('credit');
  const [adjustingWallet, setAdjustingWallet] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  useEffect(() => {
    fetchUsers();
  }, [statusFilter, activityFilter]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const res = await getAdminUsers({
        search: searchQuery,
        status: statusFilter,
        activity: activityFilter,
      });
      const data = res?.data || res;
      if (data?.summary) setSummary(data.summary);
      if (Array.isArray(data?.users)) {
        const sortedUsers = [...data.users].sort(
          (a, b) =>
            new Date(b.registeredAt || b.lastActiveAt || 0).getTime() -
            new Date(a.registeredAt || a.lastActiveAt || 0).getTime()
        );
        setUsers(sortedUsers);
      }
    } catch (err: any) {
      console.warn('Failed to load user data:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = (user: DevoteeUser) => {
    setStatusConfirmUser(user);
  };

  const executeToggleStatus = async () => {
    if (!statusConfirmUser) return;
    const user = statusConfirmUser;
    const nextStatus = user.accountStatus === 'Active' ? 'Suspended' : 'Active';

    try {
      await updateAdminUserStatus(user.userId || user.id, nextStatus);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, accountStatus: nextStatus } : u))
      );
      showToast(`✓ Account for ${user.fullName} is now ${nextStatus}.`);
    } catch {
      showToast('⚠️ Failed to update account status.');
    } finally {
      setStatusConfirmUser(null);
    }
  };

  const executeBanUser = async () => {
    if (!banConfirmUser) return;
    const user = banConfirmUser;
    const isCurrentlyBanned = user.accountStatus === 'Banned';
    const nextStatus: 'Active' | 'Banned' = isCurrentlyBanned ? 'Active' : 'Banned';

    try {
      setIsBanningUser(true);
      await updateAdminUserStatus(user.userId || user.id, nextStatus);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, accountStatus: nextStatus } : u))
      );
      showToast(
        isCurrentlyBanned
          ? `✓ Account for ${user.fullName} unbanned & restored.`
          : `✓ Account for ${user.fullName} has been BANNED.`
      );
    } catch {
      showToast('⚠️ Failed to update ban status.');
    } finally {
      setIsBanningUser(false);
      setBanConfirmUser(null);
    }
  };

  const executeDeleteUser = async () => {
    if (!deleteConfirmUser) return;
    const user = deleteConfirmUser;

    try {
      setIsDeletingUser(true);
      await deleteAdminUser(user.userId || user.id);
      setUsers((prev) => prev.filter((u) => u.id !== user.id && u.userId !== user.userId));
      showToast(`✓ Devotee account for ${user.fullName} permanently deleted.`);
    } catch {
      showToast('⚠️ Failed to delete user account.');
    } finally {
      setIsDeletingUser(false);
      setDeleteConfirmUser(null);
    }
  };

  const handleOpenActivity = async (user: DevoteeUser) => {
    setSelectedUserForActivity(user.userId || user.id);
    setLoadingActivity(true);
    try {
      const res = await getAdminUserActivity(user.userId || user.id);
      setActivityData(res?.data || null);
    } catch {
      setActivityData(null);
    } finally {
      setLoadingActivity(false);
    }
  };

  const handleOpenWalletAdjust = (user: DevoteeUser) => {
    setSelectedUserForWallet(user);
    setWalletAmount('100');
    setWalletNote('Promotional credit');
    setWalletActionType('credit');
  };

  const handleConfirmWalletAdjust = async () => {
    if (!selectedUserForWallet) return;
    const num = parseFloat(walletAmount);
    if (isNaN(num) || num <= 0) {
      alert('Please enter a valid amount.');
      return;
    }

    try {
      setAdjustingWallet(true);
      const res = await adjustAdminUserWallet(
        selectedUserForWallet.userId || selectedUserForWallet.id,
        num,
        walletNote,
        walletActionType
      );
      const newBal = res?.data?.newBalance;
      setUsers((prev) =>
        prev.map((u) =>
          u.id === selectedUserForWallet.id
            ? { ...u, walletBalance: newBal !== undefined ? newBal : u.walletBalance + (walletActionType === 'credit' ? num : -num) }
            : u
        )
      );
      setSelectedUserForWallet(null);
      showToast(`✓ Wallet adjusted by ₹${num} (${walletActionType}).`);
    } catch {
      alert('Failed to adjust wallet balance.');
    } finally {
      setAdjustingWallet(false);
    }
  };

  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) {
      window.print();
      return;
    }

    const rowsHtml = filteredUsers
      .map(
        (u, idx) => `
      <tr>
        <td style="text-align: center; color: #64748b;">${idx + 1}</td>
        <td>
          <strong style="color: #0f172a;">${u.fullName}</strong><br/>
          <span style="font-size: 11px; color: #64748b;">ID: ${u.userId}</span>
        </td>
        <td>
          <div>${u.mobileNumber}</div>
          <span style="font-size: 11px; color: #64748b;">${u.email}</span>
        </td>
        <td>${u.gotra || 'Not provided'}</td>
        <td style="font-weight: 700; color: #0f172a;">₹${u.walletBalance.toLocaleString('en-IN')}</td>
        <td>${u.pujaCount} pujas • ${u.orderCount} orders</td>
        <td>${u.lastOnlineLabel}</td>
        <td>
          <span style="font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 9999px; background-color: ${
            u.accountStatus === 'Active' ? '#dcfce7; color: #166534;' : '#fee2e2; color: #b91c1c;'
          }">
            ${u.accountStatus}
          </span>
        </td>
      </tr>
    `
      )
      .join('');

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Rudhvi Devotees Directory</title>
        <style>
          @page { size: A4 landscape; margin: 1.2cm; }
          * { box-sizing: border-box; }
          body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 24px; color: #1e293b; }
          .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #ea580c; padding-bottom: 12px; margin-bottom: 14px; }
          .brand { font-size: 20px; font-weight: 800; color: #ea580c; letter-spacing: 0.5px; }
          .title { font-size: 16px; font-weight: 600; color: #0f172a; margin-top: 2px; }
          table { width: 100%; border-collapse: collapse; font-size: 12px; margin-top: 16px; }
          th { background-color: #f1f5f9; color: #334155; text-align: left; padding: 8px 10px; border-bottom: 1px solid #cbd5e1; font-size: 11px; text-transform: uppercase; }
          td { padding: 9px 10px; border-bottom: 1px solid #e2e8f0; vertical-align: middle; }
          tr:nth-child(even) { background-color: #fafaf9; }
          .footer { margin-top: 24px; font-size: 11px; color: #94a3b8; display: flex; justify-content: space-between; }
        </style>
      </head>
      <body>
        <div class="header">
          <div>
            <div class="brand">Rudhvi Admin</div>
            <div class="title">Devotees Accounts Report</div>
          </div>
          <div style="text-align: right; font-size: 12px; color: #64748b;">
            <div><strong>Generated:</strong> ${new Date().toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}</div>
            <div><strong>Total Users:</strong> ${filteredUsers.length}</div>
          </div>
        </div>
        <table>
          <thead>
            <tr>
              <th style="width: 30px; text-align: center;">#</th>
              <th>Devotee Name & ID</th>
              <th>Contact Info</th>
              <th>Gotra</th>
              <th>Wallet</th>
              <th>Engagement</th>
              <th>Activity Status</th>
              <th>Account Status</th>
            </tr>
          </thead>
          <tbody>
            ${rowsHtml || '<tr><td colspan="8" style="text-align:center; padding: 24px;">No users found.</td></tr>'}
          </tbody>
        </table>
        <div class="footer">
          <span>Confidential — Rudhvi Operations Console</span>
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

  const filteredUsers = users.filter((u) => {
    const q = searchQuery.trim().toLowerCase();
    const matchesSearch =
      !q ||
      u.fullName.toLowerCase().includes(q) ||
      u.mobileNumber.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.gotra.toLowerCase().includes(q) ||
      u.userId.toLowerCase().includes(q);

    const matchesStatus =
      statusFilter === 'All' || u.accountStatus.toLowerCase() === statusFilter.toLowerCase();

    let matchesActivity = true;
    if (activityFilter === 'Online') matchesActivity = u.isOnline;
    else if (activityFilter === 'Active Today') {
      matchesActivity = u.isOnline || Date.now() - new Date(u.lastActiveAt).getTime() < 86400000;
    }

    const matchesDate = matchesDateFilter(u.registeredAt || u.lastActiveAt, dateFilter);

    return matchesSearch && matchesStatus && matchesActivity && matchesDate;
  });

  useEffect(() => {
    if (!focusId || loading) return;
    const existsInUsers = users.some((u) =>
      matchesFocusId(focusId, u.id, u.userId, focusRawId && u.id === focusRawId ? focusId : undefined)
    );
    const existsInFiltered = filteredUsers.some((u) => matchesFocusId(focusId, u.id, u.userId));
    if (existsInUsers && !existsInFiltered) {
      setSearchQuery('');
      setStatusFilter('All');
      setActivityFilter('All');
      setDateFilter(DEFAULT_DATE_FILTER);
    }
  }, [focusId, focusTs, loading, users]);

  useAutoScrollToFocusedElement(focusId, !loading && filteredUsers.length > 0, focusTs, filteredUsers.length);

  if (loading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.75rem' }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '50%' }}>
            <Skeleton width="60%" height="2rem" />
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
      {/* Toast Alert */}
      {toastMessage && (
        <div className="admin-toast-banner">
          <span className="toast-text">{toastMessage.replace(/^[✓✕✔✖⚠️]\s*/, '')}</span>
        </div>
      )}

      {/* Screen Title & Top Actions Header */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">Devotees</h1>
          <p className="view-main-subtitle">
            Complete management of consumer devotees: profile data, live activity, wallet balances, and account controls.
          </p>
        </div>

        <div className="title-actions">
          <button
            className="secondary-outline-btn"
            onClick={fetchUsers}
            title="Refresh users directory"
          >
            ↻ Refresh
          </button>
          <button
            className="primary-publish-btn"
            onClick={handleExportPDF}
            title="Export devotees report to PDF"
          >
            Export Devotees
          </button>
        </div>
      </div>

      {/* 4 Metric Top Cards */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem' }}>
        <div className="dashboard-card metric-box">
          <div className="metric-num">{summary.totalUsers}</div>
          <div className="font-semibold text-dark">Registered devotees</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Non-astrologer consumers</div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num" style={{ color: '#16A34A' }}>
            {summary.activeToday}
          </div>
          <div className="font-semibold text-dark">Active devotees</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Online or active in last 24h</div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num" style={{ color: '#C2410C' }}>
            ₹{summary.totalWalletHoldings.toLocaleString('en-IN')}
          </div>
          <div className="font-semibold text-dark">Total wallet balances</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Customer wallet deposits</div>
        </div>

        <div className="dashboard-card metric-box">
          <div className="metric-num">{summary.totalOrdersCount}</div>
          <div className="font-semibold text-dark">Orders & bookings placed</div>
          <div className="text-muted" style={{ fontSize: '0.75rem' }}>Completed across app</div>
        </div>
      </div>

      {/* Filter and Table Container */}
      <div className="dashboard-card">
        {/* Search & Filter Bar */}
        <div
          className="inventory-filter-bar"
          style={{ display: 'flex', gap: '0.75rem', marginBottom: '1.25rem', flexWrap: 'wrap' }}
        >
          <div className="search-globally-box" style={{ flex: 1, minWidth: '220px' }}>
            <span className="search-icon">🔍</span>
            <input
              type="text"
              placeholder="Search devotee by name, phone, email, gotra, user ID..."
              className="search-globally-input"
              style={{ width: '100%' }}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <select
            className="filter-select-input"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="All">All statuses</option>
            <option value="Active">Active only</option>
            <option value="Banned">Banned only</option>
            <option value="Suspended">Suspended only</option>
          </select>

          <select
            className="filter-select-input"
            value={activityFilter}
            onChange={(e) => setActivityFilter(e.target.value)}
          >
            <option value="All">All activity</option>
            <option value="Online">Online now</option>
            <option value="Active Today">Active today</option>
          </select>

          <DateFilterControl
            value={dateFilter}
            onChange={setDateFilter}
            allLabel="Registered: All Dates"
            ariaLabel="Filter devotees by registration date"
          />
        </div>

        {/* Devotees Table */}
        <div className="table-responsive-wrapper">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>DEVOTEE</th>
                <th>CONTACT</th>
                <th>GOTRA & GENDER</th>
                <th>WALLET BALANCE</th>
                <th>BOOKINGS & ORDERS</th>
                <th>ACTIVITY / ONLINE</th>
                <th>STATUS</th>
                <th style={{ textAlign: 'right' }}>ACTIONS</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748B' }}>
                    No devotee accounts match the selected filters.
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => {
                  const isFocused = matchesFocusId(focusId, user.id, user.userId);
                  return (
                  <tr
                    key={user.id}
                    data-focus-match={isFocused ? 'true' : undefined}
                    className={isFocused ? 'search-focus-highlight' : undefined}
                  >
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center' }}>
                        <div
                          style={{
                            width: '38px',
                            height: '38px',
                            borderRadius: '50%',
                            backgroundColor: '#FFEDD5',
                            color: '#C2410C',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontWeight: 700,
                            fontSize: '0.85rem',
                            flexShrink: 0,
                            position: 'relative',
                            overflow: 'hidden',
                          }}
                        >
                          {user.avatarUrl ? (
                            <img
                              src={user.avatarUrl}
                              alt={user.fullName}
                              style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                            />
                          ) : (
                            user.fullName ? user.fullName.slice(0, 2).toUpperCase() : 'DE'
                          )}
                          {user.isOnline && (
                            <span
                              style={{
                                position: 'absolute',
                                bottom: '0px',
                                right: '0px',
                                width: '10px',
                                height: '10px',
                                borderRadius: '50%',
                                backgroundColor: '#16A34A',
                                border: '2px solid #FFF',
                              }}
                              title="Online now"
                            />
                          )}
                        </div>
                        <div style={{ marginLeft: '10px' }}>
                          <div className="font-semibold text-dark">{user.fullName}</div>
                          <div className="text-muted" style={{ fontSize: '0.75rem', fontFamily: 'monospace' }}>
                            {user.userId}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div className="text-dark font-medium" style={{ fontSize: '0.82rem' }}>
                        {user.mobileNumber}
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                        {user.email}
                      </div>
                    </td>
                    <td>
                      <div className="text-dark font-medium" style={{ fontSize: '0.82rem' }}>
                        {user.gotra}
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                        {user.gender} • {user.preferredLanguage}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span className="font-semibold text-dark">
                          ₹{user.walletBalance.toLocaleString('en-IN')}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleOpenWalletAdjust(user)}
                          style={{
                            border: '1px solid #FED7AA',
                            backgroundColor: '#FFF7ED',
                            color: '#C2410C',
                            borderRadius: '4px',
                            padding: '1px 5px',
                            fontSize: '0.68rem',
                            cursor: 'pointer',
                            fontWeight: 600,
                          }}
                          title="Adjust devotee wallet balance"
                        >
                          ± Adjust
                        </button>
                      </div>
                    </td>
                    <td>
                      <div className="text-dark font-medium" style={{ fontSize: '0.82rem' }}>
                        {user.pujaCount} pujas • {user.orderCount} orders • {user.consultationCount || 0} calls/chats
                      </div>
                      <div className="text-muted" style={{ fontSize: '0.72rem' }}>
                        Spent: ₹{user.totalSpent.toLocaleString('en-IN')}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
                        {user.isOnline ? (
                          <>
                            <span
                              style={{
                                width: '7px',
                                height: '7px',
                                borderRadius: '50%',
                                backgroundColor: '#16A34A',
                                display: 'inline-block',
                              }}
                            />
                            <span style={{ color: '#16A34A', fontWeight: 600, fontSize: '0.78rem' }}>
                              Online now
                            </span>
                          </>
                        ) : (
                          <span style={{ color: '#64748B', fontSize: '0.78rem' }}>
                            {user.lastOnlineLabel}
                          </span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span
                        className="status-pill"
                        style={{
                          backgroundColor:
                            user.accountStatus === 'Active'
                              ? '#DCFCE7'
                              : user.accountStatus === 'Banned'
                              ? '#FEE2E2'
                              : '#FEF3C7',
                          color:
                            user.accountStatus === 'Active'
                              ? '#166534'
                              : user.accountStatus === 'Banned'
                              ? '#991B1B'
                              : '#92400E',
                          fontWeight: 600,
                        }}
                      >
                        {user.accountStatus}
                      </span>
                    </td>
                    <td style={{ textAlign: 'right' }}>
                      <div style={{ display: 'inline-flex', gap: '0.4rem', alignItems: 'center' }}>
                        <button
                          className="table-link-btn"
                          onClick={() => handleOpenActivity(user)}
                          title="View devotee activity history"
                        >
                          Activity
                        </button>
                        <span className="text-muted">•</span>
                        <button
                          className="table-link-btn"
                          style={{
                            color: user.accountStatus === 'Banned' ? '#16A34A' : '#DC2626',
                            fontWeight: 600,
                          }}
                          onClick={() => setBanConfirmUser(user)}
                          title={
                            user.accountStatus === 'Banned'
                              ? 'Unban devotee account'
                              : 'Ban devotee account'
                          }
                        >
                          {user.accountStatus === 'Banned' ? 'Unban' : 'Ban'}
                        </button>
                        <span className="text-muted">•</span>
                        <button
                          className="table-link-btn"
                          style={{
                            color: '#991B1B',
                            fontWeight: 600,
                          }}
                          onClick={() => setDeleteConfirmUser(user)}
                          title="Permanently delete devotee account"
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* User Activity Modal */}
      {selectedUserForActivity && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setSelectedUserForActivity(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}
        >
          <div
            className="admin-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '90%',
              maxWidth: '680px',
              backgroundColor: '#FFF',
              borderRadius: '12px',
              padding: '1.5rem',
              maxHeight: '85vh',
              overflowY: 'auto',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem', borderBottom: '1px solid #E2E8F0', paddingBottom: '0.75rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.15rem', color: '#0F172A' }}>
                Devotee Activity History
              </h3>
              <button
                type="button"
                onClick={() => setSelectedUserForActivity(null)}
                style={{ border: 'none', background: 'none', fontSize: '1.2rem', cursor: 'pointer', color: '#64748B' }}
              >
                ✕
              </button>
            </div>

            {loadingActivity ? (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', padding: '0.5rem 0' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.9rem', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                  <Skeleton circle width="54px" height="54px" />
                  <div style={{ flex: 1 }}>
                    <Skeleton width="45%" height="16px" style={{ marginBottom: '8px' }} />
                    <Skeleton width="65%" height="12px" />
                  </div>
                </div>
                <MetricsCardsSkeleton count={3} />
                <TableSkeleton rows={4} columns={4} />
              </div>
            ) : activityData ? (
              <div>
                {/* Profile snippet */}
                {activityData.user && (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', padding: '0.9rem', backgroundColor: '#F8FAFC', borderRadius: '10px', marginBottom: '1.25rem', border: '1px solid #E2E8F0' }}>
                    <div
                      style={{
                        width: '54px',
                        height: '54px',
                        borderRadius: '50%',
                        backgroundColor: '#FFEDD5',
                        color: '#C2410C',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontWeight: 700,
                        fontSize: '1.1rem',
                        overflow: 'hidden',
                        flexShrink: 0,
                        border: '2px solid #E2E8F0',
                      }}
                    >
                      {activityData.user.avatarUrl ? (
                        <img
                          src={activityData.user.avatarUrl}
                          alt={activityData.user.fullName}
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        activityData.user.fullName ? activityData.user.fullName.slice(0, 2).toUpperCase() : 'DE'
                      )}
                    </div>
                    <div style={{ flex: 1 }}>
                      <div style={{ fontSize: '1rem', fontWeight: 700, color: '#1E293B' }}>
                        {activityData.user.fullName}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
                        User ID: <span style={{ fontFamily: 'monospace' }}>{activityData.user.userId}</span> • Phone: {activityData.user.mobileNumber || 'Not provided'}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: '#64748B', marginTop: '2px' }}>
                        Gender: {activityData.user.gender || 'Not specified'} • Gotra: {activityData.user.gotra || 'Not provided'} • Language: {activityData.user.preferredLanguage || 'English'}
                      </div>
                      {activityData.user.deliveryAddress?.addressLine1 && (
                        <div style={{ fontSize: '0.78rem', color: '#475569', marginTop: '3px' }}>
                          📍 Address: {activityData.user.deliveryAddress.addressLine1}, {activityData.user.deliveryAddress.city} - {activityData.user.deliveryAddress.pincode}
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* Puja Bookings */}
                <h4 style={{ margin: '0.75rem 0 0.5rem 0', color: '#1E293B', fontSize: '0.92rem' }}>
                  Recent Online Puja Bookings
                </h4>
                {activityData.pujas && activityData.pujas.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                    {activityData.pujas.map((p: any) => (
                      <div key={p._id} style={{ padding: '0.65rem', border: '1px solid #E2E8F0', borderRadius: '6px', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between' }}>
                        <div>
                          <strong>{p.pujaTitle}</strong> ({p.packageName} pkg)
                          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                            Pandit: {p.selectedSlot?.pandit || 'Assigned Vedic Pandit'} • {p.selectedSlot?.date}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontWeight: 700, color: '#C2410C' }}>₹{p.totalAmount}</span>
                          <div style={{ fontSize: '0.72rem', color: '#16A34A' }}>{p.status}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: '1rem' }}>No recent puja bookings found.</div>
                )}

                {/* Physical Product Orders */}
                <h4 style={{ margin: '0.75rem 0 0.5rem 0', color: '#1E293B', fontSize: '0.92rem' }}>
                  Recent Store & Samagri Orders
                </h4>
                {activityData.orders && activityData.orders.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                    {activityData.orders.map((o: any) => (
                      <div key={o._id} style={{ padding: '0.65rem', border: '1px solid #E2E8F0', borderRadius: '6px', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between' }}>
                        <div>
                          <strong>Order #{o.orderId || o._id.slice(-6)}</strong>
                          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                            {o.items?.length || 1} item(s) • Status: {o.status}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontWeight: 700, color: '#0F172A' }}>₹{o.totalAmount}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: '1rem' }}>No physical orders recorded yet.</div>
                )}

                {/* Consultations History */}
                <h4 style={{ margin: '0.75rem 0 0.5rem 0', color: '#1E293B', fontSize: '0.92rem' }}>
                  Recent Vedic Consultations (Audio / Video / Chat)
                </h4>
                {activityData.consultations && activityData.consultations.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                    {activityData.consultations.map((c: any) => (
                      <div key={c._id || c.consultationId} style={{ padding: '0.65rem', border: '1px solid #E2E8F0', borderRadius: '6px', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between' }}>
                        <div>
                          <strong>{c.astrologerName || 'Astrologer'}</strong> ({String(c.channel || 'chat').toUpperCase()})
                          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                            Duration: {c.totalMinutes || 0} min • Status: {c.status}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <span style={{ fontWeight: 700, color: '#0F172A' }}>₹{Number(c.totalBilled || 0)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: '1rem' }}>No consultations recorded yet.</div>
                )}

                {/* AI Astrology Chat Sessions */}
                <h4 style={{ margin: '0.75rem 0 0.5rem 0', color: '#8B0D18', fontSize: '0.92rem' }}>
                  AI Astrology Chat Sessions ({activityData.aiChats?.length || 0})
                </h4>
                {activityData.aiChats && activityData.aiChats.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                    {activityData.aiChats.map((chat: any) => (
                      <div key={chat._id} style={{ padding: '0.65rem', border: '1px solid #E8DFD5', backgroundColor: '#FAF7F2', borderRadius: '6px', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between' }}>
                        <div>
                          <strong>{chat.astrologerName}</strong>
                          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                            {Array.isArray(chat.messages) ? chat.messages.length : chat.totalMessagesCount || 0} msgs • Free: {Math.floor((chat.secondsUsed || 0) / 60)}m {(chat.secondsUsed || 0) % 60}s • Paid: {Math.floor((chat.paidSecondsUsed || 0) / 60)}m {(chat.paidSecondsUsed || 0) % 60}s
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          {(() => {
                            const billedAmt = (Number(chat.totalBilled) || 0) > 0 ? Number(chat.totalBilled) : chat.isUnlocked ? (chat.unlockPrice || 19) : 0;
                            const isPaid = billedAmt > 0;
                            return (
                              <span style={{ fontWeight: 700, color: isPaid ? '#15803D' : '#B45309' }}>
                                {isPaid ? `Billed ₹${billedAmt} (${chat.billedMinutes || 0}m)` : 'Free Trial'}
                              </span>
                            );
                          })()}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: '1rem' }}>No AI astrology chat sessions yet.</div>
                )}

                {/* Cashfree Gateway & Payment Records */}
                <h4 style={{ margin: '0.75rem 0 0.5rem 0', color: '#8B0D18', fontSize: '0.92rem' }}>
                  Cashfree Gateway Payments ({activityData.paymentTransactions?.length || 0})
                </h4>
                {activityData.paymentTransactions && activityData.paymentTransactions.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                    {activityData.paymentTransactions.map((gp: any) => (
                      <div key={gp.paymentOrderId || gp._id} style={{ padding: '0.65rem', border: '1px solid #E8DFD5', backgroundColor: '#FFFDF9', borderRadius: '6px', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong>{gp.businessPayload?.planTitle || gp.businessPayload?.pujaTitle || gp.purpose}</strong> • <span className="font-mono">{gp.paymentOrderId}</span>
                          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                            GW: ₹{gp.gatewayAmount || 0} | Wallet: ₹{gp.walletUsedAmount || 0}
                            {gp.cfPaymentId ? ` • CF Ref: ${gp.cfPaymentId}` : ''}
                            {Number(gp.refundedAmount || 0) > 0 ? ` • Refunded: ₹${gp.refundedAmount}` : ''}
                          </div>
                        </div>
                        <div style={{ textAlign: 'right' }}>
                          <div style={{ fontWeight: 700, color: gp.status === 'PAID' ? '#15803D' : gp.status === 'PENDING' ? '#B45309' : '#B91C1C' }}>
                            ₹{gp.netPayableAmount || 0} • {gp.status}
                          </div>
                          <div style={{ fontSize: '0.7rem', color: '#64748B' }}>
                            {gp.createdAt ? new Date(gp.createdAt).toLocaleDateString('en-IN') : ''}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: '1rem' }}>No Cashfree gateway transactions yet.</div>
                )}

                {/* Palm Readings */}
                <h4 style={{ margin: '0.75rem 0 0.5rem 0', color: '#8B0D18', fontSize: '0.92rem' }}>
                  Hastarekha Palm Scans ({activityData.palmReadings?.length || 0})
                </h4>
                {activityData.palmReadings && activityData.palmReadings.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                    {activityData.palmReadings.map((p: any) => (
                      <div key={p._id} style={{ padding: '0.65rem', border: '1px solid #E8DFD5', borderRadius: '6px', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div>
                          <strong style={{ textTransform: 'capitalize' }}>{p.handSide} Palm</strong> • {p.handType?.element || 'Vedic Scan'}
                          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                            Palm ID: {p.externalPalmId || '—'}
                          </div>
                        </div>
                        <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                          {p.createdAt ? new Date(p.createdAt).toLocaleDateString('en-IN') : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: '1rem' }}>No palm scans recorded yet.</div>
                )}

                {/* Generated Kundlis */}
                <h4 style={{ margin: '0.75rem 0 0.5rem 0', color: '#8B0D18', fontSize: '0.92rem' }}>
                  Generated Janam Kundlis ({activityData.kundlis?.length || 0})
                </h4>
                {activityData.kundlis && activityData.kundlis.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                    {activityData.kundlis.map((k: any) => (
                      <div key={k._id} style={{ padding: '0.65rem', border: '1px solid #E8DFD5', borderRadius: '6px', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between' }}>
                        <div>
                          <strong>{k.name}</strong> ({k.rashi || k.lagna})
                          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                            DOB: {k.dateOfBirth} • Nakshatra: {k.nakshatra || '—'} • {k.birthPlace?.city || 'India'}
                          </div>
                        </div>
                        <span style={{ fontSize: '0.72rem', fontWeight: 600, color: k.manglik?.isManglik ? '#B91C1C' : '#15803D' }}>
                          {k.manglik?.isManglik ? 'Manglik' : 'Non-Manglik'}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: '1rem' }}>No Kundlis generated yet.</div>
                )}

                {/* Personal Rashifal Reports */}
                <h4 style={{ margin: '0.75rem 0 0.5rem 0', color: '#8B0D18', fontSize: '0.92rem' }}>
                  Personal Rashifal Reports ({activityData.rashifals?.length || 0})
                </h4>
                {activityData.rashifals && activityData.rashifals.length > 0 ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1rem' }}>
                    {activityData.rashifals.map((r: any) => (
                      <div key={r._id} style={{ padding: '0.65rem', border: '1px solid #E8DFD5', borderRadius: '6px', fontSize: '0.82rem', display: 'flex', justifyContent: 'space-between' }}>
                        <div>
                          <strong>{r.name}</strong> — {r.rashi}
                          <div style={{ fontSize: '0.75rem', color: '#64748B' }}>
                            Lucky #{r.luckyNumber ?? '—'} ({r.luckyColor || '—'})
                          </div>
                        </div>
                        <span style={{ fontSize: '0.72rem', color: '#64748B' }}>
                          {r.createdAt ? new Date(r.createdAt).toLocaleDateString('en-IN') : ''}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ fontSize: '0.8rem', color: '#94A3B8', marginBottom: '1rem' }}>No personal Rashifals generated yet.</div>
                )}
              </div>
            ) : (
              <div style={{ padding: '2rem', textAlign: 'center', color: '#64748B' }}>
                Activity records not available.
              </div>
            )}
          </div>
        </div>
      )}

      {/* Adjust Wallet Modal */}
      {selectedUserForWallet && (
        <div
          className="admin-modal-backdrop"
          onClick={() => setSelectedUserForWallet(null)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
          }}
        >
          <div
            className="admin-modal-dialog"
            onClick={(e) => e.stopPropagation()}
            style={{
              width: '90%',
              maxWidth: '440px',
              backgroundColor: '#FFF',
              borderRadius: '12px',
              padding: '1.5rem',
            }}
          >
            <h3 style={{ margin: '0 0 0.5rem 0', fontSize: '1.1rem', color: '#0F172A' }}>
              Adjust Devotee Wallet
            </h3>
            <p style={{ margin: '0 0 1rem 0', fontSize: '0.8rem', color: '#64748B' }}>
              Adjust balance for <strong>{selectedUserForWallet.fullName}</strong>. Current balance: <strong>₹{selectedUserForWallet.walletBalance}</strong>
            </p>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                Adjustment Type
              </label>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  onClick={() => setWalletActionType('credit')}
                  style={{
                    flex: 1,
                    padding: '0.45rem',
                    borderRadius: '6px',
                    border: walletActionType === 'credit' ? '2px solid #16A34A' : '1px solid #CBD5E1',
                    backgroundColor: walletActionType === 'credit' ? '#DCFCE7' : '#FFF',
                    fontWeight: 700,
                    color: walletActionType === 'credit' ? '#166534' : '#64748B',
                    cursor: 'pointer',
                  }}
                >
                  + Credit
                </button>
                <button
                  type="button"
                  onClick={() => setWalletActionType('debit')}
                  style={{
                    flex: 1,
                    padding: '0.45rem',
                    borderRadius: '6px',
                    border: walletActionType === 'debit' ? '2px solid #DC2626' : '1px solid #CBD5E1',
                    backgroundColor: walletActionType === 'debit' ? '#FEE2E2' : '#FFF',
                    fontWeight: 700,
                    color: walletActionType === 'debit' ? '#991B1B' : '#64748B',
                    cursor: 'pointer',
                  }}
                >
                  – Debit
                </button>
              </div>
            </div>

            <div style={{ marginBottom: '1rem' }}>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                Amount (₹)
              </label>
              <input
                type="number"
                min="1"
                value={walletAmount}
                onChange={(e) => setWalletAmount(e.target.value)}
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.95rem',
                  fontWeight: 600,
                }}
              />
            </div>

            <div style={{ marginBottom: '1.25rem' }}>
              <label style={{ display: 'block', fontSize: '0.78rem', fontWeight: 600, color: '#334155', marginBottom: '4px' }}>
                Audit Reason / Note
              </label>
              <input
                type="text"
                value={walletNote}
                onChange={(e) => setWalletNote(e.target.value)}
                placeholder="e.g. Promotional credit or resolution"
                style={{
                  width: '100%',
                  padding: '0.5rem',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  fontSize: '0.85rem',
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setSelectedUserForWallet(null)}
                disabled={adjustingWallet}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary-publish-btn"
                onClick={handleConfirmWalletAdjust}
                disabled={adjustingWallet}
              >
                {adjustingWallet ? 'Adjusting...' : 'Confirm Adjustment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Devotee Status Toggle Confirmation Modal */}
      {statusConfirmUser && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.7)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999999,
            padding: '1rem',
          }}
          onClick={() => setStatusConfirmUser(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '460px',
              width: '100%',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
              textAlign: 'center',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                backgroundColor: statusConfirmUser.accountStatus === 'Active' ? '#FEE2E2' : '#DCFCE7',
                color: statusConfirmUser.accountStatus === 'Active' ? '#DC2626' : '#16A34A',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
                fontSize: '1.4rem',
              }}
            >
              {statusConfirmUser.accountStatus === 'Active' ? '⏸' : '▶'}
            </div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0F172A' }}>
              {statusConfirmUser.accountStatus === 'Active'
                ? `Suspend Devotee Account?`
                : `Activate Devotee Account?`}
            </h3>
            <p style={{ margin: '0.45rem 0 1.25rem', fontSize: '0.86rem', color: '#64748B', lineHeight: 1.5 }}>
              {statusConfirmUser.accountStatus === 'Active'
                ? `Are you sure you want to suspend "${statusConfirmUser.fullName}"? They will not be able to book pujas or place spiritual orders.`
                : `Activate "${statusConfirmUser.fullName}"? This will restore full devotee ordering and consultation permissions.`}
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setStatusConfirmUser(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                style={{
                  padding: '0.65rem 1.35rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: statusConfirmUser.accountStatus === 'Active' ? '#DC2626' : '#16A34A',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: 'pointer',
                }}
                onClick={executeToggleStatus}
              >
                {statusConfirmUser.accountStatus === 'Active' ? 'Yes, Suspend Account' : 'Yes, Activate Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Devotee Ban Confirmation Modal */}
      {banConfirmUser && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999999,
            padding: '1rem',
          }}
          onClick={() => !isBanningUser && setBanConfirmUser(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '460px',
              width: '100%',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
              textAlign: 'center',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: banConfirmUser.accountStatus === 'Banned' ? '#DCFCE7' : '#FEE2E2',
                color: banConfirmUser.accountStatus === 'Banned' ? '#16A34A' : '#DC2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
                fontSize: '1.6rem',
              }}
            >
              {banConfirmUser.accountStatus === 'Banned' ? '🔓' : '🚫'}
            </div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#0F172A' }}>
              {banConfirmUser.accountStatus === 'Banned'
                ? `Unban Devotee Account?`
                : `Ban Devotee Account?`}
            </h3>
            <p style={{ margin: '0.5rem 0 1.5rem', fontSize: '0.86rem', color: '#64748B', lineHeight: 1.5 }}>
              {banConfirmUser.accountStatus === 'Banned'
                ? `Restore access for "${banConfirmUser.fullName}"? They will be able to log in, book pujas, and use their wallet balance.`
                : `Are you sure you want to ban "${banConfirmUser.fullName}" (${banConfirmUser.userId})? They will immediately be locked out of the app and unable to place orders or book consultations.`}
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setBanConfirmUser(null)}
                disabled={isBanningUser}
              >
                Cancel
              </button>
              <button
                type="button"
                style={{
                  padding: '0.65rem 1.35rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: banConfirmUser.accountStatus === 'Banned' ? '#16A34A' : '#DC2626',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: isBanningUser ? 'wait' : 'pointer',
                }}
                onClick={executeBanUser}
                disabled={isBanningUser}
              >
                {isBanningUser
                  ? 'Updating...'
                  : banConfirmUser.accountStatus === 'Banned'
                  ? 'Yes, Unban Account'
                  : 'Yes, Ban Account'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Devotee Permanent Deletion Confirmation Modal */}
      {deleteConfirmUser && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.75)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 999999,
            padding: '1rem',
          }}
          onClick={() => !isDeletingUser && setDeleteConfirmUser(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '460px',
              width: '100%',
              padding: '1.75rem',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
              textAlign: 'center',
              position: 'relative',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                width: '56px',
                height: '56px',
                borderRadius: '50%',
                backgroundColor: '#FEF2F2',
                border: '2px solid #FECACA',
                color: '#DC2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
                fontSize: '1.6rem',
              }}
            >
              🗑️
            </div>
            <h3 style={{ margin: 0, fontSize: '1.25rem', fontWeight: 700, color: '#991B1B' }}>
              Permanently Delete Devotee?
            </h3>
            <p style={{ margin: '0.5rem 0 1.5rem', fontSize: '0.86rem', color: '#64748B', lineHeight: 1.5 }}>
              Are you sure you want to permanently delete <strong style={{ color: '#0F172A' }}>{deleteConfirmUser.fullName}</strong> ({deleteConfirmUser.userId})?
              <br /><br />
              <span style={{ color: '#DC2626', fontWeight: 600 }}>⚠️ This action is irreversible.</span> All profile data, wallet holdings (₹{deleteConfirmUser.walletBalance}), and history will be deleted.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setDeleteConfirmUser(null)}
                disabled={isDeletingUser}
              >
                Cancel
              </button>
              <button
                type="button"
                style={{
                  padding: '0.65rem 1.35rem',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontWeight: 600,
                  fontSize: '0.88rem',
                  cursor: isDeletingUser ? 'wait' : 'pointer',
                }}
                onClick={executeDeleteUser}
                disabled={isDeletingUser}
              >
                {isDeletingUser ? 'Deleting...' : 'Yes, Delete Account'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default UserManagementView;

