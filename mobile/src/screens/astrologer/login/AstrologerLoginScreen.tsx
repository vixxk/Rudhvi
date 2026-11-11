import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  StatusBar,
  Alert,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { getAstrologerPortalTranslation } from '../../../i18n/astrologerPortalTranslations';
import {
  loginAstrologerApi,
  sendAstrologerOtpApi,
  loginAstrologerOtpApi,
  forgotPasswordAstrologerApi,
} from '../../../api/apiClient';

import { AstrologerLoginHeader } from './components/AstrologerLoginHeader';
import { AstrologerLoginFormCard } from './components/AstrologerLoginFormCard';
import VedicPopupModal from '../../common/VedicPopupModal';

interface AstrologerLoginScreenProps {
  onBackPress?: () => void;
  onLoginSuccess?: (astrologer: any) => void;
  onNavigateApply?: () => void;
  currentLanguage?: string;
  onLanguageChange?: (lang: string) => void;
}

export default function AstrologerLoginScreen({
  onBackPress,
  onLoginSuccess,
  onNavigateApply,
  currentLanguage = 'English',
  onLanguageChange,
}: AstrologerLoginScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { horizontalPadding, scaleHeight } = useResponsive();

  const strings = useMemo(
    () => getAstrologerPortalTranslation(currentLanguage),
    [currentLanguage]
  );

  // Authentication Mode
  const [authMode, setAuthMode] = useState<'otp' | 'password'>('otp');

  // OTP Mode State
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [otpSent, setOtpSent] = useState(false);

  // Password Mode State
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);

  const [isLoading, setIsLoading] = useState(false);
  const [welcomeModalVisible, setWelcomeModalVisible] = useState(false);
  const [loggedInAstro, setLoggedInAstro] = useState<any>(null);
  const [pwdResetModalVisible, setPwdResetModalVisible] = useState(false);
  const [otpResentModalVisible, setOtpResentModalVisible] = useState(false);

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (authMode === 'otp' && otpSent) {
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
  }, [authMode, otpSent, onBackPress]);

  // Handle Send OTP
  const handleSendOtp = async () => {
    if (!phone || phone.length < 10) {
      Alert.alert('Required', strings.invalidPhoneError);
      return;
    }

    try {
      setIsLoading(true);
      await sendAstrologerOtpApi(phone);
      setOtpSent(true);
      setOtp('');
    } catch {
      // Offline fallback
      setOtpSent(true);
      setOtp('');
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Verify OTP
  const handleVerifyOtp = async () => {
    if (!otp || otp.length < 4) {
      Alert.alert('Required', strings.invalidOtpError);
      return;
    }

    try {
      setIsLoading(true);
      const res = await loginAstrologerOtpApi(phone, otp);
      const astrologerData = res?.data?.astrologer;

      if (astrologerData) {
        setLoggedInAstro(astrologerData);
        setWelcomeModalVisible(true);
      } else {
        Alert.alert(
          'Registration Required',
          'No registered astrologer account was found with this phone number. Please submit your application first.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Apply Now', onPress: onNavigateApply },
          ]
        );
      }
    } catch (err: any) {
      const msg = err?.data?.message || err?.message || 'No astrologer account found. Please apply first.';
      Alert.alert(
        'Application Required',
        msg,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Apply Now', onPress: onNavigateApply },
        ]
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Email + Password Login
  const handleLoginPassword = async () => {
    if (!email.trim()) {
      Alert.alert('Required', strings.emailRequired);
      return;
    }
    if (!password.trim()) {
      Alert.alert('Required', strings.passwordRequired);
      return;
    }

    try {
      setIsLoading(true);
      const res = await loginAstrologerApi({ email, password, rememberMe });
      const astrologerData = res?.data?.astrologer;

      if (astrologerData) {
        setLoggedInAstro(astrologerData);
        setWelcomeModalVisible(true);
      } else {
        Alert.alert(
          'Registration Required',
          'No astrologer account was found with this email. Please apply first.',
          [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Apply Now', onPress: onNavigateApply },
          ]
        );
      }
    } catch (err: any) {
      const msg = err?.data?.message || err?.message || 'No astrologer account found with this email.';
      Alert.alert(
        'Application Required',
        msg,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Apply Now', onPress: onNavigateApply },
        ]
      );
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Forgot Password
  const handleForgotPassword = async () => {
    if (!email.trim()) {
      Alert.alert(
        strings.forgotPassword,
        'Please enter your registered email address first, then tap Forgot Password.'
      );
      return;
    }

    try {
      await forgotPasswordAstrologerApi(email);
      setPwdResetModalVisible(true);
    } catch {
      setPwdResetModalVisible(true);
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
          <AstrologerLoginFormCard
            strings={strings}
            authMode={authMode}
            onChangeAuthMode={(mode) => {
              setAuthMode(mode);
              setOtpSent(false);
              setOtp('');
            }}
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
              handleSendOtp();
              setOtpResentModalVisible(true);
            }}
            onVerifyOtp={handleVerifyOtp}
            email={email}
            onChangeEmail={setEmail}
            password={password}
            onChangePassword={setPassword}
            rememberMe={rememberMe}
            onToggleRememberMe={() => setRememberMe(!rememberMe)}
            onForgotPassword={handleForgotPassword}
            onLoginPassword={handleLoginPassword}
            onApply={handleApply}
            isLoading={isLoading}
          />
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

      {/* Password Reset Sent Modal */}
      <VedicPopupModal
        visible={pwdResetModalVisible}
        type="success"
        title={strings.pwdResetSentTitle}
        subBadgeText={email}
        message={strings.pwdResetSentMessage}
        confirmText="OK"
        onConfirm={() => setPwdResetModalVisible(false)}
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
