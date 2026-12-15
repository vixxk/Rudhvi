import React, { useEffect, useState, useMemo } from 'react';
import {
  getAdminFeedbacks,
  updateAdminFeedbackStatus,
  AdminFeedbackItem,
} from '../api/client';
import { Skeleton, MetricsCardsSkeleton } from './common/Skeleton';
import {
  useSearchFocusTarget,
  matchesFocusId,
  useAutoScrollToFocusedElement,
} from '../utils/searchFocus';
import DateFilterControl from './common/DateFilterControl';
import {
  DEFAULT_DATE_FILTER,
  DateFilterState,
  isDateFilterActive,
  resolveDateBounds,
} from '../utils/dateFilter';

export const AdminFeedbackView: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [feedbacks, setFeedbacks] = useState<AdminFeedbackItem[]>([]);
  const [summary, setSummary] = useState({
    total: 0,
    suggestions: 0,
    feedbacks: 0,
    avgRating: 0,
    pending: 0,
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'All' | 'devotee' | 'astrologer'>('All');
  const [typeFilter, setTypeFilter] = useState<'All' | 'suggestion' | 'feedback'>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'New' | 'Reviewed' | 'Resolved'>('All');
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);

  // Modal / action state
  const [selectedItemForNote, setSelectedItemForNote] = useState<AdminFeedbackItem | null>(null);
  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [actionInProgressId, setActionInProgressId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const { focusId, focusTs } = useSearchFocusTarget();

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchFeedbacks = async () => {
    try {
      setLoading(true);
      const bounds = resolveDateBounds(dateFilter);
      const res = await getAdminFeedbacks({
        role: roleFilter !== 'All' ? roleFilter : undefined,
        type: typeFilter !== 'All' ? typeFilter : undefined,
        status: statusFilter !== 'All' ? statusFilter : undefined,
        category: categoryFilter !== 'All' ? categoryFilter : undefined,
        search: searchQuery.trim() || undefined,
        ...(isDateFilterActive(dateFilter)
          ? { from: bounds.fromIso, to: bounds.toIso }
          : {}),
      });

      const data = res?.data || res;
      if (data?.feedbacks && Array.isArray(data.feedbacks)) {
        // Map _id to id if necessary and sort strictly newest first
        const normalized = data.feedbacks.map((f: any) => ({
          ...f,
          id: f.id || f._id,
        }));
        const sorted = normalized.sort(
          (a: any, b: any) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
        );
        setFeedbacks(sorted);
      }
      if (data?.metrics) {
        setSummary({
          total: data.metrics.totalSubmissions || 0,
          suggestions: data.metrics.suggestionsCount || 0,
          feedbacks: data.metrics.feedbacksCount || 0,
          avgRating: parseFloat(data.metrics.averageRating) || 5.0,
          pending: data.metrics.newCount || 0,
        });
      } else if (data?.summary) {
        setSummary(data.summary);
      }
    } catch (err: any) {
      console.error('Failed to load devotee & astrologer feedback:', err);
      showToast('Error loading feedback submissions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFeedbacks();
  }, [roleFilter, typeFilter, statusFilter, categoryFilter, dateFilter]);

  useEffect(() => {
    if (loading || !focusId) return;
    const match = feedbacks.some((f) => matchesFocusId(focusId, f.id, (f as any)._id));
    if (!match && (roleFilter !== 'All' || typeFilter !== 'All' || statusFilter !== 'All' || categoryFilter !== 'All' || searchQuery || isDateFilterActive(dateFilter))) {
      setRoleFilter('All');
      setTypeFilter('All');
      setStatusFilter('All');
      setCategoryFilter('All');
      setSearchQuery('');
      setDateFilter(DEFAULT_DATE_FILTER);
    }
  }, [loading, focusId, focusTs, feedbacks]);

  useAutoScrollToFocusedElement(focusId, !loading && feedbacks.length > 0, focusTs, feedbacks.length);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    fetchFeedbacks();
  };

  const handleUpdateStatus = async (
    id: string,
    newStatus: 'New' | 'Reviewed' | 'Resolved',
    notes?: string
  ) => {
    try {
      setActionInProgressId(id);
      await updateAdminFeedbackStatus(id, {
        status: newStatus,
        adminNotes: notes,
      });
      showToast(`Status updated to ${newStatus}`);
      await fetchFeedbacks();
    } catch (err: any) {
      console.error('Failed to update status:', err);
      showToast('Failed to update status');
    } finally {
      setActionInProgressId(null);
    }
  };

  const handleSaveNote = async () => {
    if (!selectedItemForNote) return;
    try {
      setSavingNote(true);
      await updateAdminFeedbackStatus(selectedItemForNote.id, {
        adminNotes: noteText.trim(),
      });
      showToast('Admin note saved');
      setSelectedItemForNote(null);
      setNoteText('');
      await fetchFeedbacks();
    } catch (err: any) {
      console.error('Failed to save note:', err);
      showToast('Failed to save note');
    } finally {
      setSavingNote(false);
    }
  };

  const categories = useMemo(() => {
    const defaultCats = [
      'Puja Experience',
      'Astrologer Consultation',
      'Spiritual Store',
      'Prasad Delivery',
      'App Performance',
      'Consultation Calling',
      'Audio / Video Quality',
      'Earnings & Payouts',
      'Devotee Connect',
      'Other Suggestions',
      'Other',
    ];
    return ['All', ...defaultCats];
  }, []);

  const formatRelativeTime = (isoString: string) => {
    try {
      const now = new Date();
      const past = new Date(isoString);
      const diffMs = now.getTime() - past.getTime();
      const diffMins = Math.floor(diffMs / (1000 * 60));
      const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
      const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

      if (diffMins < 1) return 'Just now';
      if (diffMins < 60) return `${diffMins}m ago`;
      if (diffHours < 24) return `${diffHours}h ago`;
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 30) return `${diffDays}d ago`;
      return past.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return '';
    }
  };

  const formatExactDateTime = (isoString: string) => {
    try {
      return new Date(isoString).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div style={{ padding: '24px', maxWidth: '1400px', margin: '0 auto', fontFamily: 'inherit' }}>
      {/* Toast Alert */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            background: '#800000',
            color: '#FFFFFF',
            padding: '12px 20px',
            borderRadius: '8px',
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            zIndex: 9999,
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            fontSize: '14px',
            fontWeight: 500,
          }}
        >
          <span>✓</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header Bar */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
            <span style={{ fontSize: '12px', fontWeight: 600, color: '#800000', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
              Rudhvi Admin Panel
            </span>
            <span style={{ color: '#D4AF37' }}>•</span>
            <span style={{ fontSize: '12px', color: '#6B7280' }}>Devotee Community Voice</span>
          </div>
          <h1
            style={{
              fontSize: '26px',
              fontWeight: 700,
              color: '#1F2937',
              margin: 0,
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
            }}
          >
            Feedback & Suggestions
          </h1>
          <p style={{ margin: '4px 0 0 0', color: '#6B7280', fontSize: '14px' }}>
            Direct thoughts, service feedback, feature suggestions & ratings from devotees and astrologers sorted newest first.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
          <button
            onClick={() => fetchFeedbacks()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '9px 16px',
              backgroundColor: '#FFFFFF',
              color: '#374151',
              border: '1px solid #D1D5DB',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 500,
              cursor: 'pointer',
              transition: 'background 0.2s',
            }}
            title="Refresh list"
          >
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <path d="M23 4v6h-6" />
              <path d="M1 20v-6h6" />
              <path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {/* Summary KPI Cards */}
      {loading && feedbacks.length === 0 ? (
        <MetricsCardsSkeleton count={5} />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          {/* Card 1: Total */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #ECE7DE',
              borderRadius: '12px',
              padding: '18px 20px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: 500, marginBottom: '6px' }}>
              Total Submissions
            </div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#111827' }}>
              {summary.total}
            </div>
            <div style={{ fontSize: '12px', color: '#800000', marginTop: '4px', fontWeight: 500 }}>
              Devotee & astrologer ideas
            </div>
          </div>

          {/* Card 2: Suggestions */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #ECE7DE',
              borderRadius: '12px',
              padding: '18px 20px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: 500, marginBottom: '6px' }}>
              💡 Suggestions
            </div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#D97706' }}>
              {summary.suggestions}
            </div>
            <div style={{ fontSize: '12px', color: '#92400E', marginTop: '4px' }}>
              Platform enhancement ideas
            </div>
          </div>

          {/* Card 3: Experience Feedback */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #ECE7DE',
              borderRadius: '12px',
              padding: '18px 20px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: 500, marginBottom: '6px' }}>
              📝 Experience Feedback
            </div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#2563EB' }}>
              {summary.feedbacks}
            </div>
            <div style={{ fontSize: '12px', color: '#1D4ED8', marginTop: '4px' }}>
              Puja, Astro & Store reviews
            </div>
          </div>

          {/* Card 4: Average Rating */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #ECE7DE',
              borderRadius: '12px',
              padding: '18px 20px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: 500, marginBottom: '6px' }}>
              ★ Average Rating
            </div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: '#B45309', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <span>{summary.avgRating > 0 ? summary.avgRating.toFixed(1) : '5.0'}</span>
              <span style={{ fontSize: '20px', color: '#F59E0B' }}>★</span>
            </div>
            <div style={{ fontSize: '12px', color: '#6B7280', marginTop: '4px' }}>
              Across devotee & astrologer ratings
            </div>
          </div>

          {/* Card 5: Pending Review */}
          <div
            style={{
              background: '#FFFFFF',
              border: '1px solid #ECE7DE',
              borderRadius: '12px',
              padding: '18px 20px',
              boxShadow: '0 1px 3px rgba(0,0,0,0.03)',
            }}
          >
            <div style={{ fontSize: '13px', color: '#6B7280', fontWeight: 500, marginBottom: '6px' }}>
              ⏳ Pending Review
            </div>
            <div style={{ fontSize: '28px', fontWeight: 700, color: summary.pending > 0 ? '#DC2626' : '#059669' }}>
              {summary.pending}
            </div>
            <div style={{ fontSize: '12px', color: summary.pending > 0 ? '#B91C1C' : '#047857', marginTop: '4px' }}>
              {summary.pending > 0 ? 'Requires attention' : 'All caught up'}
            </div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div
        style={{
          background: '#FFFFFF',
          border: '1px solid #ECE7DE',
          borderRadius: '12px',
          padding: '16px 20px',
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '14px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        {/* Left: Search input */}
        <form
          onSubmit={handleSearchSubmit}
          style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1 1 300px', maxWidth: '420px' }}
        >
          <div style={{ position: 'relative', width: '100%' }}>
            <input
              type="text"
              placeholder="Search name, phone, email or keywords..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                width: '100%',
                padding: '9px 12px 9px 36px',
                border: '1px solid #D1D5DB',
                borderRadius: '8px',
                fontSize: '13.5px',
                outline: 'none',
              }}
            />
            <svg
              style={{ position: 'absolute', left: '11px', top: '50%', transform: 'translateY(-50%)', color: '#9CA3AF' }}
              width="16"
              height="16"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <circle cx="11" cy="11" r="8" />
              <line x1="21" y1="21" x2="16.65" y2="16.65" />
            </svg>
          </div>
          <button
            type="submit"
            style={{
              padding: '9px 14px',
              background: '#800000',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              fontSize: '13px',
              fontWeight: 500,
              cursor: 'pointer',
              whiteSpace: 'nowrap',
            }}
          >
            Search
          </button>
        </form>

        {/* Right: Filter dropdowns & type toggles */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {/* Role Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '13px', color: '#4B5563', fontWeight: 500 }}>From:</span>
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as any)}
              style={{
                padding: '7px 10px',
                border: '1px solid #D1D5DB',
                borderRadius: '8px',
                fontSize: '13px',
                background: '#FFFFFF',
                color: '#374151',
                outline: 'none',
              }}
            >
              <option value="All">All Users</option>
              <option value="devotee">🙏 Devotee</option>
              <option value="astrologer">✨ Astrologer</option>
            </select>
          </div>

          {/* Status Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '13px', color: '#4B5563', fontWeight: 500 }}>Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              style={{
                padding: '7px 10px',
                border: '1px solid #D1D5DB',
                borderRadius: '8px',
                fontSize: '13px',
                background: '#FFFFFF',
                color: '#374151',
                outline: 'none',
              }}
            >
              <option value="All">All Statuses</option>
              <option value="New">New</option>
              <option value="Reviewed">Reviewed</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          {/* Type Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '13px', color: '#4B5563', fontWeight: 500 }}>Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as any)}
              style={{
                padding: '7px 10px',
                border: '1px solid #D1D5DB',
                borderRadius: '8px',
                fontSize: '13px',
                background: '#FFFFFF',
                color: '#374151',
                outline: 'none',
              }}
            >
              <option value="All">All Types</option>
              <option value="suggestion">💡 Suggestion</option>
              <option value="feedback">📝 Feedback</option>
            </select>
          </div>

          {/* Category Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '13px', color: '#4B5563', fontWeight: 500 }}>Category:</span>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              style={{
                padding: '7px 10px',
                border: '1px solid #D1D5DB',
                borderRadius: '8px',
                fontSize: '13px',
                background: '#FFFFFF',
                color: '#374151',
                outline: 'none',
              }}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <DateFilterControl
            value={dateFilter}
            onChange={setDateFilter}
            ariaLabel="Filter feedback submissions by date"
          />
        </div>
      </div>

      {/* Submissions List (Sorted by Time: Latest First) */}
      {loading ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              style={{
                background: '#FFFFFF',
                border: '1px solid #ECE7DE',
                borderRadius: '12px',
                padding: '20px',
              }}
            >
              <Skeleton height="20px" width="40%" style={{ marginBottom: '12px' }} />
              <Skeleton height="16px" width="85%" style={{ marginBottom: '8px' }} />
              <Skeleton height="16px" width="60%" />
            </div>
          ))}
        </div>
      ) : feedbacks.length === 0 ? (
        <div
          style={{
            background: '#FFFFFF',
            border: '1px solid #ECE7DE',
            borderRadius: '12px',
            padding: '48px 24px',
            textAlign: 'center',
            color: '#6B7280',
          }}
        >
          <div style={{ fontSize: '32px', marginBottom: '10px' }}>📭</div>
          <div style={{ fontSize: '16px', fontWeight: 600, color: '#1F2937', marginBottom: '4px' }}>
            No Feedback or Suggestions Found
          </div>
          <p style={{ margin: 0, fontSize: '13.5px' }}>
            No submissions match the selected filters or search keyword.
          </p>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {feedbacks.map((item) => {
            const isSuggestion = item.type === 'suggestion';
            const isAstrologer = item.userRole === 'astrologer';
            const isNew = item.status === 'New';
            const isReviewed = item.status === 'Reviewed';
            const isResolved = item.status === 'Resolved';
            const isFocused = matchesFocusId(focusId, item.id, (item as any)._id);

            return (
              <div
                key={item.id}
                data-focus-match={isFocused ? 'true' : undefined}
                className={isFocused ? 'search-focus-highlight' : undefined}
                style={{
                  background: '#FFFFFF',
                  border: isNew ? '1px solid #FCD34D' : '1px solid #ECE7DE',
                  borderRadius: '12px',
                  padding: '20px',
                  boxShadow: isNew ? '0 2px 8px rgba(245, 158, 11, 0.08)' : '0 1px 3px rgba(0,0,0,0.02)',
                  position: 'relative',
                  transition: 'border-color 0.2s',
                }}
              >
                {/* Top Row: Sender & Meta */}
                <div
                  style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'flex-start',
                    flexWrap: 'wrap',
                    gap: '12px',
                    marginBottom: '14px',
                  }}
                >
                  {/* Sender Info */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                    <div
                      style={{
                        width: '40px',
                        height: '40px',
                        borderRadius: '50%',
                        background: isAstrologer ? '#4C1D95' : '#800000',
                        color: '#D4AF37',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '16px',
                        fontWeight: 700,
                        border: '1.5px solid #D4AF37',
                      }}
                    >
                      {(item.userName || (isAstrologer ? 'A' : 'D')).charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <span style={{ fontSize: '15px', fontWeight: 600, color: '#111827' }}>
                          {item.userName}
                        </span>
                        {/* Role badge */}
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            background: isAstrologer ? '#F3E8FF' : '#FFF7ED',
                            color: isAstrologer ? '#6B21A8' : '#9A3412',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          {isAstrologer ? '✨ Astrologer' : '🙏 Devotee'}
                        </span>
                        {/* Type badge */}
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 600,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            background: isSuggestion ? '#FEF3C7' : '#EFF6FF',
                            color: isSuggestion ? '#92400E' : '#1E40AF',
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: '4px',
                          }}
                        >
                          {isSuggestion ? '💡 Suggestion' : '📝 Feedback'}
                        </span>
                        {/* Category badge */}
                        <span
                          style={{
                            fontSize: '11px',
                            fontWeight: 500,
                            padding: '2px 8px',
                            borderRadius: '12px',
                            background: '#F3F4F6',
                            color: '#4B5563',
                          }}
                        >
                          {item.category}
                        </span>
                      </div>
                      <div style={{ fontSize: '12.5px', color: '#6B7280', marginTop: '2px' }}>
                        <span>{item.userPhone || (isAstrologer ? 'Astrologer Partner' : 'Devotee Contact')}</span>
                        {item.userEmail && <span> • {item.userEmail}</span>}
                      </div>
                    </div>
                  </div>

                  {/* Right: Status Pill & Timestamp */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    {/* Stars */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: '2px' }}>
                      {[1, 2, 3, 4, 5].map((s) => (
                        <span
                          key={s}
                          style={{
                            fontSize: '16px',
                            color: s <= (item.rating || 5) ? '#F59E0B' : '#E5E7EB',
                          }}
                        >
                          ★
                        </span>
                      ))}
                    </div>

                    {/* Status Badge */}
                    <span
                      style={{
                        fontSize: '12px',
                        fontWeight: 600,
                        padding: '4px 10px',
                        borderRadius: '6px',
                        background: isNew
                          ? '#FEF3C7'
                          : isReviewed
                          ? '#DBEAFE'
                          : '#D1FAE5',
                        color: isNew
                          ? '#B45309'
                          : isReviewed
                          ? '#1D4ED8'
                          : '#065F46',
                      }}
                    >
                      {item.status}
                    </span>

                    <span
                      style={{ fontSize: '12.5px', color: '#6B7280', whiteSpace: 'nowrap' }}
                      title={formatExactDateTime(item.createdAt)}
                    >
                      {formatRelativeTime(item.createdAt)}
                    </span>
                  </div>
                </div>

                {/* Message Body */}
                <div
                  style={{
                    background: '#FAF8F5',
                    border: '1px solid #F0ECE4',
                    borderRadius: '8px',
                    padding: '14px 16px',
                    color: '#374151',
                    fontSize: '14px',
                    lineHeight: '1.55',
                    fontStyle: 'normal',
                    marginBottom: '12px',
                  }}
                >
                  "{item.message}"
                </div>

                {/* Admin Notes if present */}
                {item.adminNotes && (
                  <div
                    style={{
                      background: '#F0FDF4',
                      border: '1px solid #BBF7D0',
                      borderRadius: '8px',
                      padding: '10px 14px',
                      marginBottom: '12px',
                      fontSize: '13px',
                      color: '#166534',
                      display: 'flex',
                      alignItems: 'flex-start',
                      gap: '8px',
                    }}
                  >
                    <span style={{ fontWeight: 600 }}>Admin Note:</span>
                    <span>{item.adminNotes}</span>
                  </div>
                )}

                {/* Actions Row */}
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: '10px',
                    paddingTop: '10px',
                    borderTop: '1px solid #F3F4F6',
                  }}
                >
                  <div style={{ fontSize: '12px', color: '#9CA3AF' }}>
                    Submitted on: {formatExactDateTime(item.createdAt)}
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {isNew && (
                      <button
                        disabled={actionInProgressId === item.id}
                        onClick={() => handleUpdateStatus(item.id, 'Reviewed')}
                        style={{
                          padding: '6px 12px',
                          background: '#EFF6FF',
                          color: '#1D4ED8',
                          border: '1px solid #BFDBFE',
                          borderRadius: '6px',
                          fontSize: '12.5px',
                          fontWeight: 500,
                          cursor: 'pointer',
                        }}
                      >
                        Mark Reviewed
                      </button>
                    )}

                    {!isResolved && (
                      <button
                        disabled={actionInProgressId === item.id}
                        onClick={() => handleUpdateStatus(item.id, 'Resolved')}
                        style={{
                          padding: '6px 12px',
                          background: '#ECFDF5',
                          color: '#047857',
                          border: '1px solid #A7F3D0',
                          borderRadius: '6px',
                          fontSize: '12.5px',
                          fontWeight: 500,
                          cursor: 'pointer',
                        }}
                      >
                        Mark Resolved
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setSelectedItemForNote(item);
                        setNoteText(item.adminNotes || '');
                      }}
                      style={{
                        padding: '6px 12px',
                        background: '#FFFFFF',
                        color: '#4B5563',
                        border: '1px solid #D1D5DB',
                        borderRadius: '6px',
                        fontSize: '12.5px',
                        fontWeight: 500,
                        cursor: 'pointer',
                      }}
                    >
                      {item.adminNotes ? 'Edit Note' : '+ Add Note'}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Admin Note Modal */}
      {selectedItemForNote && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,0.45)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '16px',
          }}
        >
          <div
            style={{
              background: '#FFFFFF',
              borderRadius: '12px',
              width: '100%',
              maxWidth: '480px',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)',
            }}
          >
            <h3 style={{ margin: '0 0 8px 0', fontSize: '18px', fontWeight: 600, color: '#111827' }}>
              Add Internal Admin Note
            </h3>
            <p style={{ margin: '0 0 16px 0', fontSize: '13px', color: '#6B7280' }}>
              For devotee: <strong>{selectedItemForNote.userName}</strong> ({selectedItemForNote.userPhone})
            </p>

            <textarea
              rows={4}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="e.g. Followed up on call / passed feedback to development team..."
              style={{
                width: '100%',
                padding: '10px 12px',
                border: '1px solid #D1D5DB',
                borderRadius: '8px',
                fontSize: '13.5px',
                outline: 'none',
                boxSizing: 'border-box',
                marginBottom: '16px',
                fontFamily: 'inherit',
              }}
            />

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                type="button"
                onClick={() => {
                  setSelectedItemForNote(null);
                  setNoteText('');
                }}
                style={{
                  padding: '8px 16px',
                  background: '#F3F4F6',
                  color: '#4B5563',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={savingNote}
                onClick={handleSaveNote}
                style={{
                  padding: '8px 16px',
                  background: '#800000',
                  color: '#FFFFFF',
                  border: 'none',
                  borderRadius: '6px',
                  fontSize: '13px',
                  fontWeight: 500,
                  cursor: 'pointer',
                }}
              >
                {savingNote ? 'Saving...' : 'Save Note'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminFeedbackView;
