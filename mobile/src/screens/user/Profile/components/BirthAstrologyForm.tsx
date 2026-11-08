import React from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LotusIcon from '../../UserDashboard/components/LotusIcon';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface BirthAstrologyFormProps {
  formData: any;
  onChangeField: (field: string, value: any) => void;
  onChangeNestedField: (parent: string, field: string, value: any) => void;
  onOpenStatePicker: () => void;
  onOpenCountryPicker: () => void;
  onOpenPeriodPicker: () => void;
  onAddAddressPress: () => void;
}

export default function BirthAstrologyForm({
  formData,
  onChangeField,
  onChangeNestedField,
  onOpenStatePicker,
  onOpenCountryPicker,
  onOpenPeriodPicker,
  onAddAddressPress,
}: BirthAstrologyFormProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.sectionHeading,
          { fontSize: scaleFont(22), color: colors.primary },
        ]}
      >
        Birth & Astrology Details
      </Text>
      <Text style={[styles.sectionSub, { fontSize: scaleFont(12) }]}>
        Used for Kundli, Rashifal and personalised guidance.
      </Text>

      {/* Main Birth Details Card */}
      <View style={[styles.mainCard, { marginTop: scaleWidth(12) }]}>
        {/* 1. Date of Birth */}
        <View style={styles.fieldBlock}>
          <View style={styles.labelRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="calendar-outline" size={scaleFont(15)} color={colors.primary} />
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
              Date of Birth
            </Text>
          </View>

          <TextInput
            value={formData.dateOfBirth}
            onChangeText={(text) => onChangeField('dateOfBirth', text)}
            placeholder="DD / MM / YYYY"
            placeholderTextColor="#A09E9B"
            style={[styles.input, { fontSize: scaleFont(13.5) }]}
          />
        </View>

        {/* 2. Birth Time */}
        <View style={[styles.fieldBlock, { marginTop: 12 }]}>
          <View style={styles.labelRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="time-outline" size={scaleFont(15)} color={colors.primary} />
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
              Birth Time
            </Text>
          </View>

          <View style={styles.timeRow}>
            <TextInput
              value={formData.birthTime}
              onChangeText={(text) => onChangeField('birthTime', text)}
              placeholder="HH : MM"
              placeholderTextColor="#A09E9B"
              style={[styles.input, { flex: 1, marginRight: 8, fontSize: scaleFont(13.5) }]}
            />

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onOpenPeriodPicker}
              style={styles.periodDropdown}
            >
              <Text style={[styles.periodText, { fontSize: scaleFont(13) }]}>
                {formData.birthPeriod || 'AM'} / {formData.birthPeriod === 'PM' ? 'AM' : 'PM'}
              </Text>
              <Ionicons
                name="chevron-down"
                size={scaleFont(14)}
                color="#555555"
                style={{ marginLeft: 4 }}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* 3. Birth Place */}
        <View style={[styles.fieldBlock, { marginTop: 12 }]}>
          <View style={styles.labelRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="location-outline" size={scaleFont(15)} color={colors.primary} />
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
              Birth Place
            </Text>
          </View>

          {/* City & District */}
          <View style={styles.twoColRow}>
            <View style={styles.halfCol}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(11.5) }]}>City</Text>
              <TextInput
                value={formData.birthPlace?.city}
                onChangeText={(t) => onChangeNestedField('birthPlace', 'city', t)}
                placeholder="Enter city"
                placeholderTextColor="#A09E9B"
                style={[styles.input, { fontSize: scaleFont(13) }]}
              />
            </View>

            <View style={styles.halfCol}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(11.5) }]}>District</Text>
              <TextInput
                value={formData.birthPlace?.district}
                onChangeText={(t) => onChangeNestedField('birthPlace', 'district', t)}
                placeholder="Enter district"
                placeholderTextColor="#A09E9B"
                style={[styles.input, { fontSize: scaleFont(13) }]}
              />
            </View>
          </View>

          {/* State & Pincode */}
          <View style={[styles.twoColRow, { marginTop: 8 }]}>
            <View style={styles.halfCol}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(11.5) }]}>State</Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={onOpenStatePicker}
                style={styles.dropdownBtn}
              >
                <Text
                  numberOfLines={1}
                  style={[
                    styles.dropdownText,
                    {
                      fontSize: scaleFont(12.5),
                      color: formData.birthPlace?.state ? colors.textDark : '#A09E9B',
                    },
                  ]}
                >
                  {formData.birthPlace?.state || 'Select state'}
                </Text>
                <Ionicons name="chevron-down" size={scaleFont(14)} color="#555555" />
              </TouchableOpacity>
            </View>

            <View style={styles.halfCol}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(11.5) }]}>Pincode</Text>
              <TextInput
                value={formData.birthPlace?.pincode}
                onChangeText={(t) => onChangeNestedField('birthPlace', 'pincode', t)}
                placeholder="6-digit pincode"
                placeholderTextColor="#A09E9B"
                keyboardType="numeric"
                maxLength={6}
                style={[styles.input, { fontSize: scaleFont(13) }]}
              />
            </View>
          </View>

          {/* Country */}
          <View style={{ marginTop: 8 }}>
            <Text style={[styles.subLabel, { fontSize: scaleFont(11.5) }]}>Country</Text>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onOpenCountryPicker}
              style={styles.dropdownBtn}
            >
              <Text
                style={[
                  styles.dropdownText,
                  {
                    fontSize: scaleFont(12.5),
                    color: formData.birthPlace?.country ? colors.textDark : '#A09E9B',
                  },
                ]}
              >
                {formData.birthPlace?.country || 'Select country'}
              </Text>
              <Ionicons name="chevron-down" size={scaleFont(14)} color="#555555" />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* SPIRITUAL DETAILS SECTION */}
      <View style={[styles.dividerSection, { marginVertical: scaleWidth(14) }]}>
        <View style={styles.dividerLine} />
        <View style={styles.dividerBadge}>
          <Text style={[styles.spiritualBadgeText, { fontSize: scaleFont(11.5) }]}>
            SPIRITUAL DETAILS
          </Text>
          <View style={{ marginLeft: 6 }}>
            <LotusIcon size={scaleFont(16)} color="#D99426" />
          </View>
        </View>
        <View style={styles.dividerLine} />
      </View>

      {/* Gotra Card */}
      <View style={styles.gotraCard}>
        <View style={styles.labelRow}>
          <View style={styles.omCircle}>
            <Text style={[styles.omSymbol, { fontSize: scaleFont(15) }]}>ॐ</Text>
          </View>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
            Gotra <Text style={styles.optionalText}>(Optional)</Text>
          </Text>
        </View>

        <TextInput
          value={formData.gotra}
          onChangeText={(text) => onChangeField('gotra', text)}
          placeholder="Enter gotra if known"
          placeholderTextColor="#A09E9B"
          style={[styles.input, { fontSize: scaleFont(13.5) }]}
        />

        <View style={styles.noteRow}>
          <Ionicons name="information-circle-outline" size={scaleFont(13)} color="#777777" />
          <Text style={[styles.noteText, { fontSize: scaleFont(10.5) }]}>
            You can add or update this for puja bookings.
          </Text>
        </View>
      </View>

      {/* Delivery Address Card */}
      <View style={[styles.addressCard, { marginTop: scaleWidth(12) }]}>
        <View style={styles.addressLeft}>
          <View style={styles.iconCircle}>
            <Ionicons name="location" size={scaleFont(16)} color={colors.primary} />
          </View>
          <View style={{ marginLeft: 8, flex: 1 }}>
            <Text style={[styles.addressTitle, { fontSize: scaleFont(13) }]}>
              Delivery Address
            </Text>
            <Text style={[styles.addressSubtitle, { fontSize: scaleFont(10.5) }]}>
              {formData.deliveryAddress?.addressLine1
                ? `${formData.deliveryAddress.addressLine1}, ${formData.deliveryAddress.city}`
                : 'For prasad and spiritual product deliveries.'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          activeOpacity={0.8}
          onPress={onAddAddressPress}
          style={styles.addAddressBtn}
        >
          <Text style={[styles.addAddressText, { fontSize: scaleFont(11) }]}>
            {formData.deliveryAddress?.addressLine1 ? 'Edit Address' : 'Add Address'}
          </Text>
          <Ionicons name="arrow-forward" size={scaleFont(11)} color="#8D6E63" style={{ marginLeft: 4 }} />
        </TouchableOpacity>
      </View>

      <View style={styles.privacyShieldRow}>
        <Ionicons name="shield-checkmark" size={scaleFont(14)} color="#4A6572" />
        <Text style={[styles.privacyText, { fontSize: scaleFont(10.5) }]}>
          Only share birth details with an astrologer when you choose.
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  sectionHeading: {
    fontFamily: typography.serifBold,
    letterSpacing: -0.2,
  },
  sectionSub: {
    fontFamily: typography.sansRegular,
    color: '#6E6E73',
    marginTop: 2,
  },
  mainCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F0ECE4',
    padding: 12,
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  fieldBlock: {},
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  iconCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF1F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  omCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#FFF0E0',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  omSymbol: {
    color: '#D99426',
    fontWeight: 'bold',
  },
  fieldLabel: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
  },
  optionalText: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
    fontWeight: 'normal',
  },
  subLabel: {
    fontFamily: typography.sansSemiBold,
    color: '#333333',
    marginBottom: 3,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E3DFD7',
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontFamily: typography.sansRegular,
    color: colors.textDark,
  },
  timeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  periodDropdown: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E3DFD7',
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  periodText: {
    fontFamily: typography.sansSemiBold,
    color: colors.textDark,
  },
  twoColRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  halfCol: {
    width: '48.5%',
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E3DFD7',
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  dropdownText: {
    fontFamily: typography.sansRegular,
    flex: 1,
  },
  dividerSection: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#EBDDC7',
  },
  dividerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
  },
  spiritualBadgeText: {
    fontFamily: typography.sansBold,
    color: '#D99426',
    letterSpacing: 0.8,
  },
  gotraCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F0ECE4',
    padding: 12,
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  noteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  noteText: {
    fontFamily: typography.sansRegular,
    color: '#777777',
    marginLeft: 4,
  },
  addressCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F0ECE4',
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  addressLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  addressTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
  },
  addressSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#6E6E73',
    marginTop: 2,
  },
  addAddressBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.2,
    borderColor: '#D4AF37',
    borderRadius: 18,
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#FFFDF9',
  },
  addAddressText: {
    fontFamily: typography.sansSemiBold,
    color: '#8D6E63',
    fontWeight: '600',
  },
  privacyShieldRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 14,
    marginBottom: 6,
  },
  privacyText: {
    fontFamily: typography.sansRegular,
    color: '#546E7A',
    marginLeft: 6,
  },
});
