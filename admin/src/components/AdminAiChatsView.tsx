import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  getAdminAiChatsList,
  getAdminAiChatById,
  deleteAdminAiChat,
} from '../api/client';
import { MetricsCardsSkeleton, TableSkeleton, Skeleton } from './common/Skeleton';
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

export interface AiChatMessageItem {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  time?: string;
  timestamp?: string;
  source?: string;
  externalMessageId?: string;
}

export interface AiChatSessionItem {
  _id: string;
  userId: string;
  userName?: string;
  userPhone?: string;
  astrologerName: string;
  astrologerSpecialty?: string;
  language: string;
  externalSid?: string;
  birthDetails?: {
    name?: string;
    dateOfBirth?: string;
    birthTime?: string;
    birthPeriod?: string;
    city?: string;
    state?: string;
    country?: string;
    gender?: string;
  };
  apiSource?: string;
  freeTrialDurationSeconds: number;
  secondsUsed: number;
  ratePerMin?: number;
  paidSecondsUsed?: number;
  billedMinutes?: number;
  totalBilled?: number;
  billingStatus?: string;
  isUnlocked: boolean;
  unlockPrice: number;
  totalMessagesCount?: number;
  lastMessageAt?: string;
  messages: AiChatMessageItem[];
  createdAt: string;
  updatedAt: string;
}

interface AiChatSummary {
  totalSessions: number;
  unlockedSessions: number;
  totalMessages: number;
  totalRevenue: number;
}

const formatDateTimeIST = (iso?: string) => {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
};

const formatDuration = (secs = 0) => {
  const safe = Math.max(0, Math.round(secs));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${m}m ${String(s).padStart(2, '0')}s`;
};

const renderInlineMarkdown = (text: string): React.ReactNode[] => {
  const tokens = text.split(/(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|`[^`]+`)/g);
  return tokens
    .filter((part) => part.length > 0)
    .map((part, idx) => {
      if (
        (part.startsWith('**') && part.endsWith('**') && part.length > 4) ||
        (part.startsWith('__') && part.endsWith('__') && part.length > 4)
      ) {
        return (
          <strong key={idx} style={{ fontWeight: 700, color: '#1C1317' }}>
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return <em key={idx}>{part.slice(1, -1)}</em>;
      }
      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <code
            key={idx}
            style={{
              backgroundColor: '#FAF3E7',
              color: '#8B0D18',
              padding: '1px 4px',
              borderRadius: '4px',
              fontSize: '12.5px',
            }}
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>;
    });
};

const renderFormattedAiTranscript = (text: string): React.ReactNode => {
  const lines = (text || '').replace(/\r\n/g, '\n').trim().split('\n');
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', fontSize: '13.5px', lineHeight: 1.55 }}>
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) {
          return <div key={`sp-${index}`} style={{ height: '6px' }} />;
        }
        if (/^[-*_]{3,}$/.test(line)) {
          return <hr key={`hr-${index}`} style={{ border: 'none', borderTop: '1px solid #E8DFD5', margin: '4px 0' }} />;
        }
        const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
        if (headingMatch) {
          return (
            <div
              key={`hd-${index}`}
              style={{
                fontWeight: 700,
                fontSize: '14.5px',
                color: '#8B0D18',
                marginTop: index === 0 ? 0 : '6px',
              }}
            >
              {renderInlineMarkdown(headingMatch[1])}
            </div>
          );
        }
        const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <div key={`bl-${index}`} style={{ display: 'flex', gap: '8px', alignItems: 'flex-start', paddingLeft: '4px' }}>
              <span style={{ color: '#B45309', fontWeight: 700 }}>•</span>
              <span style={{ flex: 1 }}>{renderInlineMarkdown(bulletMatch[1])}</span>
            </div>
          );
        }
        const numberedMatch = line.match(/^(\d+[.)])\s+(.+)$/);
        if (numberedMatch) {
          return (
            <div key={`nm-${index}`} style={{ display: 'flex', gap: '7px', alignItems: 'flex-start', paddingLeft: '4px' }}>
              <span style={{ color: '#8B0D18', fontWeight: 700 }}>{numberedMatch[1]}</span>
              <span style={{ flex: 1 }}>{renderInlineMarkdown(numberedMatch[2])}</span>
            </div>
          );
        }
        return <div key={`ln-${index}`}>{renderInlineMarkdown(line)}</div>;
      })}
    </div>
  );
};

