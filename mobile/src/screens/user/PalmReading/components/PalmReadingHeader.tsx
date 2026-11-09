import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface PalmReadingHeaderProps {
  onBackPress?: () => void;
  onHelpPress?: () => void;
  onNotificationPress?: () => void;
}

export default function PalmReadingHeader({
  onBackPress,
  onHelpPress,
  onNotificationPress,
}: PalmReadingHeaderProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  return (
    <View style={styles.headerContainer}>
      {/* Back button */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onBackPress}
        style={styles.iconBtn}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="arrow-back" size={scaleFont(22)} color={colors.primary} />
      </TouchableOpacity>

      {/* Brand Logo & Name */}
      <View style={styles.brandRow}>
        <SunLogo size={scaleFont(28)} color="#D99426" />
        <Text style={[styles.brandText, { fontSize: scaleFont(22), marginLeft: scaleWidth(6) }]}>
          Rudhvi
        </Text>
      </View>

      {/* Right Actions: Notification Bell & Help */}
      <View style={styles.rightActionsRow}>
        <NotificationBell onPress={onNotificationPress} hasUnread={true} />
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onHelpPress}
          style={[styles.helpBtn, { marginLeft: scaleWidth(6) }]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="help-circle-outline" size={scaleFont(23)} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F2EFEB',
  },
  rightActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    padding: 4,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandText: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: -0.3,
  },
  helpBtn: {
    padding: 2,
  },
});
