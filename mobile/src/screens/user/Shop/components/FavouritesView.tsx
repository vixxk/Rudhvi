import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { Product, CartItem } from '../../../../types/product';
import { TranslationDictionary } from '../../../../i18n/translations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { RitualWishlistItem } from '../../../../utils/wishlistStorage';
import { RitualImage } from '../../PujaBooking/components/PujaDetailsView';
import ProductCard from './ProductCard';
import FloatingCartBar from './FloatingCartBar';
import { ProductGridCardSkeleton, OnlinePujaRowSkeleton } from '../../common/Skeleton';

interface FavouritesViewProps {
  favourites: Product[];
  pujaWishlist?: RitualWishlistItem[];
  chadhavaWishlist?: RitualWishlistItem[];
  isLoading?: boolean;
  cartItems: CartItem[];
  cartCount: number;
  onBackPress: () => void;
  onExploreStore?: () => void;
  onCartPress: () => void;
  onAddToCart: (product: Product) => void;
  onIncrement: (product: Product) => void;
  onDecrement: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  onProductPress?: (product: Product) => void;
  onRemoveRitualWishlist?: (kind: 'puja' | 'chadhava', id: string) => void;
  onOpenRitual?: (kind: 'puja' | 'chadhava', id: string) => void;
  strings: TranslationDictionary;
  currentLanguage?: string;
}

