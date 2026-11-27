import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
  Share,
  TextInput,
  Switch,
  Platform,
  Linking,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import SunLogo from '../../user/UserDashboard/components/SunLogo';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation, TranslationDictionary } from '../../../i18n/translations';

export interface AstrologerSettingsScreenProps {
  onBackPress?: () => void;
  currentLanguage?: string;
  astrologerData?: any;
  onOpenEditProfile?: () => void;
  onSignOut?: () => void;
  onNavigateTransactions?: () => void;
}

interface PartnerTransaction {
  id: string;
  title: string;
  amount: string;
  date: string;
  status: 'settled' | 'pending';
  type: 'chat' | 'call' | 'video' | 'payout';
}

const PARTNER_TRANSACTIONS: PartnerTransaction[] = [
  {
    id: 'tx-ast-01',
    title: 'Vedic Kundli Consultation (Chat • 22 min)',
    amount: '+ ₹ 550',
    date: 'Today, 03:40 PM',
    status: 'settled',
    type: 'chat',
  },
  {
    id: 'tx-ast-02',
    title: 'Prashna Chart Audio Call (18 min)',
    amount: '+ ₹ 486',
    date: 'Yesterday, 11:20 AM',
    status: 'settled',
    type: 'call',
  },
  {
    id: 'tx-ast-03',
    title: 'Weekly Dakshina Bank Settlement #7821',
    amount: '₹ 8,450',
    date: '18 Nov 2026',
    status: 'settled',
    type: 'payout',
  },
  {
    id: 'tx-ast-04',
    title: 'Muhurat & Matchmaking Video Consultation',
    amount: '+ ₹ 690',
    date: '16 Nov 2026',
    status: 'settled',
    type: 'video',
  },
];

