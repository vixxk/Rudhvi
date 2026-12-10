import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import KeyboardAwareModal from '../../common/KeyboardAwareModalContainer';

interface OtpModalProps {
  visible: boolean;
  mobileNumber: string;
  onVerify: (otp: string) => void;
  onClose: () => void;
  loading?: boolean;
}

export default function OtpModal({
  visible,
  mobileNumber,
  onVerify,
  onClose,
  loading = false,
}: OtpModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();
  const [otp, setOtp] = useState('');

  const handleVerify = () => {
    if (otp.trim().length === 4) {
      onVerify(otp.trim());
    }
  };

  return (
    <KeyboardAwareModal
      visible={visible}
      variant="center"
      animationType="fade"
      backdropColor="rgba(0, 0, 0, 0.5)"
      contentContainerStyle={{ maxWidth: 360, paddingHorizontal: scaleWidth(20) }}
      onRequestClose={onClose}
    >
      {({ maxCardHeight }) => (
        <View style={[styles.card, { maxHeight: maxCardHeight }]}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            bounces={false}
            keyboardShouldPersistTaps="handled"
            style={{ width: '100%' }}
            contentContainerStyle={{ alignItems: 'center' }}
          >
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={scaleFont(22)} color="#666666" />
            </TouchableOpacity>

            <View style={styles.iconCircle}>
              <Ionicons name="shield-checkmark" size={scaleFont(28)} color={colors.primary} />
            </View>

            <Text style={[styles.title, { fontSize: scaleFont(18) }]}>
              Verify Mobile Number
            </Text>

            <Text style={[styles.subtitle, { fontSize: scaleFont(12) }]}>
              Enter the 4-digit OTP sent to +91 {mobileNumber}
            </Text>

            <View style={styles.otpInputContainer}>
              <TextInput
                value={otp}
                onChangeText={setOtp}
                keyboardType="number-pad"
                maxLength={4}
                placeholder="1234"
                placeholderTextColor="#BBBBBB"
                style={[styles.otpInput, { fontSize: scaleFont(24) }]}
                autoFocus
              />
            </View>

            <Text style={[styles.hintText, { fontSize: scaleFont(10.5) }]}>
              (Default dev test OTP is: 1234)
            </Text>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleVerify}
              disabled={loading || otp.trim().length < 4}
              style={[
                styles.verifyBtn,
                (loading || otp.trim().length < 4) && styles.disabledBtn,
              ]}
            >
              {loading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={[styles.verifyBtnText, { fontSize: scaleFont(13.5) }]}>
                  Verify & Confirm
                </Text>
              )}
            </TouchableOpacity>
          </ScrollView>
        </View>
      )}
    </KeyboardAwareModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    width: '100%',
    maxWidth: 360,
    padding: 20,
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 8,
    elevation: 4,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    padding: 4,
  },
  iconCircle: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  title: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    textAlign: 'center',
  },
  subtitle: {
    fontFamily: typography.sansRegular,
    color: '#6E6E73',
    textAlign: 'center',
    marginTop: 6,
    paddingHorizontal: 8,
  },
  otpInputContainer: {
    marginVertical: 18,
    width: 140,
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
    alignItems: 'center',
  },
  otpInput: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
    textAlign: 'center',
    letterSpacing: 12,
    width: '100%',
    paddingVertical: 6,
  },
  hintText: {
    fontFamily: typography.sansMedium,
    color: '#9E9E9E',
    marginBottom: 16,
  },
  verifyBtn: {
    backgroundColor: colors.primary,
    borderRadius: 24,
    width: '100%',
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disabledBtn: {
    opacity: 0.5,
  },
  verifyBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
});
