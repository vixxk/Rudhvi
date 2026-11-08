import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
  Share,
  Modal,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import SunLogo from '../UserDashboard/components/SunLogo';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation, TranslationDictionary } from '../../../i18n/translations';

export interface SettingsScreenProps {
  onBackPress?: () => void;
  currentLanguage?: string;
  onNavigateProfile?: () => void;
}

interface TransactionItem {
  id: string;
  title: string;
  amount: string;
  date: string;
  status: 'success' | 'refunded';
  type: 'credits' | 'puja' | 'store';
}

const TRANSACTIONS: TransactionItem[] = [
  {
    id: 'tx-101',
    title: 'Maha Mrityunjaya Jaap & Havan Dakshina',
    amount: '₹ 2,100',
    date: '31 Oct 2026, 11:20 AM',
    status: 'success',
    type: 'puja',
  },
  {
    id: 'tx-102',
    title: '5 Mukhi Nepal Rudraksha Mala Order',
    amount: '₹ 798',
    date: '28 Oct 2026, 02:40 PM',
    status: 'success',
    type: 'store',
  },
  {
    id: 'tx-103',
    title: 'Kashi Vishwanath Rudrabhishek Booking',
    amount: '₹ 1,500',
    date: '15 Oct 2026, 08:10 AM',
    status: 'success',
    type: 'puja',
  },
];

