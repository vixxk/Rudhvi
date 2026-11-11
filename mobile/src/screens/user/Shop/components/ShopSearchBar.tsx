import React from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface ShopSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  placeholder?: string;
  onMicPress?: () => void;
  onClearPress?: () => void;
}

export default function ShopSearchBar({
  value,
  onChangeText,
  placeholder = 'Search puja kits, rudraksha, crystals...',
  onMicPress,
  onClearPress,
}: ShopSearchBarProps): React.JSX.Element {
  const { scaleFont } = useResponsive();

  return (
    <View style={styles.searchContainer}>
      <Ionicons name="search" size={scaleFont(18)} color="#8E8E93" style={styles.searchIcon} />

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#A09E9B"
        style={[styles.input, { fontSize: scaleFont(13) }]}
      />

      {value.length > 0 && (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onClearPress || (() => onChangeText(''))}
          style={styles.clearBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="close-circle" size={scaleFont(17)} color="#8E8E93" />
        </TouchableOpacity>
      )}

      {/* Mic icon button (red/maroon) */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onMicPress}
        style={styles.micBtn}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      >
        <Ionicons name="mic" size={scaleFont(18)} color={colors.primary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E2D8',
    borderRadius: 24,
    paddingHorizontal: 14,
    paddingVertical: 8,
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  searchIcon: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontFamily: typography.sansRegular,
    color: colors.textDark,
    paddingVertical: 0,
  },
  clearBtn: {
    padding: 2,
    marginRight: 6,
  },
  micBtn: {
    padding: 2,
  },
});
