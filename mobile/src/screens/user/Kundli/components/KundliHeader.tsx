import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import { useResponsive } from '../../../../theme/useResponsive';

interface KundliHeaderProps {
  onBack: () => void;
  onHelp?: () => void;
  onNotificationPress?: () => void;
}

export const KundliHeader: React.FC<KundliHeaderProps> = ({ onBack, onHelp, onNotificationPress }) => {
  const { scaleWidth, scaleFont, horizontalPadding } = useResponsive();

  return (
    <View style={[styles.headerContainer, { paddingHorizontal: horizontalPadding }]}>
      <TouchableOpacity
        onPress={onBack}
        style={[styles.iconButton, { width: scaleWidth(36), height: scaleWidth(36) }]}
        activeOpacity={0.7}
        accessibilityLabel="Back"
      >
        <Ionicons name="chevron-back" size={scaleFont(24)} color="#800000" />
      </TouchableOpacity>

      <View style={styles.brandRow}>
        <SunLogo size={scaleFont(26)} color="#D99426" />
        <Text style={[styles.brandText, { fontSize: scaleFont(23), marginLeft: scaleWidth(6) }]}>Rudhvi</Text>
      </View>

      <View style={styles.rightActionsRow}>
        <NotificationBell onPress={onNotificationPress} hasUnread={true} />
        <TouchableOpacity
          onPress={onHelp}
          style={[styles.helpCircle, { width: scaleWidth(26), height: scaleWidth(26), borderRadius: scaleWidth(13), marginLeft: scaleWidth(6) }]}
          activeOpacity={0.7}
          accessibilityLabel="Help"
        >
          <Text style={[styles.helpText, { fontSize: scaleFont(14) }]}>?</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F2EFEB',
  },
  rightActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    color: '#800000',
    fontWeight: '800',
    lineHeight: 28,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sunIcon: {
    color: '#E07A00',
  },
  brandText: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#7B1113',
    letterSpacing: 0.5,
  },
  helpCircle: {
    borderWidth: 1.5,
    borderColor: '#7B1113',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpText: {
    color: '#7B1113',
    fontWeight: '700',
  },
});
