import React from 'react';
import { TouchableOpacity, Text, View, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface FloatingCartBarProps {
  itemCount: number;
  onPress: () => void;
  strings: TranslationDictionary;
}

export default function FloatingCartBar({
  itemCount,
  onPress,
  strings,
}: FloatingCartBarProps): React.JSX.Element | null {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();

  if (itemCount <= 0) return null;

  return (
    <View style={styles.container} pointerEvents="box-none">
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={onPress}
        style={[
          styles.pillButton,
          {
            borderRadius: scaleWidth(24),
            paddingHorizontal: scaleWidth(18),
            paddingVertical: scaleHeight(8.5),
          },
        ]}
      >
        <Ionicons
          name="bag-handle-outline"
          size={scaleFont(15)}
          color="#FFFFFF"
          style={{ marginRight: scaleWidth(7) }}
        />
        <Text style={[styles.text, { fontSize: scaleFont(12.5) }]}>
          {strings.viewCart} · {itemCount} {itemCount === 1 ? (strings.cartItems === 'items' ? 'item' : strings.cartItems) : strings.cartItems}
        </Text>
        <Ionicons
          name="arrow-forward"
          size={scaleFont(14)}
          color="#FFFFFF"
          style={{ marginLeft: scaleWidth(7) }}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 66,
    left: 0,
    right: 0,
    alignItems: 'center',
    zIndex: 99,
  },
  pillButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#8B0D18',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.25,
    shadowRadius: 5,
    elevation: 6,
  },
  text: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.2,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});
