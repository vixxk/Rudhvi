import React, { useCallback, useEffect, useState } from 'react';
import {
  getAdminPalmReadingsList,
  getAdminPalmReadingById,
  deleteAdminPalmReading,
} from '../api/client';
import { MetricsCardsSkeleton, TableSkeleton } from './common/Skeleton';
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

export interface PalmReadingItem {
  _id: string;
  userId: string;
  userName?: string;
  userPhone?: string;
  handSide: 'left' | 'right';
  imageUrl?: string;
  externalPalmId?: string;
  language?: string;
  status: 'completed' | 'failed';
  errorMessage?: string;
  handType?: {
    shape?: string;
    element?: string;
    skinTexture?: string;
    elasticity?: string;
  };
  majorLines?: Record<string, any>;
  minorLines?: Record<string, any>;
  mounts?: Record<string, any>;
  fingers?: {
    generalLength?: string;
    spacing?: string;
    [key: string]: any;
  };
  summary?: {
    overall?: string;
    categories?: Record<string, string>;
  };
  apiSource?: string;
  createdAt: string;
}

interface PalmSummaryStats {
  totalScans: number;
  leftHandCount: number;
  rightHandCount: number;
  uniqueUsers: number;
}

const formatDateIST = (iso?: string) => {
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

const renderReadableValue = (val: any): string => {
  if (val === null || val === undefined) return '—';
  if (typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return String(val);
  }
  if (Array.isArray(val)) {
    return val.map((item) => renderReadableValue(item)).join(', ');
  }
  if (typeof val === 'object') {
    const preferred =
      val.interpretation || val.meaning || val.description || val.summary || val.notes || val.status;
    if (typeof preferred === 'string' && preferred.trim()) return preferred;
    return Object.entries(val)
      .filter(([, v]) => v !== null && v !== undefined && v !== '')
      .map(([k, v]) => `${k}: ${renderReadableValue(v)}`)
      .join(' • ');
  }
  return String(val);
};

const AdminPalmReadingsView: React.FC = () => {
  const [readings, setReadings] = useState<PalmReadingItem[]>([]);
  const [stats, setStats] = useState<PalmSummaryStats>({
    totalScans: 0,
    leftHandCount: 0,
    rightHandCount: 0,
    uniqueUsers: 0,
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [handFilter, setHandFilter] = useState<'all' | 'left' | 'right'>('all');
  const [dateFilter, setDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);

  const [selectedReading, setSelectedReading] = useState<PalmReadingItem | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PalmReadingItem | null>(null);
  const [deleting, setDeleting] = useState<boolean>(false);
  const { focusId, focusTs } = useSearchFocusTarget();
  const focusAppliedRef = React.useRef<string>('');

  const loadReadings = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const bounds = resolveDateBounds(dateFilter);
      const res = await getAdminPalmReadingsList({
        search: searchQuery.trim() || undefined,
        handSide: handFilter,
        ...(isDateFilterActive(dateFilter)
          ? { from: bounds.fromIso, to: bounds.toIso }
          : {}),
      });
      const payload = res?.data || res;
      if (payload) {
        setReadings(Array.isArray(payload.readings) ? payload.readings : []);
        if (payload.summary) {
          setStats(payload.summary);
        }
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to load palm reading reports');
    } finally {
      setLoading(false);
    }
  }, [searchQuery, handFilter, dateFilter]);

  useEffect(() => {
    loadReadings();
  }, [loadReadings]);

  useEffect(() => {
    if (loading || !focusId) return;
    const match = readings.find((r) => matchesFocusId(focusId, r._id, r.externalPalmId, r.userId));
    if (!match) {
      if (searchQuery || handFilter !== 'all' || isDateFilterActive(dateFilter)) {
        setSearchQuery('');
        setHandFilter('all');
        setDateFilter(DEFAULT_DATE_FILTER);
      }
      return;
    }
    const sig = `${focusId}:${focusTs}`;
    if (focusAppliedRef.current !== sig) {
      focusAppliedRef.current = sig;
      handleOpenDetail(match);
    }
  }, [loading, focusId, focusTs, readings]);

  useAutoScrollToFocusedElement(focusId, !loading && readings.length > 0, focusTs, readings.length);

  const handleOpenDetail = async (item: PalmReadingItem) => {
    setSelectedReading(item);
    try {
      const res = await getAdminPalmReadingById(item._id);
      if (res?.data?._id) {
        setSelectedReading(res.data);
      }
    } catch {
      // Keep list preview if detail call fails
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteAdminPalmReading(deleteTarget._id);
      if (selectedReading?._id === deleteTarget._id) {
        setSelectedReading(null);
      }
      setDeleteTarget(null);
      await loadReadings();
    } catch (err: any) {
      setError(err?.message || 'Failed to delete palm reading');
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
            <span style={{ fontSize: '26px' }}>🖐️</span>
            <h1
              style={{
                margin: 0,
                fontSize: '24px',
                fontWeight: 700,
                color: '#3B1214',
                fontFamily: 'serif',
              }}
            >
              Hastarekha & AI Palm Readings
            </h1>
          </div>
          <p style={{ margin: '4px 0 0 0', color: '#7E6B65', fontSize: '14px' }}>
            Review user-uploaded palm images, AI vision hand elements, major lines, planetary mounts, and life insights.
          </p>
        </div>

        <button
          onClick={loadReadings}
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
          <span>🔄</span> {loading ? 'Refreshing...' : 'Refresh Scans'}
        </button>
      </div>

      {/* KPI Grid */}
      {loading && readings.length === 0 ? (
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
            }}
          >
            <div style={{ fontSize: '12px', color: '#7E6B65', fontWeight: 600 }}>TOTAL PALM SCANS</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#3B1214', marginTop: '6px' }}>
              {stats.totalScans}
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '16px 20px',
              borderRadius: '12px',
              border: '1px solid #E8DFD5',
            }}
          >
            <div style={{ fontSize: '12px', color: '#7E6B65', fontWeight: 600 }}>LEFT HAND SCANS</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#8B0D18', marginTop: '6px' }}>
              {stats.leftHandCount}
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '16px 20px',
              borderRadius: '12px',
              border: '1px solid #E8DFD5',
            }}
          >
            <div style={{ fontSize: '12px', color: '#7E6B65', fontWeight: 600 }}>RIGHT HAND SCANS</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#B45309', marginTop: '6px' }}>
              {stats.rightHandCount}
            </div>
          </div>

          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '16px 20px',
              borderRadius: '12px',
              border: '1px solid #E8DFD5',
            }}
          >
            <div style={{ fontSize: '12px', color: '#7E6B65', fontWeight: 600 }}>UNIQUE DEVOTEES</div>
            <div style={{ fontSize: '26px', fontWeight: 800, color: '#15803D', marginTop: '6px' }}>
              {stats.uniqueUsers}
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
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search by devotee name, phone, userId, element, hand shape, or palm ID..."
          style={{
            flex: '1 1 300px',
            padding: '9px 14px',
            borderRadius: '8px',
            border: '1px solid #DCD3C8',
            fontSize: '13.5px',
            color: '#1C1317',
            backgroundColor: '#FAF7F2',
            outline: 'none',
          }}
        />

        <div style={{ display: 'flex', gap: '6px' }}>
          {(['all', 'left', 'right'] as const).map((side) => {
            const active = handFilter === side;
            return (
              <button
                key={side}
                onClick={() => setHandFilter(side)}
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
                {side === 'all' ? 'All Hands' : side === 'left' ? 'Left Palm' : 'Right Palm'}
              </button>
            );
          })}
        </div>

        <DateFilterControl
          value={dateFilter}
          onChange={setDateFilter}
          ariaLabel="Filter palm readings by date"
        />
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

      {/* Readings Table */}
      {loading ? (
        <TableSkeleton rows={6} columns={6} />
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
          <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '880px' }}>
            <thead>
              <tr style={{ backgroundColor: '#FBF6EE', borderBottom: '1px solid #E8DFD5' }}>
                {['Palm Photo & Side', 'Devotee', 'Hand Type & ID', 'Summary Preview', 'Scanned At', 'Actions'].map(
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
              {readings.length === 0 ? (
              <tr>
                <td colSpan={6} style={{ padding: '40px', textAlign: 'center', color: '#7E6B65' }}>
                  No palm reading scans found.
                </td>
              </tr>
            ) : (
              readings.map((item) => {
                const isFocused = matchesFocusId(focusId, item._id, item.externalPalmId);
                return (
                <tr
                  key={item._id}
                  data-focus-match={isFocused ? 'true' : undefined}
                  className={isFocused ? 'search-focus-highlight' : undefined}
                  style={{ borderBottom: '1px solid #F2ECE4' }}
                >
                  <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt="Palm"
                          style={{
                            width: '50px',
                            height: '50px',
                            objectFit: 'cover',
                            borderRadius: '8px',
                            border: '1px solid #D99426',
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: '50px',
                            height: '50px',
                            borderRadius: '8px',
                            backgroundColor: '#FBF6EE',
                            border: '1px solid #E8DFD5',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            fontSize: '20px',
                          }}
                        >
                          🖐️
                        </div>
                      )}
                      <div>
                        <span
                          style={{
                            display: 'inline-block',
                            padding: '3px 9px',
                            borderRadius: '14px',
                            fontSize: '11px',
                            fontWeight: 700,
                            backgroundColor: item.handSide === 'left' ? '#FEF3C7' : '#EFF6FF',
                            color: item.handSide === 'left' ? '#B45309' : '#1E40AF',
                            textTransform: 'capitalize',
                          }}
                        >
                          {item.handSide} Hand
                        </span>
                      </div>
                    </div>
                  </td>

                  <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                    <div style={{ fontWeight: 700, color: '#3B1214', fontSize: '13.5px' }}>
                      {item.userName || 'Devotee'}
                    </div>
                    {item.userPhone && (
                      <div style={{ fontSize: '12px', color: '#6E5A54', marginTop: '2px' }}>{item.userPhone}</div>
                    )}
                    <div style={{ fontSize: '11px', color: '#9B8C87', fontFamily: 'monospace' }}>{item.userId}</div>
                  </td>

                  <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                    <div style={{ fontWeight: 600, color: '#8B0D18', fontSize: '13px' }}>
                      {item.handType?.element || 'Element N/A'} • {item.handType?.shape || 'Shape N/A'}
                    </div>
                    {item.externalPalmId && (
                      <div style={{ fontSize: '11px', color: '#7E6B65', fontFamily: 'monospace', marginTop: '2px' }}>
                        {item.externalPalmId}
                      </div>
                    )}
                  </td>

                  <td style={{ padding: '12px 14px', verticalAlign: 'middle', maxWidth: '300px' }}>
                    <div
                      style={{
                        fontSize: '12.5px',
                        color: '#4A4347',
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {item.summary?.overall || item.errorMessage || 'Hastarekha report recorded'}
                    </div>
                  </td>

                  <td style={{ padding: '12px 14px', verticalAlign: 'middle', fontSize: '12px', color: '#5A4D48' }}>
                    {formatDateIST(item.createdAt)}
                  </td>

                  <td style={{ padding: '12px 14px', verticalAlign: 'middle' }}>
                    <div style={{ display: 'flex', gap: '8px' }}>
                      <button
                        onClick={() => handleOpenDetail(item)}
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
                        Full Report
                      </button>
                      <button
                        onClick={() => setDeleteTarget(item)}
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

      {/* Full Report Modal */}
      {selectedReading && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(28, 19, 23, 0.6)',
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
              maxWidth: '880px',
              maxHeight: '90vh',
              display: 'flex',
              flexDirection: 'column',
              border: '1px solid #D99426',
              overflow: 'hidden',
            }}
          >
            {/* Header */}
            <div
              style={{
                padding: '18px 22px',
                backgroundColor: '#FBF6EE',
                borderBottom: '1px solid #E8DFD5',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h2 style={{ margin: 0, fontSize: '20px', color: '#3B1214', fontFamily: 'serif' }}>
                  Hastarekha Palm Report — {selectedReading.userName || 'Devotee'} ({selectedReading.handSide} Hand)
                </h2>
                <div style={{ fontSize: '12px', color: '#6E5A54', marginTop: '4px' }}>
                  Palm ID: {selectedReading.externalPalmId || '—'} • {formatDateIST(selectedReading.createdAt)}
                </div>
              </div>
              <button
                onClick={() => setSelectedReading(null)}
                style={{
                  border: '1px solid #E8DFD5',
                  backgroundColor: '#FFFFFF',
                  color: '#3B1214',
                  borderRadius: '8px',
                  padding: '6px 14px',
                  fontWeight: 700,
                }}
              >
                Close
              </button>
            </div>

            {/* Body */}
            <div style={{ padding: '20px 24px', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
              <div style={{ display: 'flex', gap: '20px', flexWrap: 'wrap', alignItems: 'flex-start' }}>
                {selectedReading.imageUrl && (
                  <img
                    src={selectedReading.imageUrl}
                    alt="Uploaded Palm"
                    style={{
                      width: '180px',
                      height: '220px',
                      objectFit: 'cover',
                      borderRadius: '12px',
                      border: '2px solid #D99426',
                    }}
                  />
                )}
                <div style={{ flex: 1, minWidth: '260px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  <div
                    style={{
                      padding: '14px',
                      borderRadius: '12px',
                      backgroundColor: '#FAF7F2',
                      border: '1px solid #E8DFD5',
                    }}
                  >
                    <div style={{ fontSize: '12px', fontWeight: 700, color: '#8B0D18', marginBottom: '6px' }}>
                      HAND TYPE & ELEMENT
                    </div>
                    <div style={{ fontSize: '13.5px', color: '#1C1317', lineHeight: 1.5 }}>
                      <div>Element: <strong>{selectedReading.handType?.element || '—'}</strong></div>
                      <div>Shape: <strong>{selectedReading.handType?.shape || '—'}</strong></div>
                      {selectedReading.handType?.skinTexture && (
                        <div>Skin Texture: {selectedReading.handType.skinTexture}</div>
                      )}
                      {selectedReading.fingers?.generalLength && (
                        <div>Finger Length: {selectedReading.fingers.generalLength}</div>
                      )}
                      {selectedReading.fingers?.spacing && (
                        <div>Finger Spacing: {selectedReading.fingers.spacing}</div>
                      )}
                    </div>
                  </div>

                  {selectedReading.summary?.overall && (
                    <div
                      style={{
                        padding: '14px',
                        borderRadius: '12px',
                        backgroundColor: '#FFFBEB',
                        border: '1px solid #FDE68A',
                      }}
                    >
                      <div style={{ fontSize: '12px', fontWeight: 700, color: '#B45309', marginBottom: '4px' }}>
                        OVERALL SUMMARY
                      </div>
                      <div style={{ fontSize: '13.5px', color: '#3B1214', lineHeight: 1.55 }}>
                        {selectedReading.summary.overall}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* 8 Life Categories */}
              {selectedReading.summary?.categories &&
                Object.keys(selectedReading.summary.categories).length > 0 && (
                  <div>
                    <h3 style={{ margin: '0 0 10px 0', fontSize: '15px', color: '#3B1214', fontFamily: 'serif' }}>
                      Life Dimension Insights
                    </h3>
                    <div
                      style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                        gap: '10px',
                      }}
                    >
                      {Object.entries(selectedReading.summary.categories).map(([key, value]) =>
                        value ? (
                          <div
                            key={key}
                            style={{
                              padding: '12px',
                              borderRadius: '10px',
                              border: '1px solid #E8DFD5',
                              backgroundColor: '#FFFFFF',
                            }}
                          >
                            <div
                              style={{
                                fontSize: '11.5px',
                                fontWeight: 700,
                                color: '#8B0D18',
                                textTransform: 'uppercase',
                                marginBottom: '4px',
                              }}
                            >
                              {key}
                            </div>
                            <div style={{ fontSize: '12.5px', color: '#4A4347', lineHeight: 1.45 }}>
                              {renderReadableValue(value)}
                            </div>
                          </div>
                        ) : null
                      )}
                    </div>
                  </div>
                )}

              {/* Major & Minor Lines */}
              {selectedReading.majorLines && Object.keys(selectedReading.majorLines).length > 0 && (
                <div>
                  <h3 style={{ margin: '0 0 10px 0', fontSize: '15px', color: '#3B1214', fontFamily: 'serif' }}>
                    Major Palm Lines
                  </h3>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    {Object.entries(selectedReading.majorLines).map(([lineName, lineVal]) => (
                      <div
                        key={lineName}
                        style={{
                          padding: '12px',
                          borderRadius: '10px',
                          border: '1px solid #E8DFD5',
                          backgroundColor: '#FAF7F2',
                        }}
                      >
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#3B1214', textTransform: 'capitalize' }}>
                          {lineName.replace(/([A-Z])/g, ' $1')}
                        </div>
                        <div style={{ fontSize: '12.5px', color: '#4A4347', marginTop: '4px', lineHeight: 1.45 }}>
                          {renderReadableValue(lineVal)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Planetary Mounts */}
              {selectedReading.mounts && Object.keys(selectedReading.mounts).length > 0 && (
                <div>
                  <h3 style={{ margin: '0 0 10px 0', fontSize: '15px', color: '#3B1214', fontFamily: 'serif' }}>
                    Planetary Mounts
                  </h3>
                  <div
                    style={{
                      display: 'grid',
                      gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                      gap: '10px',
                    }}
                  >
                    {Object.entries(selectedReading.mounts).map(([mountName, mountVal]) => (
                      <div
                        key={mountName}
                        style={{
                          padding: '12px',
                          borderRadius: '10px',
                          border: '1px solid #E8DFD5',
                          backgroundColor: '#FFFFFF',
                        }}
                      >
                        <div style={{ fontSize: '12px', fontWeight: 700, color: '#B45309', textTransform: 'capitalize' }}>
                          Mount of {mountName}
                        </div>
                        <div style={{ fontSize: '12.5px', color: '#4A4347', marginTop: '4px', lineHeight: 1.45 }}>
                          {renderReadableValue(mountVal)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Custom Delete Modal */}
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
              Delete Palm Reading?
            </h3>
            <p style={{ margin: '10px 0 20px 0', fontSize: '13.5px', color: '#5A4D48', lineHeight: 1.5 }}>
              Delete the {deleteTarget.handSide} palm scan report for{' '}
              <strong>{deleteTarget.userName || deleteTarget.userId}</strong>?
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
                {deleting ? 'Deleting...' : 'Delete Scan'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPalmReadingsView;

