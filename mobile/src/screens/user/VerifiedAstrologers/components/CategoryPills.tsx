import React, { useMemo } from 'react';
import { ScrollView, TouchableOpacity, Text, StyleSheet, View, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';
import { ALL_AI_CATEGORIES } from '../../AiAstrologers/components/AiCategoryModal';

export interface CategoryItem {
  id: string;
  labelKey: keyof TranslationDictionary;
  iconName?: keyof typeof Ionicons.glyphMap;
  iconColor?: string;
}

const DEFAULT_CATEGORIES: CategoryItem[] = [
  { id: 'all', labelKey: 'catAll' },
  { id: 'love', labelKey: 'catLove', iconName: 'heart', iconColor: '#E53935' },
  { id: 'career', labelKey: 'catCareer', iconName: 'briefcase', iconColor: '#C62828' },
  { id: 'marriage', labelKey: 'catMarriage', iconName: 'people', iconColor: '#E53935' },
  { id: 'finance', labelKey: 'catFinance', iconName: 'wallet', iconColor: '#C62828' },
  { id: 'health', labelKey: 'catHealth', iconName: 'fitness', iconColor: '#2E7D32' },
];

interface CategoryPillsProps {
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  onOpenCategories?: () => void;
  onMorePress?: () => void;
  strings: TranslationDictionary;
}

export default function CategoryPills({
  selectedCategory,
  onSelectCategory,
  onOpenCategories,
  onMorePress,
  strings,
}: CategoryPillsProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  const handleOpenCategories = onOpenCategories || onMorePress;

  const visiblePills = useMemo(() => {
    const exists = DEFAULT_CATEGORIES.some((p) => p.id === selectedCategory);
    if (!exists && selectedCategory !== 'all') {
      const match = ALL_AI_CATEGORIES.find((c) => c.id === selectedCategory);
      if (match) {
        return [...DEFAULT_CATEGORIES, match as CategoryItem];
      }
    }
    return DEFAULT_CATEGORIES;
  }, [selectedCategory]);

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={[styles.scrollView, { marginHorizontal: -scaleWidth(16) }]}
      contentContainerStyle={[styles.container, { paddingHorizontal: scaleWidth(16) }]}
    >
      {/* 4-Square Category Grid Icon Button - opens bottom categories popup */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={handleOpenCategories}
        accessibilityLabel="Open all categories"
        style={[
          styles.gridIconBtn,
          {
            width: scaleWidth(36),
            height: scaleWidth(36),
            borderRadius: scaleWidth(10),
          },
        ]}
      >
        <Ionicons name="apps-outline" size={scaleFont(17)} color="#1C1C1E" />
      </TouchableOpacity>

      {visiblePills.map((cat) => {
        const isSelected = selectedCategory === cat.id;
        const pillBg = isSelected ? colors.primary : '#FFFFFF';
        const textColor = isSelected ? '#FFFFFF' : '#2C2C2E';
        const iconColor = isSelected ? '#FFFFFF' : (cat.iconColor || colors.primary);
        const borderColor = isSelected ? colors.primary : '#EFEAE2';

        return (
          <TouchableOpacity
            key={cat.id}
            activeOpacity={0.8}
            onPress={() => onSelectCategory(cat.id)}
            style={[
              styles.pill,
              {
                backgroundColor: pillBg,
                borderColor: borderColor,
                paddingHorizontal: cat.id === 'all' ? scaleWidth(18) : scaleWidth(13),
                height: scaleWidth(32),
                borderRadius: scaleWidth(18),
                marginRight: scaleWidth(8),
              },
            ]}
          >
            {cat.iconName && (
              <View style={[styles.iconWrapper, { marginRight: scaleWidth(5) }]}>
                <Ionicons
                  name={cat.iconName}
                  size={scaleFont(13.5)}
                  color={iconColor}
                />
              </View>
            )}
            <Text
              style={[
                styles.pillText,
                {
                  fontSize: scaleFont(12.5),
                  color: textColor,
                  fontFamily: isSelected ? typography.sansBold : typography.sansMedium,
                  fontWeight: isSelected ? '700' : '500',
                  lineHeight: scaleFont(16),
                },
              ]}
            >
              {strings[cat.labelKey] as string}
            </Text>
          </TouchableOpacity>
        );
      })}

      {/* More > Pill */}
      {handleOpenCategories && (
        <TouchableOpacity
          activeOpacity={0.8}
          onPress={handleOpenCategories}
          style={[
            styles.pill,
            {
              backgroundColor: '#FFFFFF',
              borderColor: '#EFEAE2',
              paddingHorizontal: scaleWidth(14),
              paddingVertical: scaleWidth(7),
              borderRadius: scaleWidth(20),
            },
          ]}
        >
          <Text
            style={[
              styles.pillText,
              {
                fontSize: scaleFont(12.5),
                color: '#3A3A3C',
                fontFamily: typography.sansMedium,
                fontWeight: '500',
                lineHeight: scaleFont(16),
              },
            ]}
          >
            {strings.catMore} ›
          </Text>
        </TouchableOpacity>
      )}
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
  gridIconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEAE2',
    marginRight: 8,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.03,
    shadowRadius: 2,
  },
  iconWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
    paddingTop: Platform.OS === 'android' ? 0.5 : 0,
  },
  pillText: {
    letterSpacing: 0.1,
    includeFontPadding: false,
    textAlignVertical: 'center',
    alignSelf: 'center',
  },
});
