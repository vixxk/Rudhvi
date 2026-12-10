import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import {
  Devotee,
  OptionalSeva,
  PujaPackage,
  SelectedChadhavaPackageItem,
} from '../../../../types/pujaBooking';
import { CouponValidationResult } from '../../../../types/product';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { PujaBookingStepper } from './PujaBookingStepper';
import { RitualImage } from './PujaDetailsView';
import { SavedAddress } from '../../Shop/components/CartView';
import { CouponCodeBox } from '../../common/CouponCodeBox';
import { useKeyboardAwareScroll } from '../../common/useKeyboardAwareScroll';

interface ConfirmBookingViewProps {
  strings: PujaTranslationDictionary;
  moduleType?: 'puja' | 'chadhava';
  pujaId?: string;
  pujaTitle?: string;
  pujaCategory?: string;
  pujaImage?: any;
  userId?: string;
  currentLanguage?: string;
  selectedPackage: PujaPackage | null;
  selectedChadhavaItems?: SelectedChadhavaPackageItem[];
  devotees: Devotee[];
  contactPhone: string;
  contactEmail: string;
  selectedSevas: OptionalSeva[];
  comboDiscountAmount?: number;
  requiresShipping?: boolean;
  selectedAddress?: SavedAddress | null;
  onEditAddress?: () => void;
  appliedCoupon?: CouponValidationResult | null;
  onApplyCoupon?: (coupon: CouponValidationResult | null) => void;
  isSubmitting: boolean;
  onEditPackage: () => void;
  onEditDevotees: () => void;
  onEditSevas: () => void;
  onBack: () => void;
  onConfirmCheckout: () => void;
}

