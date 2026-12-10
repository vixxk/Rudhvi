import React, { useMemo } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
import { Devotee } from '../../../../types/pujaBooking';
import { CouponValidationResult } from '../../../../types/product';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { RitualImage } from '../../PujaBooking/components/PujaDetailsView';
import { SavedAddress } from '../../Shop/components/CartView';
import { CouponCodeBox } from '../../common/CouponCodeBox';
import { useKeyboardAwareScroll } from '../../common/useKeyboardAwareScroll';
import { ChadhavaSelectedCartItem } from '../types';
import { ChadhavaStageRibbon } from './ChadhavaStageRibbon';

interface ChadhavaConfirmOfferingViewProps {
  strings: PujaTranslationDictionary;
  currentLanguage?: string;
  chadhavaId?: string;
  chadhavaTitle?: string;
  chadhavaCategory?: string;
  chadhavaImage?: any;
  templeLocation?: string;
  userId?: string;
  selectedItems: ChadhavaSelectedCartItem[];
  devotees: Devotee[];
  contactPhone: string;
  contactEmail: string;
  requiresShipping?: boolean;
  selectedAddress?: SavedAddress | null;
  onEditAddress?: () => void;
  appliedCoupon?: CouponValidationResult | null;
  onApplyCoupon?: (coupon: CouponValidationResult | null) => void;
  isSubmitting: boolean;
  onEditOfferings: () => void;
  onEditSankalp: () => void;
  onBack: () => void;
  onConfirmCheckout: () => void;
}

