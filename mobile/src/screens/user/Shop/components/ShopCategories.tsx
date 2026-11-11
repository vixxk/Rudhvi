import React from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

export interface ShopCategoryItem {
  id: string;
  labelKey: keyof TranslationDictionary;
  image: any;
}

export const PUJA_SAMAGRI_CATEGORIES: ShopCategoryItem[] = [
  {
    id: 'puja_kits',
    labelKey: 'catPujaKits',
    image: require('../../../../../assets/shop/brass_thali.jpg'),
  },
  {
    id: 'samagri',
    labelKey: 'catSamagri',
    image: require('../../../../../assets/shop/samagri.jpg'),
  },
  {
    id: 'gangajal',
    labelKey: 'catGangajal',
    image: require('../../../../../assets/shop/gangajal.jpg'),
  },
  {
    id: 'havan',
    labelKey: 'catHavan',
    image: require('../../../../../assets/shop/havan_samagri.jpg'),
  },
  {
    id: 'diyas',
    labelKey: 'catDiyas',
    image: require('../../../../../assets/shop/brass_diya.jpg'),
  },
];

export const SPIRITUAL_STORE_CATEGORIES: ShopCategoryItem[] = [
  {
    id: 'rudraksha',
    labelKey: 'catRudraksha',
    image: require('../../../../../assets/shop/rudraksha_mala.jpg'),
  },
  {
    id: 'bracelets',
    labelKey: 'catBracelets',
    image: require('../../../../../assets/shop/chakra_bracelet.jpg'),
  },
  {
    id: 'crystals',
    labelKey: 'catCrystals',
    image: require('../../../../../assets/shop/crystals.jpg'),
  },
  {
    id: 'gemstones',
    labelKey: 'catGemstones',
    image: require('../../../../../assets/shop/gemstones.jpg'),
  },
];

interface ShopCategoriesProps {
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  onViewAllPress?: () => void;
  strings: TranslationDictionary;
  storeMode?: 'puja_samagri' | 'spiritual_store';
}

export default function ShopCategories({
  selectedCategory,
  onSelectCategory,
  onViewAllPress,
  strings,
  storeMode = 'puja_samagri',
}: ShopCategoriesProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();
  const categories =
    storeMode === 'spiritual_store' ? SPIRITUAL_STORE_CATEGORIES : PUJA_SAMAGRI_CATEGORIES;

  return (
    <View style={styles.container}>
      {/* Header Row */}
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { fontSize: scaleFont(17.5) }]}>
          {strings.shopByCategory}
        </Text>
        <TouchableOpacity activeOpacity={0.7} onPress={onViewAllPress}>
          <Text style={[styles.viewAllText, { fontSize: scaleFont(12.5) }]}>
            {strings.viewAll} ›
          </Text>
        </TouchableOpacity>
      </View>

      {/* Horizontal Circular Categories Scroll */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollList}
      >
        {categories.map((cat) => {
          const isSelected = selectedCategory === cat.id;

          return (
            <TouchableOpacity
              key={cat.id}
              activeOpacity={0.8}
              onPress={() => onSelectCategory(isSelected ? 'all' : cat.id)}
              style={styles.categoryItem}
            >
              <View
                style={[
                  styles.imageCircle,
                  { width: scaleWidth(58), height: scaleWidth(58) },
                  isSelected && styles.activeImageCircle,
                ]}
              >
                <Image source={cat.image} style={styles.categoryImage} resizeMode="cover" />
              </View>

              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}
                style={[
                  styles.categoryLabel,
                  {
                    fontSize: scaleFont(11),
                    color: isSelected ? colors.primary : '#333333',
                    fontFamily: isSelected ? typography.sansBold : typography.sansMedium,
                    fontWeight: isSelected ? '700' : '500',
                  },
                ]}
              >
                {strings[cat.labelKey] as string}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 6,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
  },
  viewAllText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary,
    fontWeight: '600',
  },
  scrollList: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  categoryItem: {
    alignItems: 'center',
    marginRight: 14,
    width: 66,
  },
  imageCircle: {
    borderRadius: 30,
    overflow: 'hidden',
    backgroundColor: '#F3EDE4',
    borderWidth: 1.5,
    borderColor: '#EFE7DA',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  activeImageCircle: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  categoryImage: {
    width: '100%',
    height: '100%',
  },
  categoryLabel: {
    marginTop: 6,
    textAlign: 'center',
  },
});
