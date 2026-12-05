import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  StatusBar,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { getAstrologerPortalTranslation } from '../../../i18n/astrologerPortalTranslations';
import {
  sendAstrologerOtpApi,
  loginAstrologerOtpApi,
  isApiConnectionError,
} from '../../../api/apiClient';
import { persistPendingAstrologerSession } from '../../../context/AuthContext';

import { AstrologerLoginHeader } from './components/AstrologerLoginHeader';
import { AstrologerLoginFormCard } from './components/AstrologerLoginFormCard';
import VedicPopupModal from '../../common/VedicPopupModal';
import { AstrologerFormSkeleton } from '../../user/common/Skeleton';

interface AstrologerLoginScreenProps {
  onBackPress?: () => void;
  onLoginSuccess?: (astrologer: any) => void;
  onNavigateApply?: () => void;
  onNavigateDevoteeLogin?: (prefillPhone?: string) => void;
  initialPhone?: string;
  currentLanguage?: string;
  onLanguageChange?: (lang: string) => void;
}

export default function AstrologerLoginScreen({
  onBackPress,
  onLoginSuccess,
  onNavigateApply,
  onNavigateDevoteeLogin,
  initialPhone,
  currentLanguage = 'English',
  onLanguageChange,
}: AstrologerLoginScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { horizontalPadding, scaleHeight } = useResponsive();

  const strings = useMemo(
    () => getAstrologerPortalTranslation(currentLanguage),
    [currentLanguage]
  );

  // OTP Mode State
  const [phone, setPhone] = useState(initialPhone || '');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  useEffect(() => {
    if (initialPhone) {
      setPhone(initialPhone.replace(/[^0-9]/g, '').slice(0, 10));
      setOtpSent(false);
      setOtp('');
    }
  }, [initialPhone]);

  const [isLoading, setIsLoading] = useState(false);
  const [welcomeModalVisible, setWelcomeModalVisible] = useState(false);
  const [loggedInAstro, setLoggedInAstro] = useState<any>(null);
  const [otpResentModalVisible, setOtpResentModalVisible] = useState(false);

  // Reusable Vedic Popup Modal State (No Native Alerts)
  const [noticeModal, setNoticeModal] = useState<{
    visible: boolean;
    title: string;
    type?: 'info' | 'success' | 'confirm';
    badgeText?: string;
    subBadgeText?: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
  });

  const showNotice = (config: Partial<typeof noticeModal>) => {
    setNoticeModal({
      visible: true,
      title: config.title || 'Required Field',
      type: config.type || 'info',
      badgeText: config.badgeText,
      subBadgeText: config.subBadgeText,
      message: config.message || '',
      confirmText: config.confirmText || 'Understood',
      cancelText: config.cancelText,
      onConfirm: config.onConfirm || (() => setNoticeModal((prev) => ({ ...prev, visible: false }))),
      onCancel: config.onCancel || (() => setNoticeModal((prev) => ({ ...prev, visible: false }))),
    });
  };

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (noticeModal.visible) {
        setNoticeModal((prev) => ({ ...prev, visible: false }));
        return true;
      }
      if (otpSent) {
        setOtpSent(false);
        setOtp('');
        return true;
      }
      if (onBackPress) {
        onBackPress();
        return true;
      }
      return false;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [otpSent, onBackPress, noticeModal.visible]);

  // Handle Send OTP
  const handleSendOtp = async () => {
    if (!phone || phone.length < 10) {
      showNotice({
        title: 'Mobile Number Required',
        badgeText: '10-Digit Mobile',
        subBadgeText: 'Authentication Required',
        message: strings.invalidPhoneError || 'Please enter a valid 10-digit registered mobile number.',
      });
      return;
    }

    try {
      setIsLoading(true);
      const res = await sendAstrologerOtpApi(phone);
      if (res?.data?.existsAsRole === 'devotee') {
        showNotice({
          type: 'confirm',
          title: 'Account Exists as Devotee',
          badgeText: 'Devotee Account',
          subBadgeText: `+91 ${phone}`,
          message: 'An account with this mobile number already exists as a Devotee. Would you like to sign in as a Devotee?',
          confirmText: 'Sign in Page',
          cancelText: 'Cancel',
          onConfirm: () => {
            setNoticeModal((prev) => ({ ...prev, visible: false }));
            if (onNavigateDevoteeLogin) {
              onNavigateDevoteeLogin(phone.replace(/[^0-9]/g, ''));
            }
          },
        });
        return;
      }
      const autoOtp = res?.data?.otp ? String(res.data.otp).slice(0, 4) : '1234';
      setOtpSent(true);
      setOtp(autoOtp);
    } catch (err: any) {
      showNotice({
        type: 'info',
        title: strings.connectionErrorTitle || 'Connection Failed',
        badgeText: '+91 ' + phone,
        message: isApiConnectionError(err)
          ? strings.networkError || err?.message || 'Unable to connect to the server.'
          : err?.data?.message || err?.message || strings.networkError || 'Failed to send OTP.',
        confirmText: 'OK',
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Verify OTP
  const handleVerifyOtp = async () => {
    if (!otp || otp.length < 4) {
      showNotice({
        title: 'OTP Required',
        badgeText: '4-Digit Code',
        subBadgeText: 'Verification Code',
        message: strings.invalidOtpError || 'Please enter the 4-digit verification code sent to your mobile.',
      });
      return;
    }

    try {
      setIsLoading(true);
      const res = await loginAstrologerOtpApi(phone, otp);
      const astrologerData = res?.data?.astrologer;

      if (astrologerData) {
        setLoggedInAstro(astrologerData);
        const isRejected =
          astrologerData.status === 'rejected' ||
          astrologerData.status === 'suspended' ||
          astrologerData.rawStatus === 'rejected' ||
          astrologerData.rawStatus === 'suspended' ||
          astrologerData.kycStatus === 'Rejected';
        const isApproved =
          !isRejected &&
          (astrologerData.status === 'approved' || astrologerData.isVerified === true);

        if (isApproved) {
          const sessionAstro = await persistPendingAstrologerSession({
            ...astrologerData,
            token: res?.data?.token || astrologerData.token,
          });
          setLoggedInAstro(sessionAstro);
          setWelcomeModalVisible(true);
        } else if (onLoginSuccess) {
          onLoginSuccess(astrologerData);
        }
      } else {
        showNotice({
          type: 'confirm',
          title: 'Registration Required',
          badgeText: 'No Account Found',
          subBadgeText: 'Partner Application',
          message: 'No registered astrologer account was found with this phone number. Please submit your partner application first.',
          confirmText: 'Apply',
          cancelText: 'Cancel',
          onConfirm: () => {
            setNoticeModal((p) => ({ ...p, visible: false }));
            if (onNavigateApply) onNavigateApply();
          },
        });
      }
    } catch (err: any) {
      if (isApiConnectionError(err)) {
        showNotice({
          type: 'info',
          title: strings.connectionErrorTitle || 'Connection Failed',
          badgeText: '+91 ' + phone,
          message:
            strings.networkError ||
            err?.message ||
            'Unable to connect to the server. Please check your Wi-Fi connection and ensure the backend server is running.',
          confirmText: 'OK',
        });
        return;
      }

      const msg = err?.data?.message || err?.message || 'No astrologer account found with this phone number. Please apply first.';
      showNotice({
        type: 'confirm',
        title: 'Application Required',
        badgeText: 'Account Not Registered',
        subBadgeText: 'Partner Application',
        message: msg,
        confirmText: 'Apply',
        cancelText: 'Cancel',
        onConfirm: () => {
          setNoticeModal((p) => ({ ...p, visible: false }));
          if (onNavigateApply) onNavigateApply();
        },
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Apply as Astrologer
  const handleApply = () => {
    if (onNavigateApply) {
      onNavigateApply();
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: Math.max(insets.bottom, 20) + 20 },
        ]}
      >
        {/* Header & Hero Image */}
        <AstrologerLoginHeader
          strings={strings}
          onBack={onBackPress}
          currentLanguage={currentLanguage}
          onLanguageChange={onLanguageChange}
        />

        {/* Form Section */}
        <View style={[styles.formWrapper, { paddingHorizontal: horizontalPadding, marginTop: scaleHeight(16) }]}>
          {isLoading ? (
            <AstrologerFormSkeleton />
          ) : (
            <AstrologerLoginFormCard
              strings={strings}
              phone={phone}
              onChangePhone={setPhone}
              otp={otp}
              onChangeOtp={setOtp}
              otpSent={otpSent}
              onSendOtp={handleSendOtp}
              onEditPhone={() => {
                setOtpSent(false);
                setOtp('');
              }}
              onResendOtp={() => {
                sendAstrologerOtpApi(phone)
                  .then(() => setOtpResentModalVisible(true))
                  .catch((err: any) => {
                    showNotice({
                      type: 'info',
                      title: strings.connectionErrorTitle || 'Connection Failed',
                      badgeText: '+91 ' + phone,
                      message: isApiConnectionError(err)
                        ? strings.networkError || err?.message || 'Unable to connect to the server.'
                        : err?.data?.message || err?.message || 'Failed to resend OTP.',
                      confirmText: 'OK',
                    });
                  });
              }}
              onVerifyOtp={handleVerifyOtp}
              onApply={handleApply}
              onNavigateDevoteeLogin={onNavigateDevoteeLogin}
              isLoading={isLoading}
            />
          )}
        </View>
      </ScrollView>

      {/* Astrologer Welcome Back Confirmation Popup */}
      <VedicPopupModal
        visible={welcomeModalVisible}
        type="welcome_back"
        title={strings.welcomeBack}
        badgeText={`✨ ${loggedInAstro?.name || 'Acharya Ji'} (Verified Partner)`}
        subBadgeText={loggedInAstro?.specialization ? loggedInAstro.specialization.join(' • ') : '+91 ' + phone}
        message={strings.astrologerWelcomeBlessing}
        confirmText={strings.proceedToPartnerPortal}
        onConfirm={() => {
          setWelcomeModalVisible(false);
          if (onLoginSuccess && loggedInAstro) {
            onLoginSuccess(loggedInAstro);
          }
        }}
      />

      {/* OTP Resent Modal */}
      <VedicPopupModal
        visible={otpResentModalVisible}
        type="success"
        title={strings.astrologerOtpResentTitle}
        subBadgeText={`+91 ${phone}`}
        message={strings.astrologerOtpResentMessage}
        confirmText="OK"
        onConfirm={() => setOtpResentModalVisible(false)}
      />

      {/* General Alert Replacement Vedic Popup Modal */}
      <VedicPopupModal
        visible={noticeModal.visible}
        type={noticeModal.type || 'info'}
        title={noticeModal.title}
        badgeText={noticeModal.badgeText}
        subBadgeText={noticeModal.subBadgeText}
        message={noticeModal.message}
        confirmText={noticeModal.confirmText}
        cancelText={noticeModal.cancelText}
        onConfirm={noticeModal.onConfirm || (() => setNoticeModal((p) => ({ ...p, visible: false })))}
        onCancel={noticeModal.onCancel || (() => setNoticeModal((p) => ({ ...p, visible: false })))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  scrollContainer: {
    paddingTop: 0,
  },
  formWrapper: {
    width: '100%',
  },
});