export const ChadhavaConfirmOfferingView: React.FC<ChadhavaConfirmOfferingViewProps> = ({
  strings,
  currentLanguage = 'English',
  chadhavaId,
  chadhavaTitle = '',
  chadhavaCategory,
  chadhavaImage,
  templeLocation,
  userId,
  selectedItems,
  devotees,
  contactPhone,
  contactEmail,
  requiresShipping = false,
  selectedAddress = null,
  onEditAddress,
  appliedCoupon = null,
  onApplyCoupon,
  isSubmitting,
  onEditOfferings,
  onEditSankalp,
  onBack,
  onConfirmCheckout,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const rev = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);
  const {
    scrollViewRef,
    isKeyboardVisible,
    effectiveKeyboardPadding,
    onRootLayout,
    onScroll,
    keepElementAboveKeyboard,
  } = useKeyboardAwareScroll();

  const offeringsSubtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems]
  );
  const couponDiscount = appliedCoupon?.valid ? Math.round(appliedCoupon.discountAmount || 0) : 0;
  const totalAmount = Math.max(0, offeringsSubtotal - couponDiscount);

  const couponItems = useMemo(
    () => [
      {
        id: String(chadhavaId || selectedItems[0]?.id || 'chadhava'),
        title: chadhavaTitle,
        category: chadhavaCategory,
        price: offeringsSubtotal,
        quantity: 1,
      },
    ],
    [chadhavaId, selectedItems, chadhavaTitle, chadhavaCategory, offeringsSubtotal]
  );

  const filledDevotees = useMemo(
    () => devotees.filter((d) => d.name && d.name.trim().length > 0),
    [devotees]
  );

  const formatCycle = (cycle?: string) => {
    switch (cycle) {
      case 'Weekly':
        return rev.billingWeekly;
      case 'Quarterly':
        return rev.billingQuarterly;
      case 'Yearly':
        return rev.billingYearly;
      default:
        return rev.billingMonthly;
    }
  };

  return (
    <View style={styles.container} onLayout={onRootLayout}>
      <ScrollView
        ref={scrollViewRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: scaleHeight(12),
          paddingBottom: scaleHeight(112) + effectiveKeyboardPadding,
        }}
      >
        {/* Dedicated Chadhava Header */}
        <View style={{ marginBottom: scaleHeight(12) }}>
          <Text style={[styles.mainHeading, { fontSize: scaleFont(22), lineHeight: scaleFont(28) }]}>
            {rev.chadhavaReviewHeading}
          </Text>
          <Text style={[styles.subHeading, { fontSize: scaleFont(12.5), marginTop: scaleHeight(3) }]}>
            {rev.chadhavaReviewSubheading}
          </Text>
        </View>

        <ChadhavaStageRibbon
          currentStage="confirm"
          revStrings={rev}
          onSelectStage={(stage) => {
            if (stage === 'offerings') onEditOfferings();
            else if (stage === 'sankalp') onEditSankalp();
          }}
        />

        {/* Temple Offering Highlight Banner */}
        <View
          style={[
            styles.editorialHeaderCard,
            { borderRadius: scaleWidth(14), padding: scaleWidth(12), marginBottom: scaleHeight(14) },
          ]}
        >
          <RitualImage
            source={chadhavaImage}
            style={{
              width: scaleWidth(62),
              height: scaleWidth(62),
              borderRadius: scaleWidth(10),
              overflow: 'hidden',
            }}
            resizeMode="cover"
            iconSize={scaleFont(20)}
          />
          <View style={{ flex: 1, marginLeft: scaleWidth(12) }}>
            <Text style={[styles.editorialTitle, { fontSize: scaleFont(15) }]} numberOfLines={2}>
              {chadhavaTitle || rev.chadhavaTitle}
            </Text>
            {Boolean(templeLocation) && (
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: scaleHeight(3) }}>
                <Ionicons name="location-outline" size={scaleFont(12)} color="#800000" />
                <Text numberOfLines={1} style={[styles.editorialLoc, { fontSize: scaleFont(11.5), marginLeft: 3 }]}>
                  {templeLocation}
                </Text>
              </View>
            )}
          </View>
        </View>

        {/* Card 1: Chosen Chadhava Offerings */}
        <View
          style={[
            styles.reviewCard,
            { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginBottom: scaleHeight(12) },
          ]}
        >
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <Ionicons name="flower-outline" size={scaleFont(17)} color="#800000" />
              <Text style={[styles.cardHeaderText, { fontSize: scaleFont(15), marginLeft: scaleWidth(7) }]}>
                {rev.chadhavaSelectedOfferingsTitle}
              </Text>
            </View>
            <TouchableOpacity onPress={onEditOfferings} activeOpacity={0.75} style={styles.editBtn}>
              <Ionicons name="create-outline" size={scaleFont(14)} color="#B45309" />
              <Text style={[styles.editBtnText, { fontSize: scaleFont(12), marginLeft: 3 }]}>
                {strings.edit}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ marginTop: scaleHeight(10), gap: scaleHeight(10) }}>
            {selectedItems.map((line) => {
              const isSub = line.purchaseType === 'subscription';
              const lineTotal = line.price * line.quantity;
              return (
                <View key={`${line.id}-${line.purchaseType}`} style={styles.offeringLineRow}>
                  <RitualImage
                    source={line.image || chadhavaImage}
                    style={{
                      width: scaleWidth(42),
                      height: scaleWidth(42),
                      borderRadius: scaleWidth(8),
                      overflow: 'hidden',
                    }}
                    resizeMode="cover"
                    iconSize={scaleFont(15)}
                  />
                  <View style={{ flex: 1, marginLeft: scaleWidth(10), marginRight: scaleWidth(8) }}>
                    <Text style={[styles.lineTitle, { fontSize: scaleFont(13) }]} numberOfLines={2}>
                      {line.name} × {line.quantity}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 3 }}>
                      <View
                        style={[
                          styles.planBadge,
                          isSub ? styles.planBadgeSub : styles.planBadgeOneTime,
                        ]}
                      >
                        <Text
                          style={[
                            styles.planBadgeText,
                            { fontSize: scaleFont(9.5), color: isSub ? '#B45309' : '#800000' },
                          ]}
                        >
                          {isSub
                            ? `${rev.chadhavaSubscriptionTag} • ${formatCycle(line.billingCycle)}`
                            : rev.chadhavaOneTimeTag}
                        </Text>
                      </View>
                    </View>
                  </View>
                  <Text style={[styles.linePrice, { fontSize: scaleFont(14) }]}>
                    ₹{lineTotal.toLocaleString('en-IN')}
                  </Text>
                </View>
              );
            })}
          </View>
        </View>

        {/* Card 2: Sankalp Devotees & Contact */}
        <View
          style={[
            styles.reviewCard,
            { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginBottom: scaleHeight(12) },
          ]}
        >
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardTitleGroup}>
              <Ionicons name="people-outline" size={scaleFont(17)} color="#800000" />
              <Text style={[styles.cardHeaderText, { fontSize: scaleFont(15), marginLeft: scaleWidth(7) }]}>
                {strings.devoteeDetails}
              </Text>
            </View>
            <TouchableOpacity onPress={onEditSankalp} activeOpacity={0.75} style={styles.editBtn}>
              <Ionicons name="create-outline" size={scaleFont(14)} color="#B45309" />
              <Text style={[styles.editBtnText, { fontSize: scaleFont(12), marginLeft: 3 }]}>
                {strings.edit}
              </Text>
            </TouchableOpacity>
          </View>

          <View style={{ marginTop: scaleHeight(10), gap: scaleHeight(8) }}>
            {filledDevotees.map((dev, idx) => (
              <View key={idx} style={styles.devoteeLineRow}>
                <View style={styles.devoteeIndexCircle}>
                  <Text style={styles.devoteeIndexText}>{idx + 1}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: scaleWidth(8) }}>
                  <Text style={[styles.devoteeNameText, { fontSize: scaleFont(13) }]}>
                    {dev.name} {dev.gender ? `• ${dev.gender}` : ''}
                  </Text>
                  {Boolean(dev.gotra) && (
                    <Text style={[styles.devoteeGotraText, { fontSize: scaleFont(11.5) }]}>
                      {strings.gotra}: {dev.gotra}
                    </Text>
                  )}
                </View>
              </View>
            ))}

            {(Boolean(contactPhone) || Boolean(contactEmail)) && (
              <View style={[styles.contactDividerRow, { paddingTop: scaleHeight(8), marginTop: scaleHeight(4) }]}>
                {Boolean(contactPhone) && (
                  <Text style={[styles.contactLine, { fontSize: scaleFont(12) }]}>
                    📞 {contactPhone}
                  </Text>
                )}
                {Boolean(contactEmail) && (
                  <Text style={[styles.contactLine, { fontSize: scaleFont(12) }]}>
                    ✉️ {contactEmail}
                  </Text>
                )}
              </View>
            )}
          </View>
        </View>

        {/* Card 3: Prasad Delivery Address (when needed) */}
        {requiresShipping && selectedAddress && (
          <View
            style={[
              styles.reviewCard,
              { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginBottom: scaleHeight(12) },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardTitleGroup}>
                <Ionicons name="location-outline" size={scaleFont(17)} color="#800000" />
                <Text style={[styles.cardHeaderText, { fontSize: scaleFont(15), marginLeft: scaleWidth(7) }]}>
                  {strings.deliveryAddressTitle}
                </Text>
              </View>
              <TouchableOpacity
                onPress={onEditAddress || onEditSankalp}
                activeOpacity={0.75}
                style={styles.editBtn}
              >
                <Ionicons name="create-outline" size={scaleFont(14)} color="#B45309" />
                <Text style={[styles.editBtnText, { fontSize: scaleFont(12), marginLeft: 3 }]}>
                  {strings.changeAddress}
                </Text>
              </TouchableOpacity>
            </View>
            <Text style={[styles.addressBody, { fontSize: scaleFont(12.5), marginTop: scaleHeight(8) }]}>
              {[
                selectedAddress.fullName || filledDevotees[0]?.name,
                selectedAddress.addressLine1,
                selectedAddress.addressLine2,
                selectedAddress.city,
                `${selectedAddress.state} - ${selectedAddress.pincode}`,
              ]
                .filter(Boolean)
                .join(', ')}
            </Text>
          </View>
        )}

        {/* Coupon Code Card */}
        <CouponCodeBox
          contextType="chadhava"
          items={couponItems}
          subtotal={offeringsSubtotal}
          shippingFee={0}
          userId={userId}
          userPhone={contactPhone}
          appliedCoupon={appliedCoupon}
          onApplyCoupon={(c) => onApplyCoupon?.(c)}
          rev={rev}
          onInputFocus={keepElementAboveKeyboard}
          containerStyle={[
            styles.reviewCard,
            { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginBottom: scaleHeight(12) },
          ]}
        />

        {/* Total Offering Payable Card */}
        <View
          style={[
            styles.totalCard,
            { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginBottom: scaleHeight(12) },
          ]}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.totalLabel, { fontSize: scaleFont(15) }]}>
              {rev.chadhavaTotalOfferingLabel}
            </Text>
            <Text style={[styles.totalBreakdown, { fontSize: scaleFont(11.5), marginTop: 3 }]}>
              ₹{offeringsSubtotal.toLocaleString('en-IN')}
              {couponDiscount > 0 ? ` − ₹${couponDiscount.toLocaleString('en-IN')} (${appliedCoupon?.code})` : ''}
            </Text>
          </View>
          <Text style={[styles.totalAmountText, { fontSize: scaleFont(24) }]}>
            ₹{totalAmount.toLocaleString('en-IN')}
          </Text>
        </View>

        <View style={[styles.trustNoteRow, { marginBottom: scaleHeight(20) }]}>
          <Ionicons name="shield-checkmark-outline" size={scaleFont(15)} color="#800000" />
          <Text style={[styles.trustNoteText, { fontSize: scaleFont(11), marginLeft: scaleWidth(6) }]}>
            {strings.pleaseReviewBeforeCheckout}
          </Text>
        </View>
      </ScrollView>

      {/* Sticky Bottom Checkout Footer */}
      {!isKeyboardVisible && (
        <View
          style={[
            styles.bottomBar,
            {
              paddingHorizontal: horizontalPadding,
              paddingTop: scaleHeight(10),
              paddingBottom: Math.max(insets.bottom, scaleHeight(12)) + scaleHeight(4),
            },
          ]}
        >
          <TouchableOpacity
            style={[styles.backBtn, { height: scaleHeight(44), borderRadius: scaleWidth(10), paddingHorizontal: scaleWidth(16) }]}
            onPress={onBack}
            activeOpacity={0.75}
          >
            <Text style={[styles.backBtnText, { fontSize: scaleFont(13) }]}>← {strings.back}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.checkoutBtn,
              { height: scaleHeight(46), borderRadius: scaleWidth(10), paddingHorizontal: scaleWidth(18) },
              isSubmitting && { opacity: 0.78 },
            ]}
            onPress={onConfirmCheckout}
            disabled={isSubmitting}
            activeOpacity={0.88}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={[styles.checkoutBtnText, { fontSize: scaleFont(13.5) }]}>
                {rev.chadhavaConfirmAndOfferBtn} →
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FCFAF7' },
  mainHeading: { fontFamily: typography.serifBold, color: '#800000' },
  subHeading: { fontFamily: typography.sansRegular, color: '#5A4A3A' },
  editorialHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#E8DCB8',
  },
  editorialTitle: { fontFamily: typography.serifBold, color: '#800000' },
  editorialLoc: { color: '#5A4A3A', fontWeight: '500', flex: 1 },
  reviewCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE0D0',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  cardHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardTitleGroup: { flexDirection: 'row', alignItems: 'center', flex: 1 },
  cardHeaderText: { fontWeight: '700', color: '#1F2937' },
  editBtn: { flexDirection: 'row', alignItems: 'center' },
  editBtnText: { fontWeight: '700', color: '#B45309' },
  offeringLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F5EFE5',
  },
  lineTitle: { fontWeight: '700', color: '#1F2937' },
  planBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
  },
  planBadgeSub: { backgroundColor: '#FAF5EA', borderColor: '#E8DCB8' },
  planBadgeOneTime: { backgroundColor: '#FFF5F5', borderColor: '#FECACA' },
  planBadgeText: { fontWeight: '700' },
  linePrice: { fontWeight: '800', color: '#800000', fontVariant: ['tabular-nums'] },
  devoteeLineRow: { flexDirection: 'row', alignItems: 'center' },
  devoteeIndexCircle: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#FECACA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  devoteeIndexText: { fontSize: 11, fontWeight: '800', color: '#800000' },
  devoteeNameText: { fontWeight: '700', color: '#1F2937' },
  devoteeGotraText: { color: '#6B7280', marginTop: 1 },
  contactDividerRow: { borderTopWidth: 1, borderTopColor: '#F3ECE0', gap: 4 },
  contactLine: { color: '#4B5563', fontWeight: '500' },
  addressBody: { color: '#4B5563', lineHeight: 18 },
  totalCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF5EA',
    borderWidth: 1.2,
    borderColor: '#D99426',
  },
  totalLabel: { fontFamily: typography.serifBold, color: '#800000' },
  totalBreakdown: { color: '#374151', fontWeight: '600' },
  totalAmountText: { fontWeight: '800', color: '#800000', fontVariant: ['tabular-nums'] },
  trustNoteRow: { flexDirection: 'row', alignItems: 'center' },
  trustNoteText: { color: '#6B7280', flex: 1 },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EAE0D0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    elevation: 8,
  },
  backBtn: {
    borderWidth: 1,
    borderColor: '#E2D8C8',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: { fontWeight: '600', color: '#4B5563' },
  checkoutBtn: {
    flex: 1,
    marginLeft: 10,
    backgroundColor: '#8B0D18',
    borderWidth: 1,
    borderColor: '#D99426',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkoutBtnText: { fontWeight: '700', color: '#FFFFFF' },
});

