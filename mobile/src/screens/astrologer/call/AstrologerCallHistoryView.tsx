import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  StatusBar,
  Modal,
  TextInput,
  Image,
  RefreshControl,
  Animated,
  Easing,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useResponsive } from '../../../theme/useResponsive';
import { typography } from '../../../theme/typography';
import {
  fetchAstrologerConsultationsApi,
  getCallSessionApi,
} from '../../../api/apiClient';
import { resolveRemoteAvatarUrl } from '../../../utils/astrologerImageUtils';
import { useSSE } from '../../../utils/useSSE';
import {
  AstrologerCallHistorySkeleton,
  DevoteeVedicDetailsSkeleton,
} from '../../user/common/Skeleton';

export interface AstrologerCallHistoryViewProps {
  channel: 'audio' | 'video';
  onBackPress: () => void;
  sessionId?: string;
  devoteeName?: string;
  ratePerMin?: number;
  currentLanguage?: string;
  astrologerData?: any;
}

export interface CallSessionRecord {
  id: string;
  devoteeName: string;
  devoteeAvatar?: string;
  dateStr: string;
  durationSeconds: number;
  totalMinutes: number;
  ratePerMin: number;
  totalBilled: number;
  status: 'completed' | 'missed';
  statusLabel: string;
  topic: string;
  kundliSummary: {
    rashi: string;
    nakshatra: string;
    lagna: string;
    dob: string;
    tob: string;
    pob: string;
  };
  notes: string;
  sortTime: number;
}

const DEFAULT_KUNDLI = {
  rashi: 'Not provided',
  nakshatra: 'Not provided',
  lagna: 'Not provided',
  dob: 'Not provided',
  tob: '',
  pob: 'Not provided',
};

const REAL_CALL_EVENTS = new Set([
  'call_ended',
  'call_auto_ended',
  'call_rejected',
  'call_accepted',
  'incoming_call',
  'call_cancelled',
]);

