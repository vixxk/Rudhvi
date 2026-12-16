import React from 'react';
import {
  Modal,
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  TouchableWithoutFeedback,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import {
  Devotee,
  OptionalSeva,
  PujaModuleGlobalSettings,
  PujaPackage,
  SelectedChadhavaPackageItem,
} from '../../../../types/pujaBooking';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { SavedAddress } from '../../Shop/components/CartView';
import { RitualImage } from './PujaDetailsView';
import PaymentMethodSelector from '../../../common/PaymentMethodSelector';
import { MobilePaymentMode, PaymentGatewayConfigResponse } from '../../../../api/apiClient';
import { getCompletedDevotees, getLocalizedGenderLabel } from '../../../../utils/pujaDevoteeUtils';

export interface PujaCheckoutConfirmModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  selectedPaymentMode?: MobilePaymentMode;
  onSelectPaymentMode?: (mode: MobilePaymentMode) => void;
  walletBalance?: number;
  paymentConfig?: Partial<PaymentGatewayConfigResponse> | null;
  isSubmitting?: boolean;
  moduleType?: 'puja' | 'chadhava';
  currentLanguage?: string;
  checkoutModalSettings?: PujaModuleGlobalSettings['checkoutModal'];
  pujaTitle?: string;
  templeLocation?: string;
  pujaDate?: string;
  selectedPackage: PujaPackage | null;
  selectedChadhavaItems?: SelectedChadhavaPackageItem[];
  packageSubtotalOverride?: number;
  couponDiscount?: number;
  couponCode?: string;
  devotees: Devotee[];
  selectedSevas: OptionalSeva[];
  comboDiscountAmount?: number;
  contactPhone?: string;
  contactEmail?: string;
  requiresShipping?: boolean;
  selectedAddress?: SavedAddress | null;
  strings: PujaTranslationDictionary;
}

