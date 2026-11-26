import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { Product, CartItem } from '../../../../types/product';
import { TranslationDictionary } from '../../../../i18n/translations';
import ProductCard from './ProductCard';
import FloatingCartBar from './FloatingCartBar';

interface FavouritesViewProps {
  favourites: Product[];
  cartItems: CartItem[];
  cartCount: number;
  onBackPress: () => void;
  onExploreStore?: () => void;
  onCartPress: () => void;
  onAddToCart: (product: Product) => void;
  onIncrement: (product: Product) => void;
  onDecrement: (product: Product) => void;
  onToggleWishlist: (product: Product) => void;
  strings: TranslationDictionary;
}

export default function FavouritesView({
  favourites,
  cartItems,
  cartCount,
  onBackPress,
  onExploreStore,
  onCartPress,
  onAddToCart,
  onIncrement,
  onDecrement,
  onToggleWishlist,
  strings,
}: FavouritesViewProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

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
          Wishlist ({favourites.length})
        </Text>
        <View style={{ width: scaleWidth(36) }} />
      </View>

      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: scaleHeight(14),
          paddingBottom: Math.max(insets.bottom, scaleHeight(24)) + scaleHeight(80),
        }}
        showsVerticalScrollIndicator={false}
      >
        {favourites.length === 0 ? (
          <View style={[styles.emptyCard, { padding: scaleWidth(24), borderRadius: scaleWidth(16) }]}>
            <Ionicons name="heart-outline" size={scaleFont(42)} color="#E53935" />
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(17), marginTop: scaleHeight(12) }]}>
              Your Wishlist is Empty
            </Text>
            <Text style={[styles.emptySubtitle, { fontSize: scaleFont(13), marginTop: scaleHeight(6) }]}>
              Tap the heart icon on any Puja Samagri or Spiritual Store item to save it here.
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
                  strings={strings}
                />
              );
            })}
          </View>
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
});

