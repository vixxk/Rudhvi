import React, { useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Product } from '../../../../types/product';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface ProductCardProps {
  product: Product;
  quantity?: number;
  onAddToCart: (product: Product) => void;
  onIncrement?: (product: Product) => void;
  onDecrement?: (product: Product) => void;
  onProductPress?: (product: Product) => void;
  strings: TranslationDictionary;
}

export default function ProductCard({
  product,
  quantity = 0,
  onAddToCart,
  onIncrement,
  onDecrement,
  onProductPress,
  strings,
}: ProductCardProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const [isWishlisted, setIsWishlisted] = useState(false);

  const imageSource =
    typeof product.imageUrl === 'number'
      ? product.imageUrl
      : product.imageUrl && !product.imageUrl.startsWith('http')
      ? require('../../../../../assets/shop/brass_thali.jpg')
      : { uri: product.imageUrl };

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={() => onProductPress && onProductPress(product)}
      style={[
        styles.card,
        {
          borderRadius: scaleWidth(14),
          marginBottom: scaleHeight(12),
        },
      ]}
    >
      {/* Product Image + Overlays */}
      <View style={[styles.imageContainer, { height: scaleHeight(116) }]}>
        <Image source={imageSource} style={styles.image} resizeMode="cover" />

        {/* Badge (Popular or 10% OFF) */}
        {product.badge ? (
          <View
            style={[
              styles.badgePill,
              {
                borderRadius: scaleWidth(6),
                paddingHorizontal: scaleWidth(7),
                paddingVertical: scaleHeight(2.5),
                top: scaleHeight(7),
                left: scaleWidth(7),
              },
            ]}
          >
            <Text style={[styles.badgeText, { fontSize: scaleFont(9.5) }]}>
              {product.badge === 'Popular' ? strings.popularBadge : product.badge}
            </Text>
          </View>
        ) : null}

        {/* Wishlist Heart Icon */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => setIsWishlisted(!isWishlisted)}
          style={[
            styles.heartCircle,
            {
              width: scaleWidth(26),
              height: scaleWidth(26),
              borderRadius: scaleWidth(13),
              top: scaleHeight(7),
              right: scaleWidth(7),
            },
          ]}
          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
        >
          <Ionicons
            name={isWishlisted ? 'heart' : 'heart-outline'}
            size={scaleFont(14)}
            color={isWishlisted ? '#E53935' : '#2C2C2E'}
          />
        </TouchableOpacity>
      </View>

      {/* Content Details */}
      <View style={[styles.content, { padding: scaleWidth(9) }]}>
        <Text numberOfLines={1} style={[styles.title, { fontSize: scaleFont(12.5) }]}>
          {product.title}
        </Text>

        <Text numberOfLines={1} style={[styles.subtitle, { fontSize: scaleFont(10.5), marginTop: scaleHeight(1.5) }]}>
          {product.subtitle}
        </Text>

        {/* In Stock status */}
        <View style={[styles.stockRow, { marginTop: scaleHeight(4) }]}>
          <View style={styles.stockDot} />
          <Text style={[styles.stockText, { fontSize: scaleFont(10.5) }]}>
            {strings.inStock}
          </Text>
        </View>

        {/* Price & Add to Cart button / Stepper */}
        <View style={[styles.bottomRow, { marginTop: scaleHeight(8) }]}>
          <Text style={[styles.price, { fontSize: scaleFont(14.5) }]}>
            ₹{product.price}
          </Text>

          {quantity > 0 ? (
            <View
              style={[
                styles.qtyContainer,
                {
                  borderRadius: scaleWidth(10),
                  height: scaleHeight(28),
                  minWidth: scaleWidth(78),
                  paddingHorizontal: scaleWidth(4),
                },
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => onDecrement && onDecrement(product)}
                style={[
                  styles.qtyBtn,
                  {
                    width: scaleWidth(24),
                    height: scaleHeight(24),
                  },
                ]}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel="Decrease quantity"
              >
                <Ionicons
                  name={quantity === 1 ? 'trash-outline' : 'remove'}
                  size={scaleFont(14)}
                  color="#FFFFFF"
                />
              </TouchableOpacity>

              <Text style={[styles.qtyText, { fontSize: scaleFont(12) }]}>
                {quantity}
              </Text>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => (onIncrement ? onIncrement(product) : onAddToCart(product))}
                style={[
                  styles.qtyBtn,
                  {
                    width: scaleWidth(24),
                    height: scaleHeight(24),
                  },
                ]}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                accessibilityRole="button"
                accessibilityLabel="Increase quantity"
              >
                <Ionicons name="add" size={scaleFont(14)} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => onAddToCart(product)}
              style={[
                styles.addBtn,
                {
                  borderRadius: scaleWidth(10),
                  paddingHorizontal: scaleWidth(10),
                  height: scaleHeight(28),
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={`Add ${product.title} to cart`}
            >
              <Ionicons
                name="add"
                size={scaleFont(13)}
                color="#FFFFFF"
                style={{ marginRight: scaleWidth(2) }}
              />
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[styles.addBtnText, { fontSize: scaleFont(10.5), maxWidth: scaleWidth(70) }]}
              >
                {strings.addToCart}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F0ECE4',
    overflow: 'hidden',
    marginBottom: 12,
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  imageContainer: {
    position: 'relative',
    width: '100%',
    height: 116,
    backgroundColor: '#F7EFE4',
  },
  image: {
    width: '100%',
    height: '100%',
  },
  badgePill: {
    position: 'absolute',
    top: 7,
    left: 7,
    backgroundColor: '#C62828',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2.5,
  },
  badgeText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  heartCircle: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    padding: 9,
  },
  title: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  subtitle: {
    fontFamily: typography.sansRegular,
    color: '#777777',
    marginTop: 1,
  },
  stockRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  stockDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#2E7D32',
    marginRight: 4,
  },
  stockText: {
    fontFamily: typography.sansMedium,
    color: '#2E7D32',
    fontWeight: '600',
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  price: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '800',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  addBtn: {
    flexDirection: 'row',
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  addBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  qtyContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#8B0D18',
    justifyContent: 'space-between',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  qtyBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '800',
    minWidth: 18,
    textAlign: 'center',
    includeFontPadding: false,
  },
});
