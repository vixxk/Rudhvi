import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
  ActivityIndicator,
  Image,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { AstrologerPortalTranslationDictionary } from '../../../../i18n/astrologerPortalTranslations';
import { uploadMediaFile } from '../../../../api/apiClient';
import VedicPopupModal from '../../../common/VedicPopupModal';

export interface Step6FormData {
  idType: string;
  idNumber: string;
  idProofUploaded: boolean;
  idDocumentUri?: string;
  idDocumentName?: string;
  aadhaarFrontUri?: string;
  aadhaarFrontName?: string;
  aadhaarBackUri?: string;
  aadhaarBackName?: string;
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
  const { scaleWidth, scaleHeight, scaleFont, width, height } = useResponsive();
  const idOptions = ['Aadhaar Card', 'PAN Card', 'Voter ID', 'Passport'];

  const [idModalVisible, setIdModalVisible] = useState(false);
  const [uploadTarget, setUploadTarget] = useState<'front' | 'back' | 'single'>('front');
  const [removeTarget, setRemoveTarget] = useState<'front' | 'back' | 'single'>('front');
  const [isUploading, setIsUploading] = useState(false);
  const [removeModalVisible, setRemoveModalVisible] = useState(false);

  // Themed Feedback Vedic Popup Modal State (No Native Alerts)
  const [kycFeedbackModal, setKycFeedbackModal] = useState<{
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

  const showKycFeedback = (title: string, message: string, badgeText = 'Identity KYC', subBadgeText?: string) => {
    setKycFeedbackModal({
      visible: true,
      title,
      badgeText,
      subBadgeText,
      message,
    });
  };

  const handlePickFromGallery = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showKycFeedback('Permission Required', 'Please grant photo library access to upload your ID document.', 'Device Permission');
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'] as any,
        allowsEditing: true,
        quality: 0.85,
        base64: true,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        const isAadhaar = data.idType === 'Aadhaar Card';
        const targetSide = isAadhaar ? (uploadTarget === 'back' ? 'Back' : 'Front') : 'Doc';
        const fileName = asset.fileName || `${data.idType.replace(/\s+/g, '_')}_${targetSide}_${Date.now()}.jpg`;
        const initialUri = asset.base64
          ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
          : asset.uri;

        if (isAadhaar) {
          if (uploadTarget === 'back') {
            const hasFront = Boolean(data.aadhaarFrontUri || data.idDocumentUri);
            onChange({
              aadhaarBackUri: initialUri,
              aadhaarBackName: fileName,
              idProofUploaded: hasFront,
            });
          } else {
            const hasBack = Boolean(data.aadhaarBackUri);
            onChange({
              aadhaarFrontUri: initialUri,
              aadhaarFrontName: fileName,
              idDocumentUri: initialUri,
              idDocumentName: fileName,
              idProofUploaded: hasBack,
            });
          }
        } else {
          onChange({
            idProofUploaded: true,
            idDocumentUri: initialUri,
            idDocumentName: fileName,
          });
        }

        setIsUploading(true);
        try {
          const uploadRes = await uploadMediaFile(
            asset.uri,
            asset.mimeType || 'image/jpeg',
            fileName,
            'kyc-documents',
            asset.base64 || undefined
          );
          const uploadedUrl = uploadRes?.data?.url || uploadRes?.url;
          if (uploadedUrl) {
            if (isAadhaar) {
              if (uploadTarget === 'back') {
                onChange({ aadhaarBackUri: uploadedUrl });
              } else {
                onChange({ aadhaarFrontUri: uploadedUrl, idDocumentUri: uploadedUrl });
              }
            } else {
              onChange({ idDocumentUri: uploadedUrl });
            }
          }
        } catch (err) {
          console.warn('ID upload fallback to local URI:', err);
        } finally {
          setIsUploading(false);
          setIdModalVisible(false);
        }
      }
    } catch (err: any) {
      showKycFeedback('Selection Error', err?.message || 'Unable to open photos.', 'Gallery Error');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showKycFeedback('Permission Required', 'Please grant camera access to take photo of your ID.', 'Device Permission');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.85,
        base64: true,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        const isAadhaar = data.idType === 'Aadhaar Card';
        const targetSide = isAadhaar ? (uploadTarget === 'back' ? 'Back' : 'Front') : 'Doc';
        const fileName = asset.fileName || `${data.idType.replace(/\s+/g, '_')}_Camera_${targetSide}_${Date.now()}.jpg`;
        const initialUri = asset.base64
          ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
          : asset.uri;

        if (isAadhaar) {
          if (uploadTarget === 'back') {
            const hasFront = Boolean(data.aadhaarFrontUri || data.idDocumentUri);
            onChange({
              aadhaarBackUri: initialUri,
              aadhaarBackName: fileName,
              idProofUploaded: hasFront,
            });
          } else {
            const hasBack = Boolean(data.aadhaarBackUri);
            onChange({
              aadhaarFrontUri: initialUri,
              aadhaarFrontName: fileName,
              idDocumentUri: initialUri,
              idDocumentName: fileName,
              idProofUploaded: hasBack,
            });
          }
        } else {
          onChange({
            idProofUploaded: true,
            idDocumentUri: initialUri,
            idDocumentName: fileName,
          });
        }

        setIsUploading(true);
        try {
          const uploadRes = await uploadMediaFile(
            asset.uri,
            asset.mimeType || 'image/jpeg',
            fileName,
            'kyc-documents',
            asset.base64 || undefined
          );
          const uploadedUrl = uploadRes?.data?.url || uploadRes?.url;
          if (uploadedUrl) {
            if (isAadhaar) {
              if (uploadTarget === 'back') {
                onChange({ aadhaarBackUri: uploadedUrl });
              } else {
                onChange({ aadhaarFrontUri: uploadedUrl, idDocumentUri: uploadedUrl });
              }
            } else {
              onChange({ idDocumentUri: uploadedUrl });
            }
          }
        } catch (err) {
          console.warn('ID camera upload fallback to local URI:', err);
        } finally {
          setIsUploading(false);
          setIdModalVisible(false);
        }
      }
    } catch (err: any) {
      showKycFeedback('Camera Error', err?.message || 'Unable to launch camera.', 'Camera Error');
    }
  };

  const handleRemoveId = (target: 'front' | 'back' | 'single') => {
    setRemoveTarget(target);
    setRemoveModalVisible(true);
  };

  const isAadhaar = data.idType === 'Aadhaar Card';
  const frontUri = data.aadhaarFrontUri || data.idDocumentUri;
  const backUri = data.aadhaarBackUri;
  const hasFrontPhoto = Boolean(
    frontUri &&
      (frontUri.startsWith('file://') ||
        frontUri.startsWith('http') ||
        frontUri.startsWith('content://') ||
        frontUri.startsWith('data:'))
  );
  const hasBackPhoto = Boolean(
    backUri &&
      (backUri.startsWith('file://') ||
        backUri.startsWith('http') ||
        backUri.startsWith('content://') ||
        backUri.startsWith('data:'))
  );
  const hasUploadedId = isAadhaar
    ? hasFrontPhoto && hasBackPhoto
    : Boolean(data.idProofUploaded || data.idDocumentUri);

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionHeading, { fontSize: scaleFont(18), marginBottom: scaleHeight(4) }]}>
        Verification & KYC
      </Text>
      <Text style={[styles.subHeading, { fontSize: scaleFont(13), marginBottom: scaleHeight(14) }]}>
        ID verification ensures trust and authentic guidance on Rudhvi.
      </Text>

      {/* Card 1: ID Document */}
      <View
        style={[
          styles.card,
          { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) },
        ]}
      >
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
                  {
                    paddingHorizontal: scaleWidth(12),
                    paddingVertical: scaleHeight(8),
                    borderRadius: scaleWidth(16),
                    marginRight: 6,
                    marginBottom: 6,
                  },
                ]}
                onPress={() => onChange({ idType: opt })}
                activeOpacity={0.75}
              >
                <Text
                  style={[
                    styles.idPillText,
                    isSelected && styles.idPillTextActive,
                    { fontSize: scaleFont(12) },
                  ]}
                >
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
            style={[
              styles.textInput,
              { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) },
            ]}
            placeholder={`Enter ${data.idType} number`}
            placeholderTextColor="#94A3B8"
            value={data.idNumber}
            onChangeText={(idNumber) => onChange({ idNumber })}
          />
        </View>

        {/* Upload ID Section */}
        {isAadhaar ? (
          <View style={{ gap: scaleHeight(12) }}>
            {/* Front Side Upload */}
            <View>
              <Text
                style={[
                  styles.fieldLabel,
                  { fontSize: scaleFont(12.5), fontWeight: '600', marginBottom: scaleHeight(6), color: '#334155' },
                ]}
              >
                1. Front Side (Photo & Aadhaar Number) *
              </Text>
              {hasFrontPhoto ? (
                <View
                  style={[
                    styles.uploadedContainer,
                    { padding: scaleWidth(12), borderRadius: scaleWidth(8) },
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {frontUri &&
                    (frontUri.startsWith('file://') ||
                      frontUri.startsWith('http') ||
                      frontUri.startsWith('content://')) ? (
                      <Image
                        source={{ uri: frontUri }}
                        style={{
                          width: scaleWidth(44),
                          height: scaleWidth(44),
                          borderRadius: scaleWidth(6),
                          marginRight: scaleWidth(10),
                          borderWidth: 1,
                          borderColor: '#BBF7D0',
                        }}
                      />
                    ) : (
                      <View
                        style={{
                          width: scaleWidth(44),
                          height: scaleWidth(44),
                          borderRadius: scaleWidth(6),
                          backgroundColor: '#DCFCE7',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: scaleWidth(10),
                        }}
                      >
                        <Text style={{ fontSize: scaleFont(22) }}>🪪</Text>
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: scaleFont(13),
                          fontWeight: '700',
                          color: '#15803D',
                        }}
                        numberOfLines={1}
                      >
                        {data.aadhaarFrontName || data.idDocumentName || 'Aadhaar Front Side'}
                      </Text>
                      <Text style={{ fontSize: scaleFont(11), color: '#166534', marginTop: 2 }}>
                        ✓ Uploaded for Council Review
                      </Text>
                    </View>
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'flex-end',
                      marginTop: scaleHeight(10),
                      gap: scaleWidth(8),
                    }}
                  >
                    <TouchableOpacity
                      style={[
                        styles.actionPillBtn,
                        { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(5) },
                      ]}
                      onPress={() => {
                        setUploadTarget('front');
                        setIdModalVisible(true);
                      }}
                    >
                      <Text style={{ fontSize: scaleFont(11.5), color: '#800000', fontWeight: '700' }}>
                        Replace
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.actionPillBtn,
                        {
                          backgroundColor: '#FEF2F2',
                          borderColor: '#FECACA',
                          paddingHorizontal: scaleWidth(10),
                          paddingVertical: scaleHeight(5),
                        },
                      ]}
                      onPress={() => handleRemoveId('front')}
                    >
                      <Text style={{ fontSize: scaleFont(11.5), color: '#DC2626', fontWeight: '700' }}>
                        Remove
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.uploadBox,
                    { paddingVertical: scaleHeight(14), borderRadius: scaleWidth(8) },
                  ]}
                  onPress={() => {
                    setUploadTarget('front');
                    setIdModalVisible(true);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: scaleFont(22), marginBottom: 2 }}>🪪</Text>
                  <Text style={[styles.uploadBoxTitle, { fontSize: scaleFont(13) }]}>
                    Upload Aadhaar Front Side *
                  </Text>
                  <Text style={[styles.uploadBoxSub, { fontSize: scaleFont(11), marginTop: 2 }]}>
                    Portrait photo & 12-digit number (JPG, PNG scan)
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Back Side Upload */}
            <View>
              <Text
                style={[
                  styles.fieldLabel,
                  { fontSize: scaleFont(12.5), fontWeight: '600', marginBottom: scaleHeight(6), color: '#334155' },
                ]}
              >
                2. Back Side (Address & QR Code) *
              </Text>
              {hasBackPhoto ? (
                <View
                  style={[
                    styles.uploadedContainer,
                    { padding: scaleWidth(12), borderRadius: scaleWidth(8) },
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {backUri &&
                    (backUri.startsWith('file://') ||
                      backUri.startsWith('http') ||
                      backUri.startsWith('content://')) ? (
                      <Image
                        source={{ uri: backUri }}
                        style={{
                          width: scaleWidth(44),
                          height: scaleWidth(44),
                          borderRadius: scaleWidth(6),
                          marginRight: scaleWidth(10),
                          borderWidth: 1,
                          borderColor: '#BBF7D0',
                        }}
                      />
                    ) : (
                      <View
                        style={{
                          width: scaleWidth(44),
                          height: scaleWidth(44),
                          borderRadius: scaleWidth(6),
                          backgroundColor: '#DCFCE7',
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: scaleWidth(10),
                        }}
                      >
                        <Text style={{ fontSize: scaleFont(22) }}>📄</Text>
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text
                        style={{
                          fontSize: scaleFont(13),
                          fontWeight: '700',
                          color: '#15803D',
                        }}
                        numberOfLines={1}
                      >
                        {data.aadhaarBackName || 'Aadhaar Back Side'}
                      </Text>
                      <Text style={{ fontSize: scaleFont(11), color: '#166534', marginTop: 2 }}>
                        ✓ Uploaded for Council Review
                      </Text>
                    </View>
                  </View>

                  <View
                    style={{
                      flexDirection: 'row',
                      justifyContent: 'flex-end',
                      marginTop: scaleHeight(10),
                      gap: scaleWidth(8),
                    }}
                  >
                    <TouchableOpacity
                      style={[
                        styles.actionPillBtn,
                        { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(5) },
                      ]}
                      onPress={() => {
                        setUploadTarget('back');
                        setIdModalVisible(true);
                      }}
                    >
                      <Text style={{ fontSize: scaleFont(11.5), color: '#800000', fontWeight: '700' }}>
                        Replace
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.actionPillBtn,
                        {
                          backgroundColor: '#FEF2F2',
                          borderColor: '#FECACA',
                          paddingHorizontal: scaleWidth(10),
                          paddingVertical: scaleHeight(5),
                        },
                      ]}
                      onPress={() => handleRemoveId('back')}
                    >
                      <Text style={{ fontSize: scaleFont(11.5), color: '#DC2626', fontWeight: '700' }}>
                        Remove
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : (
                <TouchableOpacity
                  style={[
                    styles.uploadBox,
                    { paddingVertical: scaleHeight(14), borderRadius: scaleWidth(8) },
                  ]}
                  onPress={() => {
                    setUploadTarget('back');
                    setIdModalVisible(true);
                  }}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: scaleFont(22), marginBottom: 2 }}>📄</Text>
                  <Text style={[styles.uploadBoxTitle, { fontSize: scaleFont(13) }]}>
                    Upload Aadhaar Back Side *
                  </Text>
                  <Text style={[styles.uploadBoxSub, { fontSize: scaleFont(11), marginTop: 2 }]}>
                    Address & QR code scan (JPG, PNG scan)
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          </View>
        ) : hasUploadedId ? (
          <View
            style={[
              styles.uploadedContainer,
              { padding: scaleWidth(12), borderRadius: scaleWidth(8) },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {data.idDocumentUri &&
              (data.idDocumentUri.startsWith('file://') ||
                data.idDocumentUri.startsWith('http') ||
                data.idDocumentUri.startsWith('content://')) ? (
                <Image
                  source={{ uri: data.idDocumentUri }}
                  style={{
                    width: scaleWidth(44),
                    height: scaleWidth(44),
                    borderRadius: scaleWidth(6),
                    marginRight: scaleWidth(10),
                    borderWidth: 1,
                    borderColor: '#BBF7D0',
                  }}
                />
              ) : (
                <View
                  style={{
                    width: scaleWidth(44),
                    height: scaleWidth(44),
                    borderRadius: scaleWidth(6),
                    backgroundColor: '#DCFCE7',
                    alignItems: 'center',
                    justifyContent: 'center',
                    marginRight: scaleWidth(10),
                  }}
                >
                  <Text style={{ fontSize: scaleFont(22) }}>📄</Text>
                </View>
              )}
              <View style={{ flex: 1 }}>
                <Text
                  style={{
                    fontSize: scaleFont(13),
                    fontWeight: '700',
                    color: '#15803D',
                  }}
                  numberOfLines={1}
                >
                  {data.idDocumentName || `${data.idType} Uploaded`}
                </Text>
                <Text style={{ fontSize: scaleFont(11), color: '#166534', marginTop: 2 }}>
                  ✓ Uploaded for Council Review
                </Text>
              </View>
            </View>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'flex-end',
                marginTop: scaleHeight(10),
                gap: scaleWidth(8),
              }}
            >
              <TouchableOpacity
                style={[
                  styles.actionPillBtn,
                  { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(5) },
                ]}
                onPress={() => {
                  setUploadTarget('single');
                  setIdModalVisible(true);
                }}
              >
                <Text style={{ fontSize: scaleFont(11.5), color: '#800000', fontWeight: '700' }}>
                  Replace
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.actionPillBtn,
                  {
                    backgroundColor: '#FEF2F2',
                    borderColor: '#FECACA',
                    paddingHorizontal: scaleWidth(10),
                    paddingVertical: scaleHeight(5),
                  },
                ]}
                onPress={() => handleRemoveId('single')}
              >
                <Text style={{ fontSize: scaleFont(11.5), color: '#DC2626', fontWeight: '700' }}>
                  Remove
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : (
          <TouchableOpacity
            style={[
              styles.uploadBox,
              { paddingVertical: scaleHeight(14), borderRadius: scaleWidth(8) },
            ]}
            onPress={() => {
              setUploadTarget('single');
              setIdModalVisible(true);
            }}
            activeOpacity={0.8}
          >
            <Text style={{ fontSize: scaleFont(22), marginBottom: 2 }}>📁</Text>
            <Text style={[styles.uploadBoxTitle, { fontSize: scaleFont(13) }]}>
              Upload {data.idType} Proof *
            </Text>
            <Text style={[styles.uploadBoxSub, { fontSize: scaleFont(11), marginTop: 2 }]}>
              Camera photo or PDF / JPG scan (Max 5MB)
            </Text>
          </TouchableOpacity>
        )}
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
            style={[
              styles.textInput,
              { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) },
            ]}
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
            style={[
              styles.textInput,
              { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) },
            ]}
            placeholder="Enter bank account number"
            placeholderTextColor="#94A3B8"
            keyboardType="number-pad"
            value={data.bankAccountNumber}
            onChangeText={(bankAccountNumber) => onChange({ bankAccountNumber })}
          />
        </View>
      </View>

      {/* Upload ID Document Modal */}
      <Modal
        visible={idModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIdModalVisible(false)}
      >
        <TouchableOpacity
          style={{
            flex: 1,
            backgroundColor: 'rgba(0,0,0,0.5)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: scaleWidth(16),
          }}
          activeOpacity={1}
          onPress={() => setIdModalVisible(false)}
        >
          <TouchableOpacity
            style={{
              backgroundColor: '#FFFFFF',
              borderRadius: scaleWidth(16),
              padding: scaleWidth(18),
              width: Math.min(width - 32, 420),
              maxHeight: height * 0.85,
            }}
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: scaleHeight(12),
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: scaleFont(18), marginRight: scaleWidth(6) }}>🪪</Text>
                <Text
                  style={{
                    fontSize: scaleFont(16.5),
                    fontFamily: 'PlayfairDisplay_700Bold',
                    fontWeight: '700',
                    color: '#800000',
                  }}
                >
                  {isAadhaar
                    ? uploadTarget === 'back'
                      ? 'Upload Aadhaar Card (Back Side)'
                      : 'Upload Aadhaar Card (Front Side)'
                    : `Upload ${data.idType}`}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setIdModalVisible(false)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={scaleFont(22)} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false}>
              <Text
                style={{
                  fontSize: scaleFont(12.5),
                  color: '#475569',
                  marginBottom: scaleHeight(14),
                  lineHeight: scaleFont(18),
                }}
              >
                {isAadhaar
                  ? uploadTarget === 'back'
                    ? 'Upload a clear back-side photo or scan showing your residential address, father/husband name, and official QR code.'
                    : 'Upload a clear front-side photo or scan showing your portrait photo, legal name, and 12-digit Aadhaar number.'
                  : `Upload clear photo or scanned copy of your ${data.idType}. ID documents are securely stored and verified by the Rudhvi Vedic Council.`}
              </Text>

              {/* Upload Options */}
              <View style={{ gap: scaleHeight(10), marginBottom: scaleHeight(14) }}>
                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#FAF8F5',
                    borderWidth: 1.5,
                    borderColor: '#D4AF37',
                    borderRadius: scaleWidth(8),
                    padding: scaleWidth(12),
                  }}
                  onPress={handlePickFromGallery}
                  disabled={isUploading}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: scaleFont(24), marginRight: scaleWidth(12) }}>🖼️</Text>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: scaleFont(13.5),
                        fontWeight: '700',
                        color: '#1E293B',
                      }}
                    >
                      Choose from Gallery / Files
                    </Text>
                    <Text style={{ fontSize: scaleFont(11), color: '#64748B', marginTop: 2 }}>
                      JPG, PNG or PDF scans of your {data.idType}
                    </Text>
                  </View>
                  {isUploading ? (
                    <ActivityIndicator size="small" color="#800000" />
                  ) : (
                    <Text style={{ fontSize: scaleFont(13), color: '#800000', fontWeight: '700' }}>
                      Browse →
                    </Text>
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#FAF8F5',
                    borderWidth: 1,
                    borderColor: '#E2E8F0',
                    borderRadius: scaleWidth(8),
                    padding: scaleWidth(12),
                  }}
                  onPress={handleTakePhoto}
                  disabled={isUploading}
                  activeOpacity={0.8}
                >
                  <Text style={{ fontSize: scaleFont(24), marginRight: scaleWidth(12) }}>📷</Text>
                  <View style={{ flex: 1 }}>
                    <Text
                      style={{
                        fontSize: scaleFont(13.5),
                        fontWeight: '700',
                        color: '#1E293B',
                      }}
                    >
                      Capture with Camera
                    </Text>
                    <Text style={{ fontSize: scaleFont(11), color: '#64748B', marginTop: 2 }}>
                      Snap a live photo of your physical card
                    </Text>
                  </View>
                  <Text style={{ fontSize: scaleFont(13), color: '#800000', fontWeight: '700' }}>
                    Camera →
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Uploaded Preview in Modal */}
              {((isAadhaar && uploadTarget === 'back' && hasBackPhoto) ||
                (isAadhaar && uploadTarget === 'front' && hasFrontPhoto) ||
                (!isAadhaar && hasUploadedId)) && (
                <View
                  style={{
                    backgroundColor: '#F0FDF4',
                    borderWidth: 1,
                    borderColor: '#86EFAC',
                    borderRadius: scaleWidth(8),
                    padding: scaleWidth(12),
                    marginBottom: scaleHeight(12),
                  }}
                >
                  <Text
                    style={{
                      fontSize: scaleFont(12.5),
                      fontWeight: '700',
                      color: '#166534',
                      marginBottom: 4,
                    }}
                  >
                    ✓ Document Selected
                  </Text>
                  <Text style={{ fontSize: scaleFont(11.5), color: '#334155' }} numberOfLines={1}>
                    {isAadhaar
                      ? uploadTarget === 'back'
                        ? data.aadhaarBackName || 'Aadhaar Back Side'
                        : data.aadhaarFrontName || data.idDocumentName || 'Aadhaar Front Side'
                      : data.idDocumentName || `${data.idType} Proof`}
                  </Text>
                </View>
              )}
            </ScrollView>

            {/* Bottom Done Button */}
            <TouchableOpacity
              style={{
                backgroundColor: '#800000',
                borderRadius: scaleWidth(8),
                paddingVertical: scaleHeight(10),
                alignItems: 'center',
                justifyContent: 'center',
                marginTop: scaleHeight(8),
              }}
              onPress={() => setIdModalVisible(false)}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: scaleFont(14) }}>
                Done ✓
              </Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Remove ID Proof Confirmation Modal */}
      <VedicPopupModal
        visible={removeModalVisible}
        type="confirm"
        title={
          isAadhaar
            ? removeTarget === 'back'
              ? 'Remove Aadhaar Back Side?'
              : 'Remove Aadhaar Front Side?'
            : 'Remove ID Document?'
        }
        badgeText={data.idType}
        subBadgeText={
          isAadhaar
            ? removeTarget === 'back'
              ? data.aadhaarBackName || 'Back Side Photo'
              : data.aadhaarFrontName || data.idDocumentName || 'Front Side Photo'
            : data.idDocumentName || 'Uploaded ID File'
        }
        message={
          isAadhaar
            ? removeTarget === 'back'
              ? 'Are you sure you want to remove the back side photo of your Aadhaar Card?'
              : 'Are you sure you want to remove the front side photo of your Aadhaar Card?'
            : 'Are you sure you want to remove this uploaded government ID document from your partner application?'
        }
        confirmText="Yes, Remove"
        cancelText="Keep Document"
        onConfirm={() => {
          if (isAadhaar) {
            if (removeTarget === 'back') {
              onChange({
                aadhaarBackUri: '',
                aadhaarBackName: '',
                idProofUploaded: false,
              });
            } else {
              onChange({
                aadhaarFrontUri: '',
                aadhaarFrontName: '',
                idDocumentUri: '',
                idDocumentName: '',
                idProofUploaded: false,
              });
            }
          } else {
            onChange({
              idProofUploaded: false,
              idDocumentUri: '',
              idDocumentName: '',
              aadhaarFrontUri: '',
              aadhaarFrontName: '',
              aadhaarBackUri: '',
              aadhaarBackName: '',
            });
          }
          setRemoveModalVisible(false);
        }}
        onCancel={() => setRemoveModalVisible(false)}
      />

      {/* Themed Feedback Vedic Popup Modal */}
      <VedicPopupModal
        visible={kycFeedbackModal.visible}
        type="info"
        title={kycFeedbackModal.title}
        badgeText={kycFeedbackModal.badgeText}
        subBadgeText={kycFeedbackModal.subBadgeText}
        message={kycFeedbackModal.message}
        confirmText="Understood"
        onConfirm={() => setKycFeedbackModal((p) => ({ ...p, visible: false }))}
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
  uploadBoxTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  uploadBoxSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
  uploadedContainer: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  actionPillBtn: {
    backgroundColor: '#FAF5EE',
    borderWidth: 1,
    borderColor: '#E5D5BC',
    borderRadius: 6,
  },
});

export default Step6KycVerification;
