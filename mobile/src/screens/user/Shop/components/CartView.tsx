import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  StatusBar,
  Modal,
  TextInput,
  Alert,
  Keyboard,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import LotusIcon from '../../UserDashboard/components/LotusIcon';
import { Product, CartItem, CouponValidationResult } from '../../../../types/product';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { resolveStoreImage } from '../../../../utils/productImageUtils';
import { useAuth } from '../../../../context/AuthContext';
import StateCityPickerModal from '../../common/StateCityPickerModal';
import KeyboardAwareModal from '../../common/KeyboardAwareModalContainer';
import { CartListSkeleton } from '../../common/Skeleton';
import { CouponCodeBox } from '../../common/CouponCodeBox';
import { useKeyboardAwareScroll } from '../../common/useKeyboardAwareScroll';

export interface SavedAddress {
  id: string;
  label: string;
  fullName?: string;
  phoneNumber: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  pincode: string;
}

interface CartViewProps {
  cartItems: CartItem[];
  isLoading?: boolean;
  onBackPress: () => void;
  onIncrement: (product: Product, variantId?: string) => void;
  onDecrement: (product: Product, variantId?: string) => void;
  onRemove: (productId: string, variantId?: string) => void;
  onClearCart: () => void;
  onCheckout: () => void;
  onStartShopping: () => void;
  addresses: SavedAddress[];
  selectedAddress: SavedAddress | null;
  onSelectAddress: (id: string) => void;
  onAddAddress: (address: Omit<SavedAddress, 'id'>) => void;
  onDeleteAddress: (id: string) => void;
  strings: TranslationDictionary;
  currentLanguage?: string;
  appliedCoupon?: CouponValidationResult | null;
  onApplyCoupon?: (coupon: CouponValidationResult | null) => void;
  onProductPress?: (product: Product) => void;
}