export default function FavouritesView({
  favourites,
  pujaWishlist = [],
  chadhavaWishlist = [],
  isLoading = false,
  cartItems,
  cartCount,
  onBackPress,
  onExploreStore,
  onCartPress,
  onAddToCart,
  onIncrement,
  onDecrement,
  onToggleWishlist,
  onProductPress,
  onRemoveRitualWishlist,
  onOpenRitual,
  strings,
  currentLanguage = 'English',
}: FavouritesViewProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);
  const [activeFilter, setActiveFilter] = useState<'all' | 'store' | 'puja' | 'chadhava'>('all');

  const totalCount = favourites.length + pujaWishlist.length + chadhavaWishlist.length;
  const showStore = activeFilter === 'all' || activeFilter === 'store';
  const showPujas = activeFilter === 'all' || activeFilter === 'puja';
  const showChadhavas = activeFilter === 'all' || activeFilter === 'chadhava';

  const hasVisibleItems =
    (showStore && favourites.length > 0) ||
    (showPujas && pujaWishlist.length > 0) ||
    (showChadhavas && chadhavaWishlist.length > 0);

  const renderRitualSection = (
    kind: 'puja' | 'chadhava',
    heading: string,
    items: RitualWishlistItem[]
  ) => {
    if (items.length === 0) return null;
    const isChad = kind === 'chadhava';
    return (
      <View style={{ marginBottom: scaleHeight(18) }}>
        <Text style={[styles.sectionTitle, { fontSize: scaleFont(15.5), marginBottom: scaleHeight(8) }]}>
          {heading} ({items.length})
        </Text>
        <View style={{ gap: scaleHeight(10) }}>
          {items.map((item) => (
            <TouchableOpacity
              key={`${kind}_${item.id}`}
              activeOpacity={0.88}
              onPress={() => onOpenRitual?.(kind, item.pujaId || item.id)}
              style={[styles.ritualCard, { borderRadius: scaleWidth(14), padding: scaleWidth(10) }]}
            >
              <RitualImage
                source={item.image}
                style={{ width: scaleWidth(76), height: scaleWidth(76), borderRadius: scaleWidth(10), backgroundColor: '#F3EFE6' }}
                resizeMode="stretch"
              />
              <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                  <Text style={[styles.ritualTitle, { fontSize: scaleFont(13.5), flex: 1 }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  <TouchableOpacity
                    onPress={() => onRemoveRitualWishlist?.(kind, item.id)}
                    style={{ padding: 4 }}
                    accessibilityLabel="Remove from wishlist"
                  >
                    <Ionicons name="heart" size={scaleFont(19)} color="#E11D48" />
                  </TouchableOpacity>
                </View>
                <Text style={{ fontSize: scaleFont(11), color: '#6B7280', marginTop: 2 }} numberOfLines={1}>
                  {item.templeLocation || item.subtitle || heading}
                </Text>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: scaleHeight(8) }}>
                  <Text style={{ fontSize: scaleFont(13), fontWeight: '800', color: '#800000' }}>
                    From ₹{Number(item.price || 0).toLocaleString('en-IN')}
                  </Text>
                  <View style={[styles.actionChip, { borderRadius: scaleWidth(14), paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(4) }]}>
                    <Text style={{ color: '#FFFFFF', fontSize: scaleFont(10.5), fontWeight: '700' }}>
                      {isChad ? `${revStrings.offerChadhavaNow} →` : `${strings.viewDetails || 'View'} →`}
                    </Text>
                  </View>
                </View>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View
        style={[
          styles.header,
          { paddingHorizontal: horizontalPadding, height: scaleHeight(54) },
        ]}
      >
        <TouchableOpacity
          onPress={onBackPress}
          style={[styles.backBtn, { width: scaleWidth(36), height: scaleWidth(36) }]}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color="#800000" />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { fontSize: scaleFont(18) }]}>
          {revStrings.wishlistLabel} ({totalCount})
        </Text>
        <View style={{ width: scaleWidth(36) }} />
      </View>

      {totalCount > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0, maxHeight: scaleHeight(48) }}
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingVertical: scaleHeight(8),
            gap: scaleWidth(8),
          }}
        >
          {[
            { id: 'all' as const, label: `All (${totalCount})` },
            { id: 'store' as const, label: `${revStrings.unifiedStoreTitle} (${favourites.length})` },
            { id: 'puja' as const, label: `Pujas (${pujaWishlist.length})` },
            { id: 'chadhava' as const, label: `${revStrings.quickChadhavaTitle} (${chadhavaWishlist.length})` },
          ].map((tab) => {
            const active = activeFilter === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                onPress={() => setActiveFilter(tab.id)}
                activeOpacity={0.85}
                style={[
                  styles.filterChip,
                  active && styles.filterChipActive,
                  { paddingHorizontal: scaleWidth(12), paddingVertical: scaleHeight(5), borderRadius: scaleWidth(16) },
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    active && styles.filterChipTextActive,
                    { fontSize: scaleFont(11.5) },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      )}

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: scaleHeight(10),
          paddingBottom: Math.max(insets.bottom, scaleHeight(24)) + scaleHeight(80),
        }}
        showsVerticalScrollIndicator={false}
      >
        {isLoading && !hasVisibleItems ? (
          activeFilter === 'puja' || activeFilter === 'chadhava' ? (
            <OnlinePujaRowSkeleton />
          ) : (
            <View style={styles.grid}>
              <ProductGridCardSkeleton />
              <ProductGridCardSkeleton />
              <ProductGridCardSkeleton />
              <ProductGridCardSkeleton />
            </View>
          )
        ) : !hasVisibleItems ? (
          <View style={[styles.emptyCard, { padding: scaleWidth(24), borderRadius: scaleWidth(16) }]}>
            <Ionicons name="heart-outline" size={scaleFont(42)} color="#E11D48" />
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(17), marginTop: scaleHeight(12) }]}>
              Your Wishlist is Empty
            </Text>
            <Text style={[styles.emptySubtitle, { fontSize: scaleFont(13), marginTop: scaleHeight(6) }]}>
              Tap the heart icon on any Online Puja, Chadhava, or Sacred Store item to add it here.
            </Text>
            <TouchableOpacity
              style={[
                styles.shopBtn,
                {
                  marginTop: scaleHeight(16),
                  paddingVertical: scaleHeight(11),
                  paddingHorizontal: scaleWidth(22),
                  borderRadius: scaleWidth(10),
                },
              ]}
              onPress={onExploreStore || onBackPress}
              activeOpacity={0.85}
            >
              <Text style={[styles.shopBtnText, { fontSize: scaleFont(14) }]}>
                Explore Store
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {showPujas && renderRitualSection('puja', 'Online Pujas', pujaWishlist)}
            {showChadhavas && renderRitualSection('chadhava', revStrings.chadhavaTitle, chadhavaWishlist)}
            {showStore && favourites.length > 0 && (
              <View>
                <Text style={[styles.sectionTitle, { fontSize: scaleFont(15.5), marginBottom: scaleHeight(8) }]}>
                  {revStrings.unifiedStoreTitle} ({favourites.length})
                </Text>
                <View style={styles.grid}>
                  {favourites.map((prod) => {
                    const prodId = prod.id || (prod as any)._id || prod.title;
                    const inCart = cartItems.find(
                      (c) => (c.product.id || (c.product as any)._id || c.product.title) === prodId
                    );
                    return (
                      <ProductCard
                        key={prodId}
                        product={prod}
                        quantity={inCart ? inCart.quantity : 0}
                        isWishlisted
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
              </View>
            )}
          </>
        )}
      </ScrollView>

      <FloatingCartBar
        itemCount={cartCount}
        onPress={onCartPress}
        strings={strings}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF7F2',
    borderBottomWidth: 1,
    borderBottomColor: '#EFEBE4',
  },
  backBtn: {
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE4',
    alignItems: 'center',
    marginTop: 24,
  },
  emptyTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1C1917',
  },
  emptySubtitle: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#57534E',
    textAlign: 'center',
    lineHeight: 19,
  },
  shopBtn: {
    backgroundColor: '#800000',
  },
  shopBtnText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  filterChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterChipActive: {
    backgroundColor: '#8B0D18',
    borderColor: '#8B0D18',
  },
  filterChipText: {
    fontWeight: '600',
    color: '#4B5563',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    color: '#800000',
  },
  ritualCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8DCB8',
  },
  ritualTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    color: '#1C1917',
  },
  actionChip: {
    backgroundColor: '#8B0D18',
  },
});

