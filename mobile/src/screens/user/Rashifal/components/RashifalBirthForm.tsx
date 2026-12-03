import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  Pressable,
  ActivityIndicator,
} from 'react-native';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
import { AstrologyTranslationDictionary } from '../../../../i18n/astrologyTranslations';
import { formatDateInput } from '../../../../utils/dateValidationUtils';

interface RashifalBirthFormProps {
  strings: AstrologyTranslationDictionary;
  name: string;
  onChangeName: (val: string) => void;
  dob: string;
  onChangeDob: (val: string) => void;
  birthTime: string;
  onChangeBirthTime: (val: string) => void;
  birthPeriod: 'AM' | 'PM';
  onChangeBirthPeriod: (val: 'AM' | 'PM') => void;
  city: string;
  onChangeCity: (val: string) => void;
  district: string;
  onChangeDistrict: (val: string) => void;
  state: string;
  onChangeState: (val: string) => void;
  pincode: string;
  onChangePincode: (val: string) => void;
  country: string;
  onChangeCountry: (val: string) => void;
  onSubmit: () => void;
  isLoading?: boolean;
}

const INDIAN_STATES = [
  'Andhra Pradesh', 'Assam', 'Bihar', 'Delhi', 'Gujarat', 'Karnataka',
  'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Odisha', 'Punjab', 'Rajasthan',
  'Tamil Nadu', 'Telangana', 'Uttar Pradesh', 'West Bengal'
];

const COUNTRIES = ['India', 'Nepal', 'United States', 'United Kingdom', 'Canada', 'Australia'];

