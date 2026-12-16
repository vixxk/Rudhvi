import React from 'react';
import { View, Text, Image, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { ProductCardSkeleton } from '../../common/Skeleton';

export interface ProductItem {
  id: string;
  title: string;
  price: string;
  image: any;
  rawProduct?: any;
}

interface SpiritualProductsSectionProps {
  products?: ProductItem[];
  sectionTitle?: string;
  viewAllLabel?: string;
  isLoading?: boolean;
  onViewAllPress?: () => void;
  onSelectProduct?: (product: ProductItem) => void;
  onAddToCart?: (product: ProductItem) => void;
}

export default function SpiritualProductsSection({
  products = [],
  sectionTitle = 'Sacred Store',
  viewAllLabel = 'View All',
  isLoading = false,
  onViewAllPress,
  onSelectProduct,
  onAddToCart,
}: SpiritualProductsSectionProps): React.JSX.Element {
  const { scaleFont, scaleWidth, productCardWidth, productImageHeight } = useResponsive();

  return (
    <View style={styles.sectionContainer}>
      <View style={styles.headerRow}>
        <Text style={[styles.sectionTitle, { fontSize: scaleFont(19) }]}>
          {sectionTitle}
        </Text>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onViewAllPress}
          style={styles.viewAllBtn}
        >
          <Text style={[styles.viewAllText, { fontSize: scaleFont(12.5) }]}>
            {viewAllLabel}
          </Text>
          <Ionicons name="chevron-forward" size={scaleFont(13)} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={[styles.cardsScroll, { paddingRight: scaleWidth(16) }]}
      >
        {isLoading ? (
          <>
            <ProductCardSkeleton />
            <ProductCardSkeleton />
            <ProductCardSkeleton />
            <ProductCardSkeleton />
          </>
        ) : !products || products.length === 0 ? (
          <View
            style={[
              styles.card,
              {
                paddingHorizontal: scaleWidth(16),
                paddingVertical: scaleWidth(18),
                justifyContent: 'center',
                alignItems: 'center',
                minWidth: scaleWidth(220),
              },
            ]}
          >
            <Text style={{ fontFamily: typography.sansRegular, fontSize: 12.5, color: '#6B7280' }}>
              No store offerings available yet
            </Text>
          </View>
        ) : (
          products.map((product) => (
            <TouchableOpacity
              key={product.id}
              activeOpacity={0.85}
              onPress={() => onSelectProduct && onSelectProduct(product)}
              style={[
                styles.card,
                {
                  width: productCardWidth,
                  marginRight: scaleWidth(12),
                },
              ]}
            >
              <View style={[styles.imageWrapper, { height: productImageHeight }]}>
                <Image
                  source={product.image}
                  style={styles.productImage}
                  resizeMode="stretch"
                />
              </View>

              <View style={styles.detailsContainer}>
                <Text
                  numberOfLines={1}
                  style={[styles.productTitle, { fontSize: scaleFont(12.5) }]}
                >
                  {product.title}
                </Text>

                <View style={styles.priceRow}>
                  <Text style={[styles.priceText, { fontSize: scaleFont(13) }]}>
                    {product.price}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.7}
                    onPress={() => (onAddToCart ? onAddToCart(product) : onSelectProduct && onSelectProduct(product))}
                    style={styles.plusIcon}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    accessibilityRole="button"
                    accessibilityLabel={`Add ${product.title} to cart`}
                  >
                    <Ionicons name="add" size={scaleFont(14)} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  sectionContainer: {
    marginVertical: 12,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontFamily: typography.serifBold,
    color: colors.textDark,
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
    paddingLeft: 6,
  },
  viewAllText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary,
    marginRight: 2,
  },
  cardsScroll: {
    paddingLeft: 2,
    paddingVertical: 2,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#F3EFE9',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 5,
    elevation: 2,
  },
  imageWrapper: {
    width: '100%',
    backgroundColor: '#F7F4F0',
  },
  productImage: {
    width: '100%',
    height: '100%',
  },
  detailsContainer: {
    padding: 10,
    backgroundColor: '#FFFFFF',
  },
  productTitle: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 6,
  },
  priceText: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.primary,
  },
  plusIcon: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
