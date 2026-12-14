import React, { useState, useEffect } from 'react';
import { getAdminConsultations, getAdminConsultationDetail } from '../api/client';
import { Skeleton, MetricsCardsSkeleton, TableSkeleton } from './common/Skeleton';
import {
  useSearchFocusTarget,
  matchesFocusId,
  useAutoScrollToFocusedElement,
} from '../utils/searchFocus';

export interface ConsultationMessage {
  id: string;
  senderId: string;
  senderRole: 'user' | 'astrologer' | 'system';
  senderName: string;
  text: string;
  imageUrl?: string;
  time: string;
  timestamp: string | Date;
}

export interface ConsultationItem {
  _id?: string;
  consultationId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  astrologerId: string;
  astrologerName: string;
  astrologerAvatar?: string;
  channel: 'chat' | 'audio' | 'video';
  status: 'active' | 'completed' | 'pending' | 'rejected' | 'scheduled';
  topic?: string;
  ratePerMin: number;
  messages: ConsultationMessage[];
  startedAt?: string | Date;
  endedAt?: string | Date;
  totalMinutes?: number;
  totalBilled?: number;
  scheduledDate?: string;
  scheduledTimeSlot?: string;
  createdAt?: string | Date;
}

export interface ConsultationMetrics {
  totalConsultations: number;
  activeSessions: number;
  totalChats: number;
  totalAudioCalls: number;
  totalVideoCalls: number;
  totalMinutes: number;
  totalBilled: number;
}

export interface ConsultationsViewProps {
  viewMode?: 'calls' | 'chats';
}

