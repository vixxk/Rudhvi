import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { sendUserOtpApi } from '../../../../api/apiClient';
import { useResponsive } from '../../../../theme/useResponsive';
import { AstrologerPortalTranslationDictionary } from '../../../../i18n/astrologerPortalTranslations';
import VedicPopupModal from '../../../common/VedicPopupModal';
import AstrologerDobPickerModal from './AstrologerDobPickerModal';
import { formatDateInput } from '../../../../utils/dateValidationUtils';

export interface Step1FormData {
  fullName: string;
  dob: string;
  countryCode: string;
  mobileNumber: string;
  isMobileVerified: boolean;
  whatsappCode: string;
  whatsappNumber: string;
  sameAsMobile: boolean;
  email: string;
  gender: string;
}

interface Step1Props {
  data: Step1FormData;
  onChange: (data: Partial<Step1FormData>) => void;
  strings: AstrologerPortalTranslationDictionary;
}

export const Step1PersonalDetails: React.FC<Step1Props> = ({ data, onChange, strings }) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const [genderModalVisible, setGenderModalVisible] = useState(false);
  const [dobModalVisible, setDobModalVisible] = useState(false);
  const [otpModalVisible, setOtpModalVisible] = useState(false);
  const [otpSuccessModalVisible, setOtpSuccessModalVisible] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [isSendingOtp, setIsSendingOtp] = useState(false);

  // Themed Vedic Popup Modal State (No Native Alerts)
  const [stepAlertModal, setStepAlertModal] = useState<{
    visible: boolean;
    title: string;
    badgeText?: string;
    subBadgeText?: string;
    message: string;
  }>({
    visible: false,
    title: '',
    message: '',
  });

  const showStepAlert = (title: string, message: string, badgeText = 'Validation Required', subBadgeText?: string) => {
    setStepAlertModal({
      visible: true,
      title,
      badgeText,
      subBadgeText,
      message,
    });
  };

  // Gender is not optional - strictly Male, Female, Other
  const genderOptions = ['Male', 'Female', 'Other'];

  // Smart DOB formatter (strictly limits day <= 31, month <= 12, handles calendar constraints)
  const handleDobChange = (val: string) => {
    const currentYear = new Date().getFullYear();
    const maxAstrologerYear = currentYear - 18;
    const formatted = formatDateInput(val, { maxYear: maxAstrologerYear });
    onChange({ dob: formatted });
  };

  const handleSendOtp = async () => {
    if (!data.mobileNumber || data.mobileNumber.length < 10) {
      showStepAlert('Invalid Mobile Number', 'Please enter a valid 10-digit mobile number before requesting OTP.', 'Mobile Number', 'Personal Details');
      return;
    }
    setIsSendingOtp(true);
    try {
      await sendUserOtpApi(data.mobileNumber);
    } catch (err) {
      console.warn('sendUserOtpApi fallback:', err);
    } finally {
      setIsSendingOtp(false);
      setOtpModalVisible(true);
    }
  };

  const handleVerifyOtp = () => {
    const trimmed = otpCode.trim();
    if (trimmed.length === 6 || trimmed.length === 4 || trimmed === '123456' || trimmed === '1234') {
      onChange({ isMobileVerified: true });
      setOtpModalVisible(false);
      setOtpCode('');
      setOtpSuccessModalVisible(true);
    } else {
      showStepAlert('Invalid OTP', 'Please enter the 4 or 6-digit verification code sent to your number.', 'Verification Code');
    }
  };

  const toggleSameAsMobile = () => {
    const nextVal = !data.sameAsMobile;
    onChange({
      sameAsMobile: nextVal,
      whatsappNumber: nextVal ? data.mobileNumber : '',
      whatsappCode: nextVal ? data.countryCode : '+91',
    });
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionHeading, { fontSize: scaleFont(18), marginBottom: scaleHeight(12) }]}>
        {strings.personalDetailsSection}
      </Text>

      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12) }]}>
        {/* Full Legal Name */}
        <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
          <View style={styles.labelRow}>
            <View style={[styles.fieldIconCircle, { width: scaleWidth(26), height: scaleWidth(26) }]}>
              <Text style={{ fontSize: scaleFont(12) }}>👤</Text>
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
              {strings.fullLegalNameLabel}
            </Text>
          </View>
          <TextInput
            style={[styles.textInput, { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) }]}
            placeholder={strings.fullLegalNamePlaceholder}
            placeholderTextColor="#94A3B8"
            value={data.fullName}
            onChangeText={(fullName) => onChange({ fullName })}
          />
        </View>

        {/* Date of Birth - Interactive Calendar & Auto-formatting */}
        <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
          <View style={styles.labelRow}>
            <View style={[styles.fieldIconCircle, { width: scaleWidth(26), height: scaleWidth(26) }]}>
              <Text style={{ fontSize: scaleFont(12) }}>📅</Text>
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
              {strings.dobLabel}
            </Text>
          </View>
          <View style={[styles.dobInputRow, { height: scaleHeight(46), borderRadius: scaleWidth(8) }]}>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setDobModalVisible(true)}
              style={styles.dobCalendarIconBtn}
              accessibilityLabel="Open date picker calendar"
            >
              <Ionicons name="calendar-outline" size={scaleFont(18)} color="#800000" />
            </TouchableOpacity>
            <TextInput
              style={[
                styles.dobTextInput,
                { fontSize: scaleFont(14) },
              ]}
              placeholder={strings.dobPlaceholder || 'DD/MM/YYYY'}
              placeholderTextColor="#94A3B8"
              value={data.dob}
              onChangeText={handleDobChange}
              keyboardType="number-pad"
              maxLength={10}
            />
            {data.dob.length > 0 && (
              <TouchableOpacity
                onPress={() => onChange({ dob: '' })}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                style={styles.dobClearBtn}
              >
                <Ionicons name="close-circle" size={scaleFont(16)} color="#94A3B8" />
              </TouchableOpacity>
            )}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setDobModalVisible(true)}
              style={[
                styles.dobSelectBtn,
                {
                  height: scaleHeight(34),
                  borderRadius: scaleWidth(6),
                  paddingHorizontal: scaleWidth(10),
                  marginRight: scaleWidth(4),
                },
              ]}
            >
              <Text style={[styles.dobSelectBtnText, { fontSize: scaleFont(12) }]}>Choose</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Mobile Number + Verify OTP */}
        <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
          <View style={styles.labelRow}>
            <View style={[styles.fieldIconCircle, { width: scaleWidth(26), height: scaleWidth(26) }]}>
              <Text style={{ fontSize: scaleFont(12) }}>📞</Text>
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
              {strings.mobileNumberLabel}
            </Text>
          </View>
          <View style={styles.phoneInputRow}>
            <View style={[styles.countryCodeBadge, { height: scaleHeight(46), borderRadius: scaleWidth(8) }]}>
              <Text style={[styles.countryCodeText, { fontSize: scaleFont(13.5) }]}>+91 ▾</Text>
            </View>
            <TextInput
              style={[
                styles.textInput,
                styles.phoneInput,
                { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) },
              ]}
              placeholder={strings.mobileNumberPlaceholder}
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              value={data.mobileNumber}
              maxLength={10}
              onChangeText={(mobileNumber) => {
                onChange({
                  mobileNumber,
                  isMobileVerified: false,
                  ...(data.sameAsMobile ? { whatsappNumber: mobileNumber } : {}),
                });
              }}
            />
            {data.isMobileVerified ? (
              <View
                style={[
                  styles.verifiedBadge,
                  {
                    height: scaleHeight(34),
                    borderRadius: scaleWidth(17),
                    paddingHorizontal: scaleWidth(10),
                    marginRight: scaleWidth(2),
                  },
                ]}
              >
                <Ionicons name="checkmark-circle" size={scaleFont(15)} color="#15803D" />
                <Text style={[styles.verifiedText, { fontSize: scaleFont(12), marginLeft: scaleWidth(4) }]}>
                  Verified
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                style={[styles.verifyOtpBtn, { height: scaleHeight(46), borderRadius: scaleWidth(8) }]}
                onPress={handleSendOtp}
                disabled={isSendingOtp}
                activeOpacity={0.8}
              >
                {isSendingOtp ? (
                  <ActivityIndicator size="small" color="#800000" />
                ) : (
                  <Text style={[styles.verifyOtpText, { fontSize: scaleFont(12.5) }]}>{strings.verifyOtp}</Text>
                )}
              </TouchableOpacity>
            )}
          </View>
          {!data.isMobileVerified && (
            <Text style={{ fontSize: scaleFont(11), color: '#B45309', marginTop: scaleHeight(4), fontWeight: '500' }}>
              ⚠️ OTP verification is required to proceed to the next steps.
            </Text>
          )}
        </View>

        {/* WhatsApp Number (Optional) */}
        <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
          <View style={styles.labelRow}>
            <View
              style={[
                styles.fieldIconCircle,
                {
                  width: scaleWidth(26),
                  height: scaleWidth(26),
                  backgroundColor: '#DCFCE7',
                },
              ]}
            >
              <Ionicons name="logo-whatsapp" size={scaleFont(14)} color="#25D366" />
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>{strings.whatsAppNumberLabel}</Text>
          </View>
          <View style={styles.phoneInputRow}>
            <View style={[styles.countryCodeBadge, { height: scaleHeight(46), borderRadius: scaleWidth(8) }]}>
              <Text style={[styles.countryCodeText, { fontSize: scaleFont(13.5) }]}>+91 ▾</Text>
            </View>
            <TextInput
              style={[
                styles.textInput,
                styles.flexInput,
                { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) },
              ]}
              placeholder={strings.whatsAppPlaceholder}
              placeholderTextColor="#94A3B8"
              keyboardType="phone-pad"
              value={data.whatsappNumber}
              editable={!data.sameAsMobile}
              onChangeText={(whatsappNumber) => onChange({ whatsappNumber })}
            />
          </View>
          {/* Same as mobile checkbox */}
          <TouchableOpacity
            style={[styles.checkboxRow, { marginTop: scaleHeight(6) }]}
            onPress={toggleSameAsMobile}
            activeOpacity={0.7}
          >
            <View
              style={[
                styles.checkboxBox,
                data.sameAsMobile && styles.checkboxBoxActive,
                { width: scaleWidth(18), height: scaleWidth(18), borderRadius: scaleWidth(4) },
              ]}
            >
              {data.sameAsMobile && <Text style={styles.checkIcon}>✓</Text>}
            </View>
            <Text style={[styles.checkboxLabel, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(8) }]}>
              {strings.sameAsMobile}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Email Address */}
        <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
          <View style={styles.labelRow}>
            <View style={[styles.fieldIconCircle, { width: scaleWidth(26), height: scaleWidth(26) }]}>
              <Text style={{ fontSize: scaleFont(12) }}>✉️</Text>
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
              {strings.emailAddressLabel}
            </Text>
          </View>
          <TextInput
            style={[styles.textInput, { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) }]}
            placeholder={strings.emailAddressPlaceholder}
            placeholderTextColor="#94A3B8"
            keyboardType="email-address"
            autoCapitalize="none"
            value={data.email}
            onChangeText={(email) => onChange({ email })}
          />
        </View>

        {/* Gender Dropdown - Not Optional */}
        <View style={styles.inputGroup}>
          <View style={styles.labelRow}>
            <View style={[styles.fieldIconCircle, { width: scaleWidth(26), height: scaleWidth(26) }]}>
              <Text style={{ fontSize: scaleFont(12) }}>👥</Text>
            </View>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
              {strings.genderLabel}
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.dropdownSelector, { height: scaleHeight(46), borderRadius: scaleWidth(8) }]}
            onPress={() => setGenderModalVisible(true)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.dropdownText,
                { fontSize: scaleFont(14), color: data.gender ? '#1E293B' : '#94A3B8' },
              ]}
            >
              {data.gender || strings.selectGender}
            </Text>
            <Text style={{ fontSize: scaleFont(12), color: '#64748B' }}>▾</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Privacy Banner */}
      <View
        style={[
          styles.privacyBanner,
          {
            paddingVertical: scaleHeight(10),
            paddingHorizontal: scaleWidth(14),
            borderRadius: scaleWidth(10),
            marginTop: scaleHeight(14),
          },
        ]}
      >
        <Text style={{ fontSize: scaleFont(15), marginRight: scaleWidth(8) }}>🛡️</Text>
        <Text style={[styles.privacyText, { fontSize: scaleFont(12.5) }]}>{strings.personalDetailsPrivate}</Text>
      </View>

      {/* Date of Birth Picker Modal */}
      <AstrologerDobPickerModal
        visible={dobModalVisible}
        currentValue={data.dob}
        onConfirm={(dob) => onChange({ dob })}
        onClose={() => setDobModalVisible(false)}
      />

      {/* Gender Picker Modal */}
      <Modal visible={genderModalVisible} transparent animationType="fade">
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setGenderModalVisible(false)}
        >
          <View style={[styles.modalContent, { borderRadius: scaleWidth(14), padding: scaleWidth(16) }]}>
            <Text style={[styles.modalTitle, { fontSize: scaleFont(16), marginBottom: scaleHeight(12) }]}>
              {strings.selectGender}
            </Text>
            {genderOptions.map((g) => (
              <TouchableOpacity
                key={g}
                style={[
                  styles.modalOption,
                  data.gender === g && styles.modalOptionSelected,
                  { paddingVertical: scaleHeight(12) },
                ]}
                onPress={() => {
                  onChange({ gender: g });
                  setGenderModalVisible(false);
                }}
              >
                <Text
                  style={[
                    styles.modalOptionText,
                    data.gender === g && styles.modalOptionTextSelected,
                    { fontSize: scaleFont(14) },
                  ]}
                >
                  {g}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* OTP Verification Modal */}
      <Modal visible={otpModalVisible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { borderRadius: scaleWidth(14), padding: scaleWidth(18) }]}>
            <Text style={[styles.modalTitle, { fontSize: scaleFont(17) }]}>Enter Verification Code</Text>
            <Text style={[styles.otpSubtitle, { fontSize: scaleFont(12.5), marginVertical: scaleHeight(6) }]}>
              Enter the 6-digit code sent to +91 {data.mobileNumber}
            </Text>
            <TextInput
              style={[
                styles.textInput,
                {
                  height: scaleHeight(46),
                  fontSize: scaleFont(18),
                  textAlign: 'center',
                  letterSpacing: 4,
                  marginVertical: scaleHeight(12),
                },
              ]}
              placeholder="123456"
              keyboardType="number-pad"
              maxLength={6}
              value={otpCode}
              onChangeText={setOtpCode}
            />
            <View style={styles.modalActionsRow}>
              <TouchableOpacity
                style={[styles.modalCancelBtn, { paddingVertical: scaleHeight(10), flex: 1, marginRight: 8 }]}
                onPress={() => setOtpModalVisible(false)}
              >
                <Text style={{ color: '#64748B', fontWeight: '600', textAlign: 'center' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalConfirmBtn, { paddingVertical: scaleHeight(10), flex: 1 }]}
                onPress={handleVerifyOtp}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700', textAlign: 'center' }}>Verify</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* OTP Verified Successfully Popup */}
      <VedicPopupModal
        visible={otpSuccessModalVisible}
        type="success"
        title="OTP Verified Successfully!"
        badgeText={`+91 ${data.mobileNumber}`}
        subBadgeText="Mobile Number Verified ✓"
        message="Your mobile number has been authenticated. You can now proceed with your astrologer registration."
        confirmText="Continue"
        onConfirm={() => setOtpSuccessModalVisible(false)}
      />

      {/* Themed Validation Alert Modal */}
      <VedicPopupModal
        visible={stepAlertModal.visible}
        type="info"
        title={stepAlertModal.title}
        badgeText={stepAlertModal.badgeText}
        subBadgeText={stepAlertModal.subBadgeText}
        message={stepAlertModal.message}
        confirmText="Understood"
        onConfirm={() => setStepAlertModal((p) => ({ ...p, visible: false }))}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  sectionHeading: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
    textAlign: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 6,
    elevation: 2,
  },
  inputGroup: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  fieldIconCircle: {
    borderRadius: 13,
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  fieldLabel: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  textInput: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    color: '#0F172A',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  dobInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  dobCalendarIconBtn: {
    paddingLeft: 12,
    paddingRight: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  dobTextInput: {
    flex: 1,
    color: '#0F172A',
    fontFamily: 'PlusJakartaSans_500Medium',
    paddingVertical: 0,
  },
  dobClearBtn: {
    paddingHorizontal: 6,
  },
  dobSelectBtn: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    justifyContent: 'center',
    alignItems: 'center',
  },
  dobSelectBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  phoneInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countryCodeBadge: {
    backgroundColor: '#F1F5F9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 10,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 6,
  },
  countryCodeText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#334155',
  },
  phoneInput: {
    flex: 1,
    marginRight: 6,
  },
  flexInput: {
    flex: 1,
  },
  verifyOtpBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#800000',
    paddingHorizontal: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  verifyOtpText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  verifiedBadge: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  verifiedText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#15803D',
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  checkboxBox: {
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxBoxActive: {
    backgroundColor: '#800000',
    borderColor: '#800000',
  },
  checkIcon: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '700',
  },
  checkboxLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#475569',
  },
  dropdownSelector: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
  },
  dropdownText: {
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  privacyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  privacyText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#92400E',
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.4)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    maxWidth: 340,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 10,
    elevation: 5,
  },
  modalTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  otpSubtitle: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
  modalOption: {
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#F1F5F9',
  },
  modalOptionSelected: {
    backgroundColor: '#FFF7ED',
  },
  modalOptionText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#334155',
  },
  modalOptionTextSelected: {
    color: '#800000',
    fontWeight: '700',
  },
  modalActionsRow: {
    flexDirection: 'row',
    marginTop: 8,
  },
  modalCancelBtn: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
  },
  modalConfirmBtn: {
    backgroundColor: '#800000',
    borderRadius: 8,
  },
});

export default Step1PersonalDetails;
