import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import { useResponsive } from '../../../../theme/useResponsive';

interface RashifalHeaderProps {
  onBack: () => void;
  onNotificationPress?: () => void;
  title?: string;
}

export const RashifalHeader: React.FC<RashifalHeaderProps> = ({
  onBack,
  onNotificationPress,
  title,
}) => {
  const { scaleWidth, scaleFont, horizontalPadding } = useResponsive();

  return (
    <View style={[styles.headerContainer, { paddingHorizontal: horizontalPadding }]}>
      <TouchableOpacity
        onPress={onBack}
        style={[styles.iconButton, { width: scaleWidth(40), height: scaleWidth(40) }]}
        activeOpacity={0.7}
        accessibilityLabel="Back"
      >
        <Ionicons name="chevron-back" size={scaleFont(24)} color="#800000" />
      </TouchableOpacity>

      <View style={styles.brandRow}>
        <SunLogo size={scaleFont(24)} color="#D99426" />
        <Text style={[styles.brandText, { fontSize: scaleFont(20), marginLeft: scaleWidth(6) }]}>
          {title || 'Rashifal'}
        </Text>
      </View>

      <View style={styles.rightActionsRow}>
        {onNotificationPress ? (
          <NotificationBell onPress={onNotificationPress} hasUnread={false} />
        ) : (
          <View style={{ width: scaleWidth(40) }} />
        )}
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
    borderBottomColor: '#F1F5F9',
  },
  rightActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#7B1113',
    letterSpacing: 0.5,
  },
});
