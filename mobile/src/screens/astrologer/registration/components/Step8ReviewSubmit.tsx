import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useResponsive } from '../../../../theme/useResponsive';
import { AstrologerPortalTranslationDictionary } from '../../../../i18n/astrologerPortalTranslations';
import { Step1FormData } from './Step1PersonalDetails';
import { Step2FormData } from './Step2ProfileLocation';
import { Step3FormData } from './Step3SystemsKnown';
import { Step4FormData } from './Step4LanguagesSpoken';
import { Step5FormData } from './Step5Qualifications';
import { Step6FormData } from './Step6KycVerification';
import { Step7FormData } from './Step7AvailabilityPricing';

interface Step8Props {
  step1: Step1FormData;
  step2: Step2FormData;
  step3: Step3FormData;
  step4: Step4FormData;
  step5: Step5FormData;
  step6: Step6FormData;
  step7: Step7FormData;
  agreedToTerms: boolean;
  onToggleTerms: (agreed: boolean) => void;
  strings: AstrologerPortalTranslationDictionary;
}

export const Step8ReviewSubmit: React.FC<Step8Props> = ({
  step1,
  step2,
  step3,
  step4,
  step5,
  step6,
  step7,
  agreedToTerms,
  onToggleTerms,
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionHeading, { fontSize: scaleFont(18), marginBottom: scaleHeight(4) }]}>
        Review & Submit
      </Text>
      <Text style={[styles.subHeading, { fontSize: scaleFont(13), marginBottom: scaleHeight(14) }]}>
        Please review your application details before submitting.
      </Text>

      {/* Summary Card 1: Personal & Profile */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(12) }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(12) }}>
          {step2.profilePhotoUri ? (
            step2.profilePhotoUri === 'sample_avatar' || step2.profilePhotoUri.startsWith('/assets') ? (
              <Image
                source={require('../../../../../assets/astrologers/mentor_hero.jpg')}
                style={{
                  width: scaleWidth(54),
                  height: scaleWidth(54),
                  borderRadius: scaleWidth(27),
                  marginRight: scaleWidth(12),
                  borderWidth: 2,
                  borderColor: '#D4AF37',
                }}
              />
            ) : (
              <Image
                source={{ uri: step2.profilePhotoUri }}
                style={{
                  width: scaleWidth(54),
                  height: scaleWidth(54),
                  borderRadius: scaleWidth(27),
                  marginRight: scaleWidth(12),
                  borderWidth: 2,
                  borderColor: '#D4AF37',
                }}
              />
            )
          ) : (
            <View
              style={{
                width: scaleWidth(54),
                height: scaleWidth(54),
                borderRadius: scaleWidth(27),
                backgroundColor: '#F1F5F9',
                alignItems: 'center',
                justifyContent: 'center',
                marginRight: scaleWidth(12),
              }}
            >
              <Text style={{ fontSize: scaleFont(26) }}>👤</Text>
            </View>
          )}
          <View style={{ flex: 1 }}>
            <Text style={[styles.cardHeaderTitle, { fontSize: scaleFont(16), marginBottom: 2 }]}>
              {step2.displayName || step1.fullName || 'Astrologer Partner'}
            </Text>
            <Text style={{ fontSize: scaleFont(12.5), color: '#800000', fontWeight: '600' }}>
              {step5.primaryExpertise || 'Vedic Astrology'} • {step2.experienceYears || '0'} Years Experience
            </Text>
          </View>
        </View>

        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Legal Name:</Text>
          <Text style={styles.valCol}>{step1.fullName || '—'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>DOB & Gender:</Text>
          <Text style={styles.valCol}>{step1.dob || '—'} • {step1.gender || '—'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Display Name:</Text>
          <Text style={styles.valCol}>{step2.displayName || '—'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Mobile / Email:</Text>
          <Text style={styles.valCol}>+91 {step1.mobileNumber || '—'} {step1.email ? `• ${step1.email}` : ''}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Location:</Text>
          <Text style={styles.valCol}>{step2.city || '—'}, {step2.state || '—'} ({step2.country || 'India'})</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Experience:</Text>
          <Text style={styles.valCol}>{step2.experienceYears || '0'} Years</Text>
        </View>
      </View>

      {/* Summary Card 2: Expertise & Languages */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(12) }]}>
        <Text style={[styles.cardHeaderTitle, { fontSize: scaleFont(15), marginBottom: scaleHeight(8) }]}>
          ☸️ Systems & Languages
        </Text>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Primary System:</Text>
          <Text style={styles.valCol}>{step5.primaryExpertise || 'Vedic'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Systems Known:</Text>
          <Text style={styles.valCol}>{step3.selectedSystems.join(', ') || 'Vedic'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Languages:</Text>
          <Text style={styles.valCol}>{step4.selectedLanguages.join(', ') || 'English, Hindi'}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Certificate:</Text>
          <Text style={[styles.valCol, step5.certificateName ? { color: '#047857', fontWeight: '600' } : undefined]}>
            {step5.certificateName ? `📜 ${step5.certificateName}` : 'None provided (Optional)'}
          </Text>
        </View>
      </View>

      {/* Summary Card 3: Verification & KYC */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(12) }]}>
        <Text style={[styles.cardHeaderTitle, { fontSize: scaleFont(15), marginBottom: scaleHeight(8) }]}>
          🪪 Identity & Payout Verification
        </Text>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>ID Document:</Text>
          <Text style={styles.valCol}>{step6.idType} ({step6.idNumber || '—'})</Text>
        </View>
        {step6.idType === 'Aadhaar Card' ? (
          <>
            <View style={styles.detailRow}>
              <Text style={styles.labelCol}>Front Side:</Text>
              <Text
                style={[
                  styles.valCol,
                  step6.aadhaarFrontUri || step6.idDocumentUri ? { color: '#047857', fontWeight: '600' } : { color: '#DC2626' },
                ]}
              >
                {step6.aadhaarFrontName || step6.idDocumentName
                  ? `✓ ${step6.aadhaarFrontName || step6.idDocumentName}`
                  : step6.aadhaarFrontUri || step6.idDocumentUri
                  ? '✓ Uploaded (Front Side)'
                  : '⚠️ Missing front side'}
              </Text>
            </View>
            <View style={styles.detailRow}>
              <Text style={styles.labelCol}>Back Side:</Text>
              <Text
                style={[
                  styles.valCol,
                  step6.aadhaarBackUri ? { color: '#047857', fontWeight: '600' } : { color: '#DC2626' },
                ]}
              >
                {step6.aadhaarBackName
                  ? `✓ ${step6.aadhaarBackName}`
                  : step6.aadhaarBackUri
                  ? '✓ Uploaded (Back Side)'
                  : '⚠️ Missing back side'}
              </Text>
            </View>
          </>
        ) : (
          <View style={styles.detailRow}>
            <Text style={styles.labelCol}>Document Proof:</Text>
            <Text
              style={[
                styles.valCol,
                step6.idProofUploaded || step6.idDocumentUri ? { color: '#047857', fontWeight: '600' } : { color: '#DC2626' },
              ]}
            >
              {step6.idDocumentName
                ? `✓ ${step6.idDocumentName}`
                : step6.idProofUploaded || step6.idDocumentUri
                ? '✓ Uploaded for Review'
                : '⚠️ Not uploaded'}
            </Text>
          </View>
        )}
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Payout UPI:</Text>
          <Text style={styles.valCol}>{step6.payoutUpiId || '—'}</Text>
        </View>
        {step6.bankAccountNumber ? (
          <View style={styles.detailRow}>
            <Text style={styles.labelCol}>Bank Account:</Text>
            <Text style={styles.valCol}>•••• {step6.bankAccountNumber.slice(-4)}</Text>
          </View>
        ) : null}
      </View>

      {/* Summary Card 4: Pricing & Rates */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) }]}>
        <Text style={[styles.cardHeaderTitle, { fontSize: scaleFont(15), marginBottom: scaleHeight(8) }]}>
          💰 Consultation Rates
        </Text>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Chat Consultation:</Text>
          <Text style={styles.valCol}>₹{step7.chatRate || '25'} / min</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Audio Call:</Text>
          <Text style={styles.valCol}>₹{step7.audioRate || '35'} / min</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.labelCol}>Video Call:</Text>
          <Text style={styles.valCol}>₹{step7.videoRate || '50'} / min</Text>
        </View>
      </View>

      {/* Code of Ethics & Terms Checkbox */}
      <TouchableOpacity
        style={[styles.termsRow, { marginBottom: scaleHeight(12) }]}
        onPress={() => onToggleTerms(!agreedToTerms)}
        activeOpacity={0.7}
      >
        <View
          style={[
            styles.checkboxBox,
            agreedToTerms && styles.checkboxBoxActive,
            { width: scaleWidth(20), height: scaleWidth(20), borderRadius: scaleWidth(4) },
          ]}
        >
          {agreedToTerms && <Text style={styles.checkIcon}>✓</Text>}
        </View>
        <Text style={[styles.termsText, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(10) }]}>
          I hereby declare that all information provided is authentic and agree to Rudhvi's Astrologer Code of Conduct and Terms of Service.
        </Text>
      </TouchableOpacity>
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
  subHeading: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#475569',
    textAlign: 'center',
    fontStyle: 'italic',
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
  cardHeaderTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 4,
  },
  labelCol: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#64748B',
    fontSize: 12.5,
    flex: 1,
    marginRight: 8,
  },
  valCol: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#1E293B',
    fontSize: 12.5,
    flex: 1.4,
    textAlign: 'right',
  },
  termsRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
    padding: 12,
    borderRadius: 8,
  },
  checkboxBox: {
    borderWidth: 1.5,
    borderColor: '#94A3B8',
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxBoxActive: {
    backgroundColor: '#800000',
    borderColor: '#800000',
  },
  checkIcon: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '700',
  },
  termsText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#92400E',
    flex: 1,
    lineHeight: 18,
  },
});

export default Step8ReviewSubmit;
