import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { useResponsive } from '../../../../theme/useResponsive';
import { AstrologerPortalTranslationDictionary } from '../../../../i18n/astrologerPortalTranslations';

export interface Step6FormData {
  idType: string;
  idNumber: string;
  idProofUploaded: boolean;
  payoutUpiId: string;
  bankAccountNumber: string;
  bankIfscCode: string;
}

interface Step6Props {
  data: Step6FormData;
  onChange: (data: Partial<Step6FormData>) => void;
  strings: AstrologerPortalTranslationDictionary;
}

export const Step6KycVerification: React.FC<Step6Props> = ({ data, onChange }) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const idOptions = ['Aadhaar Card', 'PAN Card', 'Voter ID', 'Passport'];

  const handleUploadId = () => {
    Alert.alert(
      'Upload ID Document',
      'Select document file (PDF or JPG):',
      [
        {
          text: 'Upload Government ID',
          onPress: () => onChange({ idProofUploaded: true }),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionHeading, { fontSize: scaleFont(18), marginBottom: scaleHeight(4) }]}>
        Verification & KYC
      </Text>
      <Text style={[styles.subHeading, { fontSize: scaleFont(13), marginBottom: scaleHeight(14) }]}>
        ID verification ensures trust and authentic guidance on Rudhvi.
      </Text>

      {/* Card 1: ID Document */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) }]}>
        <View style={[styles.cardHeader, { marginBottom: scaleHeight(12) }]}>
          <Text style={{ fontSize: scaleFont(16), marginRight: scaleWidth(8) }}>🪪</Text>
          <Text style={[styles.cardTitle, { fontSize: scaleFont(16) }]}>Government ID Verification</Text>
        </View>

        {/* ID Type Pills */}
        <View style={[styles.pillsRow, { marginBottom: scaleHeight(14) }]}>
          {idOptions.map((opt) => {
            const isSelected = data.idType === opt;
            return (
              <TouchableOpacity
                key={opt}
                style={[
                  styles.idPill,
                  isSelected && styles.idPillActive,
                  { paddingHorizontal: scaleWidth(12), paddingVertical: scaleHeight(8), borderRadius: scaleWidth(16), marginRight: 6, marginBottom: 6 },
                ]}
                onPress={() => onChange({ idType: opt })}
                activeOpacity={0.75}
              >
                <Text style={[styles.idPillText, isSelected && styles.idPillTextActive, { fontSize: scaleFont(12) }]}>
                  {opt}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ID Number */}
        <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(13), marginBottom: scaleHeight(6) }]}>
            {data.idType} Number *
          </Text>
          <TextInput
            style={[styles.textInput, { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) }]}
            placeholder={`Enter ${data.idType} number`}
            placeholderTextColor="#94A3B8"
            value={data.idNumber}
            onChangeText={(idNumber) => onChange({ idNumber })}
          />
        </View>

        {/* Upload Button */}
        <TouchableOpacity
          style={[
            styles.uploadBox,
            data.idProofUploaded && styles.uploadBoxDone,
            { paddingVertical: scaleHeight(14), borderRadius: scaleWidth(8) },
          ]}
          onPress={handleUploadId}
          activeOpacity={0.8}
        >
          <Text style={{ fontSize: scaleFont(20), marginBottom: 2 }}>{data.idProofUploaded ? '✅' : '📁'}</Text>
          <Text style={[styles.uploadBoxTitle, { fontSize: scaleFont(13) }]}>
            {data.idProofUploaded ? 'ID Document Uploaded' : 'Upload ID Proof (Front & Back)'}
          </Text>
          <Text style={[styles.uploadBoxSub, { fontSize: scaleFont(11), marginTop: 2 }]}>PDF, JPG or PNG (Max 5MB)</Text>
        </TouchableOpacity>
      </View>

      {/* Card 2: Payout Account */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12) }]}>
        <View style={[styles.cardHeader, { marginBottom: scaleHeight(12) }]}>
          <Text style={{ fontSize: scaleFont(16), marginRight: scaleWidth(8) }}>🏦</Text>
          <Text style={[styles.cardTitle, { fontSize: scaleFont(16) }]}>Consultation Payout Details</Text>
        </View>

        <View style={[styles.inputGroup, { marginBottom: scaleHeight(12) }]}>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(13), marginBottom: scaleHeight(6) }]}>
            UPI ID for Instant Payouts *
          </Text>
          <TextInput
            style={[styles.textInput, { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) }]}
            placeholder="e.g. yourname@okhdfcbank"
            placeholderTextColor="#94A3B8"
            value={data.payoutUpiId}
            onChangeText={(payoutUpiId) => onChange({ payoutUpiId })}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.fieldLabel, { fontSize: scaleFont(13), marginBottom: scaleHeight(6) }]}>
            Bank Account Number (Optional)
          </Text>
          <TextInput
            style={[styles.textInput, { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) }]}
            placeholder="Enter bank account number"
            placeholderTextColor="#94A3B8"
            keyboardType="number-pad"
            value={data.bankAccountNumber}
            onChangeText={(bankAccountNumber) => onChange({ bankAccountNumber })}
          />
        </View>
      </View>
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  pillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  idPill: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  idPillActive: {
    backgroundColor: '#FFF7ED',
    borderColor: '#800000',
  },
  idPillText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#475569',
  },
  idPillTextActive: {
    color: '#800000',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  inputGroup: {
    width: '100%',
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
  uploadBox: {
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    borderStyle: 'dashed',
    backgroundColor: '#FFFDF9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadBoxDone: {
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  uploadBoxTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  uploadBoxSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
});

export default Step6KycVerification;
