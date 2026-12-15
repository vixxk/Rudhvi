import React, { useEffect, useState } from 'react';
import {
  getAdminRashifalCronStatus,
  getAdminDailyRashifalList,
  triggerAdminRashifalCron,
  getAdminUserRashifalList,
  deleteAdminUserRashifal,
} from '../api/client';
import { MetricsCardsSkeleton, CardGridSkeleton, TableSkeleton, Skeleton } from './common/Skeleton';
import DateFilterControl from './common/DateFilterControl';
import {
  DEFAULT_DATE_FILTER,
  DateFilterState,
  getTodayYmd,
  isDateFilterActive,
  resolveDateBounds,
} from '../utils/dateFilter';

export interface DailyPredictionItem {
  _id: string;
  sign: string;
  rashiName: string;
  date: string;
  dayOffset: number;
  scores: {
    finance: number;
    love: number;
    health: number;
    overall: number;
  };
  luckyNumber: number;
  luckyColor: string;
  tipOfTheDay: string;
  overview: string;
  career: string;
  love: string;
  health: string;
  remedy?: string;
  mantra?: string;
  source: string;
  updatedAt: string;
}

export interface UserPersonalRashifalItem {
  _id: string;
  userId: string;
  userPhone?: string;
  name: string;
  dateOfBirth: string;
  birthTime?: string;
  birthPeriod?: string;
  birthPlace?: {
    city?: string;
    state?: string;
    country?: string;
  };
  language?: string;
  rashi: string;
  guidance?: {
    overview?: string;
    love?: string;
    career?: string;
    wellbeing?: string;
  };
  luckyNumber?: number;
  luckyColor?: string;
  apiSource?: string;
  createdAt: string;
}

