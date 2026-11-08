import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import NotificationBell from './NotificationBell';
import SunLogo from './SunLogo';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface HeaderProps {
  onMenuPress?: () => void;
  onNotificationPress?: () => void;
  onWalletPress?: () => void;
  walletBalance?: number;
  unreadCount?: number;
}

export default function Header({
  onMenuPress,
  onNotificationPress,
  onWalletPress,
  walletBalance = 0,
  unreadCount = 0,
}: HeaderProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  return (
    <View style={[styles.headerContainer, { paddingHorizontal: scaleWidth(14) }]}>
      {/* Hamburger Menu */}
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Menu"
        activeOpacity={0.7}
        onPress={onMenuPress}
        style={styles.iconButton}
      >
        <Ionicons name="menu-outline" size={scaleFont(26)} color={colors.textDark} />
      </TouchableOpacity>

      {/* Rudhvi Logo */}
      <View style={styles.logoContainer}>
        <SunLogo size={scaleFont(26)} color={colors.gold} />
        <Text
          style={[
            styles.logoText,
            {
              fontSize: scaleFont(24),
              marginLeft: scaleWidth(6),
            },
          ]}
        >
          Rudhvi
        </Text>
      </View>

      {/* Right Actions: Purse / Wallet Pill + Notification Bell */}
      <View style={styles.rightActionsRow}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Rudhvi Wallet Recharge"
          activeOpacity={0.75}
          onPress={onWalletPress}
          style={[styles.walletPill, { paddingHorizontal: scaleWidth(8), paddingVertical: 4, marginRight: scaleWidth(6) }]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="wallet-outline" size={scaleFont(15)} color={colors.primary} />
          <Text style={[styles.walletBalanceText, { fontSize: scaleFont(12), marginLeft: scaleWidth(4) }]}>
            ₹{walletBalance}
          </Text>
        </TouchableOpacity>

        {/* Notification Bell */}
        <NotificationBell onPress={onNotificationPress} hasUnread={unreadCount > 0} />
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
  iconButton: {
    width: 38,
    height: 38,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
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
  rightActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#F8D7DA',
    borderRadius: 16,
  },
  walletBalanceText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  badgeDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E53935',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
});
