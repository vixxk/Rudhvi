import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { AstrologerPortalTranslationDictionary } from '../../../../i18n/astrologerPortalTranslations';
import LotusIcon from '../../../user/UserDashboard/components/LotusIcon';

interface AstrologerLoginFormCardProps {
  strings: AstrologerPortalTranslationDictionary;

  // Active Login Mode (optional for backwards compatibility)
  authMode?: 'otp' | 'password';
  onChangeAuthMode?: (mode: 'otp' | 'password') => void;

  // OTP Mode Props
  phone: string;
  onChangePhone: (val: string) => void;
  otp: string;
  onChangeOtp: (val: string) => void;
  otpSent: boolean;
  onSendOtp: () => void;
  onEditPhone: () => void;
  onResendOtp: () => void;
  onVerifyOtp: () => void;

  // Password Mode Props (optional for backwards compatibility)
  email?: string;
  onChangeEmail?: (val: string) => void;
  password?: string;
  onChangePassword?: (val: string) => void;
  rememberMe?: boolean;
  onToggleRememberMe?: () => void;
  onForgotPassword?: () => void;
  onLoginPassword?: () => void;

  // Common Props
  onApply: () => void;
  onNavigateDevoteeLogin?: (prefillPhone?: string) => void;
  isLoading?: boolean;
}