export default function CartView({
  cartItems,
  isLoading = false,
  onBackPress,
  onIncrement,
  onDecrement,
  onRemove,
  onClearCart,
  onCheckout,
  onStartShopping,
  addresses,
  selectedAddress,
  onSelectAddress,
  onAddAddress,
  onDeleteAddress,
  strings,
  currentLanguage = 'English',
  appliedCoupon,
  onApplyCoupon,
  onProductPress,
}: CartViewProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, height } = useResponsive();
  const { user } = useAuth();
  const rev = getRevisionTranslation(currentLanguage);
  const [showEmptyCartModal, setShowEmptyCartModal] = useState(false);
  const [showAddressModal, setShowAddressModal] = useState(false);
  const [isAddingAddress, setIsAddingAddress] = useState(false);

  const {
    scrollViewRef,
    isKeyboardVisible,
    effectiveKeyboardPadding,
    onRootLayout,
    onScroll,
    keepElementAboveKeyboard,
  } = useKeyboardAwareScroll();

  const [localCoupon, setLocalCoupon] = useState<CouponValidationResult | null>(appliedCoupon || null);
  const activeCoupon = onApplyCoupon ? appliedCoupon ?? null : localCoupon;
  const setCouponValue = (val: CouponValidationResult | null) => {
    setLocalCoupon(val);
    onApplyCoupon?.(val);
  };

  const [label, setLabel] = useState<'Home' | 'Work' | 'Other'>('Home');
  const [addressLine1, setAddressLine1] = useState('');
  const [addressLine2, setAddressLine2] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pincode, setPincode] = useState('');
  const [showStatePicker, setShowStatePicker] = useState(false);
  const [showCityPicker, setShowCityPicker] = useState(false);

  const resetAddressForm = () => {
    setLabel('Home');
    setAddressLine1('');
    setAddressLine2('');
    setCity('');
    setStateName('');
    setPincode('');
  };

  const openAddressModal = (startInAddMode = false) => {
    setIsAddingAddress(startInAddMode || addresses.length === 0);
    setShowAddressModal(true);
  };

  const handleSaveNewAddress = () => {
    const cleanPin = pincode.replace(/\D/g, '');
    if (!addressLine1.trim()) {
      Alert.alert('Missing Details', 'Please enter House / Flat No. and Street.');
      return;
    }
    if (!addressLine2.trim()) {
      Alert.alert('Missing Details', 'Please enter Area / Landmark.');
      return;
    }
    if (!city.trim() || !stateName.trim()) {
      Alert.alert('Missing Details', 'Please enter your City and State.');
      return;
    }
    if (cleanPin.length !== 6) {
      Alert.alert('Invalid Pincode', 'Please enter a valid 6-digit pincode.');
      return;
    }

    const userPhone = (user?.mobileNumber || '').replace(/\D/g, '');

    onAddAddress({
      label,
      fullName: user?.fullName,
      phoneNumber: userPhone || user?.mobileNumber || '',
      addressLine1: addressLine1.trim(),
      addressLine2: addressLine2.trim(),
      city: city.trim(),
      state: stateName.trim(),
      pincode: cleanPin,
    });
    resetAddressForm();
    setIsAddingAddress(false);
    setShowAddressModal(false);
  };

  const totalItemCount = cartItems.reduce((acc, curr) => acc + curr.quantity, 0);
  const subtotal = cartItems.reduce(
    (acc, curr) => acc + curr.product.price * curr.quantity,
    0
  );
  const mrpTotal = cartItems.reduce(
    (acc, curr) =>
      acc +
      (curr.product.originalPrice && curr.product.originalPrice > curr.product.price
        ? curr.product.originalPrice
        : curr.product.price) *
        curr.quantity,
    0
  );
  const discountAmount = Math.max(0, Math.round(mrpTotal - subtotal));
  const rawDeliveryFee = subtotal >= 499 ? 0 : 49;
  const couponDiscount = activeCoupon?.valid ? Math.round(activeCoupon.discountAmount || 0) : 0;
  const couponFreeShipping = Boolean(activeCoupon?.valid && activeCoupon.freeShipping);
  const isFreeDelivery = subtotal >= 499 || couponFreeShipping;
  const deliveryFee = isFreeDelivery ? 0 : rawDeliveryFee;
  const finalPayable = Math.max(0, subtotal - couponDiscount + deliveryFee);

  const cartCouponItems = useMemo(
    () =>
      cartItems.map((it) => ({
        id: String(it.product.id || it.product._id || it.product.title),
        title: it.product.title,
        category: it.product.category,
        price: it.product.price,
        quantity: it.quantity,
      })),
    [cartItems]
  );

  const bottomBarPaddingBottom = Math.max(insets.bottom, scaleHeight(12));
  const bottomBarHeight = scaleHeight(64) + bottomBarPaddingBottom;

  return (
    <View style={[styles.container, { paddingTop: insets.top }]} onLayout={onRootLayout}>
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

      {/* Loading Skeleton / Empty State */}
      {isLoading && cartItems.length === 0 ? (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: scaleWidth(16), paddingBottom: scaleHeight(40) }}
        >
          <CartListSkeleton />
        </ScrollView>
      ) : cartItems.length === 0 ? (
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
            ref={scrollViewRef}
            onScroll={onScroll}
            scrollEventThrottle={16}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingHorizontal: scaleWidth(16),
                paddingBottom:
                  (isKeyboardVisible ? 0 : bottomBarHeight) +
                  scaleHeight(20) +
                  effectiveKeyboardPadding,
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
                const rowKey = `${prodId}__${item.variantId || 'default'}`;
                const imageSource = resolveStoreImage(prod.imageUrl, prod.title, prod.category);

                return (
                  <View
                    key={rowKey}
                    style={[
                      styles.cartCard,
                      {
                        borderRadius: scaleWidth(14),
                        padding: scaleWidth(12),
                        marginBottom: scaleHeight(10),
                      },
                    ]}
                  >
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => onProductPress && onProductPress(prod)}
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
                        resizeMode="stretch"
                      />
                    </TouchableOpacity>

                    <View style={[styles.cartItemDetails, { marginLeft: scaleWidth(12) }]}>
                      <View style={styles.cardHeaderRow}>
                        <TouchableOpacity
                          activeOpacity={0.75}
                          style={{ flex: 1, marginRight: 6 }}
                          onPress={() => onProductPress && onProductPress(prod)}
                        >
                          <Text numberOfLines={1} style={[styles.cartItemTitle, { fontSize: scaleFont(13.5) }]}>
                            {prod.title}
                          </Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                          activeOpacity={0.7}
                          onPress={() => {
                            if (cartItems.length === 1) {
                              setShowEmptyCartModal(true);
                            } else {
                              onRemove(prodId, item.variantId);
                            }
                          }}
                          hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                        >
                          <Ionicons name="trash-outline" size={scaleFont(16)} color="#A0A0A5" />
                        </TouchableOpacity>
                      </View>

                      {item.variantLabel ? (
                        <Text
                          numberOfLines={1}
                          style={{
                            fontSize: scaleFont(11),
                            color: colors.primary,
                            fontFamily: typography.sansSemiBold,
                            marginTop: 1,
                          }}
                        >
                          {item.variantLabel}
                        </Text>
                      ) : null}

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
                            onPress={() => onDecrement(prod, item.variantId)}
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
                            onPress={() => onIncrement(prod, item.variantId)}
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
                  borderColor: selectedAddress ? '#EFEAE0' : '#F59E0B',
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
                <TouchableOpacity activeOpacity={0.7} onPress={() => openAddressModal(false)}>
                  <Text style={[styles.changeAddressText, { fontSize: scaleFont(12) }]}>
                    {selectedAddress ? strings.changeAddress : '+ Add Address'}
                  </Text>
                </TouchableOpacity>
              </View>

              {selectedAddress ? (
                <View style={{ marginTop: scaleHeight(8) }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(4) }}>
                    <View style={styles.addressLabelBadge}>
                      <Text style={[styles.addressLabelBadgeText, { fontSize: scaleFont(10) }]}>
                        {selectedAddress.label}
                      </Text>
                    </View>
                    <Text style={[styles.addressRecipient, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(8) }]}>
                      {selectedAddress.phoneNumber || user?.mobileNumber || ''}
                    </Text>
                  </View>
                  <Text style={[styles.addressDetails, { fontSize: scaleFont(12) }]}>
                    {[
                      selectedAddress.addressLine1,
                      selectedAddress.addressLine2,
                      selectedAddress.city,
                      `${selectedAddress.state} - ${selectedAddress.pincode}`,
                    ]
                      .filter(Boolean)
                      .join(', ')}
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={() => openAddressModal(true)}
                  style={[styles.noAddressBox, { marginTop: scaleHeight(8), padding: scaleWidth(10), borderRadius: scaleWidth(10) }]}
                >
                  <Ionicons name="add-circle-outline" size={scaleFont(18)} color={colors.primary} />
                  <Text style={[styles.noAddressText, { fontSize: scaleFont(12), marginLeft: scaleWidth(8) }]}>
                    No delivery address selected. Tap to add an address.
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Coupon Code Box */}
            <CouponCodeBox
              contextType="store"
              items={cartCouponItems}
              subtotal={subtotal}
              shippingFee={rawDeliveryFee}
              userId={user?.userId}
              userPhone={user?.mobileNumber}
              appliedCoupon={activeCoupon}
              onApplyCoupon={setCouponValue}
              rev={rev}
              onInputFocus={keepElementAboveKeyboard}
              containerStyle={[
                styles.summaryCard,
                {
                  borderRadius: scaleWidth(14),
                  padding: scaleWidth(14),
                  marginTop: scaleHeight(12),
                },
              ]}
            />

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

              {couponDiscount > 0 && (
                <View style={[styles.summaryRow, { marginTop: scaleHeight(6) }]}>
                  <Text style={[styles.summaryLabel, { fontSize: scaleFont(12.5), color: '#15803D' }]}>
                    {rev.couponDiscountLabel} ({activeCoupon?.code})
                  </Text>
                  <Text style={[styles.summaryDiscountValue, { fontSize: scaleFont(12.5) }]}>
                    -₹{couponDiscount}
                  </Text>
                </View>
              )}

              {activeCoupon?.valid && activeCoupon.freeItems && activeCoupon.freeItems.length > 0 && (
                <View style={[styles.summaryRow, { marginTop: scaleHeight(6) }]}>
                  <Text style={[styles.summaryLabel, { fontSize: scaleFont(12), color: '#15803D' }]}>
                    {rev.freeGiftLabel}
                  </Text>
                  <Text style={[styles.summaryDiscountValue, { fontSize: scaleFont(12) }]}>
                    {activeCoupon.freeItems.map((g) => g.title).join(', ')}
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
          {!isKeyboardVisible && (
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
                onPress={() => {
                  if (!selectedAddress) {
                    Alert.alert(
                      'Delivery Address Required',
                      'Please add or select a delivery address before proceeding to checkout.',
                      [{ text: 'Add / Select Address', onPress: () => openAddressModal(addresses.length === 0) }]
                    );
                    return;
                  }
                  onCheckout();
                }}
                style={[
                  styles.checkoutBtn,
                  {
                    height: scaleHeight(46),
                    borderRadius: scaleWidth(23),
                    paddingHorizontal: scaleWidth(18),
                    marginLeft: scaleWidth(12),
                    opacity: selectedAddress ? 1 : 0.55,
                  },
                ]}
              >
                <Text style={[styles.checkoutBtnText, { fontSize: scaleFont(13) }]}>
                  {selectedAddress ? `${strings.proceedToCheckout}  →` : 'Select Address  →'}
                </Text>
              </TouchableOpacity>
            </View>
          )}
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

      {/* Delivery Address Picker / Add Address Modal */}
      <KeyboardAwareModal
        visible={showAddressModal}
        variant="sheet"
        animationType="slide"
        backdropColor="rgba(0, 0, 0, 0.45)"
        onRequestClose={() => {
          Keyboard.dismiss();
          setShowAddressModal(false);
        }}
      >
        {({ isKeyboardVisible, maxCardHeight }) => (
            <View
              style={[
                styles.addrModalSheet,
                {
                  paddingHorizontal: scaleWidth(18),
                  paddingTop: scaleHeight(18),
                  paddingBottom: isKeyboardVisible
                    ? scaleHeight(8)
                    : Math.max(insets.bottom, scaleHeight(16)),
                  borderTopLeftRadius: scaleWidth(22),
                  borderTopRightRadius: scaleWidth(22),
                  maxHeight: maxCardHeight,
                },
              ]}
            >
            <View style={styles.addrModalHeader}>
              <Text style={[styles.addrModalTitle, { fontSize: scaleFont(17) }]}>
                {isAddingAddress ? 'Add Delivery Address' : 'Select Delivery Address'}
              </Text>
              <TouchableOpacity
                onPress={() => {
                  Keyboard.dismiss();
                  setShowAddressModal(false);
                }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={scaleFont(22)} color="#1C1C1E" />
              </TouchableOpacity>
            </View>

            {isAddingAddress ? (
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={{ flexShrink: 1 }}
                contentContainerStyle={{ paddingBottom: scaleHeight(24) }}
              >
                <Text style={[styles.formFieldLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(10) }]}>
                  Address Label
                </Text>
                <View style={styles.labelChipsRow}>
                  {(['Home', 'Work', 'Other'] as const).map((item) => (
                    <TouchableOpacity
                      key={item}
                      onPress={() => setLabel(item)}
                      style={[
                        styles.labelChip,
                        label === item && styles.labelChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.labelChipText,
                          label === item && styles.labelChipTextActive,
                          { fontSize: scaleFont(12) },
                        ]}
                      >
                        {item}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <Text style={[styles.formFieldLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(10) }]}>
                  House / Flat No., Building, Street *
                </Text>
                <TextInput
                  style={[styles.addrInput, { fontSize: scaleFont(13.5) }]}
                  placeholder="e.g. Flat 402, Shanti Kunj"
                  placeholderTextColor="#9CA3AF"
                  value={addressLine1}
                  onChangeText={setAddressLine1}
                />

                <Text style={[styles.formFieldLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(10) }]}>
                  Area / Landmark *
                </Text>
                <TextInput
                  style={[styles.addrInput, { fontSize: scaleFont(13.5) }]}
                  placeholder="e.g. Near Vishwanath Mandir"
                  placeholderTextColor="#9CA3AF"
                  value={addressLine2}
                  onChangeText={setAddressLine2}
                />

                {/* Custom Rudhvi State & City Picker Touchables (No Native Pickers) */}
                <View style={{ flexDirection: 'row', gap: scaleWidth(10), marginTop: scaleHeight(10) }}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.formFieldLabel, { fontSize: scaleFont(12) }]}>State *</Text>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => {
                        Keyboard.dismiss();
                        setShowStatePicker(true);
                      }}
                      style={[
                        styles.pickerTouchable,
                        {
                          height: scaleHeight(44),
                          borderRadius: scaleWidth(10),
                          paddingHorizontal: scaleWidth(12),
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pickerTouchableText,
                          {
                            fontSize: scaleFont(13),
                            color: stateName ? '#1C1C1E' : '#9CA3AF',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {stateName || 'Select State'}
                      </Text>
                      <Ionicons name="chevron-down" size={scaleFont(16)} color="#800000" />
                    </TouchableOpacity>
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text style={[styles.formFieldLabel, { fontSize: scaleFont(12) }]}>City *</Text>
                    <TouchableOpacity
                      activeOpacity={0.75}
                      onPress={() => {
                        Keyboard.dismiss();
                        setShowCityPicker(true);
                      }}
                      style={[
                        styles.pickerTouchable,
                        {
                          height: scaleHeight(44),
                          borderRadius: scaleWidth(10),
                          paddingHorizontal: scaleWidth(12),
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.pickerTouchableText,
                          {
                            fontSize: scaleFont(13),
                            color: city ? '#1C1C1E' : '#9CA3AF',
                          },
                        ]}
                        numberOfLines={1}
                      >
                        {city || 'Select City'}
                      </Text>
                      <Ionicons name="chevron-down" size={scaleFont(16)} color="#800000" />
                    </TouchableOpacity>
                  </View>
                </View>

                <Text style={[styles.formFieldLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(10) }]}>
                  Pincode *
                </Text>
                <TextInput
                  style={[styles.addrInput, { fontSize: scaleFont(13.5) }]}
                  placeholder="6-digit PIN"
                  placeholderTextColor="#9CA3AF"
                  keyboardType="number-pad"
                  maxLength={6}
                  value={pincode}
                  onChangeText={setPincode}
                />

                <View style={{ flexDirection: 'row', gap: scaleWidth(10), marginTop: scaleHeight(18) }}>
                  {addresses.length > 0 && (
                    <TouchableOpacity
                      onPress={() => setIsAddingAddress(false)}
                      style={[styles.modalCancelBtn, { height: scaleHeight(44), borderRadius: scaleWidth(12) }]}
                    >
                      <Text style={[styles.modalCancelBtnText, { fontSize: scaleFont(13.5) }]}>Back</Text>
                    </TouchableOpacity>
                  )}
                  <TouchableOpacity
                    onPress={handleSaveNewAddress}
                    style={[styles.modalConfirmBtn, { height: scaleHeight(44), borderRadius: scaleWidth(12) }]}
                  >
                    <Text style={[styles.modalConfirmBtnText, { fontSize: scaleFont(13.5) }]}>
                      Save &amp; Use Address
                    </Text>
                  </TouchableOpacity>
                </View>
              </ScrollView>
            ) : (
              <ScrollView
                showsVerticalScrollIndicator={false}
                keyboardShouldPersistTaps="handled"
                style={{ flexShrink: 1 }}
                contentContainerStyle={{ paddingBottom: scaleHeight(24) }}
              >
                {addresses.map((addr) => {
                  const isSelected = selectedAddress?.id === addr.id;
                  return (
                    <TouchableOpacity
                      key={addr.id}
                      activeOpacity={0.8}
                      onPress={() => {
                        onSelectAddress(addr.id);
                        setShowAddressModal(false);
                      }}
                      style={[
                        styles.savedAddrOption,
                        isSelected && styles.savedAddrOptionActive,
                        { padding: scaleWidth(12), borderRadius: scaleWidth(12), marginTop: scaleHeight(10) },
                      ]}
                    >
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                          <Ionicons
                            name={isSelected ? 'radio-button-on' : 'radio-button-off'}
                            size={scaleFont(18)}
                            color={isSelected ? colors.primary : '#9CA3AF'}
                          />
                          <View style={[styles.addressLabelBadge, { marginLeft: scaleWidth(8) }]}>
                            <Text style={[styles.addressLabelBadgeText, { fontSize: scaleFont(10) }]}>
                              {addr.label}
                            </Text>
                          </View>
                          <Text style={[styles.addressRecipient, { fontSize: scaleFont(13), marginLeft: scaleWidth(8) }]}>
                            {addr.phoneNumber || user?.mobileNumber || ''}
                          </Text>
                        </View>
                        <TouchableOpacity
                          onPress={() => onDeleteAddress(addr.id)}
                          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                        >
                          <Ionicons name="trash-outline" size={scaleFont(17)} color="#B91C1C" />
                        </TouchableOpacity>
                      </View>
                      <Text style={[styles.addressDetails, { fontSize: scaleFont(12), marginTop: scaleHeight(6), marginLeft: scaleWidth(26) }]}>
                        {[addr.addressLine1, addr.addressLine2, addr.city, `${addr.state} - ${addr.pincode}`]
                          .filter(Boolean)
                          .join(', ')}
                      </Text>
                      {(addr.phoneNumber || user?.mobileNumber) ? (
                        <Text style={[styles.addressPhoneSub, { fontSize: scaleFont(11.5), marginTop: scaleHeight(2), marginLeft: scaleWidth(26) }]}>
                          Phone: {addr.phoneNumber || user?.mobileNumber}
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}

                <TouchableOpacity
                  onPress={() => setIsAddingAddress(true)}
                  activeOpacity={0.85}
                  style={[
                    styles.addAnotherAddrBtn,
                    {
                      marginTop: scaleHeight(14),
                      paddingVertical: scaleHeight(12),
                      borderRadius: scaleWidth(12),
                    },
                  ]}
                >
                  <Ionicons name="add-circle-outline" size={scaleFont(18)} color={colors.primary} />
                  <Text style={[styles.addAnotherAddrText, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(6) }]}>
                    Add New Address
                  </Text>
                </TouchableOpacity>
              </ScrollView>
            )}
          </View>
        )}
      </KeyboardAwareModal>
      {/* Sacred Rudhvi Custom Selection Popups for State and City */}
      <StateCityPickerModal
        visible={showStatePicker}
        mode="state"
        selectedValue={stateName}
        onSelect={(val) => {
          setStateName(val);
        }}
        onClose={() => setShowStatePicker(false)}
      />

      <StateCityPickerModal
        visible={showCityPicker}
        mode="city"
        selectedState={stateName}
        selectedValue={city}
        onSelect={(val) => setCity(val)}
        onClose={() => setShowCityPicker(false)}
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
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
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
  addressLabelBadge: {
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  addressLabelBadgeText: {
    fontFamily: typography.sansBold,
    color: '#92400E',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  addressRecipient: {
    fontFamily: typography.sansSemiBold,
    color: '#1C1C1E',
    fontWeight: '600',
  },
  noAddressBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: '#F59E0B',
    flexDirection: 'row',
    alignItems: 'center',
  },
  noAddressText: {
    flex: 1,
    fontFamily: typography.sansMedium,
    color: '#92400E',
  },
  addrModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'flex-end',
  },
  addrModalSheet: {
    backgroundColor: '#FFFFFF',
    width: '100%',
  },
  addrModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  addrModalTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  formFieldLabel: {
    fontFamily: typography.sansSemiBold,
    color: '#374151',
    marginBottom: 4,
  },
  labelChipsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  labelChip: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  labelChipActive: {
    borderColor: colors.primary,
    backgroundColor: '#FEF2F2',
  },
  labelChipText: {
    fontFamily: typography.sansMedium,
    color: '#4B5563',
  },
  labelChipTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },
  addrInput: {
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E6E1D9',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 10,
    color: '#1C1C1E',
    fontFamily: typography.sansRegular,
  },
  savedAddrOption: {
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E6E1D9',
  },
  savedAddrOptionActive: {
    borderColor: colors.primary,
    backgroundColor: '#FFF8F6',
  },
  addressPhoneSub: {
    fontFamily: typography.sansRegular,
    color: '#6B7280',
  },
  addAnotherAddrBtn: {
    borderWidth: 1,
    borderColor: colors.primary,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addAnotherAddrText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
  pickerTouchable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#E6E1D9',
  },
  pickerTouchableText: {
    fontFamily: typography.sansRegular,
    flex: 1,
  },
});

