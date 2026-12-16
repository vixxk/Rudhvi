import React, { useMemo } from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';
import { Product, StoreCategoryItem } from '../../../../types/product';
import { resolveStoreImage } from '../../../../utils/productImageUtils';
import { ShopCategoriesSkeleton } from '../../common/Skeleton';

const CATEGORY_LABEL_KEYS: Record<string, keyof TranslationDictionary> = {
  puja_kits: 'catPujaKits',
  samagri: 'catSamagri',
  gangajal: 'catGangajal',
  havan: 'catHavan',
  diyas: 'catDiyas',
  rudraksha: 'catRudraksha',
  bracelets: 'catBracelets',
  crystals: 'catCrystals',
  gemstones: 'catGemstones',
};

const DEFAULT_ENGLISH_NAMES: Record<string, string> = {
  puja_kits: 'Puja Kits',
  samagri: 'Puja Samagri',
  gangajal: 'Gangajal',
  havan: 'Havan Samagri',
  diyas: 'Brass & Diyas',
  rudraksha: 'Rudraksha',
  bracelets: 'Bracelets',
  crystals: 'Crystals',
  gemstones: 'Gemstones',
};

export function normalizeCategoryKey(value?: string): string {
  return String(value || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function formatCategoryLabel(
  categoryId: string,
  strings: TranslationDictionary,
  customName?: string
): string {
  const norm = normalizeCategoryKey(categoryId);
  const key = CATEGORY_LABEL_KEYS[norm] || CATEGORY_LABEL_KEYS[categoryId];
  const defaultEn = DEFAULT_ENGLISH_NAMES[norm];
  const trimmedName = String(customName || '').trim();
  const isCustomRenamed =
    Boolean(trimmedName) &&
    Boolean(defaultEn) &&
    trimmedName.toLowerCase() !== defaultEn.toLowerCase();

  if (!isCustomRenamed && key && typeof strings[key] === 'string' && strings[key]) {
    return strings[key] as string;
  }
  if (trimmedName) {
    return trimmedName;
  }
  return String(categoryId || '')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
}

interface ShopCategoriesProps {
  products?: Product[];
  storeCategories?: StoreCategoryItem[];
  hasLoadedCategories?: boolean;
  isLoading?: boolean;
  selectedCategory: string;
  onSelectCategory: (id: string) => void;
  onViewAllPress?: () => void;
  strings: TranslationDictionary;
  storeMode?: 'all' | 'puja_samagri' | 'spiritual_store';
}

export default function ShopCategories({
  products = [],
  storeCategories = [],
  hasLoadedCategories = false,
  isLoading = false,
  selectedCategory,
  onSelectCategory,
  onViewAllPress,
  strings,
  storeMode = 'all',
}: ShopCategoriesProps): React.JSX.Element | null {
  const { scaleFont, scaleWidth } = useResponsive();

  const categories = useMemo(() => {
    if (hasLoadedCategories) {
      return storeCategories
        .filter((cat) => {
          if (cat.active === false || cat.showInApp === false) return false;
          if (
            storeMode !== 'all' &&
            cat.storeType &&
            cat.storeType !== 'both' &&
            cat.storeType !== storeMode
          ) {
            return false;
          }
          return true;
        })
        .sort((a, b) => (a.sortOrder ?? 999) - (b.sortOrder ?? 999))
        .map((cat) => {
          const slug = String(cat.slug || cat.name || '').trim();
          const matchedProd = products.find(
            (p) => normalizeCategoryKey(p.category) === normalizeCategoryKey(slug)
          );
          const resolvedImg = cat.imageUrl
            ? resolveStoreImage(cat.imageUrl, cat.name, slug)
            : matchedProd
            ? resolveStoreImage(matchedProd.imageUrl, matchedProd.title, slug)
            : resolveStoreImage(undefined, cat.name, slug);
          return {
            id: slug,
            label: formatCategoryLabel(slug, strings, cat.name),
            image: resolvedImg,
          };
        });
    }

    const map = new Map<string, { id: string; label: string; image: any }>();
    products.forEach((prod) => {
      const catId = String(prod.category || '').trim();
      if (!catId || catId === 'all' || map.has(catId)) return;
      map.set(catId, {
        id: catId,
        label: formatCategoryLabel(catId, strings),
        image: resolveStoreImage(prod.imageUrl, prod.title, catId),
      });
    });
    return Array.from(map.values());
  }, [products, storeCategories, hasLoadedCategories, storeMode, strings]);

  if (isLoading) {
    return <ShopCategoriesSkeleton />;
  }

  if (categories.length === 0) {
    return null;
  }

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
          const isSelected =
            selectedCategory !== 'all' &&
            normalizeCategoryKey(selectedCategory) === normalizeCategoryKey(cat.id);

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
                <Image source={cat.image} style={styles.categoryImage} resizeMode="stretch" />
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
                {cat.label}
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
