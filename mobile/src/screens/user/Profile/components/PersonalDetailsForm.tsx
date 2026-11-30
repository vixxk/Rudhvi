import React, { useEffect } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
} from 'react-native';
import { Ionicons, FontAwesome } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface PersonalDetailsFormProps {
  formData: any;
  onChangeField: (field: string, value: any) => void;
  onVerifyOtpPress: () => void;
  onOpenGenderPicker: () => void;
  onOpenLanguagePicker: () => void;
  onOpenMaritalStatusPicker?: () => void;
  onOpenOccupationPicker?: () => void;
}

export default function PersonalDetailsForm({
  formData,
  onChangeField,
  onVerifyOtpPress,
  onOpenGenderPicker,
  onOpenLanguagePicker,
  onOpenMaritalStatusPicker,
  onOpenOccupationPicker,
}: PersonalDetailsFormProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  // Auto-detect if WhatsApp matches mobile number
  useEffect(() => {
    const cleanWhatsApp = (formData.whatsAppNumber || '').trim();
    const cleanMobile = (formData.mobileNumber || '').trim();
    if (cleanWhatsApp.length > 0 && cleanWhatsApp === cleanMobile && !formData.isSameAsMobile) {
      onChangeField('isSameAsMobile', true);
    }
  }, [formData.mobileNumber, formData.whatsAppNumber, formData.isSameAsMobile]);

  const handleMobileNumberChange = (text: string) => {
    onChangeField('mobileNumber', text);
    if (formData.isSameAsMobile) {
      onChangeField('whatsAppNumber', text);
    } else {
      const cleanWhatsApp = (formData.whatsAppNumber || '').trim();
      const cleanMobile = text.trim();
      if (cleanMobile.length > 0 && cleanMobile === cleanWhatsApp) {
        onChangeField('isSameAsMobile', true);
      }
    }
  };

  const handleWhatsAppChange = (text: string) => {
    onChangeField('whatsAppNumber', text);
    const cleanWhatsApp = text.trim();
    const cleanMobile = (formData.mobileNumber || '').trim();
    const isMatching = cleanWhatsApp.length > 0 && cleanWhatsApp === cleanMobile;
    if (formData.isSameAsMobile !== isMatching) {
      onChangeField('isSameAsMobile', isMatching);
    }
  };

  const handleToggleSameAsMobile = () => {
    const newVal = !formData.isSameAsMobile;
    onChangeField('isSameAsMobile', newVal);
    if (newVal) {
      onChangeField('whatsAppNumber', formData.mobileNumber || '');
    }
  };

  return (
    <View style={styles.container}>
      <Text
        style={[
          styles.sectionHeading,
          { fontSize: scaleFont(22), color: colors.primary },
        ]}
      >
        Personal & Contact Details
      </Text>
      <Text style={[styles.sectionSub, { fontSize: scaleFont(12) }]}>
        Information you control.
      </Text>

      {/* 1. Full Name Field */}
      <View style={[styles.fieldCard, { marginTop: scaleWidth(12) }]}>
        <View style={styles.labelRow}>
          <View style={styles.iconCircle}>
            <Ionicons name="person" size={scaleFont(15)} color={colors.primary} />
          </View>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
            Full Name <Text style={styles.requiredAsterisk}>*</Text>
          </Text>
        </View>

        <TextInput
          value={formData.fullName}
          onChangeText={(text) => onChangeField('fullName', text)}
          placeholder="Enter your full name"
          placeholderTextColor="#A09E9B"
          style={[styles.input, { fontSize: scaleFont(13.5) }]}
        />
      </View>

      {/* 2. Mobile Number Field */}
      <View style={[styles.fieldCard, { marginTop: scaleWidth(12) }]}>
        <View style={styles.labelRow}>
          <View style={styles.iconCircle}>
            <Ionicons name="call" size={scaleFont(15)} color={colors.primary} />
          </View>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
            Mobile Number <Text style={styles.requiredAsterisk}>*</Text>
          </Text>
        </View>

        <View style={styles.mobileInputRow}>
          <View style={styles.countryCodeBadge}>
            <Text style={[styles.countryCodeText, { fontSize: scaleFont(13) }]}>
              +91
            </Text>
            <Ionicons
              name="chevron-down"
              size={scaleFont(12)}
              color="#555555"
              style={{ marginLeft: 2 }}
            />
          </View>

          <TextInput
            value={formData.mobileNumber}
            onChangeText={handleMobileNumberChange}
            placeholder="Enter mobile number"
            placeholderTextColor="#A09E9B"
            keyboardType="phone-pad"
            maxLength={10}
            style={[styles.mobileInput, { fontSize: scaleFont(13.5) }]}
          />

          {formData.isMobileVerified ? (
            <View style={styles.verifiedBadge}>
              <Ionicons name="checkmark-circle" size={scaleFont(14)} color="#2E7D32" />
              <Text style={[styles.verifiedText, { fontSize: scaleFont(11) }]}>
                Verified
              </Text>
            </View>
          ) : (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onVerifyOtpPress}
              style={styles.verifyOtpBtn}
            >
              <Text style={[styles.verifyOtpText, { fontSize: scaleFont(11.5) }]}>
                Verify OTP
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* 3. Email Address Field */}
      <View style={[styles.fieldCard, { marginTop: scaleWidth(12) }]}>
        <View style={styles.labelRow}>
          <View style={styles.iconCircle}>
            <Ionicons name="mail" size={scaleFont(15)} color={colors.primary} />
          </View>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
            Email Address <Text style={styles.optionalText}>(Optional)</Text>
          </Text>
        </View>

        <TextInput
          value={formData.email}
          onChangeText={(text) => onChangeField('email', text)}
          placeholder="Enter email address"
          placeholderTextColor="#A09E9B"
          keyboardType="email-address"
          autoCapitalize="none"
          style={[styles.input, { fontSize: scaleFont(13.5) }]}
        />
      </View>

      {/* 4. WhatsApp Number Field */}
      <View style={[styles.fieldCard, { marginTop: scaleWidth(12) }]}>
        <View style={styles.labelRow}>
          <View style={styles.iconCircle}>
            <FontAwesome name="whatsapp" size={scaleFont(16)} color="#25D366" />
          </View>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
            WhatsApp Number <Text style={styles.optionalText}>(Optional)</Text>
          </Text>
        </View>

        <View style={styles.mobileInputRow}>
          <View style={styles.countryCodeBadge}>
            <Text style={[styles.countryCodeText, { fontSize: scaleFont(13) }]}>
              +91
            </Text>
            <Ionicons
              name="chevron-down"
              size={scaleFont(12)}
              color="#555555"
              style={{ marginLeft: 2 }}
            />
          </View>

          <TextInput
            value={formData.whatsAppNumber}
            onChangeText={handleWhatsAppChange}
            placeholder="Enter WhatsApp number"
            placeholderTextColor="#A09E9B"
            keyboardType="phone-pad"
            maxLength={10}
            style={[styles.input, { flex: 1, fontSize: scaleFont(13.5) }]}
          />
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleToggleSameAsMobile}
          style={styles.checkboxRow}
        >
          <View
            style={[
              styles.checkboxBox,
              formData.isSameAsMobile && styles.checkedBox,
            ]}
          >
            {formData.isSameAsMobile && (
              <Ionicons name="checkmark" size={scaleFont(11)} color="#FFFFFF" />
            )}
          </View>
          <Text style={[styles.checkboxLabel, { fontSize: scaleFont(11.5) }]}>
            Same as mobile number
          </Text>
        </TouchableOpacity>

        <View style={styles.permissionNoteRow}>
          <Ionicons name="information-circle-outline" size={scaleFont(13)} color="#8E8E93" />
          <Text style={[styles.permissionNoteText, { fontSize: scaleFont(10.5) }]}>
            WhatsApp updates only with your permission.
          </Text>
        </View>
      </View>

      {/* 5. Gender Field */}
      <View style={[styles.fieldCard, { marginTop: scaleWidth(12) }]}>
        <View style={styles.labelRow}>
          <View style={styles.iconCircle}>
            <Ionicons name="people" size={scaleFont(15)} color={colors.primary} />
          </View>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
            Gender <Text style={styles.requiredAsterisk}>*</Text>
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onOpenGenderPicker}
          style={styles.dropdownBtn}
        >
          <Text
            style={[
              styles.dropdownText,
              {
                fontSize: scaleFont(13.5),
                color: formData.gender ? colors.textDark : '#A09E9B',
              },
            ]}
          >
            {formData.gender || 'Select gender'}
          </Text>
          <Ionicons name="chevron-down" size={scaleFont(16)} color="#555555" />
        </TouchableOpacity>
      </View>

      {/* 6. Preferred Language Field */}
      <View style={[styles.fieldCard, { marginTop: scaleWidth(12) }]}>
        <View style={styles.labelRow}>
          <View style={styles.iconCircle}>
            <Ionicons name="globe-outline" size={scaleFont(15)} color={colors.primary} />
          </View>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
            Preferred Language <Text style={styles.optionalText}>(Optional)</Text>
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onOpenLanguagePicker}
          style={styles.dropdownBtn}
        >
          <Text
            style={[
              styles.dropdownText,
              {
                fontSize: scaleFont(13.5),
                color: formData.preferredLanguage ? colors.textDark : '#A09E9B',
              },
            ]}
          >
            {formData.preferredLanguage || 'Select language'}
          </Text>
          <Ionicons name="chevron-down" size={scaleFont(16)} color="#555555" />
        </TouchableOpacity>
      </View>

      {/* 7. Marital Status Field */}
      <View style={[styles.fieldCard, { marginTop: scaleWidth(12) }]}>
        <View style={styles.labelRow}>
          <View style={styles.iconCircle}>
            <Ionicons name="heart-outline" size={scaleFont(15)} color={colors.primary} />
          </View>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
            Marital Status <Text style={styles.optionalText}>(Optional)</Text>
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onOpenMaritalStatusPicker}
          style={styles.dropdownBtn}
        >
          <Text
            style={[
              styles.dropdownText,
              {
                fontSize: scaleFont(13.5),
                color: formData.maritalStatus ? colors.textDark : '#A09E9B',
              },
            ]}
          >
            {formData.maritalStatus || 'Select marital status'}
          </Text>
          <Ionicons name="chevron-down" size={scaleFont(16)} color="#555555" />
        </TouchableOpacity>
      </View>

      {/* 8. Profession / Occupation Field */}
      <View style={[styles.fieldCard, { marginTop: scaleWidth(12) }]}>
        <View style={styles.labelRow}>
          <View style={styles.iconCircle}>
            <Ionicons name="briefcase-outline" size={scaleFont(15)} color={colors.primary} />
          </View>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>
            Profession / Occupation <Text style={styles.optionalText}>(Optional)</Text>
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onOpenOccupationPicker}
          style={styles.dropdownBtn}
        >
          <Text
            style={[
              styles.dropdownText,
              {
                fontSize: scaleFont(13.5),
                color: formData.occupation ? colors.textDark : '#A09E9B',
              },
            ]}
          >
            {formData.occupation || 'Select occupation'}
          </Text>
          <Ionicons name="chevron-down" size={scaleFont(16)} color="#555555" />
        </TouchableOpacity>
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
  fieldCard: {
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
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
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
  input: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E3DFD7',
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontFamily: typography.sansRegular,
    color: colors.textDark,
  },
  mobileInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countryCodeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F6F2',
    borderWidth: 1,
    borderColor: '#E3DFD7',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 9,
    marginRight: 6,
  },
  countryCodeText: {
    fontFamily: typography.sansSemiBold,
    color: colors.textDark,
  },
  mobileInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E3DFD7',
    paddingHorizontal: 12,
    paddingVertical: 9,
    fontFamily: typography.sansRegular,
    color: colors.textDark,
    marginRight: 8,
  },
  verifyOtpBtn: {
    borderWidth: 1.2,
    borderColor: colors.primary,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 9,
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyOtpText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  verifiedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 8,
  },
  verifiedText: {
    fontFamily: typography.sansBold,
    color: '#2E7D32',
    marginLeft: 3,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 10,
  },
  checkboxBox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    borderColor: '#8E8E93',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  checkedBox: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkboxLabel: {
    fontFamily: typography.sansMedium,
    color: '#444444',
  },
  permissionNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 6,
  },
  permissionNoteText: {
    fontFamily: typography.sansRegular,
    color: '#777777',
    marginLeft: 4,
  },
  dropdownBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E3DFD7',
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  dropdownText: {
    fontFamily: typography.sansRegular,
  },
});
