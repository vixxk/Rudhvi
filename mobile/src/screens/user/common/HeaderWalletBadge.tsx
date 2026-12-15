import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet, StyleProp, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';

interface HeaderWalletBadgeProps {
  balance?: number;
  onPress?: () => void;
  style?: StyleProp<ViewStyle>;
}

/** Shared wallet balance pill rendered across devotee headers for consistent UI. */
export default function HeaderWalletBadge({
  balance = 0,
  onPress,
  style,
}: HeaderWalletBadgeProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();

  const pillStyle: StyleProp<ViewStyle> = [
    styles.walletPill,
    {
      paddingHorizontal: scaleWidth(9),
      paddingVertical: scaleHeight(4),
      borderRadius: scaleWidth(16),
    },
    style,
  ];

  const content = (
    <>
      <Ionicons name="wallet-outline" size={scaleFont(15)} color={colors.primary} />
      <Text
        numberOfLines={1}
        style={[
          styles.walletBalanceText,
          { fontSize: scaleFont(12), marginLeft: scaleWidth(4) },
        ]}
      >
        ₹{balance}
      </Text>
    </>
  );

  if (onPress) {
    return (
      <TouchableOpacity
        accessibilityRole="button"
        accessibilityLabel="Rudhvi Wallet Recharge"
        activeOpacity={0.75}
        onPress={onPress}
        style={pillStyle}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return (
    <View accessible accessibilityLabel="Rudhvi Wallet Balance" style={pillStyle}>
      {content}
    </View>
  );
}

const styles = StyleSheet.create({
  walletPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: '#F8D7DA',
  },
  walletBalanceText: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.primary,
  },
});

