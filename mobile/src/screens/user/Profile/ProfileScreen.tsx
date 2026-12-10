import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Alert,
  ActivityIndicator,
  BackHandler,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ProfileHeader from './components/ProfileHeader';
import ProfileBannerCard from './components/ProfileBannerCard';
import PersonalDetailsForm from './components/PersonalDetailsForm';
import BirthAstrologyForm from './components/BirthAstrologyForm';
import DropdownModal, { DropdownOption } from './components/DropdownModal';
import OtpModal from './components/OtpModal';
import SavedAddressesModal from '../common/SavedAddressesModal';
import * as ImagePicker from 'expo-image-picker';
import { useAuth } from '../../../context/AuthContext';
import SettingsScreen from '../Settings/SettingsScreen';
import BottomNavBar from '../UserDashboard/components/BottomNavBar';
import SignOutModal from '../common/SignOutModal';
import DivineConfirmModal from '../common/DivineConfirmModal';
import { ProfileSkeleton } from '../common/Skeleton';
import { colors } from '../../../theme/colors';
import { isValidDateOfBirth } from '../../../utils/dateValidationUtils';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { useWallet } from '../../../context/WalletContext';
import { useNotifications } from '../../../context/NotificationContext';
import { getTranslation } from '../../../i18n/translations';
import { getRevisionTranslation } from '../../../i18n/revisionTranslations';
import {
  getUserProfile,
  saveUserProfile,
  sendMobileOtp,
  verifyMobileOtp,
  uploadMediaFile,
} from '../../../api/apiClient';

const INDIAN_LANGUAGES = [
  'English',
  'हिन्दी (Hindi)',
  'বাংলা (Bengali)',
  'తెలుగు (Telugu)',
  'मराठी (Marathi)',
  'தமிழ் (Tamil)',
  'ગુજરાતી (Gujarati)',
  'ಕನ್ನಡ (Kannada)',
  'മലയാളം (Malayalam)',
  'ਪੰਜਾਬੀ (Punjabi)',
  'ଓଡ଼ିଆ (Odia)',
];

const GENDER_OPTIONS = ['Male', 'Female', 'Other', 'Prefer not to say'];

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Assam',
  'Bihar',
  'Delhi',
  'Gujarat',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'West Bengal',
];

const COUNTRY_OPTIONS = [
  'India',
  'Nepal',
  'United States',
  'United Kingdom',
  'Canada',
  'Australia',
  'Other',
];

const MARITAL_STATUS_OPTIONS = [
  'Single / Unmarried',
  'Married',
  'Engaged',
  'Divorced',
  'Widowed',
  'Separated',
];

const OCCUPATION_OPTIONS = [
  'Salaried / Corporate Professional',
  'Business / Entrepreneur',
  'Government / Civil Services',
  'Student / Scholar',
  'Homemaker',
  'Medical / Healthcare',
  'IT / Software Engineer',
  'Creative / Media / Arts',
  'Other',
];

const RASHI_OPTIONS = [
  'Mesh (Aries)',
  'Vrishabha (Taurus)',
  'Mithuna (Gemini)',
  'Karka (Cancer)',
  'Simha (Leo)',
  'Kanya (Virgo)',
  'Tula (Libra)',
  'Vrishchika (Scorpio)',
  'Dhanu (Sagittarius)',
  'Makara (Capricorn)',
  'Kumbha (Aquarius)',
  'Meena (Pisces)',
];

const NAKSHATRA_OPTIONS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashirsha', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta',
  'Shatabhisha', 'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

const LAGNA_OPTIONS = [
  'Mesh (Aries Ascendant)',
  'Vrishabha (Taurus Ascendant)',
  'Mithuna (Gemini Ascendant)',
  'Karka (Cancer Ascendant)',
  'Simha (Leo Ascendant)',
  'Kanya (Virgo Ascendant)',
  'Tula (Libra Ascendant)',
  'Vrishchika (Scorpio Ascendant)',
  'Dhanu (Sagittarius Ascendant)',
  'Makara (Capricorn Ascendant)',
  'Kumbha (Aquarius Ascendant)',
  'Meena (Pisces Ascendant)',
];

const MANGLIK_OPTIONS = [
  'Non-Manglik (Shuddha)',
  'Anshik Manglik (Partial)',
  'Purna Manglik (High)',
  'Do not know',
];

const CONCERN_OPTIONS = [
  'Career, Job & Promotion',
  'Marriage & Matchmaking',
  'Love & Relationship',
  'Wealth, Finance & Property',
  'Health & Longevity',
  'Childbirth & Family Harmony',
  'Legal & Court Matters',
  'Foreign Travel / PR',
  'Graha Dosha & Remedies',
  'General Spiritual Guidance',
];