export default function AstrologerSettingsScreen({
  onBackPress,
  currentLanguage = 'English',
  astrologerData,
  onOpenEditProfile,
  onSignOut,
  onNavigateTransactions,
}: AstrologerSettingsScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const strings: TranslationDictionary = getTranslation(currentLanguage);

  // Active sub-page: 'main' renders settings menu, other values render separate pages
  const [activeSubPage, setActiveSubPage] = useState<
    'main' | 'feedback' | 'contact' | 'privacy' | 'terms' | 'payout_policy' | 'transactions'
  >('main');

  // App & Alert preferences
  const [callAlertsEnabled, setCallAlertsEnabled] = useState(true);
  const [scheduleAlertsEnabled, setScheduleAlertsEnabled] = useState(true);
  const [templeSoundsEnabled, setTempleSoundsEnabled] = useState(false);

  // Feedback form state
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackCategory, setFeedbackCategory] = useState('Consultation Calling');
  const [feedbackText, setFeedbackText] = useState('');

  // Hardware Back button handling: sub-page -> settings page -> dashboard
  useEffect(() => {
    const handleBack = () => {
      if (activeSubPage !== 'main') {
        setActiveSubPage('main');
        return true;
      }
      if (onBackPress) {
        onBackPress();
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => sub.remove();
  }, [activeSubPage, onBackPress]);

  // Share portal with fellow scholars
  const handleShareApp = async () => {
    try {
      await Share.share({
        message:
          'Join the Rudhvi Vedic Astrologer Council. Serve global devotees with authentic Jyotish consultations, flexible hours, and transparent daily Dakshina payouts: https://rudhvi.com/astrologer-portal',
        title: 'Rudhvi - Vedic Astrologer Partner Council',
      });
    } catch {
      // ignore
    }
  };

  const handleSubmitFeedback = () => {
    if (!feedbackText.trim()) {
      Alert.alert('Please enter feedback', 'Kindly write your feedback or suggestion before submitting.');
      return;
    }
    Alert.alert(
      strings.feedbackSubmitted || 'Feedback Received',
      'Thank you for your valuable feedback, Acharya. The Rudhvi Astrologer Council has received your suggestions.',
      [
        {
          text: 'OK',
          onPress: () => {
            setFeedbackText('');
            setActiveSubPage('main');
          },
        },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      strings.deleteAccount || 'Delete Astrologer Account',
      'Are you sure you want to permanently delete your Rudhvi Astrologer Account? All your verification credentials, consultation records, reviews, and pending earnings settlement will be permanently removed.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: () => {
            Alert.alert(
              'Account Deletion Request Submitted',
              'Your astrologer account has been deactivated and scheduled for permanent deletion according to council protocol.'
            );
            if (onSignOut) onSignOut();
            else if (onBackPress) onBackPress();
          },
        },
      ]
    );
  };

  const resolvedName = astrologerData?.displayName || astrologerData?.name || 'Acharya';
  const chatRate = astrologerData?.chatPrice || astrologerData?.pricePerMin || 21;
  const callRate = astrologerData?.callPrice || 22;
  const videoRate = astrologerData?.videoPrice || 25;
  const payoutUpi = astrologerData?.payoutUpi || 'Not configured';

  // Header helper for all pages: ensures ZERO gap on Android and iOS
  const topInset = Platform.OS === 'android' ? Math.max(insets.top, 8) : insets.top;

  // -------------------------------------------------------------
  // SUB-PAGE: DAKSHINA & EARNINGS TRANSACTIONS
  // -------------------------------------------------------------
  if (activeSubPage === 'transactions') {
    return (
      <View style={[styles.root, { paddingTop: topInset }]}>
        <StatusBar barStyle="dark-content" />
        <View style={[styles.header, { paddingHorizontal: scaleWidth(16), height: scaleHeight(52) }]}>
          <TouchableOpacity
            onPress={() => setActiveSubPage('main')}
            style={[styles.backBtn, { width: scaleWidth(40), height: scaleWidth(40) }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
          </TouchableOpacity>
          <View style={styles.headerTitleBox}>
            <Text style={[styles.headerTitle, { fontSize: scaleFont(17) }]}>Dakshina History</Text>
            <Text style={[styles.headerSubtitle, { fontSize: scaleFont(11) }]}>Recent consultation settlements</Text>
          </View>
          <View style={styles.headerRightBox}>
            <SunLogo size={scaleFont(22)} color={colors.gold} />
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: scaleWidth(16), paddingBottom: Math.max(insets.bottom, 24) + scaleHeight(20) },
          ]}
        >
          <View style={[styles.payoutSummaryCard, { padding: scaleWidth(14), marginTop: scaleHeight(12), borderRadius: scaleWidth(12) }]}>
            <Text style={[styles.payoutSummaryLabel, { fontSize: scaleFont(12) }]}>Registered Payout UPI ID</Text>
            <Text style={[styles.payoutSummaryValue, { fontSize: scaleFont(15) }]}>{payoutUpi}</Text>
            <Text style={[styles.payoutNote, { fontSize: scaleFont(11), marginTop: 4 }]}>
              Dakshina is automatically settled every Monday directly into this account.
            </Text>
          </View>

          <Text style={[styles.groupTitle, { fontSize: scaleFont(12), marginTop: scaleHeight(16), marginBottom: scaleHeight(8) }]}>
            RECENT CONSULTATION SETTLEMENTS
          </Text>

          {PARTNER_TRANSACTIONS.map((tx) => (
            <View
              key={tx.id}
              style={[
                styles.transactionCard,
                { padding: scaleWidth(12), borderRadius: scaleWidth(10), marginBottom: scaleHeight(8) },
              ]}
            >
              <View style={styles.txIconCircle}>
                <Ionicons
                  name={tx.type === 'video' ? 'videocam' : tx.type === 'call' ? 'call' : tx.type === 'chat' ? 'chatbubbles' : 'wallet'}
                  size={scaleFont(18)}
                  color={colors.primary}
                />
              </View>
              <View style={[styles.txInfo, { marginLeft: scaleWidth(10) }]}>
                <Text style={[styles.txTitle, { fontSize: scaleFont(13.5) }]} numberOfLines={1}>{tx.title}</Text>
                <Text style={[styles.txDate, { fontSize: scaleFont(11) }]}>{tx.date}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={[styles.txAmount, { fontSize: scaleFont(14) }]}>{tx.amount}</Text>
                <Text style={[styles.txStatus, { fontSize: scaleFont(10.5) }]}>Settled</Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    );
  }

  // -------------------------------------------------------------
  // SUB-PAGE: ISSUES & FEEDBACK
  // -------------------------------------------------------------
  if (activeSubPage === 'feedback') {
    return (
      <View style={[styles.root, { paddingTop: topInset }]}>
        <StatusBar barStyle="dark-content" />
        <View style={[styles.header, { paddingHorizontal: scaleWidth(16), height: scaleHeight(52) }]}>
          <TouchableOpacity
            onPress={() => setActiveSubPage('main')}
            style={[styles.backBtn, { width: scaleWidth(40), height: scaleWidth(40) }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
          </TouchableOpacity>
          <View style={styles.headerTitleBox}>
            <Text style={[styles.headerTitle, { fontSize: scaleFont(17) }]}>Partner Feedback</Text>
            <Text style={[styles.headerSubtitle, { fontSize: scaleFont(11) }]}>Help us improve your workspace</Text>
          </View>
          <View style={styles.headerRightBox}>
            <SunLogo size={scaleFont(22)} color={colors.gold} />
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: scaleWidth(16), paddingBottom: Math.max(insets.bottom, 24) + scaleHeight(20) },
          ]}
        >
          <Text style={[styles.inputLabel, { fontSize: scaleFont(12.5), marginTop: scaleHeight(14), marginBottom: scaleHeight(8) }]}>
            Rate your partner portal experience
          </Text>
          <View style={[styles.starsRow, { marginBottom: scaleHeight(14) }]}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity
                key={star}
                activeOpacity={0.7}
                onPress={() => setFeedbackRating(star)}
                style={{ marginRight: scaleWidth(8), padding: 2 }}
              >
                <Ionicons
                  name={star <= feedbackRating ? 'star' : 'star-outline'}
                  size={scaleFont(32)}
                  color={colors.gold}
                />
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.inputLabel, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(8) }]}>
            Topic of Feedback
          </Text>
          <View style={[styles.categoryChipsRow, { marginBottom: scaleHeight(14) }]}>
            {[
              'Consultation Calling',
              'Audio / Video Quality',
              'Earnings & Payouts',
              'Devotee Connect',
              'Other Suggestions',
            ].map((cat) => (
              <TouchableOpacity
                key={cat}
                activeOpacity={0.7}
                onPress={() => setFeedbackCategory(cat)}
                style={[
                  styles.categoryChip,
                  feedbackCategory === cat && styles.categoryChipActive,
                  { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(7), borderRadius: scaleWidth(8), marginBottom: 8 },
                ]}
              >
                <Text
                  style={[
                    styles.categoryChipText,
                    feedbackCategory === cat && styles.categoryChipTextActive,
                    { fontSize: scaleFont(11.5) },
                  ]}
                >
                  {cat}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.inputLabel, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(8) }]}>
            Your detailed notes or suggestions
          </Text>
          <TextInput
            style={[
              styles.feedbackInput,
              {
                height: scaleHeight(130),
                fontSize: scaleFont(13.5),
                padding: scaleWidth(12),
                borderRadius: scaleWidth(12),
              },
            ]}
            multiline
            numberOfLines={5}
            textAlignVertical="top"
            placeholder="Write your feedback, observations, or issue details here..."
            placeholderTextColor="#A0AAB8"
            value={feedbackText}
            onChangeText={setFeedbackText}
          />

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleSubmitFeedback}
            style={[
              styles.modalSubmitBtn,
              {
                height: scaleHeight(48),
                borderRadius: scaleWidth(12),
                marginTop: scaleHeight(20),
              },
            ]}
          >
            <Text style={[styles.modalSubmitBtnText, { fontSize: scaleFont(14.5) }]}>
              Submit Feedback
            </Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    );
  }

  // -------------------------------------------------------------
  // SUB-PAGE: CONTACT PARTNER HELPDESK
  // -------------------------------------------------------------
  if (activeSubPage === 'contact') {
    return (
      <View style={[styles.root, { paddingTop: topInset }]}>
        <StatusBar barStyle="dark-content" />
        <View style={[styles.header, { paddingHorizontal: scaleWidth(16), height: scaleHeight(52) }]}>
          <TouchableOpacity
            onPress={() => setActiveSubPage('main')}
            style={[styles.backBtn, { width: scaleWidth(40), height: scaleWidth(40) }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
          </TouchableOpacity>
          <View style={styles.headerTitleBox}>
            <Text style={[styles.headerTitle, { fontSize: scaleFont(17) }]}>Partner Support</Text>
            <Text style={[styles.headerSubtitle, { fontSize: scaleFont(11) }]}>Council direct helpline</Text>
          </View>
          <View style={styles.headerRightBox}>
            <SunLogo size={scaleFont(22)} color={colors.gold} />
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: scaleWidth(16), paddingBottom: Math.max(insets.bottom, 24) + scaleHeight(20) },
          ]}
        >
          <View style={[styles.supportCard, { padding: scaleWidth(14), marginTop: scaleHeight(12), borderRadius: scaleWidth(12) }]}>
            <Ionicons name="call" size={scaleFont(24)} color={colors.primary} />
            <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
              <Text style={[styles.supportTitle, { fontSize: scaleFont(14) }]}>Partner Priority Helpline</Text>
              <Text style={[styles.supportSub, { fontSize: scaleFont(12) }]}>+91 1800 203 7788 (10 AM - 8 PM)</Text>
            </View>
            <TouchableOpacity
              onPress={() => Linking.openURL('tel:+9118002037788')}
              style={styles.actionBtnIcon}
            >
              <Ionicons name="call-outline" size={scaleFont(18)} color="#800000" />
            </TouchableOpacity>
          </View>

          <View style={[styles.supportCard, { padding: scaleWidth(14), marginTop: scaleHeight(10), borderRadius: scaleWidth(12) }]}>
            <Ionicons name="mail" size={scaleFont(24)} color={colors.primary} />
            <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
              <Text style={[styles.supportTitle, { fontSize: scaleFont(14) }]}>Astrologer Council Desk</Text>
              <Text style={[styles.supportSub, { fontSize: scaleFont(12) }]}>acharyas@rudhvi.com</Text>
            </View>
            <TouchableOpacity
              onPress={() => Linking.openURL('mailto:acharyas@rudhvi.com')}
              style={styles.actionBtnIcon}
            >
              <Ionicons name="mail-outline" size={scaleFont(18)} color="#800000" />
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  // -------------------------------------------------------------
  // SUB-PAGE: PRIVACY POLICY
  // -------------------------------------------------------------
  if (activeSubPage === 'privacy') {
    return (
      <View style={[styles.root, { paddingTop: topInset }]}>
        <StatusBar barStyle="dark-content" />
        <View style={[styles.header, { paddingHorizontal: scaleWidth(16), height: scaleHeight(52) }]}>
          <TouchableOpacity
            onPress={() => setActiveSubPage('main')}
            style={[styles.backBtn, { width: scaleWidth(40), height: scaleWidth(40) }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
          </TouchableOpacity>
          <View style={styles.headerTitleBox}>
            <Text style={[styles.headerTitle, { fontSize: scaleFont(17) }]}>Privacy Policy</Text>
            <Text style={[styles.headerSubtitle, { fontSize: scaleFont(11) }]}>Data safety & confidentiality</Text>
          </View>
          <View style={styles.headerRightBox}>
            <SunLogo size={scaleFont(22)} color={colors.gold} />
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: scaleWidth(16), paddingBottom: Math.max(insets.bottom, 24) + scaleHeight(20) },
          ]}
        >
          <Text style={[styles.legalParagraph, { fontSize: scaleFont(13), lineHeight: scaleFont(20), marginTop: scaleHeight(14) }]}>
            1. <Text style={{ fontWeight: '700' }}>Devotee Confidentiality:</Text> All Janam Kundli charts, birth details, audio/video consultation records, and remedies discussed are strictly confidential between you and the devotee.
          </Text>
          <Text style={[styles.legalParagraph, { fontSize: scaleFont(13), lineHeight: scaleFont(20), marginTop: 12 }]}>
            2. <Text style={{ fontWeight: '700' }}>End-to-End Encryption:</Text> Live chat, audio call streams, and shared horoscope charts are transmitted over secure TLS and WebRTC encrypted channels.
          </Text>
          <Text style={[styles.legalParagraph, { fontSize: scaleFont(13), lineHeight: scaleFont(20), marginTop: 12 }]}>
            3. <Text style={{ fontWeight: '700' }}>Identity Protection:</Text> Astrologer identity, verified documents, and payout banking information are securely stored in compliance with Indian IT and financial data regulations.
          </Text>
        </ScrollView>
      </View>
    );
  }

  // -------------------------------------------------------------
  // SUB-PAGE: TERMS OF SERVICE
  // -------------------------------------------------------------
  if (activeSubPage === 'terms') {
    return (
      <View style={[styles.root, { paddingTop: topInset }]}>
        <StatusBar barStyle="dark-content" />
        <View style={[styles.header, { paddingHorizontal: scaleWidth(16), height: scaleHeight(52) }]}>
          <TouchableOpacity
            onPress={() => setActiveSubPage('main')}
            style={[styles.backBtn, { width: scaleWidth(40), height: scaleWidth(40) }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
          </TouchableOpacity>
          <View style={styles.headerTitleBox}>
            <Text style={[styles.headerTitle, { fontSize: scaleFont(17) }]}>Terms of Service</Text>
            <Text style={[styles.headerSubtitle, { fontSize: scaleFont(11) }]}>Vedic council ethics & rules</Text>
          </View>
          <View style={styles.headerRightBox}>
            <SunLogo size={scaleFont(22)} color={colors.gold} />
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: scaleWidth(16), paddingBottom: Math.max(insets.bottom, 24) + scaleHeight(20) },
          ]}
        >
          <Text style={[styles.legalParagraph, { fontSize: scaleFont(13), lineHeight: scaleFont(20), marginTop: scaleHeight(14) }]}>
            1. <Text style={{ fontWeight: '700' }}>Sacred Vedic Conduct:</Text> Scholars agree to maintain Vedic purity, respectful language, and compassionate Jyotish counseling at all times.
          </Text>
          <Text style={[styles.legalParagraph, { fontSize: scaleFont(13), lineHeight: scaleFont(20), marginTop: 12 }]}>
            2. <Text style={{ fontWeight: '700' }}>Prohibition of Direct Solicitation:</Text> Sharing personal telephone numbers, personal UPI IDs, or soliciting private offline payments outside the Rudhvi platform is strictly prohibited and subject to immediate suspension.
          </Text>
          <Text style={[styles.legalParagraph, { fontSize: scaleFont(13), lineHeight: scaleFont(20), marginTop: 12 }]}>
            3. <Text style={{ fontWeight: '700' }}>Accurate Remedies:</Text> Remedies recommended must be authentic Shastric solutions (Mantra Japa, gemstones, charity, Rudraksha, or temple pujas).
          </Text>
        </ScrollView>
      </View>
    );
  }

  // -------------------------------------------------------------
  // SUB-PAGE: PAYOUT & DAKSHINA POLICY
  // -------------------------------------------------------------
  if (activeSubPage === 'payout_policy') {
    return (
      <View style={[styles.root, { paddingTop: topInset }]}>
        <StatusBar barStyle="dark-content" />
        <View style={[styles.header, { paddingHorizontal: scaleWidth(16), height: scaleHeight(52) }]}>
          <TouchableOpacity
            onPress={() => setActiveSubPage('main')}
            style={[styles.backBtn, { width: scaleWidth(40), height: scaleWidth(40) }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
          </TouchableOpacity>
          <View style={styles.headerTitleBox}>
            <Text style={[styles.headerTitle, { fontSize: scaleFont(17) }]}>Payout Policy</Text>
            <Text style={[styles.headerSubtitle, { fontSize: scaleFont(11) }]}>Dakshina splits & settlements</Text>
          </View>
          <View style={styles.headerRightBox}>
            <SunLogo size={scaleFont(22)} color={colors.gold} />
          </View>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: scaleWidth(16), paddingBottom: Math.max(insets.bottom, 24) + scaleHeight(20) },
          ]}
        >
          <Text style={[styles.legalParagraph, { fontSize: scaleFont(13), lineHeight: scaleFont(20), marginTop: scaleHeight(14) }]}>
            1. <Text style={{ fontWeight: '700' }}>Transparent Dakshina Share:</Text> Scholars receive their agreed-upon per-minute revenue split for every completed chat, audio call, and video call consultation.
          </Text>
          <Text style={[styles.legalParagraph, { fontSize: scaleFont(13), lineHeight: scaleFont(20), marginTop: 12 }]}>
            2. <Text style={{ fontWeight: '700' }}>Weekly Automated Payouts:</Text> Accumulated Dakshina is credited weekly to your registered UPI ID or Bank account on Mondays.
          </Text>
          <Text style={[styles.legalParagraph, { fontSize: scaleFont(13), lineHeight: scaleFont(20), marginTop: 12 }]}>
            3. <Text style={{ fontWeight: '700' }}>Dakshina Dispute Redressal:</Text> In cases of abrupt devotee disconnection or network dropping, automated credit reconciliation occurs within 24 hours.
          </Text>
        </ScrollView>
      </View>
    );
  }

  // -------------------------------------------------------------
  // MAIN SETTINGS MENU PAGE
  // -------------------------------------------------------------
  return (
    <View style={[styles.root, { paddingTop: topInset }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header Bar - Zero extra gap */}
      <View
        style={[
          styles.header,
          {
            paddingHorizontal: scaleWidth(16),
            height: scaleHeight(52),
          },
        ]}
      >
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Back"
          activeOpacity={0.7}
          onPress={onBackPress}
          style={[styles.backBtn, { width: scaleWidth(40), height: scaleWidth(40) }]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
        </TouchableOpacity>

        <Text style={[styles.headerTitle, { fontSize: scaleFont(18) }]}>
          {strings.settings || 'Settings'}
        </Text>

        <View style={[styles.headerRightBox, { width: scaleWidth(40), height: scaleWidth(40) }]}>
          <SunLogo size={scaleFont(22)} color={colors.gold} />
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: scaleWidth(16),
            paddingBottom: Math.max(insets.bottom, 24) + scaleHeight(20),
          },
        ]}
      >
        {/* ==========================================
            SECTION 1: PARTNER PREFERENCES & DAKSHINA
            ========================================== */}
        <Text
          style={[
            styles.groupTitle,
            {
              fontSize: scaleFont(11.5),
              marginTop: scaleHeight(16),
              marginBottom: scaleHeight(8),
            },
          ]}
        >
          PARTNER CONSULTATION & DAKSHINA
        </Text>

        <View style={styles.groupCard}>
          {/* Astrologer Rates Badge */}
          <View style={styles.settingsRow}>
            <View style={styles.rowIconCircle}>
              <MaterialCommunityIcons name="star-shooting" size={scaleFont(20)} color={colors.gold} />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5) }]}>
                {resolvedName}
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                Chat: ₹{chatRate}/m • Call: ₹{callRate}/m • Video: ₹{videoRate}/m
              </Text>
            </View>
          </View>

          <View style={styles.divider} />

          {/* Earnings & Transactions Sub-Page */}
          <TouchableOpacity
            style={styles.settingsRow}
            activeOpacity={0.7}
            onPress={() => setActiveSubPage('transactions')}
          >
            <View style={styles.rowIconCircle}>
              <Ionicons name="wallet-outline" size={scaleFont(20)} color={colors.primary} />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5) }]}>
                Dakshina & Settlements
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                View consultation earnings and payout ledger
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={scaleFont(18)} color="#A0AAB8" />
          </TouchableOpacity>
        </View>

        {/* ==========================================
            SECTION 2: ALERTS & AUDIO PREFERENCES
            ========================================== */}
        <Text
          style={[
            styles.groupTitle,
            {
              fontSize: scaleFont(11.5),
              marginTop: scaleHeight(20),
              marginBottom: scaleHeight(8),
            },
          ]}
        >
          ALERTS & NOTIFICATION PREFERENCES
        </Text>

        <View style={styles.groupCard}>
          {/* Incoming Call Ringing */}
          <View style={styles.settingsRow}>
            <View style={styles.rowIconCircle}>
              <Ionicons name="call-outline" size={scaleFont(20)} color={colors.primary} />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5) }]}>
                Incoming Consultation Ringtone
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                Loud ring for urgent devotee call requests
              </Text>
            </View>
            <Switch
              value={callAlertsEnabled}
              onValueChange={setCallAlertsEnabled}
              trackColor={{ false: '#E5E7EB', true: colors.gold }}
              thumbColor={Platform.OS === 'android' ? (callAlertsEnabled ? colors.primary : '#FFFFFF') : ''}
            />
          </View>

          <View style={styles.divider} />

          {/* Schedule / Booking Reminders */}
          <View style={styles.settingsRow}>
            <View style={styles.rowIconCircle}>
              <Ionicons name="calendar-outline" size={scaleFont(20)} color={colors.primary} />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5) }]}>
                Consultation Schedule Reminders
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                Alert 15 mins before upcoming booked session
              </Text>
            </View>
            <Switch
              value={scheduleAlertsEnabled}
              onValueChange={setScheduleAlertsEnabled}
              trackColor={{ false: '#E5E7EB', true: colors.gold }}
              thumbColor={Platform.OS === 'android' ? (scheduleAlertsEnabled ? colors.primary : '#FFFFFF') : ''}
            />
          </View>

          <View style={styles.divider} />

          {/* Sacred Temple Bell Audio */}
          <View style={styles.settingsRow}>
            <View style={styles.rowIconCircle}>
              <MaterialCommunityIcons name="bell-ring-outline" size={scaleFont(20)} color={colors.primary} />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5) }]}>
                Vedic Ghanta Sound Effects
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                Auspicious bell chime on consultation start
              </Text>
            </View>
            <Switch
              value={templeSoundsEnabled}
              onValueChange={setTempleSoundsEnabled}
              trackColor={{ false: '#E5E7EB', true: colors.gold }}
              thumbColor={Platform.OS === 'android' ? (templeSoundsEnabled ? colors.primary : '#FFFFFF') : ''}
            />
          </View>
        </View>

        {/* ==========================================
            SECTION 3: SCHOLAR SUPPORT & ENGAGEMENT
            ========================================== */}
        <Text
          style={[
            styles.groupTitle,
            {
              fontSize: scaleFont(11.5),
              marginTop: scaleHeight(20),
              marginBottom: scaleHeight(8),
            },
          ]}
        >
          COUNCIL SUPPORT & ENGAGEMENT
        </Text>

        <View style={styles.groupCard}>
          {/* Feedback & App Suggestions Sub-Page */}
          <TouchableOpacity
            style={styles.settingsRow}
            activeOpacity={0.7}
            onPress={() => setActiveSubPage('feedback')}
          >
            <View style={styles.rowIconCircle}>
              <Ionicons name="chatbubble-ellipses-outline" size={scaleFont(20)} color={colors.primary} />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5) }]}>
                Feedback & Suggestions
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                Send feedback to Rudhvi product council
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={scaleFont(18)} color="#A0AAB8" />
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* Contact Partner Helpdesk Sub-Page */}
          <TouchableOpacity
            style={styles.settingsRow}
            activeOpacity={0.7}
            onPress={() => setActiveSubPage('contact')}
          >
            <View style={styles.rowIconCircle}>
              <Ionicons name="headset-outline" size={scaleFont(20)} color={colors.primary} />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5) }]}>
                Contact Council Helpdesk
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                Direct phone & email support for scholars
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={scaleFont(18)} color="#A0AAB8" />
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* Share App with other Astrologers */}
          <TouchableOpacity
            style={styles.settingsRow}
            activeOpacity={0.7}
            onPress={handleShareApp}
          >
            <View style={styles.rowIconCircle}>
              <Ionicons name="share-social-outline" size={scaleFont(20)} color={colors.primary} />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5) }]}>
                Invite Fellow Jyotish Scholars
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                Share the Rudhvi council partner link
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={scaleFont(18)} color="#A0AAB8" />
          </TouchableOpacity>
        </View>

        {/* ==========================================
            SECTION 4: LEGAL & POLICIES
            ========================================== */}
        <Text
          style={[
            styles.groupTitle,
            {
              fontSize: scaleFont(11.5),
              marginTop: scaleHeight(20),
              marginBottom: scaleHeight(8),
            },
          ]}
        >
          LEGAL & COUNCIL PROTOCOLS
        </Text>

        <View style={styles.groupCard}>
          {/* Privacy Policy Sub-Page */}
          <TouchableOpacity
            style={styles.settingsRow}
            activeOpacity={0.7}
            onPress={() => setActiveSubPage('privacy')}
          >
            <View style={styles.rowIconCircle}>
              <Ionicons name="shield-checkmark-outline" size={scaleFont(20)} color={colors.primary} />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5) }]}>
                {strings.privacyPolicy || 'Privacy Policy'}
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                Devotee chart confidentiality & encryption
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={scaleFont(18)} color="#A0AAB8" />
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* Terms & Conditions Sub-Page */}
          <TouchableOpacity
            style={styles.settingsRow}
            activeOpacity={0.7}
            onPress={() => setActiveSubPage('terms')}
          >
            <View style={styles.rowIconCircle}>
              <Ionicons name="document-text-outline" size={scaleFont(20)} color={colors.primary} />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5) }]}>
                {(strings as any).termsOfService || (strings as any).termsAndConditions || 'Terms of Service'}
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                Astrologer code of ethics & consulting rules
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={scaleFont(18)} color="#A0AAB8" />
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* Payout & Dakshina Policy Sub-Page */}
          <TouchableOpacity
            style={styles.settingsRow}
            activeOpacity={0.7}
            onPress={() => setActiveSubPage('payout_policy')}
          >
            <View style={styles.rowIconCircle}>
              <Ionicons name="cash-outline" size={scaleFont(20)} color={colors.primary} />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5) }]}>
                Payout & Dakshina Policy
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                Settlement schedule & revenue share
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={scaleFont(18)} color="#A0AAB8" />
          </TouchableOpacity>
        </View>

        {/* ==========================================
            SECTION 5: ACCOUNT & SECURITY
            ========================================== */}
        <Text
          style={[
            styles.groupTitle,
            {
              fontSize: scaleFont(11.5),
              marginTop: scaleHeight(20),
              marginBottom: scaleHeight(8),
            },
          ]}
        >
          ACCOUNT MANAGEMENT
        </Text>

        <View style={styles.groupCard}>
          {/* Sign Out */}
          <TouchableOpacity
            style={styles.settingsRow}
            activeOpacity={0.7}
            onPress={onSignOut}
          >
            <View style={[styles.rowIconCircle, { backgroundColor: 'rgba(128, 0, 0, 0.08)' }]}>
              <Ionicons name="log-out-outline" size={scaleFont(20)} color="#800000" />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5), color: '#800000' }]}>
                {strings.signOut || 'Sign Out of Partner Portal'}
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                Temporarily pause consultation availability
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={scaleFont(18)} color="#A0AAB8" />
          </TouchableOpacity>

          <View style={styles.divider} />

          {/* Delete Account */}
          <TouchableOpacity
            style={styles.settingsRow}
            activeOpacity={0.7}
            onPress={handleDeleteAccount}
          >
            <View style={[styles.rowIconCircle, { backgroundColor: '#FEE2E2' }]}>
              <Ionicons name="trash-outline" size={scaleFont(20)} color="#DC2626" />
            </View>
            <View style={styles.rowContent}>
              <Text style={[styles.rowTitle, { fontSize: scaleFont(14.5), color: '#DC2626' }]}>
                {strings.deleteAccount || 'Delete Astrologer Account'}
              </Text>
              <Text style={[styles.rowSubtitle, { fontSize: scaleFont(12) }]}>
                Permanently withdraw profile and verification
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={scaleFont(18)} color="#A0AAB8" />
          </TouchableOpacity>
        </View>

        {/* App Version Stamp */}
        <View style={[styles.versionBox, { marginTop: scaleHeight(24) }]}>
          <Text style={[styles.versionText, { fontSize: scaleFont(11.5) }]}>
            Rudhvi Astrologer Partner Console v1.4.2
          </Text>
          <Text style={[styles.versionSub, { fontSize: scaleFont(10.5) }]}>
            Approved Vedic Scholars Network • All Rights Reserved
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF8F5',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.25)',
  },
  backBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitleBox: {
    flex: 1,
    marginLeft: 8,
  },
  headerTitle: {
    fontFamily: typography.serifBold,
    color: '#800000',
    fontWeight: '700',
  },
  headerSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#6B7280',
    marginTop: 1,
  },
  headerRightBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    flexGrow: 1,
  },
  groupTitle: {
    fontFamily: typography.sansBold,
    color: '#6B7280',
    letterSpacing: 0.8,
  },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
    overflow: 'hidden',
  },
  settingsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  rowIconCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(212, 175, 55, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  rowContent: {
    flex: 1,
  },
  rowTitle: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '600',
  },
  rowSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#6B7280',
    marginTop: 2,
  },
  divider: {
    height: 1,
    backgroundColor: 'rgba(212, 175, 55, 0.15)',
    marginLeft: 64,
  },
  versionBox: {
    alignItems: 'center',
    paddingBottom: 16,
  },
  versionText: {
    fontFamily: typography.sansMedium,
    color: '#9CA3AF',
  },
  versionSub: {
    fontFamily: typography.sansRegular,
    color: '#D1D5DB',
    marginTop: 2,
  },
  /* Sub-page Specific Styles */
  payoutSummaryCard: {
    backgroundColor: '#800000',
  },
  payoutSummaryLabel: {
    fontFamily: typography.sansMedium,
    color: '#FDE68A',
  },
  payoutSummaryValue: {
    fontFamily: typography.serifBold,
    color: '#FFFFFF',
    fontWeight: '700',
    marginTop: 4,
  },
  payoutNote: {
    fontFamily: typography.sansRegular,
    color: '#FAF8F5',
    opacity: 0.85,
  },
  transactionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
  },
  txIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(128, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  txInfo: {
    flex: 1,
  },
  txTitle: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
  },
  txDate: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
    marginTop: 2,
  },
  txAmount: {
    fontFamily: typography.serifBold,
    color: '#16A34A',
    fontWeight: '700',
  },
  txStatus: {
    fontFamily: typography.sansMedium,
    color: '#6B7280',
  },
  inputLabel: {
    fontFamily: typography.sansBold,
    color: '#374151',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  categoryChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
  },
  categoryChipActive: {
    backgroundColor: '#800000',
    borderColor: '#800000',
  },
  categoryChipText: {
    fontFamily: typography.sansMedium,
    color: '#4B5563',
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
    fontFamily: typography.sansBold,
  },
  feedbackInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.35)',
    fontFamily: typography.sansRegular,
    color: '#1C1C1E',
  },
  modalSubmitBtn: {
    backgroundColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalSubmitBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  supportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(212, 175, 55, 0.25)',
  },
  supportTitle: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
  },
  supportSub: {
    fontFamily: typography.sansRegular,
    color: '#6B7280',
    marginTop: 2,
  },
  actionBtnIcon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(128, 0, 0, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  legalParagraph: {
    fontFamily: typography.sansRegular,
    color: '#374151',
  },
});
