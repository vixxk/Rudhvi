import React from 'react';
import { View, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

export type PriceFilterType = 'all' | 'free' | 'paid';

interface PriceTypeFilterProps {
  selectedPriceType: PriceFilterType;
  onSelectPriceType: (type: PriceFilterType) => void;
  onFiltersPress: () => void;
  strings: TranslationDictionary;
}

export default function PriceTypeFilter({
  selectedPriceType,
  onSelectPriceType,
  onFiltersPress,
  strings,
}: PriceTypeFilterProps): React.JSX.Element {
  const { scaleFont } = useResponsive();

  const options: { id: PriceFilterType; labelKey: keyof TranslationDictionary; prefix?: string }[] = [
    { id: 'all', labelKey: 'filterAll' },
    { id: 'free', labelKey: 'filterFree' },
    { id: 'paid', labelKey: 'filterPaid', prefix: '₹ ' },
  ];

  return (
    <View style={styles.container}>
      <View style={styles.leftGroup}>
        {options.map((opt) => {
          const isSelected = selectedPriceType === opt.id;
          return (
            <TouchableOpacity
              key={opt.id}
              activeOpacity={0.8}
              onPress={() => onSelectPriceType(opt.id)}
              style={[
                styles.pill,
                {
                  backgroundColor: isSelected ? colors.primary : '#FFFFFF',
                  borderColor: isSelected ? colors.primary : '#E5DFD5',
                },
              ]}
            >
              <Text
                style={[
                  styles.pillText,
                  {
                    fontSize: scaleFont(12),
                    color: isSelected ? '#FFFFFF' : '#2C2C2E',
                    fontFamily: isSelected ? typography.sansBold : typography.sansMedium,
                    fontWeight: isSelected ? '700' : '500',
                  },
                ]}
              >
                {opt.prefix ? opt.prefix : ''}
                {strings[opt.labelKey] as string}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Filters Button */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onFiltersPress}
        style={styles.filtersBtn}
      >
        <Ionicons name="filter-outline" size={scaleFont(14)} color="#3A3A3C" style={{ marginRight: 4 }} />
        <Text style={[styles.filtersText, { fontSize: scaleFont(12) }]}>
          {strings.filters}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 0,
    paddingVertical: 6,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pill: {
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 18,
    borderWidth: 1,
    marginRight: 8,
  },
  pillText: {
    letterSpacing: 0.1,
  },
  filtersBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DFD5',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  filtersText: {
    fontFamily: typography.sansMedium,
    color: '#3A3A3C',
    fontWeight: '500',
  },
});
