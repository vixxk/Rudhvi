import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  ScrollView,
  Animated,
  Easing,
  StyleSheet,
  Keyboard,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { CouponValidationResult } from '../../../types/product';
import { RevisionTranslationDictionary } from '../../../i18n/revisionTranslations';
import { validateCouponApi, fetchActiveCouponsApi } from '../../../api/apiClient';
import { getLocalizedCouponError, buildCouponBenefitLabel } from '../../../utils/couponUtils';
import KeyboardAwareModal from './KeyboardAwareModalContainer';
import { CouponListSkeleton } from './Skeleton';

export interface ActiveCouponRecord {
  _id?: string;
  code: string;
  discountType: 'percentage' | 'flat' | 'free_product' | 'free_shipping' | 'buy_x_get_y' | string;
  discountValue?: number;
  maxDiscountCap?: number;
  minOrderValue?: number;
  freeProductId?: string;
  freeProductTitle?: string;
  buyQty?: number;
  getQty?: number;
  appliesTo?: string;
  validTo?: string | null;
  userEligibility?: 'all' | 'first_order' | 'specific_users' | string;
}

export interface CouponCodeBoxProps {
  contextType: 'store' | 'puja' | 'chadhava';
  items: Array<{
    id: string;
    title?: string;
    category?: string;
    price: number;
    quantity: number;
  }>;
  subtotal: number;
  shippingFee?: number;
  userId?: string;
  userPhone?: string;
  appliedCoupon: CouponValidationResult | null;
  onApplyCoupon: (coupon: CouponValidationResult | null) => void;
  rev: RevisionTranslationDictionary;
  onInputFocus?: (cardRef: React.RefObject<React.ComponentRef<typeof View> | null>) => void;
  containerStyle?: StyleProp<ViewStyle>;
}

const CELEBRATION_CONFETTI = [
  { dx: 36, dy: -22, rot: '25deg', color: '#D99426', size: 11 },
  { dx: 74, dy: -16, rot: '-20deg', color: '#16A34A', size: 10 },
  { dx: 112, dy: -24, rot: '40deg', color: '#EA580C', size: 9 },
  { dx: 148, dy: -14, rot: '-35deg', color: '#D99426', size: 12 },
  { dx: 54, dy: 22, rot: '-15deg', color: '#8B0D18', size: 9 },
  { dx: 96, dy: 24, rot: '30deg', color: '#10B981', size: 10 },
  { dx: 138, dy: 18, rot: '-25deg', color: '#E5A93C', size: 11 },
  { dx: 180, dy: -18, rot: '20deg', color: '#15803D', size: 9 },
];

function formatCouponOfferHeadline(coupon: ActiveCouponRecord, rev: RevisionTranslationDictionary): string {
  switch (coupon.discountType) {
    case 'percentage': {
      const base = `${Number(coupon.discountValue || 0)}% ${rev.offLabel}`;
      return coupon.maxDiscountCap && coupon.maxDiscountCap > 0
        ? `${base} • ${rev.couponUpToPrefix} ₹${coupon.maxDiscountCap}`
        : base;
    }
    case 'flat':
      return `₹${Number(coupon.discountValue || 0)} ${rev.offLabel}`;
    case 'free_shipping':
      return rev.freeShippingLabel;
    case 'free_product':
      return coupon.freeProductTitle
        ? `${rev.freeGiftLabel}: ${coupon.freeProductTitle}`
        : rev.couponFreeGiftTag;
    case 'buy_x_get_y':
      return `Buy ${Math.max(1, Number(coupon.buyQty || 1))} Get ${Math.max(1, Number(coupon.getQty || 1))}`;
    default:
      return coupon.code;
  }
}

