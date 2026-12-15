import React, { useEffect, useState } from 'react';
import {
  getAdminKundliList,
  getAdminKundliById,
  deleteAdminKundli,
  getAdminKundliMatchList,
  deleteAdminKundliMatch,
} from '../api/client';
import { MetricsCardsSkeleton, TableSkeleton, FormViewSkeleton, Skeleton } from './common/Skeleton';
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

export interface KundliItem {
  _id: string;
  userId: string;
  userPhone?: string;
  name: string;
  dateOfBirth: string;
  birthTime: string;
  birthPeriod: 'AM' | 'PM';
  birthPlace: {
    city: string;
    district: string;
    state: string;
    pincode: string;
    country: string;
  };
  lagna: string;
  lagnaLord?: string;
  rashi: string;
  rashiLord?: string;
  nakshatra: string;
  nakshatraLord?: string;
  varna?: string;
  vashya?: string;
  yoni?: string;
  gan?: string;
  nadi?: string;
  charan?: number;
  tithi?: string;
  yog?: string;
  karan?: string;
  tatva?: string;
  paya?: string;
  nameAlphabet?: string;
  language?: string;
  apiSource?: string;
  panchang?: Record<string, any>;
  currentDasha?: Record<string, any>;
  majorDasha?: any[];
  ascendantReport?: string | {
    ascendant?: string;
    report?: string;
  };
  manglik?: {
    isManglik: boolean;
    percentage: number;
    report: string;
  };
  houses?: { houseNumber: number; sign: string; planets: string[] }[];
  planets?: {
    name: string;
    fullDegree?: number;
    normDegree?: number;
    isRetrograde?: boolean;
    sign: string;
    signLord?: string;
    nakshatra?: string;
    house: number;
  }[];
  createdAt: string;
  updatedAt: string;
}

export interface KundliMatchItem {
  _id: string;
  userId: string;
  userName?: string;
  male: {
    name: string;
    dateOfBirth: string;
    birthTime: string;
    birthPeriod: string;
    city?: string;
  };
  female: {
    name: string;
    dateOfBirth: string;
    birthTime: string;
    birthPeriod: string;
    city?: string;
  };
  totalPoints: number;
  maxPoints: number;
  minimumRequired: number;
  isCompatible: boolean;
  report: string;
  gunas?: Record<string, any>;
  language?: string;
  apiSource?: string;
  createdAt: string;
}

