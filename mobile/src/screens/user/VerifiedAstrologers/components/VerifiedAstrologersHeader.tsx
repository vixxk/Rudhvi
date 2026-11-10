import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface VerifiedAstrologersHeaderProps {
  onBackPress?: () => void;
  onWalletPress?: () => void;
  onNotificationPress?: () => void;
  onSearchPress?: () => void;
  walletBalance?: number;
  unreadCount?: number;
}

export default function VerifiedAstrologersHeader({
  onBackPress,
  onWalletPress,
  onNotificationPress,
  onSearchPress,
  walletBalance = 0,
  unreadCount = 1,
}: VerifiedAstrologersHeaderProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  return (
    <View style={styles.headerContainer}>
      {/* Left: Back button + Brand logo & name */}
      <View style={styles.leftGroup}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBackPress}
          style={styles.backButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={scaleFont(22)} color={colors.primary} />
        </TouchableOpacity>

        <View style={styles.brandRow}>
          <SunLogo size={scaleFont(26)} color="#D99426" />
          <Text style={[styles.brandText, { fontSize: scaleFont(22), marginLeft: scaleWidth(6) }]}>
            Rudhvi
          </Text>
        </View>
      </View>

      {/* Right actions: Wallet, Notification, Search */}
      <View style={styles.rightActions}>
        {/* Wallet pill */}
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onWalletPress}
          style={styles.walletPill}
        >
          <Ionicons name="wallet-outline" size={scaleFont(14)} color="#2C2C2E" />
          <Text style={[styles.walletText, { fontSize: scaleFont(12) }]}>
            ₹{walletBalance}
          </Text>
        </TouchableOpacity>

        {/* Bell notification */}
        <NotificationBell onPress={onNotificationPress} hasUnread={unreadCount > 0} style={{ marginHorizontal: 2 }} />

        {/* Search button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onSearchPress}
          style={[styles.bellButton, { marginLeft: 6 }]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="search" size={scaleFont(21)} color="#1C1C1E" />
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
    borderBottomColor: '#F7F4EF',
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backButton: {
    padding: 4,
    marginRight: 6,
    justifyContent: 'center',
    alignItems: 'center',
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
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#D4AF37',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginRight: 10,
  },
  walletText: {
    fontFamily: typography.sansBold,
    color: '#2C2C2E',
    marginLeft: 4,
    fontWeight: '700',
  },
  bellButton: {
    position: 'relative',
    padding: 4,
  },
  redBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E53935',
  },
});
