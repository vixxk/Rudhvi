import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  StatusBar,
  Modal,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import LotusIcon from '../../UserDashboard/components/LotusIcon';
import { Product, CartItem } from '../../../../types/product';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface CartViewProps {
  cartItems: CartItem[];
  onBackPress: () => void;
  onIncrement: (product: Product) => void;
  onDecrement: (product: Product) => void;
  onRemove: (productId: string) => void;
  onClearCart: () => void;
  onCheckout: () => void;
  onStartShopping: () => void;
  strings: TranslationDictionary;
}

export default function CartView({
  cartItems,
  onBackPress,
  onIncrement,
  onDecrement,
  onRemove,
  onClearCart,
  onCheckout,
  onStartShopping,
  strings,
}: CartViewProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const [showEmptyCartModal, setShowEmptyCartModal] = useState(false);

  const totalItemCount = cartItems.reduce((acc, curr) => acc + curr.quantity, 0);
  const subtotal = cartItems.reduce(
    (acc, curr) => acc + curr.product.price * curr.quantity,
    0
  );
  const mrpTotal = cartItems.reduce(
    (acc, curr) =>
      acc + (curr.product.originalPrice || curr.product.price * 1.25) * curr.quantity,
    0
  );
  const discountAmount = Math.max(0, Math.round(mrpTotal - subtotal));
  const isFreeDelivery = subtotal >= 499;
  const deliveryFee = isFreeDelivery ? 0 : 49;
  const finalPayable = subtotal + deliveryFee;

  const bottomBarPaddingBottom = Math.max(insets.bottom, scaleHeight(12));
  const bottomBarHeight = scaleHeight(64) + bottomBarPaddingBottom;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Cart Top Header */}
      <View style={[styles.header, { paddingHorizontal: scaleWidth(16), paddingVertical: scaleHeight(10) }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBackPress}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
        </TouchableOpacity>

        <View style={styles.headerTitleCol}>
          <Text style={[styles.headerTitle, { fontSize: scaleFont(17) }]}>
            {strings.myCart}
          </Text>
          {totalItemCount > 0 && (
            <Text style={[styles.headerSubtitle, { fontSize: scaleFont(11) }]}>
              {totalItemCount} {strings.cartItems}
            </Text>
          )}
        </View>

        {totalItemCount > 0 ? (
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setShowEmptyCartModal(true)}
            style={styles.clearBtn}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="trash-outline" size={scaleFont(19)} color="#8E8E93" />
          </TouchableOpacity>
        ) : (
          <View style={{ width: scaleWidth(24) }} />
        )}
      </View>

      {/* Empty State */}
      {cartItems.length === 0 ? (
        <View style={[styles.emptyContainer, { paddingHorizontal: scaleWidth(24) }]}>
          <View style={[styles.emptyIconCircle, { width: scaleWidth(88), height: scaleWidth(88), borderRadius: scaleWidth(44) }]}>
            <LotusIcon size={scaleFont(42)} color="#D99426" />
          </View>

          <Text style={[styles.emptyTitle, { fontSize: scaleFont(20), marginTop: scaleHeight(16) }]}>
            {strings.emptyCartTitle}
          </Text>
          <Text style={[styles.emptySubtitle, { fontSize: scaleFont(13), marginTop: scaleHeight(6) }]}>
            {strings.emptyCartSubtitle}
          </Text>

          <TouchableOpacity
            activeOpacity={0.88}
            onPress={onStartShopping}
            style={[
              styles.startShoppingBtn,
              {
                borderRadius: scaleWidth(24),
                paddingHorizontal: scaleWidth(24),
                paddingVertical: scaleHeight(12),
                marginTop: scaleHeight(24),
              },
            ]}
          >
            <Text style={[styles.startShoppingText, { fontSize: scaleFont(14) }]}>
              {strings.startShopping}  →
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingHorizontal: scaleWidth(16),
                paddingBottom: bottomBarHeight + scaleHeight(20),
              },
            ]}
          >
            {/* Free Delivery Unlock Progress Banner */}
            <View
              style={[
                styles.deliveryBanner,
                {
                  borderRadius: scaleWidth(12),
                  padding: scaleWidth(12),
                  marginTop: scaleHeight(8),
                },
              ]}
            >
              <View style={styles.deliveryBannerRow}>
                <Ionicons
                  name={isFreeDelivery ? 'checkmark-circle' : 'gift-outline'}
                  size={scaleFont(18)}
                  color={isFreeDelivery ? '#2E7D32' : '#D9822B'}
                />
                <Text
                  style={[
                    styles.deliveryBannerText,
                    {
                      fontSize: scaleFont(12),
                      marginLeft: scaleWidth(8),
                      color: isFreeDelivery ? '#2E7D32' : '#6B4F2A',
                    },
                  ]}
                >
                  {isFreeDelivery
                    ? '🎉 You unlocked FREE Blessed Delivery!'
                    : `Add ₹${499 - subtotal} more for FREE Blessed Delivery`}
                </Text>
              </View>
              {!isFreeDelivery && (
                <View style={[styles.progressBarBg, { height: scaleHeight(5), marginTop: scaleHeight(8) }]}>
                  <View
                    style={[
                      styles.progressBarFill,
                      { width: `${Math.min(100, Math.round((subtotal / 499) * 100))}%` },
                    ]}
                  />
                </View>
              )}
            </View>

            {/* Cart Items List */}
            <View style={{ marginTop: scaleHeight(12) }}>
              {cartItems.map((item) => {
                const prod = item.product;
                const prodId = prod.id || prod._id || prod.title;
                const imageSource =
                  typeof prod.imageUrl === 'number'
                    ? prod.imageUrl
                    : prod.imageUrl && !prod.imageUrl.startsWith('http')
                    ? require('../../../../../assets/shop/brass_thali.jpg')
                    : { uri: prod.imageUrl };

                return (
                  <View
                    key={prodId}
                    style={[
                      styles.cartCard,
                      {
                        borderRadius: scaleWidth(14),
                        padding: scaleWidth(12),
                        marginBottom: scaleHeight(10),
                      },
                    ]}
                  >
                    <Image
                      source={imageSource}
                      style={[
                        styles.cartItemImage,
                        {
                          width: scaleWidth(72),
                          height: scaleWidth(72),
                          borderRadius: scaleWidth(10),
                        },
                      ]}
                      resizeMode="cover"
                    />

                    <View style={[styles.cartItemDetails, { marginLeft: scaleWidth(12) }]}>
                      <View style={styles.cardHeaderRow}>
                        <Text numberOfLines={1} style={[styles.cartItemTitle, { fontSize: scaleFont(13.5) }]}>
                          {prod.title}
                        </Text>
                        <TouchableOpacity
                          activeOpacity={0.7}
                          onPress={() => {
                            if (cartItems.length === 1) {
                              setShowEmptyCartModal(true);
                            } else {
                              onRemove(prodId);
                            }
                          }}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        >
                          <Ionicons name="trash-outline" size={scaleFont(16)} color="#A0A0A5" />
                        </TouchableOpacity>
                      </View>

                      <Text numberOfLines={1} style={[styles.cartItemSubtitle, { fontSize: scaleFont(11), marginTop: scaleHeight(1) }]}>
                        {prod.subtitle}
                      </Text>

                      <View style={[styles.cartItemBottomRow, { marginTop: scaleHeight(8) }]}>
                        <Text style={[styles.cartItemPrice, { fontSize: scaleFont(15) }]}>
                          ₹{prod.price * item.quantity}
                        </Text>

                        {/* Quantity Pill */}
                        <View
                          style={[
                            styles.qtyPill,
                            {
                              borderRadius: scaleWidth(14),
                              height: scaleHeight(28),
                              paddingHorizontal: scaleWidth(4),
                            },
                          ]}
                        >
                          <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() => onDecrement(prod)}
                            style={styles.qtyBtn}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                          >
                            <Ionicons name="remove" size={scaleFont(13)} color="#FFFFFF" />
                          </TouchableOpacity>
                          <Text style={[styles.qtyCount, { fontSize: scaleFont(12) }]}>
                            {item.quantity}
                          </Text>
                          <TouchableOpacity
                            activeOpacity={0.7}
                            onPress={() => onIncrement(prod)}
                            style={styles.qtyBtn}
                            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                          >
                            <Ionicons name="add" size={scaleFont(13)} color="#FFFFFF" />
                          </TouchableOpacity>
                        </View>
                      </View>
                    </View>
                  </View>
                );
              })}
            </View>

            {/* Sacred Vedic Assurance Card */}
            <View
              style={[
                styles.assuranceCard,
                {
                  borderRadius: scaleWidth(12),
                  padding: scaleWidth(12),
                  marginTop: scaleHeight(6),
                },
              ]}
            >
              <LotusIcon size={scaleFont(16)} color="#D99426" />
              <Text
                style={[
                  styles.assuranceText,
                  {
                    fontSize: scaleFont(11.5),
                    marginLeft: scaleWidth(8),
                  },
                ]}
              >
                100% Authentic Vedic Samagri energized with sacred chanting before delivery.
              </Text>
            </View>

            {/* Delivery Address Card */}
            <View
              style={[
                styles.addressCard,
                {
                  borderRadius: scaleWidth(14),
                  padding: scaleWidth(14),
                  marginTop: scaleHeight(12),
                },
              ]}
            >
              <View style={styles.addressHeaderRow}>
                <View style={styles.addressTitleRow}>
                  <Ionicons name="location" size={scaleFont(16)} color={colors.primary} />
                  <Text style={[styles.addressTitle, { fontSize: scaleFont(13), marginLeft: scaleWidth(6) }]}>
                    {strings.deliveryAddress}
                  </Text>
                </View>
                <TouchableOpacity activeOpacity={0.7}>
                  <Text style={[styles.changeAddressText, { fontSize: scaleFont(12) }]}>
                    {strings.changeAddress}
                  </Text>
                </TouchableOpacity>
              </View>

              <Text style={[styles.addressDetails, { fontSize: scaleFont(12), marginTop: scaleHeight(6) }]}>
                Flat 402, Shanti Kunj, Near Vishwanath Mandir, Varanasi, Uttar Pradesh - 221001
              </Text>
            </View>

            {/* Order Bill Summary */}
            <View
              style={[
                styles.summaryCard,
                {
                  borderRadius: scaleWidth(14),
                  padding: scaleWidth(14),
                  marginTop: scaleHeight(12),
                },
              ]}
            >
              <Text style={[styles.summaryTitle, { fontSize: scaleFont(14) }]}>
                {strings.orderSummary}
              </Text>

              <View style={[styles.summaryRow, { marginTop: scaleHeight(10) }]}>
                <Text style={[styles.summaryLabel, { fontSize: scaleFont(12.5) }]}>
                  {strings.itemTotal}
                </Text>
                <Text style={[styles.summaryValue, { fontSize: scaleFont(12.5) }]}>
                  ₹{Math.round(mrpTotal)}
                </Text>
              </View>

              {discountAmount > 0 && (
                <View style={[styles.summaryRow, { marginTop: scaleHeight(6) }]}>
                  <Text style={[styles.summaryLabel, { fontSize: scaleFont(12.5) }]}>
                    {strings.discount}
                  </Text>
                  <Text style={[styles.summaryDiscountValue, { fontSize: scaleFont(12.5) }]}>
                    -₹{discountAmount}
                  </Text>
                </View>
              )}

              <View style={[styles.summaryRow, { marginTop: scaleHeight(6) }]}>
                <Text style={[styles.summaryLabel, { fontSize: scaleFont(12.5) }]}>
                  {strings.deliveryCharge}
                </Text>
                <Text
                  style={[
                    styles.summaryValue,
                    {
                      fontSize: scaleFont(12.5),
                      color: isFreeDelivery ? '#2E7D32' : '#1C1C1E',
                      fontWeight: isFreeDelivery ? '700' : '500',
                    },
                  ]}
                >
                  {isFreeDelivery ? strings.freeDelivery : `₹${deliveryFee}`}
                </Text>
              </View>

              <View style={[styles.summaryDivider, { marginVertical: scaleHeight(10) }]} />

              <View style={styles.summaryRow}>
                <Text style={[styles.totalLabel, { fontSize: scaleFont(14) }]}>
                  {strings.totalPayable}
                </Text>
                <Text style={[styles.totalValue, { fontSize: scaleFont(18) }]}>
                  ₹{finalPayable}
                </Text>
              </View>
            </View>
          </ScrollView>

          {/* Sticky Bottom Checkout Footer */}
          <View
            style={[
              styles.checkoutBottomBar,
              {
                paddingHorizontal: scaleWidth(16),
                paddingTop: scaleHeight(10),
                paddingBottom: bottomBarPaddingBottom,
              },
            ]}
          >
            <View style={styles.bottomBarLeft}>
              <Text style={[styles.bottomBarLabel, { fontSize: scaleFont(9.5) }]}>
                {strings.totalPayable.toUpperCase()}
              </Text>
              <Text style={[styles.bottomBarPrice, { fontSize: scaleFont(20) }]}>
                ₹{finalPayable}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.88}
              onPress={onCheckout}
              style={[
                styles.checkoutBtn,
                {
                  height: scaleHeight(46),
                  borderRadius: scaleWidth(23),
                  paddingHorizontal: scaleWidth(18),
                  marginLeft: scaleWidth(12),
                },
              ]}
            >
              <Text style={[styles.checkoutBtnText, { fontSize: scaleFont(13) }]}>
                {strings.proceedToCheckout}  →
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {/* Empty Cart Confirmation Popup */}
      <Modal
        visible={showEmptyCartModal}
        transparent={true}
        animationType="fade"
        statusBarTranslucent={true}
        onRequestClose={() => setShowEmptyCartModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <TouchableOpacity
            style={StyleSheet.absoluteFill}
            activeOpacity={1}
            onPress={() => setShowEmptyCartModal(false)}
          />
          <View
            style={[
              styles.modalCard,
              {
                width: scaleWidth(320),
                borderRadius: scaleWidth(20),
                paddingHorizontal: scaleWidth(22),
                paddingTop: scaleHeight(24),
                paddingBottom: scaleHeight(20),
              },
            ]}
          >
            {/* Trash Icon Badge */}
            <View
              style={[
                styles.modalIconCircle,
                {
                  width: scaleWidth(54),
                  height: scaleWidth(54),
                  borderRadius: scaleWidth(27),
                  marginBottom: scaleHeight(14),
                },
              ]}
            >
              <Ionicons name="trash-outline" size={scaleFont(26)} color="#C62828" />
            </View>

            {/* Modal Title */}
            <Text
              style={[
                styles.modalTitle,
                {
                  fontSize: scaleFont(18),
                  marginBottom: scaleHeight(8),
                },
              ]}
            >
              {strings.emptyCartConfirmTitle}
            </Text>

            {/* Modal Message */}
            <Text
              style={[
                styles.modalMessage,
                {
                  fontSize: scaleFont(13),
                  lineHeight: scaleFont(19),
                  marginBottom: scaleHeight(22),
                },
              ]}
            >
              {strings.emptyCartConfirmMessage}
            </Text>

            {/* Actions Row */}
            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => setShowEmptyCartModal(false)}
                style={[
                  styles.modalCancelBtn,
                  {
                    height: scaleHeight(42),
                    borderRadius: scaleWidth(21),
                    marginRight: scaleWidth(8),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modalCancelBtnText,
                    { fontSize: scaleFont(13.5) },
                  ]}
                >
                  {strings.cancelAction}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.88}
                onPress={() => {
                  setShowEmptyCartModal(false);
                  onClearCart();
                }}
                style={[
                  styles.modalConfirmBtn,
                  {
                    height: scaleHeight(42),
                    borderRadius: scaleWidth(21),
                    marginLeft: scaleWidth(8),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modalConfirmBtnText,
                    { fontSize: scaleFont(13.5) },
                  ]}
                >
                  {strings.emptyCartConfirmAction}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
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
  headerTitleCol: {
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    fontWeight: '700',
  },
  headerSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
  },
  clearBtn: {
    padding: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scrollContent: {
    paddingTop: 4,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingBottom: 60,
  },
  emptyIconCircle: {
    backgroundColor: '#FFF6E9',
    borderWidth: 1.5,
    borderColor: '#EFE3CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySubtitle: {
    fontFamily: typography.sansRegular,
    color: '#777777',
    textAlign: 'center',
    lineHeight: 18,
  },
  startShoppingBtn: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  startShoppingText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  deliveryBanner: {
    backgroundColor: '#FFF9F0',
    borderWidth: 1,
    borderColor: '#F3E4CD',
  },
  deliveryBannerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  deliveryBannerText: {
    fontFamily: typography.sansMedium,
    fontWeight: '600',
    flex: 1,
  },
  progressBarBg: {
    backgroundColor: '#EDE1CC',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: '100%',
    backgroundColor: '#D9822B',
    borderRadius: 3,
  },
  cartCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEAE0',
    elevation: 1,
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  cartItemImage: {
    backgroundColor: '#F7EFE4',
  },
  cartItemDetails: {
    flex: 1,
    justifyContent: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cartItemTitle: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
    flex: 1,
    marginRight: 6,
  },
  cartItemSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#777777',
  },
  cartItemBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cartItemPrice: {
    fontFamily: typography.sansBold,
    color: '#8B0D18',
    fontWeight: '800',
  },
  qtyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primary,
    justifyContent: 'center',
  },
  qtyBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyCount: {
    color: '#FFFFFF',
    fontWeight: '800',
    minWidth: 18,
    textAlign: 'center',
  },
  assuranceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8EE',
    borderWidth: 1,
    borderColor: '#F3E5D0',
  },
  assuranceText: {
    fontFamily: typography.sansMedium,
    color: '#6B543E',
    flex: 1,
    lineHeight: 16,
  },
  addressCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEAE0',
  },
  addressHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addressTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  addressTitle: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  changeAddressText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary,
    fontWeight: '600',
  },
  addressDetails: {
    fontFamily: typography.sansRegular,
    color: '#555555',
    lineHeight: 17,
  },
  summaryCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEAE0',
  },
  summaryTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: {
    fontFamily: typography.sansRegular,
    color: '#6E6E73',
  },
  summaryValue: {
    fontFamily: typography.sansSemiBold,
    color: '#1C1C1E',
    fontWeight: '600',
  },
  summaryDiscountValue: {
    fontFamily: typography.sansSemiBold,
    color: '#2E7D32',
    fontWeight: '700',
  },
  summaryDivider: {
    height: 1,
    backgroundColor: '#F0ECE4',
  },
  totalLabel: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  totalValue: {
    fontFamily: typography.sansBold,
    color: '#8B0D18',
    fontWeight: '800',
  },
  checkoutBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#EFE9DE',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: -3 },
  },
  bottomBarLeft: {
    justifyContent: 'center',
    paddingRight: 6,
  },
  bottomBarLabel: {
    color: '#8C95A6',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  bottomBarPrice: {
    fontFamily: typography.serifBold,
    fontWeight: '800',
    color: '#8B0D18',
    marginTop: 1,
  },
  checkoutBtn: {
    flex: 1,
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  checkoutBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
  },
  modalIconCircle: {
    backgroundColor: '#FDECEA',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#F9D5D1',
  },
  modalTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
    fontWeight: '700',
    textAlign: 'center',
  },
  modalMessage: {
    fontFamily: typography.sansRegular,
    color: '#666668',
    textAlign: 'center',
  },
  modalActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
  },
  modalCancelBtn: {
    flex: 1,
    backgroundColor: '#F4F2EE',
    borderWidth: 1,
    borderColor: '#E6E1D9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCancelBtnText: {
    fontFamily: typography.sansMedium,
    color: '#555555',
    fontWeight: '600',
  },
  modalConfirmBtn: {
    flex: 1,
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalConfirmBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