export const AstrologerLoginFormCard: React.FC<AstrologerLoginFormCardProps> = ({
  strings,
  phone,
  onChangePhone,
  otp,
  onChangeOtp,
  otpSent,
  onSendOtp,
  onEditPhone,
  onResendOtp,
  onVerifyOtp,
  onApply,
  onNavigateDevoteeLogin,
  isLoading = false,
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();

  // OTP countdown timer
  const [secondsLeft, setSecondsLeft] = useState(30);
  const otpInputRef = useRef<any>(null);

  useEffect(() => {
    if (!otpSent) return;
    setSecondsLeft(30);
  }, [otpSent]);

  useEffect(() => {
    if (!otpSent || secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [otpSent, secondsLeft]);

  const handleResendPress = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(30);
      onResendOtp();
    }
  };

  const digits = [0, 1, 2, 3];

  return (
    <View style={styles.container}>
      {/* Main Form Card */}
      <View style={[styles.card, { borderRadius: scaleWidth(18), padding: scaleWidth(16) }]}>
        {!otpSent ? (
          // Step 1: Enter Mobile Number
          <View>
            <View style={styles.inputGroup}>
              <Text style={[styles.inputLabel, { fontSize: scaleFont(14), marginBottom: scaleHeight(6) }]}>
                {strings.enterMobileNumberForOtp}
              </Text>
              <View style={[styles.inputContainer, { height: scaleHeight(48), borderRadius: scaleWidth(10) }]}>
                <View style={styles.countryCodeBadge}>
                  <Text style={[styles.flagEmoji, { fontSize: scaleFont(15) }]}>🇮🇳</Text>
                  <Text style={[styles.countryCodeText, { fontSize: scaleFont(14) }]}>+91</Text>
                </View>
                <View style={styles.codeDivider} />
                <TextInput
                  style={[styles.inputField, { fontSize: scaleFont(15), letterSpacing: 1 }]}
                  placeholder="98765 43210"
                  placeholderTextColor="#9CA3AF"
                  value={phone}
                  onChangeText={(txt) => onChangePhone(txt.replace(/[^0-9]/g, '').slice(0, 10))}
                  keyboardType="phone-pad"
                  maxLength={10}
                />
              </View>
            </View>

            {/* Get OTP Button */}
            <TouchableOpacity
              style={[styles.loginButton, { height: scaleHeight(48), borderRadius: scaleWidth(10), marginTop: scaleHeight(16) }]}
              onPress={onSendOtp}
              disabled={isLoading}
              activeOpacity={0.88}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={[styles.loginButtonText, { fontSize: scaleFont(15) }]}>
                  {strings.getOtpButton}  →
                </Text>
              )}
            </TouchableOpacity>
          </View>
        ) : (
          // Step 2: Enter 4-Digit OTP
          <View>
            {/* Phone Chip with Edit */}
            <View style={[styles.phoneChipContainer, { marginBottom: scaleHeight(14) }]}>
              <View
                style={[
                  styles.phoneChip,
                  {
                    paddingHorizontal: scaleWidth(12),
                    height: scaleHeight(36),
                    borderRadius: scaleHeight(18),
                  },
                ]}
              >
                <Ionicons name="phone-portrait-outline" size={scaleFont(14)} color={colors.primary} />
                <Text
                  style={[
                    styles.phoneChipNumber,
                    { fontSize: scaleFont(13.5), marginHorizontal: scaleWidth(6) },
                  ]}
                >
                  +91 {phone}
                </Text>
                <View style={styles.chipDivider} />
                <TouchableOpacity
                  onPress={onEditPhone}
                  activeOpacity={0.7}
                  style={styles.editBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons name="pencil-outline" size={scaleFont(12)} color={colors.primary} style={{ marginRight: 3 }} />
                  <Text style={[styles.editBtnText, { fontSize: scaleFont(12) }]}>
                    {strings.editPhone}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            <Text style={[styles.otpSubLabel, { fontSize: scaleFont(13), marginBottom: scaleHeight(10) }]}>
              {strings.weSentCodeTo} <Text style={{ fontWeight: '700', color: '#1E293B' }}>+91 {phone}</Text>
            </Text>

            {/* Hidden Real TextInput */}
            <TextInput
              ref={otpInputRef}
              value={otp}
              onChangeText={(val) => onChangeOtp(val.replace(/[^0-9]/g, '').slice(0, 4))}
              keyboardType="number-pad"
              maxLength={4}
              style={styles.hiddenInput}
              autoFocus
            />

            {/* 4 Digit Boxes */}
            <TouchableOpacity
              activeOpacity={1}
              onPress={() => otpInputRef.current?.focus()}
              style={[styles.boxesRow, { marginVertical: scaleHeight(10) }]}
            >
              {digits.map((index) => {
                const char = otp[index] || '';
                const isFocused = otp.length === index;

                return (
                  <View
                    key={index}
                    style={[
                      styles.box,
                      {
                        width: scaleWidth(54),
                        height: scaleWidth(54),
                        borderRadius: scaleWidth(12),
                      },
                      isFocused && styles.boxFocused,
                      char !== '' && styles.boxFilled,
                    ]}
                  >
                    <Text style={[styles.boxText, { fontSize: scaleFont(22) }]}>
                      {char}
                    </Text>
                  </View>
                );
              })}
            </TouchableOpacity>

            {/* Resend Timer Row */}
            <View style={[styles.resendRow, { marginVertical: scaleHeight(10) }]}>
              {secondsLeft > 0 ? (
                <Text style={[styles.timerText, { fontSize: scaleFont(12.5) }]}>
                  {strings.resendOtpIn}{' '}
                  <Text style={styles.timerCount}>00:{secondsLeft < 10 ? `0${secondsLeft}` : secondsLeft}</Text>
                </Text>
              ) : (
                <TouchableOpacity onPress={handleResendPress} activeOpacity={0.7} style={styles.resendBtn}>
                  <Ionicons name="refresh-outline" size={scaleFont(14)} color={colors.primary} style={{ marginRight: 4 }} />
                  <Text style={[styles.resendBtnText, { fontSize: scaleFont(13) }]}>
                    {strings.resendOtp}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Verify & Enter Portal Button */}
            <TouchableOpacity
              style={[styles.loginButton, { height: scaleHeight(48), borderRadius: scaleWidth(10), marginTop: scaleHeight(8) }]}
              onPress={onVerifyOtp}
              disabled={isLoading}
              activeOpacity={0.88}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={[styles.loginButtonText, { fontSize: scaleFont(15) }]}>
                  {strings.verifyAndEnterPortal}  →
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {/* Security Badge */}
        <View style={[styles.securityBadge, { borderRadius: scaleWidth(10), padding: scaleWidth(10), marginTop: scaleHeight(14) }]}>
          <Text style={[styles.shieldIcon, { fontSize: scaleFont(16) }]}>🛡</Text>
          <View style={styles.badgeDivider} />
          <Text style={[styles.securityBadgeText, { fontSize: scaleFont(11.5) }]}>
            {strings.secureAccessBadge}
          </Text>
        </View>
      </View>

      {/* Lotus Motif Divider */}
      <View style={[styles.lotusDividerRow, { marginVertical: scaleHeight(16) }]}>
        <View style={styles.dividerLine} />
        <View style={{ marginHorizontal: scaleWidth(12), alignItems: 'center', justifyContent: 'center' }}>
          <LotusIcon size={scaleFont(24)} color="#D48806" />
        </View>
        <View style={styles.dividerLine} />
      </View>

      {/* Apply as an Astrologer Link */}
      <View style={styles.applyContainer}>
        <Text style={[styles.newToRudhviText, { fontSize: scaleFont(13) }]}>
          {strings.newToRudhvi}
        </Text>
        <TouchableOpacity onPress={onApply} activeOpacity={0.7} style={{ marginTop: scaleHeight(4) }}>
          <Text style={[styles.applyLinkText, { fontSize: scaleFont(13.5) }]}>
            {strings.applyAsAstrologer}
          </Text>
        </TouchableOpacity>

        {onNavigateDevoteeLogin && (
          <TouchableOpacity
            onPress={() => onNavigateDevoteeLogin()}
            activeOpacity={0.75}
            style={{
              marginTop: scaleHeight(14),
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              paddingVertical: scaleHeight(9),
              paddingHorizontal: scaleWidth(18),
              borderRadius: scaleWidth(20),
              backgroundColor: '#FFF1F2',
              borderWidth: 1,
              borderColor: '#FECDD3',
            }}
          >
            <Ionicons name="person-outline" size={scaleFont(14)} color={colors.primary} style={{ marginRight: scaleWidth(6) }} />
            <Text style={[styles.applyLinkText, { fontSize: scaleFont(13), textDecorationLine: 'none' }]}>
              {strings.signInAsDevotee || 'Sign in as Devotee'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EFE7DA',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
  },
  inputGroup: {
    width: '100%',
  },
  inputLabel: {
    fontFamily: typography.sansMedium,
    fontWeight: '700',
    color: '#1E293B',
    includeFontPadding: false,
  },
  inputContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  countryCodeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingRight: 8,
  },
  flagEmoji: {
    marginRight: 4,
  },
  countryCodeText: {
    fontFamily: typography.sansMedium,
    fontWeight: '600',
    color: '#1E293B',
    includeFontPadding: false,
  },
  codeDivider: {
    width: 1,
    height: 22,
    backgroundColor: '#CBD5E1',
    marginRight: 10,
  },
  inputField: {
    flex: 1,
    color: '#1E293B',
    padding: 0,
    fontFamily: typography.sansRegular,
    includeFontPadding: false,
  },
  phoneChipContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  phoneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FBF8F4',
    borderWidth: 1,
    borderColor: 'rgba(217, 148, 38, 0.35)',
  },
  phoneChipNumber: {
    fontFamily: typography.sansMedium,
    fontWeight: '700',
    color: '#1E293B',
    includeFontPadding: false,
  },
  chipDivider: {
    width: 1,
    height: 14,
    backgroundColor: 'rgba(217, 148, 38, 0.35)',
    marginRight: 6,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  editBtnText: {
    fontFamily: typography.sansMedium,
    fontWeight: '700',
    color: colors.primary,
    includeFontPadding: false,
  },
  otpSubLabel: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
    textAlign: 'center',
    includeFontPadding: false,
  },
  hiddenInput: {
    position: 'absolute',
    width: 1,
    height: 1,
    opacity: 0.01,
  },
  boxesRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 12,
  },
  box: {
    backgroundColor: '#FAF8F5',
    borderWidth: 1.5,
    borderColor: '#E2D9CC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  boxFocused: {
    borderColor: colors.primary,
    borderWidth: 2,
    backgroundColor: '#FFFFFF',
    elevation: 2,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  boxFilled: {
    borderColor: colors.gold,
    backgroundColor: '#FFFFFF',
  },
  boxText: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#1E293B',
    textAlign: 'center',
    includeFontPadding: false,
  },
  resendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    fontFamily: typography.sansRegular,
    color: '#71717A',
    includeFontPadding: false,
  },
  timerCount: {
    fontWeight: '700',
    color: colors.primary,
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resendBtnText: {
    fontFamily: typography.sansMedium,
    fontWeight: '700',
    color: colors.primary,
    includeFontPadding: false,
  },
  loginButton: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  loginButtonText: {
    fontFamily: typography.sansMedium,
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.3,
    includeFontPadding: false,
  },
  securityBadge: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#EFE3C3',
    flexDirection: 'row',
    alignItems: 'center',
  },
  shieldIcon: {
    color: '#D48806',
  },
  badgeDivider: {
    width: 1,
    height: 16,
    backgroundColor: '#DDD0AE',
    marginHorizontal: 8,
  },
  securityBadgeText: {
    color: '#3B4D66',
    flex: 1,
    fontWeight: '500',
    fontFamily: typography.sansRegular,
    includeFontPadding: false,
  },
  lotusDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E7DFD0',
    maxWidth: 60,
  },
  applyContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  newToRudhviText: {
    fontFamily: typography.sansRegular,
    color: '#1E293B',
    fontWeight: '600',
    includeFontPadding: false,
  },
  applyLinkText: {
    fontFamily: typography.sansMedium,
    color: colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
    includeFontPadding: false,
  },
});
