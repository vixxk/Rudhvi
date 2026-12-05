import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  StatusBar,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
  Alert,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AuthHeader from './components/AuthHeader';
import OtpInputBoxes from './components/OtpInputBoxes';
import LotusIcon from '../UserDashboard/components/LotusIcon';
import SunLogo from '../UserDashboard/components/SunLogo';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getUserAuthTranslation } from '../../../i18n/userAuthTranslations';
import {
  sendUserOtpApi,
  loginUserOtpApi,
  isApiConnectionError,
} from '../../../api/apiClient';
import { persistPendingUserSession } from '../../../context/AuthContext';
import VedicPopupModal from '../../common/VedicPopupModal';

interface UserLoginScreenProps {
  onLoginSuccess?: (user: any) => void;
  onNavigateSignUp?: () => void;
  onNavigateAstrologerLogin?: (prefillPhone?: string) => void;
  initialPhone?: string;
  currentLanguage?: string;
  onLanguageChange?: (lang: string) => void;
}

export default function UserLoginScreen({
  onLoginSuccess,
  onNavigateSignUp,
  onNavigateAstrologerLogin,
  initialPhone,
  currentLanguage = 'English',
  onLanguageChange,
}: UserLoginScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { width, scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  const [step, setStep] = useState<'phone' | 'otp'>('phone');
  const [mobileNumber, setMobileNumber] = useState(initialPhone || '');
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [welcomeModalVisible, setWelcomeModalVisible] = useState(false);
  const [otpResentModalVisible, setOtpResentModalVisible] = useState(false);
  const [accountNotFoundVisible, setAccountNotFoundVisible] = useState(false);
  const [astrologerAccountExistsVisible, setAstrologerAccountExistsVisible] = useState(false);
  const [loggedInUser, setLoggedInUser] = useState<any>(null);

  const strings = useMemo(
    () => getUserAuthTranslation(currentLanguage),
    [currentLanguage]
  );

  useEffect(() => {
    if (initialPhone) {
      setMobileNumber(initialPhone.replace(/[^0-9]/g, '').slice(0, 10));
      setStep('phone');
      setOtp('');
      setErrorMsg('');
    }
  }, [initialPhone]);

  // Hardware back button behavior
  useEffect(() => {
    const handleBack = () => {
      if (step === 'otp') {
        setStep('phone');
        setOtp('');
        setErrorMsg('');
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => sub.remove();
  }, [step]);

  // Handle Send OTP
  const handleSendOtp = async () => {
    setErrorMsg('');
    const clean = mobileNumber.replace(/[^0-9]/g, '');
    if (clean.length < 10) {
      setErrorMsg(strings.phoneRequiredError);
      return;
    }

    try {
      setIsLoading(true);
      const res = await sendUserOtpApi(clean);
      if (res?.data?.existsAsRole === 'astrologer') {
        setAstrologerAccountExistsVisible(true);
        return;
      }
      setStep('otp');
      setOtp(res?.data?.otp ? String(res.data.otp).slice(0, 4) : '1234');
    } catch (err: any) {
      const msg = isApiConnectionError(err)
        ? strings.networkError || err?.message || 'Unable to connect to the server.'
        : err?.data?.message || err?.message || strings.networkError || 'Failed to send OTP.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  // Handle Verify & Login (Allows any OTP as requested)
  const handleVerifyLogin = async () => {
    setErrorMsg('');
    const cleanOtp = otp.trim();
    if (!cleanOtp) {
      setErrorMsg(strings.otpRequiredError);
      return;
    }

    try {
      setIsLoading(true);
      const res = await loginUserOtpApi(mobileNumber.trim(), cleanOtp);
      const userData = res?.data?.user;

      if (userData) {
        const sessionUser = await persistPendingUserSession({
          ...userData,
          token: res?.data?.token || userData.token,
        });
        setLoggedInUser(sessionUser);
        setWelcomeModalVisible(true);
      } else {
        setErrorMsg('Account not found. Please sign up first.');
      }
    } catch (err: any) {
      if (isApiConnectionError(err)) {
        setErrorMsg(
          strings.networkError ||
            err?.message ||
            'Unable to connect to the server. Please check your Wi-Fi connection and ensure the backend server is running.'
        );
        return;
      }

      const msg =
        err?.data?.message ||
        err?.message ||
        'Account not found. Please sign up first before logging in.';
      setErrorMsg(msg);
      if (err?.status === 404 || err?.data?.needsSignup) {
        setAccountNotFoundVisible(true);
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header with Brand Logo & Language Switcher (No back button, transparent background) */}
      <AuthHeader
        currentLanguage={currentLanguage}
        onLanguageChange={onLanguageChange}
      />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.keyboardView}
      >
        <ScrollView
          contentContainerStyle={[
            styles.scrollContent,
            {
              paddingHorizontal: horizontalPadding,
              paddingTop: scaleHeight(12),
              paddingBottom: Math.max(insets.bottom, 16) + scaleHeight(16),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.cardContainer, { maxWidth: Math.min(width - 32, 440) }]}>
            {/* Sacred Vedic Motif & Heading */}
            <View style={[styles.headingWrap, { marginTop: scaleHeight(12), marginBottom: scaleHeight(20) }]}>
              <View style={styles.motifBadge}>
                <LotusIcon size={scaleFont(22)} color={colors.primary} />
              </View>
              <Text style={[styles.screenTitle, { fontSize: scaleFont(24) }]}>
                {step === 'phone' ? strings.loginTitle : strings.otpStepTitle}
              </Text>
              <Text style={[styles.screenSubtitle, { fontSize: scaleFont(12.5), marginTop: scaleHeight(6) }]}>
                {step === 'phone' ? strings.loginSubtitle : strings.otpSentTo}
              </Text>
            </View>

            {/* Step 1: Mobile Number Input */}
            {step === 'phone' ? (
              <View style={styles.formContainer}>
                <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(6) }]}>
                  {strings.phoneLabel}
                </Text>

                <View
                  style={[
                    styles.phoneInputRow,
                    {
                      height: scaleHeight(52),
                      paddingHorizontal: scaleWidth(12),
                    },
                  ]}
                >
                  <View style={styles.flagPrefix}>
                    <Text style={{ fontSize: scaleFont(16) }}>🇮🇳</Text>
                    <Text style={[styles.countryCodeText, { fontSize: scaleFont(14), marginLeft: scaleWidth(4) }]}>
                      +91
                    </Text>
                    <View style={styles.prefixDivider} />
                  </View>

                  <TextInput
                    value={mobileNumber}
                    onChangeText={(val) => {
                      const clean = val.replace(/[^0-9]/g, '').slice(0, 10);
                      setMobileNumber(clean);
                      if (errorMsg) setErrorMsg('');
                    }}
                    placeholder={strings.phonePlaceholder}
                    placeholderTextColor="#A59D94"
                    keyboardType="number-pad"
                    maxLength={10}
                    style={[styles.phoneTextInput, { fontSize: scaleFont(15) }]}
                  />

                  {mobileNumber.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setMobileNumber('')}
                      hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                    >
                      <Ionicons name="close-circle" size={scaleFont(18)} color="#999999" />
                    </TouchableOpacity>
                  )}
                </View>

                {/* Error Banner */}
                {errorMsg ? (
                  <View style={[styles.errorWrap, { marginTop: scaleHeight(6) }]}>
                    <Ionicons name="alert-circle-outline" size={scaleFont(14)} color="#D32F2F" />
                    <Text style={[styles.errorMsgText, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(4) }]}>
                      {errorMsg}
                    </Text>
                  </View>
                ) : null}

                {/* Terms Notice */}
                <Text style={[styles.termsText, { fontSize: scaleFont(11), marginVertical: scaleHeight(16) }]}>
                  {strings.termsNotice}
                </Text>

                {/* Get OTP Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleSendOtp}
                  disabled={isLoading || mobileNumber.length < 10}
                  style={[
                    styles.primaryButton,
                    {
                      height: scaleHeight(50),
                      borderRadius: 14,
                    },
                    (isLoading || mobileNumber.length < 10) && styles.disabledButton,
                  ]}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <View style={styles.buttonInner}>
                      <Text style={[styles.primaryButtonText, { fontSize: scaleFont(14.5) }]}>
                        {strings.sendOtpBtn}
                      </Text>
                      <Ionicons name="arrow-forward" size={scaleFont(16)} color="#FFFFFF" style={{ marginLeft: 6 }} />
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            ) : (
              /* Step 2: OTP Verification */
              <View style={styles.formContainer}>
                <OtpInputBoxes
                  otp={otp}
                  setOtp={(val) => {
                    setOtp(val);
                    if (errorMsg) setErrorMsg('');
                  }}
                  mobileNumber={mobileNumber}
                  onEditMobile={() => {
                    setStep('phone');
                    setOtp('');
                    setErrorMsg('');
                  }}
                  onResendOtp={() => {
                    setErrorMsg('');
                    sendUserOtpApi(mobileNumber)
                      .then(() => setOtpResentModalVisible(true))
                      .catch((err: any) => {
                        setErrorMsg(
                          isApiConnectionError(err)
                            ? strings.networkError || err?.message || 'Unable to connect to the server.'
                            : err?.data?.message || err?.message || 'Failed to resend OTP.'
                        );
                      });
                  }}
                  strings={strings}
                  error={errorMsg}
                />

                {/* Verify & Login Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleVerifyLogin}
                  disabled={isLoading || otp.trim().length === 0}
                  style={[
                    styles.primaryButton,
                    {
                      height: scaleHeight(50),
                      borderRadius: 14,
                      marginTop: scaleHeight(20),
                    },
                    (isLoading || otp.trim().length === 0) && styles.disabledButton,
                  ]}
                >
                  {isLoading ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <View style={styles.buttonInner}>
                      <Ionicons name="checkmark-circle-outline" size={scaleFont(18)} color="#FFFFFF" style={{ marginRight: 6 }} />
                      <Text style={[styles.primaryButtonText, { fontSize: scaleFont(14.5) }]}>
                        {strings.verifyLoginBtn}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* Divider */}
            <View style={[styles.dividerWrap, { marginVertical: scaleHeight(20) }]}>
              <View style={styles.dividerLine} />
              <View style={styles.dividerSun}>
                <SunLogo size={scaleFont(16)} color={colors.gold} />
              </View>
              <View style={styles.dividerLine} />
            </View>

            {/* Switch to Sign Up */}
            <View style={styles.switchRow}>
              <Text style={[styles.switchPromptText, { fontSize: scaleFont(12.5) }]}>
                {strings.dontHaveAccount}{' '}
              </Text>
              <TouchableOpacity activeOpacity={0.7} onPress={onNavigateSignUp}>
                <Text style={[styles.switchLinkText, { fontSize: scaleFont(13) }]}>
                  {strings.signupLink}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Astrologer Role Link */}
            {onNavigateAstrologerLogin ? (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => onNavigateAstrologerLogin()}
                style={[
                  styles.astrologerPortalRow,
                  {
                    marginTop: scaleHeight(24),
                    paddingVertical: scaleHeight(10),
                    paddingHorizontal: scaleWidth(12),
                  },
                ]}
              >
                <Ionicons name="briefcase-outline" size={scaleFont(15)} color={colors.goldDark} />
                <Text style={[styles.astrologerPortalText, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(6) }]}>
                  {strings.astrologerLoginLink}
                </Text>
                <Ionicons name="chevron-forward" size={scaleFont(13)} color={colors.goldDark} />
              </TouchableOpacity>
            ) : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Welcome Back Confirmation Popup */}
      <VedicPopupModal
        visible={welcomeModalVisible}
        type="welcome_back"
        title={strings.welcomeBack}
        badgeText={`🙏 ${loggedInUser?.fullName || 'Devotee'}`}
        subBadgeText={`+91 ${mobileNumber}`}
        message={strings.welcomeBlessing}
        confirmText={strings.proceedToDashboard}
        onConfirm={() => {
          setWelcomeModalVisible(false);
          if (onLoginSuccess && loggedInUser) {
            onLoginSuccess(loggedInUser);
          }
        }}
      />

      {/* OTP Resent Confirmation Popup */}
      <VedicPopupModal
        visible={otpResentModalVisible}
        type="success"
        title={strings.otpResentTitle}
        subBadgeText={`+91 ${mobileNumber}`}
        message={strings.otpResentMessage}
        confirmText="OK"
        onConfirm={() => setOtpResentModalVisible(false)}
      />

      {/* Account Not Found Popup */}
      <VedicPopupModal
        visible={accountNotFoundVisible}
        type="confirm"
        title={strings.accountNotFoundTitle || 'Account Not Found'}
        badgeText={strings.accountNotFoundBadge || 'New Devotee'}
        subBadgeText={`+91 ${mobileNumber}`}
        message={
          strings.accountNotFoundMessage
            ? strings.accountNotFoundMessage.replace('{phone}', mobileNumber)
            : `No devotee account was found with mobile number +91 ${mobileNumber}. Please sign up first before logging in.`
        }
        confirmText={strings.signUpNow || 'Sign Up Now'}
        cancelText={strings.cancel || 'Cancel'}
        onConfirm={() => {
          setAccountNotFoundVisible(false);
          if (onNavigateSignUp) onNavigateSignUp();
        }}
        onCancel={() => setAccountNotFoundVisible(false)}
      />

      {/* Account Exists as Astrologer Popup */}
      <VedicPopupModal
        visible={astrologerAccountExistsVisible}
        type="confirm"
        title="Account Exists as Astrologer"
        badgeText="Astrologer Partner Account"
        subBadgeText={`+91 ${mobileNumber}`}
        message="An account with this mobile number already exists as an Astrologer. Would you like to sign in as an Astrologer?"
        confirmText="Sign in Page"
        cancelText={strings.cancel || 'Cancel'}
        onConfirm={() => {
          setAstrologerAccountExistsVisible(false);
          if (onNavigateAstrologerLogin) {
            onNavigateAstrologerLogin(mobileNumber.replace(/[^0-9]/g, ''));
          }
        }}
        onCancel={() => setAstrologerAccountExistsVisible(false)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  keyboardView: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardContainer: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    padding: 20,
    borderWidth: 1,
    borderColor: '#ECE4D8',
    shadowColor: '#3A2E1D',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 12,
    elevation: 3,
  },
  headingWrap: {
    alignItems: 'center',
    textAlign: 'center',
  },
  motifBadge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#F8D7DA',
  },
  screenTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    textAlign: 'center',
  },
  screenSubtitle: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 8,
  },
  formContainer: {
    width: '100%',
  },
  fieldLabel: {
    fontFamily: typography.sansSemiBold,
    color: colors.textDark,
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2D8CC',
    borderRadius: 12,
  },
  flagPrefix: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countryCodeText: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
  },
  prefixDivider: {
    width: 1,
    height: 22,
    backgroundColor: '#DCD4C8',
    marginHorizontal: 8,
  },
  phoneTextInput: {
    flex: 1,
    fontFamily: typography.sansMedium,
    color: colors.textDark,
    padding: 0,
  },
  errorWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorMsgText: {
    fontFamily: typography.sansMedium,
    color: '#D32F2F',
  },
  termsText: {
    fontFamily: typography.sansRegular,
    color: '#8A8279',
    textAlign: 'center',
    lineHeight: 16,
  },
  primaryButton: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  disabledButton: {
    backgroundColor: '#D1A3A6',
    shadowOpacity: 0,
    elevation: 0,
  },
  buttonInner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryButtonText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  dividerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#ECE4D8',
  },
  dividerSun: {
    paddingHorizontal: 12,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  switchPromptText: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
  },
  switchLinkText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  guestLinkWrap: {
    alignItems: 'center',
  },
  guestLinkText: {
    fontFamily: typography.sansMedium,
    color: colors.textMuted,
    textDecorationLine: 'underline',
  },
  astrologerPortalRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFDF5',
    borderWidth: 1,
    borderColor: '#F3E4B8',
    borderRadius: 10,
  },
  astrologerPortalText: {
    flex: 1,
    fontFamily: typography.sansSemiBold,
    color: colors.goldDark,
  },
});
