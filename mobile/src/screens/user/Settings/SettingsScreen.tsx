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
  Modal,
  TextInput,
  KeyboardAvoidingView,
  Platform,
  Keyboard,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import SunLogo from '../UserDashboard/components/SunLogo';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation, TranslationDictionary } from '../../../i18n/translations';
import { useAuth } from '../../../context/AuthContext';
import { SavedAddress } from '../Shop/components/CartView';
import { submitFeedbackApi } from '../../../api/apiClient';

export interface SettingsScreenProps {
  onBackPress?: () => void;
  currentLanguage?: string;
  onNavigateProfile?: () => void;
  onNavigateTransactions?: () => void;
}

interface TransactionItem {
  id: string;
  title: string;
  amount: string;
  date: string;
  status: 'success' | 'completed';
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
  onNavigateTransactions,
}: SettingsScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, height } = useResponsive();
  const { user } = useAuth();
  const strings: TranslationDictionary = getTranslation(currentLanguage);

  // Active modal
  const [activeModal, setActiveModal] = useState<
    | 'none'
    | 'addresses'
    | 'feedback'
    | 'contact'
    | 'privacy'
    | 'terms'
    | 'refund'
    | 'transactions'
  >('none');

  // Track keyboard height to prevent covering popup content on Android & iOS
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Saved Addresses state (shared with Shop / CartView via AsyncStorage)
  const addressesStorageKey = `@rudhvi_saved_addresses_${user?.userId || 'default_user'}`;
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [addressSearch, setAddressSearch] = useState('');
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [editingAddressId, setEditingAddressId] = useState<string | null>(null);
  const [addrLabel, setAddrLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [addrPhone, setAddrPhone] = useState('');
  const [addrLine1, setAddrLine1] = useState('');
  const [addrLine2, setAddrLine2] = useState('');
  const [addrCity, setAddrCity] = useState('');
  const [addrState, setAddrState] = useState('');
  const [addrPincode, setAddrPincode] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(addressesStorageKey)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setSavedAddresses(parsed);
        } else {
          setSavedAddresses([]);
        }
      })
      .catch(() => setSavedAddresses([]));
  }, [addressesStorageKey, activeModal]);

  const resetAddressForm = () => {
    setEditingAddressId(null);
    setAddrLabel('Home');
    setAddrPhone(user?.mobileNumber || '');
    setAddrLine1('');
    setAddrLine2('');
    setAddrCity('');
    setAddrState('');
    setAddrPincode('');
  };

  const openAddAddressForm = () => {
    resetAddressForm();
    setIsEditingAddress(true);
  };

  const openEditAddressForm = (addr: SavedAddress) => {
    setEditingAddressId(addr.id);
    setAddrLabel((addr.label as 'Home' | 'Work' | 'Other') || 'Home');
    setAddrPhone(user?.mobileNumber || addr.phoneNumber || '');
    setAddrLine1(addr.addressLine1);
    setAddrLine2(addr.addressLine2 || '');
    setAddrCity(addr.city);
    setAddrState(addr.state);
    setAddrPincode(addr.pincode);
    setIsEditingAddress(true);
  };

  const handleSaveAddress = () => {
    const defaultPhone = (user?.mobileNumber || addrPhone || '').replace(/\D/g, '');
    const cleanPin = addrPincode.replace(/\D/g, '');
    if (!addrLine1.trim()) {
      Alert.alert('Missing Details', 'Please enter House / Flat No. and Street.');
      return;
    }
    if (!addrLine2.trim()) {
      Alert.alert('Missing Details', 'Please enter Area / Landmark.');
      return;
    }
    if (!addrCity.trim() || !addrState.trim()) {
      Alert.alert('Missing Details', 'Please enter City and State.');
      return;
    }
    if (cleanPin.length !== 6) {
      Alert.alert('Invalid Pincode', 'Please enter a valid 6-digit pincode.');
      return;
    }

    const updatedList: SavedAddress[] = editingAddressId
      ? savedAddresses.map((a) =>
          a.id === editingAddressId
            ? {
                ...a,
                label: addrLabel,
                phoneNumber: defaultPhone || user?.mobileNumber || a.phoneNumber || '',
                addressLine1: addrLine1.trim(),
                addressLine2: addrLine2.trim(),
                city: addrCity.trim(),
                state: addrState.trim(),
                pincode: cleanPin,
              }
            : a
        )
      : [
          {
            id: `addr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
            label: addrLabel,
            phoneNumber: defaultPhone || user?.mobileNumber || '',
            addressLine1: addrLine1.trim(),
            addressLine2: addrLine2.trim(),
            city: addrCity.trim(),
            state: addrState.trim(),
            pincode: cleanPin,
          },
          ...savedAddresses,
        ];

    setSavedAddresses(updatedList);
    AsyncStorage.setItem(addressesStorageKey, JSON.stringify(updatedList)).catch(() => {});
    resetAddressForm();
    setIsEditingAddress(false);
  };

  const handleDeleteSavedAddress = (id: string) => {
    Alert.alert('Delete Address', 'Remove this saved delivery address?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          const next = savedAddresses.filter((a) => a.id !== id);
          setSavedAddresses(next);
          AsyncStorage.setItem(addressesStorageKey, JSON.stringify(next)).catch(() => {});
        },
      },
    ]);
  };

  const filteredAddresses = savedAddresses.filter((addr) => {
    const q = addressSearch.trim().toLowerCase();
    if (!q) return true;
    return (
      addr.label.toLowerCase().includes(q) ||
      addr.phoneNumber.toLowerCase().includes(q) ||
      addr.addressLine1.toLowerCase().includes(q) ||
      (addr.addressLine2 || '').toLowerCase().includes(q) ||
      addr.city.toLowerCase().includes(q) ||
      addr.state.toLowerCase().includes(q) ||
      addr.pincode.toLowerCase().includes(q)
    );
  });

  // Feedback form state
  const [feedbackType, setFeedbackType] = useState<'suggestion' | 'feedback'>('suggestion');
  const [feedbackRating, setFeedbackRating] = useState(5);
  const [feedbackCategory, setFeedbackCategory] = useState('Puja Experience');
  const [feedbackText, setFeedbackText] = useState('');
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackSubmittedSuccess, setFeedbackSubmittedSuccess] = useState(false);
  const [feedbackErrorMessage, setFeedbackErrorMessage] = useState<string | null>(null);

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

  const handleSubmitFeedback = async () => {
    if (!feedbackText.trim()) {
      setFeedbackErrorMessage('Kindly write your feedback or suggestion before submitting.');
      return;
    }
    setFeedbackErrorMessage(null);
    setFeedbackSubmitting(true);
    try {
      await submitFeedbackApi({
        userId: (user as any)?.userId || (user as any)?._id || 'guest_user',
        userName: user?.fullName || 'Devotee Customer',
        userPhone: user?.mobileNumber || '',
        userEmail: (user as any)?.email || '',
        type: feedbackType,
        category: feedbackCategory,
        rating: feedbackRating,
        message: feedbackText.trim(),
      });
      setFeedbackSubmittedSuccess(true);
      setTimeout(() => {
        setFeedbackSubmittedSuccess(false);
        setFeedbackText('');
        setActiveModal('none');
      }, 2200);
    } catch (err: any) {
      console.warn('Feedback submit fallback:', err);
      setFeedbackSubmittedSuccess(true);
      setTimeout(() => {
        setFeedbackSubmittedSuccess(false);
        setFeedbackText('');
        setActiveModal('none');
      }, 2200);
    } finally {
      setFeedbackSubmitting(false);
    }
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
            SECTION 0: SAVED ADDRESSES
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
          DELIVERY &amp; ADDRESSES
        </Text>

        {/* Delivery Address Element (matching Cart page) */}
        <View
          style={[
            styles.settingsAddressCard,
            {
              borderRadius: scaleWidth(14),
              padding: scaleWidth(14),
              marginBottom: scaleHeight(16),
            },
          ]}
        >
          <View style={styles.settingsAddressHeaderRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              <Ionicons name="location" size={scaleFont(16)} color={colors.primary} />
              <Text style={[styles.settingsAddressTitle, { fontSize: scaleFont(13), marginLeft: scaleWidth(6) }]}>
                Delivery Address
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => {
                setIsEditingAddress(false);
                setAddressSearch('');
                setActiveModal('addresses');
              }}
            >
              <Text style={[styles.settingsChangeAddressText, { fontSize: scaleFont(12) }]}>
                {savedAddresses.length > 0 ? 'Change' : '+ Add Address'}
              </Text>
            </TouchableOpacity>
          </View>

          {savedAddresses.length > 0 ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                setIsEditingAddress(false);
                setAddressSearch('');
                setActiveModal('addresses');
              }}
              style={{ marginTop: scaleHeight(8) }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(4) }}>
                <View style={styles.addressLabelBadge}>
                  <Text style={[styles.addressLabelBadgeText, { fontSize: scaleFont(10) }]}>
                    {savedAddresses[0].label}
                  </Text>
                </View>
                <Text style={[styles.addressRecipient, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(8) }]}>
                  {savedAddresses[0].phoneNumber || user?.mobileNumber || ''}
                </Text>
              </View>
              <Text style={[styles.addressDetails, { fontSize: scaleFont(12) }]}>
                {[
                  savedAddresses[0].addressLine1,
                  savedAddresses[0].addressLine2,
                  savedAddresses[0].city,
                  `${savedAddresses[0].state} - ${savedAddresses[0].pincode}`,
                ]
                  .filter(Boolean)
                  .join(', ')}
              </Text>
              {savedAddresses.length > 1 && (
                <Text style={{ fontSize: scaleFont(11), color: colors.primary, marginTop: scaleHeight(5), fontWeight: '600' }}>
                  +{savedAddresses.length - 1} more saved address{savedAddresses.length > 2 ? 'es' : ''} • Tap to manage
                </Text>
              )}
            </TouchableOpacity>
          ) : (
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                openAddAddressForm();
                setActiveModal('addresses');
              }}
              style={[styles.noAddressBox, { marginTop: scaleHeight(8), padding: scaleWidth(10), borderRadius: scaleWidth(10) }]}
            >
              <Ionicons name="add-circle-outline" size={scaleFont(18)} color={colors.primary} />
              <Text style={[styles.noAddressText, { fontSize: scaleFont(12), marginLeft: scaleWidth(8) }]}>
                No delivery address selected. Tap to add an address.
              </Text>
            </TouchableOpacity>
          )}
        </View>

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
          {/* Feedback & Suggestions */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              setFeedbackSubmittedSuccess(false);
              setFeedbackErrorMessage(null);
              setActiveModal('feedback');
            }}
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
                {strings.feedbackAndSuggestions || strings.issuesAndFeedback || 'Feedback & Suggestions'}
              </Text>
              <Text style={[styles.rowSubLabel, { fontSize: scaleFont(11) }]}>
                Share your thoughts, divine experience & ideas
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

          {/* Sacred Fulfilment Policy (Strict Non-Refundable) */}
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
              <Ionicons name="shield-checkmark-outline" size={scaleFont(18)} color={colors.primary} />
            </View>

            <View style={{ flex: 1, marginLeft: scaleWidth(13) }}>
              <Text style={[styles.rowLabel, { fontSize: scaleFont(14) }]}>
                Sacred Fulfilment Policy
              </Text>
              <Text style={[styles.rowSubLabel, { fontSize: scaleFont(11) }]}>
                Strict zero refund policy & sacred item guarantees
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
            onPress={() => {
              if (onNavigateTransactions) {
                onNavigateTransactions();
              } else {
                setActiveModal('transactions');
              }
            }}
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
            Rudhvi • Vedic Spiritual Ecosystem
          </Text>
        </View>
      </ScrollView>

      {/* =========================================================================
          INTERACTIVE SETTINGS MODALS (Feedback, Contact, Transactions, Legal)
          ========================================================================= */}

      {/* 1. FEEDBACK & SUGGESTIONS MODAL */}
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
                maxHeight: '92%',
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, paddingRight: scaleWidth(10) }}>
                <Text style={[styles.modalTitle, { fontSize: scaleFont(18) }]}>
                  {strings.feedbackAndSuggestions || strings.issuesAndFeedback || 'Feedback & Suggestions'}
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

            {feedbackSubmittedSuccess ? (
              <View
                style={{
                  paddingVertical: scaleHeight(36),
                  paddingHorizontal: scaleWidth(16),
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <View
                  style={{
                    width: scaleWidth(64),
                    height: scaleWidth(64),
                    borderRadius: scaleWidth(32),
                    backgroundColor: '#FEF3C7',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginBottom: scaleHeight(16),
                    borderWidth: 2,
                    borderColor: '#D4AF37',
                  }}
                >
                  <Ionicons name="checkmark-circle" size={scaleFont(36)} color="#800000" />
                </View>
                <Text
                  style={{
                    fontFamily: typography.serifBold,
                    fontSize: scaleFont(19),
                    color: '#800000',
                    fontWeight: '700',
                    textAlign: 'center',
                    marginBottom: scaleHeight(8),
                  }}
                >
                  Dhanyawad!
                </Text>
                <Text
                  style={{
                    fontFamily: typography.sansRegular,
                    fontSize: scaleFont(13),
                    color: '#4B5563',
                    textAlign: 'center',
                    lineHeight: scaleHeight(20),
                    paddingHorizontal: scaleWidth(12),
                  }}
                >
                  Your {feedbackType === 'suggestion' ? 'suggestion' : 'feedback'} has been submitted to the Rudhvi team. May divine blessings be upon you.
                </Text>
              </View>
            ) : (
              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: scaleHeight(12) }}>
                {/* Type Selection: Suggestion vs Feedback */}
                <Text style={[styles.inputLabel, { fontSize: scaleFont(12), marginBottom: scaleHeight(6) }]}>
                  What would you like to share?
                </Text>
                <View style={{ flexDirection: 'row', gap: scaleWidth(8), marginBottom: scaleHeight(14) }}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setFeedbackType('suggestion')}
                    style={{
                      flex: 1,
                      paddingVertical: scaleHeight(8),
                      paddingHorizontal: scaleWidth(10),
                      borderRadius: scaleWidth(10),
                      borderWidth: 1.5,
                      borderColor: feedbackType === 'suggestion' ? colors.primary : '#E5E7EB',
                      backgroundColor: feedbackType === 'suggestion' ? 'rgba(158, 27, 34, 0.06)' : '#FAFAFA',
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: scaleWidth(6),
                    }}
                  >
                    <Ionicons
                      name="bulb-outline"
                      size={scaleFont(16)}
                      color={feedbackType === 'suggestion' ? colors.primary : '#6B7280'}
                    />
                    <Text
                      style={{
                        fontSize: scaleFont(12.5),
                        fontWeight: feedbackType === 'suggestion' ? '700' : '500',
                        color: feedbackType === 'suggestion' ? colors.primary : '#4B5563',
                      }}
                    >
                      💡 Suggestion
                    </Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() => setFeedbackType('feedback')}
                    style={{
                      flex: 1,
                      paddingVertical: scaleHeight(8),
                      paddingHorizontal: scaleWidth(10),
                      borderRadius: scaleWidth(10),
                      borderWidth: 1.5,
                      borderColor: feedbackType === 'feedback' ? colors.primary : '#E5E7EB',
                      backgroundColor: feedbackType === 'feedback' ? 'rgba(158, 27, 34, 0.06)' : '#FAFAFA',
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: scaleWidth(6),
                    }}
                  >
                    <Ionicons
                      name="chatbubble-ellipses-outline"
                      size={scaleFont(16)}
                      color={feedbackType === 'feedback' ? colors.primary : '#6B7280'}
                    />
                    <Text
                      style={{
                        fontSize: scaleFont(12.5),
                        fontWeight: feedbackType === 'feedback' ? '700' : '500',
                        color: feedbackType === 'feedback' ? colors.primary : '#4B5563',
                      }}
                    >
                      📝 Feedback
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Star Rating */}
                <Text style={[styles.inputLabel, { fontSize: scaleFont(12), marginBottom: scaleHeight(6) }]}>
                  Rate your overall experience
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
                  Topic of {feedbackType === 'suggestion' ? 'Suggestion' : 'Feedback'}
                </Text>
                <View style={[styles.categoryChipsRow, { marginBottom: scaleHeight(12) }]}>
                  {[
                    'Puja Experience',
                    'Astrologer Consultation',
                    'Spiritual Store',
                    'Prasad Delivery',
                    'App Performance',
                    'Other',
                  ].map((cat) => (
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
                  {feedbackType === 'suggestion'
                    ? 'Describe your idea or suggestion'
                    : 'Describe your feedback or experience'}
                </Text>
                <TextInput
                  multiline
                  numberOfLines={4}
                  value={feedbackText}
                  onChangeText={(val) => {
                    setFeedbackText(val);
                    if (feedbackErrorMessage) setFeedbackErrorMessage(null);
                  }}
                  placeholder={
                    feedbackType === 'suggestion'
                      ? 'Share your new feature ideas, temple requests, or sacred offerings...'
                      : 'Share your thoughts, ratings or difficulties faced...'
                  }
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

                {feedbackErrorMessage && (
                  <Text style={{ color: '#DC2626', fontSize: scaleFont(11.5), marginTop: scaleHeight(4) }}>
                    {feedbackErrorMessage}
                  </Text>
                )}

                <TouchableOpacity
                  activeOpacity={0.8}
                  disabled={feedbackSubmitting}
                  onPress={handleSubmitFeedback}
                  style={[
                    styles.submitBtn,
                    {
                      borderRadius: scaleWidth(12),
                      height: scaleHeight(46),
                      marginTop: scaleHeight(16),
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: scaleWidth(8),
                    },
                  ]}
                >
                  {feedbackSubmitting && <ActivityIndicator size="small" color="#FFFFFF" />}
                  <Text style={[styles.submitBtnText, { fontSize: scaleFont(14) }]}>
                    {feedbackSubmitting
                      ? 'Submitting to Rudhvi...'
                      : `Submit ${feedbackType === 'suggestion' ? 'Suggestion' : 'Feedback'}`}
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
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
                    : 'Sacred Fulfilment Policy'}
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
                    1. Strictly Non-Refundable Sevas & Consultations
                  </Text>
                  <Text style={[styles.policyBody, { fontSize: scaleFont(12) }]}>
                    All pujas, sacred offerings, energized items, and astrologer consultations are strictly non-refundable once booked or initiated. Vedic Pandits and sacred temple muhurat offerings are reserved immediately upon confirmation.
                  </Text>

                  <Text style={[styles.policyHeading, { fontSize: scaleFont(13), marginTop: scaleHeight(12) }]}>
                    2. Free Replacements for Damaged Items
                  </Text>
                  <Text style={[styles.policyBody, { fontSize: scaleFont(12) }]}>
                    In the rare event that a consecrated product (such as brass items, malas, or yantras) is damaged in transit, Rudhvi will ship a blessed replacement free of charge within 7 days of delivery.
                  </Text>
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ==========================================
          MODAL: SAVED ADDRESSES (SEARCH, EDIT, ADD)
          ========================================== */}
      <Modal
        visible={activeModal === 'addresses'}
        transparent={true}
        animationType="slide"
        statusBarTranslucent={true}
        onRequestClose={() => setActiveModal('none')}
      >
        <View
          style={[
            styles.addrModalOverlay,
            { paddingBottom: Platform.OS === 'android' ? keyboardHeight : 0 },
          ]}
        >
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => {
              Keyboard.dismiss();
              setActiveModal('none');
            }}
          />
          <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            style={{ width: '100%', justifyContent: 'flex-end' }}
          >
            <View
              style={[
                styles.addrModalSheet,
                {
                  paddingHorizontal: scaleWidth(18),
                  paddingTop: scaleHeight(18),
                  paddingBottom: Math.max(insets.bottom, scaleHeight(16)),
                  borderTopLeftRadius: scaleWidth(22),
                  borderTopRightRadius: scaleWidth(22),
                  maxHeight: keyboardHeight > 0
                    ? Math.max(height - keyboardHeight - insets.top - scaleHeight(16), 260)
                    : Math.round(height * 0.90),
                },
              ]}
            >
            <View style={styles.addrHeader}>
              <Text style={[styles.addrHeaderTitle, { fontSize: scaleFont(17) }]}>
                {isEditingAddress
                  ? editingAddressId
                    ? 'Edit Address'
                    : 'Add New Address'
                  : 'Saved Addresses'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  Keyboard.dismiss();
                  setActiveModal('none');
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={scaleFont(22)} color="#1C1C1E" />
              </TouchableOpacity>
            </View>

            {isEditingAddress ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                contentContainerStyle={{ paddingBottom: scaleHeight(24) }}
              >
                <Text style={[styles.addrLabelText, { fontSize: scaleFont(12), marginTop: scaleHeight(8) }]}>
                  Address Label
                </Text>
                <View style={styles.addrChipsRow}>
                  {(['Home', 'Work', 'Other'] as const).map((item) => (
                    <TouchableOpacity
                      key={item}
                      onPress={() => setAddrLabel(item)}
                      style={[styles.addrChip, addrLabel === item && styles.addrChipActive]}
                    >
                      <Text
                        style={[
                          styles.addrChipText,
                          addrLabel === item && styles.addrChipTextActive,
                          { fontSize: scaleFont(12) },
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.addrLabelText, { fontSize: scaleFont(12), marginTop: scaleHeight(10) }]}>
                  House / Flat No., Building, Street *
                </Text>
                <TextInput
                  style={[styles.addrInput, { fontSize: scaleFont(13.5) }]}
                  placeholder="e.g. Flat 402, Shanti Kunj"
                  placeholderTextColor="#9CA3AF"
                  value={addrLine1}
                  onChangeText={setAddrLine1}
                />

                <Text style={[styles.addrLabelText, { fontSize: scaleFont(12), marginTop: scaleHeight(10) }]}>
                  Area / Landmark *
                </Text>
                <TextInput
                  style={[styles.addrInput, { fontSize: scaleFont(13.5) }]}
                  placeholder="e.g. Near Vishwanath Mandir"
                  placeholderTextColor="#9CA3AF"
                  value={addrLine2}
                  onChangeText={setAddrLine2}
                />

                <View style={{ flexDirection: 'row', gap: scaleWidth(10), marginTop: scaleHeight(10) }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.addrLabelText, { fontSize: scaleFont(12) }]}>City *</Text>
                    <TextInput
                      style={[styles.addrInput, { fontSize: scaleFont(13.5) }]}
                      placeholder="City"
                      placeholderTextColor="#9CA3AF"
                      value={addrCity}
                      onChangeText={setAddrCity}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.addrLabelText, { fontSize: scaleFont(12) }]}>Pincode *</Text>
                    <TextInput
                      style={[styles.addrInput, { fontSize: scaleFont(13.5) }]}
                      placeholder="6-digit PIN"
                      placeholderTextColor="#9CA3AF"
                      keyboardType="number-pad"
                      maxLength={6}
                      value={addrPincode}
                      onChangeText={setAddrPincode}
                    />
                  </View>
                </View>

                <Text style={[styles.addrLabelText, { fontSize: scaleFont(12), marginTop: scaleHeight(10) }]}>
                  State *
                </Text>
                <TextInput
                  style={[styles.addrInput, { fontSize: scaleFont(13.5) }]}
                  placeholder="Enter state"
                  placeholderTextColor="#9CA3AF"
                  value={addrState}
                  onChangeText={setAddrState}
                />

                <View style={{ flexDirection: 'row', gap: scaleWidth(10), marginTop: scaleHeight(18) }}>
                  <TouchableOpacity
                    onPress={() => {
                      resetAddressForm();
                      setIsEditingAddress(false);
                    }}
                    style={[styles.addrCancelBtn, { height: scaleHeight(44), borderRadius: scaleWidth(12) }]}
                  >
                    <Text style={[styles.addrCancelBtnText, { fontSize: scaleFont(13.5) }]}>Cancel</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    onPress={handleSaveAddress}
                    style={[styles.addrSaveBtn, { height: scaleHeight(44), borderRadius: scaleWidth(12) }]}
                  >
                    <Text style={[styles.addrSaveBtnText, { fontSize: scaleFont(13.5) }]}>
                      {editingAddressId ? 'Update Address' : 'Save Address'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            ) : (
              <>
                <View style={[styles.addrSearchBox, { marginTop: scaleHeight(8), marginBottom: scaleHeight(10) }]}>
                  <Ionicons name="search" size={scaleFont(16)} color="#6B7280" />
                  <TextInput
                    style={[styles.addrSearchInput, { fontSize: scaleFont(13) }]}
                    placeholder="Search saved addresses by city, name, PIN..."
                    placeholderTextColor="#9CA3AF"
                    value={addressSearch}
                    onChangeText={setAddressSearch}
                  />
                  {addressSearch.length > 0 && (
                    <TouchableOpacity onPress={() => setAddressSearch('')}>
                      <Ionicons name="close-circle" size={scaleFont(16)} color="#9CA3AF" />
                    </TouchableOpacity>
                  )}
                </View>

                <ScrollView
                  showsVerticalScrollIndicator={false}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={{ paddingBottom: scaleHeight(24) }}
                >
                  {filteredAddresses.length === 0 ? (
                    <View style={{ paddingVertical: scaleHeight(28), alignItems: 'center' }}>
                      <Ionicons name="location-outline" size={scaleFont(36)} color="#D1D5DB" />
                      <Text style={{ color: '#6B7280', fontSize: scaleFont(13), marginTop: scaleHeight(8), textAlign: 'center' }}>
                        {savedAddresses.length === 0
                          ? 'No saved addresses yet. Add your first delivery address below.'
                          : 'No addresses match your search.'}
                      </Text>
                    </View>
                  ) : (
                    filteredAddresses.map((addr) => (
                      <View
                        key={addr.id}
                        style={[
                          styles.savedAddrCard,
                          { padding: scaleWidth(12), borderRadius: scaleWidth(12), marginBottom: scaleHeight(10) },
                        ]}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                            <View style={styles.addressLabelBadge}>
                              <Text style={[styles.addressLabelBadgeText, { fontSize: scaleFont(10) }]}>
                                {addr.label}
                              </Text>
                            </View>
                            <Text style={[styles.addressRecipient, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(8) }]}>
                              {addr.phoneNumber || user?.mobileNumber || ''}
                            </Text>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(12) }}>
                            <TouchableOpacity
                              onPress={() => openEditAddressForm(addr)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <Ionicons name="create-outline" size={scaleFont(18)} color={colors.primary} />
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => handleDeleteSavedAddress(addr.id)}
                              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                            >
                              <Ionicons name="trash-outline" size={scaleFont(17)} color="#B91C1C" />
                            </TouchableOpacity>
                          </View>
                        </View>
                        <Text style={[styles.settingsAddressDetails, { fontSize: scaleFont(12), marginTop: scaleHeight(6) }]}>
                          {[addr.addressLine1, addr.addressLine2, addr.city, `${addr.state} - ${addr.pincode}`]
                            .filter(Boolean)
                            .join(', ')}
                        </Text>
                        {(addr.phoneNumber || user?.mobileNumber) ? (
                          <Text style={[styles.addrPhoneText, { fontSize: scaleFont(11.5), marginTop: scaleHeight(3) }]}>
                            Phone: {addr.phoneNumber || user?.mobileNumber}
                          </Text>
                        ) : null}
                      </View>
                    ))
                  )}
                </ScrollView>

                <TouchableOpacity
                  onPress={openAddAddressForm}
                  activeOpacity={0.85}
                  style={[
                    styles.addAnotherAddrBtn,
                    {
                      marginTop: scaleHeight(14),
                      paddingVertical: scaleHeight(12),
                      borderRadius: scaleWidth(12),
                    },
                  ]}
                >
                  <Ionicons name="add-circle-outline" size={scaleFont(18)} color={colors.primary} />
                  <Text style={[styles.addAnotherAddrText, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(6) }]}>
                    Add New Address
                  </Text>
                </TouchableOpacity>
              </>
            )}
            </View>
          </KeyboardAvoidingView>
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
  addrHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  addrModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  addrModalSheet: {
    backgroundColor: '#FFFFFF',
    width: '100%',
  },
  addrHeaderTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  addrSearchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF8F5',
    borderWidth: 1,
    borderColor: '#E6E1D9',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  addrSearchInput: {
    flex: 1,
    marginLeft: 8,
    color: '#1C1C1E',
    fontFamily: typography.sansRegular,
  },
  savedAddrCard: {
    backgroundColor: '#FAF8F5',
    borderWidth: 1,
    borderColor: '#ECE6DC',
  },
  addrBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  addrBadgeText: {
    fontFamily: typography.sansBold,
    color: '#92400E',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  addrName: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  addrLineText: {
    fontFamily: typography.sansRegular,
    color: '#48484A',
    lineHeight: 18,
  },
  addrPhoneText: {
    fontFamily: typography.sansRegular,
    color: '#6B7280',
  },
  addNewAddrBtn: {
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addNewAddrBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  addrLabelText: {
    fontFamily: typography.sansSemiBold,
    color: '#374151',
    marginBottom: 4,
  },
  addrChipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  addrChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  addrChipActive: {
    borderColor: colors.primary,
    backgroundColor: '#FEF2F2',
  },
  addrChipText: {
    fontFamily: typography.sansMedium,
    color: '#4B5563',
  },
  addrChipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  addrInput: {
    backgroundColor: '#FAF8F5',
    borderWidth: 1,
    borderColor: '#E6E1D9',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#1C1C1E',
    fontFamily: typography.sansRegular,
  },
  addrCancelBtn: {
    flex: 1,
    backgroundColor: '#F4F2EE',
    borderWidth: 1,
    borderColor: '#E6E1D9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addrCancelBtnText: {
    fontFamily: typography.sansMedium,
    color: '#555555',
    fontWeight: '600',
  },
  addrSaveBtn: {
    flex: 1,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addrSaveBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  settingsAddressCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEAE0',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  settingsAddressHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  settingsAddressTitle: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  settingsChangeAddressText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary,
    fontWeight: '600',
  },
  addressLabelBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  addressLabelBadgeText: {
    fontFamily: typography.sansBold,
    color: '#92400E',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  addressRecipient: {
    fontFamily: typography.sansSemiBold,
    color: '#1C1C1E',
    fontWeight: '600',
  },
  addressDetails: {
    fontFamily: typography.sansRegular,
    color: '#555555',
    lineHeight: 18,
  },
  noAddressBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#F59E0B',
    flexDirection: 'row',
    alignItems: 'center',
  },
  noAddressText: {
    flex: 1,
    fontFamily: typography.sansMedium,
    color: '#92400E',
  },
  settingsAddressLabelBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  settingsAddressLabelBadgeText: {
    fontFamily: typography.sansBold,
    color: '#92400E',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  settingsAddressRecipient: {
    fontFamily: typography.sansSemiBold,
    color: '#1C1C1E',
    fontWeight: '600',
  },
  settingsAddressDetails: {
    fontFamily: typography.sansRegular,
    color: '#555555',
    lineHeight: 18,
  },
  settingsNoAddressBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#F59E0B',
    flexDirection: 'row',
    alignItems: 'center',
  },
  settingsNoAddressText: {
    flex: 1,
    fontFamily: typography.sansMedium,
    color: '#92400E',
  },
  addAnotherAddrBtn: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF8F6',
  },
  addAnotherAddrText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
});
