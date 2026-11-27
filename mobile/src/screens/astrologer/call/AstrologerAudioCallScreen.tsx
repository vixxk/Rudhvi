import React, { useState, useEffect } from 'react';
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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useResponsive } from '../../../theme/useResponsive';
import { getAstrologerPortalTranslation } from '../../../i18n/astrologerPortalTranslations';

export interface AstrologerAudioCallScreenProps {
  onBackPress: () => void;
  sessionId?: string;
  devoteeName?: string;
  ratePerMin?: number;
  currentLanguage?: string;
  astrologerData?: any;
}

interface AudioSessionRecord {
  id: string;
  devoteeName: string;
  devoteeAvatar?: string;
  dateStr: string;
  durationSeconds: number;
  ratePerMin: number;
  totalBilled: number;
  status: 'completed' | 'missed';
  topic: string;
  kundliSummary: {
    rashi: string;
    nakshatra: string;
    lagna: string;
    dob: string;
    tob: string;
    pob: string;
  };
  remedies: {
    gemstone?: string;
    rudraksha?: string;
    mantra?: string;
    puja?: string;
  };
  notes: string;
}

export const AstrologerAudioCallScreen: React.FC<AstrologerAudioCallScreenProps> = ({
  onBackPress,
  sessionId,
  devoteeName,
  ratePerMin = 35,
  currentLanguage = 'English',
  astrologerData,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();
  const strings = getAstrologerPortalTranslation(currentLanguage);

  const [activeTab, setActiveTab] = useState<'all' | 'completed' | 'missed'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<AudioSessionRecord | null>(null);
  const [sessionRecords, setSessionRecords] = useState<AudioSessionRecord[]>(() => {
    if (sessionId && devoteeName) {
      return [
        {
          id: sessionId,
          devoteeName: devoteeName,
          dateStr: 'Recent Consultation',
          durationSeconds: 600,
          ratePerMin: Number(astrologerData?.pricing?.callRate) || ratePerMin || 35,
          totalBilled: (Number(astrologerData?.pricing?.callRate) || ratePerMin || 35) * 10,
          status: 'completed',
          topic: 'Vedic Audio Consultation',
          kundliSummary: {
            rashi: 'Mesh (Aries)',
            nakshatra: 'Ashwini',
            lagna: 'Vrishabha',
            dob: '14 May 1994',
            tob: '06:45 AM',
            pob: 'Varanasi, UP',
          },
          remedies: {
            gemstone: 'Yellow Sapphire',
            mantra: 'Om Namah Shivaya',
            puja: 'Navagraha Shanti Puja',
          },
          notes: 'Audio consultation concluded and archived.',
        },
      ];
    }
    return [];
  });

  useEffect(() => {
    AsyncStorage.getItem('@rudhvi_astrologer_audio_history').then((raw) => {
      if (raw) {
        try {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSessionRecords(parsed);
          }
        } catch {}
      }
    });
  }, []);

  const totalCalls = sessionRecords.length;
  const completedCalls = sessionRecords.filter((s) => s.status === 'completed');
  const totalBilledMinutes = Math.round(
    completedCalls.reduce((acc, s) => acc + s.durationSeconds, 0) / 60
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

  const formatDuration = (seconds: number) => {
    if (seconds <= 0) return '0 min';
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}m ${s > 0 ? `${s}s` : ''}`;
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
            Audio Call History
          </Text>
          <Text style={[styles.headerSubtitle, { fontSize: scaleFont(11.5) }]}>
            Past audio consultations & billed Dakshina logs
          </Text>
        </View>
        <View style={styles.audioBadge}>
          <Ionicons name="call" size={scaleFont(13)} color="#800000" style={{ marginRight: 4 }} />
          <Text style={[styles.audioBadgeText, { fontSize: scaleFont(11.5) }]}>Audio Logs</Text>
        </View>
      </View>

      <ScrollView
        style={styles.scrollArea}
        contentContainerStyle={{ paddingHorizontal: scaleWidth(16), paddingBottom: insets.bottom + scaleHeight(30) }}
        showsVerticalScrollIndicator={false}
      >
        {/* KPI Metrics Summary Strip */}
        <View style={[styles.metricsStrip, { marginVertical: scaleHeight(12) }]}>
          <View style={[styles.metricCard, { padding: scaleWidth(10), borderRadius: scaleWidth(10) }]}>
            <Text style={[styles.metricLabel, { fontSize: scaleFont(9) }]} numberOfLines={1} adjustsFontSizeToFit>TOTAL CALLS</Text>
            <Text style={[styles.metricValue, { fontSize: scaleFont(17) }]}>{totalCalls}</Text>
            <Text style={[styles.metricSub, { fontSize: scaleFont(10) }]} numberOfLines={1}>Voice sessions</Text>
          </View>
          <View style={[styles.metricCard, { padding: scaleWidth(10), borderRadius: scaleWidth(10) }]}>
            <Text style={[styles.metricLabel, { fontSize: scaleFont(9) }]} numberOfLines={1} adjustsFontSizeToFit>BILLED MINUTES</Text>
            <Text style={[styles.metricValue, { fontSize: scaleFont(17) }]}>{totalBilledMinutes}m</Text>
            <Text style={[styles.metricSub, { fontSize: scaleFont(10) }]} numberOfLines={1}>Low latency RTC</Text>
          </View>
          <View style={[styles.metricCard, { padding: scaleWidth(10), borderRadius: scaleWidth(10) }]}>
            <Text style={[styles.metricLabel, { fontSize: scaleFont(9) }]} numberOfLines={1} adjustsFontSizeToFit>DAKSHINA</Text>
            <Text style={[styles.metricValue, { fontSize: scaleFont(17), color: '#15803D' }]}>
              ₹{totalDakshina.toLocaleString('en-IN')}
            </Text>
            <Text style={[styles.metricSub, { fontSize: scaleFont(10) }]} numberOfLines={1}>Credited to wallet</Text>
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
            <Ionicons name="call-outline" size={scaleFont(32)} color="#94A3B8" style={{ marginBottom: scaleHeight(8) }} />
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(15) }]}>No audio consultation records</Text>
            <Text style={[styles.emptySub, { fontSize: scaleFont(12) }]}>
              Completed and missed audio calls will be archived in this history log.
            </Text>
          </View>
        ) : (
          filteredRecords.map((record) => (
            <TouchableOpacity
              key={record.id}
              style={[styles.sessionCard, { padding: scaleWidth(14), borderRadius: scaleWidth(10), marginBottom: scaleHeight(10) }]}
              onPress={() => setSelectedRecord(record)}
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
                      },
                    ]}
                  >
                    {record.devoteeAvatar ? (
                      <Image
                        source={{ uri: record.devoteeAvatar }}
                        style={{ width: '100%', height: '100%', borderRadius: scaleWidth(19) }}
                        resizeMode="cover"
                      />
                    ) : (
                      <Text style={[styles.avatarInitial, { fontSize: scaleFont(15) }]}>
                        {record.devoteeName.charAt(0)}
                      </Text>
                    )}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.devoteeName, { fontSize: scaleFont(14.5) }]} numberOfLines={1}>
                      {record.devoteeName}
                    </Text>
                    <Text style={[styles.sessionIdText, { fontSize: scaleFont(11.5) }]}>
                      {record.id} • {record.dateStr}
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
                    {record.status === 'completed' ? 'Completed' : 'Missed'}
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
                    {formatDuration(record.durationSeconds)}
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
          ))
        )}
      </ScrollView>

      {/* Session Details Modal (NO Reconnection Option) */}
      <Modal visible={!!selectedRecord} transparent animationType="slide">
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                paddingHorizontal: scaleWidth(20),
                paddingTop: scaleHeight(18),
                paddingBottom: insets.bottom + scaleHeight(20),
                maxHeight: '85%',
              },
            ]}
          >
            {/* Modal Header */}
            <View style={styles.modalHeaderRow}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.modalTitle, { fontSize: scaleFont(16.5) }]}>
                  Consultation Summary
                </Text>
                <Text style={[styles.modalSubtitle, { fontSize: scaleFont(12) }]}>
                  {selectedRecord?.id} • {selectedRecord?.dateStr}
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
                    {selectedRecord?.kundliSummary.dob} at {selectedRecord?.kundliSummary.tob}
                  </Text>
                </View>
                <View style={[styles.infoRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.infoLabel}>Place of Birth:</Text>
                  <Text style={styles.infoVal}>{selectedRecord?.kundliSummary.pob}</Text>
                </View>
              </View>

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
                    {formatDuration(selectedRecord?.durationSeconds || 0)}
                  </Text>
                </View>
                <View style={styles.billingRow}>
                  <Text style={styles.billingLabel}>Call Dakshina Rate:</Text>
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
          </View>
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
    fontFamily: 'PlayfairDisplay_700Bold',
    color: '#800000',
  },
  headerSubtitle: {
    color: '#64748B',
    marginTop: 1,
  },
  audioBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  audioBadgeText: {
    fontWeight: '700',
    color: '#800000',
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
  metricSub: {
    color: '#94A3B8',
    marginTop: 2,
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
    backgroundColor: 'rgba(0,0,0,0.5)',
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
    fontFamily: 'PlayfairDisplay_700Bold',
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
  remedyCard: {
    backgroundColor: '#FAF5FF',
    borderWidth: 1,
    borderColor: '#E9D5FF',
  },
  remedyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F3E8FF',
  },
  remedyIcon: {
    fontSize: 16,
    marginRight: 8,
    marginTop: 1,
  },
  remedyName: {
    fontSize: 11,
    fontWeight: '700',
    color: '#6B21A8',
  },
  remedyDetail: {
    fontSize: 12,
    color: '#3B0764',
    marginTop: 1,
    fontWeight: '500',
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

export default AstrologerAudioCallScreen;
