import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface ProfileHeaderProps {
  onBackPress?: () => void;
  onSettingsPress?: () => void;
  onNotificationPress?: () => void;
}

export default function ProfileHeader({
  onBackPress,
  onSettingsPress,
  onNotificationPress,
}: ProfileHeaderProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  return (
    <View style={[styles.headerContainer, { paddingHorizontal: scaleWidth(16) }]}>
      {/* Back Arrow */}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Go back"
        activeOpacity={0.7}
        onPress={onBackPress}
        style={styles.iconButton}
      >
        <Ionicons name="chevron-back" size={scaleFont(28)} color={colors.primary} />
      </TouchableOpacity>

      {/* Rudhvi Logo */}
      <View style={styles.logoContainer}>
        <SunLogo size={scaleFont(28)} color={colors.gold} />
        <Text
          style={[
            styles.logoText,
            {
              fontSize: scaleFont(26),
              marginLeft: scaleWidth(6),
            },
          ]}
        >
          Rudhvi
        </Text>
      </View>

      {/* Right Actions: Notification Bell & Settings Gear */}
      <View style={styles.rightActionsRow}>
        <NotificationBell onPress={onNotificationPress} hasUnread={true} />
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Settings"
          activeOpacity={0.7}
          onPress={onSettingsPress}
          style={[styles.iconButton, { marginLeft: scaleWidth(6) }]}
        >
          <Ionicons name="settings-outline" size={scaleFont(22)} color={colors.primary} />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
  },
  rightActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: 0.5,
  },
});
