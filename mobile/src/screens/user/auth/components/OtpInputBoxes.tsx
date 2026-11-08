import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { UserAuthTranslation } from '../../../../i18n/userAuthTranslations';

interface OtpInputBoxesProps {
  otp: string;
  setOtp: (val: string) => void;
  mobileNumber: string;
  onEditMobile: () => void;
  onResendOtp: () => void;
  strings: UserAuthTranslation;
  error?: string;
}

export default function OtpInputBoxes({
  otp,
  setOtp,
  mobileNumber,
  onEditMobile,
  onResendOtp,
  strings,
  error,
}: OtpInputBoxesProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const inputRef = useRef<any>(null);
  const [secondsLeft, setSecondsLeft] = useState(30);

  useEffect(() => {
    if (secondsLeft <= 0) return;
    const timer = setInterval(() => {
      setSecondsLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => clearInterval(timer);
  }, [secondsLeft]);

  const handleResend = () => {
    if (secondsLeft === 0) {
      setSecondsLeft(30);
      onResendOtp();
    }
  };

  const digits = [0, 1, 2, 3];

  return (
    <View style={styles.container}>
      {/* Centered Phone Number Chip with Edit Action */}
      <View style={[styles.phoneChipContainer, { marginBottom: scaleHeight(20) }]}>
        <View
          style={[
            styles.phoneChip,
            {
              paddingHorizontal: scaleWidth(14),
              height: scaleHeight(38),
              borderRadius: scaleHeight(19),
            },
          ]}
        >
          <Ionicons name="phone-portrait-outline" size={scaleFont(15)} color={colors.primary} />
          
          <Text
            style={[
              styles.phoneChipNumber,
              {
                fontSize: scaleFont(14),
                marginHorizontal: scaleWidth(8),
              },
            ]}
          >
            +91 {mobileNumber}
          </Text>

          <View style={styles.chipDivider} />

          <TouchableOpacity
            onPress={onEditMobile}
            activeOpacity={0.7}
            style={styles.editBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="pencil" size={scaleFont(11)} color={colors.primary} />
            <Text
              style={[
                styles.editBtnText,
                {
                  fontSize: scaleFont(12),
                  marginLeft: scaleWidth(4),
                },
              ]}
            >
              {strings.editNumber}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Hidden real TextInput & visible digit boxes */}
      <TouchableOpacity
        activeOpacity={1}
        onPress={() => inputRef.current?.focus()}
        style={styles.boxesContainer}
      >
        {digits.map((index) => {
          const char = otp[index] || '';
          const isFocused = otp.length === index;
          return (
            <View
              key={index}
              style={[
                styles.digitBox,
                {
                  width: scaleWidth(62),
                  height: scaleHeight(60),
                  borderRadius: 14,
                },
                char ? styles.digitBoxFilled : null,
                isFocused ? styles.digitBoxActive : null,
              ]}
            >
              <Text
                style={[
                  styles.digitText,
                  { fontSize: scaleFont(24) },
                  char ? styles.digitTextFilled : null,
                ]}
              >
                {char || (isFocused ? '|' : '•')}
              </Text>
            </View>
          );
        })}

        <TextInput
          ref={inputRef}
          value={otp}
          onChangeText={(val) => {
            const clean = val.replace(/[^0-9]/g, '').slice(0, 4);
            setOtp(clean);
          }}
          keyboardType="number-pad"
          maxLength={4}
          style={styles.hiddenInput}
          autoFocus
        />
      </TouchableOpacity>

      {/* Error Message */}
      {error ? (
        <View style={[styles.errorRow, { marginTop: scaleHeight(10) }]}>
          <Ionicons name="alert-circle-outline" size={scaleFont(14)} color="#D32F2F" />
          <Text style={[styles.errorText, { fontSize: scaleFont(12), marginLeft: scaleWidth(5) }]}>
            {error}
          </Text>
        </View>
      ) : null}

      {/* Resend OTP Row */}
      <View style={[styles.resendRow, { marginTop: scaleHeight(18) }]}>
        {secondsLeft > 0 ? (
          <Text style={[styles.timerText, { fontSize: scaleFont(12.5) }]}>
            {strings.resendIn}{' '}
            <Text style={{ fontFamily: typography.sansBold, color: colors.primary }}>
              {secondsLeft}s
            </Text>
          </Text>
        ) : (
          <TouchableOpacity onPress={handleResend} activeOpacity={0.7} style={styles.resendBtn}>
            <Ionicons name="refresh-outline" size={scaleFont(14)} color={colors.primary} style={{ marginRight: 4 }} />
            <Text style={[styles.resendNowText, { fontSize: scaleFont(13) }]}>
              {strings.resendNow}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  phoneChipContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  phoneChip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FAF5EE',
    borderWidth: 1,
    borderColor: '#E8DFC8',
  },
  phoneChipNumber: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  chipDivider: {
    width: 1,
    height: 14,
    backgroundColor: '#DCD3C4',
    marginRight: 6,
  },
  editBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editBtnText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  boxesContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    position: 'relative',
    paddingHorizontal: 4,
  },
  digitBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#E2D8CC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  digitBoxFilled: {
    borderColor: colors.primary,
    backgroundColor: '#FFF9F9',
  },
  digitBoxActive: {
    borderColor: colors.gold,
    backgroundColor: '#FFFCF5',
  },
  digitText: {
    fontFamily: typography.sansMedium,
    color: '#D4C9BD',
    includeFontPadding: false,
    textAlignVertical: 'center',
    lineHeight: Platform.OS === 'ios' ? 28 : undefined,
  },
  digitTextFilled: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  hiddenInput: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: 1,
    height: 1,
    opacity: 0,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontFamily: typography.sansMedium,
    color: '#D32F2F',
    textAlign: 'center',
  },
  resendRow: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  resendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  timerText: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
  },
  resendNowText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    textDecorationLine: 'underline',
  },
});
