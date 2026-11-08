import React from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface SearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onSearchPress?: () => void;
  onMicPress?: () => void;
  onClear?: () => void;
  placeholder?: string;
}

export default function SearchBar({
  value,
  onChangeText,
  onSearchPress,
  onMicPress,
  onClear,
  placeholder = 'Search puja, astrologer, products, services...',
}: SearchBarProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  return (
    <View style={[styles.searchContainer, { marginVertical: scaleWidth(10) }]}>
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onSearchPress}
        style={styles.iconWrapper}
        accessibilityLabel="Search"
      >
        <Ionicons name="search-outline" size={scaleFont(19)} color={colors.primary} />
      </TouchableOpacity>

      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#8C8885"
        style={[styles.input, { fontSize: scaleFont(13.5) }]}
        returnKeyType="search"
        onSubmitEditing={onSearchPress}
        autoCapitalize="none"
        autoCorrect={false}
      />

      {value.trim().length > 0 && (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onClear || (() => onChangeText(''))}
          style={styles.iconWrapper}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Clear Search"
        >
          <Ionicons name="close-circle" size={scaleFont(18)} color="#9E9E9E" />
        </TouchableOpacity>
      )}

      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onMicPress}
        style={[styles.iconWrapper, styles.micButton]}
        accessibilityLabel="Voice Search"
      >
        <Ionicons name="mic" size={scaleFont(19)} color={colors.primary} />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 26,
    height: 48,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#ECE7E1',
    shadowColor: '#9E1B22',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  iconWrapper: {
    padding: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micButton: {
    backgroundColor: '#FFF1F2',
    borderRadius: 16,
    marginLeft: 4,
    padding: 6,
  },
  input: {
    flex: 1,
    height: '100%',
    paddingHorizontal: 8,
    fontFamily: typography.sansRegular,
    color: colors.textDark,
  },
});
