import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LotusIcon from '../../UserDashboard/components/LotusIcon';
import VedicTimePickerModal from '../../common/VedicTimePickerModal';
import { formatDateInput } from '../../../../utils/dateValidationUtils';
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
  onOpenRashiPicker?: () => void;
  onOpenNakshatraPicker?: () => void;
  onOpenLagnaPicker?: () => void;
  onOpenManglikPicker?: () => void;
  onOpenConcernPicker?: () => void;
}

export default function BirthAstrologyForm({
  formData,
  onChangeField,
  onChangeNestedField,
  onOpenStatePicker,
  onOpenCountryPicker,
  onOpenPeriodPicker,
  onAddAddressPress,
  onOpenRashiPicker,
  onOpenNakshatraPicker,
  onOpenLagnaPicker,
  onOpenManglikPicker,
  onOpenConcernPicker,
}: BirthAstrologyFormProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();
  const [showTimePicker, setShowTimePicker] = useState(false);

  const formatTimeInput = (text: string): string => {
    const digits = text.replace(/\D/g, '').slice(0, 4);
    if (digits.length === 0) return '';
    if (digits.length <= 2) {
      const h = parseInt(digits, 10);
      if (h > 12) return '12';
      return digits;
    }
    let h = parseInt(digits.slice(0, 2), 10);
    if (h > 12) h = 12;
    if (h === 0) h = 12;
    const hStr = h < 10 ? `0${h}` : `${h}`;
    let m = parseInt(digits.slice(2), 10);
    if (m > 59) m = 59;
    const mStr = digits.length === 4 ? (m < 10 ? `0${m}` : `${m}`) : digits.slice(2);
    return `${hStr}:${mStr}`;
  };

  return (
    <View style={styles.container}>
      {/* Main Birth Details Card */}
      <View style={[styles.mainCard, { marginTop: scaleWidth(4) }]}>
        {/* 1. Date of Birth */}
        <View style={styles.fieldBlock}>
          <View style={styles.labelRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="calendar-outline" size={scaleFont(15)} color={colors.primary} />
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
              Date of Birth <Text style={styles.requiredAsterisk}>*</Text>
            </Text>
          </View>

          <TextInput
            value={formData.dateOfBirth}
            onChangeText={(text) => onChangeField('dateOfBirth', formatDateInput(text))}
            placeholder="DD / MM / YYYY"
            placeholderTextColor="#A09E9B"
            keyboardType="number-pad"
            maxLength={10}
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
              Birth Time <Text style={styles.requiredAsterisk}>*</Text>
            </Text>
          </View>

          <View style={styles.timeRow}>
            <View style={[styles.timeInputBox, { flex: 1, marginRight: scaleWidth(8) }]}>
              <TouchableOpacity
                onPress={() => setShowTimePicker(true)}
                activeOpacity={0.7}
                style={styles.timePickerIconBtn}
                accessibilityLabel="Open Visual Time Picker"
              >
                <Ionicons name="time-outline" size={scaleFont(18)} color={colors.primary} />
              </TouchableOpacity>
              <TextInput
                value={formData.birthTime}
                onChangeText={(text) => onChangeField('birthTime', formatTimeInput(text))}
                placeholder="HH : MM"
                placeholderTextColor="#A09E9B"
                keyboardType="number-pad"
                maxLength={5}
                style={[styles.timeInputField, { fontSize: scaleFont(14) }]}
              />
            </View>

            {/* Instant AM / PM Segmented Toggle */}
            <View style={styles.periodSegmentContainer}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => onChangeField('birthPeriod', 'AM')}
                style={[
                  styles.periodSegmentBtn,
                  (formData.birthPeriod || 'AM') === 'AM' && styles.periodSegmentBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.periodSegmentText,
                    (formData.birthPeriod || 'AM') === 'AM' && styles.periodSegmentTextActive,
                    { fontSize: scaleFont(12.5) },
                  ]}
                >
                  AM
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => onChangeField('birthPeriod', 'PM')}
                style={[
                  styles.periodSegmentBtn,
                  formData.birthPeriod === 'PM' && styles.periodSegmentBtnActive,
                ]}
              >
                <Text
                  style={[
                    styles.periodSegmentText,
                    formData.birthPeriod === 'PM' && styles.periodSegmentTextActive,
                    { fontSize: scaleFont(12.5) },
                  ]}
                >
                  PM
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* 3. Birth Place */}
        <View style={[styles.fieldBlock, { marginTop: 12 }]}>
          <View style={styles.labelRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="location-outline" size={scaleFont(15)} color={colors.primary} />
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
              Birth Place <Text style={styles.requiredAsterisk}>*</Text>
            </Text>
          </View>

          {/* City & District */}
          <View style={styles.twoColRow}>
            <View style={styles.halfCol}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(11.5) }]}>
                City <Text style={styles.requiredAsterisk}>*</Text>
              </Text>
              <TextInput
                value={formData.birthPlace?.city}
                onChangeText={(t) => onChangeNestedField('birthPlace', 'city', t)}
                placeholder="Enter city"
                placeholderTextColor="#A09E9B"
                style={[styles.input, { fontSize: scaleFont(13) }]}
              />
            </View>

            <View style={styles.halfCol}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(11.5) }]}>
                District <Text style={styles.optionalText}>(Optional)</Text>
              </Text>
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
              <Text style={[styles.subLabel, { fontSize: scaleFont(11.5) }]}>
                State <Text style={styles.optionalText}>(Optional)</Text>
              </Text>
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
              <Text style={[styles.subLabel, { fontSize: scaleFont(11.5) }]}>
                Pincode <Text style={styles.optionalText}>(Optional)</Text>
              </Text>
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
            <Text style={[styles.subLabel, { fontSize: scaleFont(11.5) }]}>
              Country <Text style={styles.optionalText}>(Optional)</Text>
            </Text>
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

      {/* Rashi (Moon Sign) & Nakshatra 2-Column Row */}
      <View style={[styles.mainCard, { marginTop: scaleWidth(12) }]}>
        <View style={styles.twoColRow}>
          {/* Rashi */}
          <View style={styles.halfCol}>
            <View style={styles.labelRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="moon-outline" size={scaleFont(14)} color={colors.primary} />
              </View>
              <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5) }]}>
                Rashi (Moon) <Text style={styles.optionalText}>(Optional)</Text>
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onOpenRashiPicker}
              style={[styles.dropdownBtn, { marginTop: 4 }]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.dropdownText,
                  {
                    fontSize: scaleFont(12),
                    color: formData.rashi ? colors.textDark : '#A09E9B',
                  },
                ]}
              >
                {formData.rashi || 'Select Rashi'}
              </Text>
              <Ionicons name="chevron-down" size={scaleFont(13)} color="#555555" />
            </TouchableOpacity>
          </View>

          {/* Nakshatra */}
          <View style={styles.halfCol}>
            <View style={styles.labelRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="sparkles-outline" size={scaleFont(14)} color={colors.primary} />
              </View>
              <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5) }]}>
                Nakshatra <Text style={styles.optionalText}>(Optional)</Text>
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onOpenNakshatraPicker}
              style={[styles.dropdownBtn, { marginTop: 4 }]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.dropdownText,
                  {
                    fontSize: scaleFont(12),
                    color: formData.nakshatra ? colors.textDark : '#A09E9B',
                  },
                ]}
              >
                {formData.nakshatra || 'Select Star'}
              </Text>
              <Ionicons name="chevron-down" size={scaleFont(13)} color="#555555" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Lagna & Manglik Dosha 2-Column Row */}
        <View style={[styles.twoColRow, { marginTop: 12 }]}>
          {/* Lagna */}
          <View style={styles.halfCol}>
            <View style={styles.labelRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="compass-outline" size={scaleFont(14)} color={colors.primary} />
              </View>
              <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5) }]}>
                Lagna <Text style={styles.optionalText}>(Optional)</Text>
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onOpenLagnaPicker}
              style={[styles.dropdownBtn, { marginTop: 4 }]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.dropdownText,
                  {
                    fontSize: scaleFont(12),
                    color: formData.lagna ? colors.textDark : '#A09E9B',
                  },
                ]}
              >
                {formData.lagna || 'Select Lagna'}
              </Text>
              <Ionicons name="chevron-down" size={scaleFont(13)} color="#555555" />
            </TouchableOpacity>
          </View>

          {/* Manglik Status */}
          <View style={styles.halfCol}>
            <View style={styles.labelRow}>
              <View style={styles.iconCircle}>
                <Ionicons name="flame-outline" size={scaleFont(14)} color={colors.primary} />
              </View>
              <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5) }]}>
                Manglik <Text style={styles.optionalText}>(Optional)</Text>
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onOpenManglikPicker}
              style={[styles.dropdownBtn, { marginTop: 4 }]}
            >
              <Text
                numberOfLines={1}
                style={[
                  styles.dropdownText,
                  {
                    fontSize: scaleFont(12),
                    color: formData.manglikStatus ? colors.textDark : '#A09E9B',
                  },
                ]}
              >
                {formData.manglikStatus || 'Select Status'}
              </Text>
              <Ionicons name="chevron-down" size={scaleFont(13)} color="#555555" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Primary Consultation Topic / Area of Concern */}
        <View style={{ marginTop: 12 }}>
          <View style={styles.labelRow}>
            <View style={styles.iconCircle}>
              <Ionicons name="help-buoy-outline" size={scaleFont(14)} color={colors.primary} />
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(12.5) }]}>
              Primary Consultation Concern <Text style={styles.optionalText}>(Optional)</Text>
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onOpenConcernPicker}
            style={[styles.dropdownBtn, { marginTop: 4 }]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.dropdownText,
                {
                  fontSize: scaleFont(12.5),
                  color: formData.primaryConcern ? colors.textDark : '#A09E9B',
                },
              ]}
            >
              {formData.primaryConcern || 'Select main consultation area'}
            </Text>
            <Ionicons name="chevron-down" size={scaleFont(14)} color="#555555" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Delivery Address Card - Full Card Clickable to Open Saved Addresses Popup */}
      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onAddAddressPress}
        style={[styles.addressCard, { marginTop: scaleWidth(12) }]}
        accessibilityRole="button"
        accessibilityLabel="Delivery Address. Tap to open saved addresses."
      >
        <View style={styles.addressLeft}>
          <View style={styles.iconCircle}>
            <Ionicons name="location" size={scaleFont(16)} color={colors.primary} />
          </View>
          <View style={{ marginLeft: 8, flex: 1 }}>
            <Text style={[styles.addressTitle, { fontSize: scaleFont(13) }]}>
              Delivery Address <Text style={styles.optionalText}>(Optional)</Text>
            </Text>
            <Text style={[styles.addressSubtitle, { fontSize: scaleFont(10.5) }]}>
              {formData.deliveryAddress?.addressLine1
                ? `${formData.deliveryAddress.addressLine1}, ${formData.deliveryAddress.city}`
                : 'For prasad and spiritual product deliveries.'}
            </Text>
          </View>
        </View>

        <View style={styles.addAddressBtn}>
          <Text style={[styles.addAddressText, { fontSize: scaleFont(11) }]}>
            {formData.deliveryAddress?.addressLine1 ? 'Edit Address' : 'Add Address'}
          </Text>
          <Ionicons name="arrow-forward" size={scaleFont(11)} color="#8D6E63" style={{ marginLeft: 4 }} />
        </View>
      </TouchableOpacity>

      <View style={styles.privacyShieldRow}>
        <Ionicons name="shield-checkmark" size={scaleFont(14)} color="#4A6572" />
        <Text style={[styles.privacyText, { fontSize: scaleFont(10.5) }]}>
          Only share birth details with an astrologer when you choose.
        </Text>
      </View>

      {/* Interactive Vedic Time Picker Modal */}
      <VedicTimePickerModal
        visible={showTimePicker}
        onClose={() => setShowTimePicker(false)}
        onConfirm={(time, period) => {
          onChangeField('birthTime', time);
          onChangeField('birthPeriod', period);
        }}
        initialTime={formData.birthTime || '10:30'}
        initialPeriod={formData.birthPeriod || 'AM'}
        title="Select Birth Time"
      />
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
  requiredAsterisk: {
    color: '#E53935',
    fontWeight: 'bold',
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
  timeInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E3DFD7',
    paddingHorizontal: 8,
  },
  timePickerIconBtn: {
    padding: 6,
    marginRight: 4,
  },
  timeInputField: {
    flex: 1,
    paddingVertical: 8,
    fontFamily: typography.sansRegular,
    color: colors.textDark,
  },
  periodSegmentContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3EDE2',
    borderRadius: 8,
    padding: 3,
    borderWidth: 1,
    borderColor: '#E8DFC8',
  },
  periodSegmentBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodSegmentBtnActive: {
    backgroundColor: colors.primary,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 2,
    elevation: 2,
  },
  periodSegmentText: {
    fontFamily: typography.sansBold,
    color: '#666666',
  },
  periodSegmentTextActive: {
    color: '#FFFFFF',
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