function formatCallDateTime(isoOrDate?: string | Date): string {
  if (!isoOrDate) return 'Recent';
  const d = new Date(isoOrDate);
  if (Number.isNaN(d.getTime())) return 'Recent';
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

function buildBirthTimeStr(details: any, kundli: any): string {
  const time = kundli?.birthTime || details?.birthTime || '';
  const period = kundli?.birthPeriod || details?.birthPeriod || '';
  if (!time) return '';
  return period ? `${time} ${period}`.trim() : String(time);
}

function formatBirthPlace(place: any): string {
  if (!place) return 'Not provided';
  if (typeof place === 'string') return place || 'Not provided';
  const parts = [place.city, place.state, place.country].filter(Boolean);
  return parts.length > 0 ? parts.join(', ') : 'Not provided';
}

export const AstrologerCallHistoryView: React.FC<AstrologerCallHistoryViewProps> = ({
  channel,
  onBackPress,
  ratePerMin = channel === 'video' ? 50 : 35,
  astrologerData,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, rawHeight } = useResponsive();
  const isVideo = channel === 'video';
  const sheetSlideAnim = useRef(new Animated.Value(rawHeight)).current;

  const astrologerKey = String(
    astrologerData?._id ||
      astrologerData?.email ||
      astrologerData?.displayName ||
      astrologerData?.name ||
      ''
  ).trim();
  const sseRecipientId = String(astrologerData?._id || astrologerData?.email || '').trim();
  const cacheKey = `@rudhvi_astrologer_${channel}_history_${astrologerKey || 'default'}`;

  const { latestMessage } = useSSE(sseRecipientId);

  const [activeTab, setActiveTab] = useState<'all' | 'completed' | 'missed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [sessionRecords, setSessionRecords] = useState<CallSessionRecord[]>([]);
  const [selectedRecord, setSelectedRecord] = useState<CallSessionRecord | null>(null);
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  const defaultRate = isVideo
    ? Number(astrologerData?.pricing?.videoRate) || ratePerMin || 50
    : Number(astrologerData?.pricing?.callRate) || ratePerMin || 35;

  const mapSessionToRecord = useCallback(
    (s: any): CallSessionRecord => {
      const isCompleted = s.status === 'completed';
      const connectedMs =
        s.connectedAt && s.endedAt
          ? Math.max(0, new Date(s.endedAt).getTime() - new Date(s.connectedAt).getTime())
          : 0;
      const billedMins = Number(s.totalMinutes || 0);
      const computedSeconds = isCompleted
        ? connectedMs > 0
          ? Math.round(connectedMs / 1000)
          : billedMins * 60
        : 0;

      const resolvedStatus: 'completed' | 'missed' = isCompleted ? 'completed' : 'missed';
      let statusLabel = 'Completed';
      if (!isCompleted) {
        if (s.callEndedReason === 'astrologer_declined') statusLabel = 'Declined';
        else if (s.status === 'cancelled') statusLabel = 'Cancelled';
        else statusLabel = 'Missed';
      }

      const timeRef = s.endedAt || s.connectedAt || s.startedAt || s.createdAt;
      const sortRef = s.updatedAt || timeRef;

      let defaultNote = `${isVideo ? 'Video' : 'Audio'} consultation concluded and settled.`;
      if (!isCompleted) {
        defaultNote =
          s.rejectionReason ||
          (s.callEndedReason === 'missed_timeout'
            ? 'Call was not answered before timeout.'
            : 'Call ended before connecting.');
      } else if (s.callEndedReason === 'insufficient_balance') {
        defaultNote = 'Call concluded after devotee wallet balance was depleted.';
      }

      return {
        id: String(s.consultationId || s._id || ''),
        devoteeName: s.userName || 'Devotee',
        devoteeAvatar: s.userAvatar || '',
        dateStr: formatCallDateTime(timeRef),
        durationSeconds: computedSeconds,
        totalMinutes: isCompleted ? Math.max(billedMins, computedSeconds > 0 ? Math.ceil(computedSeconds / 60) : 0) : 0,
        ratePerMin: Number(s.ratePerMin || defaultRate),
        totalBilled: isCompleted ? Number(s.totalBilled ?? 0) : 0,
        status: resolvedStatus,
        statusLabel,
        topic: s.topic || (isVideo ? 'Vedic Video Consultation' : 'Vedic Audio Consultation'),
        kundliSummary: { ...DEFAULT_KUNDLI },
        notes: defaultNote,
        sortTime: sortRef ? new Date(sortRef).getTime() : 0,
      };
    },
    [defaultRate, isVideo]
  );

  const loadCallHistory = useCallback(
    async (showSpinner: boolean = false) => {
      try {
        if (showSpinner) setIsLoading(true);
        if (!astrologerKey) {
          setSessionRecords([]);
          return;
        }

        const res = await fetchAstrologerConsultationsApi(astrologerKey).catch(() => null);
        if (res?.data && Array.isArray(res.data)) {
          const archivedStatuses = new Set(['completed', 'rejected', 'cancelled']);
          const mapped = res.data
            .filter(
              (item: any) =>
                item?.channel === channel && archivedStatuses.has(String(item?.status || ''))
            )
            .map(mapSessionToRecord)
            .sort((a: CallSessionRecord, b: CallSessionRecord) => b.sortTime - a.sortTime);

          setSessionRecords(mapped);
          await AsyncStorage.setItem(cacheKey, JSON.stringify(mapped)).catch(() => {});
        }
      } catch (err) {
        console.warn(`Failed loading ${channel} call history:`, err);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [astrologerKey, cacheKey, channel, mapSessionToRecord]
  );

  // Restore cached history first, then fetch latest live records from backend
  useEffect(() => {
    let isMounted = true;
    AsyncStorage.getItem(cacheKey)
      .then((raw) => {
        if (!raw || !isMounted) return;
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setSessionRecords(parsed);
        } catch {}
      })
      .finally(() => {
        if (isMounted) loadCallHistory(true);
      });

    return () => {
      isMounted = false;
    };
  }, [cacheKey, loadCallHistory]);

  // Auto-refresh whenever SSE receives a call status event
  useEffect(() => {
    if (latestMessage?.type && REAL_CALL_EVENTS.has(String(latestMessage.type))) {
      loadCallHistory(false);
    }
  }, [latestMessage, loadCallHistory]);

  const handleOpenRecord = async (record: CallSessionRecord) => {
    sheetSlideAnim.setValue(rawHeight);
    setSelectedRecord(record);
    Animated.timing(sheetSlideAnim, {
      toValue: 0,
      duration: 240,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    if (!record.id) return;
    setIsLoadingDetails(true);
    try {
      const res = await getCallSessionApi(record.id);
      const details = res?.data?.devoteeDetails || res?.data?.session?.devoteeDetails;
      const kundli = res?.data?.devoteeKundli || res?.data?.session?.devoteeKundli;
      if (details || kundli) {
        const enrichedKundli = {
          rashi: kundli?.rashi || details?.rashi || 'Not provided',
          nakshatra: kundli?.nakshatra || details?.nakshatra || 'Not provided',
          lagna: kundli?.lagna || details?.lagna || 'Not provided',
          dob: kundli?.dateOfBirth || details?.dateOfBirth || 'Not provided',
          tob: buildBirthTimeStr(details, kundli),
          pob: formatBirthPlace(kundli?.birthPlace || details?.birthPlace),
        };
        setSelectedRecord((prev) =>
          prev && prev.id === record.id
            ? {
                ...prev,
                devoteeName: details?.fullName || prev.devoteeName,
                devoteeAvatar: details?.avatarUrl || prev.devoteeAvatar,
                kundliSummary: enrichedKundli,
              }
            : prev
        );
      }
    } catch {}
    finally {
      setIsLoadingDetails(false);
    }
  };

  const totalCalls = sessionRecords.length;
  const completedCalls = sessionRecords.filter((s) => s.status === 'completed');
  const totalBilledMinutes = completedCalls.reduce(
    (acc, s) => acc + (s.totalMinutes || Math.ceil(s.durationSeconds / 60)),
    0
  );
  const totalDakshina = completedCalls.reduce((acc, s) => acc + s.totalBilled, 0);

  const filteredRecords = sessionRecords.filter((record) => {
    if (activeTab === 'completed' && record.status !== 'completed') return false;
    if (activeTab === 'missed' && record.status !== 'missed') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      return (
        record.devoteeName.toLowerCase().includes(q) ||
        record.id.toLowerCase().includes(q) ||
        record.topic.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const formatDuration = (seconds: number, fallbackMins: number = 0) => {
    if (seconds <= 0) {
      return fallbackMins > 0 ? `${fallbackMins}m` : '0s';
    }
    if (seconds < 60) return `${seconds}s`;
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m${s > 0 ? ` ${s}s` : ''}`;
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View style={[styles.header, { paddingHorizontal: scaleWidth(16), paddingVertical: scaleHeight(12) }]}>
        <TouchableOpacity
          onPress={onBackPress}
          style={[styles.backBtn, { width: scaleWidth(38), height: scaleWidth(38), borderRadius: scaleWidth(19) }]}
          activeOpacity={0.7}
        >
          <Ionicons name="arrow-back" size={scaleFont(20)} color="#800000" />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: scaleWidth(12) }}>
          <Text style={[styles.headerTitle, { fontSize: scaleFont(17) }]}>
            {isVideo ? 'Video Call History' : 'Audio Call History'}
          </Text>
          <Text style={[styles.headerSubtitle, { fontSize: scaleFont(11.5) }]}>
            {isVideo
              ? 'Past video consultations & billed Dakshina logs'
              : 'Past audio consultations & billed Dakshina logs'}
          </Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={{ paddingHorizontal: scaleWidth(16), paddingBottom: insets.bottom + scaleHeight(30) }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => {
              setIsRefreshing(true);
              loadCallHistory(false);
            }}
            colors={['#800000']}
            tintColor="#800000"
          />
        }
      >
        {isLoading && sessionRecords.length === 0 ? (
          <AstrologerCallHistorySkeleton />
        ) : (
          <>
        {/* KPI Metrics Summary Strip */}
        <View style={[styles.metricsStrip, { marginVertical: scaleHeight(12) }]}>
          <View style={[styles.metricCard, { padding: scaleWidth(12), borderRadius: scaleWidth(10) }]}>
            <Text style={[styles.metricLabel, { fontSize: scaleFont(9) }]} numberOfLines={1} adjustsFontSizeToFit>
              {isVideo ? 'TOTAL SESSIONS' : 'TOTAL CALLS'}
            </Text>
            <Text style={[styles.metricValue, { fontSize: scaleFont(17) }]}>{totalCalls}</Text>
          </View>
          <View style={[styles.metricCard, { padding: scaleWidth(12), borderRadius: scaleWidth(10) }]}>
            <Text style={[styles.metricLabel, { fontSize: scaleFont(9) }]} numberOfLines={1} adjustsFontSizeToFit>
              BILLED MINUTES
            </Text>
            <Text style={[styles.metricValue, { fontSize: scaleFont(17) }]}>{totalBilledMinutes}m</Text>
          </View>
          <View style={[styles.metricCard, { padding: scaleWidth(12), borderRadius: scaleWidth(10) }]}>
            <Text style={[styles.metricLabel, { fontSize: scaleFont(9) }]} numberOfLines={1} adjustsFontSizeToFit>
              DAKSHINA
            </Text>
            <Text style={[styles.metricValue, { fontSize: scaleFont(17), color: '#15803D' }]}>
              ₹{totalDakshina.toLocaleString('en-IN')}
            </Text>
          </View>
        </View>

        {/* Search Bar */}
        <View
          style={[
            styles.searchContainer,
            {
              paddingHorizontal: scaleWidth(12),
              paddingVertical: scaleHeight(8),
              borderRadius: scaleWidth(8),
              marginBottom: scaleHeight(12),
            },
          ]}
        >
          <Ionicons name="search-outline" size={scaleFont(16)} color="#64748B" style={{ marginRight: scaleWidth(8) }} />
          <TextInput
            placeholder="Search by devotee name or session ID..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
            style={[styles.searchInput, { fontSize: scaleFont(13) }]}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')}>
              <Ionicons name="close-circle" size={scaleFont(16)} color="#94A3B8" />
            </TouchableOpacity>
          )}
        </View>

        {/* Filter Tabs */}
        <View style={[styles.tabRow, { marginBottom: scaleHeight(14) }]}>
          <TouchableOpacity
            style={[styles.filterChip, activeTab === 'all' && styles.filterChipActive]}
            onPress={() => setActiveTab('all')}
            activeOpacity={0.7}
          >
            <Text style={[styles.filterChipText, activeTab === 'all' && styles.filterChipTextActive, { fontSize: scaleFont(12) }]}>
              All ({sessionRecords.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, activeTab === 'completed' && styles.filterChipActive]}
            onPress={() => setActiveTab('completed')}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.filterChipText,
                activeTab === 'completed' && styles.filterChipTextActive,
                { fontSize: scaleFont(12) },
              ]}
            >
              Completed ({completedCalls.length})
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.filterChip, activeTab === 'missed' && styles.filterChipActive]}
            onPress={() => setActiveTab('missed')}
            activeOpacity={0.7}
          >
            <Text
              style={[
                styles.filterChipText,
                activeTab === 'missed' && styles.filterChipTextActive,
                { fontSize: scaleFont(12) },
              ]}
            >
              Missed ({sessionRecords.length - completedCalls.length})
            </Text>
          </TouchableOpacity>
        </View>

        {/* Sessions List */}
        {filteredRecords.length === 0 ? (
          <View style={[styles.emptyBox, { padding: scaleWidth(28), borderRadius: scaleWidth(12) }]}>
            <Ionicons
              name={isVideo ? 'videocam-outline' : 'call-outline'}
              size={scaleFont(32)}
              color="#94A3B8"
              style={{ marginBottom: scaleHeight(8) }}
            />
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(15) }]}>
              {isVideo ? 'No video consultation records' : 'No audio consultation records'}
            </Text>
            <Text style={[styles.emptySub, { fontSize: scaleFont(12) }]}>
              {isVideo
                ? 'Completed and missed video consultations will be archived here.'
                : 'Completed and missed audio calls will be archived in this history log.'}
            </Text>
          </View>
        ) : (
          filteredRecords.map((record) => {
            const avatarSrc = resolveRemoteAvatarUrl(record.devoteeAvatar);
            return (
              <TouchableOpacity
                key={record.id}
                style={[styles.sessionCard, { padding: scaleWidth(14), borderRadius: scaleWidth(10), marginBottom: scaleHeight(10) }]}
                onPress={() => handleOpenRecord(record)}
                activeOpacity={0.8}
              >
                {/* Card Header Row */}
                <View style={styles.cardHeaderRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <View
                      style={[
                        styles.avatarCircle,
                        {
                          width: scaleWidth(38),
                          height: scaleWidth(38),
                          borderRadius: scaleWidth(19),
                          marginRight: scaleWidth(10),
                          overflow: 'hidden',
                        },
                      ]}
                    >
                      {avatarSrc ? (
                        <Image
                          source={avatarSrc}
                          style={{ width: '100%', height: '100%' }}
                          resizeMode="cover"
                        />
                      ) : (
                        <Text style={[styles.avatarInitial, { fontSize: scaleFont(15) }]}>
                          {record.devoteeName.charAt(0).toUpperCase()}
                        </Text>
                      )}
                    </View>
                    <View style={{ flex: 1, marginRight: scaleWidth(8) }}>
                      <Text style={[styles.devoteeName, { fontSize: scaleFont(14.5) }]} numberOfLines={1}>
                        {record.devoteeName}
                      </Text>
                      <Text style={[styles.sessionIdText, { fontSize: scaleFont(11.5) }]} numberOfLines={1}>
                        {record.dateStr} • {record.id}
                      </Text>
                    </View>
                  </View>

                  {/* Status Badge */}
                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: record.status === 'completed' ? '#F0FDF4' : '#FEF2F2',
                        borderColor: record.status === 'completed' ? '#BBF7D0' : '#FECACA',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusBadgeText,
                        {
                          color: record.status === 'completed' ? '#15803D' : '#DC2626',
                          fontSize: scaleFont(11),
                        },
                      ]}
                    >
                      {record.statusLabel}
                    </Text>
                  </View>
                </View>

                {/* Consultation Topic */}
                {record.topic && !record.topic.toLowerCase().includes('general janam kundli') && (
                  <View style={[styles.topicContainer, { marginTop: scaleHeight(8) }]}>
                    <Text style={[styles.topicText, { fontSize: scaleFont(12) }]} numberOfLines={1}>
                      📌 {record.topic}
                    </Text>
                  </View>
                )}

                {/* Metrics Row (Duration, Rate, Dakshina) */}
                <View style={[styles.cardDivider, { marginVertical: scaleHeight(10) }]} />
                <View style={styles.cardFooterRow}>
                  <View style={styles.footerCol}>
                    <Text style={[styles.footerLabel, { fontSize: scaleFont(10.5) }]}>DURATION</Text>
                    <Text style={[styles.footerValue, { fontSize: scaleFont(12.5) }]}>
                      {formatDuration(record.durationSeconds, record.totalMinutes)}
                    </Text>
                  </View>
                  <View style={styles.footerCol}>
                    <Text style={[styles.footerLabel, { fontSize: scaleFont(10.5) }]}>RATE</Text>
                    <Text style={[styles.footerValue, { fontSize: scaleFont(12.5) }]}>
                      ₹{record.ratePerMin}/min
                    </Text>
                  </View>
                  <View style={styles.footerCol}>
                    <Text style={[styles.footerLabel, { fontSize: scaleFont(10.5) }]}>DAKSHINA</Text>
                    <Text
                      style={[
                        styles.footerValue,
                        {
                          fontSize: scaleFont(13),
                          color: record.status === 'completed' ? '#15803D' : '#64748B',
                          fontWeight: '700',
                        },
                      ]}
                    >
                      {record.status === 'completed' ? `₹${record.totalBilled}` : '₹0'}
                    </Text>
                  </View>
                  <View style={{ alignItems: 'flex-end', justifyContent: 'center' }}>
                    <View style={styles.detailsBtn}>
                      <Text style={[styles.detailsBtnText, { fontSize: scaleFont(11) }]}>Details →</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            );
          })
        )}
          </>
        )}
      </ScrollView>

      {/* Session Details Modal (NO Reconnection Option) */}
      <Modal
        visible={!!selectedRecord}
        transparent
        animationType="fade"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setSelectedRecord(null)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setSelectedRecord(null)}
          />
          <Animated.View
            style={[
              styles.modalCard,
              {
                paddingHorizontal: scaleWidth(20),
                paddingTop: scaleHeight(18),
                paddingBottom: Math.max(insets.bottom, scaleHeight(16)) + scaleHeight(4),
                maxHeight: '85%',
                transform: [{ translateY: sheetSlideAnim }],
              },
            ]}
          >
            {/* Modal Header */}
            <View style={styles.modalHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { fontSize: scaleFont(16.5) }]}>
                  {isVideo ? 'Video Consultation Summary' : 'Consultation Summary'}
                </Text>
                <Text style={[styles.modalSubtitle, { fontSize: scaleFont(12) }]} numberOfLines={1}>
                  {selectedRecord?.dateStr} • {selectedRecord?.id}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setSelectedRecord(null)}
                style={[styles.closeModalBtn, { width: scaleWidth(32), height: scaleWidth(32) }]}
              >
                <Ionicons name="close" size={scaleFont(18)} color="#475569" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: scaleHeight(12) }}>
              {/* Archived Status Warning Notice: Strictly No Reconnection */}
              <View
                style={[
                  styles.archivedBanner,
                  { padding: scaleWidth(10), borderRadius: scaleWidth(8), marginBottom: scaleHeight(14) },
                ]}
              >
                <Ionicons name="shield-checkmark" size={scaleFont(16)} color="#15803D" style={{ marginRight: 6 }} />
                <Text style={[styles.archivedBannerText, { fontSize: scaleFont(11.5) }]}>
                  Session Concluded & Settled • Reconnection is disabled for historical logs.
                </Text>
              </View>

              {/* Devotee Vedic Kundli Details */}
              <Text style={[styles.sectionTitle, { fontSize: scaleFont(13.5), marginBottom: scaleHeight(8) }]}>
                Devotee Vedic Profile
              </Text>
              {isLoadingDetails ? (
                <DevoteeVedicDetailsSkeleton />
              ) : (
              <View style={[styles.infoGrid, { padding: scaleWidth(12), borderRadius: scaleWidth(8), marginBottom: scaleHeight(14) }]}>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Devotee Name:</Text>
                  <Text style={styles.infoVal}>{selectedRecord?.devoteeName}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Rashi (Moon Sign):</Text>
                  <Text style={styles.infoVal}>{selectedRecord?.kundliSummary.rashi}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Nakshatra:</Text>
                  <Text style={styles.infoVal}>{selectedRecord?.kundliSummary.nakshatra}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Lagna (Ascendant):</Text>
                  <Text style={styles.infoVal}>{selectedRecord?.kundliSummary.lagna}</Text>
                </View>
                <View style={styles.infoRow}>
                  <Text style={styles.infoLabel}>Date & Time of Birth:</Text>
                  <Text style={styles.infoVal}>
                    {selectedRecord?.kundliSummary.tob
                      ? `${selectedRecord.kundliSummary.dob} at ${selectedRecord.kundliSummary.tob}`
                      : selectedRecord?.kundliSummary.dob}
                  </Text>
                </View>
                <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.infoLabel}>Place of Birth:</Text>
                  <Text style={styles.infoVal}>{selectedRecord?.kundliSummary.pob}</Text>
                </View>
              </View>
              )}

              {/* Consultation Notes */}
              <Text style={[styles.sectionTitle, { fontSize: scaleFont(13.5), marginBottom: scaleHeight(8) }]}>
                Astrologer's Consultation Notes
              </Text>
              <View style={[styles.notesCard, { padding: scaleWidth(12), borderRadius: scaleWidth(8), marginBottom: scaleHeight(14) }]}>
                <Text style={[styles.notesText, { fontSize: scaleFont(12.5) }]}>
                  {selectedRecord?.notes || 'No consultation notes recorded.'}
                </Text>
              </View>

              {/* Financial Settlement Breakdown */}
              <Text style={[styles.sectionTitle, { fontSize: scaleFont(13.5), marginBottom: scaleHeight(8) }]}>
                Dakshina Billing Breakdown
              </Text>
              <View style={[styles.billingCard, { padding: scaleWidth(12), borderRadius: scaleWidth(8), marginBottom: scaleHeight(20) }]}>
                <View style={styles.billingRow}>
                  <Text style={styles.billingLabel}>Duration Billed:</Text>
                  <Text style={styles.billingValue}>
                    {formatDuration(selectedRecord?.durationSeconds || 0, selectedRecord?.totalMinutes || 0)}
                  </Text>
                </View>
                <View style={styles.billingRow}>
                  <Text style={styles.billingLabel}>
                    {isVideo ? 'Video Dakshina Rate:' : 'Call Dakshina Rate:'}
                  </Text>
                  <Text style={styles.billingValue}>₹{selectedRecord?.ratePerMin}/min</Text>
                </View>
                <View style={[styles.billingRow, { borderBottomWidth: 0, paddingTop: scaleHeight(6) }]}>
                  <Text style={[styles.billingLabel, { fontWeight: '700', color: '#1E293B' }]}>
                    Net Credited Dakshina:
                  </Text>
                  <Text style={[styles.billingValue, { fontWeight: '700', color: '#15803D', fontSize: scaleFont(14) }]}>
                    ₹{selectedRecord?.totalBilled}
                  </Text>
                </View>
              </View>
            </ScrollView>

            {/* Close Button Only - No Reconnect */}
            <TouchableOpacity
              style={[styles.closeFullBtn, { borderRadius: scaleWidth(8), paddingVertical: scaleHeight(12) }]}
              onPress={() => setSelectedRecord(null)}
              activeOpacity={0.8}
            >
              <Text style={[styles.closeFullBtnText, { fontSize: scaleFont(14) }]}>Close Record</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  backBtn: {
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  headerTitle: {
    fontFamily: typography.serifBold,
    color: '#800000',
  },
  headerSubtitle: {
    color: '#64748B',
    marginTop: 1,
  },
  scrollArea: {
    flex: 1,
  },
  metricsStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  metricCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  metricLabel: {
    color: '#64748B',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  metricValue: {
    fontWeight: '700',
    color: '#1E293B',
    marginTop: 3,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  searchInput: {
    flex: 1,
    color: '#1E293B',
    paddingVertical: 0,
  },
  tabRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
  },
  filterChipActive: {
    backgroundColor: '#800000',
    borderColor: '#800000',
  },
  filterChipText: {
    fontWeight: '600',
    color: '#475569',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  emptyBox: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginTop: 20,
  },
  emptyTitle: {
    fontWeight: '700',
    color: '#1E293B',
  },
  emptySub: {
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
  },
  sessionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  avatarCircle: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FDBA74',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitial: {
    fontWeight: '700',
    color: '#800000',
  },
  devoteeName: {
    fontWeight: '700',
    color: '#1E293B',
  },
  sessionIdText: {
    color: '#64748B',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
  },
  statusBadgeText: {
    fontWeight: '700',
  },
  topicContainer: {
    backgroundColor: '#F8FAFC',
    paddingHorizontal: 8,
    paddingVertical: 5,
    borderRadius: 6,
  },
  topicText: {
    color: '#334155',
    fontWeight: '500',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F1F5F9',
  },
  cardFooterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerCol: {
    flex: 1,
  },
  footerLabel: {
    color: '#94A3B8',
    fontWeight: '600',
  },
  footerValue: {
    fontWeight: '600',
    color: '#1E293B',
    marginTop: 2,
  },
  detailsBtn: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  detailsBtnText: {
    fontWeight: '700',
    color: '#800000',
  },
  modalBackdrop: {
    flex: 1,
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(0,0,0,0.55)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    paddingBottom: 10,
  },
  modalTitle: {
    fontFamily: typography.serifBold,
    color: '#800000',
  },
  modalSubtitle: {
    color: '#64748B',
    marginTop: 2,
  },
  closeModalBtn: {
    borderRadius: 16,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  archivedBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  archivedBannerText: {
    color: '#15803D',
    fontWeight: '600',
    flex: 1,
  },
  sectionTitle: {
    fontWeight: '700',
    color: '#1E293B',
  },
  infoGrid: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  infoLabel: {
    fontSize: 12,
    color: '#64748B',
    fontWeight: '500',
  },
  infoVal: {
    fontSize: 12,
    color: '#1E293B',
    fontWeight: '600',
  },
  notesCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  notesText: {
    color: '#92400E',
    lineHeight: 18,
  },
  billingCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  billingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 5,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  billingLabel: {
    fontSize: 12,
    color: '#64748B',
  },
  billingValue: {
    fontSize: 12.5,
    fontWeight: '600',
    color: '#1E293B',
  },
  closeFullBtn: {
    backgroundColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeFullBtnText: {
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default AstrologerCallHistoryView;

