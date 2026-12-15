import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import ProductCard from './ProductCard';
import FloatingCartBar from './FloatingCartBar';
import VoiceSearchModal from '../../UserDashboard/components/VoiceSearchModal';
import { ProductGridCardSkeleton } from '../../common/Skeleton';
import { fetchProducts, fetchStoreCategoriesApi } from '../../../../api/apiClient';
import { resolveStoreImage } from '../../../../utils/productImageUtils';
import { Product, CartItem, StoreCategoryItem } from '../../../../types/product';
import { formatCategoryLabel, normalizeCategoryKey } from './ShopCategories';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';

export interface AllSamagriViewProps {
  initialCategory?: string;
  initialTitle?: string;
  products?: Product[];
  storeCategories?: StoreCategoryItem[];
  hasLoadedCategories?: boolean;
  isLoading?: boolean;
  onRefresh?: () => Promise<void> | void;
  cartCount: number;
  cartItems?: CartItem[];
  onBackPress: () => void;
  onCartPress: () => void;
  onAddToCart: (product: Product) => void;
  onIncrement?: (product: Product) => void;
  onDecrement?: (product: Product) => void;
  onProductPress?: (product: Product) => void;
  favouriteIds?: string[];
  onToggleWishlist?: (product: Product) => void;
  strings: TranslationDictionary;
  storeMode?: 'all' | 'puja_samagri' | 'spiritual_store';
  currentLanguage?: string;
}

