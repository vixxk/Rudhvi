import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Switch,
  Alert,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { colors } from '../../../theme/colors';
import { getAstrologerPortalTranslation } from '../../../i18n/astrologerPortalTranslations';
import AstrologerSignOutModal from '../common/AstrologerSignOutModal';
import VedicPopupModal from '../../common/VedicPopupModal';
import { updateAstrologerAvailabilityApi, fetchAstrologerConsultationsApi } from '../../../api/apiClient';

interface AstrologerDashboardScreenProps {
  onBackPress?: () => void;
  onNavigateHomeUser?: () => void;
  onNavigateConsultationChat?: (sessionId?: string, devoteeName?: string) => void;
  onLogout?: () => void;
  currentLanguage?: string;
  astrologerName?: string;
}

export const AstrologerDashboardScreen: React.FC<AstrologerDashboardScreenProps> = ({
  onBackPress,
  onNavigateHomeUser,
  onNavigateConsultationChat,
  onLogout,
  currentLanguage = 'English',
  astrologerName = 'Acharya Arjun',
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const strings = getAstrologerPortalTranslation(currentLanguage);

  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'home' | 'sessions' | 'earnings' | 'profile'>('home');
  const [showSignOutModal, setShowSignOutModal] = useState<boolean>(false);
  const [availabilityModalVisible, setAvailabilityModalVisible] = useState<boolean>(false);
  const [targetStatus, setTargetStatus] = useState<boolean>(false);
  const [switchRoleModalVisible, setSwitchRoleModalVisible] = useState<boolean>(false);
  const [sessions, setSessions] = useState<any[]>([]);
  const [overviewMetrics, setOverviewMetrics] = useState({
    requests: 8,
    completed: 5,
    earnings: 1250,
  });

  const now = new Date();
  const todayWeekday = now.toLocaleDateString('en-US', { weekday: 'long' }) + ',';
  const todayDateStr = now.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });

  useEffect(() => {
    let isMounted = true;
    async function loadSessions() {
      try {
        const res = await fetchAstrologerConsultationsApi(astrologerName);
        if (isMounted && res?.data && Array.isArray(res.data) && res.data.length > 0) {
          setSessions(res.data);
          const reqCount = res.data.length;
          const compCount = res.data.filter((s: any) => s.status === 'completed').length;
          const totalEarn = res.data.reduce((sum: number, s: any) => sum + (s.totalBilled || s.ratePerMin * 20 || 350), 0);
          setOverviewMetrics({
            requests: reqCount,
            completed: compCount,
            earnings: totalEarn > 0 ? totalEarn : 1250,
          });
        }
      } catch (err) {
        console.warn('Astrologer sessions fetch fallback:', err);
      }
    }
    loadSessions();
    return () => {
      isMounted = false;
    };
  }, [astrologerName]);

  const upcomingSession = sessions.length > 0 ? sessions[0] : null;

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      if (onBackPress) {
        onBackPress();
        return true;
      }
      if (onNavigateHomeUser) {
        onNavigateHomeUser();
        return true;
      }
      return false;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [activeTab, onBackPress, onNavigateHomeUser]);

  const handleActionClick = (actionName: string) => {
    if (actionName === 'Chat') {
      if (onNavigateConsultationChat) {
        onNavigateConsultationChat('session_demo_priya', 'Priya S.');
        return;
      }
    }
    Alert.alert(actionName, `Opening ${actionName} console for ${astrologerName}.`);
  };

  const handleViewSchedule = () => {
    setActiveTab('sessions');
  };

  const handleToggleAvailability = (newStatus: boolean) => {
    setTargetStatus(newStatus);
    setAvailabilityModalVisible(true);
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top Header Bar */}
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.brandRow}>
          <Text style={[styles.sunIcon, { fontSize: scaleFont(22), marginRight: scaleWidth(6) }]}>🔆</Text>
          <Text style={[styles.brandTitle, { fontSize: scaleFont(22) }]}>Rudhvi</Text>
        </View>

        <TouchableOpacity
          style={styles.notificationBtn}
          onPress={() => Alert.alert('Notifications', 'You have 3 new consultation requests pending.')}
          activeOpacity={0.7}
        >
          <Text style={{ fontSize: scaleFont(20) }}>🔔</Text>
          <View style={styles.notificationDot} />
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
      >
        {/* Overline Tag */}
        <Text style={[styles.goldTag, { fontSize: scaleFont(11.5), marginTop: scaleHeight(10) }]}>
          ASTROLOGER DASHBOARD
        </Text>

        {/* Profile Info & Date Card Row */}
        <View style={[styles.profileRow, { marginVertical: scaleHeight(12) }]}>
          <View style={styles.avatarWrapper}>
            <Image
              source={require('../../../../assets/astrologers/verified_acharya.jpg')}
              style={[
                styles.avatarImage,
                { width: scaleWidth(56), height: scaleWidth(56), borderRadius: scaleWidth(28) },
              ]}
            />
            {/* Blue verified checkmark */}
            <View style={[styles.verifiedBadge, { width: scaleWidth(18), height: scaleWidth(18), borderRadius: scaleWidth(9) }]}>
              <Text style={{ color: '#FFFFFF', fontSize: scaleFont(10), fontWeight: '700' }}>✓</Text>
            </View>
          </View>

          <View style={[styles.profileTextWrapper, { marginLeft: scaleWidth(10) }]}>
            <Text style={[styles.welcomeGreeting, { fontSize: scaleFont(18) }]}>
              Namaste, {astrologerName}
            </Text>
            <Text style={[styles.welcomeSub, { fontSize: scaleFont(11.5), marginTop: 2 }]}>
              Guiding lives with the wisdom of the stars.
            </Text>
          </View>

          {/* Date Card */}
          <View style={[styles.dateCard, { padding: scaleWidth(8), borderRadius: scaleWidth(8) }]}>
            <Text style={{ fontSize: scaleFont(14), color: '#B45309', marginBottom: 2 }}>📅</Text>
            <Text style={[styles.dateText, { fontSize: scaleFont(11) }]}>{todayWeekday}</Text>
            <Text style={[styles.dateText, { fontSize: scaleFont(11) }]}>{todayDateStr}</Text>
          </View>
        </View>

        {/* Availability Toggle Card */}
        <View
          style={[
            styles.availabilityCard,
            {
              paddingVertical: scaleHeight(12),
              paddingHorizontal: scaleWidth(16),
              borderRadius: scaleWidth(12),
              marginBottom: scaleHeight(14),
            },
          ]}
        >
          <View style={styles.availabilityLeft}>
            <View
              style={[
                styles.statusDotOuter,
                isOnline ? styles.statusDotOuterOnline : styles.statusDotOuterOffline,
                { width: scaleWidth(24), height: scaleWidth(24), borderRadius: scaleWidth(12) },
              ]}
            >
              <View
                style={[
                  styles.statusDotInner,
                  isOnline ? styles.statusDotInnerOnline : styles.statusDotInnerOffline,
                  { width: scaleWidth(12), height: scaleWidth(12), borderRadius: scaleWidth(6) },
                ]}
              />
            </View>

            <View style={{ marginLeft: scaleWidth(10) }}>
              <Text style={[styles.availabilityTitle, { fontSize: scaleFont(15) }]}>Your Availability</Text>
              <Text style={[styles.availabilitySub, { fontSize: scaleFont(11.5) }]}>
                {isOnline ? 'You are accepting new consultations.' : 'You are currently offline for seekers.'}
              </Text>
            </View>
          </View>

          <View style={styles.toggleRow}>
            <Text
              style={[
                styles.onlineLabel,
                { fontSize: scaleFont(11), color: isOnline ? '#15803D' : '#64748B', marginRight: scaleWidth(6) },
              ]}
            >
              {isOnline ? 'ONLINE' : 'OFFLINE'}
            </Text>
            <Switch
              value={isOnline}
              onValueChange={handleToggleAvailability}
              trackColor={{ false: '#CBD5E1', true: '#86EFAC' }}
              thumbColor={isOnline ? '#16A34A' : '#94A3B8'}
            />
          </View>
        </View>

        {/* 2x3 Quick Action Grid */}
        <View style={styles.actionGrid}>
          {/* Row 1: Audio Call & Video Call */}
          <View style={[styles.actionRow, { marginBottom: scaleHeight(10) }]}>
            <TouchableOpacity
              style={[
                styles.actionCard,
                { padding: scaleWidth(14), borderRadius: scaleWidth(10), marginRight: scaleWidth(8) },
              ]}
              onPress={() => handleActionClick('Audio Call')}
              activeOpacity={0.8}
            >
              <View style={[styles.actionIconCircle, { width: scaleWidth(36), height: scaleWidth(36) }]}>
                <Text style={{ fontSize: scaleFont(16) }}>📞</Text>
              </View>
              <Text style={[styles.actionLabel, { fontSize: scaleFont(14.5) }]}>Audio Call</Text>
              <Text style={[styles.actionChevron, { fontSize: scaleFont(16) }]}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionCard,
                { padding: scaleWidth(14), borderRadius: scaleWidth(10) },
              ]}
              onPress={() => handleActionClick('Video Call')}
              activeOpacity={0.8}
            >
              <View style={[styles.actionIconCircle, { width: scaleWidth(36), height: scaleWidth(36) }]}>
                <Text style={{ fontSize: scaleFont(16) }}>📹</Text>
              </View>
              <Text style={[styles.actionLabel, { fontSize: scaleFont(14.5) }]}>Video Call</Text>
              <Text style={[styles.actionChevron, { fontSize: scaleFont(16) }]}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Row 2: Chat & Wallet */}
          <View style={[styles.actionRow, { marginBottom: scaleHeight(10) }]}>
            <TouchableOpacity
              style={[
                styles.actionCard,
                { padding: scaleWidth(14), borderRadius: scaleWidth(10), marginRight: scaleWidth(8) },
              ]}
              onPress={() => handleActionClick('Chat')}
              activeOpacity={0.8}
            >
              <View style={[styles.actionIconCircle, { width: scaleWidth(36), height: scaleWidth(36) }]}>
                <Text style={{ fontSize: scaleFont(16) }}>💬</Text>
              </View>
              <Text style={[styles.actionLabel, { fontSize: scaleFont(14.5) }]}>Chat</Text>
              <Text style={[styles.actionChevron, { fontSize: scaleFont(16) }]}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionCard,
                { padding: scaleWidth(14), borderRadius: scaleWidth(10) },
              ]}
              onPress={() => handleActionClick('Wallet')}
              activeOpacity={0.8}
            >
              <View style={[styles.actionIconCircle, { width: scaleWidth(36), height: scaleWidth(36) }]}>
                <Text style={{ fontSize: scaleFont(16) }}>👛</Text>
              </View>
              <Text style={[styles.actionLabel, { fontSize: scaleFont(14.5) }]}>Wallet</Text>
              <Text style={[styles.actionChevron, { fontSize: scaleFont(16) }]}>›</Text>
            </TouchableOpacity>
          </View>

          {/* Row 3: Support & Settings */}
          <View style={[styles.actionRow, { marginBottom: scaleHeight(14) }]}>
            <TouchableOpacity
              style={[
                styles.actionCard,
                { padding: scaleWidth(14), borderRadius: scaleWidth(10), marginRight: scaleWidth(8) },
              ]}
              onPress={() => handleActionClick('Support')}
              activeOpacity={0.8}
            >
              <View style={[styles.actionIconCircle, { width: scaleWidth(36), height: scaleWidth(36) }]}>
                <Text style={{ fontSize: scaleFont(16) }}>🎧</Text>
              </View>
              <Text style={[styles.actionLabel, { fontSize: scaleFont(14.5) }]}>Support</Text>
              <Text style={[styles.actionChevron, { fontSize: scaleFont(16) }]}>›</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionCard,
                { padding: scaleWidth(14), borderRadius: scaleWidth(10) },
              ]}
              onPress={() => handleActionClick('Settings')}
              activeOpacity={0.8}
            >
              <View style={[styles.actionIconCircle, { width: scaleWidth(36), height: scaleWidth(36) }]}>
                <Text style={{ fontSize: scaleFont(16) }}>⚙️</Text>
              </View>
              <Text style={[styles.actionLabel, { fontSize: scaleFont(14.5) }]}>Settings</Text>
              <Text style={[styles.actionChevron, { fontSize: scaleFont(16) }]}>›</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Today's Overview */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionHeading, { fontSize: scaleFont(18) }]}>Today's Overview</Text>
          <View style={styles.dividerLine} />
          <Text style={{ fontSize: scaleFont(14), color: '#D97706' }}>🔆</Text>
        </View>

        <View style={[styles.metricsRow, { marginVertical: scaleHeight(10) }]}>
          {/* Metric 1: Requests */}
          <View
            style={[
              styles.metricCard,
              { padding: scaleWidth(12), borderRadius: scaleWidth(10), marginRight: scaleWidth(8) },
            ]}
          >
            <View style={[styles.metricIconCircle, { width: scaleWidth(30), height: scaleWidth(30) }]}>
              <Text style={{ fontSize: scaleFont(14) }}>👥</Text>
            </View>
            <View style={{ marginLeft: scaleWidth(8) }}>
              <Text style={[styles.metricValue, { fontSize: scaleFont(20) }]}>{overviewMetrics.requests}</Text>
              <Text style={[styles.metricLabel, { fontSize: scaleFont(11) }]}>Requests</Text>
            </View>
          </View>

          {/* Metric 2: Completed */}
          <View
            style={[
              styles.metricCard,
              { padding: scaleWidth(12), borderRadius: scaleWidth(10), marginRight: scaleWidth(8) },
            ]}
          >
            <View style={[styles.metricIconCircleGreen, { width: scaleWidth(30), height: scaleWidth(30) }]}>
              <Text style={{ fontSize: scaleFont(14) }}>✓</Text>
            </View>
            <View style={{ marginLeft: scaleWidth(8) }}>
              <Text style={[styles.metricValue, { fontSize: scaleFont(20) }]}>{overviewMetrics.completed}</Text>
              <Text style={[styles.metricLabel, { fontSize: scaleFont(11) }]}>Completed</Text>
            </View>
          </View>

          {/* Metric 3: Earnings */}
          <View style={[styles.metricCard, { padding: scaleWidth(12), borderRadius: scaleWidth(10) }]}>
            <View style={[styles.metricIconCircle, { width: scaleWidth(30), height: scaleWidth(30) }]}>
              <Text style={{ fontSize: scaleFont(14) }}>🪙</Text>
            </View>
            <View style={{ marginLeft: scaleWidth(8) }}>
              <Text style={[styles.metricValue, { fontSize: scaleFont(18) }]}>₹{overviewMetrics.earnings.toLocaleString('en-IN')}</Text>
              <Text style={[styles.metricLabel, { fontSize: scaleFont(11) }]}>Earnings</Text>
            </View>
          </View>
        </View>

        {/* Upcoming Consultation Section */}
        <View style={[styles.upcomingHeaderRow, { marginTop: scaleHeight(8), marginBottom: scaleHeight(10) }]}>
          <Text style={[styles.sectionHeading, { fontSize: scaleFont(18) }]}>Upcoming Consultation</Text>
          <TouchableOpacity onPress={handleViewSchedule} activeOpacity={0.7}>
            <Text style={[styles.viewScheduleLink, { fontSize: scaleFont(12.5) }]}>View Schedule →</Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={[
            styles.consultationCard,
            { padding: scaleWidth(14), borderRadius: scaleWidth(10), marginBottom: scaleHeight(20) },
          ]}
          onPress={() => {
            const sid = upcomingSession?.consultationId || 'session_demo_priya';
            const sName = upcomingSession?.userName || 'Priya S.';
            if (onNavigateConsultationChat) {
              onNavigateConsultationChat(sid, sName);
            } else {
              Alert.alert('Upcoming Consultation', `${sName}\nScheduled for ${upcomingSession?.messages?.[0]?.time || '4:30 PM'}\nMode: ${upcomingSession?.channel === 'video' ? 'Video Call' : upcomingSession?.channel === 'chat' ? 'Live Chat' : 'Audio Call'}`);
            }
          }}
          activeOpacity={0.8}
        >
          <View style={[styles.consultationIconCircle, { width: scaleWidth(38), height: scaleWidth(38) }]}>
            <Text style={{ fontSize: scaleFont(16) }}>{upcomingSession?.channel === 'video' ? '📹' : upcomingSession?.channel === 'chat' ? '💬' : '📞'}</Text>
          </View>
          <View style={[styles.consultationDetails, { marginLeft: scaleWidth(12) }]}>
            <Text style={[styles.consultationTimeMode, { fontSize: scaleFont(15) }]}>
              {upcomingSession?.messages?.[0]?.time || '4:30 PM'} • {upcomingSession?.channel === 'video' ? 'Video Call' : upcomingSession?.channel === 'chat' ? 'Live Chat' : 'Audio Call'}
            </Text>
            <Text style={[styles.consultationClient, { fontSize: scaleFont(12), marginTop: 2 }]}>
              Consultation with {upcomingSession?.userName || 'Priya S.'}
            </Text>
          </View>
          <Text style={[styles.consultationChevron, { fontSize: scaleFont(18) }]}>›</Text>
        </TouchableOpacity>
      </ScrollView>

      {/* 4-Tab Bottom Navigation Bar */}
      <View style={[styles.bottomNavBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        {/* Tab 1: Home */}
        <TouchableOpacity
          style={styles.navTab}
          onPress={() => setActiveTab('home')}
          activeOpacity={0.7}
        >
          <Text style={[styles.navIcon, activeTab === 'home' && styles.navIconActive]}>🏠</Text>
          <Text style={[styles.navText, activeTab === 'home' && styles.navTextActive]}>Home</Text>
          {activeTab === 'home' && <View style={styles.activeBar} />}
        </TouchableOpacity>

        {/* Tab 2: Sessions */}
        <TouchableOpacity
          style={styles.navTab}
          onPress={() => setActiveTab('sessions')}
          activeOpacity={0.7}
        >
          <Text style={[styles.navIcon, activeTab === 'sessions' && styles.navIconActive]}>📅</Text>
          <Text style={[styles.navText, activeTab === 'sessions' && styles.navTextActive]}>Sessions</Text>
          {activeTab === 'sessions' && <View style={styles.activeBar} />}
        </TouchableOpacity>

        {/* Tab 3: Earnings */}
        <TouchableOpacity
          style={styles.navTab}
          onPress={() => setActiveTab('earnings')}
          activeOpacity={0.7}
        >
          <Text style={[styles.navIcon, activeTab === 'earnings' && styles.navIconActive]}>🪙</Text>
          <Text style={[styles.navText, activeTab === 'earnings' && styles.navTextActive]}>Earnings</Text>
          {activeTab === 'earnings' && <View style={styles.activeBar} />}
        </TouchableOpacity>

        {/* Tab 4: Profile */}
        <TouchableOpacity
          style={styles.navTab}
          onPress={() => setSwitchRoleModalVisible(true)}
          activeOpacity={0.7}
        >
          <Text style={[styles.navIcon, activeTab === 'profile' && styles.navIconActive]}>👤</Text>
          <Text style={[styles.navText, activeTab === 'profile' && styles.navTextActive]}>Profile</Text>
          {activeTab === 'profile' && <View style={styles.activeBar} />}
        </TouchableOpacity>
      </View>

      {/* Vedic Partner Account Modal (Switch View or Sign Out) */}
      <VedicPopupModal
        visible={switchRoleModalVisible}
        type="info"
        title={strings.astrologerPartnerPortal}
        badgeText={`✨ ${astrologerName}`}
        subBadgeText="Verified Astrologer Partner"
        message="Manage your session: switch to the Devotee Home view or sign out of your partner portal."
        confirmText="Switch to Devotee View"
        cancelText="Sign Out"
        onConfirm={() => {
          setSwitchRoleModalVisible(false);
          if (onNavigateHomeUser) onNavigateHomeUser();
        }}
        onCancel={() => {
          setSwitchRoleModalVisible(false);
          setShowSignOutModal(true);
        }}
      />

      {/* Consultation Availability Confirmation Popup */}
      <VedicPopupModal
        visible={availabilityModalVisible}
        type="confirm"
        title={!targetStatus ? strings.availabilityOfflineTitle : strings.availabilityOnlineTitle}
        badgeText={!targetStatus ? '🔴 Offline Mode' : '🟢 Online Mode'}
        message={!targetStatus ? strings.availabilityOfflineMessage : strings.availabilityOnlineMessage}
        confirmText={!targetStatus ? strings.goOfflineBtn : strings.goOnlineBtn}
        cancelText={strings.cancelBtn || 'Cancel'}
        onConfirm={async () => {
          setIsOnline(targetStatus);
          setAvailabilityModalVisible(false);
          try {
            await updateAstrologerAvailabilityApi(targetStatus);
          } catch (err) {
            console.warn('Astrologer availability sync fallback:', err);
          }
        }}
        onCancel={() => setAvailabilityModalVisible(false)}
      />

      {/* Vedic Astrologer Sign Out Modal */}
      <AstrologerSignOutModal
        visible={showSignOutModal}
        onCancel={() => setShowSignOutModal(false)}
        onConfirm={() => {
          setShowSignOutModal(false);
          if (onLogout) onLogout();
        }}
        astrologerName={astrologerName}
        currentLanguage={currentLanguage}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFBF8',
  },
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(180, 83, 9, 0.1)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sunIcon: {
    color: '#E65100',
  },
  brandTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    color: '#800000',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  notificationBtn: {
    position: 'relative',
    padding: 4,
  },
  notificationDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DC2626',
  },
  scrollContent: {
    paddingBottom: 24,
  },
  goldTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#B45309',
    letterSpacing: 1.5,
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarImage: {
    borderWidth: 2,
    borderColor: '#FEF3C7',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#0284C7',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  profileTextWrapper: {
    flex: 1,
  },
  welcomeGreeting: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  welcomeSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
  dateCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    alignItems: 'center',
  },
  dateText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#1E293B',
    lineHeight: 14,
  },
  availabilityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  availabilityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusDotOuter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDotOuterOnline: {
    backgroundColor: '#DCFCE7',
  },
  statusDotOuterOffline: {
    backgroundColor: '#F1F5F9',
  },
  statusDotInner: {
  },
  statusDotInnerOnline: {
    backgroundColor: '#16A34A',
  },
  statusDotInnerOffline: {
    backgroundColor: '#94A3B8',
  },
  availabilityTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  availabilitySub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  onlineLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  actionGrid: {
    width: '100%',
  },
  actionRow: {
    flexDirection: 'row',
  },
  actionCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  actionIconCircle: {
    borderRadius: 18,
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    flex: 1,
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
    marginLeft: 10,
  },
  actionChevron: {
    color: '#800000',
    fontWeight: '700',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionHeading: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#FDE68A',
    marginHorizontal: 10,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  metricIconCircle: {
    borderRadius: 15,
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricIconCircleGreen: {
    borderRadius: 15,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValue: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
    lineHeight: 22,
  },
  metricLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#64748B',
  },
  upcomingHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewScheduleLink: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#800000',
    textDecorationLine: 'underline',
  },
  consultationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  consultationIconCircle: {
    borderRadius: 19,
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  consultationDetails: {
    flex: 1,
  },
  consultationTimeMode: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  consultationClient: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
  consultationChevron: {
    color: '#800000',
    fontWeight: '700',
  },
  bottomNavBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 8,
  },
  navTab: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
    paddingVertical: 2,
  },
  navIcon: {
    fontSize: 20,
    color: '#64748B',
  },
  navIconActive: {
    color: '#800000',
  },
  navText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#64748B',
    marginTop: 2,
  },
  navTextActive: {
    color: '#800000',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  activeBar: {
    position: 'absolute',
    bottom: -4,
    width: 24,
    height: 2.5,
    backgroundColor: '#800000',
    borderRadius: 1.5,
  },
});

export default AstrologerDashboardScreen;