export const AdminKundliView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'kundlis' | 'matches'>('kundlis');
  const [loading, setLoading] = useState(true);
  const [kundlis, setKundlis] = useState<KundliItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [manglikFilter, setManglikFilter] = useState<'all' | 'manglik' | 'non_manglik'>('all');
  const [selectedRashi, setSelectedRashi] = useState('all');
  const [kundliDateFilter, setKundliDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [selectedKundli, setSelectedKundli] = useState<KundliItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: string; name: string } | null>(null);
  const [modalLoading, setModalLoading] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Kundli Matching State
  const [matches, setMatches] = useState<KundliMatchItem[]>([]);
  const [matchesLoading, setMatchesLoading] = useState(false);
  const [matchSearch, setMatchSearch] = useState('');
  const [matchDateFilter, setMatchDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [selectedMatch, setSelectedMatch] = useState<KundliMatchItem | null>(null);
  const [deleteMatchTarget, setDeleteMatchTarget] = useState<KundliMatchItem | null>(null);
  const { focusId, focusSubType, focusTs } = useSearchFocusTarget();
  const focusAppliedRef = React.useRef<string>('');

  const fetchKundlis = async () => {
    try {
      setLoading(true);
      const bounds = resolveDateBounds(kundliDateFilter);
      const res = await getAdminKundliList({
        search: searchTerm.trim() || undefined,
        limit: 100,
        ...(isDateFilterActive(kundliDateFilter)
          ? { from: bounds.fromIso, to: bounds.toIso }
          : {}),
      });
      const rawList: KundliItem[] = Array.isArray(res?.data?.kundlis)
        ? res.data.kundlis
        : Array.isArray(res?.data)
        ? res.data
        : [];
      const sorted = [...rawList].sort(
        (a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
      );
      setKundlis(sorted);
      setTotalCount(res?.data?.total ?? res?.total ?? sorted.length);
    } catch (err: any) {
      console.error('Failed to load Kundlis:', err);
    } finally {
      setLoading(false);
    }
  };

  const fetchMatches = async () => {
    try {
      setMatchesLoading(true);
      const bounds = resolveDateBounds(matchDateFilter);
      const res = await getAdminKundliMatchList({
        search: matchSearch.trim() || undefined,
        ...(isDateFilterActive(matchDateFilter)
          ? { from: bounds.fromIso, to: bounds.toIso }
          : {}),
      });
      const list = Array.isArray(res?.data?.matches) ? res.data.matches : [];
      setMatches(list);
    } catch (err) {
      console.error('Failed to load Kundli matches:', err);
    } finally {
      setMatchesLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchKundlis();
    }, 300);
    return () => clearTimeout(timer);
  }, [searchTerm, kundliDateFilter]);

  useEffect(() => {
    if (activeTab === 'matches') {
      const timer = setTimeout(() => {
        fetchMatches();
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [activeTab, matchSearch, matchDateFilter]);

  useEffect(() => {
    if (!focusId) return;
    if (focusSubType === 'match' && activeTab !== 'matches') {
      setActiveTab('matches');
    } else if (focusSubType === 'kundli' && activeTab !== 'kundlis') {
      setActiveTab('kundlis');
    }
  }, [focusId, focusSubType, focusTs]);

  useEffect(() => {
    if (!focusId || loading) return;
    if (focusSubType === 'match') {
      if (matchesLoading) return;
      const mMatch = matches.find((m) => matchesFocusId(focusId, m._id, m.userId));
      if (!mMatch) {
        if (matchSearch || isDateFilterActive(matchDateFilter)) {
          setMatchSearch('');
          setMatchDateFilter(DEFAULT_DATE_FILTER);
        }
        return;
      }
      const sig = `match:${focusId}:${focusTs}`;
      if (focusAppliedRef.current !== sig) {
        focusAppliedRef.current = sig;
        setSelectedMatch(mMatch);
      }
      return;
    }
    const kMatch = kundlis.find((k) => matchesFocusId(focusId, k._id, k.userId));
    if (!kMatch) {
      if (searchTerm || manglikFilter !== 'all' || selectedRashi !== 'all' || isDateFilterActive(kundliDateFilter)) {
        setSearchTerm('');
        setManglikFilter('all');
        setSelectedRashi('all');
        setKundliDateFilter(DEFAULT_DATE_FILTER);
      }
      return;
    }
    const sig = `kundli:${focusId}:${focusTs}`;
    if (focusAppliedRef.current !== sig) {
      focusAppliedRef.current = sig;
      handleOpenDetail(kMatch._id);
    }
  }, [focusId, focusSubType, focusTs, loading, matchesLoading, kundlis, matches]);

  useAutoScrollToFocusedElement(
    focusId,
    !loading && (focusSubType !== 'match' || !matchesLoading),
    focusTs,
    `${kundlis.length}:${matches.length}:${activeTab}`
  );

  const executeDeleteMatch = async () => {
    if (!deleteMatchTarget) return;
    try {
      const res = await deleteAdminKundliMatch(deleteMatchTarget._id);
      if (res?.success) {
        showToast(`✓ Kundli match for "${deleteMatchTarget.male?.name} & ${deleteMatchTarget.female?.name}" deleted.`);
        if (selectedMatch?._id === deleteMatchTarget._id) setSelectedMatch(null);
        await fetchMatches();
      }
    } catch (err: any) {
      showToast(err?.message || 'Error deleting Kundli match');
    } finally {
      setDeleteMatchTarget(null);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleOpenDetail = async (id: string) => {
    try {
      setModalLoading(true);
      const res = await getAdminKundliById(id);
      if (res?.success && res.data) {
        setSelectedKundli(res.data);
      } else {
        const fallback = kundlis.find((k) => k._id === id);
        if (fallback) setSelectedKundli(fallback);
      }
    } catch (err) {
      const fallback = kundlis.find((k) => k._id === id);
      if (fallback) setSelectedKundli(fallback);
    } finally {
      setModalLoading(false);
    }
  };

  const handleDelete = (id: string, name: string) => {
    setDeleteTarget({ id, name });
  };

  const executeDelete = async () => {
    if (!deleteTarget) return;
    const { id, name } = deleteTarget;
    try {
      const res = await deleteAdminKundli(id);
      if (res?.success) {
        showToast(`✓ Kundli for "${name}" deleted successfully.`);
        if (selectedKundli?._id === id) {
          setSelectedKundli(null);
        }
        fetchKundlis();
      } else {
        showToast(res?.error || 'Failed to delete Kundli record.');
      }
    } catch (err: any) {
      showToast(err.message || 'Error occurred while deleting Kundli.');
    } finally {
      setDeleteTarget(null);
    }
  };

  // Filtered dataset
  const filteredKundlis = kundlis.filter((item) => {
    if (manglikFilter === 'manglik' && !item.manglik?.isManglik) return false;
    if (manglikFilter === 'non_manglik' && item.manglik?.isManglik) return false;
    if (selectedRashi !== 'all' && !item.rashi?.toLowerCase().includes(selectedRashi.toLowerCase())) {
      return false;
    }
    return true;
  });

  // Summary Metrics
  const totalManglik = kundlis.filter((k) => k.manglik?.isManglik).length;
  const uniqueUsers = new Set(kundlis.map((k) => k.userId)).size;

  return (
    <div style={{ padding: '24px', backgroundColor: '#FDFBF7', minHeight: '100vh' }}>
      {/* Toast Notification */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: 24,
            right: 24,
            backgroundColor: '#8B0D18',
            color: '#FFFFFF',
            padding: '12px 24px',
            borderRadius: '8px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.18)',
            zIndex: 9999,
            fontWeight: 600,
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}
        >
          <span>✓</span> {toastMessage}
        </div>
      )}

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
            <span style={{ fontSize: '28px' }}>📜</span>
            <h1
              style={{
                margin: 0,
                fontSize: '24px',
                fontWeight: 700,
                color: '#3B1214',
                fontFamily: 'serif',
              }}
            >
              User Generated Kundli Requests
            </h1>
          </div>
          <p style={{ margin: '4px 0 0 0', color: '#7E6B65', fontSize: '14px' }}>
            Inspect full Vedic birth charts, planetary positions, Lagna, Rashi, and Manglik dosha analysis generated by devotees.
          </p>
        </div>

        <button
          onClick={activeTab === 'kundlis' ? fetchKundlis : fetchMatches}
          disabled={loading || matchesLoading}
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
          <span>🔄</span> {loading || matchesLoading ? 'Refreshing...' : 'Refresh Records'}
        </button>
      </div>

      {/* Mode Switcher */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <button
          onClick={() => setActiveTab('kundlis')}
          style={{
            padding: '10px 18px',
            borderRadius: '8px',
            border: activeTab === 'kundlis' ? '1px solid #8B0D18' : '1px solid #EADBCC',
            backgroundColor: activeTab === 'kundlis' ? '#8B0D18' : '#FFFFFF',
            color: activeTab === 'kundlis' ? '#FFFFFF' : '#3B1214',
            fontWeight: 700,
            fontSize: '13.5px',
            cursor: 'pointer',
          }}
        >
          📜 User Janam Kundlis ({totalCount})
        </button>
        <button
          onClick={() => setActiveTab('matches')}
          style={{
            padding: '10px 18px',
            borderRadius: '8px',
            border: activeTab === 'matches' ? '1px solid #8B0D18' : '1px solid #EADBCC',
            backgroundColor: activeTab === 'matches' ? '#8B0D18' : '#FFFFFF',
            color: activeTab === 'matches' ? '#FFFFFF' : '#3B1214',
            fontWeight: 700,
            fontSize: '13.5px',
            cursor: 'pointer',
          }}
        >
          💍 Kundli Matching / Ashtakoot Milan ({matches.length})
        </button>
      </div>

      {activeTab === 'kundlis' && (
      <>
      {/* KPI Stats Cards */}
      {loading && kundlis.length === 0 ? (
        <MetricsCardsSkeleton count={4} />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(210px, 1fr))',
            gap: '16px',
            marginBottom: '24px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '18px 20px',
              borderRadius: '12px',
              border: '1px solid #EADBCC',
              boxShadow: '0 2px 8px rgba(139,13,24,0.04)',
            }}
          >
            <div style={{ fontSize: '12px', color: '#888', fontWeight: 600, textTransform: 'uppercase' }}>
              Total Kundlis Generated
            </div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#8B0D18', marginTop: '6px' }}>
              {totalCount}
            </div>
            <div style={{ fontSize: '11px', color: '#999', marginTop: '4px' }}>Recorded in database</div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '18px 20px',
              borderRadius: '12px',
              border: '1px solid #EADBCC',
              boxShadow: '0 2px 8px rgba(139,13,24,0.04)',
            }}
          >
            <div style={{ fontSize: '12px', color: '#888', fontWeight: 600, textTransform: 'uppercase' }}>
              Manglik Devotees
            </div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#C0392B', marginTop: '6px' }}>
              {totalManglik}{' '}
              <span style={{ fontSize: '13px', color: '#888', fontWeight: 500 }}>
                ({kundlis.length ? Math.round((totalManglik / kundlis.length) * 100) : 0}%)
              </span>
            </div>
            <div style={{ fontSize: '11px', color: '#999', marginTop: '4px' }}>Identified with Manglik Dosha</div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '18px 20px',
              borderRadius: '12px',
              border: '1px solid #EADBCC',
              boxShadow: '0 2px 8px rgba(139,13,24,0.04)',
            }}
          >
            <div style={{ fontSize: '12px', color: '#888', fontWeight: 600, textTransform: 'uppercase' }}>
              Unique Users / Devotees
            </div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#D99426', marginTop: '6px' }}>
              {uniqueUsers}
            </div>
            <div style={{ fontSize: '11px', color: '#999', marginTop: '4px' }}>Registered devotees creating charts</div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '18px 20px',
              borderRadius: '12px',
              border: '1px solid #EADBCC',
              boxShadow: '0 2px 8px rgba(139,13,24,0.04)',
            }}
          >
            <div style={{ fontSize: '12px', color: '#888', fontWeight: 600, textTransform: 'uppercase' }}>
              Non-Manglik
            </div>
            <div style={{ fontSize: '26px', fontWeight: 700, color: '#27AE60', marginTop: '6px' }}>
              {kundlis.length - totalManglik}
            </div>
            <div style={{ fontSize: '11px', color: '#999', marginTop: '4px' }}>Dosha-free profiles</div>
          </div>
        </div>
      )}

      {/* Filter and Search Bar */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          padding: '16px 20px',
          borderRadius: '12px',
          border: '1px solid #EADBCC',
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '14px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', flex: '1 1 300px', gap: '10px', alignItems: 'center' }}>
          <span style={{ color: '#888', fontSize: '16px' }}>🔍</span>
          <input
            type="text"
            placeholder="Search by devotee name, city, rashi, nakshatra, user ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            style={{
              flex: 1,
              padding: '10px 14px',
              border: '1px solid #D6C2B4',
              borderRadius: '8px',
              fontSize: '13px',
              outline: 'none',
            }}
          />
        </div>

        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap', alignItems: 'center' }}>
          {/* Manglik Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: '#666', fontWeight: 600 }}>Manglik:</span>
            <select
              value={manglikFilter}
              onChange={(e) => setManglikFilter(e.target.value as any)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #D6C2B4',
                fontSize: '13px',
                backgroundColor: '#FFFFFF',
                outline: 'none',
              }}
            >
              <option value="all">All Statuses</option>
              <option value="manglik">🔴 Manglik Only</option>
              <option value="non_manglik">🟢 Non-Manglik Only</option>
            </select>
          </div>

          {/* Rashi Filter */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span style={{ fontSize: '12px', color: '#666', fontWeight: 600 }}>Rashi:</span>
            <select
              value={selectedRashi}
              onChange={(e) => setSelectedRashi(e.target.value)}
              style={{
                padding: '8px 12px',
                borderRadius: '8px',
                border: '1px solid #D6C2B4',
                fontSize: '13px',
                backgroundColor: '#FFFFFF',
                outline: 'none',
              }}
            >
              <option value="all">All Rashis</option>
              <option value="Aries">Mesha (Aries)</option>
              <option value="Taurus">Vrishabha (Taurus)</option>
              <option value="Gemini">Mithuna (Gemini)</option>
              <option value="Cancer">Karka (Cancer)</option>
              <option value="Leo">Simha (Leo)</option>
              <option value="Virgo">Kanya (Virgo)</option>
              <option value="Libra">Tula (Libra)</option>
              <option value="Scorpio">Vrishchika (Scorpio)</option>
              <option value="Sagittarius">Dhanu (Sagittarius)</option>
              <option value="Capricorn">Makara (Capricorn)</option>
              <option value="Aquarius">Kumbha (Aquarius)</option>
              <option value="Pisces">Meena (Pisces)</option>
            </select>
          </div>

          <DateFilterControl
            value={kundliDateFilter}
            onChange={setKundliDateFilter}
            ariaLabel="Filter user kundlis by date"
          />
        </div>
      </div>

      {/* Main Kundli Table */}
      {loading ? (
        <TableSkeleton rows={6} columns={8} />
      ) : (
        <div
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '12px',
            border: '1px solid #EADBCC',
            boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
            overflow: 'hidden',
          }}
        >
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '13px' }}>
              <thead>
                <tr style={{ backgroundColor: '#F9F5EE', borderBottom: '1px solid #EADBCC' }}>
                  <th style={{ padding: '14px 18px', color: '#5C382A', fontWeight: 700 }}>Devotee & User</th>
                  <th style={{ padding: '14px 18px', color: '#5C382A', fontWeight: 700 }}>Date & Time of Birth</th>
                  <th style={{ padding: '14px 18px', color: '#5C382A', fontWeight: 700 }}>Birth Place</th>
                  <th style={{ padding: '14px 18px', color: '#5C382A', fontWeight: 700 }}>Lagna & Rashi</th>
                  <th style={{ padding: '14px 18px', color: '#5C382A', fontWeight: 700 }}>Nakshatra</th>
                  <th style={{ padding: '14px 18px', color: '#5C382A', fontWeight: 700 }}>Manglik Status</th>
                  <th style={{ padding: '14px 18px', color: '#5C382A', fontWeight: 700 }}>Generated On</th>
                  <th style={{ padding: '14px 18px', color: '#5C382A', fontWeight: 700, textAlign: 'right' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredKundlis.length === 0 ? (
                <tr>
                  <td colSpan={8} style={{ padding: '40px', textAlign: 'center', color: '#888' }}>
                    <div style={{ fontSize: '28px', marginBottom: '8px' }}>📜</div>
                    No Kundli records found matching the filter criteria.
                  </td>
                </tr>
              ) : (
                filteredKundlis.map((k) => {
                  const isManglik = Boolean(k.manglik?.isManglik);
                  const manglikPct = k.manglik?.percentage || (isManglik ? 100 : 0);
                  const isFocused = matchesFocusId(focusId, k._id);

                  return (
                    <tr
                      key={k._id}
                      data-focus-match={isFocused ? 'true' : undefined}
                      className={isFocused ? 'search-focus-highlight' : undefined}
                      style={{
                        borderBottom: '1px solid #F0E8DD',
                        transition: 'background-color 0.15s',
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = '#FCF9F3')}
                      onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    >
                      {/* Devotee & User */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 700, color: '#3B1214', fontSize: '14px' }}>{k.name}</div>
                        <div style={{ fontSize: '11px', color: '#999', marginTop: '2px' }}>
                          ID: {k.userId ? k.userId.slice(-8) : 'Guest'}
                        </div>
                      </td>

                      {/* Date & Time */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ color: '#333', fontWeight: 600 }}>{k.dateOfBirth}</div>
                        <div style={{ fontSize: '11px', color: '#777', marginTop: '2px' }}>
                          {k.birthTime} {k.birthPeriod}
                        </div>
                      </td>

                      {/* Birth Place */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ color: '#333' }}>
                          {k.birthPlace?.city || 'Not specified'}
                          {k.birthPlace?.state ? `, ${k.birthPlace.state}` : ''}
                        </div>
                        <div style={{ fontSize: '11px', color: '#999', marginTop: '2px' }}>
                          {k.birthPlace?.country || 'India'}
                        </div>
                      </td>

                      {/* Lagna & Rashi */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ fontWeight: 600, color: '#8B0D18' }}>{k.rashi || '—'}</div>
                        <div style={{ fontSize: '11px', color: '#666', marginTop: '2px' }}>
                          Lagna: {k.lagna || '—'}
                        </div>
                      </td>

                      {/* Nakshatra */}
                      <td style={{ padding: '14px 18px' }}>
                        <div style={{ color: '#333', fontWeight: 500 }}>{k.nakshatra || '—'}</div>
                        {k.charan ? (
                          <div style={{ fontSize: '11px', color: '#888', marginTop: '2px' }}>
                            Pada {k.charan}
                          </div>
                        ) : null}
                      </td>

                      {/* Manglik Status */}
                      <td style={{ padding: '14px 18px' }}>
                        {isManglik ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '4px 10px',
                              borderRadius: '12px',
                              fontSize: '11px',
                              fontWeight: 700,
                              backgroundColor: '#FDEDEC',
                              color: '#C0392B',
                              border: '1px solid #F5B7B1',
                            }}
                          >
                            ● Manglik ({manglikPct}%)
                          </span>
                        ) : (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: '4px',
                              padding: '4px 10px',
                              borderRadius: '12px',
                              fontSize: '11px',
                              fontWeight: 700,
                              backgroundColor: '#EAFAF1',
                              color: '#27AE60',
                              border: '1px solid #A9DFBF',
                            }}
                          >
                            ✓ Non-Manglik
                          </span>
                        )}
                      </td>

                      {/* Generated On */}
                      <td style={{ padding: '14px 18px', color: '#666', fontSize: '12px' }}>
                        {k.createdAt ? new Date(k.createdAt).toLocaleDateString('en-IN') : '—'}
                      </td>

                      {/* Actions */}
                      <td style={{ padding: '14px 18px', textAlign: 'right' }}>
                        <div style={{ display: 'inline-flex', gap: '8px' }}>
                          <button
                            onClick={() => handleOpenDetail(k._id)}
                            style={{
                              padding: '6px 12px',
                              backgroundColor: '#8B0D18',
                              color: '#FFFFFF',
                              border: 'none',
                              borderRadius: '6px',
                              fontSize: '12px',
                              fontWeight: 600,
                              cursor: 'pointer',
                            }}
                          >
                            View Chart
                          </button>
                          <button
                            onClick={() => handleDelete(k._id, k.name)}
                            title="Delete Kundli"
                            style={{
                              padding: '6px 10px',
                              backgroundColor: '#FFF0F0',
                              color: '#C0392B',
                              border: '1px solid #F5B7B1',
                              borderRadius: '6px',
                              fontSize: '12px',
                              cursor: 'pointer',
                            }}
                          >
                            🗑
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
      )}
      </>
      )}

      {activeTab === 'matches' && (
        <div>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '16px 20px',
              borderRadius: '12px',
              border: '1px solid #EADBCC',
              marginBottom: '20px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '14px',
              flexWrap: 'wrap',
            }}
          >
            <input
              type="text"
              placeholder="Search by devotee, groom name, or bride name..."
              value={matchSearch}
              onChange={(e) => setMatchSearch(e.target.value)}
              style={{
                flex: '1 1 300px',
                padding: '10px 14px',
                border: '1px solid #D6C2B4',
                borderRadius: '8px',
                fontSize: '13px',
                outline: 'none',
              }}
            />
            <DateFilterControl
              value={matchDateFilter}
              onChange={setMatchDateFilter}
              ariaLabel="Filter kundli matches by date"
            />
            <div style={{ fontSize: '13px', color: '#7E6B65' }}>
              Showing <strong>{matches.length}</strong> Ashtakoot Milan compatibility reports
            </div>
          </div>

          {matchesLoading ? (
            <TableSkeleton rows={6} columns={7} />
          ) : (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                border: '1px solid #EADBCC',
                overflowX: 'auto',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '860px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#FBF6EE', borderBottom: '1px solid #EADBCC' }}>
                    {['Requested By', 'Groom (Var)', 'Bride (Vadhu)', 'Ashtakoot Score', 'Result', 'Created At', 'Actions'].map(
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
                          }}
                        >
                          {col}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {matches.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ padding: '40px', textAlign: 'center', color: '#7E6B65' }}>
                      No Kundli Matching reports recorded yet.
                    </td>
                  </tr>
                ) : (
                  matches.map((m) => {
                    const isFocused = matchesFocusId(focusId, m._id);
                    return (
                    <tr
                      key={m._id}
                      data-focus-match={isFocused ? 'true' : undefined}
                      className={isFocused ? 'search-focus-highlight' : undefined}
                      style={{ borderBottom: '1px solid #F2ECE4' }}
                    >
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 700, color: '#3B1214', fontSize: '13px' }}>
                          {m.userName || 'Devotee'}
                        </div>
                        <div style={{ fontSize: '11px', color: '#8C8287', fontFamily: 'monospace' }}>{m.userId}</div>
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: '12.5px' }}>
                        <div style={{ fontWeight: 700, color: '#1C1317' }}>{m.male?.name}</div>
                        <div style={{ fontSize: '11.5px', color: '#7E6B65' }}>
                          {m.male?.dateOfBirth} • {m.male?.city || 'India'}
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: '12.5px' }}>
                        <div style={{ fontWeight: 700, color: '#1C1317' }}>{m.female?.name}</div>
                        <div style={{ fontSize: '11.5px', color: '#7E6B65' }}>
                          {m.female?.dateOfBirth} • {m.female?.city || 'India'}
                        </div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span style={{ fontWeight: 800, fontSize: '15px', color: '#8B0D18' }}>
                          {m.totalPoints} / {m.maxPoints || 36}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: '16px',
                            fontSize: '11.5px',
                            fontWeight: 700,
                            backgroundColor: m.isCompatible ? '#DCFCE7' : '#FEF3C7',
                            color: m.isCompatible ? '#15803D' : '#B45309',
                          }}
                        >
                          {m.isCompatible ? 'Auspicious Match' : 'Needs Review'}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: '12px', color: '#6E5A54' }}>
                        {m.createdAt ? new Date(m.createdAt).toLocaleDateString('en-IN') : '—'}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => setSelectedMatch(m)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '6px',
                              border: '1px solid #D99426',
                              backgroundColor: '#FFFBEB',
                              color: '#8B0D18',
                              fontSize: '12px',
                              fontWeight: 600,
                            }}
                          >
                            8-Guna Report
                          </button>
                          <button
                            onClick={() => setDeleteMatchTarget(m)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '6px',
                              border: '1px solid #F5B7B1',
                              backgroundColor: '#FFF0F0',
                              color: '#C0392B',
                              fontSize: '12px',
                            }}
                          >
                            🗑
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
        </div>
      )}

      {/* Modal: Kundli Chart & Planetary Inspection */}
      {(selectedKundli || modalLoading) && (
        <div
          style={{
            position: 'fixed',
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            backgroundColor: 'rgba(0,0,0,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '20px',
          }}
          onClick={() => !modalLoading && setSelectedKundli(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '850px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              boxShadow: '0 10px 40px rgba(0,0,0,0.25)',
              border: '2px solid #D99426',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                backgroundColor: '#8B0D18',
                color: '#FFFFFF',
                padding: '20px 24px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                borderTopLeftRadius: '14px',
                borderTopRightRadius: '14px',
              }}
            >
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span style={{ fontSize: '20px' }}>🔯</span>
                  <h2 style={{ margin: 0, fontSize: '20px', fontWeight: 700 }}>
                    Kundli & Janam Patrika: {selectedKundli?.name || 'Fetching chart...'}
                  </h2>
                </div>
                {selectedKundli ? (
                  <div style={{ fontSize: '12px', color: '#FAD7A0', marginTop: '4px' }}>
                    DOB: {selectedKundli.dateOfBirth} | Time: {selectedKundli.birthTime} {selectedKundli.birthPeriod} | Place: {selectedKundli.birthPlace?.city || 'N/A'}, {selectedKundli.birthPlace?.state || 'India'}
                  </div>
                ) : (
                  <Skeleton width="260px" height="12px" style={{ marginTop: '6px', opacity: 0.35 }} />
                )}
              </div>
              <button
                onClick={() => setSelectedKundli(null)}
                style={{
                  background: 'none',
                  border: 'none',
                  color: '#FFFFFF',
                  fontSize: '24px',
                  cursor: 'pointer',
                  padding: '4px 8px',
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Content */}
            <div style={{ padding: '24px' }}>
              {modalLoading || !selectedKundli ? (
                <div>
                  <MetricsCardsSkeleton count={4} />
                  <FormViewSkeleton sections={1} />
                </div>
              ) : (
                <>
              {/* Vedic Astro Overview Cards */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
                  gap: '12px',
                  marginBottom: '20px',
                }}
              >
                <div style={{ backgroundColor: '#FAF5EE', padding: '12px', borderRadius: '8px', border: '1px solid #EADBCC' }}>
                  <div style={{ fontSize: '11px', color: '#777', fontWeight: 600 }}>RASHI (MOON SIGN)</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#8B0D18', marginTop: '4px' }}>
                    {selectedKundli.rashi || '—'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#888', marginTop: '2px' }}>
                    Lord: {selectedKundli.rashiLord || '—'}
                  </div>
                </div>

                <div style={{ backgroundColor: '#FAF5EE', padding: '12px', borderRadius: '8px', border: '1px solid #EADBCC' }}>
                  <div style={{ fontSize: '11px', color: '#777', fontWeight: 600 }}>LAGNA (ASCENDANT)</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#8B0D18', marginTop: '4px' }}>
                    {selectedKundli.lagna || '—'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#888', marginTop: '2px' }}>
                    Lord: {selectedKundli.lagnaLord || '—'}
                  </div>
                </div>

                <div style={{ backgroundColor: '#FAF5EE', padding: '12px', borderRadius: '8px', border: '1px solid #EADBCC' }}>
                  <div style={{ fontSize: '11px', color: '#777', fontWeight: 600 }}>NAKSHATRA</div>
                  <div style={{ fontSize: '15px', fontWeight: 700, color: '#8B0D18', marginTop: '4px' }}>
                    {selectedKundli.nakshatra || '—'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#888', marginTop: '2px' }}>
                    Pada: {selectedKundli.charan || 1} | Lord: {selectedKundli.nakshatraLord || '—'}
                  </div>
                </div>

                <div style={{ backgroundColor: '#FAF5EE', padding: '12px', borderRadius: '8px', border: '1px solid #EADBCC' }}>
                  <div style={{ fontSize: '11px', color: '#777', fontWeight: 600 }}>MANGLIK DOSHA</div>
                  <div
                    style={{
                      fontSize: '15px',
                      fontWeight: 700,
                      color: selectedKundli.manglik?.isManglik ? '#C0392B' : '#27AE60',
                      marginTop: '4px',
                    }}
                  >
                    {selectedKundli.manglik?.isManglik ? `Manglik (${selectedKundli.manglik.percentage}%)` : 'Non-Manglik'}
                  </div>
                  <div style={{ fontSize: '11px', color: '#888', marginTop: '2px' }}>
                    {selectedKundli.manglik?.isManglik ? 'High impact' : 'Benefic'}
                  </div>
                </div>
              </div>

              {/* Manglik Report Section */}
              {selectedKundli.manglik?.report && (
                <div
                  style={{
                    backgroundColor: selectedKundli.manglik.isManglik ? '#FDF2E9' : '#EAFAF1',
                    border: `1px solid ${selectedKundli.manglik.isManglik ? '#F5CBA7' : '#A9DFBF'}`,
                    padding: '14px 16px',
                    borderRadius: '8px',
                    marginBottom: '20px',
                    fontSize: '13px',
                    color: '#333',
                    lineHeight: '1.5',
                  }}
                >
                  <strong style={{ color: selectedKundli.manglik.isManglik ? '#BA4A00' : '#196F3D' }}>
                    Manglik Analysis Report:{' '}
                  </strong>
                  {selectedKundli.manglik.report}
                </div>
              )}

              {/* Avakhada Chakra Details */}
              <div
                style={{
                  backgroundColor: '#FFFFFF',
                  border: '1px solid #EADBCC',
                  borderRadius: '10px',
                  padding: '16px',
                  marginBottom: '20px',
                }}
              >
                <div style={{ fontWeight: 700, color: '#3B1214', marginBottom: '12px', fontSize: '14px' }}>
                  Avakhada Chakra (Panchang Elements)
                </div>
                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(110px, 1fr))',
                    gap: '10px',
                    textAlign: 'center',
                    fontSize: '12px',
                  }}
                >
                  <div style={{ padding: '8px', backgroundColor: '#F9F5EE', borderRadius: '6px' }}>
                    <div style={{ color: '#888', fontSize: '10px' }}>VARNA</div>
                    <div style={{ fontWeight: 700, marginTop: '2px' }}>{selectedKundli.varna || 'Brahmin'}</div>
                  </div>
                  <div style={{ padding: '8px', backgroundColor: '#F9F5EE', borderRadius: '6px' }}>
                    <div style={{ color: '#888', fontSize: '10px' }}>VASHYA</div>
                    <div style={{ fontWeight: 700, marginTop: '2px' }}>{selectedKundli.vashya || 'Chatushpada'}</div>
                  </div>
                  <div style={{ padding: '8px', backgroundColor: '#F9F5EE', borderRadius: '6px' }}>
                    <div style={{ color: '#888', fontSize: '10px' }}>YONI</div>
                    <div style={{ fontWeight: 700, marginTop: '2px' }}>{selectedKundli.yoni || 'Ashwa'}</div>
                  </div>
                  <div style={{ padding: '8px', backgroundColor: '#F9F5EE', borderRadius: '6px' }}>
                    <div style={{ color: '#888', fontSize: '10px' }}>GANA</div>
                    <div style={{ fontWeight: 700, marginTop: '2px' }}>{selectedKundli.gan || 'Deva'}</div>
                  </div>
                  <div style={{ padding: '8px', backgroundColor: '#F9F5EE', borderRadius: '6px' }}>
                    <div style={{ color: '#888', fontSize: '10px' }}>NADI</div>
                    <div style={{ fontWeight: 700, marginTop: '2px' }}>{selectedKundli.nadi || 'Antya'}</div>
                  </div>
                </div>
              </div>

              {/* Houses & Planetary Chart Grid */}
              <div style={{ marginBottom: '20px' }}>
                <div style={{ fontWeight: 700, color: '#3B1214', marginBottom: '12px', fontSize: '14px' }}>
                  12 Bhavas (Houses) & Planetary Positions
                </div>
                {selectedKundli.houses && selectedKundli.houses.length > 0 ? (
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    {selectedKundli.houses.map((h) => (
                      <div
                        key={h.houseNumber}
                        style={{
                          border: '1px solid #EADBCC',
                          borderRadius: '8px',
                          padding: '10px 12px',
                          backgroundColor: '#FFFDF9',
                        }}
                      >
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <span style={{ fontWeight: 700, color: '#8B0D18', fontSize: '12px' }}>
                            House {h.houseNumber}
                          </span>
                          <span style={{ fontSize: '11px', color: '#666', fontStyle: 'italic' }}>
                            {h.sign}
                          </span>
                        </div>
                        <div style={{ marginTop: '6px', minHeight: '22px' }}>
                          {h.planets && h.planets.length > 0 ? (
                            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                              {h.planets.map((p, idx) => (
                                <span
                                  key={idx}
                                  style={{
                                    backgroundColor: '#8B0D18',
                                    color: '#FFFFFF',
                                    padding: '2px 6px',
                                    borderRadius: '4px',
                                    fontSize: '10px',
                                    fontWeight: 600,
                                  }}
                                >
                                  {p}
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span style={{ fontSize: '11px', color: '#BBB' }}>Empty House</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ color: '#888', fontSize: '13px', fontStyle: 'italic' }}>
                    Houses data is not detailed for this record.
                  </div>
                )}
              </div>

              {/* Planetary Table */}
              {selectedKundli.planets && selectedKundli.planets.length > 0 && (
                <div>
                  <div style={{ fontWeight: 700, color: '#3B1214', marginBottom: '10px', fontSize: '14px' }}>
                    Grahas (Planetary Coordinates)
                  </div>
                  <div style={{ overflowX: 'auto', border: '1px solid #EADBCC', borderRadius: '8px' }}>
                    <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px' }}>
                      <thead>
                        <tr style={{ backgroundColor: '#F9F5EE', borderBottom: '1px solid #EADBCC' }}>
                          <th style={{ padding: '8px 12px', textAlign: 'left' }}>Graha</th>
                          <th style={{ padding: '8px 12px', textAlign: 'left' }}>Sign</th>
                          <th style={{ padding: '8px 12px', textAlign: 'left' }}>House</th>
                          <th style={{ padding: '8px 12px', textAlign: 'left' }}>Sign Lord</th>
                          <th style={{ padding: '8px 12px', textAlign: 'left' }}>Nakshatra</th>
                          <th style={{ padding: '8px 12px', textAlign: 'center' }}>Retrograde (Vakri)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedKundli.planets.map((p, idx) => (
                          <tr key={idx} style={{ borderBottom: '1px solid #F0E8DD' }}>
                            <td style={{ padding: '8px 12px', fontWeight: 600, color: '#8B0D18' }}>{p.name}</td>
                            <td style={{ padding: '8px 12px' }}>{p.sign}</td>
                            <td style={{ padding: '8px 12px' }}>House {p.house}</td>
                            <td style={{ padding: '8px 12px', color: '#666' }}>{p.signLord || '—'}</td>
                            <td style={{ padding: '8px 12px' }}>{p.nakshatra || '—'}</td>
                            <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                              {p.isRetrograde ? (
                                <span style={{ color: '#C0392B', fontWeight: 700 }}>[R] Yes</span>
                              ) : (
                                <span style={{ color: '#27AE60' }}>Direct</span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {/* Panchang, Current Dasha & Ascendant Insights */}
              {(selectedKundli.panchang || selectedKundli.currentDasha || (selectedKundli.ascendantReport && (typeof selectedKundli.ascendantReport === 'string' || selectedKundli.ascendantReport.report))) && (
                <div style={{ marginTop: '20px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '14px' }}>
                  {selectedKundli.panchang && (
                    <div style={{ padding: '14px', borderRadius: '10px', border: '1px solid #EADBCC', backgroundColor: '#FAF5EE' }}>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: '#8B0D18', marginBottom: '6px' }}>
                        ☀️ BIRTH PANCHANG
                      </div>
                      <div style={{ fontSize: '12.5px', color: '#3B1214', lineHeight: 1.5 }}>
                        {selectedKundli.tithi && <div>Tithi: <strong>{selectedKundli.tithi}</strong></div>}
                        {selectedKundli.yog && <div>Yog: <strong>{selectedKundli.yog}</strong></div>}
                        {selectedKundli.karan && <div>Karan: <strong>{selectedKundli.karan}</strong></div>}
                        {selectedKundli.panchang.sunrise && <div>Sunrise: {selectedKundli.panchang.sunrise} • Sunset: {selectedKundli.panchang.sunset}</div>}
                      </div>
                    </div>
                  )}

                  {selectedKundli.currentDasha && (
                    <div style={{ padding: '14px', borderRadius: '10px', border: '1px solid #EADBCC', backgroundColor: '#FFFBEB' }}>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: '#B45309', marginBottom: '6px' }}>
                        ⏳ VIMSHOTTARI DASHA
                      </div>
                      <div style={{ fontSize: '12.5px', color: '#3B1214', lineHeight: 1.5 }}>
                        {selectedKundli.currentDasha.major?.planet && (
                          <div>Mahadasha: <strong>{selectedKundli.currentDasha.major.planet}</strong> ({selectedKundli.currentDasha.major.end})</div>
                        )}
                        {selectedKundli.currentDasha.minor?.planet && (
                          <div>Antardasha: <strong>{selectedKundli.currentDasha.minor.planet}</strong> ({selectedKundli.currentDasha.minor.end})</div>
                        )}
                      </div>
                    </div>
                  )}

                  {selectedKundli.ascendantReport && (typeof selectedKundli.ascendantReport === 'string' || selectedKundli.ascendantReport.report) && (
                    <div style={{ gridColumn: '1 / -1', padding: '14px', borderRadius: '10px', border: '1px solid #EADBCC', backgroundColor: '#FFFFFF' }}>
                      <div style={{ fontSize: '12px', fontWeight: 700, color: '#8B0D18', marginBottom: '4px' }}>
                        🔯 LAGNA REPORT ({(typeof selectedKundli.ascendantReport === 'object' ? selectedKundli.ascendantReport.ascendant : '') || selectedKundli.lagna})
                      </div>
                      <div style={{ fontSize: '12.5px', color: '#4A4347', lineHeight: 1.55 }}>
                        {typeof selectedKundli.ascendantReport === 'string'
                          ? selectedKundli.ascendantReport
                          : selectedKundli.ascendantReport.report}
                      </div>
                    </div>
                  )}
                </div>
              )}
                </>
              )}
            </div>

            {/* Modal Footer */}
            {selectedKundli && (
              <div
                style={{
                  backgroundColor: '#FAF5EE',
                  borderTop: '1px solid #EADBCC',
                  padding: '16px 24px',
                  display: 'flex',
                  justifyContent: 'flex-end',
                  gap: '12px',
                  borderBottomLeftRadius: '14px',
                  borderBottomRightRadius: '14px',
                }}
              >
                <button
                  onClick={() => handleDelete(selectedKundli._id, selectedKundli.name)}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#FFF0F0',
                    color: '#C0392B',
                    border: '1px solid #F5B7B1',
                    borderRadius: '6px',
                    fontSize: '13px',
                    cursor: 'pointer',
                    fontWeight: 600,
                  }}
                >
                  Delete Record
                </button>
                <button
                  onClick={() => setSelectedKundli(null)}
                  style={{
                    padding: '8px 18px',
                    backgroundColor: '#8B0D18',
                    color: '#FFFFFF',
                    border: 'none',
                    borderRadius: '6px',
                    fontSize: '13px',
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Close
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Bespoke Delete Confirmation Modal */}
      {deleteTarget && (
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
          onClick={() => setDeleteTarget(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '16px',
              maxWidth: '440px',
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
                backgroundColor: '#FEE2E2',
                color: '#DC2626',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                margin: '0 auto 1rem',
                fontSize: '1.4rem',
              }}
            >
              🗑️
            </div>
            <h3 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700, color: '#0F172A' }}>
              Delete Kundli Record?
            </h3>
            <p style={{ margin: '0.45rem 0 1.5rem', fontSize: '0.86rem', color: '#64748B', lineHeight: 1.5 }}>
              Are you sure you want to permanently delete Kundli for <strong>"{deleteTarget.name}"</strong>? This action cannot be undone.
            </p>
            <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'flex-end' }}>
              <button
                type="button"
                className="secondary-outline-btn"
                onClick={() => setDeleteTarget(null)}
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
                  cursor: 'pointer',
                }}
                onClick={executeDelete}
              >
                Delete Kundli
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Kundli Match 8-Guna Breakdown */}
      {selectedMatch && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.55)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '20px',
          }}
          onClick={() => setSelectedMatch(null)}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              maxWidth: '720px',
              width: '100%',
              maxHeight: '88vh',
              overflowY: 'auto',
              border: '2px solid #D99426',
              padding: '24px',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '19px', color: '#8B0D18', fontFamily: 'serif' }}>
                  Ashtakoot Milan: {selectedMatch.male?.name} & {selectedMatch.female?.name}
                </h2>
                <div style={{ fontSize: '12.5px', color: '#6E5A54', marginTop: '4px' }}>
                  Score: <strong>{selectedMatch.totalPoints} / {selectedMatch.maxPoints || 36}</strong>
                </div>
              </div>
              <button
                onClick={() => setSelectedMatch(null)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: '1px solid #EADBCC',
                  backgroundColor: '#FFFFFF',
                  fontWeight: 700,
                }}
              >
                Close
              </button>
            </div>

            <div style={{ padding: '12px 14px', borderRadius: '10px', backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', marginBottom: '16px', fontSize: '13px', color: '#78350F' }}>
              {selectedMatch.report}
            </div>

            {selectedMatch.gunas && (
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '10px' }}>
                {Object.entries(selectedMatch.gunas).map(([kootName, kootVal]: [string, any]) => (
                  <div key={kootName} style={{ padding: '10px 12px', borderRadius: '8px', border: '1px solid #EADBCC', backgroundColor: '#FAF5EE' }}>
                    <div style={{ fontSize: '11.5px', fontWeight: 700, color: '#8B0D18', textTransform: 'uppercase' }}>
                      {kootName}
                    </div>
                    <div style={{ fontSize: '16px', fontWeight: 800, color: '#3B1214', marginTop: '4px' }}>
                      {kootVal?.received_points ?? 0} / {kootVal?.total_points ?? 0}
                    </div>
                    {kootVal?.description && (
                      <div style={{ fontSize: '11.5px', color: '#6E5A54', marginTop: '4px' }}>{kootVal.description}</div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Custom Delete Modal for Kundli Match */}
      {deleteMatchTarget && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 11000,
            padding: '16px',
          }}
        >
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '22px', maxWidth: '400px', width: '100%' }}>
            <h3 style={{ margin: '0 0 8px 0', color: '#1E293B', fontSize: '17px' }}>Delete Kundli Match?</h3>
            <p style={{ margin: '0 0 18px 0', color: '#475569', fontSize: '13px' }}>
              Delete Ashtakoot match record for <strong>{deleteMatchTarget.male?.name} & {deleteMatchTarget.female?.name}</strong>?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setDeleteMatchTarget(null)}
                style={{ padding: '7px 14px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF' }}
              >
                Cancel
              </button>
              <button
                onClick={executeDeleteMatch}
                style={{
                  padding: '7px 14px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#DC2626',
                  color: '#FFFFFF',
                  fontWeight: 600,
                }}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminKundliView;

