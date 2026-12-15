import React, { useEffect, useState } from 'react';
import {
  PujaModuleType,
  getPujaModuleItems,
  deletePujaModuleItem,
  togglePujaModuleItemFeatured,
} from '../../api/client';
import { MetricsCardsSkeleton, TableSkeleton } from '../common/Skeleton';
import {
  useSearchFocusTarget,
  matchesFocusId,
  useAutoScrollToFocusedElement,
} from '../../utils/searchFocus';
import DateFilterControl from '../common/DateFilterControl';
import {
  DEFAULT_DATE_FILTER,
  DateFilterState,
  matchesDateFilter,
} from '../../utils/dateFilter';

interface ModuleItemsListViewProps {
  moduleType: PujaModuleType;
  onCreateNew: () => void;
  onEditItem: (item: any) => void;
}

export const ModuleItemsListView: React.FC<ModuleItemsListViewProps> = ({
  moduleType,
  onCreateNew,
  onEditItem,
}) => {
  const isChadhava = moduleType === 'chadhava';
  const singular = isChadhava ? 'Chadhava' : 'Puja';
  const plural = isChadhava ? 'Chadhavas' : 'Pujas';

  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [toast, setToast] = useState<string | null>(null);
  const { focusId, focusTs } = useSearchFocusTarget();

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadItems = async () => {
    try {
      setLoading(true);
      const res = await getPujaModuleItems(moduleType);
      setItems(Array.isArray(res?.data) ? res.data : []);
    } catch (err: any) {
      showToast(err?.message || `Failed to load ${plural.toLowerCase()}`);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadItems();
  }, [moduleType]);

  const handleToggleFeatured = async (item: any) => {
    const id = item.pujaId || item._id;
    const next = !item.featuredOnHome;
    try {
      await togglePujaModuleItemFeatured(id, next);
      setItems((prev) =>
        prev.map((x) =>
          (x.pujaId || x._id) === id
            ? { ...x, featuredOnHome: next, visibility: next ? 'Featured' : 'Published' }
            : x
        )
      );
      showToast(next ? `${singular} featured on Home` : `Removed from Home Featured`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to update featured state');
    }
  };

  const handleDelete = async (item: any) => {
    const id = item.pujaId || item._id;
    if (!window.confirm(`Delete "${item.title}"? This action cannot be undone.`)) return;
    try {
      await deletePujaModuleItem(id);
      setItems((prev) => prev.filter((x) => (x.pujaId || x._id) !== id));
      showToast(`${singular} deleted`);
    } catch (err: any) {
      showToast(err?.message || 'Failed to delete');
    }
  };

  const filtered = items.filter((item) => {
    if (featuredOnly && !item.featuredOnHome) return false;
    if (statusFilter !== 'All' && (item.visibility || 'Published') !== statusFilter) return false;
    if (!matchesDateFilter(item.createdAt || item.updatedAt, dateFilter)) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      const match =
        String(item.title || '').toLowerCase().includes(q) ||
        String(item.category || '').toLowerCase().includes(q) ||
        String(item.templeName || '').toLowerCase().includes(q) ||
        String(item.pujaId || '').toLowerCase().includes(q);
      if (!match) return false;
    }
    return true;
  });

  useEffect(() => {
    if (!focusId || loading) return;
    const existsInItems = items.some((it) =>
      matchesFocusId(focusId, it._id, it.pujaId, it.slug)
    );
    const existsInFiltered = filtered.some((it) =>
      matchesFocusId(focusId, it._id, it.pujaId, it.slug)
    );
    if (existsInItems && !existsInFiltered) {
      setSearch('');
      setStatusFilter('All');
      setFeaturedOnly(false);
      setDateFilter(DEFAULT_DATE_FILTER);
    }
  }, [focusId, focusTs, loading, items]);

  useAutoScrollToFocusedElement(focusId, !loading && filtered.length > 0, focusTs, filtered.length);

  const featuredCount = items.filter((i) => i.featuredOnHome).length;
  const closedCount = items.filter((i) => i.isBookingClosed).length;

  return (
    <div className="online-puja-view-container">
      {toast && (
        <div className="admin-toast-banner">
          <span className="toast-text">{toast}</span>
        </div>
      )}

      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">{isChadhava ? 'Chadhava Catalogue' : 'Online Puja Catalogue'}</h1>
          <p className="view-main-subtitle">
            {isChadhava
              ? 'Create, edit, delete, and feature chadhavas with one-time or recurring plans and booking deadlines.'
              : 'Create, edit, delete, and feature pujas with reusable packages, add-ons, and booking deadlines.'}
          </p>
        </div>
        <div className="title-actions">
          <button type="button" className="primary-publish-btn" onClick={onCreateNew}>
            + Create {singular}
          </button>
        </div>
      </div>

      {loading ? (
        <>
          <MetricsCardsSkeleton />
          <TableSkeleton />
        </>
      ) : (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem', marginBottom: '1.25rem' }}>
            <div className="dashboard-card" style={{ padding: '1rem' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 600 }}>Total {plural}</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#0F172A' }}>{items.length}</div>
            </div>
            <div className="dashboard-card" style={{ padding: '1rem' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 600 }}>Featured on Home</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#B45309' }}>{featuredCount}</div>
            </div>
            <div className="dashboard-card" style={{ padding: '1rem' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 600 }}>Booking Open</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#15803D' }}>{items.length - closedCount}</div>
            </div>
            <div className="dashboard-card" style={{ padding: '1rem' }}>
              <div style={{ fontSize: '0.78rem', color: '#64748B', fontWeight: 600 }}>Booking Closed</div>
              <div style={{ fontSize: '1.6rem', fontWeight: 800, color: '#DC2626' }}>{closedCount}</div>
            </div>
          </div>

          <div className="dashboard-card">
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center', marginBottom: '1rem' }}>
              <input
                className="admin-text-input"
                style={{ flex: '1 1 240px' }}
                placeholder={`Search ${plural.toLowerCase()} by title, category, temple...`}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
              <select
                className="admin-select-input"
                style={{ width: '160px' }}
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
              >
                <option value="All">All Statuses</option>
                <option value="Published">Published</option>
                <option value="Featured">Featured</option>
                <option value="Draft">Draft</option>
              </select>
              <label style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem', fontWeight: 600, cursor: 'pointer' }}>
                <input
                  type="checkbox"
                  checked={featuredOnly}
                  onChange={(e) => setFeaturedOnly(e.target.checked)}
                />
                Featured only
              </label>
              <DateFilterControl
                value={dateFilter}
                onChange={setDateFilter}
                allLabel="All Dates"
                ariaLabel={`Filter ${plural.toLowerCase()} by date`}
              />
            </div>

            {filtered.length === 0 ? (
              <p className="text-muted" style={{ padding: '1.5rem 0', textAlign: 'center' }}>
                No {plural.toLowerCase()} match your filters.
              </p>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="admin-data-table" style={{ width: '100%' }}>
                  <thead>
                    <tr>
                      <th>{singular}</th>
                      <th>Category</th>
                      <th>{isChadhava ? 'Plans' : 'Packages'}</th>
                      <th>Starts From</th>
                      <th>Support WhatsApp</th>
                      <th>Deadline</th>
                      <th>Featured</th>
                      <th style={{ textAlign: 'right' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((item) => {
                      const isFocused = matchesFocusId(focusId, item._id, item.pujaId, item.slug);
                      return (
                      <tr
                        key={item._id || item.pujaId}
                        data-focus-match={isFocused ? 'true' : undefined}
                        className={isFocused ? 'search-focus-highlight' : undefined}
                      >
                        <td>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                            <img
                              src={item.images?.[0] || item.cover || '/pujas/maa_tara.jpg'}
                              alt={item.title}
                              style={{ width: '44px', height: '44px', borderRadius: '8px', objectFit: 'cover' }}
                            />
                            <div>
                              <div style={{ fontWeight: 700, color: '#0F172A' }}>{item.title}</div>
                              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                                {item.pujaId} {item.templeName ? `• ${item.templeName}` : ''}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td>{item.category || '—'}</td>
                        <td>
                          {isChadhava ? (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.2rem', fontSize: '0.78rem' }}>
                              {item.oneTimeEnabled !== false && (
                                <span>One-Time: ₹{Number(item.oneTimePrice ?? item.startsFrom ?? 0).toLocaleString('en-IN')}</span>
                              )}
                              {Boolean(item.subscriptionEnabled) && (
                                <span style={{ color: '#8B0D18', fontWeight: 600 }}>
                                  Sub: ₹{Number(item.subscriptionPrice || 0).toLocaleString('en-IN')}/{item.billingCycle || 'Monthly'}
                                </span>
                              )}
                            </div>
                          ) : (
                            `${item.packages?.length || 0} package(s)`
                          )}
                        </td>
                        <td style={{ fontWeight: 700 }}>₹{Number(item.startsFrom || 0).toLocaleString('en-IN')}</td>
                        <td style={{ fontSize: '0.82rem', color: '#047857', fontWeight: 600, whiteSpace: 'nowrap' }}>
                          {item.supportWhatsApp || 'Default Care'}
                        </td>
                        <td>
                          {item.bookingDeadline ? (
                            <span className={`status-pill ${item.isBookingClosed ? 'status-review' : 'status-ready'}`}>
                              {item.isBookingClosed ? 'Booking closed' : new Date(item.bookingDeadline).toLocaleDateString()}
                            </span>
                          ) : (
                            <span style={{ color: '#94A3B8', fontSize: '0.8rem' }}>No deadline</span>
                          )}
                        </td>
                        <td>
                          <button
                            type="button"
                            className={`status-pill ${item.featuredOnHome ? 'status-featured' : 'status-review'}`}
                            style={{ cursor: 'pointer', border: 'none' }}
                            onClick={() => handleToggleFeatured(item)}
                          >
                            {item.featuredOnHome ? '★ Featured' : 'Off'}
                          </button>
                        </td>
                        <td style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                          <button
                            type="button"
                            className="secondary-outline-btn"
                            style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem', marginRight: '0.4rem' }}
                            onClick={() => onEditItem(item)}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="secondary-outline-btn"
                            style={{ padding: '0.3rem 0.7rem', fontSize: '0.78rem', color: '#DC2626', borderColor: '#FCA5A5' }}
                            onClick={() => handleDelete(item)}
                          >
                            Delete
                          </button>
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
    </div>
  );
};

export default ModuleItemsListView;

