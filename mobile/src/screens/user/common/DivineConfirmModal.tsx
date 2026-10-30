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

export interface DivineConfirmModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm?: () => void;
  title: string;
  message: string;
  iconName?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
  iconBg?: string;
  confirmText?: string;
  cancelText?: string;
  isDestructive?: boolean;
  singleButton?: boolean;
  badgeText?: string;
  extraContent?: React.ReactNode;
}

export default function DivineConfirmModal({
  visible,
  onClose,
  onConfirm,
  title,
  message,
  iconName = 'notifications-off-outline',
  iconColor = colors.primary,
  iconBg = '#FFF1F2',
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  isDestructive = false,
  singleButton = false,
  badgeText,
  extraContent,
}: DivineConfirmModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm();
    } else {
      onClose();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.card,
                {
                  maxWidth: Math.min(width - scaleWidth(36), 380),
                  paddingHorizontal: scaleWidth(20),
                  paddingTop: scaleHeight(24),
                  paddingBottom: scaleHeight(20),
                  borderRadius: scaleWidth(20),
                },
              ]}
            >
              {/* Close Icon at top right */}
              <TouchableOpacity
                accessibilityRole="button"
                accessibilityLabel="Close"
                onPress={onClose}
                activeOpacity={0.7}
                style={[styles.closeButton, { top: scaleHeight(12), right: scaleWidth(12) }]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={scaleFont(18)} color="#78787E" />
              </TouchableOpacity>

              {/* Central Branded Icon Circle */}
              <View
                style={[
                  styles.iconCircle,
                  {
                    width: scaleWidth(58),
                    height: scaleWidth(58),
                    borderRadius: scaleWidth(29),
                    backgroundColor: iconBg,
                    marginBottom: scaleHeight(14),
                  },
                ]}
              >
                <Ionicons name={iconName} size={scaleFont(26)} color={iconColor} />
              </View>

              {/* Optional Divine Badge */}
              {badgeText ? (
                <View
                  style={[
                    styles.badge,
                    {
                      paddingHorizontal: scaleWidth(10),
                      paddingVertical: scaleHeight(3),
                      borderRadius: scaleWidth(12),
                      marginBottom: scaleHeight(8),
                    },
                  ]}
                >
                  <Text style={[styles.badgeText, { fontSize: scaleFont(10.5) }]}>
                    {badgeText}
                  </Text>
                </View>
              ) : null}

              {/* Title */}
              <Text style={[styles.title, { fontSize: scaleFont(18), marginBottom: scaleHeight(8) }]}>
                {title}
              </Text>

              {/* Message */}
              <Text style={[styles.message, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(16) }]}>
                {message}
              </Text>

              {/* Optional extra custom content */}
              {extraContent}

              {/* Action Buttons */}
              <View style={[styles.buttonRow, { marginTop: scaleHeight(8) }]}>
                {!singleButton && (
                  <TouchableOpacity
                    accessibilityRole="button"
                    accessibilityLabel={cancelText}
                    activeOpacity={0.8}
                    onPress={onClose}
                    style={[
                      styles.cancelButton,
                      {
                        height: scaleHeight(46),
                        borderRadius: scaleWidth(12),
                        marginRight: scaleWidth(10),
                      },
                    ]}
                  >
                    <Text style={[styles.cancelButtonText, { fontSize: scaleFont(13.5) }]}>
                      {cancelText}
                    </Text>
                  </TouchableOpacity>
                )}

                <TouchableOpacity
                  accessibilityRole="button"
                  accessibilityLabel={confirmText}
                  activeOpacity={0.85}
                  onPress={handleConfirm}
                  style={[
                    styles.confirmButton,
                    {
                      height: scaleHeight(46),
                      borderRadius: scaleWidth(12),
                      backgroundColor: isDestructive ? '#C62828' : colors.primary,
                    },
                  ]}
                >
                  <Text style={[styles.confirmButtonText, { fontSize: scaleFont(13.5) }]}>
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
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  card: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
    position: 'relative',
    borderWidth: 1,
    borderColor: '#F0EBE3',
  },
  closeButton: {
    position: 'absolute',
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  iconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  badge: {
    backgroundColor: '#FFF8E7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  badgeText: {
    fontFamily: typography.sansBold,
    color: '#B45309',
    letterSpacing: 0.3,
  },
  title: {
    fontFamily: typography.serifBold,
    color: colors.textDark,
    textAlign: 'center',
    letterSpacing: -0.2,
  },
  message: {
    fontFamily: typography.sansRegular,
    color: colors.textMedium,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 6,
  },
  buttonRow: {
    flexDirection: 'row',
    width: '100%',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#F5F3EF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E8E4DC',
  },
  cancelButtonText: {
    fontFamily: typography.sansMedium,
    color: '#555555',
  },
  confirmButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  confirmButtonText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    letterSpacing: 0.2,
  },
});

