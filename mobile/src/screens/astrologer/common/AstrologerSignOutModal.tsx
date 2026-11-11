import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getAstrologerPortalTranslation } from '../../../i18n/astrologerPortalTranslations';

interface AstrologerSignOutModalProps {
  visible: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  astrologerName?: string;
  currentLanguage?: string;
}

export default function AstrologerSignOutModal({
  visible,
  onCancel,
  onConfirm,
  astrologerName,
  currentLanguage = 'English',
}: AstrologerSignOutModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();
  const strings = getAstrologerPortalTranslation(currentLanguage);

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
            <View style={[styles.card, { maxWidth: Math.min(width - 40, 390) }]}>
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
              <Text style={[styles.title, { fontSize: scaleFont(18), marginBottom: scaleHeight(8) }]}>
                {strings.astrologerSignOutTitle}
              </Text>

              {/* Astrologer Badge */}
              <View
                style={[
                  styles.astroBadge,
                  {
                    paddingHorizontal: scaleWidth(12),
                    paddingVertical: scaleHeight(4),
                    marginBottom: scaleHeight(10),
                    borderRadius: 12,
                  },
                ]}
              >
                <Text style={[styles.astroBadgeText, { fontSize: scaleFont(12) }]}>
                  ✨ {astrologerName || 'Acharya Ji'} (Verified Partner)
                </Text>
              </View>

              {/* Message */}
              <Text style={[styles.message, { fontSize: scaleFont(13), marginBottom: scaleHeight(20) }]}>
                {strings.astrologerSignOutMessage}
              </Text>

              {/* Action Buttons Row */}
              <View style={styles.actionsRow}>
                {/* Stay Logged In Button */}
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
                    {strings.astrologerSignOutStay}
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
                    {strings.astrologerSignOutConfirm}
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
    backgroundColor: 'rgba(28, 20, 16, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    paddingTop: 26,
    paddingBottom: 22,
    paddingHorizontal: 22,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(217, 148, 38, 0.25)',
    shadowColor: '#1C1410',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 18,
    elevation: 8,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F9F7F5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircle: {
    backgroundColor: 'rgba(158, 27, 34, 0.08)',
    borderWidth: 1.5,
    borderColor: 'rgba(158, 27, 34, 0.18)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontFamily: typography.serifBold,
    fontWeight: '700',
    color: '#1C1410',
    textAlign: 'center',
    includeFontPadding: false,
  },
  astroBadge: {
    backgroundColor: 'rgba(217, 148, 38, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(217, 148, 38, 0.28)',
  },
  astroBadgeText: {
    fontFamily: typography.sansMedium,
    fontWeight: '600',
    color: '#8A5D0A',
    includeFontPadding: false,
  },
  message: {
    fontFamily: typography.sansRegular,
    color: '#655E57',
    textAlign: 'center',
    lineHeight: 19,
    paddingHorizontal: 6,
    includeFontPadding: false,
  },
  actionsRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    gap: 10,
  },
  cancelBtn: {
    flex: 1,
    backgroundColor: '#F4EFEA',
    borderWidth: 1,
    borderColor: 'rgba(28, 20, 16, 0.12)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontFamily: typography.sansMedium,
    fontWeight: '600',
    color: '#4A4139',
    includeFontPadding: false,
  },
  confirmBtn: {
    flex: 1.15,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 3,
  },
  confirmBtnText: {
    fontFamily: typography.sansMedium,
    fontWeight: '700',
    color: '#FFFFFF',
    includeFontPadding: false,
  },
});
