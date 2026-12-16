import React, { useMemo, useRef, useState } from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
import { Devotee } from '../../../../types/pujaBooking';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { RitualImage } from '../../PujaBooking/components/PujaDetailsView';
import { SavedAddress } from '../../Shop/components/CartView';
import { KeyboardTargetViewRef, useKeyboardAwareScroll } from '../../common/useKeyboardAwareScroll';
import { ChadhavaSelectedCartItem } from '../types';
import { ChadhavaStageRibbon } from './ChadhavaStageRibbon';

interface ChadhavaSankalpViewProps {
  strings: PujaTranslationDictionary;
  currentLanguage?: string;
  chadhavaTitle: string;
  chadhavaSubtitle?: string;
  chadhavaImage?: any;
  selectedItems: ChadhavaSelectedCartItem[];
  devotees: Devotee[];
  onChangeDevotees: (devotees: Devotee[]) => void;
  contactPhone: string;
  onChangeContactPhone: (phone: string) => void;
  contactEmail: string;
  onChangeContactEmail: (email: string) => void;
  requiresShipping?: boolean;
  selectedAddress?: SavedAddress | null;
  onOpenAddressModal?: () => void;
  onBackToOfferings: () => void;
  onContinue: () => void;
}

export const ChadhavaSankalpView: React.FC<ChadhavaSankalpViewProps> = ({
  strings,
  currentLanguage = 'English',
  chadhavaTitle,
  chadhavaSubtitle,
  chadhavaImage,
  selectedItems,
  devotees,
  onChangeDevotees,
  contactPhone,
  onChangeContactPhone,
  contactEmail,
  onChangeContactEmail,
  requiresShipping = false,
  selectedAddress = null,
  onOpenAddressModal,
  onBackToOfferings,
  onContinue,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);
  const {
    scrollViewRef,
    isKeyboardVisible,
    effectiveKeyboardPadding,
    onRootLayout,
    onScroll,
    keepElementAboveKeyboard,
  } = useKeyboardAwareScroll();

  const [genderPickerIndex, setGenderPickerIndex] = useState<number | null>(null);
  const targetRefs = useRef<Record<string, KeyboardTargetViewRef>>({});
  const getTargetRef = (key: string): KeyboardTargetViewRef => {
    if (!targetRefs.current[key]) {
      targetRefs.current[key] = { current: null };
    }
    return targetRefs.current[key];
  };
  const assignTargetRef =
    (key: string) => (node: React.ComponentRef<typeof View> | null) => {
      getTargetRef(key).current = node;
    };

  const offeringsSubtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems]
  );
  const offeringsCount = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.quantity, 0),
    [selectedItems]
  );

  const isDevoteeDetailsFilled = useMemo(() => {
    if (!devotees || devotees.length === 0) return false;
    const valid = devotees.every(
      (d) =>
        Boolean(d.name && d.name.trim().length > 0) &&
        Boolean(d.gender && d.gender.trim().length > 0)
    );
    if (requiresShipping && !selectedAddress) return false;
    return valid;
  }, [devotees, requiresShipping, selectedAddress]);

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

  const getGenderLabel = (val?: string) => {
    if (!val) return strings.selectGender;
    return genderOptions.find((g) => g.value === val)?.label || val;
  };

  return (
    <View style={styles.container} onLayout={onRootLayout}>
      <ScrollView
        ref={scrollViewRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: scaleHeight(12),
          paddingBottom: scaleHeight(110) + effectiveKeyboardPadding,
        }}
      >
        {/* Dedicated Chadhava Sankalp Hero Header */}
        <View style={{ marginBottom: scaleHeight(12) }}>
          <Text style={[styles.mainHeading, { fontSize: scaleFont(22), lineHeight: scaleFont(28) }]}>
            {strings.completeYourSankalp}
          </Text>
          <Text style={[styles.subHeading, { fontSize: scaleFont(12.5), marginTop: scaleHeight(3) }]}>
            {strings.enterSankalpDetails}
          </Text>
        </View>

        {/* Chadhava Stage Ribbon (Offerings -> Sankalp -> Offer Seva) */}
        <ChadhavaStageRibbon
          currentStage="sankalp"
          revStrings={revStrings}
          onSelectStage={(stage) => {
            if (stage === 'offerings') onBackToOfferings();
          }}
        />

        {/* Selected Chadhava Basket Strip */}
        <View
          style={[
            styles.basketSummaryCard,
            { borderRadius: scaleWidth(14), padding: scaleWidth(12), marginBottom: scaleHeight(16) },
          ]}
        >
          <View style={styles.basketTopRow}>
            <RitualImage
              source={chadhavaImage}
              style={{
                width: scaleWidth(60),
                height: scaleWidth(60),
                borderRadius: scaleWidth(10),
                overflow: 'hidden',
              }}
              resizeMode="stretch"
              iconSize={scaleFont(20)}
            />
            <View style={{ flex: 1, marginLeft: scaleWidth(12) }}>
              <Text numberOfLines={1} style={[styles.basketTitle, { fontSize: scaleFont(14.5) }]}>
                {chadhavaTitle}
              </Text>
              {Boolean(chadhavaSubtitle) && (
                <Text numberOfLines={1} style={[styles.basketSubtitle, { fontSize: scaleFont(11) }]}>
                  {chadhavaSubtitle}
                </Text>
              )}
              <View style={[styles.basketMetaRow, { marginTop: scaleHeight(5) }]}>
                <Text style={[styles.basketMetaCount, { fontSize: scaleFont(11.5) }]}>
                  {offeringsCount} {revStrings.selectedOfferingsSummary}
                </Text>
                <TouchableOpacity onPress={onBackToOfferings} activeOpacity={0.75}>
                  <Text style={[styles.changeLinkText, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(10) }]}>
                    {strings.change}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
            <Text style={[styles.basketAmount, { fontSize: scaleFont(17) }]}>
              ₹{offeringsSubtotal.toLocaleString('en-IN')}
            </Text>
          </View>

          {selectedItems.length > 0 && (
            <View style={[styles.chosenTagsWrap, { marginTop: scaleHeight(10), paddingTop: scaleHeight(8) }]}>
              {selectedItems.map((line) => (
                <View
                  key={`${line.id}-${line.purchaseType}`}
                  style={[
                    styles.chosenChip,
                    { paddingHorizontal: scaleWidth(8), paddingVertical: scaleHeight(3.5), borderRadius: scaleWidth(8) },
                  ]}
                >
                  <Text style={[styles.chosenChipText, { fontSize: scaleFont(11) }]}>
                    {line.name} ×{line.quantity}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>

        {/* Devotee Details Section Title (No "Step 1 of 3") */}
        <View style={{ marginBottom: scaleHeight(10) }}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFont(17) }]}>
            {strings.devoteeDetails}
          </Text>
        </View>

        {/* Devotee Sankalp Forms */}
        {devotees.map((devotee, index) => (
          <View
            key={index}
            style={[
              styles.formCard,
              { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginBottom: scaleHeight(14) },
            ]}
          >
            <View style={styles.formHeaderRow}>
              <View style={[styles.iconCircle, { width: scaleWidth(30), height: scaleWidth(30), borderRadius: scaleWidth(15) }]}>
                <Ionicons name="person-outline" size={scaleFont(15)} color="#800000" />
              </View>
              <Text style={[styles.formCardTitle, { fontSize: scaleFont(15), marginLeft: scaleWidth(8) }]}>
                {strings.devoteeNumber} {index + 1}
              </Text>
            </View>

            <View ref={assignTargetRef(`name-${index}`)} style={{ marginTop: scaleHeight(11) }}>
              <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>
                {strings.fullName} *
              </Text>
              <TextInput
                style={[styles.textInput, { height: scaleHeight(43), borderRadius: scaleWidth(10), fontSize: scaleFont(13) }]}
                placeholder={strings.fullNamePlaceholder}
                placeholderTextColor="#9CA3AF"
                value={devotee.name}
                onFocus={() => keepElementAboveKeyboard(getTargetRef(`name-${index}`))}
                onChangeText={(val) => updateDevotee(index, 'name', val)}
              />
            </View>

            <View style={{ marginTop: scaleHeight(11) }}>
              <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>
                {strings.gender} *
              </Text>
              <TouchableOpacity
                style={[styles.dropdownTrigger, { height: scaleHeight(43), borderRadius: scaleWidth(10) }]}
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
                  {getGenderLabel(devotee.gender)}
                </Text>
                <Ionicons name="chevron-down" size={scaleFont(16)} color="#6B7280" />
              </TouchableOpacity>
            </View>

            <View ref={assignTargetRef(`gotra-${index}`)} style={{ marginTop: scaleHeight(11) }}>
              <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>
                {strings.gotra}
              </Text>
              <TextInput
                style={[styles.textInput, { height: scaleHeight(43), borderRadius: scaleWidth(10), fontSize: scaleFont(13) }]}
                placeholder={strings.gotraPlaceholder}
                placeholderTextColor="#9CA3AF"
                value={devotee.gotra}
                onFocus={() => keepElementAboveKeyboard(getTargetRef(`gotra-${index}`))}
                onChangeText={(val) => updateDevotee(index, 'gotra', val)}
              />
            </View>
          </View>
        ))}

        {/* Contact Details Card */}
        <View
          style={[
            styles.formCard,
            { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginBottom: scaleHeight(14) },
          ]}
        >
          <View style={styles.formHeaderRow}>
            <View style={[styles.iconCircle, { width: scaleWidth(30), height: scaleWidth(30), borderRadius: scaleWidth(15) }]}>
              <Ionicons name="call-outline" size={scaleFont(15)} color="#800000" />
            </View>
            <Text style={[styles.formCardTitle, { fontSize: scaleFont(15), marginLeft: scaleWidth(8) }]}>
              {strings.contactDetails}
            </Text>
          </View>

          <View ref={assignTargetRef('contact-phone')} style={{ marginTop: scaleHeight(11) }}>
            <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>{strings.phone}</Text>
            <TextInput
              style={[styles.textInput, { height: scaleHeight(43), borderRadius: scaleWidth(10), fontSize: scaleFont(13) }]}
              value={contactPhone}
              onChangeText={onChangeContactPhone}
              onFocus={() => keepElementAboveKeyboard(getTargetRef('contact-phone'))}
              placeholder="+91 98765 00000"
              placeholderTextColor="#9CA3AF"
              keyboardType="phone-pad"
            />
          </View>

          <View ref={assignTargetRef('contact-email')} style={{ marginTop: scaleHeight(11) }}>
            <Text style={[styles.inputLabel, { fontSize: scaleFont(12) }]}>{strings.email}</Text>
            <TextInput
              style={[styles.textInput, { height: scaleHeight(43), borderRadius: scaleWidth(10), fontSize: scaleFont(13) }]}
              value={contactEmail}
              onChangeText={onChangeContactEmail}
              onFocus={() => keepElementAboveKeyboard(getTargetRef('contact-email'))}
              placeholder="devotee@example.com"
              placeholderTextColor="#9CA3AF"
              keyboardType="email-address"
              autoCapitalize="none"
            />
          </View>
        </View>

        {/* Conditional Prasad Delivery Address Card */}
        {requiresShipping && (
          <View
            style={[
              styles.formCard,
              {
                borderRadius: scaleWidth(14),
                padding: scaleWidth(14),
                marginBottom: scaleHeight(14),
                borderWidth: selectedAddress ? 1 : 1.5,
                borderColor: selectedAddress ? '#EAE0D0' : '#D97706',
              },
            ]}
          >
            <View style={styles.addressHeaderRow}>
              <View style={[styles.formHeaderRow, { flex: 1, flexShrink: 1 }]}>
                <Ionicons name="location" size={scaleFont(17)} color="#800000" />
                <Text
                  numberOfLines={2}
                  style={[styles.formCardTitle, { fontSize: scaleFont(15), marginLeft: scaleWidth(6), flexShrink: 1 }]}
                >
                  {strings.deliveryAddressTitle}
                </Text>
              </View>
              {selectedAddress && (
                <TouchableOpacity
                  onPress={onOpenAddressModal}
                  activeOpacity={0.75}
                  style={[
                    styles.changeAddressPill,
                    { borderRadius: scaleWidth(16), paddingVertical: scaleHeight(5), paddingHorizontal: scaleWidth(10) },
                  ]}
                >
                  <Ionicons name="create-outline" size={scaleFont(12.5)} color="#800000" style={{ marginRight: 4 }} />
                  <Text style={{ fontSize: scaleFont(11.5), color: '#800000', fontWeight: '700' }}>
                    {strings.changeAddress}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            <Text style={{ fontSize: scaleFont(11.5), color: '#6B7280', marginTop: scaleHeight(4), marginBottom: scaleHeight(10) }}>
              {strings.deliveryAddressSubtitle}
            </Text>

            {selectedAddress ? (
              <View
                style={{
                  backgroundColor: '#FAF5EA',
                  borderRadius: scaleWidth(10),
                  padding: scaleWidth(12),
                  borderWidth: 1,
                  borderColor: '#E8DCB8',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(4) }}>
                  <View
                    style={{
                      backgroundColor: '#8B0D18',
                      paddingHorizontal: scaleWidth(8),
                      paddingVertical: scaleHeight(2),
                      borderRadius: scaleWidth(4),
                    }}
                  >
                    <Text style={{ color: '#FFFFFF', fontSize: scaleFont(10), fontWeight: '700', textTransform: 'uppercase' }}>
                      {selectedAddress.label || 'Home'}
                    </Text>
                  </View>
                  <Text style={{ fontSize: scaleFont(13), fontWeight: '700', color: '#1F2937', marginLeft: scaleWidth(8) }}>
                    {selectedAddress.fullName || devotees[0]?.name}
                  </Text>
                </View>
                <Text style={{ fontSize: scaleFont(12), color: '#4B5563', lineHeight: scaleFont(17) }}>
                  {[
                    selectedAddress.addressLine1,
                    selectedAddress.addressLine2,
                    selectedAddress.city,
                    `${selectedAddress.state} - ${selectedAddress.pincode}`,
                  ]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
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
                  {strings.noDeliveryAddress}
                </Text>
                <Text style={{ fontSize: scaleFont(11.5), color: '#B45309', textAlign: 'center', marginTop: scaleHeight(3), marginBottom: scaleHeight(10) }}>
                  {strings.addressRequiredError}
                </Text>
                <TouchableOpacity
                  style={{
                    backgroundColor: '#8B0D18',
                    paddingHorizontal: scaleWidth(18),
                    paddingVertical: scaleHeight(10),
                    borderRadius: scaleWidth(8),
                  }}
                  onPress={onOpenAddressModal}
                  activeOpacity={0.88}
                >
                  <Text style={{ color: '#FFFFFF', fontSize: scaleFont(12.5), fontWeight: '700' }}>
                    {strings.addDeliveryAddress}
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}
      </ScrollView>

      {/* Gender Picker Modal */}
      <Modal
        visible={genderPickerIndex !== null}
        transparent
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        animationType="fade"
        onRequestClose={() => setGenderPickerIndex(null)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setGenderPickerIndex(null)}
        >
          <View style={[styles.modalContent, { borderRadius: scaleWidth(16), padding: scaleWidth(16) }]}>
            <Text style={[styles.modalTitle, { fontSize: scaleFont(16), marginBottom: scaleHeight(10) }]}>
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
          {!isDevoteeDetailsFilled && (
            <View style={[styles.inlineValidationRow, { marginBottom: scaleHeight(6) }]}>
              <Ionicons name="information-circle-outline" size={scaleFont(14)} color="#B45309" />
              <Text style={[styles.inlineValidationText, { fontSize: scaleFont(11), marginLeft: scaleWidth(4) }]}>
                {requiresShipping && !selectedAddress
                  ? strings.addressRequiredError
                  : revStrings.chadhavaSankalpMissingError}
              </Text>
            </View>
          )}
          <View style={styles.bottomButtonsRow}>
            <TouchableOpacity
              style={[styles.backBtn, { height: scaleHeight(42), borderRadius: scaleWidth(10), paddingHorizontal: scaleWidth(14) }]}
              onPress={onBackToOfferings}
              activeOpacity={0.75}
            >
              <Text style={[styles.backBtnText, { fontSize: scaleFont(13) }]}>← {strings.back}</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.continueBtn,
                { height: scaleHeight(44), borderRadius: scaleWidth(10), paddingHorizontal: scaleWidth(22) },
                !isDevoteeDetailsFilled && styles.continueBtnDisabled,
              ]}
              onPress={onContinue}
              disabled={!isDevoteeDetailsFilled}
              activeOpacity={0.88}
            >
              <Text
                style={[
                  styles.continueBtnText,
                  { fontSize: scaleFont(13.5) },
                  !isDevoteeDetailsFilled && styles.continueBtnTextDisabled,
                ]}
              >
                {strings.continue} →
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FCFAF7' },
  mainHeading: { fontFamily: typography.serifBold, color: '#800000' },
  subHeading: { fontFamily: typography.sansRegular, color: '#5A4A3A' },
  basketSummaryCard: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#E8DCB8',
  },
  basketTopRow: { flexDirection: 'row', alignItems: 'center' },
  basketTitle: { fontFamily: typography.serifBold, color: '#800000' },
  basketSubtitle: { color: '#6B7280', marginTop: 2 },
  basketMetaRow: { flexDirection: 'row', alignItems: 'center' },
  basketMetaCount: { fontWeight: '700', color: '#B45309' },
  changeLinkText: { fontWeight: '700', color: '#8B0D18', textDecorationLine: 'underline' },
  basketAmount: { fontWeight: '800', color: '#800000', fontVariant: ['tabular-nums'] },
  chosenTagsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: '#EADEC3',
  },
  chosenChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8D8B0',
  },
  chosenChipText: { fontWeight: '600', color: '#5A4A3A' },
  sectionTitle: { fontFamily: typography.serifBold, color: '#1F2937' },
  formCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE0D0',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  formHeaderRow: { flexDirection: 'row', alignItems: 'center' },
  iconCircle: { backgroundColor: '#FFF5F5', borderWidth: 1, borderColor: '#F3E5D8', alignItems: 'center', justifyContent: 'center' },
  formCardTitle: { fontWeight: '700', color: '#1F2937' },
  inputLabel: { fontWeight: '600', color: '#4B5563', marginBottom: 5 },
  textInput: {
    backgroundColor: '#FCFAF7',
    borderWidth: 1,
    borderColor: '#E2D8C8',
    paddingHorizontal: 12,
    color: '#1F2937',
  },
  dropdownTrigger: {
    backgroundColor: '#FCFAF7',
    borderWidth: 1,
    borderColor: '#E2D8C8',
    paddingHorizontal: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dropdownValue: { color: '#1F2937', fontWeight: '500' },
  dropdownPlaceholder: { color: '#9CA3AF' },
  addressHeaderRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 8 },
  changeAddressPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    paddingHorizontal: 28,
  },
  modalContent: { backgroundColor: '#FFFFFF' },
  modalTitle: { fontWeight: '700', color: '#800000' },
  modalOption: { borderBottomWidth: 1, borderBottomColor: '#F3EFE6' },
  modalOptionText: { color: '#1F2937', fontWeight: '500' },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EAE0D0',
    elevation: 8,
  },
  inlineValidationRow: { flexDirection: 'row', alignItems: 'center' },
  inlineValidationText: { color: '#B45309', fontWeight: '600', flex: 1 },
  bottomButtonsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  backBtn: {
    borderWidth: 1,
    borderColor: '#E2D8C8',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backBtnText: { fontWeight: '600', color: '#4B5563' },
  continueBtn: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueBtnDisabled: { backgroundColor: '#E5E7EB' },
  continueBtnText: { fontWeight: '700', color: '#FFFFFF' },
  continueBtnTextDisabled: { color: '#9CA3AF' },
});