export const AdminRashifalCronView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'daily' | 'user_rashifals'>('daily');
  const [loading, setLoading] = useState(true);
  const [cronStatus, setCronStatus] = useState<any>(null);
  const [predictions, setPredictions] = useState<DailyPredictionItem[]>([]);
  const [dailyDateFilter, setDailyDateFilter] = useState<DateFilterState>({
    mode: 'specific',
    specificDate: new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) || getTodayYmd(),
    fromDate: '',
    toDate: '',
  });
  const [selectedSign, setSelectedSign] = useState<string>('all');
  const [selectedOffset, setSelectedOffset] = useState<string>('0');
  const [isTriggering, setIsTriggering] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [selectedDetail, setSelectedDetail] = useState<DailyPredictionItem | null>(null);

  // User Personal Rashifal state
  const [userRashifals, setUserRashifals] = useState<UserPersonalRashifalItem[]>([]);
  const [userRashifalsLoading, setUserRashifalsLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userDateFilter, setUserDateFilter] = useState<DateFilterState>(DEFAULT_DATE_FILTER);
  const [selectedUserRashifal, setSelectedUserRashifal] = useState<UserPersonalRashifalItem | null>(null);
  const [deleteTargetUserRashifal, setDeleteTargetUserRashifal] = useState<UserPersonalRashifalItem | null>(null);

  const loadData = async () => {
    try {
      setLoading(true);
      const bounds = resolveDateBounds(dailyDateFilter);
      const dailyParams: Parameters<typeof getAdminDailyRashifalList>[0] = {
        sign: selectedSign,
        offset: selectedOffset,
      };
      if (dailyDateFilter.mode === 'specific' && dailyDateFilter.specificDate) {
        dailyParams.date = dailyDateFilter.specificDate;
      } else if (isDateFilterActive(dailyDateFilter)) {
        dailyParams.fromYmd = bounds.fromYmd;
        dailyParams.toYmd = bounds.toYmd;
      }
      const [statusRes, listRes] = await Promise.all([
        getAdminRashifalCronStatus().catch(() => null),
        getAdminDailyRashifalList(dailyParams).catch(() => null),
      ]);

      if (statusRes?.data) setCronStatus(statusRes.data);
      if (listRes?.data?.items) setPredictions(listRes.data.items);
    } catch (err) {
      console.warn('Failed to load admin rashifal data:', err);
    } finally {
      setLoading(false);
    }
  };

  const loadUserRashifals = async () => {
    try {
      setUserRashifalsLoading(true);
      const bounds = resolveDateBounds(userDateFilter);
      const res = await getAdminUserRashifalList({
        search: userSearch.trim() || undefined,
        limit: 100,
        ...(isDateFilterActive(userDateFilter)
          ? { from: bounds.fromIso, to: bounds.toIso }
          : {}),
      });
      const items = res?.data?.items || [];
      setUserRashifals(Array.isArray(items) ? items : []);
    } catch (err) {
      console.warn('Failed to load user personal rashifals:', err);
    } finally {
      setUserRashifalsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [dailyDateFilter, selectedSign, selectedOffset]);

  useEffect(() => {
    if (activeTab === 'user_rashifals') {
      const timer = setTimeout(() => {
        loadUserRashifals();
      }, 250);
      return () => clearTimeout(timer);
    }
  }, [activeTab, userSearch, userDateFilter]);

  const handleConfirmDeleteUserRashifal = async () => {
    if (!deleteTargetUserRashifal) return;
    try {
      await deleteAdminUserRashifal(deleteTargetUserRashifal._id);
      if (selectedUserRashifal?._id === deleteTargetUserRashifal._id) {
        setSelectedUserRashifal(null);
      }
      setToastMessage(`Deleted personal Rashifal for ${deleteTargetUserRashifal.name}.`);
      setTimeout(() => setToastMessage(null), 3500);
      setDeleteTargetUserRashifal(null);
      await loadUserRashifals();
    } catch (err: any) {
      setToastMessage(`Delete failed: ${err?.message || 'Unknown error'}`);
      setTimeout(() => setToastMessage(null), 3500);
      setDeleteTargetUserRashifal(null);
    }
  };

  const handleManualTrigger = async () => {
    try {
      setIsTriggering(true);
      const res = await triggerAdminRashifalCron();
      if (res?.success) {
        setToastMessage(`Batch executed successfully! Cached ${res.data?.count || 36} sign horoscopes.`);
        await loadData();
      } else {
        setToastMessage('Trigger completed with response.');
      }
    } catch (err: any) {
      setToastMessage(`Execution failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsTriggering(false);
      setTimeout(() => setToastMessage(null), 4000);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 85) return '#2E7D32';
    if (score >= 75) return '#D97706';
    return '#DC2626';
  };

  return (
    <div style={{ padding: '24px', backgroundColor: '#F8F9FA', minHeight: '100vh' }}>
      {/* Toast Alert */}
      {toastMessage && (
        <div
          style={{
            position: 'fixed',
            top: '20px',
            right: '24px',
            backgroundColor: '#1E293B',
            color: '#FFFFFF',
            padding: '12px 20px',
            borderRadius: '8px',
            zIndex: 9999,
            boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            fontSize: '14px',
          }}
        >
          <span>✨</span>
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '24px', fontWeight: '700', color: '#1E293B', margin: '0 0 6px 0' }}>
            Rashifal Management
          </h1>
          <p style={{ fontSize: '13.5px', color: '#64748B', margin: 0 }}>
            Automated midnight Vedic transit generation, horoscope caching, and zodiac prediction directory.
          </p>
        </div>

        <div style={{ display: 'flex', gap: '12px' }}>
          <button
            onClick={activeTab === 'daily' ? loadData : loadUserRashifals}
            style={{
              padding: '10px 16px',
              backgroundColor: '#FFFFFF',
              border: '1px solid #CBD5E1',
              borderRadius: '8px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '13px',
              color: '#334155',
            }}
          >
            ↻ Refresh
          </button>
          <button
            onClick={handleManualTrigger}
            disabled={isTriggering}
            style={{
              padding: '10px 20px',
              backgroundColor: '#8B0D18',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '8px',
              cursor: isTriggering ? 'not-allowed' : 'pointer',
              fontWeight: '700',
              fontSize: '13.5px',
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 2px 6px rgba(139, 13, 24, 0.25)',
              opacity: isTriggering ? 0.7 : 1,
            }}
          >
            {isTriggering ? '⏳ Running Batch...' : '⚡ Trigger Cron Now'}
          </button>
        </div>
      </div>

      {/* Mode Switcher */}
      <div style={{ display: 'flex', gap: '10px', marginBottom: '20px', flexWrap: 'wrap' }}>
        <button
          onClick={() => setActiveTab('daily')}
          style={{
            padding: '10px 18px',
            borderRadius: '8px',
            border: activeTab === 'daily' ? '1px solid #8B0D18' : '1px solid #CBD5E1',
            backgroundColor: activeTab === 'daily' ? '#8B0D18' : '#FFFFFF',
            color: activeTab === 'daily' ? '#FFFFFF' : '#334155',
            fontWeight: 700,
            fontSize: '13.5px',
            cursor: 'pointer',
          }}
        >
          Daily Zodiac Cache & Cron
        </button>
        <button
          onClick={() => setActiveTab('user_rashifals')}
          style={{
            padding: '10px 18px',
            borderRadius: '8px',
            border: activeTab === 'user_rashifals' ? '1px solid #8B0D18' : '1px solid #CBD5E1',
            backgroundColor: activeTab === 'user_rashifals' ? '#8B0D18' : '#FFFFFF',
            color: activeTab === 'user_rashifals' ? '#FFFFFF' : '#334155',
            fontWeight: 700,
            fontSize: '13.5px',
            cursor: 'pointer',
          }}
        >
          User Personal Rashifals ({cronStatus?.totalPersonalRashifals ?? userRashifals.length})
        </button>
      </div>

      {activeTab === 'daily' && (
      <>
      {/* Cron Job Status Card */}
      <div
        style={{
          backgroundColor: '#FFFFFF',
          borderRadius: '12px',
          padding: '20px 24px',
          marginBottom: '24px',
          border: '1px solid #E2E8F0',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                backgroundColor: cronStatus?.isHealthy ? '#10B981' : '#F59E0B',
                boxShadow: cronStatus?.isHealthy ? '0 0 0 3px rgba(16, 185, 129, 0.2)' : 'none',
              }}
            />
            <h2 style={{ fontSize: '16px', fontWeight: '700', color: '#1E293B', margin: 0 }}>
              {cronStatus?.jobName || 'Daily Vedic Rashifal Batch Generator'}
            </h2>
            <span
              style={{
                backgroundColor: '#ECFDF5',
                color: '#065F46',
                fontSize: '12px',
                fontWeight: '600',
                padding: '2px 8px',
                borderRadius: '6px',
              }}
            >
              Active
            </span>
          </div>
          <div style={{ fontSize: '13px', color: '#64748B' }}>
            Timezone: <strong>{cronStatus?.timezone || 'Asia/Kolkata (IST)'}</strong>
          </div>
        </div>

        {loading && !cronStatus ? (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            {[0, 1, 2, 3].map((idx) => (
              <div key={idx} style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '8px' }}>
                <Skeleton width="55%" height="12px" style={{ marginBottom: '8px' }} />
                <Skeleton width="80%" height="18px" />
              </div>
            ))}
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
            <div style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '8px' }}>
              <div style={{ fontSize: '12px', color: '#64748B', marginBottom: '4px' }}>Scheduled Cadence</div>
              <div style={{ fontSize: '14px', fontWeight: '700', color: '#1E293B' }}>
                {cronStatus?.scheduleDescription || 'Every night at 00:05 AM IST'}
              </div>
            </div>
            <div style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '8px' }}>
              <div style={{ fontSize: '12px', color: '#64748B', marginBottom: '4px' }}>Today's Cached Coverage</div>
              <div style={{ fontSize: '14px', fontWeight: '700', color: '#047857' }}>
                {cronStatus?.todayCachedSigns ?? 12} / {cronStatus?.expectedSignsPerDay ?? 12} Signs Generated
              </div>
            </div>
            <div style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '8px' }}>
              <div style={{ fontSize: '12px', color: '#64748B', marginBottom: '4px' }}>Total In-DB Horoscopes</div>
              <div style={{ fontSize: '14px', fontWeight: '700', color: '#1E293B' }}>
                {cronStatus?.totalCachedRecords || predictions.length} Records
              </div>
            </div>
            <div style={{ backgroundColor: '#F8FAFC', padding: '14px', borderRadius: '8px' }}>
              <div style={{ fontSize: '12px', color: '#64748B', marginBottom: '4px' }}>Last Executed At</div>
              <div style={{ fontSize: '13px', fontWeight: '600', color: '#334155' }}>
                {cronStatus?.lastRunTimestamp
                  ? new Date(cronStatus.lastRunTimestamp).toLocaleString('en-IN', {
                      dateStyle: 'medium',
                      timeStyle: 'short',
                    })
                  : 'Just now'}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Filters Bar */}
      <div
        style={{
          display: 'flex',
          gap: '16px',
          alignItems: 'center',
          flexWrap: 'wrap',
          backgroundColor: '#FFFFFF',
          padding: '16px 20px',
          borderRadius: '12px',
          marginBottom: '20px',
          border: '1px solid #E2E8F0',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
          <label style={{ fontSize: '13px', fontWeight: '600', color: '#475569' }}>Date:</label>
          <DateFilterControl
            value={dailyDateFilter}
            onChange={setDailyDateFilter}
            includeUpcoming
            ariaLabel="Filter daily rashifal predictions by date"
          />
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={{ fontSize: '13px', fontWeight: '600', color: '#475569' }}>Day Horizon:</label>
          <select
            value={selectedOffset}
            onChange={(e) => setSelectedOffset(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #CBD5E1',
              fontSize: '13px',
              color: '#1E293B',
              backgroundColor: '#FFFFFF',
            }}
          >
            <option value="0">Today (0)</option>
            <option value="-1">Yesterday (-1)</option>
            <option value="1">Tomorrow (+1)</option>
            <option value="all">All Horizons</option>
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <label style={{ fontSize: '13px', fontWeight: '600', color: '#475569' }}>Zodiac Sign:</label>
          <select
            value={selectedSign}
            onChange={(e) => setSelectedSign(e.target.value)}
            style={{
              padding: '8px 12px',
              borderRadius: '6px',
              border: '1px solid #CBD5E1',
              fontSize: '13px',
              color: '#1E293B',
              backgroundColor: '#FFFFFF',
            }}
          >
            <option value="all">All 12 Signs</option>
            <option value="aries">Mesha (Aries)</option>
            <option value="taurus">Vrishabha (Taurus)</option>
            <option value="gemini">Mithuna (Gemini)</option>
            <option value="cancer">Karka (Cancer)</option>
            <option value="leo">Simha (Leo)</option>
            <option value="virgo">Kanya (Virgo)</option>
            <option value="libra">Tula (Libra)</option>
            <option value="scorpio">Vrishchika (Scorpio)</option>
            <option value="sagittarius">Dhanu (Sagittarius)</option>
            <option value="capricorn">Makara (Capricorn)</option>
            <option value="aquarius">Kumbha (Aquarius)</option>
            <option value="pisces">Meena (Pisces)</option>
          </select>
        </div>

        <div style={{ marginLeft: 'auto', fontSize: '13px', color: '#64748B' }}>
          Showing <strong>{predictions.length}</strong> horoscope results
        </div>
      </div>

      {/* Predictions Grid */}
      {loading ? (
        <CardGridSkeleton count={6} />
      ) : predictions.length === 0 ? (
        <div
          style={{
            textAlign: 'center',
            padding: '60px 20px',
            backgroundColor: '#FFFFFF',
            borderRadius: '12px',
            border: '1px solid #E2E8F0',
          }}
        >
          <div style={{ fontSize: '36px', marginBottom: '12px' }}>✨</div>
          <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#1E293B', marginBottom: '6px' }}>
            No Predictions Cached for this Date
          </h3>
          <p style={{ fontSize: '13px', color: '#64748B', marginBottom: '16px' }}>
            Click 'Trigger Cron Now' to immediately generate and store Vedic predictions for all 12 signs.
          </p>
          <button
            onClick={handleManualTrigger}
            style={{
              padding: '9px 18px',
              backgroundColor: '#8B0D18',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '6px',
              fontWeight: '600',
              cursor: 'pointer',
            }}
          >
            Generate Today's Horoscopes
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(360px, 1fr))', gap: '18px' }}>
          {predictions.map((item) => (
            <div
              key={item._id || `${item.sign}_${item.date}_${item.dayOffset}`}
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                padding: '18px',
                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                display: 'flex',
                flexDirection: 'column',
              }}
            >
              {/* Card Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '12px' }}>
                <div>
                  <h3 style={{ fontSize: '16px', fontWeight: '700', color: '#1E293B', margin: '0 0 2px 0' }}>
                    {item.rashiName}
                  </h3>
                  <div style={{ fontSize: '12px', color: '#64748B' }}>
                    Date: {item.date} {item.dayOffset === 0 ? '(Today)' : item.dayOffset === 1 ? '(Tomorrow)' : '(Yesterday)'}
                  </div>
                </div>
                <div
                  style={{
                    backgroundColor: '#FEF3C7',
                    color: '#92400E',
                    fontSize: '11.5px',
                    fontWeight: '700',
                    padding: '3px 8px',
                    borderRadius: '6px',
                  }}
                >
                  Score: {item.scores?.overall || 85}%
                </div>
              </div>

              {/* Overview snippet */}
              <p
                style={{
                  fontSize: '12.5px',
                  color: '#475569',
                  lineHeight: '1.45',
                  marginBottom: '14px',
                  flex: 1,
                }}
              >
                {item.overview}
              </p>

              {/* Scores Strip */}
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(3, 1fr)',
                  gap: '8px',
                  backgroundColor: '#F8FAFC',
                  padding: '10px',
                  borderRadius: '8px',
                  marginBottom: '12px',
                  textAlign: 'center',
                }}
              >
                <div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Finance</div>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: getScoreColor(item.scores?.finance || 80) }}>
                    {item.scores?.finance || 80}%
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Love</div>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: getScoreColor(item.scores?.love || 80) }}>
                    {item.scores?.love || 80}%
                  </div>
                </div>
                <div>
                  <div style={{ fontSize: '11px', color: '#64748B' }}>Health</div>
                  <div style={{ fontSize: '13px', fontWeight: '700', color: getScoreColor(item.scores?.health || 85) }}>
                    {item.scores?.health || 85}%
                  </div>
                </div>
              </div>

              {/* Lucky Meta */}
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', color: '#64748B', marginBottom: '14px' }}>
                <div>Lucky No: <strong style={{ color: '#1E293B' }}>{item.luckyNumber}</strong></div>
                <div>Color: <strong style={{ color: '#1E293B' }}>{item.luckyColor}</strong></div>
              </div>

              {/* Action Button */}
              <button
                onClick={() => setSelectedDetail(item)}
                style={{
                  width: '100%',
                  padding: '8px',
                  backgroundColor: '#F1F5F9',
                  border: 'none',
                  borderRadius: '6px',
                  color: '#8B0D18',
                  fontSize: '12.5px',
                  fontWeight: '700',
                  cursor: 'pointer',
                }}
              >
                View Complete Prediction Details →
              </button>
            </div>
          ))}
        </div>
      )}
      </>
      )}

      {activeTab === 'user_rashifals' && (
        <div>
          <div
            style={{
              backgroundColor: '#FFFFFF',
              padding: '16px 20px',
              borderRadius: '12px',
              border: '1px solid #E2E8F0',
              marginBottom: '18px',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              gap: '14px',
              flexWrap: 'wrap',
            }}
          >
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="Search by devotee name, phone, userId, Moon Sign (Rashi), or city..."
              style={{
                flex: '1 1 300px',
                padding: '9px 14px',
                borderRadius: '8px',
                border: '1px solid #CBD5E1',
                fontSize: '13.5px',
                color: '#1E293B',
              }}
            />
            <DateFilterControl
              value={userDateFilter}
              onChange={setUserDateFilter}
              ariaLabel="Filter personal rashifal requests by date"
            />
            <div style={{ fontSize: '13px', color: '#64748B' }}>
              Showing <strong>{userRashifals.length}</strong> personal Rashifal generations
            </div>
          </div>

          {userRashifalsLoading ? (
            <TableSkeleton rows={6} columns={6} />
          ) : (
            <div
              style={{
                backgroundColor: '#FFFFFF',
                borderRadius: '12px',
                border: '1px solid #E2E8F0',
                overflowX: 'auto',
              }}
            >
              <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: '820px' }}>
                <thead>
                  <tr style={{ backgroundColor: '#F8FAFC', borderBottom: '1px solid #E2E8F0' }}>
                    {['Devotee', 'Birth Details', 'Moon Sign (Rashi)', 'Lucky Meta', 'Generated At', 'Actions'].map(
                      (col) => (
                        <th
                          key={col}
                          style={{
                            textAlign: 'left',
                            padding: '12px 14px',
                            fontSize: '12px',
                            fontWeight: 700,
                            color: '#475569',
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
                  {userRashifals.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ padding: '36px', textAlign: 'center', color: '#64748B' }}>
                      No personalized Rashifals generated yet.
                    </td>
                  </tr>
                ) : (
                  userRashifals.map((r) => (
                    <tr key={r._id} style={{ borderBottom: '1px solid #F1F5F9' }}>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ fontWeight: 700, color: '#1E293B', fontSize: '13.5px' }}>{r.name}</div>
                        {r.userPhone && <div style={{ fontSize: '12px', color: '#64748B' }}>{r.userPhone}</div>}
                        <div style={{ fontSize: '11px', color: '#94A3B8', fontFamily: 'monospace' }}>{r.userId}</div>
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: '12.5px', color: '#334155' }}>
                        <div>{r.dateOfBirth} • {r.birthTime || '10:30'} {r.birthPeriod || 'AM'}</div>
                        <div style={{ fontSize: '11.5px', color: '#64748B' }}>{r.birthPlace?.city || 'Varanasi'}</div>
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <span
                          style={{
                            padding: '4px 10px',
                            borderRadius: '14px',
                            backgroundColor: '#FEF3C7',
                            color: '#92400E',
                            fontWeight: 700,
                            fontSize: '12px',
                          }}
                        >
                          {r.rashi}
                        </span>
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: '12.5px', color: '#334155' }}>
                        #{r.luckyNumber ?? '—'} • {r.luckyColor || '—'}
                      </td>
                      <td style={{ padding: '12px 14px', fontSize: '12px', color: '#64748B' }}>
                        {r.createdAt ? new Date(r.createdAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '—'}
                      </td>
                      <td style={{ padding: '12px 14px' }}>
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <button
                            onClick={() => setSelectedUserRashifal(r)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '6px',
                              border: '1px solid #CBD5E1',
                              backgroundColor: '#F8FAFC',
                              color: '#8B0D18',
                              fontWeight: 600,
                              fontSize: '12px',
                            }}
                          >
                            Guidance
                          </button>
                          <button
                            onClick={() => setDeleteTargetUserRashifal(r)}
                            style={{
                              padding: '6px 10px',
                              borderRadius: '6px',
                              border: '1px solid #FECACA',
                              backgroundColor: '#FEF2F2',
                              color: '#B91C1C',
                              fontWeight: 600,
                              fontSize: '12px',
                            }}
                          >
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Personal Rashifal Guidance Modal */}
      {selectedUserRashifal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              maxWidth: '640px',
              width: '100%',
              maxHeight: '88vh',
              overflowY: 'auto',
              padding: '24px',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
              <div>
                <h2 style={{ margin: 0, fontSize: '19px', color: '#1E293B' }}>
                  {selectedUserRashifal.name} — {selectedUserRashifal.rashi}
                </h2>
                <div style={{ fontSize: '12px', color: '#64748B', marginTop: '4px' }}>
                  {selectedUserRashifal.dateOfBirth} • {selectedUserRashifal.birthPlace?.city}
                </div>
              </div>
              <button
                onClick={() => setSelectedUserRashifal(null)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: '1px solid #CBD5E1',
                  backgroundColor: '#FFFFFF',
                  fontWeight: 700,
                }}
              >
                Close
              </button>
            </div>
            {selectedUserRashifal.guidance?.overview && (
              <p style={{ fontSize: '13.5px', color: '#334155', lineHeight: 1.55 }}>
                <strong>Overview:</strong> {selectedUserRashifal.guidance.overview}
              </p>
            )}
            {selectedUserRashifal.guidance?.career && (
              <p style={{ fontSize: '13.5px', color: '#334155', lineHeight: 1.55 }}>
                <strong>Career:</strong> {selectedUserRashifal.guidance.career}
              </p>
            )}
            {selectedUserRashifal.guidance?.love && (
              <p style={{ fontSize: '13.5px', color: '#334155', lineHeight: 1.55 }}>
                <strong>Love:</strong> {selectedUserRashifal.guidance.love}
              </p>
            )}
            {selectedUserRashifal.guidance?.wellbeing && (
              <p style={{ fontSize: '13.5px', color: '#334155', lineHeight: 1.55 }}>
                <strong>Wellbeing:</strong> {selectedUserRashifal.guidance.wellbeing}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Custom Delete Modal for User Personal Rashifal */}
      {deleteTargetUserRashifal && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(15, 23, 42, 0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 10000,
            padding: '16px',
          }}
        >
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '12px', padding: '22px', maxWidth: '400px', width: '100%' }}>
            <h3 style={{ margin: '0 0 8px 0', color: '#1E293B', fontSize: '17px' }}>Delete Personal Rashifal?</h3>
            <p style={{ margin: '0 0 18px 0', color: '#475569', fontSize: '13px' }}>
              Delete personal horoscope record for <strong>{deleteTargetUserRashifal.name}</strong>?
            </p>
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button
                onClick={() => setDeleteTargetUserRashifal(null)}
                style={{ padding: '7px 14px', borderRadius: '6px', border: '1px solid #CBD5E1', backgroundColor: '#FFFFFF' }}
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmDeleteUserRashifal}
                style={{
                  padding: '7px 14px',
                  borderRadius: '6px',
                  border: 'none',
                  backgroundColor: '#B91C1C',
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

      {/* Detail Modal */}
      {selectedDetail && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.5)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: '20px',
          }}
        >
          <div
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: '14px',
              maxWidth: '640px',
              width: '100%',
              maxHeight: '90vh',
              overflowY: 'auto',
              padding: '24px',
              boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1)',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '18px' }}>
              <div>
                <h2 style={{ fontSize: '20px', fontWeight: '700', color: '#1E293B', margin: '0 0 4px 0' }}>
                  {selectedDetail.rashiName} Horoscope
                </h2>
                <div style={{ fontSize: '13px', color: '#64748B' }}>
                  Target Date: <strong>{selectedDetail.date}</strong> • Source: <strong>{selectedDetail.source}</strong>
                </div>
              </div>
              <button
                onClick={() => setSelectedDetail(null)}
                style={{
                  border: 'none',
                  background: 'transparent',
                  fontSize: '22px',
                  cursor: 'pointer',
                  color: '#64748B',
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ fontSize: '13px', color: '#64748B', margin: '0 0 6px 0', textTransform: 'uppercase' }}>Cosmic Overview</h4>
              <p style={{ fontSize: '14px', color: '#334155', lineHeight: '1.5', margin: 0, backgroundColor: '#F8FAFC', padding: '12px', borderRadius: '8px' }}>
                {selectedDetail.overview}
              </p>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px', marginBottom: '16px' }}>
              <div>
                <h4 style={{ fontSize: '13px', color: '#64748B', margin: '0 0 4px 0' }}>💼 Career & Finance</h4>
                <p style={{ fontSize: '13px', color: '#334155', margin: 0, lineHeight: '1.45' }}>
                  {selectedDetail.career}
                </p>
              </div>
              <div>
                <h4 style={{ fontSize: '13px', color: '#64748B', margin: '0 0 4px 0' }}>❤️ Love & Relationships</h4>
                <p style={{ fontSize: '13px', color: '#334155', margin: 0, lineHeight: '1.45' }}>
                  {selectedDetail.love}
                </p>
              </div>
            </div>

            <div style={{ marginBottom: '16px' }}>
              <h4 style={{ fontSize: '13px', color: '#64748B', margin: '0 0 4px 0' }}>🌿 Health & Vitality</h4>
              <p style={{ fontSize: '13px', color: '#334155', margin: 0, lineHeight: '1.45' }}>
                {selectedDetail.health}
              </p>
            </div>

            <div style={{ backgroundColor: '#FFFBEB', border: '1px solid #FDE68A', padding: '14px', borderRadius: '8px', marginBottom: '16px' }}>
              <h4 style={{ fontSize: '13px', color: '#92400E', margin: '0 0 4px 0' }}>💡 Tip of the Day</h4>
              <p style={{ fontSize: '13.5px', color: '#78350F', margin: 0, lineHeight: '1.45' }}>
                {selectedDetail.tipOfTheDay}
              </p>
            </div>

            {selectedDetail.mantra && (
              <div style={{ backgroundColor: '#FDF2F8', border: '1px solid #FBCFE8', padding: '14px', borderRadius: '8px' }}>
                <h4 style={{ fontSize: '13px', color: '#9D174D', margin: '0 0 4px 0' }}>🕉️ Sacred Vedic Mantra & Remedy</h4>
                <p style={{ fontSize: '13.5px', color: '#831843', margin: 0, fontWeight: '600' }}>
                  {selectedDetail.mantra}
                </p>
                {selectedDetail.remedy && (
                  <p style={{ fontSize: '12.5px', color: '#9D174D', marginTop: '6px', marginBottom: 0 }}>
                    {selectedDetail.remedy}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminRashifalCronView;

