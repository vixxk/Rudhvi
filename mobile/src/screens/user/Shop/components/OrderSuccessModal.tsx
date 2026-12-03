import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { getTranslation } from '../../../../i18n/translations';
import SunLogo from '../../UserDashboard/components/SunLogo';

export interface OrderSuccessModalProps {
  visible: boolean;
  onClose: () => void;
  itemsCount: number;
  totalAmount: number;
  deliveryAddress?: any;
  currentLanguage?: string;
}

export default function OrderSuccessModal({
  visible,
  onClose,
  itemsCount,
  totalAmount,
  deliveryAddress,
  currentLanguage = 'English',
}: OrderSuccessModalProps): React.JSX.Element | null {
  const { scaleFont, scaleWidth, scaleHeight, width, height } = useResponsive();
  const strings = getTranslation(currentLanguage);

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        {/* Backdrop Tap */}
        <TouchableOpacity
          style={StyleSheet.absoluteFill}
          activeOpacity={1}
          onPress={onClose}
          accessibilityLabel="Dismiss success modal"
        />

        <View
          style={[
            styles.cardContainer,
            {
              width: Math.min(width - scaleWidth(32), 420),
              maxHeight: Math.min(height * 0.88, 620),
              borderRadius: scaleWidth(24),
              paddingHorizontal: scaleWidth(22),
              paddingTop: scaleHeight(24),
              paddingBottom: scaleHeight(18),
            },
          ]}
        >
          {/* Top Success Badge */}
          <View style={styles.iconCenterWrapper}>
            <View
              style={[
                styles.iconOuterRing,
                {
                  width: scaleWidth(76),
                  height: scaleWidth(76),
                  borderRadius: scaleWidth(38),
                },
              ]}
            >
              <View
                style={[
                  styles.iconInnerCircle,
                  {
                    width: scaleWidth(60),
                    height: scaleWidth(60),
                    borderRadius: scaleWidth(30),
                  },
                ]}
              >
                <Ionicons name="checkmark-done" size={scaleFont(34)} color="#FFFFFF" />
              </View>
            </View>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            bounces={false}
            contentContainerStyle={{ alignItems: 'center', paddingVertical: scaleHeight(8) }}
          >
            {/* Title */}
            <Text style={[styles.mainHeading, { fontSize: scaleFont(22), marginTop: scaleHeight(8) }]}>
              Order Placed with Blessings! 🙏
            </Text>

            <Text style={[styles.subtitle, { fontSize: scaleFont(12.5), marginTop: scaleHeight(4) }]}>
              Your sacred order has been confirmed and scheduled for holy sanctification.
            </Text>

            {/* Order Details Summary Card */}
            <View
              style={[
                styles.detailsBox,
                {
                  width: '100%',
                  marginTop: scaleHeight(16),
                  padding: scaleWidth(14),
                  borderRadius: scaleWidth(16),
                },
              ]}
            >
              <View style={styles.detailRow}>
                <Text style={[styles.detailLabel, { fontSize: scaleFont(12) }]}>Total Items</Text>
                <Text style={[styles.detailValue, { fontSize: scaleFont(13) }]}>
                  {itemsCount} {itemsCount === 1 ? 'Sacred Item' : 'Sacred Items'}
                </Text>
              </View>

              <View style={[styles.detailRow, { marginTop: scaleHeight(6) }]}>
                <Text style={[styles.detailLabel, { fontSize: scaleFont(12) }]}>Amount Paid</Text>
                <Text style={[styles.detailValuePrice, { fontSize: scaleFont(14) }]}>
                  ₹{totalAmount.toLocaleString('en-IN')}
                </Text>
              </View>

              {deliveryAddress && (
                <>
                  <View style={styles.divider} />
                  <View style={{ width: '100%' }}>
                    <Text style={[styles.detailLabel, { fontSize: scaleFont(11) }]}>DISPATCH DESTINATION</Text>
                    <Text style={[styles.addressText, { fontSize: scaleFont(12), marginTop: 2 }]}>
                      {deliveryAddress.addressLine1}
                      {deliveryAddress.addressLine2 ? `, ${deliveryAddress.addressLine2}` : ''}
                    </Text>
                    <Text style={[styles.addressCity, { fontSize: scaleFont(11.5) }]}>
                      {deliveryAddress.city}, {deliveryAddress.state} - {deliveryAddress.pincode}
                    </Text>
                  </View>
                </>
              )}
            </View>

            {/* Blessing Banner */}
            <View
              style={[
                styles.blessingCard,
                {
                  width: '100%',
                  marginTop: scaleHeight(12),
                  padding: scaleWidth(12),
                  borderRadius: scaleWidth(14),
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <SunLogo size={scaleFont(18)} color={colors.gold} />
                <Text style={[styles.blessingTitle, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(6) }]}>
                  Vedic Mantra Consecration
                </Text>
              </View>
              <Text style={[styles.blessingText, { fontSize: scaleFont(11.5), marginTop: scaleHeight(4) }]}>
                Our revered Vedic priests will chant auspicious mantras and infuse your sacred products with positive vibrations before dispatch.
              </Text>
            </View>
          </ScrollView>

          {/* Bottom Confirmation Button */}
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={onClose}
            style={[
              styles.doneButton,
              {
                height: scaleHeight(46),
                borderRadius: scaleWidth(14),
                marginTop: scaleHeight(10),
              },
            ]}
          >
            <Text style={[styles.doneBtnText, { fontSize: scaleFont(14) }]}>
              {strings.close || 'Done & Continue Shopping'}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 10, 8, 0.75)',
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
    shadowOpacity: 0.25,
    shadowRadius: 18,
    elevation: 12,
  },
  iconCenterWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconOuterRing: {
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconInnerCircle: {
    backgroundColor: '#16A34A',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#16A34A',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 6,
    elevation: 4,
  },
  mainHeading: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    textAlign: 'center',
    fontWeight: '700',
  },
  subtitle: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
    textAlign: 'center',
    lineHeight: 18,
  },
  detailsBox: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#EFE7DA',
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailLabel: {
    fontFamily: typography.sansBold,
    color: '#64748B',
    letterSpacing: 0.3,
  },
  detailValue: {
    fontFamily: typography.sansSemiBold,
    color: '#1E293B',
  },
  detailValuePrice: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.primary,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    marginVertical: 8,
  },
  addressText: {
    fontFamily: typography.sansSemiBold,
    color: '#1E293B',
  },
  addressCity: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
    marginTop: 1,
  },
  blessingCard: {
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  blessingTitle: {
    fontFamily: typography.sansBold,
    color: '#92400E',
  },
  blessingText: {
    fontFamily: typography.sansRegular,
    color: '#78350F',
    lineHeight: 16,
  },
  doneButton: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 3,
  },
  doneBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

