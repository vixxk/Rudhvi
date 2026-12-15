import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { SavedAddress } from '../../Shop/components/CartView';

interface PrasadDeliveryAddressCardProps {
  strings: PujaTranslationDictionary;
  selectedAddress: SavedAddress | null;
  fallbackName?: string;
  fallbackPhone?: string;
  onOpenAddressModal?: () => void;
  titleStyle?: object;
}

/**
 * Shared Prasad Delivery Address card used across Sankalp, Add-Ons, and Review screens.
 */
export const PrasadDeliveryAddressCard: React.FC<PrasadDeliveryAddressCardProps> = ({
  strings,
  selectedAddress,
  fallbackName = 'Devotee',
  fallbackPhone = '',
  onOpenAddressModal,
  titleStyle,
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();

  return (
    <View
      style={[
        styles.card,
        {
          borderRadius: scaleWidth(14),
          padding: scaleWidth(14),
          marginBottom: scaleHeight(14),
          borderWidth: selectedAddress ? 1 : 1.5,
          borderColor: selectedAddress ? '#E2E8F0' : '#D97706',
        },
      ]}
    >
      <View style={styles.headerRow}>
        <View style={styles.titleRow}>
          <Ionicons name="location" size={scaleFont(17)} color="#800000" />
          <Text
            numberOfLines={2}
            style={[
              styles.titleText,
              { fontSize: scaleFont(15.5), marginLeft: scaleWidth(7) },
              titleStyle,
            ]}
          >
            {strings.deliveryAddressTitle || 'Prasad Delivery Address'}
          </Text>
        </View>
        {selectedAddress && onOpenAddressModal ? (
          <TouchableOpacity
            onPress={onOpenAddressModal}
            activeOpacity={0.75}
            accessibilityRole="button"
            accessibilityLabel={strings.changeAddress || 'Change Address'}
            style={[
              styles.changeBtn,
              {
                borderRadius: scaleWidth(20),
                paddingVertical: scaleHeight(5),
                paddingHorizontal: scaleWidth(10),
              },
            ]}
          >
            <Ionicons
              name="create-outline"
              size={scaleFont(13)}
              color="#800000"
              style={{ marginRight: scaleWidth(4) }}
            />
            <Text style={[styles.changeBtnText, { fontSize: scaleFont(11.5) }]}>
              {strings.changeAddress || 'Change Address'}
            </Text>
          </TouchableOpacity>
        ) : null}
      </View>

      <Text
        style={[
          styles.subtitleText,
          {
            fontSize: scaleFont(11.5),
            marginTop: scaleHeight(4),
            marginBottom: scaleHeight(10),
          },
        ]}
      >
        {strings.deliveryAddressSubtitle ||
          'Sacred Prasad, holy thread & vibhuti will be delivered here'}
      </Text>

      {selectedAddress ? (
        <View
          style={[
            styles.addressBox,
            {
              borderRadius: scaleWidth(10),
              padding: scaleWidth(12),
            },
          ]}
        >
          <View style={[styles.nameRow, { marginBottom: scaleHeight(4) }]}>
            <View
              style={[
                styles.labelBadge,
                {
                  paddingHorizontal: scaleWidth(8),
                  paddingVertical: scaleHeight(2),
                  borderRadius: scaleWidth(4),
                },
              ]}
            >
              <Text style={[styles.labelBadgeText, { fontSize: scaleFont(10) }]}>
                {selectedAddress.label || 'Home'}
              </Text>
            </View>
            <Text
              style={[
                styles.recipientName,
                { fontSize: scaleFont(13), marginLeft: scaleWidth(8) },
              ]}
            >
              {selectedAddress.fullName || fallbackName}
            </Text>
          </View>

          <Text
            style={[
              styles.addressBody,
              { fontSize: scaleFont(12.5), lineHeight: scaleFont(17) },
            ]}
          >
            {[
              selectedAddress.addressLine1,
              selectedAddress.addressLine2,
              selectedAddress.city,
              `${selectedAddress.state} - ${selectedAddress.pincode}`,
            ]
              .filter(Boolean)
              .join(', ')}
          </Text>

          {selectedAddress.phoneNumber || fallbackPhone ? (
            <Text
              style={[
                styles.phoneText,
                { fontSize: scaleFont(11.5), marginTop: scaleHeight(5) },
              ]}
            >
              📞 {selectedAddress.phoneNumber || fallbackPhone}
            </Text>
          ) : null}
        </View>
      ) : (
        <View
          style={[
            styles.emptyBox,
            {
              borderRadius: scaleWidth(10),
              padding: scaleWidth(14),
            },
          ]}
        >
          <Text style={[styles.emptyTitle, { fontSize: scaleFont(13) }]}>
            {strings.noDeliveryAddress || 'No delivery address selected'}
          </Text>
          <Text
            style={[
              styles.emptySubtitle,
              {
                fontSize: scaleFont(11.5),
                marginTop: scaleHeight(3),
                marginBottom: scaleHeight(12),
              },
            ]}
          >
            {strings.addressRequiredError ||
              'Please add or select a delivery address for sacred prasad delivery.'}
          </Text>
          {onOpenAddressModal ? (
            <TouchableOpacity
              style={[
                styles.addBtn,
                {
                  paddingHorizontal: scaleWidth(18),
                  paddingVertical: scaleHeight(10),
                  borderRadius: scaleWidth(8),
                },
              ]}
              onPress={onOpenAddressModal}
              activeOpacity={0.88}
            >
              <Text style={[styles.addBtnText, { fontSize: scaleFont(12.5) }]}>
                {strings.addDeliveryAddress || '+ Add Delivery Address'}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#FFFFFF',
    borderColor: '#EFE7DA',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    flexShrink: 1,
  },
  titleText: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
    flexShrink: 1,
  },
  changeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  changeBtnText: {
    color: '#800000',
    fontWeight: '700',
  },
  subtitleText: {
    color: '#64748B',
  },
  addressBox: {
    backgroundColor: '#FAF8F5',
    borderWidth: 1,
    borderColor: '#EFE6D8',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  labelBadge: {
    backgroundColor: '#800000',
  },
  labelBadgeText: {
    color: '#FFFFFF',
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  recipientName: {
    fontWeight: '700',
    color: '#1E293B',
  },
  addressBody: {
    color: '#475569',
  },
  phoneText: {
    color: '#64748B',
  },
  emptyBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    alignItems: 'center',
  },
  emptyTitle: {
    color: '#92400E',
    fontWeight: '700',
    textAlign: 'center',
  },
  emptySubtitle: {
    color: '#B45309',
    textAlign: 'center',
  },
  addBtn: {
    backgroundColor: '#800000',
  },
  addBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

export default PrasadDeliveryAddressCard;