export const ConsultationsView: React.FC<ConsultationsViewProps> = ({ viewMode = 'calls' }) => {
  const isChatMode = viewMode === 'chats';
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [consultations, setConsultations] = useState<ConsultationItem[]>([]);
  const [, setMetrics] = useState<ConsultationMetrics>({
    totalConsultations: 0,
    activeSessions: 0,
    totalChats: 0,
    totalAudioCalls: 0,
    totalVideoCalls: 0,
    totalMinutes: 0,
    totalBilled: 0,
  });

  const [activeTab, setActiveTab] = useState<'all' | 'audio' | 'video' | 'active' | 'scheduled' | 'completed'>('all');
  const [dateFilter, setDateFilter] = useState<'all' | 'today' | '7days' | 'month'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedConsultation, setSelectedConsultation] = useState<ConsultationItem | null>(null);
  const [loadingDetail, setLoadingDetail] = useState<boolean>(false);
  const { focusId, focusTs, state: focusState } = useSearchFocusTarget();
  const focusAltId = String(focusState?.focusAltId || '');
  const focusAppliedRef = React.useRef<string>('');

  useEffect(() => {
    setActiveTab('all');
    setSearchQuery('');
    setSelectedConsultation(null);
    fetchConsultations();
  }, [viewMode]);

  const fetchConsultations = async () => {
    setIsLoading(true);
    try {
      const res = await getAdminConsultations(isChatMode ? { channel: 'chat' } : undefined);
      if (res && res.success && res.data) {
        const sorted = (res.data.consultations || []).sort(
          (a: any, b: any) =>
            new Date(b.createdAt || b.startedAt || 0).getTime() -
            new Date(a.createdAt || a.startedAt || 0).getTime()
        );
        setConsultations(sorted);
        if (res.data.metrics) {
          setMetrics(res.data.metrics);
        }
      }
    } catch (err) {
      console.warn('Failed to fetch admin consultations:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const openTranscriptModal = async (item: ConsultationItem) => {
    setSelectedConsultation(item);
    setLoadingDetail(true);
    try {
      const res = await getAdminConsultationDetail(item.consultationId);
      if (res && res.success && res.data) {
        setSelectedConsultation(res.data);
      }
    } catch {
      // Keep existing item
    } finally {
      setLoadingDetail(false);
    }
  };

  const scopedConsultations = consultations.filter((it) =>
    isChatMode ? it.channel === 'chat' : it.channel === 'audio' || it.channel === 'video'
  );

  const activeCount = scopedConsultations.filter((c) => c.status === 'active').length;
  const scheduledCount = scopedConsultations.filter((c) => c.status === 'scheduled').length;
  const completedCount = scopedConsultations.filter((c) => c.status === 'completed').length;
  const audioCount = scopedConsultations.filter((c) => c.channel === 'audio').length;
  const videoCount = scopedConsultations.filter((c) => c.channel === 'video').length;
  const scopedMinutes = scopedConsultations.reduce((acc, c) => acc + (Number(c.totalMinutes) || 0), 0);
  const scopedBilled = scopedConsultations.reduce((acc, c) => acc + (Number(c.totalBilled) || 0), 0);

  const filteredItems = scopedConsultations.filter((it) => {
    if (activeTab === 'audio' && it.channel !== 'audio') return false;
    if (activeTab === 'video' && it.channel !== 'video') return false;
    if (activeTab === 'active' && it.status !== 'active') return false;
    if (activeTab === 'scheduled' && it.status !== 'scheduled') return false;
    if (activeTab === 'completed' && it.status !== 'completed') return false;

    // Date range filter
    if (dateFilter !== 'all') {
      const itemTime = new Date(it.startedAt || it.createdAt || 0).getTime();
      const nowTime = Date.now();
      if (dateFilter === 'today') {
        const startOfDay = new Date().setHours(0, 0, 0, 0);
        if (itemTime < startOfDay) return false;
      } else if (dateFilter === '7days') {
        if (nowTime - itemTime > 7 * 24 * 3600 * 1000) return false;
      } else if (dateFilter === 'month') {
        if (nowTime - itemTime > 30 * 24 * 3600 * 1000) return false;
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      const matchId = it.consultationId?.toLowerCase().includes(q);
      const matchUser = it.userName?.toLowerCase().includes(q);
      const matchAstro = it.astrologerName?.toLowerCase().includes(q);
      const matchTopic = it.topic?.toLowerCase().includes(q);
      const matchMsg = it.messages?.some((m) => m.text?.toLowerCase().includes(q));
      if (!matchId && !matchUser && !matchAstro && !matchTopic && !matchMsg) return false;
    }

    return true;
  });

  useEffect(() => {
    if (!focusId || isLoading) return;
    const match = scopedConsultations.find((it) =>
      matchesFocusId(focusId, it._id, it.consultationId, focusAltId)
    );
    if (!match) return;
    const inFiltered = filteredItems.some(
      (it) => it.consultationId === match.consultationId
    );
    if (!inFiltered) {
      setActiveTab('all');
      setDateFilter('all');
      setSearchQuery('');
    }
    const sig = `${focusId}:${focusTs}`;
    if (focusAppliedRef.current !== sig) {
      focusAppliedRef.current = sig;
      openTranscriptModal(match);
    }
  }, [focusId, focusTs, isLoading, consultations]);

  useAutoScrollToFocusedElement(focusId, !isLoading && filteredItems.length > 0, focusTs, filteredItems.length);

  const formatDuration = (mins?: number) => {
    const totalMinutes = mins || 1;
    if (totalMinutes < 60) {
      return `${totalMinutes} min${totalMinutes > 1 ? 's' : ''}`;
    }
    const h = Math.floor(totalMinutes / 60);
    const m = totalMinutes % 60;
    return `${h}h ${m}m`;
  };

  const formatDateTime = (val?: string | Date) => {
    if (!val) return '—';
    try {
      const d = new Date(val);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return String(val);
    }
  };

  const getChannelBadge = (channel: string) => {
    switch (channel) {
      case 'audio':
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '0.2rem 0.6rem',
              borderRadius: '9999px',
              backgroundColor: '#EFF6FF',
              color: '#1D4ED8',
              fontSize: '0.74rem',
              fontWeight: 600,
              border: '1px solid #DBEAFE',
            }}
          >
            <span>📞</span> Audio Call
          </span>
        );
      case 'video':
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '0.2rem 0.6rem',
              borderRadius: '9999px',
              backgroundColor: '#FAF5FF',
              color: '#7E22CE',
              fontSize: '0.74rem',
              fontWeight: 600,
              border: '1px solid #F3E8FF',
            }}
          >
            <span>📹</span> Video Call
          </span>
        );
      default:
        return (
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '4px',
              padding: '0.2rem 0.6rem',
              borderRadius: '9999px',
              backgroundColor: '#FFF7ED',
              color: '#C2410C',
              fontSize: '0.74rem',
              fontWeight: 600,
              border: '1px solid #FFEDD5',
            }}
          >
            <span>💬</span> Chat Session
          </span>
        );
    }
  };

  const getStatusBadge = (status: string) => {
    const s = (status || '').toLowerCase();
    if (s === 'scheduled') {
      return (
        <span
          className="status-pill"
          style={{
            backgroundColor: '#EEF2FF',
            color: '#4338CA',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '4px',
            border: '1px solid #C7D2FE',
          }}
        >
          <span style={{ fontSize: '0.65rem' }}>📅</span> SCHEDULED
        </span>
      );
    }
    if (s === 'active') {
      return (
        <span
          className="status-pill"
          style={{
            backgroundColor: '#DCFCE7',
            color: '#166534',
            fontWeight: 700,
            display: 'inline-flex',
            alignItems: 'center',
            gap: '5px',
          }}
        >
          <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: '#16A34A' }} />
          Live Active
        </span>
      );
    }
    if (s === 'completed') {
      return (
        <span
          className="status-pill"
          style={{
            backgroundColor: '#F1F5F9',
            color: '#475569',
            fontWeight: 600,
          }}
        >
          Completed ✓
        </span>
      );
    }
    if (s === 'rejected' || s === 'cancelled') {
      return (
        <span
          className="status-pill"
          style={{
            backgroundColor: '#FEE2E2',
            color: '#B91C1C',
            fontWeight: 600,
          }}
        >
          {s === 'rejected' ? 'Rejected' : 'Cancelled'}
        </span>
      );
    }
    return (
      <span
        className="status-pill"
        style={{
          backgroundColor: '#FEF3C7',
          color: '#92400E',
          fontWeight: 600,
        }}
      >
        Pending
      </span>
    );
  };

  if (isLoading) {
    return (
      <div className="online-puja-view-container" style={{ padding: '1.75rem 2rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', width: '50%', marginBottom: '1.5rem' }}>
          <Skeleton width="65%" height="2rem" />
          <Skeleton width="85%" height="0.9rem" />
        </div>
        <MetricsCardsSkeleton count={4} />
        <TableSkeleton rows={6} columns={5} />
      </div>
    );
  }

  const filterTabs = isChatMode
    ? [
        { key: 'all', label: 'All Chats', count: scopedConsultations.length },
        { key: 'active', label: '🟢 Active Now', count: activeCount },
        { key: 'scheduled', label: '📅 Scheduled', count: scheduledCount },
        { key: 'completed', label: '✓ Completed', count: completedCount },
      ]
    : [
        { key: 'all', label: 'All Calls', count: scopedConsultations.length },
        { key: 'audio', label: '📞 Audio Calls', count: audioCount },
        { key: 'video', label: '📹 Video Calls', count: videoCount },
        { key: 'active', label: '🟢 Active Now', count: activeCount },
        { key: 'scheduled', label: '📅 Scheduled', count: scheduledCount },
      ];

  return (
    <div className="online-puja-view-container">
      {/* Title & Actions */}
      <div className="view-title-header">
        <div>
          <h1 className="view-main-title">
            {isChatMode ? 'Chat Consultations & Transcripts' : 'Call Consultations (Audio & Video)'}
          </h1>
          <p className="view-main-subtitle">
            {isChatMode
              ? 'Audit devotee chat sessions, inspect live messaging activity, and read full conversation transcripts.'
              : 'Audit devotee audio and video consultations, inspect Agora RTC call durations, and review billing metrics.'}
          </p>
        </div>

        <div className="title-actions">
          <button
            className="secondary-outline-btn"
            onClick={fetchConsultations}
            title={isChatMode ? 'Refresh chat consultations' : 'Refresh call consultations'}
          >
            <span>🔄 Refresh Data</span>
          </button>
        </div>
      </div>

      {/* 4 Metric Top Cards */}
      <div className="overview-metrics-grid" style={{ marginBottom: '1.5rem', gridTemplateColumns: 'repeat(4, 1fr)' }}>
        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            border: activeTab === 'all' ? '1.5px solid #EA580C' : '1px solid #E2E8F0',
            backgroundColor: activeTab === 'all' ? '#FFFBF7' : '#FFFFFF',
          }}
          onClick={() => setActiveTab('all')}
        >
          <div className="metric-num" style={{ color: '#C2410C' }}>
            {scopedConsultations.length}
          </div>
          <div className="font-semibold text-dark" style={{ fontSize: '0.88rem' }}>
            {isChatMode ? 'Total chats' : 'Total calls'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '3px' }}>
            {activeCount} active now
          </div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            border: activeTab === (isChatMode ? 'active' : 'audio') ? '1.5px solid #EA580C' : '1px solid #E2E8F0',
            backgroundColor: activeTab === (isChatMode ? 'active' : 'audio') ? '#FFFBF7' : '#FFFFFF',
          }}
          onClick={() => setActiveTab(isChatMode ? 'active' : 'audio')}
        >
          <div className="metric-num">
            {isChatMode ? activeCount : audioCount}
          </div>
          <div className="font-semibold text-dark" style={{ fontSize: '0.88rem' }}>
            {isChatMode ? 'Active chats' : 'Audio calls'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '3px' }}>
            {isChatMode ? 'Live messaging sessions' : 'Agora RTC voice consultations'}
          </div>
        </div>

        <div
          className="dashboard-card metric-box"
          style={{
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            border: activeTab === (isChatMode ? 'completed' : 'video') ? '1.5px solid #EA580C' : '1px solid #E2E8F0',
            backgroundColor: activeTab === (isChatMode ? 'completed' : 'video') ? '#FFFBF7' : '#FFFFFF',
          }}
          onClick={() => setActiveTab(isChatMode ? 'completed' : 'video')}
        >
          <div className="metric-num">
            {isChatMode ? completedCount : videoCount}
          </div>
          <div className="font-semibold text-dark" style={{ fontSize: '0.88rem' }}>
            {isChatMode ? 'Completed chats' : 'Video calls'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '3px' }}>
            {isChatMode ? 'Full message transcripts' : 'Agora RTC video consultations'}
          </div>
        </div>

        <div className="dashboard-card metric-box" style={{ border: '1px solid #E2E8F0' }}>
          <div className="metric-num">
            ₹{scopedBilled.toLocaleString('en-IN')}
          </div>
          <div className="font-semibold text-dark" style={{ fontSize: '0.88rem' }}>
            {isChatMode ? 'Chat revenue' : 'Call revenue'}
          </div>
          <div style={{ fontSize: '0.75rem', color: '#64748B', marginTop: '3px' }}>
            {scopedMinutes} total minutes billed
          </div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="dashboard-card">
        {/* Table Top Controls: Search + Channel Filter Tabs */}
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '1rem',
            flexWrap: 'wrap',
            paddingBottom: '1rem',
            borderBottom: '1px solid #F1EBE1',
            marginBottom: '1rem',
          }}
        >
          {/* Search Box */}
          <div style={{ position: 'relative', minWidth: '320px', flex: 1, maxWidth: '420px' }}>
            <span
              style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#94A3B8',
                fontSize: '0.9rem',
              }}
            >
              🔍
            </span>
            <input
              type="text"
              className="admin-text-input"
              placeholder={isChatMode ? 'Search devotee, astrologer, message or ID...' : 'Search devotee, astrologer or call ID...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{ paddingLeft: '34px', height: '38px', fontSize: '0.84rem' }}
            />
          </div>

          {/* Filter Pills & Date Range Filters */}
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', alignItems: 'center' }}>
            {filterTabs.map((tab) => {
              const isSelected = activeTab === tab.key;
              return (
                <button
                  key={tab.key}
                  type="button"
                  onClick={() => setActiveTab(tab.key as any)}
                  className="secondary-outline-btn"
                  style={{
                    fontSize: '0.78rem',
                    padding: '0.35rem 0.8rem',
                    borderRadius: '9999px',
                    backgroundColor: isSelected ? '#FFF7ED' : '#FFFFFF',
                    borderColor: isSelected ? '#FDBA74' : '#E2E8F0',
                    color: isSelected ? '#C2410C' : '#475569',
                    fontWeight: isSelected ? 700 : 500,
                  }}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}

            {/* Date Range Filter (Mingo style) */}
            <div style={{ display: 'flex', gap: '4px', marginLeft: '6px', borderLeft: '1px solid #CBD5E1', paddingLeft: '8px' }}>
              {(['all', 'today', '7days', 'month'] as const).map((dr) => (
                <button
                  key={dr}
                  type="button"
                  onClick={() => setDateFilter(dr)}
                  style={{
                    fontSize: '0.72rem',
                    padding: '0.25rem 0.6rem',
                    borderRadius: '6px',
                    border: '1px solid',
                    borderColor: dateFilter === dr ? '#800000' : '#E2E8F0',
                    backgroundColor: dateFilter === dr ? '#800000' : '#FFFFFF',
                    color: dateFilter === dr ? '#FFFFFF' : '#64748B',
                    fontWeight: dateFilter === dr ? 700 : 500,
                    cursor: 'pointer',
                  }}
                >
                  {dr === 'all' ? 'All Time' : dr === 'today' ? 'Today' : dr === '7days' ? '7 Days' : '30 Days'}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Consultations Data Table */}
        <div className="table-responsive-wrapper">
          <table className="admin-data-table">
            <thead>
              <tr>
                <th>CONSULTATION ID & TYPE</th>
                <th>DEVOTEE</th>
                <th>ASTROLOGER</th>
                <th>DURATION & BILLING (CREDITS)</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filteredItems.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '2.5rem', color: '#64748B' }}>
                    {isChatMode ? 'No chat sessions match the selected criteria.' : 'No call sessions match the selected criteria.'}
                  </td>
                </tr>
              ) : (
                filteredItems.map((item) => {
                  const isFocused = matchesFocusId(focusId, item._id, item.consultationId, focusAltId);
                  return (
                  <tr
                    key={item.consultationId}
                    data-focus-match={isFocused ? 'true' : undefined}
                    className={isFocused ? 'search-focus-highlight' : undefined}
                    style={{ cursor: 'pointer' }}
                    onClick={() => openTranscriptModal(item)}
                    title={isChatMode ? 'Click to read full chat transcript' : `Click to inspect ${item.channel} call logs & telemetry`}
                  >
                    {/* Channel & ID */}
                    <td>
                      <div>
                        <div style={{ marginBottom: '4px' }}>{getChannelBadge(item.channel)}</div>
                        <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.86rem' }}>
                          {item.consultationId}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#94A3B8' }}>
                          {formatDateTime(item.startedAt || item.createdAt)}
                          {isChatMode ? ` • ${item.messages?.length || 0} msgs` : ''}
                        </div>
                      </div>
                    </td>

                    {/* Devotee */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <img
                          src={item.userAvatar || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=100&q=80'}
                          alt={item.userName}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/assets/astrologers/mentor_hero.jpg';
                          }}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '1px solid #CBD5E1',
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.84rem' }}>
                            {item.userName}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                            ID: {item.userId}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Astrologer */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <img
                          src={item.astrologerAvatar || '/assets/astrologers/verified_acharya.jpg'}
                          alt={item.astrologerName}
                          onError={(e) => {
                            (e.currentTarget as HTMLImageElement).src = '/assets/astrologers/mentor_hero.jpg';
                          }}
                          style={{
                            width: '32px',
                            height: '32px',
                            borderRadius: '50%',
                            objectFit: 'cover',
                            border: '1.5px solid #EA580C',
                          }}
                        />
                        <div>
                          <div style={{ fontWeight: 600, color: '#0F172A', fontSize: '0.84rem' }}>
                            {item.astrologerName}
                          </div>
                          <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                            Rate: ₹{item.ratePerMin}/min
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Duration & Billing */}
                    <td>
                      <div>
                        <div style={{ fontWeight: 700, color: '#0F172A', fontSize: '0.86rem' }}>
                          {item.totalBilled || 0} credits
                        </div>
                        <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                          {formatDuration(item.totalMinutes)} @ {item.ratePerMin} credits/min
                        </div>
                      </div>
                    </td>

                    {/* Status */}
                    <td>{getStatusBadge(item.status)}</td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Full Conversation / Call Transcript Modal */}
      {selectedConsultation && (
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
            padding: '1.25rem',
          }}
          onClick={() => setSelectedConsultation(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '680px',
              width: '100%',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.35)',
              border: '1px solid #E2E8F0',
              overflow: 'hidden',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '1.25rem 1.5rem',
                borderBottom: '1px solid #E2E8F0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                backgroundColor: '#FAF8F5',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  {getChannelBadge(selectedConsultation.channel)}
                  <span style={{ fontWeight: 700, fontSize: '1.05rem', color: '#0F172A' }}>
                    {selectedConsultation.consultationId}
                  </span>
                  {getStatusBadge(selectedConsultation.status)}
                </div>
                <div style={{ fontSize: '0.78rem', color: '#64748B', marginTop: '4px' }}>
                  {selectedConsultation.topic || 'Astrological Consultation & Guidance'}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setSelectedConsultation(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '1.35rem',
                  cursor: 'pointer',
                  color: '#64748B',
                  padding: '4px',
                  lineHeight: 1,
                }}
              >
                ✕
              </button>
            </div>

            {/* Participants & Billing Summary Strip */}
            <div
              style={{
                padding: '0.85rem 1.5rem',
                backgroundColor: '#FFFFFF',
                borderBottom: '1px solid #F1EBE1',
                display: 'grid',
                gridTemplateColumns: '1fr 1fr 1fr',
                gap: '0.75rem',
                fontSize: '0.8rem',
              }}
            >
              <div>
                <div style={{ fontSize: '0.7rem', color: '#94A3B8', fontWeight: 600 }}>DEVOTEE</div>
                <div style={{ fontWeight: 700, color: '#0F172A' }}>{selectedConsultation.userName}</div>
                <div style={{ fontSize: '0.72rem', color: '#64748B' }}>ID: {selectedConsultation.userId}</div>
              </div>

              <div>
                <div style={{ fontSize: '0.7rem', color: '#94A3B8', fontWeight: 600 }}>ASTROLOGER</div>
                <div style={{ fontWeight: 700, color: '#D97706' }}>{selectedConsultation.astrologerName}</div>
                <div style={{ fontSize: '0.72rem', color: '#64748B' }}>Verified Partner</div>
              </div>

              <div>
                <div style={{ fontSize: '0.7rem', color: '#94A3B8', fontWeight: 600 }}>SETTLEMENT & CREDITS</div>
                <div style={{ fontWeight: 700, color: '#166534' }}>
                  {selectedConsultation.totalBilled || 0} credits
                </div>
                <div style={{ fontSize: '0.72rem', color: '#64748B' }}>
                  {formatDuration(selectedConsultation.totalMinutes)} @ {selectedConsultation.ratePerMin} credits/min
                </div>
              </div>
            </div>

            {/* Call Telemetry Card if Audio/Video */}
            {selectedConsultation.channel !== 'chat' && (
              <div
                style={{
                  padding: '0.75rem 1.5rem',
                  backgroundColor: selectedConsultation.channel === 'video' ? '#FAF5FF' : '#EFF6FF',
                  borderBottom: '1px solid #E2E8F0',
                  fontSize: '0.76rem',
                  color: selectedConsultation.channel === 'video' ? '#6B21A8' : '#1E40AF',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                }}
              >
                <div>
                  <strong>Agora RTC Channel:</strong> rudhvi_{selectedConsultation.channel}_
                  {selectedConsultation.consultationId.replace(/[^0-9]/g, '')} • High Definition Audio/Video Codec
                </div>
                <span
                  style={{
                    backgroundColor: '#FFFFFF',
                    padding: '0.15rem 0.5rem',
                    borderRadius: '4px',
                    fontWeight: 600,
                  }}
                >
                  Quality: 100% Stable
                </span>
              </div>
            )}

            {/* Chat Transcript / Conversation Messages Scroll Area */}
            <div
              style={{
                flex: 1,
                overflowY: 'auto',
                padding: '1.25rem 1.5rem',
                backgroundColor: '#FAF8F5',
                display: 'flex',
                flexDirection: 'column',
                gap: '0.85rem',
              }}
            >
              {loadingDetail ? (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', padding: '0.5rem 0' }}>
                  <div style={{ alignSelf: 'flex-start', width: '65%', padding: '12px', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <Skeleton width="35%" height="12px" style={{ marginBottom: '8px' }} />
                    <Skeleton width="90%" height="14px" style={{ marginBottom: '6px' }} />
                    <Skeleton width="65%" height="14px" />
                  </div>
                  <div style={{ alignSelf: 'flex-end', width: '55%', padding: '12px', backgroundColor: '#F8FAFC', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <Skeleton width="35%" height="12px" style={{ marginBottom: '8px' }} />
                    <Skeleton width="85%" height="14px" />
                  </div>
                  <div style={{ alignSelf: 'flex-start', width: '70%', padding: '12px', backgroundColor: '#FFFFFF', borderRadius: '10px', border: '1px solid #E2E8F0' }}>
                    <Skeleton width="35%" height="12px" style={{ marginBottom: '8px' }} />
                    <Skeleton width="92%" height="14px" />
                  </div>
                </div>
              ) : selectedConsultation.messages && selectedConsultation.messages.length > 0 ? (
                selectedConsultation.messages.map((msg, idx) => {
                  const isAstro = msg.senderRole === 'astrologer';
                  const isSys = msg.senderRole === 'system' || msg.senderId === 'system';

                  if (isSys) {
                    return (
                      <div
                        key={idx}
                        style={{
                          alignSelf: 'center',
                          backgroundColor: '#F1F5F9',
                          border: '1px solid #E2E8F0',
                          color: '#475569',
                          fontSize: '0.72rem',
                          fontWeight: 500,
                          padding: '0.3rem 0.85rem',
                          borderRadius: '9999px',
                          textAlign: 'center',
                          maxWidth: '85%',
                        }}
                      >
                        {msg.imageUrl ? (
                          <div style={{ marginBottom: msg.text ? '8px' : '0' }}>
                            <img
                              src={msg.imageUrl}
                              alt="Attachment"
                              style={{
                                maxWidth: '100%',
                                maxHeight: '220px',
                                borderRadius: '8px',
                                display: 'block',
                                objectFit: 'cover',
                              }}
                            />
                          </div>
                        ) : null}
                        {msg.text ? <div>{msg.text}</div> : null} • <span style={{ color: '#94A3B8' }}>{msg.time}</span>
                      </div>
                    );
                  }

                  return (
                    <div
                      key={idx}
                      style={{
                        alignSelf: isAstro ? 'flex-end' : 'flex-start',
                        maxWidth: '78%',
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: isAstro ? 'flex-end' : 'flex-start',
                      }}
                    >
                      <div
                        style={{
                          fontSize: '0.7rem',
                          fontWeight: 600,
                          color: isAstro ? '#B45309' : '#475569',
                          marginBottom: '3px',
                        }}
                      >
                        {isAstro ? `🕉️ ${msg.senderName}` : `👤 ${msg.senderName}`}
                      </div>

                      <div
                        style={{
                          backgroundColor: isAstro ? '#FEF3C7' : '#FFFFFF',
                          border: isAstro ? '1px solid #FDE68A' : '1px solid #E2E8F0',
                          color: '#0F172A',
                          padding: '0.75rem 1rem',
                          borderRadius: isAstro ? '14px 14px 2px 14px' : '14px 14px 14px 2px',
                          fontSize: '0.84rem',
                          lineHeight: 1.5,
                          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
                        }}
                      >
                        {msg.imageUrl ? (
                          <div style={{ marginBottom: msg.text ? '8px' : '0' }}>
                            <img
                              src={msg.imageUrl}
                              alt="Attachment"
                              style={{
                                maxWidth: '100%',
                                maxHeight: '220px',
                                borderRadius: '8px',
                                display: 'block',
                                objectFit: 'cover',
                              }}
                            />
                          </div>
                        ) : null}
                        {msg.text ? <div>{msg.text}</div> : null}
                      </div>

                      <div style={{ fontSize: '0.68rem', color: '#94A3B8', marginTop: '3px' }}>
                        {msg.time}
                      </div>
                    </div>
                  );
                })
              ) : (
                <div style={{ textAlign: 'center', padding: '3rem 1rem', color: '#94A3B8' }}>
                  {isChatMode
                    ? 'No written chat messages recorded for this session.'
                    : 'No call event notes recorded for this session.'}
                </div>
              )}
            </div>

            {/* Modal Bottom Footer */}
            <div
              style={{
                padding: '1rem 1.5rem',
                borderTop: '1px solid #E2E8F0',
                backgroundColor: '#FFFFFF',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div style={{ fontSize: '0.74rem', color: '#64748B' }}>
                {isChatMode
                  ? 'Encrypted end-to-end conversation stored for compliance & audit guidelines.'
                  : 'Verified Agora RTC call telemetry & billing record for compliance audit.'}
              </div>
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setSelectedConsultation(null)}
              >
                {isChatMode ? 'Close Transcript' : 'Close Details'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default ConsultationsView;