const AdminAiChatsView: React.FC = () => {
  const [sessions, setSessions] = useState<AiChatSessionItem[]>([]);
  const [summary, setSummary] = useState<AiChatSummary>({
    totalSessions: 0,
    unlockedSessions: 0,
    totalMessages: 0,
    totalRevenue: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlocked' | 'trial'>('all');
  const [astrologerFilter, setAstrologerFilter] = useState<string>('all');
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);

  const [selectedSession, setSelectedSession] = useState<AiChatSessionItem | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const [deleteTarget, setDeleteTarget] = useState<AiChatSessionItem | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);
  const { focusId, focusTs } = useSearchFocusTarget();
  const focusAppliedRef = React.useRef<string>('');

  const loadSessions = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const bounds = resolveDateBounds(dateFilter);
      const res = await getAdminAiChatsList({
        search: searchQuery.trim() || undefined,
        status: statusFilter,
        astrologer: astrologerFilter,
        ...(isDateFilterActive(dateFilter)
          ? { from: bounds.fromIso, to: bounds.toIso }
          : {}),
      });
      const payload = res?.data || res;
      if (payload) {
        setSessions(Array.isArray(payload.sessions) ? payload.sessions : []);
        if (payload.summary) {
          setSummary(payload.summary);
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load AI astrology chat sessions');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, statusFilter, astrologerFilter, dateFilter]);

  useEffect(() => {
    loadSessions();
  }, [loadSessions]);

  useEffect(() => {
    if (loading || !focusId) return;
    const match = sessions.find((s) => matchesFocusId(focusId, s._id, s.externalSid, s.userId));
    if (!match) {
      if (searchQuery || statusFilter !== 'all' || astrologerFilter !== 'all' || isDateFilterActive(dateFilter)) {
        setSearchQuery('');
        setStatusFilter('all');
        setAstrologerFilter('all');
        setDateFilter(DEFAULT_DATE_FILTER);
      }
      return;
    }
    const sig = `${focusId}:${focusTs}`;
    if (focusAppliedRef.current !== sig) {
      focusAppliedRef.current = sig;
      handleOpenTranscript(match);
    }
  }, [loading, focusId, focusTs, sessions]);

  useAutoScrollToFocusedElement(focusId, !loading && sessions.length > 0, focusTs, sessions.length);

  const astrologerOptions = useMemo(() => {
    const names = new Set<string>(['Rishi Vedant']);
    sessions.forEach((s) => {
      if (s.astrologerName) names.add(s.astrologerName);
    });
    return Array.from(names);
  }, [sessions]);

  const handleOpenTranscript = async (session: AiChatSessionItem) => {
    setSelectedSession(session);
    setLoadingDetail(true);
    try {
      const res = await getAdminAiChatById(session._id);
      if (res?.data?._id) {
        setSelectedSession(res.data);
      }
    } catch {
      // Keep already-loaded session preview if detail fetch fails
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminAiChat(deleteTarget._id);
      if (selectedSession?._id === deleteTarget._id) {
        setSelectedSession(null);
      }
      setDeleteTarget(null);
      await loadSessions();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete session');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div style={{ padding: '24px', backgroundColor: '#FAF7F2', minHeight: '100%' }}>
      {/* Header */}
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '24px',
          flexWrap: 'wrap',
          gap: '16px',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '26px' }}>🤖</span>
            <h1
              style={{
                margin: 0,
                fontSize: '24px',
                fontWeight: 700,
                color: '#3B1214',
                fontFamily: 'serif',
              }}
            >
              AI Astrology Chat Sessions
            </h1>
          </div>
          <p style={{ margin: '4px 0 0 0', color: '#7E6B65', fontSize: '14px' }}>
            Inspect devotee conversations with Rudhvi AI Astrologers, birth context, trial vs unlocked revenue, and full transcripts.
          </p>
        </div>

        <button
          onClick={loadSessions}
          disabled={loading}
          style={{
            padding: '10px 18px',
            backgroundColor: '#FFFFFF',
            border: '1px solid #D99426',
            color: '#8B0D18',
            borderRadius: '8px',
            cursor: 'pointer',
            fontWeight: 600,
            fontSize: '13px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
          }}
        >
          <span>🔄</span> {loading ? 'Refreshing...' : 'Refresh Sessions'}
        </button>
      </div>

      {/* KPI Grid */}
      {loading && sessions.length === 0 ? (
        <MetricsCardsSkeleton count={4} />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '16px',
            marginBottom: '22px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '16px 20px',
              borderRadius: '12px',
              border: '1px solid #E8DFD5',
              boxShadow: '0 1px 4px rgba(59, 18, 20, 0.04)',
            }}
          >
            <div style={{ fontSize: '12px', color: '#7E6B65', fontWeight: 600 }}>TOTAL AI SESSIONS</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#3B1214', marginTop: '6px' }}>
              {summary.totalSessions}
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '16px 20px',
              borderRadius: '12px',
              border: '1px solid #E8DFD5',
              boxShadow: '0 1px 4px rgba(59, 18, 20, 0.04)',
            }}
          >
            <div style={{ fontSize: '12px', color: '#7E6B65', fontWeight: 600 }}>PAID / UNLOCKED SESSIONS</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#15803D', marginTop: '6px' }}>
              {summary.unlockedSessions}
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '16px 20px',
              borderRadius: '12px',
              border: '1px solid #E8DFD5',
              boxShadow: '0 1px 4px rgba(59, 18, 20, 0.04)',
            }}
          >
            <div style={{ fontSize: '12px', color: '#7E6B65', fontWeight: 600 }}>TOTAL MESSAGES EXCHANGED</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#8B0D18', marginTop: '6px' }}>
              {summary.totalMessages}
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '16px 20px',
              borderRadius: '12px',
              border: '1px solid #E8DFD5',
              boxShadow: '0 1px 4px rgba(59, 18, 20, 0.04)',
            }}
          >
            <div style={{ fontSize: '12px', color: '#7E6B65', fontWeight: 600 }}>AI SESSION REVENUE</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#B45309', marginTop: '6px' }}>
              ₹{summary.totalRevenue}
            </div>
          </div>
        </div>
      )}

      {/* Filters Bar */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          padding: '16px 20px',
          borderRadius: '12px',
          border: '1px solid #E8DFD5',
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', alignItems: 'center', flex: 1 }}>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by devotee name, phone, userId, or message text..."
            style={{
              flex: '1 1 280px',
              padding: '9px 14px',
              borderRadius: '8px',
              border: '1px solid #DCD3C8',
              fontSize: '13.5px',
              color: '#1C1317',
              backgroundColor: '#FAF7F2',
              outline: 'none',
            }}
          />

          <select
            value={astrologerFilter}
            onChange={(e) => setAstrologerFilter(e.target.value)}
            style={{
              padding: '9px 12px',
              borderRadius: '8px',
              border: '1px solid #DCD3C8',
              fontSize: '13.5px',
              color: '#3B1214',
              backgroundColor: '#FFFFFF',
            }}
          >
            <option value="all">All AI Astrologers</option>
            {astrologerOptions.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>

          <DateFilterControl
            value={dateFilter}
            onChange={setDateFilter}
            ariaLabel="Filter AI astro chats by date"
          />
        </div>

        <div style={{ display: 'flex', gap: '6px' }}>
          {(['all', 'unlocked', 'trial'] as const).map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                style={{
                  padding: '8px 14px',
                  borderRadius: '8px',
                  border: active ? '1px solid #8B0D18' : '1px solid #E8DFD5',
                  backgroundColor: active ? '#8B0D18' : '#FFFFFF',
                  color: active ? '#FFFFFF' : '#4A4347',
                  fontSize: '12.5px',
                  fontWeight: 600,
                }}
              >
                {st === 'all' ? 'All Sessions' : st === 'unlocked' ? 'Unlocked (Paid)' : 'Free Trial'}
              </button>
            );
          })}
        </div>
      </div>

      {error && (
        <div
          style={{
            marginBottom: '16px',
            padding: '12px 16px',
            backgroundColor: '#FEE2E2',
            border: '1px solid #FCA5A5',
            borderRadius: '8px',
            color: '#991B1B',
            fontSize: '13px',
          }}
        >
          {error}
        </div>
      )}

      {/* Sessions Table */}
      {loading ? (
        <TableSkeleton rows={6} columns={7} />
      ) : (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '12px',
            border: '1px solid #E8DFD5',
            overflowX: 'auto',
            boxShadow: '0 2px 6px rgba(59, 18, 20, 0.04)',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '920px' }}>
            <thead>
              <tr style={{ backgroundColor: '#FBF6EE', borderBottom: '1px solid #E8DFD5' }}>
                {['Devotee', 'AI Astrologer', 'Birth Context', 'Usage & Messages', 'Billing Status', 'Last Active', 'Actions'].map(
                  (col) => (
                    <th
                      key={col}
                      style={{
                        textAlign: 'left',
                        padding: '12px 14px',
                        fontSize: '11.5px',
                        fontWeight: 700,
                        color: '#6E5A54',
                        textTransform: 'uppercase',
                        letterSpacing: '0.04em',
                      }}
                    >
                      {col}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {sessions.length === 0 ? (
              <tr>
                <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: '#7E6B65' }}>
                  No AI Astrology chat sessions match your current filter.
                </td>
              </tr>
            ) : (
              sessions.map((session) => {
                const msgCount = Array.isArray(session.messages) ? session.messages.length : session.totalMessagesCount || 0;
                const birth = session.birthDetails;
                const isFocused = matchesFocusId(focusId, session._id, session.externalSid);
                return (
                  <tr
                    key={session._id}
                    data-focus-match={isFocused ? 'true' : undefined}
                    className={isFocused ? 'search-focus-highlight' : undefined}
                    style={{ borderBottom: '1px solid #F2ECE4' }}
                  >
                    <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                      <div style={{ fontWeight: 700, color: '#3B1214', fontSize: '13.5px' }}>
                        {session.userName || birth?.name || 'Devotee'}
                      </div>
                      {session.userPhone && (
                        <div style={{ fontSize: '12px', color: '#6E5A54', marginTop: '2px' }}>
                          {session.userPhone}
                        </div>
                      )}
                      <div style={{ fontSize: '11px', color: '#9B8C87', marginTop: '2px', fontFamily: 'monospace' }}>
                        {session.userId}
                      </div>
                    </td>

                    <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                      <div style={{ fontWeight: 600, color: '#8B0D18', fontSize: '13.5px' }}>
                        {session.astrologerName}
                      </div>
                    </td>

                    <td style={{ padding: '12px 14px', verticalAlign: 'top', fontSize: '12px', color: '#4A4347' }}>
                      {birth?.dateOfBirth ? (
                        <>
                          <div>DOB: {birth.dateOfBirth}</div>
                          <div>
                            {birth.birthTime || '10:30'} {birth.birthPeriod || 'AM'}
                          </div>
                          {birth.city && <div style={{ color: '#7E6B65' }}>{birth.city}</div>}
                        </>
                      ) : (
                        <span style={{ color: '#9B8C87' }}>Not provided</span>
                      )}
                    </td>

                    <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                      <div style={{ fontWeight: 700, color: '#1C1317', fontSize: '13px' }}>
                        {msgCount} messages
                      </div>
                      <div style={{ fontSize: '11.5px', color: '#7E6B65', marginTop: '2px' }}>
                        Free: {formatDuration(session.secondsUsed)} • Paid:{' '}
                        {formatDuration(session.paidSecondsUsed || 0)}
                      </div>
                      {session.externalSid && (
                        <div style={{ fontSize: '10.5px', color: '#9B8C87', fontFamily: 'monospace', marginTop: '2px' }}>
                          sid: {session.externalSid.slice(0, 12)}...
                        </div>
                      )}
                    </td>

                    <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                      {(() => {
                        const billedAmt =
                          (Number(session.totalBilled) || 0) > 0
                            ? Number(session.totalBilled)
                            : session.isUnlocked
                            ? session.unlockPrice || 19
                            : 0;
                        const isPaid = billedAmt > 0 || (session.paidSecondsUsed || 0) > 0;
                        return (
                          <span
                            style={{
                              display: 'inline-block',
                              padding: '4px 10px',
                              borderRadius: '20px',
                              fontSize: '11.5px',
                              fontWeight: 700,
                              backgroundColor: isPaid ? '#DCFCE7' : '#FEF3C7',
                              color: isPaid ? '#15803D' : '#B45309',
                            }}
                          >
                            {isPaid
                              ? `Billed ₹${billedAmt} (${session.billedMinutes || 0}m)`
                              : `Free Trial${typeof session.ratePerMin === 'number' ? ` • ₹${session.ratePerMin}/m` : ''}`}
                          </span>
                        );
                      })()}
                      <div style={{ fontSize: '10.5px', color: '#8C8287', marginTop: '4px' }}>
                        {session.apiSource || 'astrologyapi_chat_live'}
                      </div>
                    </td>

                    <td style={{ padding: '12px 14px', verticalAlign: 'top', fontSize: '12px', color: '#5A4D48' }}>
                      {formatDateTimeIST(session.lastMessageAt || session.updatedAt)}
                    </td>

                    <td style={{ padding: '12px 14px', verticalAlign: 'top' }}>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          onClick={() => handleOpenTranscript(session)}
                          style={{
                            padding: '6px 12px',
                            borderRadius: '6px',
                            border: '1px solid #D99426',
                            backgroundColor: '#FFFBEB',
                            color: '#8B0D18',
                            fontSize: '12px',
                            fontWeight: 600,
                          }}
                        >
                          Transcript
                        </button>
                        <button
                          onClick={() => setDeleteTarget(session)}
                          style={{
                            padding: '6px 10px',
                            borderRadius: '6px',
                            border: '1px solid #FECACA',
                            backgroundColor: '#FEF2F2',
                            color: '#B91C1C',
                            fontSize: '12px',
                            fontWeight: 600,
                          }}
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
      )}

      {/* Transcript Inspection Modal */}
      {selectedSession && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(28, 19, 23, 0.58)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1000,
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              width: '100%',
              maxWidth: '780px',
              maxHeight: '88vh',
              display: 'flex',
              flexDirection: 'column',
              border: '1px solid #D99426',
              boxShadow: '0 20px 50px rgba(0, 0, 0, 0.25)',
              overflow: 'hidden',
            }}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '18px 22px',
                backgroundColor: '#FBF6EE',
                borderBottom: '1px solid #E8DFD5',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'flex-start',
                gap: '12px',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '19px', color: '#3B1214', fontFamily: 'serif' }}>
                  {selectedSession.userName || selectedSession.birthDetails?.name || 'Devotee'} ↔ {selectedSession.astrologerName}
                </h2>
                <div style={{ fontSize: '12.5px', color: '#6E5A54', marginTop: '4px', display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
                  <span>User ID: {selectedSession.userId}</span>
                  {selectedSession.userPhone && <span>Phone: {selectedSession.userPhone}</span>}
                  <span>Free: {formatDuration(selectedSession.secondsUsed)}</span>
                  <span>Paid: {formatDuration(selectedSession.paidSecondsUsed || 0)}</span>
                  {(selectedSession.totalBilled || 0) > 0 && (
                    <span>Billed: ₹{selectedSession.totalBilled}</span>
                  )}
                  {selectedSession.externalSid && <span>SID: {selectedSession.externalSid}</span>}
                </div>
                {selectedSession.birthDetails?.dateOfBirth && (
                  <div
                    style={{
                      marginTop: '8px',
                      padding: '6px 10px',
                      backgroundColor: '#FFFFFF',
                      borderRadius: '8px',
                      border: '1px solid #E8DFD5',
                      fontSize: '12px',
                      color: '#3B1214',
                      display: 'inline-block',
                    }}
                  >
                    Birth Context: {selectedSession.birthDetails.dateOfBirth} • {selectedSession.birthDetails.birthTime}{' '}
                    {selectedSession.birthDetails.birthPeriod} • {selectedSession.birthDetails.city || 'Varanasi'}{' '}
                    ({selectedSession.birthDetails.gender || 'male'})
                  </div>
                )}
              </div>

              <button
                onClick={() => setSelectedSession(null)}
                style={{
                  border: '1px solid #E8DFD5',
                  backgroundColor: '#FFFFFF',
                  color: '#3B1214',
                  borderRadius: '8px',
                  padding: '6px 12px',
                  fontWeight: 700,
                }}
              >
                Close
              </button>
            </div>

            {/* Messages Thread */}
            <div
              style={{
                padding: '18px 22px',
                overflowY: 'auto',
                flex: 1,
                backgroundColor: '#FAF7F2',
                display: 'flex',
                flexDirection: 'column',
                gap: '12px',
              }}
            >
              {loadingDetail && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  <div
                    style={{
                      alignSelf: 'flex-start',
                      width: '68%',
                      backgroundColor: '#FFFFFF',
                      border: '1px solid #E8DFD5',
                      borderRadius: '14px',
                      padding: '12px 14px',
                    }}
                  >
                    <Skeleton width="30%" height="12px" style={{ marginBottom: '8px' }} />
                    <Skeleton width="95%" height="14px" style={{ marginBottom: '6px' }} />
                    <Skeleton width="72%" height="14px" />
                  </div>
                  <div
                    style={{
                      alignSelf: 'flex-end',
                      width: '54%',
                      backgroundColor: '#F6E8E8',
                      borderRadius: '14px',
                      padding: '12px 14px',
                    }}
                  >
                    <Skeleton width="35%" height="12px" style={{ marginBottom: '8px' }} />
                    <Skeleton width="88%" height="14px" />
                  </div>
                </div>
              )}
              {!loadingDetail && (!selectedSession.messages || selectedSession.messages.length === 0) ? (
                <div style={{ textAlign: 'center', color: '#7E6B65', padding: '30px' }}>
                  No messages recorded in this session yet.
                </div>
              ) : !selectedSession.messages ? null : (
                selectedSession.messages.map((msg, idx) => {
                  const isUser = msg.sender === 'user';
                  return (
                    <div
                      key={msg.id || idx}
                      style={{
                        alignSelf: isUser ? 'flex-end' : 'flex-start',
                        maxWidth: '78%',
                        backgroundColor: isUser ? '#8B0D18' : '#FFFFFF',
                        color: isUser ? '#FFFFFF' : '#1C1317',
                        border: isUser ? 'none' : '1px solid #E8DFD5',
                        borderRadius: '14px',
                        padding: '10px 14px',
                        boxShadow: '0 1px 2px rgba(0,0,0,0.05)',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '10.5px',
                          fontWeight: 700,
                          opacity: 0.8,
                          marginBottom: '4px',
                          display: 'flex',
                          justifyContent: 'space-between',
                          gap: '12px',
                        }}
                      >
                        <span>{isUser ? selectedSession.userName || 'Devotee' : selectedSession.astrologerName}</span>
                        <span>{msg.time || formatDateTimeIST(msg.timestamp)}</span>
                      </div>
                      {isUser ? (
                        <div style={{ fontSize: '13.5px', lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>{msg.text}</div>
                      ) : (
                        renderFormattedAiTranscript(msg.text)
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(28, 19, 23, 0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 1100,
            padding: '16px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              padding: '24px',
              maxWidth: '420px',
              width: '100%',
              border: '1px solid #FECACA',
            }}
          >
            <h3 style={{ margin: 0, fontSize: '18px', color: '#3B1214', fontFamily: 'serif' }}>
              Delete AI Chat Session?
            </h3>
            <p style={{ margin: '10px 0 20px 0', fontSize: '13.5px', color: '#5A4D48', lineHeight: 1.5 }}>
              Permanently remove the conversation between{' '}
              <strong>{deleteTarget.userName || deleteTarget.userId}</strong> and{' '}
              <strong>{deleteTarget.astrologerName}</strong>? This cannot be undone.
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setDeleteTarget(null)}
                disabled={deleting}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: '1px solid #DCD3C8',
                  backgroundColor: '#FFFFFF',
                  color: '#4A4347',
                  fontWeight: 600,
                }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDelete}
                disabled={deleting}
                style={{
                  padding: '8px 16px',
                  borderRadius: '8px',
                  border: 'none',
                  backgroundColor: '#B91C1C',
                  color: '#FFFFFF',
                  fontWeight: 600,
                }}
              >
                {deleting ? 'Deleting...' : 'Delete Session'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminAiChatsView;

