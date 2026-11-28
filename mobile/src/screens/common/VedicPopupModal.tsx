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
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import { useResponsive } from '../../theme/useResponsive';
import LotusIcon from '../user/UserDashboard/components/LotusIcon';

export type VedicPopupType = 'welcome_back' | 'welcome_signup' | 'success' | 'confirm' | 'info';

interface VedicPopupModalProps {
  visible: boolean;
  type?: VedicPopupType;
  title: string;
  badgeText?: string;
  subBadgeText?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  onConfirm: () => void;
  onCancel?: () => void;
  iconName?: keyof typeof Ionicons.glyphMap;
  customIcon?: React.ReactNode;
}

export default function VedicPopupModal({
  visible,
  type = 'info',
  title,
  badgeText,
  subBadgeText,
  message,
  confirmText = 'Proceed',
  cancelText,
  onConfirm,
  onCancel,
  iconName,
  customIcon,
}: VedicPopupModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();

  // Pick default icon based on type
  const renderIcon = () => {
    if (customIcon) return customIcon;

    if (iconName) {
      return (
        <Ionicons
          name={iconName}
          size={scaleFont(28)}
          color={type === 'confirm' ? colors.primary : '#D99426'}
        />
      );
    }

    switch (type) {
      case 'welcome_back':
        return (
          <Text
            style={{
              fontSize: scaleFont(24),
              lineHeight: scaleFont(30),
              textAlign: 'center',
              includeFontPadding: false,
            }}
          >
            🙏
          </Text>
        );
      case 'welcome_signup':
        return <LotusIcon size={Math.round(scaleWidth(32))} color="#800000" />;
      case 'success':
        return <Ionicons name="checkmark-circle" size={scaleFont(30)} color="#15803D" />;
      case 'confirm':
        return <Ionicons name="help-circle-outline" size={scaleFont(28)} color={colors.primary} />;
      default:
        return (
          <Text
            style={{
              fontSize: scaleFont(24),
              lineHeight: scaleFont(30),
              textAlign: 'center',
              includeFontPadding: false,
            }}
          >
            🔆
          </Text>
        );
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel || onConfirm}
    >
      <TouchableWithoutFeedback onPress={onCancel || onConfirm}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.card, { maxWidth: Math.min(width - 36, 400) }]}>
              {/* Optional Close Button */}
              {onCancel && (
                <TouchableOpacity
                  onPress={onCancel}
                  activeOpacity={0.7}
                  style={styles.closeBtn}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="close" size={scaleFont(18)} color="#7A7269" />
                </TouchableOpacity>
              )}

              {/* Icon Circle with Sacred Ring */}
              <View
                style={[
                  styles.iconRing,
                  {
                    width: scaleWidth(62),
                    height: scaleWidth(62),
                    borderRadius: scaleWidth(31),
                    marginBottom: scaleHeight(14),
                  },
                ]}
              >
                {renderIcon()}
              </View>

              {/* Title */}
              <Text
                style={[
                  styles.title,
                  {
                    fontSize: scaleFont(20),
                    marginBottom: scaleHeight(8),
                  },
                ]}
              >
                {title}
              </Text>

              {/* Badges Container */}
              {(badgeText || subBadgeText) && (
                <View style={[styles.badgeContainer, { marginBottom: scaleHeight(10) }]}>
                  {badgeText && (
                    <View
                      style={[
                        styles.badge,
                        {
                          paddingHorizontal: scaleWidth(12),
                          paddingVertical: scaleHeight(4),
                          borderRadius: 14,
                        },
                      ]}
                    >
                      <Text style={[styles.badgeText, { fontSize: scaleFont(12.5) }]}>
                        {badgeText}
                      </Text>
                    </View>
                  )}

                  {subBadgeText && (
                    <View
                      style={[
                        styles.subBadge,
                        {
                          paddingHorizontal: scaleWidth(10),
                          paddingVertical: scaleHeight(3),
                          borderRadius: 12,
                          marginTop: scaleHeight(4),
                        },
                      ]}
                    >
                      <Text style={[styles.subBadgeText, { fontSize: scaleFont(11.5) }]}>
                        {subBadgeText}
                      </Text>
                    </View>
                  )}
                </View>
              )}

              {/* Message */}
              <Text
                style={[
                  styles.message,
                  {
                    fontSize: scaleFont(13.5),
                    lineHeight: scaleFont(19.5),
                    marginBottom: scaleHeight(20),
                  },
                ]}
              >
                {message}
              </Text>

              {/* Buttons Row */}
              <View style={styles.actionsRow}>
                {cancelText && onCancel && (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={onCancel}
                    style={[
                      styles.cancelBtn,
                      {
                        height: scaleHeight(46),
                        borderRadius: 12,
                        paddingHorizontal: scaleWidth(10),
                      },
                    ]}
                  >
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.85}
                      style={[styles.cancelBtnText, { fontSize: scaleFont(13) }]}
                    >
                      {cancelText}
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={onConfirm}
                  style={[
                    styles.confirmBtn,
                    {
                      height: scaleHeight(46),
                      borderRadius: 12,
                      paddingHorizontal: scaleWidth(14),
                    },
                  ]}
                >
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.85}
                    style={[styles.confirmBtnText, { fontSize: scaleFont(14) }]}
                  >
                    {confirmText}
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
    paddingHorizontal: 18,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderRadius: 22,
    paddingTop: 26,
    paddingBottom: 22,
    paddingHorizontal: 22,
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(217, 148, 38, 0.35)',
    shadowColor: '#1C1410',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.22,
    shadowRadius: 20,
    elevation: 10,
  },
  closeBtn: {
    position: 'absolute',
    top: 14,
    right: 14,
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FAF7F2',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(217, 148, 38, 0.2)',
  },
  iconRing: {
    backgroundColor: 'rgba(217, 148, 38, 0.12)',
    borderWidth: 1.5,
    borderColor: 'rgba(217, 148, 38, 0.35)',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'visible',
  },
  title: {
    fontFamily: typography.serifBold,
    fontWeight: '700',
    color: '#1C1410',
    textAlign: 'center',
    includeFontPadding: false,
  },
  badgeContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    backgroundColor: 'rgba(217, 148, 38, 0.12)',
    borderWidth: 1,
    borderColor: 'rgba(217, 148, 38, 0.35)',
  },
  badgeText: {
    fontFamily: typography.sansMedium,
    fontWeight: '700',
    color: '#8A5D0A',
    includeFontPadding: false,
  },
  subBadge: {
    backgroundColor: '#F8F5F0',
    borderWidth: 1,
    borderColor: 'rgba(28, 20, 16, 0.1)',
  },
  subBadgeText: {
    fontFamily: typography.sansRegular,
    color: '#655E57',
    includeFontPadding: false,
  },
  message: {
    fontFamily: typography.sansRegular,
    color: '#554D46',
    textAlign: 'center',
    paddingHorizontal: 4,
    includeFontPadding: false,
  },
  actionsRow: {
    flexDirection: 'row',
    width: '100%',
    justifyContent: 'space-between',
    gap: 10,
  },
  cancelBtn: {
    flex: 0.78,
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
    flex: 1.5,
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

