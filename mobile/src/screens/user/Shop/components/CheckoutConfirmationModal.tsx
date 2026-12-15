import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { getTranslation } from '../../../../i18n/translations';
import PaymentMethodSelector from '../../../common/PaymentMethodSelector';
import { MobilePaymentMode, PaymentGatewayConfigResponse } from '../../../../api/apiClient';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import SunLogo from '../../UserDashboard/components/SunLogo';

export interface CheckoutConfirmationModalProps {
  visible: boolean;
  onClose: () => void;
  onConfirm: () => void;
  selectedPaymentMode?: MobilePaymentMode;
  onSelectPaymentMode?: (mode: MobilePaymentMode) => void;
  walletBalance?: number;
  paymentConfig?: Partial<PaymentGatewayConfigResponse> | null;
  itemsCount: number;
  subtotal: number;
  deliveryFee: number;
  couponCode?: string;
  couponDiscount?: number;
  freeGiftLabel?: string;
  totalAmount: number;
  deliveryAddress: any;
  currentLanguage?: string;
  isSubmitting?: boolean;
}

export default function CheckoutConfirmationModal({
  visible,
  onClose,
  onConfirm,
  selectedPaymentMode = 'cashfree_gateway',
  onSelectPaymentMode,
  walletBalance = 0,
  paymentConfig,
  itemsCount,
  subtotal,
  deliveryFee,
  couponCode,
  couponDiscount = 0,
  freeGiftLabel,
  totalAmount,
  deliveryAddress,
  currentLanguage = 'English',
  isSubmitting = false,
}: CheckoutConfirmationModalProps): React.JSX.Element | null {
  const { scaleFont, scaleWidth, scaleHeight, width, height } = useResponsive();
  const strings = getTranslation(currentLanguage);
  const rev = getRevisionTranslation(currentLanguage);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Backdrop Tap */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessibilityLabel="Close checkout confirmation"
        />

        <View
          style={[
            styles.cardContainer,
            {
              width: Math.min(width - scaleWidth(32), 440),
              maxHeight: Math.min(height * 0.90, 660),
              borderRadius: scaleWidth(24),
              paddingHorizontal: scaleWidth(20),
              paddingTop: scaleHeight(18),
              paddingBottom: scaleHeight(16),
            },
          ]}
        >
          {/* Header Row */}
          <View style={styles.headerRow}>
            <View style={styles.kickerRow}>
              <SunLogo size={scaleFont(16)} color={colors.gold} />
              <Text style={[styles.kickerText, { fontSize: scaleFont(11), marginLeft: scaleWidth(6) }]}>
                CONFIRM ORDER & CHECKOUT
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              style={[
                styles.closeButton,
                {
                  width: scaleWidth(30),
                  height: scaleWidth(30),
                  borderRadius: scaleWidth(15),
                },
              ]}
              accessibilityLabel="Cancel checkout"
            >
              <Ionicons name="close" size={scaleFont(18)} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            bounces={false}
            contentContainerStyle={{ paddingVertical: scaleHeight(6) }}
          >
            {/* Title & Subtitle */}
            <Text style={[styles.title, { fontSize: scaleFont(19) }]}>
              {strings.proceedToCheckout || 'Order Review & Checkout'}
            </Text>
            <Text style={[styles.subtitle, { fontSize: scaleFont(12) }]}>
              Please review your delivery destination and sacred item bill summary.
            </Text>

            {/* Delivery Destination Box */}
            <View style={[styles.sectionBox, { marginTop: scaleHeight(12), padding: scaleWidth(12), borderRadius: scaleWidth(14) }]}>
              <View style={styles.sectionHeaderRow}>
                <Ionicons name="location" size={scaleFont(16)} color={colors.primary} />
                <Text style={[styles.sectionTitle, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(6) }]}>
                  Delivery Address
                </Text>
              </View>

              {deliveryAddress ? (
                <View style={{ marginTop: scaleHeight(6) }}>
                  <Text style={[styles.addressLine, { fontSize: scaleFont(13) }]}>
                    {deliveryAddress.addressLine1}
                    {deliveryAddress.addressLine2 ? `, ${deliveryAddress.addressLine2}` : ''}
                  </Text>
                  <Text style={[styles.addressCityState, { fontSize: scaleFont(12), marginTop: 2 }]}>
                    {deliveryAddress.city}, {deliveryAddress.state} - {deliveryAddress.pincode}
                  </Text>
                  {deliveryAddress.phoneNumber ? (
                    <Text style={[styles.addressPhone, { fontSize: scaleFont(11.5), marginTop: 3 }]}>
                      📞 {deliveryAddress.phoneNumber}
                    </Text>
                  ) : null}
                </View>
              ) : (
                <Text style={[styles.noAddressText, { fontSize: scaleFont(12), marginTop: scaleHeight(4) }]}>
                  No delivery address selected.
                </Text>
              )}
            </View>

            {/* Bill Details Box */}
            <View style={[styles.sectionBox, { marginTop: scaleHeight(10), padding: scaleWidth(12), borderRadius: scaleWidth(14) }]}>
              <View style={styles.sectionHeaderRow}>
                <Ionicons name="receipt-outline" size={scaleFont(16)} color={colors.gold} />
                <Text style={[styles.sectionTitle, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(6) }]}>
                  Payment Summary
                </Text>
              </View>

              <View style={[styles.billRow, { marginTop: scaleHeight(8) }]}>
                <Text style={[styles.billLabel, { fontSize: scaleFont(12) }]}>
                  Items Total ({itemsCount} {itemsCount === 1 ? 'item' : 'items'})
                </Text>
                <Text style={[styles.billValue, { fontSize: scaleFont(13) }]}>
                  ₹{subtotal.toLocaleString('en-IN')}
                </Text>
              </View>

              {couponDiscount > 0 && (
                <View style={[styles.billRow, { marginTop: scaleHeight(6) }]}>
                  <Text style={[styles.billLabel, { fontSize: scaleFont(12), color: '#15803D' }]}>
                    {rev.couponDiscountLabel} {couponCode ? `(${couponCode})` : ''}
                  </Text>
                  <Text style={[styles.billValue, { fontSize: scaleFont(13), color: '#15803D' }]}>
                    -₹{Math.round(couponDiscount).toLocaleString('en-IN')}
                  </Text>
                </View>
              )}

              {freeGiftLabel ? (
                <View style={[styles.billRow, { marginTop: scaleHeight(6) }]}>
                  <Text style={[styles.billLabel, { fontSize: scaleFont(12), color: '#15803D' }]}>
                    {rev.freeGiftLabel} {couponCode ? `(${couponCode})` : ''}
                  </Text>
                  <Text style={[styles.billValue, { fontSize: scaleFont(12.5), color: '#15803D' }]}>
                    {freeGiftLabel}
                  </Text>
                </View>
              ) : null}

              <View style={[styles.billRow, { marginTop: scaleHeight(6) }]}>
                <Text style={[styles.billLabel, { fontSize: scaleFont(12) }]}>
                  Sacred Packaging & Delivery
                </Text>
                <Text
                  style={[
                    styles.billValue,
                    {
                      fontSize: scaleFont(13),
                      color: deliveryFee === 0 ? '#16A34A' : '#1E293B',
                      fontFamily: deliveryFee === 0 ? typography.sansBold : typography.sansMedium,
                    },
                  ]}
                >
                  {deliveryFee === 0 ? 'FREE' : `₹${deliveryFee}`}
                </Text>
              </View>

              <View style={styles.divider} />

              <View style={styles.billRow}>
                <Text style={[styles.totalLabel, { fontSize: scaleFont(14) }]}>
                  Total Payable
                </Text>
                <Text style={[styles.totalValue, { fontSize: scaleFont(18) }]}>
                  ₹{totalAmount.toLocaleString('en-IN')}
                </Text>
              </View>
            </View>

            {/* Payment Method Selector */}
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

            {/* Vedic Energization Guarantee */}
            <View style={[styles.guaranteeBox, { marginTop: scaleHeight(10), padding: scaleWidth(10), borderRadius: scaleWidth(12) }]}>
              <Ionicons name="sparkles" size={scaleFont(14)} color="#D97706" style={{ marginRight: 6 }} />
              <Text style={[styles.guaranteeText, { fontSize: scaleFont(11.5) }]}>
                All items are consecrated and blessed with Vedic mantras prior to dispatch.
              </Text>
            </View>
          </ScrollView>

          {/* Action Buttons */}
          <View style={[styles.footerRow, { marginTop: scaleHeight(10) }]}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onClose}
              disabled={isSubmitting}
              style={[
                styles.cancelButton,
                {
                  height: scaleHeight(44),
                  borderRadius: scaleWidth(12),
                  paddingHorizontal: scaleWidth(16),
                },
              ]}
            >
              <Text style={[styles.cancelBtnText, { fontSize: scaleFont(13) }]}>
                {strings.cancelAction || 'Cancel'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={onConfirm}
              disabled={isSubmitting}
              style={[
                styles.confirmButton,
                {
                  height: scaleHeight(44),
                  borderRadius: scaleWidth(12),
                  marginLeft: scaleWidth(10),
                },
              ]}
            >
              {isSubmitting ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <>
                  <Ionicons name="lock-closed" size={scaleFont(14)} color="#FFFFFF" style={{ marginRight: 6 }} />
                  <Text style={[styles.confirmBtnText, { fontSize: scaleFont(13) }]}>
                    Place Order • ₹{totalAmount.toLocaleString('en-IN')}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 10, 8, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3E8D6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  kickerText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    letterSpacing: 0.6,
  },
  closeButton: {
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: -0.2,
    marginTop: 2,
  },
  subtitle: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
    marginTop: 2,
  },
  sectionBox: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#EFE7DA',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionTitle: {
    fontFamily: typography.sansBold,
    color: '#334155',
  },
  addressLine: {
    fontFamily: typography.sansSemiBold,
    color: '#1E293B',
  },
  addressCityState: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
  },
  addressPhone: {
    fontFamily: typography.sansMedium,
    color: colors.primary,
  },
  noAddressText: {
    fontFamily: typography.sansMedium,
    color: '#DC2626',
  },
  billRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  billLabel: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
  },
  billValue: {
    fontFamily: typography.sansSemiBold,
    color: '#1E293B',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 8,
  },
  totalLabel: {
    fontFamily: typography.sansBold,
    color: '#1E293B',
  },
  totalValue: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.primary,
    fontWeight: '700',
  },
  guaranteeBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  guaranteeText: {
    fontFamily: typography.sansMedium,
    color: '#92400E',
    flexShrink: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 8,
  },
  cancelButton: {
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontFamily: typography.sansMedium,
    color: '#475569',
  },
  confirmButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  confirmBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

