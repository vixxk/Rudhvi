import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getUserAuthTranslation } from '../../../i18n/userAuthTranslations';

interface SignOutModalProps {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  userName?: string;
  currentLanguage?: string;
}

export default function SignOutModal({
  visible,
  onCancel,
  onConfirm,
  userName,
  currentLanguage = 'English',
}: SignOutModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();
  const strings = getUserAuthTranslation(currentLanguage);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
    >
      <TouchableWithoutFeedback onPress={onCancel}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.card, { maxWidth: Math.min(width - 40, 380) }]}>
              {/* Close Button top right */}
              <TouchableOpacity
                onPress={onCancel}
                activeOpacity={0.7}
                style={styles.closeBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={scaleFont(20)} color="#7A7269" />
              </TouchableOpacity>

              {/* Icon Circle */}
              <View
                style={[
                  styles.iconCircle,
                  {
                    width: scaleWidth(56),
                    height: scaleWidth(56),
                    borderRadius: scaleWidth(28),
                    marginBottom: scaleHeight(14),
                  },
                ]}
              >
                <Ionicons name="log-out-outline" size={scaleFont(28)} color={colors.primary} />
              </View>

              {/* Title */}
              <Text style={[styles.title, { fontSize: scaleFont(19), marginBottom: scaleHeight(8) }]}>
                {strings.signOutModalTitle}
              </Text>

              {/* User Greeting (if available) */}
              {userName ? (
                <View
                  style={[
                    styles.userBadge,
                    {
                      paddingHorizontal: scaleWidth(10),
                      paddingVertical: scaleHeight(4),
                      marginBottom: scaleHeight(8),
                      borderRadius: 12,
                    },
                  ]}
                >
                  <Text style={[styles.userBadgeText, { fontSize: scaleFont(12) }]}>
                    🙏 {userName}
                  </Text>
                </View>
              ) : null}

              {/* Message */}
              <Text style={[styles.message, { fontSize: scaleFont(13), marginBottom: scaleHeight(20) }]}>
                {strings.signOutModalMessage}
              </Text>

              {/* Action Buttons Row */}
              <View style={styles.actionsRow}>
                {/* Cancel Button */}
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={onCancel}
                  style={[
                    styles.cancelBtn,
                    {
                      height: scaleHeight(46),
                      borderRadius: 12,
                      paddingHorizontal: scaleWidth(14),
                    },
                  ]}
                >
                  <Text style={[styles.cancelBtnText, { fontSize: scaleFont(13.5) }]}>
                    {strings.signOutCancelBtn}
                  </Text>
                </TouchableOpacity>

                {/* Confirm Sign Out Button */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={onConfirm}
                  style={[
                    styles.confirmBtn,
                    {
                      height: scaleHeight(46),
                      borderRadius: 12,
                      paddingHorizontal: scaleWidth(16),
                    },
                  ]}
                >
                  <Ionicons name="log-out-outline" size={scaleFont(16)} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={[styles.confirmBtnText, { fontSize: scaleFont(13.5) }]}>
                    {strings.signOutConfirmBtn}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(28, 20, 16, 0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    padding: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#ECE4D8',
    shadowColor: '#1C1C1E',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.15,
    shadowRadius: 20,
    elevation: 8,
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F5EFE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconCircle: {
    backgroundColor: colors.primarySoft,
    borderWidth: 1.5,
    borderColor: '#F7C6C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    textAlign: 'center',
  },
  userBadge: {
    backgroundColor: '#FFF9E6',
    borderWidth: 1,
    borderColor: '#F1DE99',
    alignSelf: 'center',
  },
  userBadgeText: {
    fontFamily: typography.sansBold,
    color: '#856404',
  },
  message: {
    fontFamily: typography.sansRegular,
    color: colors.textMedium,
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 4,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#FAF5EE',
    borderWidth: 1.2,
    borderColor: '#E2D8CC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: typography.sansSemiBold,
    color: colors.textDark,
  },
  confirmBtn: {
    flex: 1.15,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  confirmBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});

