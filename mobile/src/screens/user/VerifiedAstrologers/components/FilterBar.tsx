import React from 'react';
import { ScrollView, TouchableOpacity, Text, View, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface FilterBarProps {
  isAvailableNowOnly: boolean;
  onToggleAvailableNow: () => void;
  selectedLanguage: string;
  onLanguagePress: () => void;
  isPriceFilterActive: boolean;
  priceLabel?: string;
  onPricePress: () => void;
  isRatingFilterActive: boolean;
  ratingLabel?: string;
  onRatingPress: () => void;
  strings: TranslationDictionary;
}

export default function FilterBar({
  isAvailableNowOnly,
  onToggleAvailableNow,
  selectedLanguage,
  onLanguagePress,
  isPriceFilterActive,
  priceLabel,
  onPricePress,
  isRatingFilterActive,
  ratingLabel,
  onRatingPress,
  strings,
}: FilterBarProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.scrollView, { marginHorizontal: -scaleWidth(16) }]}
      contentContainerStyle={[styles.container, { paddingHorizontal: scaleWidth(16) }]}
    >
      {/* 1. Available Now pill with green dot */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onToggleAvailableNow}
        style={[
          styles.chip,
          {
            height: scaleWidth(32),
            paddingHorizontal: scaleWidth(11),
            borderRadius: scaleWidth(18),
            marginRight: scaleWidth(8),
          },
          isAvailableNowOnly && styles.activeChip,
        ]}
      >
        <View style={[styles.greenDot, { width: scaleWidth(6.5), height: scaleWidth(6.5), borderRadius: scaleWidth(3.25), marginRight: scaleWidth(5) }]} />
        <Text
          style={[
            styles.chipText,
            {
              fontSize: scaleFont(12),
              color: isAvailableNowOnly ? colors.primary : '#2C2C2E',
              fontFamily: isAvailableNowOnly ? typography.sansBold : typography.sansMedium,
              fontWeight: isAvailableNowOnly ? '700' : '500',
              lineHeight: scaleFont(16),
            },
          ]}
        >
          {strings.availableNow}
        </Text>
      </TouchableOpacity>

      {/* 2. Language dropdown */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onLanguagePress}
        style={[
          styles.chip,
          {
            height: scaleWidth(32),
            paddingHorizontal: scaleWidth(11),
            borderRadius: scaleWidth(18),
            marginRight: scaleWidth(8),
          },
          selectedLanguage !== 'All' && styles.activeChip,
        ]}
      >
        <View style={[styles.iconWrapper, { marginRight: scaleWidth(4) }]}>
          <Ionicons
            name="globe-outline"
            size={scaleFont(14)}
            color={selectedLanguage !== 'All' ? colors.primary : '#555555'}
          />
        </View>
        <Text
          style={[
            styles.chipText,
            {
              fontSize: scaleFont(12),
              color: selectedLanguage !== 'All' ? colors.primary : '#2C2C2E',
              fontFamily: selectedLanguage !== 'All' ? typography.sansBold : typography.sansMedium,
              fontWeight: selectedLanguage !== 'All' ? '700' : '500',
              lineHeight: scaleFont(16),
            },
          ]}
        >
          {selectedLanguage === 'All' ? strings.language : selectedLanguage}
        </Text>
        <View style={[styles.chevronWrapper, { marginLeft: scaleWidth(3) }]}>
          <Ionicons
            name="chevron-down"
            size={scaleFont(12)}
            color={selectedLanguage !== 'All' ? colors.primary : '#777777'}
          />
        </View>
      </TouchableOpacity>

      {/* 3. Price filter */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onPricePress}
        style={[
          styles.chip,
          {
            height: scaleWidth(32),
            paddingHorizontal: scaleWidth(11),
            borderRadius: scaleWidth(18),
            marginRight: scaleWidth(8),
          },
          isPriceFilterActive && styles.activeChip,
        ]}
      >
        <Text
          style={[
            styles.chipText,
            {
              fontSize: scaleFont(12),
              color: isPriceFilterActive ? colors.primary : '#2C2C2E',
              fontFamily: isPriceFilterActive ? typography.sansBold : typography.sansMedium,
              fontWeight: isPriceFilterActive ? '700' : '500',
              lineHeight: scaleFont(16),
            },
          ]}
        >
          <Text style={{ fontFamily: typography.sansBold, fontWeight: '700', color: isPriceFilterActive ? colors.primary : '#555555' }}>
            ₹{' '}
          </Text>
          {priceLabel || strings.price}
        </Text>
        <View style={[styles.chevronWrapper, { marginLeft: scaleWidth(3) }]}>
          <Ionicons
            name="chevron-down"
            size={scaleFont(12)}
            color={isPriceFilterActive ? colors.primary : '#777777'}
          />
        </View>
      </TouchableOpacity>

      {/* 4. Rating filter */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onRatingPress}
        style={[
          styles.chip,
          {
            height: scaleWidth(32),
            paddingHorizontal: scaleWidth(11),
            borderRadius: scaleWidth(18),
            marginRight: scaleWidth(8),
          },
          isRatingFilterActive && styles.activeChip,
        ]}
      >
        <View style={[styles.iconWrapper, { marginRight: scaleWidth(3) }]}>
          <Ionicons
            name="star-outline"
            size={scaleFont(13)}
            color={isRatingFilterActive ? colors.primary : '#777777'}
          />
        </View>
        <Text
          style={[
            styles.chipText,
            {
              fontSize: scaleFont(12),
              color: isRatingFilterActive ? colors.primary : '#2C2C2E',
              fontFamily: isRatingFilterActive ? typography.sansBold : typography.sansMedium,
              fontWeight: isRatingFilterActive ? '700' : '500',
              lineHeight: scaleFont(16),
            },
          ]}
        >
          {ratingLabel || strings.rating}
        </Text>
        <View style={[styles.chevronWrapper, { marginLeft: scaleWidth(3) }]}>
          <Ionicons
            name="chevron-down"
            size={scaleFont(12)}
            color={isRatingFilterActive ? colors.primary : '#777777'}
          />
        </View>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  scrollView: {
    overflow: 'visible',
  },
  container: {
    paddingVertical: 5,
    flexDirection: 'row',
    alignItems: 'center',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E3DA',
  },
  activeChip: {
    borderColor: colors.primary,
    backgroundColor: '#FFF8F8',
  },
  greenDot: {
    backgroundColor: '#2E7D32',
    alignSelf: 'center',
  },
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    paddingTop: Platform.OS === 'android' ? 0.5 : 0,
  },
  chevronWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    paddingTop: Platform.OS === 'android' ? 1 : 0.5,
  },
  chipText: {
    letterSpacing: 0.1,
    includeFontPadding: false,
    textAlignVertical: 'center',
    alignSelf: 'center',
  },
});
