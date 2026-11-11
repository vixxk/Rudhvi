import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useResponsive } from '../../../theme/useResponsive';
import { colors } from '../../../theme/colors';

interface AstrologerTopBarProps {
  onBack?: () => void;
  onHelp?: () => void;
}

export const AstrologerTopBar: React.FC<AstrologerTopBarProps> = ({ onBack, onHelp }) => {
  const { scaleWidth, scaleFont, horizontalPadding } = useResponsive();

  const handleHelp = () => {
    if (onHelp) {
      onHelp();
    } else {
      Alert.alert(
        'Rudhvi Partner Support',
        'Need assistance with your astrologer onboarding?\n\nEmail: partners@rudhvi.com\nHelpline: +91 800-783-4841\nAvailable: 9:00 AM - 9:00 PM IST',
        [{ text: 'Close', style: 'cancel' }]
      );
    }
  };

  return (
    <View style={[styles.container, { paddingHorizontal: horizontalPadding }]}>
      {onBack ? (
        <TouchableOpacity
          onPress={onBack}
          style={[styles.actionBtn, { width: scaleWidth(36), height: scaleWidth(36) }]}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Text style={[styles.backArrow, { fontSize: scaleFont(24) }]}>‹</Text>
        </TouchableOpacity>
      ) : (
        <View style={{ width: scaleWidth(36) }} />
      )}

      <View style={styles.brandRow}>
        <Text style={[styles.sunIcon, { fontSize: scaleFont(22), marginRight: scaleWidth(6) }]}>🔆</Text>
        <Text style={[styles.brandTitle, { fontSize: scaleFont(22) }]}>Rudhvi</Text>
      </View>

      <TouchableOpacity
        onPress={handleHelp}
        style={[styles.helpBtn, { width: scaleWidth(30), height: scaleWidth(30) }]}
        activeOpacity={0.7}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Text style={[styles.helpIcon, { fontSize: scaleFont(16) }]}>?</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(180, 83, 9, 0.1)',
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    color: '#800000',
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sunIcon: {
    color: '#E65100',
  },
  brandTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    color: '#800000',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  helpBtn: {
    borderRadius: 15,
    borderWidth: 1.5,
    borderColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpIcon: {
    color: '#800000',
    fontWeight: '700',
    fontFamily: 'PlusJakartaSans_700Bold',
  },
});

export default AstrologerTopBar;
