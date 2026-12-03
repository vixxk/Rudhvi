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
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { AstrologyTranslationDictionary } from '../../../../i18n/astrologyTranslations';
import VedicTimePickerModal from '../../common/VedicTimePickerModal';
import { formatDateInput } from '../../../../utils/dateValidationUtils';

interface KundliBirthFormProps {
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

export const KundliBirthForm: React.FC<KundliBirthFormProps> = ({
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
      {/* Section Title */}
      <View style={{ marginTop: scaleHeight(16), marginBottom: scaleHeight(12) }}>
        <Text style={[styles.heading, { fontSize: scaleFont(23) }]}>
          {strings.kundliFormTitle}
        </Text>
        <Text style={[styles.subheading, { fontSize: scaleFont(13), marginTop: scaleHeight(2) }]}>
          {strings.kundliFormSubtitle}
        </Text>
      </View>

      {/* Form Card */}
      <View style={[styles.formCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14) }]}>
        {/* Name Row */}
        <View style={styles.fieldSection}>
          <View style={styles.labelRow}>
            <View style={[styles.iconBadge, { width: scaleWidth(28), height: scaleWidth(28), borderRadius: scaleWidth(14) }]}>
              <Text style={{ fontSize: scaleFont(13) }}>👤</Text>
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(14), marginLeft: scaleWidth(8) }]}>
              {strings.nameLabel}
            </Text>
          </View>
          <TextInput
            style={[styles.input, { height: scaleHeight(42), borderRadius: scaleWidth(8), fontSize: scaleFont(13) }]}
            placeholder={strings.namePlaceholder}
            placeholderTextColor="#A0AAB8"
            value={name}
            onChangeText={onChangeName}
          />
        </View>

        {/* Date of Birth Row */}
        <View style={[styles.fieldSection, { marginTop: scaleHeight(12) }]}>
          <View style={styles.labelRow}>
            <View style={[styles.iconBadge, { width: scaleWidth(28), height: scaleWidth(28), borderRadius: scaleWidth(14) }]}>
              <Text style={{ fontSize: scaleFont(13) }}>📅</Text>
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(14), marginLeft: scaleWidth(8) }]}>
              {strings.dobLabel}
            </Text>
          </View>
          <TextInput
            style={[styles.input, { height: scaleHeight(42), borderRadius: scaleWidth(8), fontSize: scaleFont(13) }]}
            placeholder={strings.dobPlaceholder}
            placeholderTextColor="#A0AAB8"
            value={dob}
            onChangeText={(text) => onChangeDob(formatDateInput(text))}
            keyboardType="number-pad"
            maxLength={10}
          />
        </View>

        {/* Birth Time Row */}
        <View style={[styles.fieldSection, { marginTop: scaleHeight(12) }]}>
          <View style={styles.labelRow}>
            <View style={[styles.iconBadge, { width: scaleWidth(28), height: scaleWidth(28), borderRadius: scaleWidth(14) }]}>
              <Text style={{ fontSize: scaleFont(13) }}>🕒</Text>
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(14), marginLeft: scaleWidth(8) }]}>
              {strings.birthTimeLabel}
            </Text>
          </View>
          <View style={styles.splitRow}>
            <View style={[styles.timeInputBox, { height: scaleHeight(42), borderRadius: scaleWidth(8), flex: 1, marginRight: scaleWidth(8) }]}>
              <TouchableOpacity
                onPress={() => setShowTimePicker(true)}
                activeOpacity={0.7}
                style={styles.timeIconBtn}
                accessibilityLabel="Open Visual Time Picker"
              >
                <Ionicons name="time-outline" size={scaleFont(18)} color="#800000" />
              </TouchableOpacity>
              <TextInput
                style={[styles.timeInputText, { fontSize: scaleFont(13.5) }]}
                placeholder="HH : MM"
                placeholderTextColor="#A0AAB8"
                keyboardType="number-pad"
                maxLength={5}
                value={birthTime}
                onChangeText={(text) => onChangeBirthTime(formatTimeInput(text))}
              />
            </View>

            {/* Direct Segmented AM/PM Toggle */}
            <View style={[styles.periodSegmentBox, { height: scaleHeight(42), borderRadius: scaleWidth(8) }]}>
              <TouchableOpacity
                style={[
                  styles.periodToggleBtn,
                  birthPeriod === 'AM' && styles.periodToggleBtnActive,
                ]}
                onPress={() => onChangeBirthPeriod('AM')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.periodToggleText,
                    birthPeriod === 'AM' && styles.periodToggleTextActive,
                    { fontSize: scaleFont(12.5) },
                  ]}
                >
                  AM
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.periodToggleBtn,
                  birthPeriod === 'PM' && styles.periodToggleBtnActive,
                ]}
                onPress={() => onChangeBirthPeriod('PM')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.periodToggleText,
                    birthPeriod === 'PM' && styles.periodToggleTextActive,
                    { fontSize: scaleFont(12.5) },
                  ]}
                >
                  PM
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Birth Place Section */}
        <View style={[styles.fieldSection, { marginTop: scaleHeight(12) }]}>
          <View style={styles.labelRow}>
            <View style={[styles.iconBadge, { width: scaleWidth(28), height: scaleWidth(28), borderRadius: scaleWidth(14) }]}>
              <Text style={{ fontSize: scaleFont(13) }}>📍</Text>
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(14), marginLeft: scaleWidth(8) }]}>
              {strings.birthPlaceLabel}
            </Text>
          </View>

          {/* City & District */}
          <View style={[styles.twoColRow, { marginTop: scaleHeight(6) }]}>
            <View style={{ flex: 1, marginRight: scaleWidth(6) }}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(12) }]}>{strings.cityLabel}</Text>
              <TextInput
                style={[styles.input, { height: scaleHeight(40), borderRadius: scaleWidth(8), fontSize: scaleFont(12.5) }]}
                placeholder={strings.cityPlaceholder}
                placeholderTextColor="#A0AAB8"
                value={city}
                onChangeText={onChangeCity}
              />
            </View>
            <View style={{ flex: 1, marginLeft: scaleWidth(6) }}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(12) }]}>{strings.districtLabel}</Text>
              <TextInput
                style={[styles.input, { height: scaleHeight(40), borderRadius: scaleWidth(8), fontSize: scaleFont(12.5) }]}
                placeholder={strings.districtPlaceholder}
                placeholderTextColor="#A0AAB8"
                value={district}
                onChangeText={onChangeDistrict}
              />
            </View>
          </View>

          {/* State & Pincode */}
          <View style={[styles.twoColRow, { marginTop: scaleHeight(8) }]}>
            <View style={{ flex: 1, marginRight: scaleWidth(6) }}>
              <Text style={[styles.subLabel, { fontSize: scaleFont(12) }]}>{strings.stateLabel}</Text>
              <TouchableOpacity
                style={[styles.dropdownSelect, { height: scaleHeight(40), borderRadius: scaleWidth(8) }]}
                onPress={() => setActiveModal('state')}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.dropdownValue,
                    { fontSize: scaleFont(12) },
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
              <TextInput
                style={[styles.input, { height: scaleHeight(40), borderRadius: scaleWidth(8), fontSize: scaleFont(12.5) }]}
                placeholder={strings.pincodePlaceholder}
                placeholderTextColor="#A0AAB8"
                value={pincode}
                onChangeText={onChangePincode}
                keyboardType="numeric"
              />
            </View>
          </View>

          {/* Country */}
          <View style={{ marginTop: scaleHeight(8) }}>
            <Text style={[styles.subLabel, { fontSize: scaleFont(12) }]}>{strings.countryLabel}</Text>
            <TouchableOpacity
              style={[styles.dropdownSelect, { height: scaleHeight(40), borderRadius: scaleWidth(8) }]}
              onPress={() => setActiveModal('country')}
              activeOpacity={0.8}
            >
              <Text style={[styles.dropdownValue, { fontSize: scaleFont(12) }]}>
                {country || strings.selectCountry}
              </Text>
              <Text style={[styles.dropdownChevron, { fontSize: scaleFont(11) }]}>⌵</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Notice Banner */}
      <View style={[styles.noticeCard, { borderRadius: scaleWidth(10), padding: scaleWidth(10), marginVertical: scaleHeight(12) }]}>
        <Text style={[styles.noticeIcon, { fontSize: scaleFont(15) }]}>🕒</Text>
        <Text style={[styles.noticeText, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(8) }]}>
          {strings.accurateTimeNotice}
        </Text>
      </View>

      {/* Lotus divider & Tag Badges */}
      <View style={[styles.dividerSection, { marginVertical: scaleHeight(6) }]}>
        <View style={styles.motifLine} />
        <Text style={[styles.lotusSymbol, { fontSize: scaleFont(18) }]}>🪷</Text>
        <View style={styles.motifLine} />
      </View>

      <View style={[styles.tagsPillContainer, { borderRadius: scaleWidth(16), paddingVertical: scaleHeight(6), paddingHorizontal: scaleWidth(14) }]}>
        <Text style={[styles.tagText, { fontSize: scaleFont(12.5) }]}>{strings.tagLagna}</Text>
        <Text style={styles.tagDot}> • </Text>
        <Text style={[styles.tagText, { fontSize: scaleFont(12.5) }]}>{strings.tagRashi}</Text>
        <Text style={styles.tagDot}> • </Text>
        <Text style={[styles.tagText, { fontSize: scaleFont(12.5) }]}>{strings.tagNakshatra}</Text>
      </View>

      {/* CTA Button */}
      <TouchableOpacity
        style={[styles.primaryButton, { height: scaleHeight(48), borderRadius: scaleWidth(10), marginTop: scaleHeight(14) }]}
        onPress={onSubmit}
        disabled={isLoading}
        activeOpacity={0.88}
      >
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" size="small" />
        ) : (
          <Text style={[styles.primaryButtonText, { fontSize: scaleFont(15) }]}>
            {strings.generateKundliBtn}  →
          </Text>
        )}
      </TouchableOpacity>

      {/* Privacy Notice */}
      <View style={[styles.privacyRow, { marginTop: scaleHeight(8), marginBottom: scaleHeight(24) }]}>
        <Text style={[styles.lockIcon, { fontSize: scaleFont(12) }]}>🔒</Text>
        <Text style={[styles.privacyText, { fontSize: scaleFont(11), marginLeft: scaleWidth(4) }]}>
          {strings.kundliPrivateNotice}
        </Text>
      </View>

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
                    <Text style={[styles.modalItemText, { fontSize: scaleFont(14) }]}>AM (Morning)</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.modalItem, { paddingVertical: scaleHeight(10) }]}
                    onPress={() => {
                      onChangeBirthPeriod('PM');
                      setActiveModal(null);
                    }}
                  >
                    <Text style={[styles.modalItemText, { fontSize: scaleFont(14) }]}>PM (Afternoon / Evening)</Text>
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

      {/* Visual Vedic Time Picker Modal */}
      <VedicTimePickerModal
        visible={showTimePicker}
        onClose={() => setShowTimePicker(false)}
        onConfirm={(time, period) => {
          onChangeBirthTime(time);
          onChangeBirthPeriod(period);
        }}
        initialTime={birthTime || '10:30'}
        initialPeriod={birthPeriod || 'AM'}
        title="Select Birth Time"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  heading: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  subheading: {
    color: '#4B6B94',
  },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#EFE7DA',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  fieldSection: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  iconBadge: {
    backgroundColor: '#FDECEF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fieldLabel: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#1E293B',
  },
  subLabel: {
    color: '#1E293B',
    fontWeight: '600',
    marginBottom: 4,
  },
  input: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    color: '#1E293B',
  },
  splitRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeInputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 8,
  },
  timeIconBtn: {
    padding: 6,
    marginRight: 4,
  },
  timeInputText: {
    flex: 1,
    color: '#1E293B',
    paddingVertical: 4,
  },
  periodSegmentBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3EDE2',
    borderWidth: 1,
    borderColor: '#E8DFC8',
    padding: 3,
  },
  periodToggleBtn: {
    paddingHorizontal: 12,
    height: '100%',
    borderRadius: 6,
    alignItems: 'center',
    justifyContent: 'center',
  },
  periodToggleBtnActive: {
    backgroundColor: '#8B0D18',
  },
  periodToggleText: {
    fontWeight: '700',
    color: '#666666',
  },
  periodToggleTextActive: {
    color: '#FFFFFF',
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
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownValue: {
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
  noticeCard: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#EFE3C3',
    flexDirection: 'row',
    alignItems: 'center',
  },
  noticeIcon: {
    color: '#D48806',
  },
  noticeText: {
    color: '#3B4D66',
    flex: 1,
    fontWeight: '500',
  },
  dividerSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  motifLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E7DFD0',
  },
  lotusSymbol: {
    marginHorizontal: 12,
    color: '#D48806',
  },
  tagsPillContainer: {
    backgroundColor: '#FFF8ED',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  tagText: {
    color: '#8A141A',
    fontWeight: '700',
  },
  tagDot: {
    color: '#D48806',
    fontWeight: '800',
  },
  primaryButton: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  privacyRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  lockIcon: {
    color: '#64748B',
  },
  privacyText: {
    color: '#64748B',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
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
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  modalItem: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalItemText: {
    color: '#1E293B',
    fontWeight: '500',
  },
});