export default function AllSamagriView({
  initialCategory = 'all',
  initialTitle,
  products: propProducts,
  storeCategories: propCategories,
  hasLoadedCategories: propHasLoadedCategories,
  isLoading: propLoading,
  onRefresh: propOnRefresh,
  cartCount,
  cartItems = [],
  onBackPress,
  onCartPress,
  onAddToCart,
  onIncrement,
  onDecrement,
  onProductPress,
  favouriteIds = [],
  onToggleWishlist,
  strings,
  storeMode = 'all',
  currentLanguage = 'English',
}: AllSamagriViewProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const [searchQuery, setSearchQuery] = useState('');
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [isInStockOnly, setIsInStockOnly] = useState(false);
  const [selectedSort] = useState('rating');

  const [fetchedProducts, setFetchedProducts] = useState<Product[]>([]);
  const [fetchedCategories, setFetchedCategories] = useState<StoreCategoryItem[]>([]);
  const [localCatsLoaded, setLocalCatsLoaded] = useState<boolean>(false);
  const [localLoading, setLocalLoading] = useState<boolean>(propProducts === undefined);
  const [refreshing, setRefreshing] = useState<boolean>(false);

  const loadStandaloneProducts = useCallback(async (isPull = false) => {
    try {
      if (isPull) setRefreshing(true);
      else setLocalLoading(true);
      const [res, catRes] = await Promise.all([
        fetchProducts(),
        propCategories === undefined ? fetchStoreCategoriesApi().catch(() => null) : Promise.resolve(null),
      ]);
      const loadedCats: StoreCategoryItem[] = Array.isArray(catRes?.data) ? catRes.data : [];
      if (propCategories === undefined && Array.isArray(catRes?.data)) {
        setFetchedCategories(loadedCats);
        setLocalCatsLoaded(true);
      }

      const catStoreMap = new Map<string, string>();
      (propCategories || loadedCats).forEach((c) => {
        if (c.slug) catStoreMap.set(normalizeCategoryKey(c.slug), c.storeType || 'both');
        if (c.name) catStoreMap.set(normalizeCategoryKey(c.name), c.storeType || 'both');
      });

      const rows = Array.isArray(res?.data) ? res.data : [];
      const mapped: Product[] = rows.map((item: any, idx: number) => ({
        ...item,
        id: item._id || item.id || String(idx),
        imageUrl: resolveStoreImage(item.imageUrl || item.image, item.title, item.category),
      }));
      const spiritualCats = new Set(['rudraksha', 'bracelets', 'gemstones', 'crystals', 'yantra', 'spiritual_books']);
      if (storeMode === 'spiritual_store') {
        setFetchedProducts(
          mapped.filter((p) => {
            if ((p as any).storeType === 'spiritual_store') return true;
            if ((p as any).storeType === 'puja_samagri') return false;
            const norm = normalizeCategoryKey(p.category);
            const catStore = catStoreMap.get(norm);
            if (catStore) return catStore === 'spiritual_store' || catStore === 'both';
            return spiritualCats.has(norm);
          })
        );
      } else if (storeMode === 'puja_samagri') {
        setFetchedProducts(
          mapped.filter((p) => {
            if ((p as any).storeType === 'puja_samagri') return true;
            if ((p as any).storeType === 'spiritual_store') return false;
            const norm = normalizeCategoryKey(p.category);
            const catStore = catStoreMap.get(norm);
            if (catStore) return catStore === 'puja_samagri' || catStore === 'both';
            return !spiritualCats.has(norm);
          })
        );
      } else {
        setFetchedProducts(mapped);
      }
    } catch {
      setFetchedProducts([]);
    } finally {
      setLocalLoading(false);
      setRefreshing(false);
    }
  }, [storeMode, propCategories]);

  useEffect(() => {
    if (propProducts === undefined) {
      loadStandaloneProducts(false);
    }
  }, [propProducts, loadStandaloneProducts]);

  const handleRefresh = useCallback(async () => {
    if (propOnRefresh) {
      setRefreshing(true);
      try {
        await propOnRefresh();
      } finally {
        setRefreshing(false);
      }
      return;
    }
    await loadStandaloneProducts(true);
  }, [propOnRefresh, loadStandaloneProducts]);

  const catalog = propProducts !== undefined ? propProducts : fetchedProducts;
  const effectiveLoading = propLoading !== undefined ? propLoading : localLoading;
  const effectiveCategories = propCategories !== undefined ? propCategories : fetchedCategories;
  const effectiveCatsLoaded = propHasLoadedCategories !== undefined ? propHasLoadedCategories : localCatsLoaded;

  const categories = useMemo(() => {
    const list: Array<{ id: string; label: string }> = [{ id: 'all', label: strings.catAll }];
    if (effectiveCatsLoaded) {
      effectiveCategories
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
        .forEach((cat) => {
          const slug = String(cat.slug || cat.name || '').trim();
          if (slug) {
            list.push({ id: slug, label: formatCategoryLabel(slug, strings, cat.name) });
          }
        });
      return list;
    }

    const seen = new Set<string>();
    catalog.forEach((p) => {
      const catId = String(p.category || '').trim();
      if (!catId || catId === 'all' || seen.has(catId)) return;
      seen.add(catId);
      list.push({ id: catId, label: formatCategoryLabel(catId, strings) });
    });
    return list;
  }, [catalog, effectiveCategories, effectiveCatsLoaded, storeMode, strings]);

  const filteredProducts = useMemo(() => {
    let list = [...catalog];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          (p.subtitle || '').toLowerCase().includes(q) ||
          (p.category || '').toLowerCase().includes(q)
      );
    }

    if (selectedCategory !== 'all') {
      const targetKey = normalizeCategoryKey(selectedCategory);
      list = list.filter(
        (p) =>
          p.category === selectedCategory ||
          normalizeCategoryKey(p.category) === targetKey
      );
    }

    if (isInStockOnly) {
      list = list.filter((p) => p.inStock);
    }

    if (selectedSort === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (selectedSort === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    } else {
      list.sort((a, b) => (b.rating || 0) - (a.rating || 0));
    }

    return list;
  }, [catalog, searchQuery, selectedCategory, isInStockOnly, selectedSort]);

  const pageTitle =
    initialTitle ||
    (storeMode === 'all'
      ? revStrings.unifiedStoreTitle
      : storeMode === 'spiritual_store'
      ? strings.spiritualStoreTitle || 'Spiritual Store'
      : strings.storeTitle);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View style={[styles.header, { paddingHorizontal: scaleWidth(16), paddingVertical: scaleHeight(8) }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBackPress}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
        </TouchableOpacity>

        <Text numberOfLines={1} style={[styles.headerTitle, { fontSize: scaleFont(17) }]}>
          {pageTitle}
        </Text>

        <View style={styles.rightActions}>
          <NotificationBell />
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onCartPress}
            style={[styles.cartBtn, { marginLeft: scaleWidth(10) }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="cart-outline" size={scaleFont(24)} color="#1C1C1E" />
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Input Bar */}
      <View style={[styles.searchBox, { marginHorizontal: scaleWidth(16), marginVertical: scaleHeight(8) }]}>
        <Ionicons name="search" size={scaleFont(18)} color="#8E8E93" style={{ marginRight: scaleWidth(8) }} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={
            storeMode === 'spiritual_store'
              ? strings.searchSpiritualPlaceholder || 'Search rudraksha, bracelets, crystals...'
              : strings.storeSearchPlaceholder
          }
          placeholderTextColor="#A09E9B"
          style={[styles.searchInput, { fontSize: scaleFont(13) }]}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close-circle" size={scaleFont(16)} color="#8E8E93" />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => setIsVoiceModalVisible(true)}
          style={{ padding: 4, marginLeft: 4 }}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Voice Search"
        >
          <Ionicons name="mic" size={scaleFont(18)} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Category Filter Pills (Horizontal Scroll) */}
      <View style={{ marginBottom: scaleHeight(6) }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.categoryScroll, { paddingHorizontal: scaleWidth(16) }]}
        >
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                activeOpacity={0.8}
                onPress={() => setSelectedCategory(cat.id)}
                style={[
                  styles.catPill,
                  {
                    borderRadius: scaleWidth(18),
                    paddingHorizontal: scaleWidth(12),
                    paddingVertical: scaleHeight(5.5),
                    marginRight: scaleWidth(6),
                  },
                  isSelected && styles.catPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.catPillText,
                    {
                      fontSize: scaleFont(12),
                      color: isSelected ? '#FFFFFF' : '#2C2C2E',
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

      {/* Filter / Sort Quick Bar */}
      <View style={[styles.filterBar, { paddingHorizontal: scaleWidth(16), marginBottom: scaleHeight(8) }]}>
        <View style={styles.filterLeft}>
          {/* In Stock toggle */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setIsInStockOnly(!isInStockOnly)}
            style={[
              styles.quickPill,
              {
                borderRadius: scaleWidth(16),
                paddingHorizontal: scaleWidth(10),
                paddingVertical: scaleHeight(4.5),
                marginRight: scaleWidth(6),
              },
              isInStockOnly && styles.quickPillActive,
            ]}
          >
            <Text
              style={[
                styles.quickPillText,
                {
                  fontSize: scaleFont(11.5),
                  color: isInStockOnly ? '#FFFFFF' : '#2C2C2E',
                  fontWeight: isInStockOnly ? '700' : '500',
                },
              ]}
            >
              {strings.inStock}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.itemCountText, { fontSize: scaleFont(11.5) }]}>
          {filteredProducts.length} items
        </Text>
      </View>

      {/* 2-Column Product Grid */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
        contentContainerStyle={[
          styles.gridContent,
          {
            paddingHorizontal: scaleWidth(16),
            paddingBottom: scaleHeight(110),
          },
        ]}
      >
        {effectiveLoading ? (
          <View style={styles.grid}>
            <ProductGridCardSkeleton />
            <ProductGridCardSkeleton />
            <ProductGridCardSkeleton />
            <ProductGridCardSkeleton />
            <ProductGridCardSkeleton />
            <ProductGridCardSkeleton />
          </View>
        ) : filteredProducts.length === 0 ? (
          <View
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: scaleWidth(14),
              borderWidth: 1,
              borderColor: '#EFE7DA',
              padding: scaleWidth(24),
              alignItems: 'center',
              marginTop: scaleHeight(16),
            }}
          >
            <Ionicons name="cube-outline" size={scaleFont(36)} color="#D99426" />
            <Text
              style={{
                fontFamily: typography.serifBold,
                fontSize: scaleFont(16),
                color: colors.primary,
                marginTop: scaleHeight(10),
                textAlign: 'center',
              }}
            >
              No Store Items Found
            </Text>
            <Text
              style={{
                fontFamily: typography.sansRegular,
                fontSize: scaleFont(12.5),
                color: '#6B7280',
                marginTop: scaleHeight(4),
                textAlign: 'center',
              }}
            >
              {searchQuery.trim() || selectedCategory !== 'all' || isInStockOnly
                ? 'Try clearing search or filter chips to browse available items.'
                : 'Store offerings will appear once added by Admin.'}
            </Text>
            {(searchQuery.trim() || selectedCategory !== 'all' || isInStockOnly) && (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => {
                  setSearchQuery('');
                  setSelectedCategory('all');
                  setIsInStockOnly(false);
                }}
                style={{
                  marginTop: scaleHeight(12),
                  paddingHorizontal: scaleWidth(16),
                  paddingVertical: scaleHeight(8),
                  borderRadius: scaleWidth(10),
                  backgroundColor: colors.primary,
                }}
              >
                <Text style={{ color: '#FFFFFF', fontFamily: typography.sansBold, fontSize: scaleFont(12.5) }}>
                  Reset Filters
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <View style={styles.grid}>
            {filteredProducts.map((prod) => {
              const prodId = prod.id || (prod as any)._id || prod.title;
              const inCart = cartItems.find(
                (c) => (c.product.id || (c.product as any)._id || c.product.title) === prodId
              );
              return (
                <ProductCard
                  key={prodId}
                  product={prod}
                  quantity={inCart ? inCart.quantity : 0}
                  isWishlisted={favouriteIds.includes(prodId)}
                  onToggleWishlist={onToggleWishlist}
                  onAddToCart={onAddToCart}
                  onIncrement={onIncrement}
                  onDecrement={onDecrement}
                  onProductPress={onProductPress}
                  strings={strings}
                />
              );
            })}
          </View>
        )}
      </ScrollView>

      {/* Floating View Cart Pill */}
      <FloatingCartBar
        itemCount={cartCount}
        onPress={onCartPress}
        strings={strings}
      />

      {/* Voice Search Interactive Modal */}
      <VoiceSearchModal
        visible={isVoiceModalVisible}
        onClose={() => setIsVoiceModalVisible(false)}
        onSelectQuery={(q) => setSearchQuery(q)}
        currentLanguage={currentLanguage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAFAF7',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAFAF7',
  },
  backBtn: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartBtn: {
    position: 'relative',
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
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
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E2D8',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 7,
    elevation: 1,
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  searchInput: {
    flex: 1,
    fontFamily: typography.sansRegular,
    color: '#1C1C1E',
    paddingVertical: 0,
  },
  categoryScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  catPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E3DA',
  },
  catPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catPillText: {
    fontFamily: typography.sansMedium,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E3DA',
  },
  quickPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  quickPillText: {
    fontFamily: typography.sansMedium,
  },
  itemCountText: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
  },
  gridContent: {
    paddingTop: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});