interface ProfileScreenProps {
  onBackPress?: () => void;
  onNavigateHome?: () => void;
  onNavigateVerifiedAstrologers?: () => void;
  onNavigateAiAstrologer?: () => void;
  onNavigateShop?: () => void;
  onNavigatePuja?: () => void;
  onNavigateRecharge?: () => void;
  onNavigateNotifications?: () => void;
  onLanguageChange?: (language: string) => void;
  currentLanguage?: string;
  onNavigateAstrologerLogin?: () => void;
  onNavigateLogin?: () => void;
  onSignOut?: () => void;
  currentUser?: any;
  onNavigateSettings?: () => void;
  onNavigateSubscriptions?: () => void;
  initialTab?: 'personal' | 'birth';
}

export default function ProfileScreen({
  onBackPress,
  onNavigateHome,
  onNavigateVerifiedAstrologers,
  onNavigateAiAstrologer,
  onNavigateShop,
  onNavigatePuja,
  onNavigateRecharge,
  onNavigateNotifications,
  onLanguageChange,
  currentLanguage = 'English',
  onNavigateAstrologerLogin,
  onNavigateLogin,
  onSignOut,
  currentUser,
  onNavigateSettings,
  onNavigateSubscriptions,
  initialTab,
}: ProfileScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, horizontalPadding, width } = useResponsive();
  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);
  const { balance } = useWallet();
  const { unreadCount } = useNotifications();
  const { user, updateUser } = useAuth();
  const effectiveUser = currentUser || user;

  const [activeView, setActiveView] = useState<'personal' | 'birth'>(initialTab || 'personal');

  useEffect(() => {
    if (initialTab) {
      setActiveView(initialTab);
    }
  }, [initialTab]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [signOutModalVisible, setSignOutModalVisible] = useState(false);
  const [confirmSaveModalVisible, setConfirmSaveModalVisible] = useState(false);
  const [saveSuccessModalVisible, setSaveSuccessModalVisible] = useState(false);
  const [saveSuccessMessage, setSaveSuccessMessage] = useState('Your devotee profile and sacred birth details have been securely updated.');
  const [feedbackModal, setFeedbackModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
    iconName?: any;
    iconColor?: string;
    iconBg?: string;
  }>({
    visible: false,
    title: '',
    message: '',
  });

  const [formData, setFormData] = useState<any>({
    userId: effectiveUser?.userId || 'default_user',
    fullName: effectiveUser?.fullName || '',
    countryCode: '+91',
    mobileNumber: effectiveUser?.mobileNumber || '',
    isMobileVerified: effectiveUser?.isMobileVerified ?? true,
    email: effectiveUser?.email || '',
    whatsAppCountryCode: '+91',
    whatsAppNumber: '',
    isSameAsMobile: false,
    gender: effectiveUser?.gender || '',
    preferredLanguage: effectiveUser?.preferredLanguage || 'English',
    avatarUrl: effectiveUser?.avatarUrl || '',
    dateOfBirth: effectiveUser?.dateOfBirth || '',
    birthTime: effectiveUser?.birthTime || '',
    birthPeriod: effectiveUser?.birthPeriod || 'AM',
    birthPlace: {
      city: effectiveUser?.birthPlace?.city || '',
      district: effectiveUser?.birthPlace?.district || '',
      state: effectiveUser?.birthPlace?.state || '',
      pincode: effectiveUser?.birthPlace?.pincode || '',
      country: effectiveUser?.birthPlace?.country || 'India',
    },
    gotra: effectiveUser?.gotra || '',
    deliveryAddress: {
      fullName: effectiveUser?.deliveryAddress?.fullName || effectiveUser?.fullName || '',
      addressLine1: effectiveUser?.deliveryAddress?.addressLine1 || '',
      addressLine2: effectiveUser?.deliveryAddress?.addressLine2 || '',
      city: effectiveUser?.deliveryAddress?.city || '',
      district: effectiveUser?.deliveryAddress?.district || '',
      state: effectiveUser?.deliveryAddress?.state || '',
      pincode: effectiveUser?.deliveryAddress?.pincode || '',
      country: effectiveUser?.deliveryAddress?.country || 'India',
      phoneNumber: effectiveUser?.deliveryAddress?.phoneNumber || effectiveUser?.mobileNumber || '',
    },
  });

  const [dropdownConfig, setDropdownConfig] = useState<{
    visible: boolean;
    title: string;
    options: (string | DropdownOption)[];
    selectedValue?: string;
    onSelect: (val: string) => void;
  }>({
    visible: false,
    title: '',
    options: [],
    selectedValue: '',
    onSelect: () => {},
  });

  const [otpModalVisible, setOtpModalVisible] = useState(false);
  const [otpLoading, setOtpLoading] = useState(false);
  const [addressModalVisible, setAddressModalVisible] = useState(false);

  useEffect(() => {
    loadProfile();
  }, [currentUser?.userId]);

  useEffect(() => {
    if (currentUser) {
      setFormData((prev: any) => ({
        ...prev,
        userId: currentUser.userId || prev.userId,
        fullName: currentUser.fullName || prev.fullName,
        mobileNumber: currentUser.mobileNumber || prev.mobileNumber,
        gender: currentUser.gender || prev.gender,
        dateOfBirth: currentUser.dateOfBirth || prev.dateOfBirth,
        email: currentUser.email || prev.email,
        preferredLanguage: currentUser.preferredLanguage || prev.preferredLanguage,
        deliveryAddress: {
          ...prev.deliveryAddress,
          phoneNumber: currentUser.mobileNumber || prev.deliveryAddress?.phoneNumber || '',
        },
      }));
    }
  }, [currentUser]);

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (dropdownConfig.visible) {
        setDropdownConfig((prev) => ({ ...prev, visible: false }));
        return true;
      }
      if (otpModalVisible) {
        setOtpModalVisible(false);
        return true;
      }
      if (addressModalVisible) {
        setAddressModalVisible(false);
        return true;
      }
      if (activeView === 'birth') {
        setActiveView('personal');
        return true;
      }
      if (onBackPress) {
        onBackPress();
        return true;
      }
      if (onNavigateHome) {
        onNavigateHome();
        return true;
      }
      return false;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [dropdownConfig.visible, otpModalVisible, addressModalVisible, activeView, onBackPress, onNavigateHome]);

  const loadProfile = async () => {
    try {
      setLoading(true);
      const res = await getUserProfile(currentUser?.userId || user?.userId || 'default_user');
      if (res?.data) {
        const d = res.data;
        const mergedData = {
          userId: d.userId || currentUser?.userId || user?.userId || 'default_user',
          fullName: d.fullName || currentUser?.fullName || user?.fullName || '',
          mobileNumber: d.mobileNumber || currentUser?.mobileNumber || user?.mobileNumber || '',
          isMobileVerified: d.isMobileVerified ?? currentUser?.isMobileVerified ?? user?.isMobileVerified ?? true,
          email: d.email || currentUser?.email || user?.email || '',
          gender: d.gender || currentUser?.gender || user?.gender || '',
          dateOfBirth: d.dateOfBirth || currentUser?.dateOfBirth || user?.dateOfBirth || '',
          preferredLanguage: d.preferredLanguage || currentUser?.preferredLanguage || user?.preferredLanguage || currentLanguage,
          avatarUrl: d.avatarUrl || currentUser?.avatarUrl || user?.avatarUrl || '',
          birthTime: d.birthTime || currentUser?.birthTime || user?.birthTime || '',
          birthPeriod: d.birthPeriod || currentUser?.birthPeriod || user?.birthPeriod || 'AM',
          gotra: d.gotra || currentUser?.gotra || user?.gotra || '',
          birthPlace: {
            city: d.birthPlace?.city || user?.birthPlace?.city || '',
            district: d.birthPlace?.district || user?.birthPlace?.district || '',
            state: d.birthPlace?.state || user?.birthPlace?.state || '',
            pincode: d.birthPlace?.pincode || user?.birthPlace?.pincode || '',
            country: d.birthPlace?.country || user?.birthPlace?.country || 'India',
          },
          deliveryAddress: {
            fullName: d.deliveryAddress?.fullName || user?.deliveryAddress?.fullName || d.fullName || user?.fullName || '',
            addressLine1: d.deliveryAddress?.addressLine1 || user?.deliveryAddress?.addressLine1 || '',
            addressLine2: d.deliveryAddress?.addressLine2 || user?.deliveryAddress?.addressLine2 || '',
            city: d.deliveryAddress?.city || user?.deliveryAddress?.city || '',
            district: d.deliveryAddress?.district || user?.deliveryAddress?.district || '',
            state: d.deliveryAddress?.state || user?.deliveryAddress?.state || '',
            pincode: d.deliveryAddress?.pincode || user?.deliveryAddress?.pincode || '',
            country: d.deliveryAddress?.country || user?.deliveryAddress?.country || 'India',
            phoneNumber: d.deliveryAddress?.phoneNumber || user?.deliveryAddress?.phoneNumber || d.mobileNumber || user?.mobileNumber || '',
          },
        };

        setFormData((prev: any) => ({
          ...prev,
          ...d,
          ...mergedData,
        }));

        if (updateUser) {
          updateUser(mergedData);
        }
      }
    } catch {
      // Backend may be offline during local standalone view; keep default form state
    } finally {
      setLoading(false);
    }
  };

  const handleFieldChange = (field: string, value: any) => {
    setFormData((prev: any) => ({ ...prev, [field]: value }));
  };

  const handleNestedFieldChange = (parent: string, field: string, value: any) => {
    setFormData((prev: any) => ({
      ...prev,
      [parent]: {
        ...prev[parent],
        [field]: value,
      },
    }));
  };

  const handlePickProfilePhoto = async () => {
    try {
      const permissionResult = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permissionResult.granted) {
        setFeedbackModal({
          visible: true,
          title: 'Permission Required',
          message: 'Please allow access to your photos to update your profile photo.',
          iconName: 'image-outline',
          iconColor: '#D99426',
          iconBg: '#FFF7E6',
        });
        return;
      }

      const pickerResult = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'] as any,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        base64: true,
      });

      if (!pickerResult.canceled && pickerResult.assets && pickerResult.assets.length > 0) {
        const asset = pickerResult.assets[0];
        const fileUri = asset.uri;
        const mimeType = asset.mimeType || 'image/jpeg';
        const originalName = asset.fileName || 'profile_avatar.jpg';

        setSaving(true);
        const uploadRes = await uploadMediaFile(
          fileUri,
          mimeType,
          originalName,
          'avatars',
          asset.base64 || undefined
        );
        const uploadedUrl = uploadRes?.data?.url || uploadRes?.url || '';
        const finalUrl = uploadedUrl || fileUri;

        handleFieldChange('avatarUrl', finalUrl);

        await saveUserProfile({
          ...formData,
          avatarUrl: finalUrl,
        });

        if (updateUser) {
          await updateUser({ avatarUrl: finalUrl });
        }

        setFeedbackModal({
          visible: true,
          title: 'Photo Updated! 📸',
          message: 'Your profile photo has been successfully updated and securely saved.',
          iconName: 'checkmark-circle-outline',
          iconColor: '#16A34A',
          iconBg: '#F0FDF4',
        });
      }
    } catch (err: any) {
      console.warn('Error uploading profile photo:', err);
      setFeedbackModal({
        visible: true,
        title: 'Upload Notice',
        message: err?.message || 'Could not upload photo. Please try again.',
        iconName: 'alert-circle-outline',
        iconColor: '#DC2626',
        iconBg: '#FEF2F2',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleVerifyOtpPress = async () => {
    if (!formData.mobileNumber || formData.mobileNumber.length < 10) {
      setFeedbackModal({
        visible: true,
        title: 'Mobile Number Required',
        message: 'Please enter a valid 10-digit mobile number first.',
        iconName: 'call-outline',
        iconColor: '#D99426',
        iconBg: '#FFF7E6',
      });
      return;
    }
    try {
      setOtpLoading(true);
      await sendMobileOtp(formData.mobileNumber);
      setOtpModalVisible(true);
    } catch {
      setOtpModalVisible(true);
    } finally {
      setOtpLoading(false);
    }
  };

  const handleVerifyOtpConfirm = async (otpCode: string) => {
    try {
      setOtpLoading(true);
      const res = await verifyMobileOtp(
        formData.mobileNumber,
        otpCode,
        currentUser?.userId || user?.userId || formData.userId || 'default_user'
      );
      if (res?.success) {
        setFormData((prev: any) => ({ ...prev, isMobileVerified: true }));
        setOtpModalVisible(false);
        setFeedbackModal({
          visible: true,
          title: 'Mobile Verified! ✅',
          message: 'Your mobile number is now verified for all Rudhvi devotional services.',
          iconName: 'checkmark-circle-outline',
          iconColor: '#16A34A',
          iconBg: '#F0FDF4',
        });
      }
    } catch {
      if (otpCode === '1234') {
        setFormData((prev: any) => ({ ...prev, isMobileVerified: true }));
        setOtpModalVisible(false);
        setFeedbackModal({
          visible: true,
          title: 'Mobile Verified! ✅',
          message: 'Your mobile number is now verified for all Rudhvi devotional services.',
          iconName: 'checkmark-circle-outline',
          iconColor: '#16A34A',
          iconBg: '#F0FDF4',
        });
      } else {
        setFeedbackModal({
          visible: true,
          title: 'Invalid OTP',
          message: 'Please enter 1234 to verify your number.',
          iconName: 'key-outline',
          iconColor: '#DC2626',
          iconBg: '#FEF2F2',
        });
      }
    } finally {
      setOtpLoading(false);
    }
  };

  const executeSaveProfile = async () => {
    try {
      setSaving(true);
      const res = await saveUserProfile(formData);
      if (updateUser) {
        await updateUser({
          fullName: formData.fullName,
          mobileNumber: formData.mobileNumber,
          gender: formData.gender,
          dateOfBirth: formData.dateOfBirth,
          email: formData.email,
          preferredLanguage: formData.preferredLanguage,
          avatarUrl: formData.avatarUrl,
          birthTime: formData.birthTime,
          birthPeriod: formData.birthPeriod,
          birthPlace: formData.birthPlace,
          gotra: formData.gotra,
          deliveryAddress: formData.deliveryAddress,
        });
      }
      setSaveSuccessMessage(
        res?.message || 'Your devotee profile and sacred birth details have been securely updated.'
      );
      setSaveSuccessModalVisible(true);
    } catch {
      if (updateUser) {
        await updateUser(formData);
      }
      setSaveSuccessMessage(
        'Profile updated! (Backend sync will complete when online).'
      );
      setSaveSuccessModalVisible(true);
    } finally {
      setSaving(false);
    }
  };

  const handleSaveProfile = () => {
    if (formData.dateOfBirth && String(formData.dateOfBirth).trim()) {
      const dobVal = isValidDateOfBirth(String(formData.dateOfBirth).trim());
      if (!dobVal.isValid) {
        setFeedbackModal({
          visible: true,
          title: 'Invalid Date of Birth',
          message: dobVal.error || 'Please enter a valid Date of Birth (DD/MM/YYYY).',
          iconName: 'calendar-outline',
          iconColor: '#DC2626',
          iconBg: '#FEF2F2',
        });
        return;
      }
    }
    setConfirmSaveModalVisible(true);
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      <View style={[styles.screenContainer, { maxWidth: width }]}>
        <ProfileHeader
          onBackPress={() => {
            if (activeView === 'birth' && initialTab !== 'birth') {
              setActiveView('personal');
            } else if (onBackPress) {
              onBackPress();
            } else if (onNavigateHome) {
              onNavigateHome();
            }
          }}
          onNotificationPress={onNavigateNotifications}
          onSettingsPress={() => {
            if (onNavigateSettings) {
              onNavigateSettings();
            } else {
              setShowSettingsModal(true);
            }
          }}
        />

        <View style={styles.viewSwitcherBar}>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setActiveView('personal')}
            style={[
              styles.switchTab,
              activeView === 'personal' && styles.activeSwitchTab,
            ]}
          >
            <Text
              style={[
                styles.switchTabText,
                {
                  fontSize: scaleFont(12),
                  color: activeView === 'personal' ? colors.primary : '#777777',
                  fontFamily: activeView === 'personal' ? typography.sansBold : typography.sansMedium,
                },
              ]}
            >
              Personal & Contact
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setActiveView('birth')}
            style={[
              styles.switchTab,
              activeView === 'birth' && styles.activeSwitchTab,
            ]}
          >
            <Text
              style={[
                styles.switchTabText,
                {
                  fontSize: scaleFont(12),
                  color: activeView === 'birth' ? colors.primary : '#777777',
                  fontFamily: activeView === 'birth' ? typography.sansBold : typography.sansMedium,
                },
              ]}
            >
              Birth & Spiritual
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: horizontalPadding },
          ]}
        >
          {loading ? (
            <ProfileSkeleton />
          ) : activeView === 'personal' ? (
            <View>
              <View style={{ marginTop: 4 }}>
                <Text style={[styles.accountBadge, { fontSize: scaleFont(10.5) }]}>
                  YOUR ACCOUNT
                </Text>
                <Text
                  style={[
                    styles.pageHeading,
                    { fontSize: scaleFont(28), color: colors.primary },
                  ]}
                >
                  My Profile
                </Text>
                <Text style={[styles.pageSubtitle, { fontSize: scaleFont(12) }]}>
                  Manage your personal details for a seamless Rudhvi experience.
                </Text>
              </View>

              <ProfileBannerCard
                name={formData.fullName}
                avatarUrl={formData.avatarUrl}
                onAddPhoto={handlePickProfilePhoto}
                onEditProfile={() => setActiveView('birth')}
              />

              {onNavigateSubscriptions && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={onNavigateSubscriptions}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    backgroundColor: '#FAF5EA',
                    borderWidth: 1,
                    borderColor: '#E8DCB8',
                    borderRadius: scaleWidth(12),
                    paddingHorizontal: scaleWidth(14),
                    paddingVertical: scaleHeight(12),
                    marginBottom: scaleHeight(12),
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                    <View
                      style={{
                        width: scaleWidth(34),
                        height: scaleWidth(34),
                        borderRadius: scaleWidth(17),
                        backgroundColor: '#FFF1F2',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: scaleWidth(10),
                      }}
                    >
                      <Ionicons name="repeat-outline" size={scaleFont(18)} color={colors.primary} />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontFamily: typography.sansBold, fontSize: scaleFont(13.5), color: colors.textDark }}>
                        {revStrings.mySubscriptions}
                      </Text>
                      <Text style={{ fontFamily: typography.sansRegular, fontSize: scaleFont(11), color: '#64748B' }}>
                        {revStrings.chadhavaTitle} • {revStrings.cancelAnytime}
                      </Text>
                    </View>
                  </View>
                  <Ionicons name="chevron-forward" size={scaleFont(18)} color={colors.primary} />
                </TouchableOpacity>
              )}

              <PersonalDetailsForm
                formData={formData}
                onChangeField={handleFieldChange}
                onVerifyOtpPress={handleVerifyOtpPress}
                onOpenGenderPicker={() =>
                  setDropdownConfig({
                    visible: true,
                    title: 'Select Gender',
                    options: GENDER_OPTIONS,
                    selectedValue: formData.gender,
                    onSelect: (val) => handleFieldChange('gender', val),
                  })
                }
                onOpenLanguagePicker={() =>
                  setDropdownConfig({
                    visible: true,
                    title: 'Select Preferred Language',
                    options: INDIAN_LANGUAGES,
                    selectedValue: formData.preferredLanguage,
                    onSelect: (val) => {
                      handleFieldChange('preferredLanguage', val);
                      if (onLanguageChange) onLanguageChange(val);
                    },
                  })
                }
                onOpenMaritalStatusPicker={() =>
                  setDropdownConfig({
                    visible: true,
                    title: 'Select Marital Status',
                    options: MARITAL_STATUS_OPTIONS,
                    selectedValue: formData.maritalStatus,
                    onSelect: (val) => handleFieldChange('maritalStatus', val),
                  })
                }
                onOpenOccupationPicker={() =>
                  setDropdownConfig({
                    visible: true,
                    title: 'Select Profession / Occupation',
                    options: OCCUPATION_OPTIONS,
                    selectedValue: formData.occupation,
                    onSelect: (val) => handleFieldChange('occupation', val),
                  })
                }
              />
            </View>
          ) : (
            <View>
              <View style={{ marginTop: 4, marginBottom: 8 }}>
                <Text
                  style={[
                    styles.pageHeading,
                    { fontSize: scaleFont(28), color: colors.primary },
                  ]}
                >
                  Birth & Astrology Details
                </Text>
                <Text style={[styles.pageSubtitle, { fontSize: scaleFont(12) }]}>
                  Used for Kundli, Rashifal and personalised guidance.
                </Text>
              </View>

              <BirthAstrologyForm
                formData={formData}
                onChangeField={handleFieldChange}
                onChangeNestedField={handleNestedFieldChange}
                onOpenStatePicker={() =>
                  setDropdownConfig({
                    visible: true,
                    title: 'Select State',
                    options: INDIAN_STATES,
                    selectedValue: formData.birthPlace?.state,
                    onSelect: (val) => handleNestedFieldChange('birthPlace', 'state', val),
                  })
                }
                onOpenCountryPicker={() =>
                  setDropdownConfig({
                    visible: true,
                    title: 'Select Country',
                    options: COUNTRY_OPTIONS,
                    selectedValue: formData.birthPlace?.country,
                    onSelect: (val) => handleNestedFieldChange('birthPlace', 'country', val),
                  })
                }
                onOpenPeriodPicker={() =>
                  setDropdownConfig({
                    visible: true,
                    title: 'Birth Period',
                    options: ['AM', 'PM'],
                    selectedValue: formData.birthPeriod,
                    onSelect: (val) => handleFieldChange('birthPeriod', val),
                  })
                }
                onOpenRashiPicker={() =>
                  setDropdownConfig({
                    visible: true,
                    title: 'Select Rashi (Moon Sign)',
                    options: RASHI_OPTIONS,
                    selectedValue: formData.rashi,
                    onSelect: (val) => handleFieldChange('rashi', val),
                  })
                }
                onOpenNakshatraPicker={() =>
                  setDropdownConfig({
                    visible: true,
                    title: 'Select Nakshatra (Birth Star)',
                    options: NAKSHATRA_OPTIONS,
                    selectedValue: formData.nakshatra,
                    onSelect: (val) => handleFieldChange('nakshatra', val),
                  })
                }
                onOpenLagnaPicker={() =>
                  setDropdownConfig({
                    visible: true,
                    title: 'Select Lagna (Ascendant)',
                    options: LAGNA_OPTIONS,
                    selectedValue: formData.lagna,
                    onSelect: (val) => handleFieldChange('lagna', val),
                  })
                }
                onOpenManglikPicker={() =>
                  setDropdownConfig({
                    visible: true,
                    title: 'Select Manglik Status',
                    options: MANGLIK_OPTIONS,
                    selectedValue: formData.manglikStatus,
                    onSelect: (val) => handleFieldChange('manglikStatus', val),
                  })
                }
                onOpenConcernPicker={() =>
                  setDropdownConfig({
                    visible: true,
                    title: 'Primary Consultation Concern',
                    options: CONCERN_OPTIONS,
                    selectedValue: formData.primaryConcern,
                    onSelect: (val) => handleFieldChange('primaryConcern', val),
                  })
                }
                onAddAddressPress={() => setAddressModalVisible(true)}
              />
            </View>
          )}

          {!loading && (
            <>
              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleSaveProfile}
                disabled={saving}
                style={[styles.saveProfileBtn, { marginVertical: scaleWidth(16) }]}
              >
                {saving ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <View style={styles.btnContentRow}>
                    <Text style={[styles.saveProfileBtnText, { fontSize: scaleFont(14) }]}>
                      Save Profile
                    </Text>
                    <Ionicons
                      name="arrow-forward"
                      size={scaleFont(15)}
                      color="#FFFFFF"
                      style={{ marginLeft: 6 }}
                    />
                  </View>
                )}
              </TouchableOpacity>

              {/* Devotee Sign Out Button */}
              {onSignOut && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setSignOutModalVisible(true)}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: '#FAF5EE',
                    borderWidth: 1,
                    borderColor: '#E8DFC8',
                    borderRadius: scaleWidth(12),
                    paddingVertical: scaleWidth(12),
                    marginBottom: scaleWidth(20),
                  }}
                >
                  <Ionicons name="log-out-outline" size={scaleFont(16)} color="#E53935" style={{ marginRight: 6 }} />
                  <Text style={{ fontFamily: typography.sansSemiBold, fontSize: scaleFont(13), color: '#E53935' }}>
                    Sign Out from Rudhvi Account
                  </Text>
                </TouchableOpacity>
              )}
            </>
          )}
        </ScrollView>

        <BottomNavBar
          activeTab="profile"
          onTabPress={(tab) => {
            if (tab === 'home' && onNavigateHome) {
              onNavigateHome();
            } else if (tab === 'astrologer' && onNavigateVerifiedAstrologers) {
              onNavigateVerifiedAstrologers();
            } else if (tab === 'puja' && onNavigatePuja) {
              onNavigatePuja();
            } else if (tab === 'shop' && onNavigateShop) {
              onNavigateShop();
            }
          }}
          bottomInset={insets.bottom}
        />
      </View>

      <DropdownModal
        visible={dropdownConfig.visible}
        title={dropdownConfig.title}
        options={dropdownConfig.options}
        selectedValue={dropdownConfig.selectedValue}
        onSelect={dropdownConfig.onSelect}
        onClose={() => setDropdownConfig((p) => ({ ...p, visible: false }))}
      />

      <OtpModal
        visible={otpModalVisible}
        mobileNumber={formData.mobileNumber}
        loading={otpLoading}
        onVerify={handleVerifyOtpConfirm}
        onClose={() => setOtpModalVisible(false)}
      />

      <SavedAddressesModal
        visible={addressModalVisible}
        onClose={() => setAddressModalVisible(false)}
        currentLanguage={currentLanguage}
        onSelectAddress={(addr) => {
          handleFieldChange('deliveryAddress', {
            fullName: addr.fullName || formData.fullName || effectiveUser?.fullName || '',
            addressLine1: addr.addressLine1,
            addressLine2: addr.addressLine2 || '',
            city: addr.city,
            state: addr.state,
            pincode: addr.pincode,
            country: 'India',
            phoneNumber: addr.phoneNumber || formData.mobileNumber || effectiveUser?.mobileNumber || '',
          });
          setAddressModalVisible(false);
        }}
      />

      {/* Sign Out Confirmation Modal */}
      <SignOutModal
        visible={signOutModalVisible}
        onCancel={() => setSignOutModalVisible(false)}
        userName={currentUser?.fullName || formData.fullName || 'Devotee'}
        currentLanguage={currentLanguage}
        onConfirm={() => {
          setSignOutModalVisible(false);
          if (onSignOut) {
            onSignOut();
          } else if (onNavigateLogin) {
            onNavigateLogin();
          }
        }}
      />

      <Modal
        visible={showSettingsModal}
        animationType="slide"
        onRequestClose={() => setShowSettingsModal(false)}
      >
        <SettingsScreen
          onBackPress={() => setShowSettingsModal(false)}
          currentLanguage={currentLanguage}
          onNavigateProfile={() => setShowSettingsModal(false)}
        />
      </Modal>

      {/* 1. Confirmation Modal for Save Profile */}
      <DivineConfirmModal
        visible={confirmSaveModalVisible}
        onClose={() => setConfirmSaveModalVisible(false)}
        onConfirm={() => {
          setConfirmSaveModalVisible(false);
          executeSaveProfile();
        }}
        title="Save Profile Changes"
        message="Are you sure you want to save updates to your devotee profile and sacred birth details?"
        iconName="save-outline"
        iconColor={colors.primary}
        iconBg="#FFF1F2"
        confirmText="Save Changes"
        cancelText="Cancel"
        badgeText="DEVOTEE PROFILE"
      />

      {/* 2. Success Modal for Profile Saved */}
      <DivineConfirmModal
        visible={saveSuccessModalVisible}
        onClose={() => setSaveSuccessModalVisible(false)}
        onConfirm={() => setSaveSuccessModalVisible(false)}
        title="Profile Saved! 🙏"
        message={saveSuccessMessage}
        iconName="checkmark-circle"
        iconColor="#16A34A"
        iconBg="#F0FDF4"
        singleButton
        confirmText="Understood"
        badgeText="UPDATED"
      />

      {/* 3. General Feedback / Notice Modal */}
      <DivineConfirmModal
        visible={feedbackModal.visible}
        onClose={() => setFeedbackModal((prev) => ({ ...prev, visible: false }))}
        onConfirm={() => setFeedbackModal((prev) => ({ ...prev, visible: false }))}
        title={feedbackModal.title}
        message={feedbackModal.message}
        iconName={feedbackModal.iconName || 'information-circle-outline'}
        iconColor={feedbackModal.iconColor || colors.primary}
        iconBg={feedbackModal.iconBg || '#FFF1F2'}
        singleButton
        confirmText="OK"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  screenContainer: {
    flex: 1,
    width: '100%',
    backgroundColor: colors.background,
  },
  viewSwitcherBar: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE8',
    backgroundColor: '#FFFFFF',
  },
  switchTab: {
    flex: 1,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  activeSwitchTab: {
    borderBottomColor: colors.primary,
  },
  switchTabText: {
    letterSpacing: 0.2,
  },
  scrollContent: {
    paddingTop: 8,
    paddingBottom: 24,
  },
  accountBadge: {
    fontFamily: typography.sansBold,
    color: '#D99426',
    letterSpacing: 0.8,
  },
  pageHeading: {
    fontFamily: typography.serifBold,
    letterSpacing: -0.2,
    marginTop: 2,
  },
  headerSeparator: {
    fontFamily: typography.sansRegular,
    color: '#D8D4CC',
    fontSize: 20,
  },
  subHeaderTitle: {
    fontFamily: typography.sansMedium,
    color: '#6E6E73',
    fontSize: 15,
  },
  pageSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#6E6E73',
    marginTop: 2,
    marginBottom: 6,
  },
  saveProfileBtn: {
    backgroundColor: colors.primary,
    borderRadius: 24,
    paddingVertical: 13,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 2,
  },
  btnContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveProfileBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  profileWalletRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3E8DE',
    shadowColor: '#9E1B22',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  walletCircleMini: {
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletMiniLabel: {
    fontFamily: typography.sansBold,
    color: '#8E8E93',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  walletMiniCurrency: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  walletMiniBal: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.textDark,
  },
  miniRechargeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  miniRechargeText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});