export const CouponCodeBox: React.FC<CouponCodeBoxProps> = ({
  contextType,
  items,
  subtotal,
  shippingFee = 0,
  userId,
  userPhone,
  appliedCoupon,
  onApplyCoupon,
  rev,
  onInputFocus,
  containerStyle,
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const cardRef = useRef<React.ComponentRef<typeof View> | null>(null);

  const [couponInput, setCouponInput] = useState(appliedCoupon?.code || '');
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);

  // Available Coupons Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [loadingCoupons, setLoadingCoupons] = useState(false);
  const [availableCoupons, setAvailableCoupons] = useState<ActiveCouponRecord[]>([]);
  const [applyingCodeInModal, setApplyingCodeInModal] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  // Celebration animation state
  const [showBurst, setShowBurst] = useState(false);
  const ticketScaleAnim = useRef(new Animated.Value(1)).current;
  const ticketSlideAnim = useRef(new Animated.Value(0)).current;
  const sealScaleAnim = useRef(new Animated.Value(1)).current;
  const rippleProgressAnim = useRef(new Animated.Value(0)).current;
  const sheenProgressAnim = useRef(new Animated.Value(-1)).current;
  const confettiProgressAnim = useRef(new Animated.Value(0)).current;
  const burstTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (appliedCoupon?.code) {
      setCouponInput(appliedCoupon.code);
    } else if (!appliedCoupon) {
      setCouponInput('');
    }
  }, [appliedCoupon]);

  useEffect(() => {
    return () => {
      if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
    };
  }, []);

  const triggerCelebrationAnimation = useCallback(() => {
    if (burstTimerRef.current) clearTimeout(burstTimerRef.current);
    setShowBurst(true);
    ticketScaleAnim.setValue(0.93);
    ticketSlideAnim.setValue(10);
    sealScaleAnim.setValue(0.45);
    rippleProgressAnim.setValue(0);
    sheenProgressAnim.setValue(-1);
    confettiProgressAnim.setValue(0);

    Animated.parallel([
      Animated.spring(ticketScaleAnim, {
        toValue: 1,
        friction: 6,
        tension: 110,
        useNativeDriver: true,
      }),
      Animated.timing(ticketSlideAnim, {
        toValue: 0,
        duration: 280,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(70),
        Animated.spring(sealScaleAnim, {
          toValue: 1,
          friction: 4,
          tension: 140,
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(rippleProgressAnim, {
        toValue: 1,
        duration: 850,
        easing: Easing.out(Easing.quad),
        useNativeDriver: true,
      }),
      Animated.sequence([
        Animated.delay(110),
        Animated.timing(sheenProgressAnim, {
          toValue: 2,
          duration: 900,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ]),
      Animated.timing(confettiProgressAnim, {
        toValue: 1,
        duration: 1100,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: true,
      }),
    ]).start();

    burstTimerRef.current = setTimeout(() => {
      setShowBurst(false);
    }, 1500);
  }, [confettiProgressAnim, rippleProgressAnim, sealScaleAnim, sheenProgressAnim, ticketScaleAnim, ticketSlideAnim]);

  const validateAndApplyCode = async (rawCode: string, fromModal = false) => {
    const clean = rawCode.trim().toUpperCase();
    if (!clean) {
      if (fromModal) setModalError(rev.couponErrInvalid);
      else setCouponError(rev.couponErrInvalid);
      return;
    }

    if (fromModal) {
      setModalError(null);
      setApplyingCodeInModal(clean);
    } else {
      setCouponError(null);
      setCouponLoading(true);
    }

    try {
      const res = await validateCouponApi({
        code: clean,
        contextType,
        items,
        subtotal,
        shippingFee,
        userId,
        userPhone,
      });

      const data: CouponValidationResult | undefined = res?.data;
      if (data?.valid) {
        Keyboard.dismiss();
        setCouponInput(clean);
        onApplyCoupon(data);
        setCouponError(null);
        setModalError(null);
        if (fromModal) {
          setModalVisible(false);
          setTimeout(() => {
            onInputFocus?.(cardRef);
            triggerCelebrationAnimation();
          }, 140);
        } else {
          triggerCelebrationAnimation();
        }
      } else {
        const msg = getLocalizedCouponError(data, rev);
        if (fromModal) {
          setModalError(`${clean}: ${msg}`);
        } else {
          onApplyCoupon(null);
          setCouponError(msg);
        }
      }
    } catch (err: any) {
      const msg = err?.message || rev.couponErrInvalid;
      if (fromModal) {
        setModalError(msg);
      } else {
        onApplyCoupon(null);
        setCouponError(msg);
      }
    } finally {
      setCouponLoading(false);
      setApplyingCodeInModal(null);
    }
  };

  const handleOpenAvailableCoupons = async () => {
    Keyboard.dismiss();
    setModalError(null);
    setModalVisible(true);
    setLoadingCoupons(true);
    try {
      const res = await fetchActiveCouponsApi({
        contextType,
        userId,
        userPhone,
      });
      const list = Array.isArray(res?.data) ? res.data : [];
      setAvailableCoupons(list);
    } catch {
      setAvailableCoupons([]);
    } finally {
      setLoadingCoupons(false);
    }
  };

  const handleRemove = () => {
    onApplyCoupon(null);
    setCouponInput('');
    setCouponError(null);
    setShowBurst(false);
  };

  const formatExpiry = (raw?: string | null) => {
    if (!raw) return '';
    const d = new Date(raw);
    if (Number.isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  return (
    <>
      <View
        ref={cardRef}
        collapsable={false}
        style={[
          styles.cardBox,
          {
            padding: scaleWidth(14),
            borderRadius: scaleWidth(14),
            overflow: 'visible',
          },
          containerStyle,
        ]}
      >
        {/* Header Row + View Available Coupons Trigger */}
        <View style={[styles.headerRow, { marginBottom: scaleHeight(9) }]}>
          <View style={styles.titleRow}>
            <Ionicons name="pricetag-outline" size={scaleFont(16.5)} color={colors.primary} />
            <Text style={[styles.sectionLabel, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(6) }]}>
              {rev.applyCouponTitle}
            </Text>
          </View>

          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleOpenAvailableCoupons}
            style={[
              styles.browseBtn,
              {
                paddingHorizontal: scaleWidth(9),
                paddingVertical: scaleHeight(4),
                borderRadius: scaleWidth(8),
              },
            ]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="ticket-outline" size={scaleFont(13)} color={colors.primary} />
            <Text
              numberOfLines={1}
              style={[styles.browseBtnText, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(4) }]}
            >
              {rev.viewAvailableCouponsBtn}
            </Text>
          </TouchableOpacity>
        </View>

        {appliedCoupon?.valid ? (
          <Animated.View
            style={[
              styles.appliedTicket,
              {
                borderRadius: scaleWidth(12),
                padding: scaleWidth(12),
                transform: [
                  { translateY: ticketSlideAnim },
                  { scale: ticketScaleAnim },
                ],
              },
            ]}
          >
            {/* Diagonal Golden Foil Shimmer Sweep clipped cleanly inside the ticket */}
            {showBurst && (
              <Animated.View
                pointerEvents="none"
                style={[
                  StyleSheet.absoluteFill,
                  {
                    transform: [
                      {
                        translateX: sheenProgressAnim.interpolate({
                          inputRange: [-1, 2],
                          outputRange: [-220, 420],
                        }),
                      },
                    ],
                  },
                ]}
              >
                <LinearGradient
                  colors={[
                    'rgba(255, 255, 255, 0)',
                    'rgba(255, 248, 220, 0.72)',
                    'rgba(255, 255, 255, 0)',
                  ]}
                  locations={[0, 0.5, 1]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0.35 }}
                  style={{ width: 140, height: '100%' }}
                />
              </Animated.View>
            )}

            {/* Ticket Left & Right Accent Cutouts */}
            <View
              pointerEvents="none"
              style={[
                styles.ticketNotchLeft,
                {
                  width: scaleWidth(12),
                  height: scaleWidth(12),
                  borderRadius: scaleWidth(6),
                  left: -scaleWidth(7),
                },
              ]}
            />
            <View
              pointerEvents="none"
              style={[
                styles.ticketNotchRight,
                {
                  width: scaleWidth(12),
                  height: scaleWidth(12),
                  borderRadius: scaleWidth(6),
                  right: -scaleWidth(7),
                },
              ]}
            />

            {/* Confetti sparkle burst emanating smoothly from the check seal inside bounds */}
            {showBurst && (
              <View pointerEvents="none" style={styles.confettiStage}>
                {CELEBRATION_CONFETTI.map((sp, i) => (
                  <Animated.View
                    key={`cf_${i}`}
                    style={[
                      styles.confettiPiece,
                      {
                        opacity: confettiProgressAnim.interpolate({
                          inputRange: [0, 0.25, 0.8, 1],
                          outputRange: [0, 1, 0.7, 0],
                        }),
                        transform: [
                          {
                            translateX: confettiProgressAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [14, sp.dx],
                            }),
                          },
                          {
                            translateY: confettiProgressAnim.interpolate({
                              inputRange: [0, 1],
                              outputRange: [12, sp.dy],
                            }),
                          },
                          {
                            scale: confettiProgressAnim.interpolate({
                              inputRange: [0, 0.35, 1],
                              outputRange: [0.3, 1.15, 0.3],
                            }),
                          },
                          { rotate: sp.rot },
                        ],
                      },
                    ]}
                  >
                    <Ionicons
                      name={i % 2 === 0 ? 'sparkles' : 'star'}
                      size={scaleFont(sp.size)}
                      color={sp.color}
                    />
                  </Animated.View>
                ))}
              </View>
            )}

            {/* Top Row: Animated Check Seal + Code + APPLIED Pill + Remove */}
            <View style={styles.appliedTopRow}>
              <View style={styles.appliedIdentityGroup}>
                <View style={styles.sealWrapper}>
                  {showBurst && (
                    <Animated.View
                      pointerEvents="none"
                      style={[
                        styles.sealRipple,
                        {
                          width: scaleWidth(28),
                          height: scaleWidth(28),
                          borderRadius: scaleWidth(14),
                          opacity: rippleProgressAnim.interpolate({
                            inputRange: [0, 0.3, 1],
                            outputRange: [0.75, 0.45, 0],
                          }),
                          transform: [
                            {
                              scale: rippleProgressAnim.interpolate({
                                inputRange: [0, 1],
                                outputRange: [0.7, 1.95],
                              }),
                            },
                          ],
                        },
                      ]}
                    />
                  )}
                  <Animated.View
                    style={[
                      styles.sealBadge,
                      {
                        width: scaleWidth(28),
                        height: scaleWidth(28),
                        borderRadius: scaleWidth(14),
                        transform: [{ scale: sealScaleAnim }],
                      },
                    ]}
                  >
                    <Ionicons name="checkmark" size={scaleFont(16)} color="#FFFFFF" />
                  </Animated.View>
                </View>

                <View style={{ marginLeft: scaleWidth(9), flexShrink: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: scaleWidth(6) }}>
                    <Text style={[styles.appliedCodeText, { fontSize: scaleFont(14) }]}>
                      {appliedCoupon.code}
                    </Text>
                    <View
                      style={[
                        styles.appliedTagPill,
                        {
                          borderRadius: scaleWidth(6),
                          paddingHorizontal: scaleWidth(6),
                          paddingVertical: scaleHeight(2),
                        },
                      ]}
                    >
                      <Text style={[styles.appliedTagText, { fontSize: scaleFont(9.5) }]}>
                        {rev.couponAppliedBadge}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>

              <TouchableOpacity
                onPress={handleRemove}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Text style={[styles.removeText, { fontSize: scaleFont(12.5) }]}>
                  {rev.removeBtn}
                </Text>
              </TouchableOpacity>
            </View>

            {/* Rich Dynamic Savings Highlight Banner */}
            <View
              style={[
                styles.savingsBanner,
                {
                  marginTop: scaleHeight(9),
                  paddingVertical: scaleHeight(8),
                  paddingHorizontal: scaleWidth(10),
                  borderRadius: scaleWidth(9),
                },
              ]}
            >
              <Ionicons name="sparkles" size={scaleFont(15)} color="#D97706" style={{ marginRight: scaleWidth(7) }} />
              <View style={{ flex: 1 }}>
                <Text style={[styles.savingsHeadline, { fontSize: scaleFont(13) }]}>
                  {appliedCoupon.discountAmount > 0
                    ? `${rev.couponYouSavedPrefix} ₹${Math.round(appliedCoupon.discountAmount).toLocaleString('en-IN')}!`
                    : buildCouponBenefitLabel(appliedCoupon, rev)}
                </Text>
                <Text style={[styles.savingsSubline, { fontSize: scaleFont(11), marginTop: 2 }]}>
                  {appliedCoupon.discountAmount > 0 &&
                  (appliedCoupon.freeShipping ||
                    (Array.isArray(appliedCoupon.freeItems) && appliedCoupon.freeItems.length > 0))
                    ? buildCouponBenefitLabel(appliedCoupon, rev)
                    : rev.couponCelebrationSub}
                </Text>
              </View>
            </View>
          </Animated.View>
        ) : (
          <View style={styles.inputRow}>
            <TextInput
              value={couponInput}
              onChangeText={(txt) => {
                setCouponInput(txt.toUpperCase());
                setCouponError(null);
              }}
              onFocus={() => onInputFocus?.(cardRef)}
              placeholder={rev.couponPlaceholder}
              placeholderTextColor="#9CA3AF"
              autoCapitalize="characters"
              returnKeyType="done"
              onSubmitEditing={() => validateAndApplyCode(couponInput, false)}
              style={[
                styles.inputBox,
                {
                  height: scaleHeight(42),
                  paddingHorizontal: scaleWidth(12),
                  borderRadius: scaleWidth(10),
                  fontSize: scaleFont(13.5),
                },
              ]}
            />
            <TouchableOpacity
              activeOpacity={0.85}
              disabled={couponLoading}
              onPress={() => validateAndApplyCode(couponInput, false)}
              style={[
                styles.applyBtn,
                {
                  height: scaleHeight(42),
                  paddingHorizontal: scaleWidth(16),
                  borderRadius: scaleWidth(10),
                  marginLeft: scaleWidth(8),
                },
              ]}
            >
              {couponLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={[styles.applyBtnText, { fontSize: scaleFont(13) }]}>
                  {rev.applyBtn}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}

        {couponError ? (
          <Text style={[styles.errorText, { fontSize: scaleFont(12), marginTop: scaleHeight(6) }]}>
            {couponError}
          </Text>
        ) : null}
      </View>

      {/* Available Coupons Bottom Sheet Modal */}
      <KeyboardAwareModal
        visible={modalVisible}
        variant="sheet"
        maxHeightRatio={0.78}
        onBackdropPress={() => setModalVisible(false)}
        onRequestClose={() => setModalVisible(false)}
      >
        {({ maxCardHeight }) => (
          <View
            style={[
              styles.modalSheet,
              {
                maxHeight: maxCardHeight,
                borderTopLeftRadius: scaleWidth(20),
                borderTopRightRadius: scaleWidth(20),
              },
            ]}
          >
        <View
          style={[
            styles.modalHeader,
            {
              paddingHorizontal: scaleWidth(16),
              paddingVertical: scaleHeight(14),
            },
          ]}
        >
          <View style={styles.titleRow}>
            <Ionicons name="ticket" size={scaleFont(19)} color={colors.primary} />
            <Text style={[styles.modalTitle, { fontSize: scaleFont(16), marginLeft: scaleWidth(8) }]}>
              {rev.availableCouponsTitle}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setModalVisible(false)}
            style={styles.modalCloseBtn}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="close" size={scaleFont(20)} color="#3A2E2C" />
          </TouchableOpacity>
        </View>

        {modalError ? (
          <View
            style={[
              styles.modalErrBanner,
              { marginHorizontal: scaleWidth(16), marginBottom: scaleHeight(10), padding: scaleWidth(10), borderRadius: scaleWidth(10) },
            ]}
          >
            <Ionicons name="alert-circle" size={scaleFont(16)} color="#B91C1C" />
            <Text style={[styles.modalErrText, { fontSize: scaleFont(12), marginLeft: scaleWidth(6) }]}>
              {modalError}
            </Text>
          </View>
        ) : null}

        {loadingCoupons ? (
          <CouponListSkeleton />
        ) : availableCoupons.length === 0 ? (
          <View style={{ paddingVertical: scaleHeight(34), paddingHorizontal: scaleWidth(20), alignItems: 'center' }}>
            <Ionicons name="pricetag-outline" size={scaleFont(34)} color="#C2B5A7" />
            <Text style={[styles.emptyCouponsText, { fontSize: scaleFont(13.5), marginTop: scaleHeight(10) }]}>
              {rev.availableCouponsEmpty}
            </Text>
          </View>
        ) : (
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{
              paddingHorizontal: scaleWidth(16),
              paddingBottom: scaleHeight(22),
              gap: scaleHeight(10),
            }}
          >
            {availableCoupons.map((cp) => {
              const isApplied = appliedCoupon?.valid && appliedCoupon.code === cp.code;
              const isBusy = applyingCodeInModal === cp.code;
              const expiry = formatExpiry(cp.validTo);

              return (
                <View
                  key={cp._id || cp.code}
                  style={[
                    styles.couponItemCard,
                    {
                      padding: scaleWidth(12),
                      borderRadius: scaleWidth(12),
                    },
                    isApplied && styles.couponItemCardApplied,
                  ]}
                >
                  <View style={styles.couponItemTopRow}>
                    <View
                      style={[
                        styles.codeBadge,
                        {
                          paddingHorizontal: scaleWidth(10),
                          paddingVertical: scaleHeight(4),
                          borderRadius: scaleWidth(8),
                        },
                      ]}
                    >
                      <Text style={[styles.codeBadgeText, { fontSize: scaleFont(13) }]}>
                        {cp.code}
                      </Text>
                    </View>

                    <TouchableOpacity
                      activeOpacity={0.8}
                      disabled={Boolean(applyingCodeInModal)}
                      onPress={() => validateAndApplyCode(cp.code, true)}
                      style={[
                        styles.couponApplyChip,
                        {
                          paddingHorizontal: scaleWidth(12),
                          paddingVertical: scaleHeight(5),
                          borderRadius: scaleWidth(8),
                        },
                        isApplied && styles.couponApplyChipActive,
                      ]}
                    >
                      {isBusy ? (
                        <ActivityIndicator size="small" color={colors.primary} />
                      ) : (
                        <Text
                          style={[
                            styles.couponApplyChipText,
                            { fontSize: scaleFont(12) },
                            isApplied && { color: '#15803D' },
                          ]}
                        >
                          {isApplied ? `✓ ${rev.couponApplied}` : rev.couponTapToApply}
                        </Text>
                      )}
                    </TouchableOpacity>
                  </View>

                  <Text style={[styles.couponOfferHeadline, { fontSize: scaleFont(14), marginTop: scaleHeight(7) }]}>
                    {formatCouponOfferHeadline(cp, rev)}
                  </Text>

                  <View style={[styles.metaRow, { marginTop: scaleHeight(6) }]}>
                    {cp.minOrderValue && cp.minOrderValue > 0 ? (
                      <View style={styles.metaChip}>
                        <Text style={[styles.metaChipText, { fontSize: scaleFont(10.5) }]}>
                          {rev.couponMinOrderPrefix}: ₹{cp.minOrderValue}
                        </Text>
                      </View>
                    ) : null}
                    {cp.userEligibility === 'first_order' ? (
                      <View style={styles.metaChip}>
                        <Text style={[styles.metaChipText, { fontSize: scaleFont(10.5) }]}>
                          {rev.couponFirstOrderTag}
                        </Text>
                      </View>
                    ) : null}
                    {expiry ? (
                      <View style={styles.metaChip}>
                        <Text style={[styles.metaChipText, { fontSize: scaleFont(10.5) }]}>
                          {rev.couponValidTillPrefix}: {expiry}
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        )}
          </View>
        )}
      </KeyboardAwareModal>
    </>
  );
};

const styles = StyleSheet.create({
  cardBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBE2D8',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
  },
  sectionLabel: {
    color: '#2C211F',
    fontFamily: typography.sansBold,
  },
  browseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5EF',
    borderWidth: 1,
    borderColor: '#F3D2BE',
    flexShrink: 0,
  },
  browseBtnText: {
    color: colors.primary,
    fontFamily: typography.sansBold,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputBox: {
    flex: 1,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#DFD6CC',
    color: '#221816',
    fontFamily: typography.sansMedium,
  },
  applyBtn: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyBtnText: {
    color: '#FFFFFF',
    fontFamily: typography.sansBold,
  },
  appliedTicket: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#F3FBF6',
    borderWidth: 1.2,
    borderColor: '#86EFAC',
  },
  ticketNotchLeft: {
    position: 'absolute',
    top: '50%',
    marginTop: -6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  ticketNotchRight: {
    position: 'absolute',
    top: '50%',
    marginTop: -6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  appliedTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appliedIdentityGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  sealWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sealRipple: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: '#E5A93C',
    backgroundColor: 'rgba(229, 169, 60, 0.22)',
  },
  sealBadge: {
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#BBF7D0',
  },
  appliedCodeText: {
    color: '#064E3B',
    fontFamily: typography.sansBold,
    letterSpacing: 0.6,
  },
  appliedTagPill: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  appliedTagText: {
    color: '#15803D',
    fontFamily: typography.sansBold,
    letterSpacing: 0.5,
  },
  savingsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D1FAE5',
  },
  savingsHeadline: {
    color: '#14532D',
    fontFamily: typography.sansBold,
  },
  savingsSubline: {
    color: '#4B5563',
    fontFamily: typography.sansMedium,
  },
  removeText: {
    color: '#B91C1C',
    fontFamily: typography.sansBold,
    paddingHorizontal: 6,
  },
  errorText: {
    color: '#DC2626',
    fontFamily: typography.sansMedium,
  },
  confettiStage: {
    position: 'absolute',
    top: 12,
    left: 12,
    width: 240,
    height: 60,
    zIndex: 10,
  },
  confettiPiece: {
    position: 'absolute',
    top: 8,
    left: 8,
  },
  modalSheet: {
    backgroundColor: '#FCFAF7',
    width: '100%',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#EFE6DC',
  },
  modalTitle: {
    color: '#221816',
    fontFamily: typography.serifBold,
  },
  modalCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3EEE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalErrBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  modalErrText: {
    flex: 1,
    color: '#B91C1C',
    fontFamily: typography.sansMedium,
  },
  emptyCouponsText: {
    color: '#786B68',
    fontFamily: typography.sansMedium,
    textAlign: 'center',
  },
  couponItemCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE0D5',
  },
  couponItemCardApplied: {
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  couponItemTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  codeBadge: {
    backgroundColor: '#FFF5EF',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.primary,
  },
  codeBadgeText: {
    color: colors.primary,
    fontFamily: typography.sansBold,
    letterSpacing: 0.6,
  },
  couponApplyChip: {
    backgroundColor: '#FDF3EC',
    borderWidth: 1,
    borderColor: '#F1D4C3',
  },
  couponApplyChipActive: {
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
  },
  couponApplyChipText: {
    color: colors.primary,
    fontFamily: typography.sansBold,
  },
  couponOfferHeadline: {
    color: '#221816',
    fontFamily: typography.sansBold,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaChip: {
    backgroundColor: '#F6F1EA',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  metaChipText: {
    color: '#5C4F4C',
    fontFamily: typography.sansMedium,
  },
});

export default CouponCodeBox;
