import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface ShopHeaderProps {
  onBackPress?: () => void;
  onNotificationPress?: () => void;
  onCartPress?: () => void;
  cartCount?: number;
  unreadCount?: number;
}

export default function ShopHeader({
  onBackPress,
  onNotificationPress,
  onCartPress,
  cartCount = 0,
  unreadCount = 0,
}: ShopHeaderProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  return (
    <View style={styles.headerContainer}>
      {/* Back button */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onBackPress}
        style={styles.backButton}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
      </TouchableOpacity>

      {/* Brand logo & text */}
      <View style={styles.brandRow}>
        <SunLogo size={scaleFont(28)} color="#D99426" />
        <Text style={[styles.brandText, { fontSize: scaleFont(22), marginLeft: scaleWidth(6) }]}>
          Rudhvi
        </Text>
      </View>

      {/* Right actions: Bell & Cart */}
      <View style={styles.rightActions}>
        {/* Bell with red dot */}
        <NotificationBell onPress={onNotificationPress} hasUnread={unreadCount > 0} />

        {/* Cart with count badge */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onCartPress}
          style={[styles.iconBtn, { marginLeft: scaleWidth(10) }]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="cart-outline" size={scaleFont(24)} color="#1C1C1E" />
          {cartCount > 0 && (
            <View style={styles.cartBadge}>
              <Text style={styles.cartBadgeText}>
                {cartCount}
              </Text>
            </View>
          )}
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
    paddingVertical: 8,
    backgroundColor: '#FAFAF7',
  },
  backButton: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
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
  iconBtn: {
    position: 'relative',
    padding: 4,
  },
  bellDot: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#E53935',
  },
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    backgroundColor: '#C62828',
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FAFAF7',
  },
  cartBadgeText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 9.5,
    lineHeight: 12,
    includeFontPadding: false,
    textAlignVertical: 'center',
    textAlign: 'center',
  },
});