export default function SettingsScreen({
  onBackPress,
  currentLanguage = 'English',
  onNavigateProfile,
}: SettingsScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const strings: TranslationDictionary = getTranslation(currentLanguage);

  // Active modal
  const [activeModal, setActiveModal] = useState<
    | 'none'
    | 'feedback'
    | 'contact'
    | 'privacy'
    | 'terms'
    | 'refund'
    | 'transactions'
  >('none');

  // Feedback form state
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackCategory, setFeedbackCategory] = useState('Puja Experience');
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSuccess, setFeedbackSuccess] = useState(false);

  // Share handler
  const handleShareApp = async () => {
    try {
      await Share.share({
        message:
          'Experience sacred online Pujas, authentic energized Rudraksha, and guidance from verified Vedic Astrologers on Rudhvi app: https://rudhvi.com/app',
        title: 'Rudhvi - Vedic Pujas & Spiritual Astrology',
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
    setFeedbackSuccess(true);
    setTimeout(() => {
      setFeedbackSuccess(false);
      setFeedbackText('');
      setActiveModal('none');
      Alert.alert(
        strings.feedbackSubmitted || 'Feedback Received',
        'Thank you for your valuable feedback! May divine blessings be upon you.'
      );
    }, 700);
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      strings.deleteAccount || 'Delete Account',
      'Are you sure you want to permanently delete your Rudhvi account? All your saved Kundlis, booked Puja records, and profile details will be permanently lost.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete Permanently',
          style: 'destructive',
          onPress: () => {
            Alert.alert('Account Deleted', 'Your account and data have been permanently removed.');
            if (onBackPress) onBackPress();
          },
        },
      ]
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header Bar */}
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
            paddingBottom: Math.max(insets.bottom, scaleHeight(28)) + scaleHeight(20),
          },
        ]}
      >
        {/* ==========================================
            SECTION 1: SUPPORT & COMMUNITY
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
          {strings.supportAndCommunity?.toUpperCase() || 'SUPPORT & COMMUNITY'}
        </Text>

        <View style={[styles.groupCard, { borderRadius: scaleWidth(16) }]}>
          {/* Issues & Feedback */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setActiveModal('feedback')}
            style={[styles.rowItem, { paddingVertical: scaleHeight(12), paddingHorizontal: scaleWidth(16) }]}
          >
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: 'rgba(158, 27, 34, 0.08)',
                  width: scaleWidth(38),
                  height: scaleWidth(38),
                  borderRadius: scaleWidth(10),
                },
              ]}
            >
              <Ionicons name="chatbox-ellipses-outline" size={scaleFont(18)} color={colors.primary} />
            </View>

            <View style={{ flex: 1, marginLeft: scaleWidth(13) }}>
              <Text style={[styles.rowLabel, { fontSize: scaleFont(14) }]}>
                {strings.issuesAndFeedback || 'Issues & Feedback'}
              </Text>
              <Text style={[styles.rowSubLabel, { fontSize: scaleFont(11) }]}>
                Share suggestions or report an issue
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={scaleFont(16)} color="#C7C7CC" />
          </TouchableOpacity>

          <View style={styles.cardDivider} />

          {/* Contact Us */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setActiveModal('contact')}
            style={[styles.rowItem, { paddingVertical: scaleHeight(12), paddingHorizontal: scaleWidth(16) }]}
          >
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: 'rgba(217, 148, 38, 0.12)',
                  width: scaleWidth(38),
                  height: scaleWidth(38),
                  borderRadius: scaleWidth(10),
                },
              ]}
            >
              <Ionicons name="headset-outline" size={scaleFont(18)} color={colors.goldDark} />
            </View>

            <View style={{ flex: 1, marginLeft: scaleWidth(13) }}>
              <Text style={[styles.rowLabel, { fontSize: scaleFont(14) }]}>
                {strings.contactUs || 'Contact Us'}
              </Text>
              <Text style={[styles.rowSubLabel, { fontSize: scaleFont(11) }]}>
                Devotee helpline & WhatsApp support
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={scaleFont(16)} color="#C7C7CC" />
          </TouchableOpacity>

          <View style={styles.cardDivider} />

          {/* Share App */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleShareApp}
            style={[styles.rowItem, { paddingVertical: scaleHeight(12), paddingHorizontal: scaleWidth(16) }]}
          >
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: 'rgba(158, 27, 34, 0.08)',
                  width: scaleWidth(38),
                  height: scaleWidth(38),
                  borderRadius: scaleWidth(10),
                },
              ]}
            >
              <Ionicons name="share-social-outline" size={scaleFont(18)} color={colors.primary} />
            </View>

            <View style={{ flex: 1, marginLeft: scaleWidth(13) }}>
              <Text style={[styles.rowLabel, { fontSize: scaleFont(14) }]}>
                {strings.shareApp || 'Share App'}
              </Text>
              <Text style={[styles.rowSubLabel, { fontSize: scaleFont(11) }]}>
                Invite friends & family to Rudhvi
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={scaleFont(16)} color="#C7C7CC" />
          </TouchableOpacity>
        </View>

        {/* ==========================================
            SECTION 2: LEGAL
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
          {strings.legal?.toUpperCase() || 'LEGAL'}
        </Text>

        <View style={[styles.groupCard, { borderRadius: scaleWidth(16) }]}>
          {/* Privacy Policy */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setActiveModal('privacy')}
            style={[styles.rowItem, { paddingVertical: scaleHeight(12), paddingHorizontal: scaleWidth(16) }]}
          >
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: 'rgba(46, 125, 50, 0.08)',
                  width: scaleWidth(38),
                  height: scaleWidth(38),
                  borderRadius: scaleWidth(10),
                },
              ]}
            >
              <Ionicons name="shield-checkmark-outline" size={scaleFont(18)} color="#2E7D32" />
            </View>

            <View style={{ flex: 1, marginLeft: scaleWidth(13) }}>
              <Text style={[styles.rowLabel, { fontSize: scaleFont(14) }]}>
                {strings.privacyPolicy || 'Privacy Policy'}
              </Text>
              <Text style={[styles.rowSubLabel, { fontSize: scaleFont(11) }]}>
                Kundli encryption & devotee data safety
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={scaleFont(16)} color="#C7C7CC" />
          </TouchableOpacity>

          <View style={styles.cardDivider} />

          {/* Terms & Conditions */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setActiveModal('terms')}
            style={[styles.rowItem, { paddingVertical: scaleHeight(12), paddingHorizontal: scaleWidth(16) }]}
          >
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: 'rgba(217, 148, 38, 0.12)',
                  width: scaleWidth(38),
                  height: scaleWidth(38),
                  borderRadius: scaleWidth(10),
                },
              ]}
            >
              <Ionicons name="document-text-outline" size={scaleFont(18)} color={colors.goldDark} />
            </View>

            <View style={{ flex: 1, marginLeft: scaleWidth(13) }}>
              <Text style={[styles.rowLabel, { fontSize: scaleFont(14) }]}>
                {strings.termsAndConditions || 'Terms & Conditions'}
              </Text>
              <Text style={[styles.rowSubLabel, { fontSize: scaleFont(11) }]}>
                Vedic seva guidelines & terms of use
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={scaleFont(16)} color="#C7C7CC" />
          </TouchableOpacity>

          <View style={styles.cardDivider} />

          {/* Refund Policy */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setActiveModal('refund')}
            style={[styles.rowItem, { paddingVertical: scaleHeight(12), paddingHorizontal: scaleWidth(16) }]}
          >
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: 'rgba(158, 27, 34, 0.08)',
                  width: scaleWidth(38),
                  height: scaleWidth(38),
                  borderRadius: scaleWidth(10),
                },
              ]}
            >
              <Ionicons name="refresh-outline" size={scaleFont(18)} color={colors.primary} />
            </View>

            <View style={{ flex: 1, marginLeft: scaleWidth(13) }}>
              <Text style={[styles.rowLabel, { fontSize: scaleFont(14) }]}>
                {strings.refundPolicy || 'Refund Policy'}
              </Text>
              <Text style={[styles.rowSubLabel, { fontSize: scaleFont(11) }]}>
                Puja rescheduling & prasad guarantees
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={scaleFont(16)} color="#C7C7CC" />
          </TouchableOpacity>
        </View>

        {/* ==========================================
            SECTION 3: ACTIONS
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
          {strings.actions?.toUpperCase() || 'ACTIONS'}
        </Text>

        <View style={[styles.groupCard, { borderRadius: scaleWidth(16) }]}>
          {/* Transaction History */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setActiveModal('transactions')}
            style={[styles.rowItem, { paddingVertical: scaleHeight(12), paddingHorizontal: scaleWidth(16) }]}
          >
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: 'rgba(217, 148, 38, 0.12)',
                  width: scaleWidth(38),
                  height: scaleWidth(38),
                  borderRadius: scaleWidth(10),
                },
              ]}
            >
              <Ionicons name="receipt-outline" size={scaleFont(18)} color={colors.goldDark} />
            </View>

            <View style={{ flex: 1, marginLeft: scaleWidth(13) }}>
              <Text style={[styles.rowLabel, { fontSize: scaleFont(14) }]}>
                {strings.transactionHistory || 'Transaction History'}
              </Text>
              <Text style={[styles.rowSubLabel, { fontSize: scaleFont(11) }]}>
                Past puja bookings & samagri orders
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={scaleFont(16)} color="#C7C7CC" />
          </TouchableOpacity>

          <View style={styles.cardDivider} />

          {/* Delete Account */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={handleDeleteAccount}
            style={[styles.rowItem, { paddingVertical: scaleHeight(12), paddingHorizontal: scaleWidth(16) }]}
          >
            <View
              style={[
                styles.iconBox,
                {
                  backgroundColor: 'rgba(211, 47, 47, 0.08)',
                  width: scaleWidth(38),
                  height: scaleWidth(38),
                  borderRadius: scaleWidth(10),
                },
              ]}
            >
              <Ionicons name="trash-outline" size={scaleFont(18)} color="#D32F2F" />
            </View>

            <View style={{ flex: 1, marginLeft: scaleWidth(13) }}>
              <Text
                style={[
                  styles.rowLabel,
                  { fontSize: scaleFont(14), color: '#D32F2F' },
                ]}
              >
                {strings.deleteAccount || 'Delete Account'}
              </Text>
              <Text style={[styles.rowSubLabel, { fontSize: scaleFont(11) }]}>
                Permanently delete account and saved records
              </Text>
            </View>

            <Ionicons name="chevron-forward" size={scaleFont(16)} color="#C7C7CC" />
          </TouchableOpacity>
        </View>

        {/* ==========================================
            SIGN OUT & APP FOOTER
            ========================================== */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => {
            Alert.alert(
              strings.signOut || 'Sign Out',
              'Are you sure you want to sign out from your Rudhvi account?',
              [
                { text: strings.cancelAction || 'Cancel', style: 'cancel' },
                {
                  text: strings.signOut || 'Sign Out',
                  style: 'destructive',
                  onPress: () => {
                    Alert.alert(
                      'Signed Out',
                      'You have been successfully signed out of your account.',
                      [{ text: strings.close || 'OK' }]
                    );
                    if (onBackPress) onBackPress();
                  },
                },
              ]
            );
          }}
          style={[
            styles.signOutCard,
            {
              marginTop: scaleHeight(22),
              borderRadius: scaleWidth(16),
              paddingVertical: scaleHeight(13),
            },
          ]}
        >
          <Ionicons name="log-out-outline" size={scaleFont(19)} color={colors.primary} />
          <Text style={[styles.signOutText, { marginLeft: scaleWidth(8), fontSize: scaleFont(14) }]}>
            {strings.signOut || 'Sign Out'}
          </Text>
        </TouchableOpacity>

        <View style={[styles.footerWrap, { marginTop: scaleHeight(22) }]}>
          <Text style={[styles.footerText, { fontSize: scaleFont(11) }]}>
            Rudhvi v2.4.0 (Build 142) • Vedic Spiritual Ecosystem
          </Text>
        </View>
      </ScrollView>

      {/* =========================================================================
          INTERACTIVE SETTINGS MODALS (Feedback, Contact, Transactions, Legal)
          ========================================================================= */}

      {/* 1. ISSUES & FEEDBACK MODAL */}
      <Modal
        visible={activeModal === 'feedback'}
        transparent
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setActiveModal('none')}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              {
                paddingTop: scaleHeight(16),
                paddingBottom: Math.max(insets.bottom, scaleHeight(16)),
                paddingHorizontal: scaleWidth(16),
                maxHeight: '90%',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { fontSize: scaleFont(18) }]}>
                  {strings.issuesAndFeedback || 'Issues & Feedback'}
                </Text>
                <Text style={[styles.modalSubtitle, { fontSize: scaleFont(11.5) }]}>
                  Help us make your spiritual journey even better
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setActiveModal('none')}
                style={styles.modalCloseBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={scaleFont(22)} color="#1C1C1E" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: scaleHeight(14) }}>
              {/* Star Rating */}
              <Text style={[styles.inputLabel, { fontSize: scaleFont(12), marginBottom: scaleHeight(6) }]}>
                Rate your overall app experience
              </Text>
              <View style={[styles.starsRow, { marginBottom: scaleHeight(12) }]}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <TouchableOpacity
                    key={star}
                    activeOpacity={0.7}
                    onPress={() => setFeedbackRating(star)}
                    style={{ marginRight: scaleWidth(8), padding: 2 }}
                  >
                    <Ionicons
                      name={star <= feedbackRating ? 'star' : 'star-outline'}
                      size={scaleFont(28)}
                      color={colors.gold}
                    />
                  </TouchableOpacity>
                ))}
              </View>

              {/* Category Chips */}
              <Text style={[styles.inputLabel, { fontSize: scaleFont(12), marginBottom: scaleHeight(6) }]}>
                Topic of Feedback
              </Text>
              <View style={[styles.categoryChipsRow, { marginBottom: scaleHeight(12) }]}>
                {['Puja Experience', 'Astrologer Consultation', 'Spiritual Store', 'App Performance', 'Other'].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    activeOpacity={0.7}
                    onPress={() => setFeedbackCategory(cat)}
                    style={[
                      styles.categoryChip,
                      feedbackCategory === cat && styles.categoryChipActive,
                      {
                        borderRadius: scaleWidth(16),
                        paddingHorizontal: scaleWidth(12),
                        paddingVertical: scaleHeight(6),
                        marginRight: scaleWidth(6),
                        marginBottom: scaleHeight(6),
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.categoryChipText,
                        feedbackCategory === cat && styles.categoryChipTextActive,
                        { fontSize: scaleFont(11) },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              {/* Feedback Text Input */}
              <Text style={[styles.inputLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(4) }]}>
                Describe your issue or suggestion
              </Text>
              <TextInput
                multiline
                numberOfLines={4}
                value={feedbackText}
                onChangeText={setFeedbackText}
                placeholder="Share your thoughts, suggestions or any difficulties faced..."
                placeholderTextColor="#AEAEB2"
                style={[
                  styles.textAreaInput,
                  {
                    height: scaleHeight(100),
                    borderRadius: scaleWidth(12),
                    padding: scaleWidth(12),
                    fontSize: scaleFont(13),
                    marginTop: scaleHeight(6),
                  },
                ]}
              />

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={handleSubmitFeedback}
                style={[
                  styles.submitBtn,
                  {
                    borderRadius: scaleWidth(12),
                    height: scaleHeight(46),
                    marginTop: scaleHeight(18),
                  },
                ]}
              >
                <Text style={[styles.submitBtnText, { fontSize: scaleFont(14) }]}>
                  {feedbackSuccess ? 'Submitting...' : 'Submit Feedback'}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 2. CONTACT US MODAL */}
      <Modal
        visible={activeModal === 'contact'}
        transparent
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setActiveModal('none')}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              {
                paddingTop: scaleHeight(16),
                paddingBottom: Math.max(insets.bottom, scaleHeight(16)),
                paddingHorizontal: scaleWidth(16),
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { fontSize: scaleFont(18) }]}>
                  {strings.contactUs || 'Contact Us'}
                </Text>
                <Text style={[styles.modalSubtitle, { fontSize: scaleFont(11.5) }]}>
                  Devotee Helpline & Vedic Support Team
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setActiveModal('none')}
                style={styles.modalCloseBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={scaleFont(22)} color="#1C1C1E" />
              </TouchableOpacity>
            </View>

            <View style={{ marginTop: scaleHeight(16) }}>
              {/* WhatsApp */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => Alert.alert('WhatsApp', 'Chat on WhatsApp with +91 98765 43210')}
                style={[
                  styles.contactCard,
                  {
                    padding: scaleWidth(12),
                    borderRadius: scaleWidth(12),
                    marginBottom: scaleHeight(10),
                  },
                ]}
              >
                <Ionicons name="logo-whatsapp" size={scaleFont(26)} color="#25D366" />
                <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
                  <Text style={[styles.contactCardTitle, { fontSize: scaleFont(14) }]}>
                    WhatsApp Chat Support
                  </Text>
                  <Text style={[styles.contactCardDesc, { fontSize: scaleFont(11) }]}>
                    +91 98765 43210 • Quick response for pujas & prasad
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Call */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => Alert.alert('Helpline Call', 'Calling Toll-free 1800-RUDHVI (1800-783-484)')}
                style={[
                  styles.contactCard,
                  {
                    padding: scaleWidth(12),
                    borderRadius: scaleWidth(12),
                    marginBottom: scaleHeight(10),
                  },
                ]}
              >
                <Ionicons name="call-outline" size={scaleFont(24)} color={colors.primary} />
                <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
                  <Text style={[styles.contactCardTitle, { fontSize: scaleFont(14) }]}>
                    Toll-Free Phone Support
                  </Text>
                  <Text style={[styles.contactCardDesc, { fontSize: scaleFont(11) }]}>
                    1800-RUDHVI (1800-783-484) • 7 AM – 11 PM IST
                  </Text>
                </View>
              </TouchableOpacity>

              {/* Email */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => Alert.alert('Email Support', 'Drafting email to support@rudhvi.com')}
                style={[
                  styles.contactCard,
                  {
                    padding: scaleWidth(12),
                    borderRadius: scaleWidth(12),
                  },
                ]}
              >
                <Ionicons name="mail-outline" size={scaleFont(24)} color={colors.goldDark} />
                <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
                  <Text style={[styles.contactCardTitle, { fontSize: scaleFont(14) }]}>
                    Official Email Support
                  </Text>
                  <Text style={[styles.contactCardDesc, { fontSize: scaleFont(11) }]}>
                    support@rudhvi.com • Guaranteed reply within 2 hours
                  </Text>
                </View>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 3. TRANSACTION HISTORY MODAL */}
      <Modal
        visible={activeModal === 'transactions'}
        transparent
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setActiveModal('none')}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              {
                paddingTop: scaleHeight(16),
                paddingBottom: Math.max(insets.bottom, scaleHeight(16)),
                paddingHorizontal: scaleWidth(16),
                maxHeight: '85%',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { fontSize: scaleFont(18) }]}>
                  {strings.transactionHistory || 'Transaction History'}
                </Text>
                <Text style={[styles.modalSubtitle, { fontSize: scaleFont(11.5) }]}>
                  Records of puja dakshina & store orders
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setActiveModal('none')}
                style={styles.modalCloseBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={scaleFont(22)} color="#1C1C1E" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: scaleHeight(14) }}>
              {TRANSACTIONS.map((tx) => (
                <View
                  key={tx.id}
                  style={[
                    styles.txCard,
                    {
                      padding: scaleWidth(12),
                      borderRadius: scaleWidth(12),
                      marginBottom: scaleHeight(10),
                    },
                  ]}
                >
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <Text style={[styles.txTitle, { fontSize: scaleFont(13.5) }]}>
                      {tx.title}
                    </Text>
                    <Text style={[styles.txAmount, { fontSize: scaleFont(14) }]}>
                      {tx.amount}
                    </Text>
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      marginTop: scaleHeight(6),
                    }}
                  >
                    <Text style={[styles.txDate, { fontSize: scaleFont(11) }]}>
                      {tx.date}
                    </Text>
                    <View
                      style={[
                        styles.statusPill,
                        {
                          backgroundColor: 'rgba(46, 125, 50, 0.1)',
                          borderRadius: scaleWidth(6),
                          paddingHorizontal: scaleWidth(8),
                          paddingVertical: scaleHeight(2),
                        },
                      ]}
                    >
                      <Text style={[styles.statusPillText, { fontSize: scaleFont(9.5) }]}>
                        SUCCESS
                      </Text>
                    </View>
                  </View>
                </View>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* 4. LEGAL POLICIES MODALS (Privacy / Terms / Refund) */}
      <Modal
        visible={
          activeModal === 'privacy' ||
          activeModal === 'terms' ||
          activeModal === 'refund'
        }
        transparent
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setActiveModal('none')}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalSheet,
              {
                paddingTop: scaleHeight(16),
                paddingBottom: Math.max(insets.bottom, scaleHeight(16)),
                paddingHorizontal: scaleWidth(16),
                maxHeight: '85%',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View>
                <Text style={[styles.modalTitle, { fontSize: scaleFont(18) }]}>
                  {activeModal === 'privacy'
                    ? strings.privacyPolicy || 'Privacy Policy'
                    : activeModal === 'terms'
                    ? strings.termsAndConditions || 'Terms & Conditions'
                    : strings.refundPolicy || 'Refund Policy'}
                </Text>
                <Text style={[styles.modalSubtitle, { fontSize: scaleFont(11.5) }]}>
                  Rudhvi Devotee Trust & Protection Standards
                </Text>
              </View>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setActiveModal('none')}
                style={styles.modalCloseBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={scaleFont(22)} color="#1C1C1E" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: scaleHeight(14) }}>
              {activeModal === 'privacy' ? (
                <View style={styles.policyTextWrap}>
                  <Text style={[styles.policyHeading, { fontSize: scaleFont(13) }]}>
                    1. Sacred Data Confidentiality
                  </Text>
                  <Text style={[styles.policyBody, { fontSize: scaleFont(12) }]}>
                    Your birth charts (Kundli), date, time, and place of birth are strictly kept confidential and encrypted. We do not sell or share devotee astrological data with third parties.
                  </Text>

                  <Text style={[styles.policyHeading, { fontSize: scaleFont(13), marginTop: scaleHeight(12) }]}>
                    2. Palm Scan Photos Privacy
                  </Text>
                  <Text style={[styles.policyBody, { fontSize: scaleFont(12) }]}>
                    Palm photos captured for AI Palm Reading are analyzed on secure encrypted servers and automatically discarded after reading generation.
                  </Text>

                  <Text style={[styles.policyHeading, { fontSize: scaleFont(13), marginTop: scaleHeight(12) }]}>
                    3. Payment Security
                  </Text>
                  <Text style={[styles.policyBody, { fontSize: scaleFont(12) }]}>
                    All payments for Pujas, Astrologer consultations, and Spiritual Store purchases are processed via RBI-compliant 256-bit encrypted gateways.
                  </Text>
                </View>
              ) : activeModal === 'terms' ? (
                <View style={styles.policyTextWrap}>
                  <Text style={[styles.policyHeading, { fontSize: scaleFont(13) }]}>
                    1. Vedic Pujas & Sankalp
                  </Text>
                  <Text style={[styles.policyBody, { fontSize: scaleFont(12) }]}>
                    All pujas are performed according to certified Vedic rituals by vetted Pandits at authentic holy tirthas. Prasad delivery is arranged through verified courier partners with blessed packaging.
                  </Text>

                  <Text style={[styles.policyHeading, { fontSize: scaleFont(13), marginTop: scaleHeight(12) }]}>
                    2. Astrological Guidance Disclaimer
                  </Text>
                  <Text style={[styles.policyBody, { fontSize: scaleFont(12) }]}>
                    Astrology offers spiritual perspective and planetary guidance based on ancient scriptures. Consultations are intended for divine insight and personal reflection.
                  </Text>
                </View>
              ) : (
                <View style={styles.policyTextWrap}>
                  <Text style={[styles.policyHeading, { fontSize: scaleFont(13) }]}>
                    1. Puja Cancellation & Rescheduling
                  </Text>
                  <Text style={[styles.policyBody, { fontSize: scaleFont(12) }]}>
                    Puja bookings can be rescheduled up to 12 hours before the scheduled muhurat time at no charge. Full refunds are provided if a temple seva is cancelled due to unavoidable circumstances.
                  </Text>

                  <Text style={[styles.policyHeading, { fontSize: scaleFont(13), marginTop: scaleHeight(12) }]}>
                    2. Spiritual Store Returns & Replacements
                  </Text>
                  <Text style={[styles.policyBody, { fontSize: scaleFont(12) }]}>
                    Damaged or defective consecrated items (such as broken brass thalis or damaged malas) are replaced free of charge within 7 days of delivery.
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE4',
  },
  backBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  headerRightBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingTop: 6,
  },
  groupTitle: {
    fontFamily: typography.sansBold,
    color: '#78787E',
    fontWeight: '700',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  groupCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#ECE7DE',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  rowItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowLabel: {
    fontFamily: typography.sansMedium,
    color: '#1C1C1E',
    fontWeight: '500',
  },
  rowSubLabel: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
    marginTop: 1.5,
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F5F2EC',
    marginLeft: 68,
  },
  signOutCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(158, 27, 34, 0.22)',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  signOutText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
  footerWrap: {
    alignItems: 'center',
  },
  footerText: {
    fontFamily: typography.sansMedium,
    color: '#8E8E93',
    fontWeight: '500',
  },

  // Modals
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.52)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  modalSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#78787E',
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 4,
  },
  inputLabel: {
    fontFamily: typography.sansSemiBold,
    color: '#1C1C1E',
    fontWeight: '600',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  categoryChip: {
    backgroundColor: '#F2EFEA',
  },
  categoryChipActive: {
    backgroundColor: colors.primary,
  },
  categoryChipText: {
    fontFamily: typography.sansMedium,
    color: '#48484A',
  },
  categoryChipTextActive: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  textAreaInput: {
    backgroundColor: '#FAF8F5',
    borderWidth: 1,
    borderColor: '#ECE7DE',
    fontFamily: typography.sansRegular,
    color: '#1C1C1E',
    textAlignVertical: 'top',
  },
  submitBtn: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  submitBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  contactCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF8F5',
    borderWidth: 1,
    borderColor: '#ECE7DE',
  },
  contactCardTitle: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  contactCardDesc: {
    fontFamily: typography.sansRegular,
    color: '#78787E',
    marginTop: 2,
  },
  txCard: {
    backgroundColor: '#FAF8F5',
    borderWidth: 1,
    borderColor: '#ECE6DC',
  },
  txTitle: {
    flex: 1,
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '600',
    marginRight: 8,
  },
  txAmount: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
  txDate: {
    fontFamily: typography.sansRegular,
    color: '#78787E',
  },
  statusPill: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusPillText: {
    fontFamily: typography.sansBold,
    color: '#2E7D32',
    fontWeight: '700',
  },
  policyTextWrap: {
    paddingVertical: 4,
  },
  policyHeading: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  policyBody: {
    fontFamily: typography.sansRegular,
    color: '#48484A',
    lineHeight: 18,
    marginTop: 3,
  },
});