export default function PujaCheckoutConfirmModal({
  visible,
  onClose,
  onConfirm,
  selectedPaymentMode = 'cashfree_gateway',
  onSelectPaymentMode,
  walletBalance = 0,
  paymentConfig,
  isSubmitting = false,
  moduleType = 'puja',
  currentLanguage = 'English',
  checkoutModalSettings,
  pujaTitle = '',
  templeLocation = '',
  pujaDate = '',
  selectedPackage,
  selectedChadhavaItems,
  packageSubtotalOverride,
  couponDiscount = 0,
  couponCode,
  devotees,
  selectedSevas,
  comboDiscountAmount = 0,
  contactPhone,
  contactEmail,
  requiresShipping = false,
  selectedAddress = null,
  strings,
}: PujaCheckoutConfirmModalProps): React.JSX.Element {
  const { scaleWidth, scaleHeight, scaleFont, width } = useResponsive();
  const isChadhava = moduleType === 'chadhava';
  const rev = getRevisionTranslation(currentLanguage);
  const cm = checkoutModalSettings;
  const chadhavaItems = isChadhava ? (selectedChadhavaItems || []) : [];
  const filledDevotees = React.useMemo(() => {
    const completed = getCompletedDevotees(devotees);
    return completed.length > 0 ? completed : (devotees || []).filter((d) => Boolean(d?.name?.trim()));
  }, [devotees]);

  const resolveAdminText = (
    adminVal: string | undefined,
    defaultEn: string,
    localizedVal: string,
    hideIfBlank = false
  ): string => {
    if (adminVal === undefined) return localizedVal;
    const trimmed = adminVal.trim();
    if (!trimmed) return hideIfBlank ? '' : localizedVal;
    if (trimmed === defaultEn) return localizedVal;
    return trimmed;
  };

  const formatReadableDate = (raw?: string): string => {
    const trimmed = String(raw || '').trim();
    if (!trimmed) return '';
    if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
      const parsed = new Date(trimmed);
      if (!Number.isNaN(parsed.getTime())) {
        return parsed.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        });
      }
    }
    return trimmed;
  };

  const headerEmoji =
    cm?.emoji && cm.emoji.trim() && cm.emoji.trim() !== '🔥'
      ? cm.emoji.trim()
      : isChadhava
      ? '🪔'
      : '🔱';
  const badgeIconName = (
    cm?.badgeIcon && cm.badgeIcon.trim() && cm.badgeIcon.trim() !== 'flame'
      ? cm.badgeIcon.trim()
      : isChadhava
      ? 'flower'
      : 'sparkles'
  ) as keyof typeof Ionicons.glyphMap;
  const badgeText = resolveAdminText(
    cm?.badgeText,
    isChadhava ? 'TEMPLE CHADHAVA SEVA' : 'SACRED PUJA BOOKING',
    isChadhava ? rev.checkoutBadgeChadhava : rev.checkoutBadgePuja,
    true
  );
  const modalTitle = resolveAdminText(
    cm?.title,
    isChadhava ? 'Review Your Chadhava' : 'Confirm Sacred Booking',
    isChadhava ? rev.checkoutTitleChadhava : rev.checkoutTitlePuja
  );
  const offeringsIconName = (
    cm?.offeringsIcon && cm.offeringsIcon.trim() && cm.offeringsIcon.trim() !== 'flame-outline'
      ? cm.offeringsIcon.trim()
      : isChadhava
      ? 'flower-outline'
      : 'sparkles-outline'
  ) as keyof typeof Ionicons.glyphMap;
  const offeringsSectionLabel = resolveAdminText(
    cm?.offeringsSectionLabel,
    isChadhava ? 'Chosen Chadhava Offerings' : 'Selected Packages',
    isChadhava ? rev.checkoutOfferingsLabelChadhava : rev.checkoutOfferingsLabelPuja
  );
  const devoteesSectionLabel = resolveAdminText(
    cm?.devoteesSectionLabel,
    'Devotees for Sankalp',
    rev.checkoutDevoteesLabel
  );
  const contactSectionLabel = resolveAdminText(
    cm?.contactSectionLabel,
    'Contact & Confirmation',
    rev.checkoutContactLabel
  );
  const totalBannerLabel = resolveAdminText(
    cm?.totalLabel,
    isChadhava ? 'Total Chadhava Offering' : 'Total Puja Dakshina',
    isChadhava ? rev.checkoutTotalLabelChadhava : rev.checkoutTotalLabelPuja
  );
  const dateLabelPrefix = resolveAdminText(
    cm?.dateLabel,
    isChadhava ? 'Offering Date' : 'Ritual Date',
    isChadhava ? rev.checkoutDateLabelChadhava : rev.checkoutDateLabelPuja
  );
  const trustBannerText = resolveAdminText(
    cm?.trustText,
    '100% Verified Purohits • Sacred Sankalp Chanted Live',
    rev.checkoutTrustText,
    true
  );
  const reviewBtnText = resolveAdminText(cm?.reviewButtonLabel, 'Review', rev.checkoutReviewBtn);
  const confirmBtnText = resolveAdminText(
    cm?.confirmButtonLabel,
    isChadhava ? 'Confirm & Offer Seva' : 'Confirm & Book',
    isChadhava ? rev.checkoutConfirmBtnChadhava : rev.checkoutConfirmBtnPuja
  );
  const readablePujaDate = formatReadableDate(pujaDate);

  const regularSevasPrice = isChadhava ? 0 : (selectedSevas || []).reduce((acc, s) => acc + s.price, 0);
  const netSevasPrice = isChadhava
    ? 0
    : Math.max(0, regularSevasPrice - Math.max(0, comboDiscountAmount || 0));
  const pkgSubtotal =
    packageSubtotalOverride !== undefined
      ? packageSubtotalOverride
      : isChadhava && chadhavaItems.length > 0
      ? chadhavaItems.reduce((sum, item) => sum + item.price * item.quantity, 0)
      : selectedPackage?.price || 0;
  const totalAmount = Math.max(0, pkgSubtotal + netSevasPrice - couponDiscount);
  const dialogWidth = Math.min(width - scaleWidth(32), 430);

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      animationType="fade"
      onRequestClose={isSubmitting ? undefined : onClose}
    >
      <TouchableWithoutFeedback onPress={isSubmitting ? undefined : onClose}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={[styles.dialogCard, { width: dialogWidth, borderRadius: scaleWidth(20), padding: scaleWidth(20) }]}>
              {/* Sacred Symbol Icon & Configurable Header */}
              <View style={styles.headerIconContainer}>
                <View style={[styles.headerIconRing, { width: scaleWidth(56), height: scaleWidth(56), borderRadius: scaleWidth(28) }]}>
                  <Text style={{ fontSize: scaleFont(26) }}>{headerEmoji}</Text>
                </View>
                {Boolean(badgeText) && (
                  <View style={[styles.badgePill, { marginTop: scaleHeight(8) }]}>
                    <Ionicons name={badgeIconName} size={scaleFont(11)} color="#B45309" />
                    <Text style={[styles.badgeText, { fontSize: scaleFont(10), marginLeft: scaleWidth(4) }]}>
                      {badgeText}
                    </Text>
                  </View>
                )}
              </View>

              {/* Title & Subtitle */}
              <Text style={[styles.modalTitle, { fontSize: scaleFont(20), marginTop: scaleHeight(8) }]}>
                {modalTitle}
              </Text>
              <Text style={[styles.modalSubtitle, { fontSize: scaleFont(12.5), marginTop: scaleHeight(2) }]}>
                {[pujaTitle, templeLocation].filter(Boolean).join(' • ')}
              </Text>

              {/* Booking Summary Box */}
              <ScrollView
                style={[styles.scrollSection, { maxHeight: scaleHeight(280), marginTop: scaleHeight(14) }]}
                showsVerticalScrollIndicator={false}
              >
                {/* Package / Offerings Row */}
                {isChadhava && chadhavaItems.length > 0 ? (
                  <View style={[styles.summaryCardBox, { borderRadius: scaleWidth(12), padding: scaleWidth(12), marginBottom: scaleHeight(10) }]}>
                    <View style={styles.sectionHeaderRow}>
                      <Ionicons name={offeringsIconName} size={scaleFont(15)} color="#800000" />
                      <Text style={[styles.sectionHeading, { fontSize: scaleFont(12), marginLeft: scaleWidth(6) }]}>
                        {offeringsSectionLabel} ({chadhavaItems.reduce((s, i) => s + i.quantity, 0)})
                      </Text>
                    </View>
                    {chadhavaItems.map((item) => (
                      <View
                        key={`${item.id}-${item.purchaseType}`}
                        style={[styles.rowBetween, { marginTop: scaleHeight(6) }]}
                      >
                        <View style={{ flex: 1, marginRight: scaleWidth(8) }}>
                          <Text style={[styles.itemTitle, { fontSize: scaleFont(13) }]}>
                            {item.name} × {item.quantity}
                          </Text>
                          <Text style={[styles.itemSub, { fontSize: scaleFont(11), marginTop: scaleHeight(1) }]}>
                            {item.purchaseType === 'subscription' ? rev.chadhavaSubscriptionTag : rev.chadhavaOneTimeTag}
                          </Text>
                        </View>
                        <Text style={[styles.itemPrice, { fontSize: scaleFont(14) }]}>
                          ₹{(item.price * item.quantity).toLocaleString('en-IN')}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={[styles.summaryCardBox, { borderRadius: scaleWidth(12), padding: scaleWidth(12), marginBottom: scaleHeight(10) }]}>
                    <View style={styles.rowBetween}>
                      <View style={{ flex: 1 }}>
                        <Text style={[styles.itemTitle, { fontSize: scaleFont(13.5) }]}>
                          {selectedPackage?.name || '—'}
                        </Text>
                        <Text style={[styles.itemSub, { fontSize: scaleFont(11.5), marginTop: scaleHeight(2) }]}>
                          {selectedPackage?.devoteeLabel || ''}
                        </Text>
                      </View>
                      <Text style={[styles.itemPrice, { fontSize: scaleFont(15) }]}>
                        ₹{(pkgSubtotal || 0).toLocaleString('en-IN')}
                      </Text>
                    </View>
                  </View>
                )}

                {/* Devotees List */}
                <View style={[styles.summaryCardBox, { borderRadius: scaleWidth(12), padding: scaleWidth(12), marginBottom: scaleHeight(10) }]}>
                  <View style={styles.sectionHeaderRow}>
                    <Ionicons name="people-outline" size={scaleFont(15)} color="#800000" />
                    <Text style={[styles.sectionHeading, { fontSize: scaleFont(12), marginLeft: scaleWidth(6) }]}>
                      {devoteesSectionLabel} ({filledDevotees.length})
                    </Text>
                  </View>
                  {filledDevotees.map((dev, idx) => {
                    const genderLabel = getLocalizedGenderLabel(dev.gender, strings);
                    return (
                      <View key={idx} style={[styles.devoteeRow, { marginTop: scaleHeight(6) }]}>
                        <Text style={[styles.devoteeIndex, { fontSize: scaleFont(12) }]}>#{idx + 1}</Text>
                        <View style={{ flex: 1, marginLeft: scaleWidth(8) }}>
                          <Text style={[styles.devoteeName, { fontSize: scaleFont(12.5) }]}>
                            {dev.name} {genderLabel ? `(${genderLabel})` : ''}
                          </Text>
                          {Boolean(dev.gotra) && (
                            <Text style={[styles.gotraText, { fontSize: scaleFont(11) }]}>
                              {strings.gotra}: {dev.gotra}
                            </Text>
                          )}
                        </View>
                      </View>
                    );
                  })}
                </View>

                {/* Optional Sevas if any (Online Puja only) */}
                {!isChadhava && selectedSevas && selectedSevas.length > 0 && (
                  <View style={[styles.summaryCardBox, { borderRadius: scaleWidth(12), padding: scaleWidth(12), marginBottom: scaleHeight(10) }]}>
                    <View style={styles.sectionHeaderRow}>
                      <Ionicons name="gift-outline" size={scaleFont(15)} color="#800000" />
                      <Text style={[styles.sectionHeading, { fontSize: scaleFont(12), marginLeft: scaleWidth(6) }]}>
                        {strings.optionalSeva} ({selectedSevas.length})
                      </Text>
                    </View>
                    {selectedSevas.map((seva) => (
                      <View key={seva.id} style={[styles.rowBetween, { marginTop: scaleHeight(6), alignItems: 'center' }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: scaleWidth(8) }}>
                          <RitualImage
                            source={seva.image}
                            style={{
                              width: scaleWidth(28),
                              height: scaleWidth(28),
                              borderRadius: scaleWidth(6),
                              marginRight: scaleWidth(8),
                              overflow: 'hidden',
                            }}
                            resizeMode="stretch"
                            iconSize={scaleFont(13)}
                          />
                          <Text style={[styles.sevaName, { fontSize: scaleFont(12), flex: 1 }]} numberOfLines={2}>
                            {seva.name}
                          </Text>
                        </View>
                        <Text style={[styles.sevaPrice, { fontSize: scaleFont(12) }]}>+₹{seva.price}</Text>
                      </View>
                    ))}
                    {comboDiscountAmount > 0 && (
                      <View style={[styles.rowBetween, { marginTop: scaleHeight(6) }]}>
                        <Text style={[styles.sevaName, { fontSize: scaleFont(12), color: '#15803D', fontWeight: '700' }]}>
                          • Combo Discount
                        </Text>
                        <Text style={[styles.sevaPrice, { fontSize: scaleFont(12), color: '#15803D', fontWeight: '700' }]}>
                          -₹{comboDiscountAmount}
                        </Text>
                      </View>
                    )}
                  </View>
                )}

                {/* Contact Details (if entered) */}
                {(Boolean(contactPhone) || Boolean(contactEmail)) && (
                  <View style={[styles.summaryCardBox, { borderRadius: scaleWidth(12), padding: scaleWidth(10), marginBottom: scaleHeight(10) }]}>
                    <View style={styles.sectionHeaderRow}>
                      <Ionicons name="call-outline" size={scaleFont(14)} color="#800000" />
                      <Text style={[styles.sectionHeading, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(6) }]}>
                        {contactSectionLabel}
                      </Text>
                    </View>
                    {Boolean(contactPhone) && (
                      <Text style={[styles.contactLine, { fontSize: scaleFont(11.5), marginTop: scaleHeight(4) }]}>
                        {rev.checkoutPhoneLabel}: {contactPhone}
                      </Text>
                    )}
                    {Boolean(contactEmail) && (
                      <Text style={[styles.contactLine, { fontSize: scaleFont(11.5), marginTop: scaleHeight(2) }]}>
                        {rev.checkoutEmailLabel}: {contactEmail}
                      </Text>
                    )}
                  </View>
                )}

                {/* Prasad Delivery Address (when shipping included) */}
                {requiresShipping && selectedAddress && (
                  <View style={[styles.summaryCardBox, { borderRadius: scaleWidth(12), padding: scaleWidth(10), marginBottom: scaleHeight(10) }]}>
                    <View style={styles.sectionHeaderRow}>
                      <Ionicons name="location-outline" size={scaleFont(14)} color="#800000" />
                      <Text style={[styles.sectionHeading, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(6) }]}>
                        {strings.deliveryAddressTitle || 'Prasad Delivery Address'}
                      </Text>
                    </View>
                    <Text style={[styles.contactLine, { fontSize: scaleFont(12), marginTop: scaleHeight(4), fontWeight: '700' }]}>
                      {selectedAddress.fullName || filledDevotees[0]?.name} • {selectedAddress.phoneNumber || contactPhone}
                    </Text>
                    <Text style={[styles.contactLine, { fontSize: scaleFont(11), marginTop: scaleHeight(2), color: '#475569' }]}>
                      {[selectedAddress.addressLine1, selectedAddress.addressLine2, selectedAddress.city, `${selectedAddress.state} - ${selectedAddress.pincode}`].filter(Boolean).join(', ')}
                    </Text>
                  </View>
                )}
              </ScrollView>

              {/* Total Dakshina Banner */}
              <View style={[styles.totalDakshinaRow, { borderRadius: scaleWidth(12), padding: scaleWidth(12), marginTop: scaleHeight(10) }]}>
                <View style={{ flex: 1, marginRight: scaleWidth(8) }}>
                  <Text style={[styles.totalDakshinaLabel, { fontSize: scaleFont(12) }]}>
                    {totalBannerLabel}
                  </Text>
                  {(Boolean(readablePujaDate) || couponDiscount > 0) && (
                    <Text style={[styles.dateSub, { fontSize: scaleFont(10.5) }]}>
                      {[
                        readablePujaDate ? `${dateLabelPrefix}: ${readablePujaDate}` : '',
                        couponDiscount > 0 ? `${rev.checkoutCouponSavedPrefix} ${couponCode || ''} (-₹${couponDiscount})` : '',
                      ]
                        .filter(Boolean)
                        .join(' • ')}
                    </Text>
                  )}
                </View>
                <Text style={[styles.totalDakshinaAmount, { fontSize: scaleFont(22) }]}>
                  ₹{totalAmount.toLocaleString('en-IN')}
                </Text>
              </View>

              {/* Payment Method Selection */}
              {onSelectPaymentMode && (
                <PaymentMethodSelector
                  totalPayable={totalAmount}
                  walletBalance={walletBalance}
                  selectedMode={selectedPaymentMode}
                  onSelectMode={onSelectPaymentMode}
                  config={paymentConfig}
                  currentLanguage={currentLanguage}
                />
              )}

              {/* 100% Secured Guarantee */}
              {Boolean(trustBannerText) && (
                <View style={[styles.trustStrip, { marginTop: scaleHeight(10) }]}>
                  <Ionicons name="shield-checkmark" size={scaleFont(14)} color="#15803D" />
                  <Text style={[styles.trustText, { fontSize: scaleFont(10.5), marginLeft: scaleWidth(5) }]}>
                    {trustBannerText}
                  </Text>
                </View>
              )}

              {/* Action Buttons */}
              <View style={[styles.buttonsRow, { marginTop: scaleHeight(16) }]}>
                <TouchableOpacity
                  style={[styles.cancelBtn, { height: scaleHeight(44), borderRadius: scaleWidth(10), marginRight: scaleWidth(8) }]}
                  onPress={onClose}
                  disabled={isSubmitting}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.cancelBtnText, { fontSize: scaleFont(13) }]}>
                    {reviewBtnText}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[styles.confirmBtn, { height: scaleHeight(44), borderRadius: scaleWidth(10) }]}
                  onPress={onConfirm}
                  disabled={isSubmitting}
                  activeOpacity={0.88}
                >
                  {isSubmitting ? (
                    <ActivityIndicator color="#FFFFFF" size="small" />
                  ) : (
                    <View style={styles.confirmBtnContent}>
                      <Text style={[styles.confirmBtnText, { fontSize: scaleFont(13.5) }]}>
                        {confirmBtnText}
                      </Text>
                      <Ionicons name="arrow-forward" size={scaleFont(15)} color="#FFFFFF" style={{ marginLeft: 4 }} />
                    </View>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  dialogCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 12,
  },
  headerIconContainer: {
    alignItems: 'center',
  },
  headerIconRing: {
    backgroundColor: '#FEF3C7',
    borderWidth: 2,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  badgeText: {
    color: '#92400E',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  modalTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
    textAlign: 'center',
  },
  modalSubtitle: {
    color: '#6B7280',
    textAlign: 'center',
  },
  scrollSection: {
    width: '100%',
  },
  summaryCardBox: {
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#EFE6D8',
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitle: {
    fontWeight: '700',
    color: '#1E293B',
  },
  itemSub: {
    color: '#64748B',
  },
  itemPrice: {
    fontWeight: '700',
    color: '#800000',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  sectionHeading: {
    fontWeight: '700',
    color: '#800000',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  devoteeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 2,
  },
  devoteeIndex: {
    color: '#B45309',
    fontWeight: '700',
  },
  devoteeName: {
    fontWeight: '600',
    color: '#1E293B',
  },
  gotraText: {
    color: '#64748B',
  },
  sevaName: {
    color: '#334155',
    fontWeight: '500',
  },
  sevaPrice: {
    color: '#B45309',
    fontWeight: '700',
  },
  contactLine: {
    color: '#475569',
  },
  totalDakshinaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1.5,
    borderColor: '#FECACA',
  },
  totalDakshinaLabel: {
    color: '#991B1B',
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  dateSub: {
    color: '#7F1D1D',
    marginTop: 2,
  },
  totalDakshinaAmount: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#9E1B22',
  },
  trustStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trustText: {
    color: '#15803D',
    fontWeight: '600',
  },
  buttonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelBtn: {
    flex: 1,
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  cancelBtnText: {
    fontWeight: '600',
    color: '#64748B',
  },
  confirmBtn: {
    flex: 1.5,
    backgroundColor: '#9E1B22',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#9E1B22',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 6,
    elevation: 3,
  },
  confirmBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  confirmBtnText: {
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

