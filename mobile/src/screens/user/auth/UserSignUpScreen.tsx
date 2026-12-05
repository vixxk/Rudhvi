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
  signupUserOtpApi,
  isApiConnectionError,
} from '../../../api/apiClient';
import { persistPendingUserSession } from '../../../context/AuthContext';
import VedicPopupModal from '../../common/VedicPopupModal';
import DobPickerModal from './components/DobPickerModal';
import { formatDateInput, isValidDateOfBirth } from '../../../utils/dateValidationUtils';

interface UserSignUpScreenProps {
  onSignUpSuccess?: (user: any) => void;
  onNavigateLogin?: () => void;
  onNavigateAstrologerLogin?: () => void;
  currentLanguage?: string;
  onLanguageChange?: (lang: string) => void;
}

export default function UserSignUpScreen({
  onSignUpSuccess,
  onNavigateLogin,
  onNavigateAstrologerLogin,
  currentLanguage = 'English',
  onLanguageChange,
}: UserSignUpScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { width, scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [fullName, setFullName] = useState('');
  const [mobileNumber, setMobileNumber] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [dobPickerVisible, setDobPickerVisible] = useState(false);
  const [gender, setGender] = useState<string>('');
  const [otp, setOtp] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [signupSuccessModalVisible, setSignupSuccessModalVisible] = useState(false);
  const [otpResentModalVisible, setOtpResentModalVisible] = useState(false);
  const [signedUpUser, setSignedUpUser] = useState<any>(null);

  const strings = useMemo(
    () => getUserAuthTranslation(currentLanguage),
    [currentLanguage]
  );

  // Validate date of birth format and calendar correctness
  const validateDateOfBirth = (dob: string): boolean => {
    return isValidDateOfBirth(dob, { minYear: 1920 }).isValid;
  };

  // Masked formatting for direct numeric typing (strictly enforces <= 31 day, <= 12 month, valid calendar dates)
  const handleDobChange = (val: string) => {
    const formatted = formatDateInput(val);
    setDateOfBirth(formatted);
    if (errorMsg) setErrorMsg('');
  };

  // Hardware back button behavior
  useEffect(() => {
    const handleBack = () => {
      if (dobPickerVisible) {
        setDobPickerVisible(false);
        return true;
      }
      if (step === 'otp') {
        setStep('form');
        setOtp('');
        setErrorMsg('');
        return true;
      }
      return false;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => sub.remove();
  }, [step, dobPickerVisible]);

  // Handle Request OTP
  const handleRequestOtp = async () => {
    setErrorMsg('');
    if (!fullName.trim()) {
      setErrorMsg(strings.nameRequiredError);
      return;
    }
    if (!gender) {
      setErrorMsg(strings.genderRequiredError);
      return;
    }
    if (!dateOfBirth.trim()) {
      setErrorMsg(strings.dobRequiredError);
      return;
    }
    if (!validateDateOfBirth(dateOfBirth)) {
      setErrorMsg(strings.dobInvalidError || 'Please enter a valid date of birth (DD/MM/YYYY).');
      return;
    }
    const cleanPhone = mobileNumber.replace(/[^0-9]/g, '');
    if (cleanPhone.length < 10) {
      setErrorMsg(strings.phoneRequiredError);
      return;
    }

    try {
      setIsLoading(true);
      const res = await sendUserOtpApi(cleanPhone);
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

  // Handle Verify & Create Account (Allows any OTP as requested)
  const handleVerifySignup = async () => {
    setErrorMsg('');
    const cleanOtp = otp.trim();
    if (!cleanOtp) {
      setErrorMsg(strings.otpRequiredError);
      return;
    }

    try {
      setIsLoading(true);
      const payload = {
        fullName: fullName.trim(),
        mobileNumber: mobileNumber.trim(),
        dateOfBirth: dateOfBirth.trim(),
        gender,
        otp: cleanOtp,
        preferredLanguage: currentLanguage,
      };

      const res = await signupUserOtpApi(payload);
      const userData = res?.data?.user;
      if (!userData) {
        setErrorMsg(res?.message || 'Could not create account. Please try again.');
        return;
      }

      const sessionUser = await persistPendingUserSession({
        ...userData,
        token: res?.data?.token || userData.token,
      });
      setSignedUpUser(sessionUser);
      setSignupSuccessModalVisible(true);
    } catch (err: any) {
      const msg = isApiConnectionError(err)
        ? strings.networkError ||
          err?.message ||
          'Unable to connect to the server. Please check your Wi-Fi connection and ensure the backend server is running.'
        : err?.data?.message ||
          err?.message ||
          'Could not create account. Please check your connection and try again.';
      setErrorMsg(msg);
    } finally {
      setIsLoading(false);
    }
  };

  const genderOptions = [
    { label: strings.genderMale, value: 'Male' },
    { label: strings.genderFemale, value: 'Female' },
    { label: strings.genderOther, value: 'Other' },
  ];

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Header (No back button, transparent background) */}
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
              paddingBottom: Math.max(insets.bottom + 20, 32),
            },
          ]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={[styles.cardContainer, { maxWidth: Math.min(width - 32, 440) }]}>
            {/* Sacred Heading */}
            <View style={[styles.headingWrap, { marginTop: scaleHeight(10), marginBottom: scaleHeight(18) }]}>
              <View style={styles.motifBadge}>
                <LotusIcon size={scaleFont(22)} color={colors.primary} />
              </View>
              <Text style={[styles.screenTitle, { fontSize: scaleFont(23) }]}>
                {step === 'form' ? strings.signupTitle : strings.otpStepTitle}
              </Text>
              <Text style={[styles.screenSubtitle, { fontSize: scaleFont(12), marginTop: scaleHeight(4) }]}>
                {step === 'form' ? strings.signupSubtitle : strings.otpSentTo}
              </Text>
            </View>

            {/* Step 1: Registration Form */}
            {step === 'form' ? (
              <View style={styles.formContainer}>
                {/* Full Name */}
                <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
                  <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(6) }]}>
                    {strings.fullNameLabel} <Text style={{ color: colors.primary }}>*</Text>
                  </Text>
                  <View style={[styles.inputWrapper, { height: scaleHeight(48), paddingHorizontal: scaleWidth(12) }]}>
                    <Ionicons name="person-outline" size={scaleFont(17)} color="#998E82" style={{ marginRight: 8 }} />
                    <TextInput
                      value={fullName}
                      onChangeText={(val) => {
                        setFullName(val);
                        if (errorMsg) setErrorMsg('');
                      }}
                      placeholder={strings.fullNamePlaceholder}
                      placeholderTextColor="#A59D94"
                      style={[styles.textInput, { fontSize: scaleFont(14.5) }]}
                    />
                  </View>
                </View>

                {/* Mobile Number */}
                <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
                  <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(6) }]}>
                    {strings.phoneLabel} <Text style={{ color: colors.primary }}>*</Text>
                  </Text>
                  <View style={[styles.phoneInputRow, { height: scaleHeight(48), paddingHorizontal: scaleWidth(12) }]}>
                    <View style={styles.flagPrefix}>
                      <Text style={{ fontSize: scaleFont(15) }}>🇮🇳</Text>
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
                      style={[styles.phoneTextInput, { fontSize: scaleFont(14.5) }]}
                    />
                    {mobileNumber.length > 0 && (
                      <TouchableOpacity onPress={() => setMobileNumber('')}>
                        <Ionicons name="close-circle" size={scaleFont(16)} color="#999999" />
                      </TouchableOpacity>
                    )}
                  </View>
                </View>

                {/* Gender (Required) */}
                <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
                  <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(6) }]}>
                    {strings.genderLabel} <Text style={{ color: colors.primary }}>*</Text>
                  </Text>
                  <View style={styles.genderRow}>
                    {genderOptions.map((item) => {
                      const isSelected = gender === item.value;
                      return (
                        <TouchableOpacity
                          key={item.value}
                          activeOpacity={0.7}
                          onPress={() => setGender(isSelected ? '' : item.value)}
                          style={[
                            styles.genderPill,
                            {
                              paddingHorizontal: scaleWidth(14),
                              paddingVertical: scaleHeight(8),
                              borderRadius: 20,
                            },
                            isSelected && styles.genderPillSelected,
                          ]}
                        >
                          <Text
                            style={[
                              styles.genderPillText,
                              { fontSize: scaleFont(12) },
                              isSelected && styles.genderPillTextSelected,
                            ]}
                          >
                            {item.label}
                          </Text>
                        </TouchableOpacity>
                      );
                    })}
                  </View>
                </View>

                {/* Date of Birth (Required) */}
                <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
                  <View style={styles.dobLabelRow}>
                    <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(6) }]}>
                      {strings.dobLabel} <Text style={{ color: colors.primary }}>*</Text>
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => setDobPickerVisible(true)}
                      hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                    >
                      <Text style={[styles.calendarLinkText, { fontSize: scaleFont(11.5) }]}>
                        {strings.selectDobTitle || 'Choose from calendar'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                  <View style={[styles.inputWrapper, { height: scaleHeight(48), paddingHorizontal: scaleWidth(12) }]}>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={() => setDobPickerVisible(true)}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      style={{ marginRight: 8 }}
                      accessibilityLabel="Open date picker calendar"
                    >
                      <Ionicons name="calendar" size={scaleFont(18)} color={colors.primary} />
                    </TouchableOpacity>
                    <TextInput
                      value={dateOfBirth}
                      onChangeText={handleDobChange}
                      placeholder={strings.dobPlaceholder || 'DD/MM/YYYY'}
                      placeholderTextColor="#A59D94"
                      keyboardType="number-pad"
                      maxLength={10}
                      style={[styles.textInput, { fontSize: scaleFont(14.5) }]}
                    />
                    {dateOfBirth.length > 0 && (
                      <TouchableOpacity
                        onPress={() => setDateOfBirth('')}
                        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        style={{ marginRight: scaleWidth(6) }}
                      >
                        <Ionicons name="close-circle" size={scaleFont(16)} color="#999999" />
                      </TouchableOpacity>
                    )}
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => setDobPickerVisible(true)}
                      style={[
                        styles.calendarPickBtn,
                        {
                          paddingHorizontal: scaleWidth(8),
                          paddingVertical: scaleHeight(4),
                          borderRadius: scaleWidth(8),
                        },
                      ]}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Ionicons name="calendar-outline" size={scaleFont(15)} color={colors.primary} />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Error Banner */}
                {errorMsg ? (
                  <View style={[styles.errorWrap, { marginBottom: scaleHeight(10) }]}>
                    <Ionicons name="alert-circle-outline" size={scaleFont(14)} color="#D32F2F" />
                    <Text style={[styles.errorMsgText, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(4) }]}>
                      {errorMsg}
                    </Text>
                  </View>
                ) : null}

                {/* Terms Notice */}
                <Text style={[styles.termsText, { fontSize: scaleFont(11), marginBottom: scaleHeight(16) }]}>
                  {strings.termsNotice}
                </Text>

                {/* Submit button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleRequestOtp}
                  disabled={isLoading || !fullName.trim() || !gender || !dateOfBirth.trim() || mobileNumber.length < 10}
                  style={[
                    styles.primaryButton,
                    {
                      height: scaleHeight(50),
                      borderRadius: 14,
                    },
                    (isLoading || !fullName.trim() || !gender || !dateOfBirth.trim() || mobileNumber.length < 10) && styles.disabledButton,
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
                    setStep('form');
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

                {/* Verify & Create Account Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleVerifySignup}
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
                        {strings.verifySignupBtn}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            )}

            {/* Divider */}
            <View style={[styles.dividerWrap, { marginVertical: scaleHeight(18) }]}>
              <View style={styles.dividerLine} />
              <View style={styles.dividerSun}>
                <SunLogo size={scaleFont(16)} color={colors.gold} />
              </View>
              <View style={styles.dividerLine} />
            </View>

            {/* Switch to Login */}
            <View style={styles.switchRow}>
              <Text style={[styles.switchPromptText, { fontSize: scaleFont(12.5) }]}>
                {strings.alreadyHaveAccount}{' '}
              </Text>
              <TouchableOpacity activeOpacity={0.7} onPress={onNavigateLogin}>
                <Text style={[styles.switchLinkText, { fontSize: scaleFont(13) }]}>
                  {strings.loginLink}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Astrologer Role Link */}
            {onNavigateAstrologerLogin ? (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={onNavigateAstrologerLogin}
                style={[
                  styles.astrologerPortalRow,
                  {
                    marginTop: scaleHeight(22),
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

      {/* Account Created / Welcome Confirmation Popup */}
      <VedicPopupModal
        visible={signupSuccessModalVisible}
        type="welcome_signup"
        title={strings.accountCreated}
        badgeText={`🙏 ${signedUpUser?.fullName || fullName || 'Devotee'}`}
        subBadgeText={`+91 ${mobileNumber}`}
        message={strings.accountCreatedBlessing}
        confirmText={strings.proceedToDashboard}
        onConfirm={() => {
          setSignupSuccessModalVisible(false);
          if (onSignUpSuccess && signedUpUser) {
            onSignUpSuccess(signedUpUser);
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

      {/* Date of Birth Interactive Picker Modal */}
      <DobPickerModal
        visible={dobPickerVisible}
        currentValue={dateOfBirth}
        onConfirm={(formatted) => {
          setDateOfBirth(formatted);
          if (errorMsg) setErrorMsg('');
        }}
        onClose={() => setDobPickerVisible(false)}
        strings={strings}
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
    alignItems: 'center',
    paddingTop: 16,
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
  inputGroup: {
    width: '100%',
  },
  fieldLabel: {
    fontFamily: typography.sansSemiBold,
    color: colors.textDark,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2D8CC',
    borderRadius: 12,
  },
  textInput: {
    flex: 1,
    fontFamily: typography.sansMedium,
    color: colors.textDark,
    padding: 0,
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
    height: 20,
    backgroundColor: '#DCD4C8',
    marginHorizontal: 8,
  },
  phoneTextInput: {
    flex: 1,
    fontFamily: typography.sansMedium,
    color: colors.textDark,
    padding: 0,
  },
  genderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  genderPill: {
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E2D8CC',
  },
  genderPillSelected: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  genderPillText: {
    fontFamily: typography.sansMedium,
    color: colors.textDark,
  },
  genderPillTextSelected: {
    fontFamily: typography.sansBold,
    color: colors.primary,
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
  dobLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calendarLinkText: {
    fontFamily: typography.sansMedium,
    color: colors.primary,
    fontWeight: '600',
  },
  calendarPickBtn: {
    backgroundColor: '#FFF7ED',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
});