export const ConfirmBookingView: React.FC<ConfirmBookingViewProps> = ({
  strings,
  moduleType = 'puja',
  pujaId,
  pujaTitle = '',
  pujaCategory,
  pujaImage,
  userId,
  currentLanguage = 'English',
  selectedPackage,
  selectedChadhavaItems = [],
  devotees,
  contactPhone,
  contactEmail,
  selectedSevas,
  comboDiscountAmount = 0,
  requiresShipping = false,
  selectedAddress = null,
  onEditAddress,
  appliedCoupon = null,
  onApplyCoupon,
  isSubmitting,
  onEditPackage,
  onEditDevotees,
  onEditSevas,
  onBack,
  onConfirmCheckout,
}) => {
  const isChadhava = moduleType === 'chadhava';
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const rev = getRevisionTranslation(currentLanguage);
  const {
    scrollViewRef,
    isKeyboardVisible,
    effectiveKeyboardPadding,
    onRootLayout,
    onScroll,
    keepElementAboveKeyboard,
  } = useKeyboardAwareScroll();

  const packageSubtotal =
    isChadhava && selectedChadhavaItems.length > 0
      ? selectedChadhavaItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
      : selectedPackage?.price || 0;
  const regularSevaPrice = selectedSevas.reduce((acc, s) => acc + s.price, 0);
  const effectiveComboDiscount = Math.min(regularSevaPrice, Math.max(0, comboDiscountAmount || 0));
  const totalSevaPrice = Math.max(0, regularSevaPrice - effectiveComboDiscount);
  const grossTotal = packageSubtotal + totalSevaPrice;
  const couponDiscount = appliedCoupon?.valid ? Math.round(appliedCoupon.discountAmount || 0) : 0;
  const totalAmount = Math.max(0, grossTotal - couponDiscount);

  const couponItems = useMemo(
    () => [
      {
        id: String(pujaId || selectedPackage?.id || 'offering'),
        title: pujaTitle,
        category: pujaCategory,
        price: grossTotal,
        quantity: 1,
      },
    ],
    [pujaId, selectedPackage?.id, pujaTitle, pujaCategory, grossTotal]
  );

  return (
    <View style={styles.container} onLayout={onRootLayout}>
      <ScrollView
        ref={scrollViewRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: scaleHeight(110) + effectiveKeyboardPadding,
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <View style={{ marginTop: scaleHeight(12), marginBottom: scaleHeight(10) }}>
          <Text style={[styles.sectionOverline, { fontSize: scaleFont(11) }]}>
            {strings.sacredPujaBooking}
          </Text>
          <Text style={[styles.mainHeading, { fontSize: scaleFont(23), marginVertical: scaleHeight(2) }]}>
            {strings.confirmYourBooking}
          </Text>
          <Text style={[styles.subHeading, { fontSize: scaleFont(13) }]}>
            {strings.reviewPujaDetails}
          </Text>
        </View>

        {/* Selected Package Summary Card */}
        <View style={[styles.summaryCard, { borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) }]}>
          <RitualImage
            source={pujaImage}
            style={[styles.summaryImage, { width: scaleWidth(74), height: scaleHeight(54), borderRadius: scaleWidth(8) }]}
            resizeMode="cover"
          />
          <View style={[styles.summaryTextGroup, { marginLeft: scaleWidth(12) }]}>
            <Text style={[styles.summaryPujaTitle, { fontSize: scaleFont(14) }]}>
              {pujaTitle}
            </Text>
            <Text style={[styles.summaryPackageTag, { fontSize: scaleFont(10), marginTop: scaleHeight(2) }]}>
              {strings.selectedPackageLabel}
            </Text>
            <Text style={[styles.summaryPackageName, { fontSize: scaleFont(12) }]}>
              {isChadhava && selectedChadhavaItems.length > 0
                ? `${selectedChadhavaItems.reduce((s, i) => s + i.quantity, 0)} item(s)`
                : selectedPackage
                ? `${selectedPackage.name} • ${selectedPackage.devoteeLabel}`
                : '—'}
            </Text>
          </View>
          <Text style={[styles.summaryPrice, { fontSize: scaleFont(18) }]}>
            ₹{packageSubtotal.toLocaleString('en-IN')}
          </Text>
        </View>

        {/* Stepper (1 Package — 2 Sankalp — 3 Payment) */}
        <PujaBookingStepper
          currentStep="payment"
          strings={strings}
          onStepPress={(step) => {
            if (step === 'package') onEditPackage();
            else if (step === 'sankalp') onEditDevotees();
          }}
          style={{ marginBottom: scaleHeight(16) }}
        />

        {/* Review Section 1: Puja Package */}
        <View style={[styles.reviewCard, { borderRadius: scaleWidth(12), padding: scaleWidth(14), marginBottom: scaleHeight(12) }]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderTitle}>
              <Text style={[styles.cardHeaderIcon, { fontSize: scaleFont(16) }]}>🎁</Text>
              <Text style={[styles.cardHeaderText, { fontSize: scaleFont(15), marginLeft: scaleWidth(8) }]}>
                {strings.pujaPackage}
              </Text>
            </View>
            <TouchableOpacity onPress={onEditPackage} activeOpacity={0.7} style={styles.editRow}>
              <Text style={[styles.editIcon, { fontSize: scaleFont(13) }]}>✎</Text>
              <Text style={[styles.editText, { fontSize: scaleFont(12), marginLeft: scaleWidth(4) }]}>
                {strings.edit}
              </Text>
            </TouchableOpacity>
          </View>
          {isChadhava && selectedChadhavaItems.length > 0 ? (
            <View style={{ marginTop: scaleHeight(8), gap: scaleHeight(6) }}>
              {selectedChadhavaItems.map((line) => (
                <View key={`${line.id}-${line.purchaseType}`} style={styles.cardContentRow}>
                  <Text style={[styles.itemMainLabel, { fontSize: scaleFont(13), flex: 1 }]}>
                    {line.name} × {line.quantity} ({line.purchaseType === 'subscription' ? `${line.billingCycle || 'Monthly'} Sub` : 'One-time'})
                  </Text>
                  <Text style={[styles.itemPrice, { fontSize: scaleFont(15) }]}>
                    ₹{(line.price * line.quantity).toLocaleString('en-IN')}
                  </Text>
                </View>
              ))}
            </View>
          ) : (
            <View style={[styles.cardContentRow, { marginTop: scaleHeight(8) }]}>
              <Text style={[styles.itemMainLabel, { fontSize: scaleFont(13) }]}>
                {selectedPackage ? `${selectedPackage.name} • ${selectedPackage.devoteeLabel}` : '—'}
              </Text>
              <Text style={[styles.itemPrice, { fontSize: scaleFont(16) }]}>
                ₹{(selectedPackage?.price || 0).toLocaleString('en-IN')}
              </Text>
            </View>
          )}
        </View>

        {/* Review Section 2: Devotee Details */}
        <View style={[styles.reviewCard, { borderRadius: scaleWidth(12), padding: scaleWidth(14), marginBottom: scaleHeight(12) }]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderTitle}>
              <Text style={[styles.cardHeaderIcon, { fontSize: scaleFont(16) }]}>👤</Text>
              <Text style={[styles.cardHeaderText, { fontSize: scaleFont(15), marginLeft: scaleWidth(8) }]}>
                {strings.devoteeDetails}
              </Text>
            </View>
            <TouchableOpacity onPress={onEditDevotees} activeOpacity={0.7} style={styles.editRow}>
              <Text style={[styles.editIcon, { fontSize: scaleFont(13) }]}>✎</Text>
              <Text style={[styles.editText, { fontSize: scaleFont(12), marginLeft: scaleWidth(4) }]}>
                {strings.edit}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={{ marginTop: scaleHeight(8) }}>
            {devotees.map((dev, idx) => (
              <View key={idx} style={{ marginBottom: scaleHeight(6) }}>
                <View style={styles.devoteeLineRow}>
                  <Text style={[styles.devoteeIndexLabel, { fontSize: scaleFont(12) }]}>
                    {strings.devoteeNumber} {idx + 1}
                  </Text>
                  <Text style={[styles.devoteeNameText, { fontSize: scaleFont(13), marginLeft: scaleWidth(12) }]}>
                    {dev.name || `Devotee ${idx + 1}`} {dev.gender ? `(${dev.gender})` : ''}
                  </Text>
                </View>
                <Text style={[styles.gotraSubText, { fontSize: scaleFont(12), marginLeft: scaleWidth(68) }]}>
                  {strings.gotra}: {dev.gotra ? dev.gotra : strings.notSpecified}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* Review Section 3: Contact Details */}
        <View style={[styles.reviewCard, { borderRadius: scaleWidth(12), padding: scaleWidth(14), marginBottom: scaleHeight(12) }]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderTitle}>
              <Text style={[styles.cardHeaderIcon, { fontSize: scaleFont(16) }]}>📞</Text>
              <Text style={[styles.cardHeaderText, { fontSize: scaleFont(15), marginLeft: scaleWidth(8) }]}>
                {strings.contactDetails}
              </Text>
            </View>
            <TouchableOpacity onPress={onEditDevotees} activeOpacity={0.7} style={styles.editRow}>
              <Text style={[styles.editIcon, { fontSize: scaleFont(13) }]}>✎</Text>
              <Text style={[styles.editText, { fontSize: scaleFont(12), marginLeft: scaleWidth(4) }]}>
                {strings.edit}
              </Text>
            </TouchableOpacity>
          </View>
          <View style={{ marginTop: scaleHeight(8) }}>
            <View style={styles.contactRow}>
              <Text style={[styles.contactLabel, { fontSize: scaleFont(12) }]}>{strings.phone}</Text>
              <Text style={[styles.contactValue, { fontSize: scaleFont(13) }]}>{contactPhone}</Text>
            </View>
            <View style={[styles.contactRow, { marginTop: scaleHeight(4) }]}>
              <Text style={[styles.contactLabel, { fontSize: scaleFont(12) }]}>{strings.email}</Text>
              <Text style={[styles.contactValue, { fontSize: scaleFont(13) }]}>{contactEmail}</Text>
            </View>
          </View>
        </View>

        {/* Review Section: Prasad Delivery Address */}
        {requiresShipping && selectedAddress && (
          <View style={[styles.reviewCard, { borderRadius: scaleWidth(12), padding: scaleWidth(14), marginBottom: scaleHeight(12) }]}>
            <View style={styles.cardHeaderRow}>
              <View style={styles.cardHeaderTitle}>
                <Text style={[styles.cardHeaderIcon, { fontSize: scaleFont(16) }]}>📍</Text>
                <Text style={[styles.cardHeaderText, { fontSize: scaleFont(15), marginLeft: scaleWidth(8) }]}>
                  {strings.deliveryAddressTitle || 'Prasad Delivery Address'}
                </Text>
              </View>
              <TouchableOpacity onPress={onEditAddress || onEditDevotees} activeOpacity={0.7} style={styles.editRow}>
                <Text style={[styles.editIcon, { fontSize: scaleFont(13) }]}>✎</Text>
                <Text style={[styles.editText, { fontSize: scaleFont(12), marginLeft: scaleWidth(4) }]}>
                  {strings.edit}
                </Text>
              </TouchableOpacity>
            </View>
            <View style={{ marginTop: scaleHeight(8) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(4) }}>
                <View
                  style={{
                    backgroundColor: '#800000',
                    paddingHorizontal: scaleWidth(6),
                    paddingVertical: scaleHeight(2),
                    borderRadius: scaleWidth(4),
                  }}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: scaleFont(9.5), fontWeight: '700', textTransform: 'uppercase' }}>
                    {selectedAddress.label || 'Home'}
                  </Text>
                </View>
                <Text style={[styles.devoteeNameText, { fontSize: scaleFont(13), marginLeft: scaleWidth(8), fontWeight: '700' }]}>
                  {selectedAddress.fullName || devotees[0]?.name}
                </Text>
              </View>
              <Text style={{ fontSize: scaleFont(12.5), color: '#475569', lineHeight: scaleFont(17) }}>
                {[selectedAddress.addressLine1, selectedAddress.addressLine2, selectedAddress.city, `${selectedAddress.state} - ${selectedAddress.pincode}`]
                  .filter(Boolean)
                  .join(', ')}
              </Text>
              {(selectedAddress.phoneNumber || contactPhone) ? (
                <Text style={{ fontSize: scaleFont(11.5), color: '#64748B', marginTop: scaleHeight(4) }}>
                  📞 {selectedAddress.phoneNumber || contactPhone}
                </Text>
              ) : null}
            </View>
          </View>
        )}

        {/* Review Section 4: Optional Seva */}
        <View style={[styles.reviewCard, { borderRadius: scaleWidth(12), padding: scaleWidth(14), marginBottom: scaleHeight(16) }]}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.cardHeaderTitle}>
              <Text style={[styles.cardHeaderIcon, { fontSize: scaleFont(16) }]}>🛍</Text>
              <Text style={[styles.cardHeaderText, { fontSize: scaleFont(15), marginLeft: scaleWidth(8) }]}>
                {strings.optionalSeva}
              </Text>
            </View>
            <TouchableOpacity onPress={onEditSevas} activeOpacity={0.7} style={styles.editRow}>
              <Text style={[styles.editIcon, { fontSize: scaleFont(13) }]}>✎</Text>
              <Text style={[styles.editText, { fontSize: scaleFont(12), marginLeft: scaleWidth(4) }]}>
                {strings.edit}
              </Text>
            </TouchableOpacity>
          </View>

          {selectedSevas.length > 0 ? (
            <>
              {selectedSevas.map((seva) => (
                <View key={seva.id} style={[styles.sevaItemRow, { marginTop: scaleHeight(10) }]}>
                  <RitualImage
                    source={seva.image}
                    style={[
                      styles.sevaReviewThumb,
                      { width: scaleWidth(56), height: scaleHeight(42), borderRadius: scaleWidth(8) },
                    ]}
                    resizeMode="cover"
                    iconSize={scaleFont(16)}
                  />
                  <View style={[styles.sevaReviewInfo, { marginLeft: scaleWidth(10) }]}>
                    <Text style={[styles.sevaReviewTitle, { fontSize: scaleFont(13) }]}>{seva.name}</Text>
                    <Text style={[styles.sevaReviewTag, { fontSize: scaleFont(11) }]}>
                      {strings.selectedOffering}
                    </Text>
                  </View>
                  <Text style={[styles.sevaReviewPrice, { fontSize: scaleFont(15) }]}>
                    ₹{seva.price.toLocaleString('en-IN')}
                  </Text>
                </View>
              ))}
              {effectiveComboDiscount > 0 && (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginTop: scaleHeight(10),
                    paddingTop: scaleHeight(8),
                    borderTopWidth: 1,
                    borderTopColor: '#F3EFE6',
                  }}
                >
                  <Text style={{ fontSize: scaleFont(12.5), fontWeight: '700', color: '#15803D' }}>
                    {rev.comboDiscountLabel}
                  </Text>
                  <Text style={{ fontSize: scaleFont(13.5), fontWeight: '800', color: '#15803D' }}>
                    -₹{effectiveComboDiscount.toLocaleString('en-IN')}
                  </Text>
                </View>
              )}
            </>
          ) : (
            <Text style={[styles.contactValue, { fontSize: scaleFont(12.5), marginTop: scaleHeight(8), color: '#888888', fontStyle: 'italic' }]}>
              {strings.noSevaSelected || 'No optional seva selected'}
            </Text>
          )}
        </View>

        {/* Coupon Code Card */}
        <CouponCodeBox
          contextType={isChadhava ? 'chadhava' : 'puja'}
          items={couponItems}
          subtotal={grossTotal}
          shippingFee={0}
          userId={userId}
          userPhone={contactPhone}
          appliedCoupon={appliedCoupon}
          onApplyCoupon={(c) => onApplyCoupon?.(c)}
          rev={rev}
          onInputFocus={keepElementAboveKeyboard}
          containerStyle={[
            styles.reviewCard,
            { borderRadius: scaleWidth(12), padding: scaleWidth(14), marginBottom: scaleHeight(12) },
          ]}
        />

        {/* Total Payable Box */}
        <View style={[styles.totalPayableCard, { borderRadius: scaleWidth(10), padding: scaleWidth(14), marginBottom: scaleHeight(12) }]}>
          <View style={styles.totalPayableLeft}>
            <View style={styles.totalPayableIconRow}>
              <View style={[styles.coinCircle, { width: scaleWidth(26), height: scaleWidth(26), borderRadius: scaleWidth(13) }]}>
                <Text style={{ fontSize: scaleFont(12) }}>🪙</Text>
              </View>
              <Text style={[styles.totalPayableLabel, { fontSize: scaleFont(16), marginLeft: scaleWidth(8) }]}>
                {strings.totalPayable}
              </Text>
            </View>
            <Text style={[styles.totalPayableBreakdown, { fontSize: scaleFont(12), marginTop: scaleHeight(4) }]}>
              ₹{packageSubtotal}
              {regularSevaPrice > 0 ? ` + ₹${regularSevaPrice}` : ''}
              {effectiveComboDiscount > 0 ? ` - ₹${effectiveComboDiscount}` : ''}
              {couponDiscount > 0 ? ` - ₹${couponDiscount} (${appliedCoupon?.code})` : ''}
            </Text>
          </View>

          <Text style={[styles.totalPayableAmount, { fontSize: scaleFont(26) }]}>
            ₹{totalAmount.toLocaleString('en-IN')}
          </Text>
        </View>

        {/* Trust Disclaimer */}
        <View style={[styles.disclaimerRow, { marginBottom: scaleHeight(30) }]}>
          <Text style={[styles.shieldIcon, { fontSize: scaleFont(14) }]}>🛡</Text>
          <Text style={[styles.disclaimerText, { fontSize: scaleFont(11), marginLeft: scaleWidth(6) }]}>
            {strings.pleaseReviewBeforeCheckout}
          </Text>
        </View>
      </ScrollView>

      {/* Sticky Bottom Footer */}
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
            style={[styles.backButton, { height: scaleHeight(44), borderRadius: scaleWidth(8), paddingHorizontal: scaleWidth(16) }]}
            onPress={onBack}
            activeOpacity={0.7}
          >
            <Text style={[styles.backButtonText, { fontSize: scaleFont(13) }]}>← {strings.back}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.checkoutButton,
              { height: scaleHeight(46), borderRadius: scaleWidth(8), paddingHorizontal: scaleWidth(16) },
              isSubmitting && { opacity: 0.8 },
            ]}
            onPress={onConfirmCheckout}
            disabled={isSubmitting}
            activeOpacity={0.88}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <Text style={[styles.checkoutButtonText, { fontSize: scaleFont(13) }]}>
                {strings.confirmAndCheckout}  →
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  scrollContent: {
    paddingBottom: 90,
  },
  sectionOverline: {
    color: '#D48806',
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  mainHeading: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  subHeading: {
    color: '#555E6D',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    padding: 10,
  },
  summaryImage: {
    backgroundColor: '#4A080C',
  },
  summaryTextGroup: {
    flex: 1,
  },
  summaryPujaTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  summaryPackageTag: {
    color: '#8C95A6',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  summaryPackageName: {
    color: '#1E293B',
    fontWeight: '700',
    marginTop: 2,
  },
  summaryPrice: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#800000',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  stepItem: {
    alignItems: 'center',
  },
  stepCircleDone: {
    backgroundColor: '#E59A1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTextDone: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  stepCircleActive: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  stepLabelActive: {
    color: '#8B0D18',
    fontWeight: '700',
  },
  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#E0D6C3',
    marginHorizontal: 12,
    marginBottom: 16,
  },
  stepLineActive: {
    backgroundColor: '#E59A1A',
  },
  stepLabelInactive: {
    color: '#7C818C',
    fontWeight: '500',
  },
  reviewCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE8DC',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#F7F3EB',
    paddingBottom: 6,
  },
  cardHeaderTitle: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardHeaderIcon: {
    color: '#800000',
  },
  cardHeaderText: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  editRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  editIcon: {
    color: '#9E2A2B',
  },
  editText: {
    color: '#9E2A2B',
    fontWeight: '600',
  },
  cardContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  itemMainLabel: {
    color: '#1E293B',
    fontWeight: '600',
  },
  itemPrice: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#800000',
  },
  devoteeLineRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  devoteeIndexLabel: {
    color: '#64748B',
    fontWeight: '500',
    width: 60,
  },
  devoteeNameText: {
    color: '#1E293B',
    fontWeight: '700',
  },
  gotraSubText: {
    color: '#64748B',
    marginTop: 2,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  contactLabel: {
    color: '#64748B',
    width: 60,
  },
  contactValue: {
    color: '#1E293B',
    fontWeight: '600',
  },
  sevaItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sevaReviewThumb: {
    backgroundColor: '#EBE5D8',
    overflow: 'hidden',
  },
  sevaReviewInfo: {
    flex: 1,
  },
  sevaReviewTitle: {
    color: '#1E293B',
    fontWeight: '700',
  },
  sevaReviewTag: {
    color: '#64748B',
    marginTop: 2,
  },
  sevaReviewPrice: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#800000',
  },
  totalPayableCard: {
    backgroundColor: '#7A0E18',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  totalPayableLeft: {
    flex: 1,
  },
  totalPayableIconRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  coinCircle: {
    backgroundColor: '#9A212B',
    alignItems: 'center',
    justifyContent: 'center',
  },
  totalPayableLabel: {
    color: '#FFFFFF',
    fontFamily: 'serif',
    fontWeight: '700',
  },
  totalPayableBreakdown: {
    color: '#F8D3D6',
  },
  totalPayableAmount: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#FFFFFF',
  },
  disclaimerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shieldIcon: {
    color: '#D48806',
  },
  disclaimerText: {
    color: '#64748B',
  },
  bottomBar: {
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
  backButton: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    color: '#1E293B',
    fontWeight: '600',
  },
  checkoutButton: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    marginLeft: 12,
  },
  checkoutButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    textAlign: 'center',
  },
});