export const RashifalBirthForm: React.FC<RashifalBirthFormProps> = ({
  strings,
  name,
  onChangeName,
  dob,
  onChangeDob,
  birthTime,
  onChangeBirthTime,
  birthPeriod,
  onChangeBirthPeriod,
  city,
  onChangeCity,
  district,
  onChangeDistrict,
  state,
  onChangeState,
  pincode,
  onChangePincode,
  country,
  onChangeCountry,
  onSubmit,
  isLoading = false,
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();

  const [activeModal, setActiveModal] = useState<'period' | 'state' | 'country' | null>(null);

  return (
    <View style={styles.container}>
      {/* Section Title */}
      <View style={{ marginTop: scaleHeight(12), marginBottom: scaleHeight(10) }}>
        <Text style={[styles.heading, { fontSize: scaleFont(20) }]}>
          {strings.kundliFormTitle}
        </Text>
        <Text style={[styles.subheading, { fontSize: scaleFont(12.5), marginTop: scaleHeight(3) }]}>
          {strings.rashifalFormSubtitle}
        </Text>
      </View>

      {/* Form Card */}
      <View style={[styles.formCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14) }]}>
        {/* Name */}
        <View style={styles.fieldSection}>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(14), marginBottom: scaleHeight(4) }]}>
            {strings.nameLabel}
          </Text>
          <View style={[styles.inputContainer, { height: scaleHeight(42), borderRadius: scaleWidth(8) }]}>
            <Text style={[styles.inputPrefixIcon, { fontSize: scaleFont(14) }]}>👤</Text>
            <TextInput
              style={[styles.inputField, { fontSize: scaleFont(13) }]}
              placeholder={strings.namePlaceholder}
              placeholderTextColor="#A0AAB8"
              value={name}
              onChangeText={onChangeName}
            />
          </View>
        </View>

        {/* Date of Birth */}
        <View style={[styles.fieldSection, { marginTop: scaleHeight(12) }]}>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(14), marginBottom: scaleHeight(4) }]}>
            {strings.dobLabel}
          </Text>
          <View style={[styles.inputContainer, { height: scaleHeight(42), borderRadius: scaleWidth(8) }]}>
            <Text style={[styles.inputPrefixIcon, { fontSize: scaleFont(14) }]}>📅</Text>
            <TextInput
              style={[styles.inputField, { fontSize: scaleFont(13) }]}
              placeholder={strings.dobPlaceholder}
              placeholderTextColor="#A0AAB8"
              value={dob}
              onChangeText={(text) => onChangeDob(formatDateInput(text))}
              keyboardType="number-pad"
              maxLength={10}
            />
          </View>
        </View>

        {/* Birth Time */}
        <View style={[styles.fieldSection, { marginTop: scaleHeight(12) }]}>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(14), marginBottom: scaleHeight(4) }]}>
            {strings.birthTimeLabel}
          </Text>
          <View style={styles.splitRow}>
            <View style={[styles.inputContainer, styles.splitInputLeft, { height: scaleHeight(42), borderRadius: scaleWidth(8) }]}>
              <Text style={[styles.inputPrefixIcon, { fontSize: scaleFont(14) }]}>🕒</Text>
              <TextInput
                style={[styles.inputField, { fontSize: scaleFont(13) }]}
                placeholder={strings.birthTimePlaceholder}
                placeholderTextColor="#A0AAB8"
                value={birthTime}
                onChangeText={onChangeBirthTime}
              />
            </View>
            <TouchableOpacity
              style={[styles.dropdownSelect, styles.splitInputRight, { height: scaleHeight(42), borderRadius: scaleWidth(8) }]}
              onPress={() => setActiveModal('period')}
              activeOpacity={0.8}
            >
              <Text style={[styles.dropdownValue, { fontSize: scaleFont(13) }]}>
                {birthPeriod}
              </Text>
              <Text style={[styles.dropdownChevron, { fontSize: scaleFont(12) }]}> ⌵</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Birth Place Section */}
        <View style={[styles.fieldSection, { marginTop: scaleHeight(12) }]}>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(14), marginBottom: scaleHeight(4) }]}>
            {strings.birthPlaceLabel}
          </Text>

          {/* City & District */}
          <View style={[styles.twoColRow, { marginTop: scaleHeight(4) }]}>
            <View style={{ flex: 1, marginRight: scaleWidth(6) }}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(12) }]}>{strings.cityLabel}</Text>
              <View style={[styles.inputContainer, { height: scaleHeight(40), borderRadius: scaleWidth(8) }]}>
                <Text style={[styles.inputPrefixIcon, { fontSize: scaleFont(13), color: '#8A141A' }]}>📍</Text>
                <TextInput
                  style={[styles.inputField, { fontSize: scaleFont(12.5) }]}
                  placeholder={strings.cityPlaceholder}
                  placeholderTextColor="#A0AAB8"
                  value={city}
                  onChangeText={onChangeCity}
                />
              </View>
            </View>
            <View style={{ flex: 1, marginLeft: scaleWidth(6) }}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(12) }]}>{strings.districtLabel}</Text>
              <View style={[styles.inputContainer, { height: scaleHeight(40), borderRadius: scaleWidth(8) }]}>
                <Text style={[styles.inputPrefixIcon, { fontSize: scaleFont(13), color: '#8A141A' }]}>📍</Text>
                <TextInput
                  style={[styles.inputField, { fontSize: scaleFont(12.5) }]}
                  placeholder={strings.districtPlaceholder}
                  placeholderTextColor="#A0AAB8"
                  value={district}
                  onChangeText={onChangeDistrict}
                />
              </View>
            </View>
          </View>

          {/* State & Pincode */}
          <View style={[styles.twoColRow, { marginTop: scaleHeight(8) }]}>
            <View style={{ flex: 1, marginRight: scaleWidth(6) }}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(12) }]}>{strings.stateLabel}</Text>
              <TouchableOpacity
                style={[styles.inputContainer, { height: scaleHeight(40), borderRadius: scaleWidth(8), paddingRight: 10 }]}
                onPress={() => setActiveModal('state')}
                activeOpacity={0.8}
              >
                <Text style={[styles.inputPrefixIcon, { fontSize: scaleFont(13), color: '#8A141A' }]}>📍</Text>
                <Text
                  style={[
                    styles.dropdownValue,
                    { flex: 1, fontSize: scaleFont(12) },
                    !state && styles.placeholderText,
                  ]}
                  numberOfLines={1}
                >
                  {state || strings.selectState}
                </Text>
                <Text style={[styles.dropdownChevron, { fontSize: scaleFont(11) }]}>⌵</Text>
              </TouchableOpacity>
            </View>
            <View style={{ flex: 1, marginLeft: scaleWidth(6) }}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(12) }]}>{strings.pincodeLabel}</Text>
              <View style={[styles.inputContainer, { height: scaleHeight(40), borderRadius: scaleWidth(8) }]}>
                <Text style={[styles.inputPrefixIcon, { fontSize: scaleFont(13), color: '#8A141A' }]}>📍</Text>
                <TextInput
                  style={[styles.inputField, { fontSize: scaleFont(12.5) }]}
                  placeholder={strings.pincodePlaceholder}
                  placeholderTextColor="#A0AAB8"
                  value={pincode}
                  onChangeText={onChangePincode}
                  keyboardType="numeric"
                />
              </View>
            </View>
          </View>

          {/* Country */}
          <View style={{ marginTop: scaleHeight(8) }}>
            <Text style={[styles.subLabel, { fontSize: scaleFont(12) }]}>{strings.countryLabel}</Text>
            <TouchableOpacity
              style={[styles.inputContainer, { height: scaleHeight(40), borderRadius: scaleWidth(8), paddingRight: 10 }]}
              onPress={() => setActiveModal('country')}
              activeOpacity={0.8}
            >
              <Text style={[styles.inputPrefixIcon, { fontSize: scaleFont(13), color: '#8A141A' }]}>📍</Text>
              <Text style={[styles.dropdownValue, { flex: 1, fontSize: scaleFont(12) }]}>
                {country || strings.selectCountry}
              </Text>
              <Text style={[styles.dropdownChevron, { fontSize: scaleFont(11) }]}>⌵</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Feature Guidance Card */}
      <View style={[styles.guidanceCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginTop: scaleHeight(14) }]}>
        <Text style={[styles.guidanceTitle, { fontSize: scaleFont(15) }]}>
          {strings.guidanceForEveryDay}
        </Text>

        <View style={[styles.guidanceRow, { marginVertical: scaleHeight(12) }]}>
          {/* Love */}
          <View style={styles.guidanceItem}>
            <View style={[styles.guidanceIconCircle, styles.loveCircle, { width: scaleWidth(38), height: scaleWidth(38), borderRadius: scaleWidth(19) }]}>
              <Text style={{ fontSize: scaleFont(16) }}>❤️</Text>
            </View>
            <Text style={[styles.guidanceLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(4) }]}>
              {strings.guidanceLove}
            </Text>
          </View>

          {/* Career */}
          <View style={styles.guidanceItem}>
            <View style={[styles.guidanceIconCircle, styles.careerCircle, { width: scaleWidth(38), height: scaleWidth(38), borderRadius: scaleWidth(19) }]}>
              <Text style={{ fontSize: scaleFont(16) }}>📊</Text>
            </View>
            <Text style={[styles.guidanceLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(4) }]}>
              {strings.guidanceCareer}
            </Text>
          </View>

          {/* Wellbeing */}
          <View style={styles.guidanceItem}>
            <View style={[styles.guidanceIconCircle, styles.wellbeingCircle, { width: scaleWidth(38), height: scaleWidth(38), borderRadius: scaleWidth(19) }]}>
              <Text style={{ fontSize: scaleFont(16) }}>🪷</Text>
            </View>
            <Text style={[styles.guidanceLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(4) }]}>
              {strings.guidanceWellbeing}
            </Text>
          </View>
        </View>

        <Text style={[styles.guidanceNotice, { fontSize: scaleFont(11) }]}>
          {strings.traditionalGuidanceNotice}
        </Text>
      </View>

      {/* CTA Button */}
      <TouchableOpacity
        style={[styles.primaryButton, { height: scaleHeight(48), borderRadius: scaleWidth(24), marginTop: scaleHeight(16) }]}
        onPress={onSubmit}
        disabled={isLoading}
        activeOpacity={0.88}
      >
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={[styles.primaryButtonText, { fontSize: scaleFont(15) }]}>
            {strings.viewMyRashifalBtn}  →
          </Text>
        )}
      </TouchableOpacity>

      {/* Update details anytime notice */}
      <Text style={[styles.updateNotice, { fontSize: scaleFont(11.5), marginTop: scaleHeight(8), marginBottom: scaleHeight(24) }]}>
        {strings.updateAnytimeNotice}
      </Text>

      {/* Modals for Period, State, Country */}
      <Modal
        visible={activeModal !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setActiveModal(null)}
      >
        <View style={styles.modalOverlay}>
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setActiveModal(null)} />
          <View style={[styles.modalCard, { borderRadius: scaleWidth(14), padding: scaleWidth(16) }]}>
            <Text style={[styles.modalHeading, { fontSize: scaleFont(16), marginBottom: scaleHeight(12) }]}>
              {activeModal === 'period' ? strings.amPmLabel : activeModal === 'state' ? strings.selectState : strings.selectCountry}
            </Text>

            <ScrollView
              showsVerticalScrollIndicator={true}
              nestedScrollEnabled={true}
              keyboardShouldPersistTaps="handled"
            >
              {activeModal === 'period' && (
                <>
                  <TouchableOpacity
                    style={[styles.modalItem, { paddingVertical: scaleHeight(10) }]}
                    onPress={() => {
                      onChangeBirthPeriod('AM');
                      setActiveModal(null);
                    }}
                  >
                    <Text style={[styles.modalItemText, { fontSize: scaleFont(14) }]}>AM</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalItem, { paddingVertical: scaleHeight(10) }]}
                    onPress={() => {
                      onChangeBirthPeriod('PM');
                      setActiveModal(null);
                    }}
                  >
                    <Text style={[styles.modalItemText, { fontSize: scaleFont(14) }]}>PM</Text>
                  </TouchableOpacity>
                </>
              )}

              {activeModal === 'state' &&
                INDIAN_STATES.map((st) => (
                  <TouchableOpacity
                    key={st}
                    style={[styles.modalItem, { paddingVertical: scaleHeight(10) }]}
                    onPress={() => {
                      onChangeState(st);
                      setActiveModal(null);
                    }}
                  >
                    <Text style={[styles.modalItemText, { fontSize: scaleFont(14) }]}>{st}</Text>
                  </TouchableOpacity>
                ))}

              {activeModal === 'country' &&
                COUNTRIES.map((ct) => (
                  <TouchableOpacity
                    key={ct}
                    style={[styles.modalItem, { paddingVertical: scaleHeight(10) }]}
                    onPress={() => {
                      onChangeCountry(ct);
                      setActiveModal(null);
                    }}
                  >
                    <Text style={[styles.modalItemText, { fontSize: scaleFont(14) }]}>{ct}</Text>
                  </TouchableOpacity>
                ))}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  heading: {
    fontFamily: typography.serifBold,
    fontWeight: '700',
    color: '#800000',
  },
  subheading: {
    fontFamily: typography.sansRegular,
    color: '#57534E',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    elevation: 2,
    shadowColor: '#8B0D18',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  fieldSection: {
    width: '100%',
  },
  fieldLabel: {
    fontFamily: typography.serifBold,
    fontWeight: '700',
    color: '#1C1917',
  },
  subLabel: {
    fontFamily: typography.sansSemiBold,
    color: '#44403C',
    fontWeight: '600',
    marginBottom: 4,
  },
  inputContainer: {
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: '#E8DFCE',
    paddingHorizontal: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputPrefixIcon: {
    marginRight: 8,
  },
  inputField: {
    flex: 1,
    fontFamily: typography.sansRegular,
    color: '#1E293B',
    padding: 0,
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  splitInputLeft: {
    flex: 2,
    borderTopRightRadius: 0,
    borderBottomRightRadius: 0,
  },
  splitInputRight: {
    flex: 1,
    borderLeftWidth: 0,
    borderTopLeftRadius: 0,
    borderBottomLeftRadius: 0,
  },
  dropdownSelect: {
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: '#E8DFCE',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownValue: {
    fontFamily: typography.sansMedium,
    color: '#1E293B',
    fontWeight: '500',
  },
  dropdownChevron: {
    color: '#64748B',
    fontWeight: '700',
  },
  placeholderText: {
    color: '#A0AAB8',
  },
  twoColRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  guidanceCard: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#EFE3C3',
    alignItems: 'center',
  },
  guidanceTitle: {
    fontFamily: typography.serifBold,
    fontWeight: '700',
    color: '#800000',
  },
  guidanceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-around',
    width: '100%',
  },
  guidanceItem: {
    alignItems: 'center',
    flex: 1,
  },
  guidanceIconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  loveCircle: {
    backgroundColor: '#FDECEF',
  },
  careerCircle: {
    backgroundColor: '#FEF3C7',
  },
  wellbeingCircle: {
    backgroundColor: '#F3E8FF',
  },
  guidanceLabel: {
    fontFamily: typography.sansSemiBold,
    color: '#1E293B',
    fontWeight: '600',
  },
  guidanceNotice: {
    fontFamily: typography.sansRegular,
    color: '#78716C',
    textAlign: 'center',
  },
  primaryButton: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  primaryButtonText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  updateNotice: {
    fontFamily: typography.sansRegular,
    color: '#78716C',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    width: '84%',
    maxHeight: '70%',
    elevation: 6,
  },
  modalHeading: {
    fontFamily: typography.serifBold,
    fontWeight: '700',
    color: '#800000',
  },
  modalItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalItemText: {
    fontFamily: typography.sansMedium,
    color: '#1E293B',
    fontWeight: '500',
  },
});
