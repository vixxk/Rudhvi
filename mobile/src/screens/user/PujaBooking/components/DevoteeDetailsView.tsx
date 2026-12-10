import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TextInput,
  TouchableOpacity,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { Devotee, PujaPackage } from '../../../../types/pujaBooking';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { PujaBookingStepper } from './PujaBookingStepper';
import { RitualImage } from './PujaDetailsView';
import { SavedAddress } from '../../Shop/components/CartView';

interface DevoteeDetailsViewProps {
  strings: PujaTranslationDictionary;
  pujaTitle?: string;
  pujaImage?: any;
  selectedPackage: PujaPackage | null;
  devotees: Devotee[];
  onChangeDevotees: (devotees: Devotee[]) => void;
  contactPhone: string;
  onChangeContactPhone: (phone: string) => void;
  contactEmail: string;
  onChangeContactEmail: (email: string) => void;
  requiresShipping?: boolean;
  selectedAddress?: SavedAddress | null;
  onOpenAddressModal?: () => void;
  onBackToPackages: () => void;
  onContinue: () => void;
}

export const DevoteeDetailsView: React.FC<DevoteeDetailsViewProps> = ({
  strings,
  pujaTitle = '',
  pujaImage,
  selectedPackage,
  devotees,
  onChangeDevotees,
  contactPhone,
  onChangeContactPhone,
  contactEmail,
  onChangeContactEmail,
  requiresShipping = false,
  selectedAddress = null,
  onOpenAddressModal,
  onBackToPackages,
  onContinue,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  const [genderPickerIndex, setGenderPickerIndex] = useState<number | null>(null);

  // Validation: Every devotee slot must have name and gender filled, and address if shipping needed
  const isDevoteeDetailsFilled = useMemo(() => {
    if (!devotees || devotees.length === 0) return false;
    const devoteesValid = devotees.every(
      (d) => Boolean(d.name && d.name.trim().length > 0) && Boolean(d.gender && d.gender.trim().length > 0)
    );
    if (requiresShipping && !selectedAddress) return false;
    return devoteesValid;
  }, [devotees, requiresShipping, selectedAddress]);

  // Update a specific devotee field
  const updateDevotee = (index: number, field: keyof Devotee, value: string) => {
    const updated = [...devotees];
    updated[index] = { ...updated[index], [field]: value };
    onChangeDevotees(updated);
  };

  const genderOptions = [
    { label: strings.male, value: 'Male' },
    { label: strings.female, value: 'Female' },
    { label: strings.otherGender, value: 'Other' },
  ];

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <View style={{ marginTop: scaleHeight(12), marginBottom: scaleHeight(10) }}>
          <Text style={[styles.sectionOverline, { fontSize: scaleFont(11) }]}>
            {strings.sacredPujaBooking}
          </Text>
          <Text style={[styles.mainHeading, { fontSize: scaleFont(23), marginVertical: scaleHeight(2) }]}>
            {strings.completeYourSankalp}
          </Text>
          <Text style={[styles.subHeading, { fontSize: scaleFont(13) }]}>
            {strings.enterSankalpDetails}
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
            <View style={styles.summaryPackageRow}>
              <Text style={[styles.summaryPackageName, { fontSize: scaleFont(12) }]}>
                {selectedPackage ? `${selectedPackage.name} • ${selectedPackage.devoteeLabel}` : '—'}
              </Text>
              <TouchableOpacity onPress={onBackToPackages} activeOpacity={0.7}>
                <Text style={[styles.changeButtonText, { fontSize: scaleFont(12), marginLeft: scaleWidth(8) }]}>
                  {strings.change}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={[styles.summaryPrice, { fontSize: scaleFont(18) }]}>
            ₹{(selectedPackage?.price || 0).toLocaleString('en-IN')}
          </Text>
        </View>

        {/* Stepper (1 Package — 2 Sankalp — 3 Payment) */}
        <PujaBookingStepper
          currentStep="sankalp"
          strings={strings}
          onStepPress={(step) => {
            if (step === 'package') onBackToPackages();
          }}
          style={{ marginBottom: scaleHeight(16) }}
        />

        {/* Step 1 of 3 Heading */}
        <View style={{ marginBottom: scaleHeight(12) }}>
          <Text style={[styles.stepNumberTag, { fontSize: scaleFont(11) }]}>
            {strings.stepOneOfThree}
          </Text>
          <Text style={[styles.stepHeading, { fontSize: scaleFont(22), marginVertical: scaleHeight(2) }]}>
            {strings.devoteeDetails}
          </Text>
          <Text style={[styles.stepSubtitle, { fontSize: scaleFont(12) }]}>
            {strings.enterSankalpDetails}
          </Text>
        </View>

        {/* Devotees Forms */}
        {devotees.map((devotee, index) => (
          <View
            key={index}
            style={[styles.devoteeCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginBottom: scaleHeight(14) }]}
          >
            {/* Devotee Header */}
            <View style={styles.devoteeCardHeader}>
              <Text style={[styles.devoteeIcon, { fontSize: scaleFont(16) }]}>👤</Text>
              <Text style={[styles.devoteeTitle, { fontSize: scaleFont(16), marginLeft: scaleWidth(8) }]}>
                {strings.devoteeNumber} {index + 1}
              </Text>
            </View>

            {/* Full Name Input */}
            <View style={{ marginTop: scaleHeight(10) }}>
              <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>
                {strings.fullName} *
              </Text>
              <TextInput
                style={[styles.textInput, { height: scaleHeight(42), borderRadius: scaleWidth(8), fontSize: scaleFont(13) }]}
                placeholder={strings.fullNamePlaceholder}
                placeholderTextColor="#A0AAB8"
                value={devotee.name}
                onChangeText={(val) => updateDevotee(index, 'name', val)}
              />
            </View>

            {/* Gender Picker */}
            <View style={{ marginTop: scaleHeight(10) }}>
              <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>
                {strings.gender} *
              </Text>
              <TouchableOpacity
                style={[styles.dropdownTrigger, { height: scaleHeight(42), borderRadius: scaleWidth(8) }]}
                onPress={() => setGenderPickerIndex(index)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.dropdownValue,
                    { fontSize: scaleFont(13) },
                    !devotee.gender && styles.dropdownPlaceholder,
                  ]}
                >
                  {devotee.gender || strings.selectGender}
                </Text>
                <Text style={[styles.dropdownChevron, { fontSize: scaleFont(13) }]}>⌵</Text>
              </TouchableOpacity>
            </View>

            {/* Gotra Input */}
            <View style={{ marginTop: scaleHeight(10) }}>
              <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>{strings.gotra}</Text>
              <TextInput
                style={[styles.textInput, { height: scaleHeight(42), borderRadius: scaleWidth(8), fontSize: scaleFont(13) }]}
                placeholder={strings.gotraPlaceholder}
                placeholderTextColor="#A0AAB8"
                value={devotee.gotra}
                onChangeText={(val) => updateDevotee(index, 'gotra', val)}
              />
            </View>
          </View>
        ))}

        {/* Contact Details Card (Optional) */}
        <View style={[styles.devoteeCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginBottom: scaleHeight(14) }]}>
          <View style={styles.devoteeCardHeader}>
            <Text style={[styles.devoteeIcon, { fontSize: scaleFont(16) }]}>📞</Text>
            <Text style={[styles.devoteeTitle, { fontSize: scaleFont(16), marginLeft: scaleWidth(8) }]}>
              {strings.contactDetails}{' '}
              <Text style={{ fontSize: scaleFont(11), color: '#94A3B8', fontWeight: '400' }}>(Optional)</Text>
            </Text>
          </View>

          <View style={{ marginTop: scaleHeight(10) }}>
            <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>{strings.phone}</Text>
            <TextInput
              style={[styles.textInput, { height: scaleHeight(42), borderRadius: scaleWidth(8), fontSize: scaleFont(13) }]}
              value={contactPhone}
              onChangeText={onChangeContactPhone}
              placeholder="+91 98765 00000"
              placeholderTextColor="#A0AAB8"
              keyboardType="phone-pad"
            />
          </View>

          <View style={{ marginTop: scaleHeight(10) }}>
            <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>{strings.email}</Text>
            <TextInput
              style={[styles.textInput, { height: scaleHeight(42), borderRadius: scaleWidth(8), fontSize: scaleFont(13) }]}
              value={contactEmail}
              onChangeText={onChangeContactEmail}
              placeholder="devotee@example.com"
              placeholderTextColor="#A0AAB8"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
        </View>

        {/* Prasad Delivery Address Card (When ritual includes shipping) */}
        {requiresShipping && (
          <View
            style={[
              styles.devoteeCard,
              {
                borderRadius: scaleWidth(14),
                padding: scaleWidth(14),
                marginBottom: scaleHeight(14),
                borderWidth: selectedAddress ? 1 : 1.5,
                borderColor: selectedAddress ? '#E2E8F0' : '#D97706',
              },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: scaleWidth(8) }}>
              <View style={[styles.devoteeCardHeader, { flex: 1, flexShrink: 1 }]}>
                <Ionicons name="location" size={scaleFont(17)} color="#800000" />
                <Text
                  numberOfLines={2}
                  style={[styles.devoteeTitle, { fontSize: scaleFont(15.5), marginLeft: scaleWidth(7), flexShrink: 1 }]}
                >
                  {strings.deliveryAddressTitle || 'Prasad Delivery Address'}
                </Text>
              </View>
              {selectedAddress && (
                <TouchableOpacity
                  onPress={onOpenAddressModal}
                  activeOpacity={0.75}
                  accessibilityRole="button"
                  accessibilityLabel={strings.changeAddress || 'Change Address'}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    flexShrink: 0,
                    backgroundColor: '#FFF1F2',
                    borderWidth: 1,
                    borderColor: '#FECDD3',
                    borderRadius: scaleWidth(20),
                    paddingVertical: scaleHeight(5),
                    paddingHorizontal: scaleWidth(10),
                  }}
                >
                  <Ionicons name="create-outline" size={scaleFont(13)} color="#800000" style={{ marginRight: scaleWidth(4) }} />
                  <Text style={{ fontSize: scaleFont(11.5), color: '#800000', fontWeight: '700' }}>
                    {strings.changeAddress || 'Change Address'}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <Text style={{ fontSize: scaleFont(11.5), color: '#64748B', marginTop: scaleHeight(4), marginBottom: scaleHeight(10) }}>
              {strings.deliveryAddressSubtitle || 'Sacred Prasad, holy thread & vibhuti will be delivered here'}
            </Text>

            {selectedAddress ? (
              <View
                style={{
                  backgroundColor: '#FAF8F5',
                  borderRadius: scaleWidth(10),
                  padding: scaleWidth(12),
                  borderWidth: 1,
                  borderColor: '#EFE6D8',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(4) }}>
                  <View
                    style={{
                      backgroundColor: '#800000',
                      paddingHorizontal: scaleWidth(8),
                      paddingVertical: scaleHeight(2),
                      borderRadius: scaleWidth(4),
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: scaleFont(10), fontWeight: '700', textTransform: 'uppercase' }}>
                      {selectedAddress.label || 'Home'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: scaleFont(13), fontWeight: '700', color: '#1E293B', marginLeft: scaleWidth(8) }}>
                    {selectedAddress.fullName || devotees[0]?.name || 'Devotee'}
                  </Text>
                </View>

                <Text style={{ fontSize: scaleFont(12.5), color: '#475569', lineHeight: scaleFont(17) }}>
                  {[selectedAddress.addressLine1, selectedAddress.addressLine2, selectedAddress.city, `${selectedAddress.state} - ${selectedAddress.pincode}`]
                    .filter(Boolean)
                    .join(', ')}
                </Text>

                {(selectedAddress.phoneNumber || contactPhone) ? (
                  <Text style={{ fontSize: scaleFont(11.5), color: '#64748B', marginTop: scaleHeight(5) }}>
                    📞 {selectedAddress.phoneNumber || contactPhone}
                  </Text>
                ) : null}
              </View>
            ) : (
              <View
                style={{
                  backgroundColor: '#FFFBEB',
                  borderRadius: scaleWidth(10),
                  padding: scaleWidth(14),
                  borderWidth: 1,
                  borderColor: '#FDE68A',
                  alignItems: 'center',
                }}
              >
                <Text style={{ fontSize: scaleFont(13), color: '#92400E', fontWeight: '700', textAlign: 'center' }}>
                  {strings.noDeliveryAddress || 'No delivery address selected'}
                </Text>
                <Text style={{ fontSize: scaleFont(11.5), color: '#B45309', textAlign: 'center', marginTop: scaleHeight(3), marginBottom: scaleHeight(12) }}>
                  {strings.addressRequiredError || 'Please add or select a delivery address for sacred prasad delivery.'}
                </Text>
                <TouchableOpacity
                  style={{
                    backgroundColor: '#800000',
                    paddingHorizontal: scaleWidth(18),
                    paddingVertical: scaleHeight(10),
                    borderRadius: scaleWidth(8),
                  }}
                  onPress={onOpenAddressModal}
                  activeOpacity={0.88}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: scaleFont(12.5), fontWeight: '700' }}>
                    {strings.addDeliveryAddress || '+ Add Delivery Address'}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* Lotus Motif Divider */}
        <View style={[styles.lotusMotif, { marginVertical: scaleHeight(14) }]}>
          <View style={styles.motifLine} />
          <Text style={[styles.motifIcon, { fontSize: scaleFont(18) }]}>🪷</Text>
          <View style={styles.motifLine} />
        </View>
      </ScrollView>

      {/* Gender Selection Modal */}
      <Modal
        visible={genderPickerIndex !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setGenderPickerIndex(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setGenderPickerIndex(null)}
        >
          <View style={[styles.modalContent, { borderRadius: scaleWidth(14), padding: scaleWidth(16) }]}>
            <Text style={[styles.modalTitle, { fontSize: scaleFont(16), marginBottom: scaleHeight(12) }]}>
              {strings.selectGender}
            </Text>
            {genderOptions.map((opt) => (
              <TouchableOpacity
                key={opt.value}
                style={[styles.modalOption, { paddingVertical: scaleHeight(12) }]}
                onPress={() => {
                  if (genderPickerIndex !== null) {
                    updateDevotee(genderPickerIndex, 'gender', opt.value);
                    setGenderPickerIndex(null);
                  }
                }}
              >
                <Text style={[styles.modalOptionText, { fontSize: scaleFont(14) }]}>{opt.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Sticky Bottom Footer */}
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
        {!isDevoteeDetailsFilled && (
          <View style={styles.inlineValidationRow}>
            <Ionicons name="information-circle-outline" size={scaleFont(14)} color="#B45309" />
            <Text style={[styles.inlineValidationText, { fontSize: scaleFont(11), marginLeft: scaleWidth(4) }]}>
              {requiresShipping && !selectedAddress
                ? (strings.addressRequiredError || 'Please select a delivery address for sacred prasad delivery')
                : 'Please fill full name and select gender for each devotee to proceed'}
            </Text>
          </View>
        )}
        <View style={styles.bottomBarButtonsRow}>
          <TouchableOpacity
            style={[styles.backButton, { height: scaleHeight(40), borderRadius: scaleWidth(8), paddingHorizontal: scaleWidth(14) }]}
            onPress={onBackToPackages}
            activeOpacity={0.7}
          >
            <Text style={[styles.backButtonText, { fontSize: scaleFont(13) }]}>← {strings.back}</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.continueButton,
              { height: scaleHeight(44), borderRadius: scaleWidth(8), paddingHorizontal: scaleWidth(24) },
              !isDevoteeDetailsFilled && styles.continueButtonDisabled,
            ]}
            onPress={onContinue}
            disabled={!isDevoteeDetailsFilled}
            activeOpacity={0.88}
          >
            <Text
              style={[
                styles.continueButtonText,
                { fontSize: scaleFont(14) },
                !isDevoteeDetailsFilled && styles.continueButtonTextDisabled,
              ]}
            >
              {strings.continue}  →
            </Text>
          </TouchableOpacity>
        </View>
      </View>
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
  summaryPackageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  summaryPackageName: {
    color: '#1E293B',
    fontWeight: '700',
  },
  changeButtonText: {
    color: '#D48806',
    fontWeight: '700',
    textDecorationLine: 'underline',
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
  stepCircleInactive: {
    backgroundColor: '#FFF6E9',
    borderWidth: 1,
    borderColor: '#D4C7A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTextInactive: {
    color: '#7C818C',
    fontWeight: '600',
  },
  stepLabelInactive: {
    color: '#7C818C',
    fontWeight: '500',
  },
  stepNumberTag: {
    color: '#D48806',
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  stepHeading: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  stepSubtitle: {
    color: '#555E6D',
  },
  devoteeCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDE5D5',
  },
  devoteeCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingBottom: 4,
  },
  devoteeIcon: {
    color: '#800000',
  },
  devoteeTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  inputLabel: {
    color: '#334155',
    fontWeight: '600',
    marginBottom: 4,
  },
  textInput: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    color: '#1E293B',
  },
  dropdownTrigger: {
    backgroundColor: '#FAFAF9',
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
  dropdownPlaceholder: {
    color: '#94A3B8',
  },
  dropdownChevron: {
    color: '#64748B',
    fontWeight: '700',
  },
  lotusMotif: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  motifLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#E7DFD0',
  },
  motifIcon: {
    marginHorizontal: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    width: '80%',
    elevation: 6,
  },
  modalTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  modalOption: {
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalOptionText: {
    color: '#1E293B',
    fontWeight: '500',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EFE9DE',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: -3 },
  },
  inlineValidationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    alignSelf: 'center',
  },
  inlineValidationText: {
    color: '#B45309',
    fontWeight: '500',
  },
  bottomBarButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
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
  continueButton: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  continueButtonDisabled: {
    backgroundColor: '#E2E8F0',
    borderColor: '#CBD5E1',
    shadowOpacity: 0,
    elevation: 0,
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  continueButtonTextDisabled: {
    color: '#94A3B8',
  },
});
