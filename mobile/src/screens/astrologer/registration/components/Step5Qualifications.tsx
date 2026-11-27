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
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { uploadMediaFile } from '../../../../api/apiClient';
import { useResponsive } from '../../../../theme/useResponsive';
import { AstrologerPortalTranslationDictionary } from '../../../../i18n/astrologerPortalTranslations';
import VedicPopupModal from '../../../common/VedicPopupModal';

export interface Step5FormData {
  primaryExpertise: string;
  primaryLanguage: string;
  learningBackground: string;
  guruInstitute: string;
  educationQualification: string;
  certificateName: string | null;
  certificateUri?: string | null;
  professionalIntro: string;
  workedOnOtherPlatform: boolean;
  platformName: string;
}

interface Step5Props {
  data: Step5FormData;
  chosenSystems: string[];
  chosenLanguages: string[];
  onChange: (data: Partial<Step5FormData>) => void;
  strings: AstrologerPortalTranslationDictionary;
}

const LEARNING_BACKGROUNDS = [
  'Gurukul / Traditional Lineage (Parampara)',
  'Ancestral / Family Tradition',
  'Formal Academic Institute / University',
  'Certified Astrology Academy',
  'Self-Taught with Mentorship',
];

const CERTIFICATE_PRESETS = [
  'Jyotish Acharya Degree (Vedic Astrology)',
  'Jyotish Visharad / Jyotish Ratna',
  'Gurukul Parampara Lineage Sanad',
  'Hastarekha & Palmistry Certification',
  'Vastu Shastra Acharya Diploma',
  'Numerology & Prashna Shastra Diploma',
  'Tarot Master Reader Certification',
];

export const Step5Qualifications: React.FC<Step5Props> = ({
  data,
  chosenSystems,
  chosenLanguages,
  onChange,
  strings,
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const [expertiseModalVisible, setExpertiseModalVisible] = useState(false);
  const [languageModalVisible, setLanguageModalVisible] = useState(false);
  const [learningModalVisible, setLearningModalVisible] = useState(false);
  const [certificateModalVisible, setCertificateModalVisible] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  // Themed Feedback Vedic Popup Modal State (No Native Alerts)
  const [certFeedbackModal, setCertFeedbackModal] = useState<{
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

  const showCertFeedback = (title: string, message: string, badgeText = 'Certificate Document', subBadgeText?: string) => {
    setCertFeedbackModal({
      visible: true,
      title,
      badgeText,
      subBadgeText,
      message,
    });
  };

  const availableSystems = chosenSystems.length > 0 ? chosenSystems : ['Vedic', 'KP System', 'Numerology', 'Tarot Reading'];
  const availableLanguages = chosenLanguages.length > 0 ? chosenLanguages : ['English', 'हिन्दी (Hindi)'];

  const handlePickFromGallery = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showCertFeedback('Permission Required', 'Please grant photo library access to upload certificate.', 'Device Permission');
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
        const fileName = asset.fileName || `Jyotish_Certificate_${Date.now()}.jpg`;
        const initialUri = asset.base64
          ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
          : asset.uri;
        onChange({ certificateName: fileName, certificateUri: initialUri });
        setIsUploading(true);
        try {
          const uploadRes = await uploadMediaFile(
            asset.uri,
            asset.mimeType || 'image/jpeg',
            fileName,
            'certificates',
            asset.base64 || undefined
          );
          const uploadedUrl = uploadRes?.data?.url || uploadRes?.url;
          if (uploadedUrl) {
            onChange({ certificateUri: uploadedUrl });
          }
        } catch (err) {
          console.warn('Certificate upload fallback to local URI:', err);
        } finally {
          setIsUploading(false);
        }
      }
    } catch (err: any) {
      showCertFeedback('Selection Error', err?.message || 'Unable to open photos.', 'Gallery Error');
    }
  };

  const handleTakePhoto = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showCertFeedback('Permission Required', 'Please grant camera access to take certificate photo.', 'Device Permission');
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        quality: 0.85,
      });
      if (!res.canceled && res.assets && res.assets.length > 0) {
        const asset = res.assets[0];
        const fileName = asset.fileName || `Certificate_Camera_${Date.now()}.jpg`;
        onChange({ certificateName: fileName, certificateUri: asset.uri });
        setIsUploading(true);
        try {
          const uploadRes = await uploadMediaFile(
            asset.uri,
            asset.mimeType || 'image/jpeg',
            fileName,
            'certificates'
          );
          const uploadedUrl = uploadRes?.data?.url || uploadRes?.url;
          if (uploadedUrl) {
            onChange({ certificateUri: uploadedUrl });
          }
        } catch (err) {
          console.warn('Certificate camera upload fallback:', err);
        } finally {
          setIsUploading(false);
        }
      }
    } catch (err: any) {
      showCertFeedback('Camera Error', err?.message || 'Unable to open camera.', 'Camera Error');
    }
  };

  return (
    <View style={styles.container}>
      <Text style={[styles.sectionHeading, { fontSize: scaleFont(18), marginBottom: scaleHeight(12) }]}>
        {strings.professionalDetailsSection}
      </Text>

      {/* Card 1: Your Specialisation */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) }]}>
        <View style={[styles.cardHeader, { marginBottom: scaleHeight(12) }]}>
          <Text style={{ fontSize: scaleFont(16), marginRight: scaleWidth(8) }}>🎯</Text>
          <Text style={[styles.cardTitle, { fontSize: scaleFont(16) }]}>{strings.yourSpecialisation}</Text>
        </View>

        {/* Primary Expertise */}
        <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
          <View style={styles.labelRow}>
            <Text style={{ fontSize: scaleFont(13), marginRight: scaleWidth(6), color: '#800000' }}>⭐</Text>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>{strings.primaryExpertiseLabel}</Text>
          </View>
          <TouchableOpacity
            style={[styles.dropdownSelector, { height: scaleHeight(46), borderRadius: scaleWidth(8) }]}
            onPress={() => setExpertiseModalVisible(true)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.dropdownText,
                { fontSize: scaleFont(13.5), color: data.primaryExpertise ? '#1E293B' : '#94A3B8' },
              ]}
            >
              {data.primaryExpertise || strings.selectPrimaryExpertise}
            </Text>
            <Text style={{ fontSize: scaleFont(11), color: '#64748B' }}>▾</Text>
          </TouchableOpacity>
        </View>

        {/* Primary Language */}
        <View style={styles.inputGroup}>
          <View style={styles.labelRow}>
            <Text style={{ fontSize: scaleFont(13), marginRight: scaleWidth(6), color: '#800000' }}>🌐</Text>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>{strings.primaryLanguageLabel}</Text>
          </View>
          <TouchableOpacity
            style={[styles.dropdownSelector, { height: scaleHeight(46), borderRadius: scaleWidth(8) }]}
            onPress={() => setLanguageModalVisible(true)}
            activeOpacity={0.8}
          >
            <Text
              style={[
                styles.dropdownText,
                { fontSize: scaleFont(13.5), color: data.primaryLanguage ? '#1E293B' : '#94A3B8' },
              ]}
            >
              {data.primaryLanguage || strings.selectPrimaryLanguage}
            </Text>
            <Text style={{ fontSize: scaleFont(11), color: '#64748B' }}>▾</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Card 2: Learning & Qualifications */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) }]}>
        <View style={[styles.cardHeader, { marginBottom: scaleHeight(12) }]}>
          <Text style={{ fontSize: scaleFont(16), marginRight: scaleWidth(8) }}>🎓</Text>
          <Text style={[styles.cardTitle, { fontSize: scaleFont(16) }]}>{strings.learningQualifications}</Text>
        </View>

        {/* How did you learn astrology */}
        <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
          <View style={styles.labelRow}>
            <Text style={{ fontSize: scaleFont(13), marginRight: scaleWidth(6), color: '#800000' }}>📖</Text>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>{strings.howDidYouLearnLabel}</Text>
          </View>
          <TouchableOpacity
            style={[styles.dropdownSelector, { height: scaleHeight(46), borderRadius: scaleWidth(8) }]}
            onPress={() => setLearningModalVisible(true)}
            activeOpacity={0.8}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.dropdownText,
                { fontSize: scaleFont(13), color: data.learningBackground ? '#1E293B' : '#94A3B8' },
              ]}
            >
              {data.learningBackground || strings.selectLearningBackground}
            </Text>
            <Text style={{ fontSize: scaleFont(11), color: '#64748B' }}>▾</Text>
          </TouchableOpacity>
        </View>

        {/* Guru / Institute */}
        <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
          <View style={styles.labelRow}>
            <Text style={{ fontSize: scaleFont(13), marginRight: scaleWidth(6), color: '#800000' }}>👥</Text>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>{strings.guruInstituteLabel}</Text>
          </View>
          <TextInput
            style={[styles.textInput, { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) }]}
            placeholder={strings.guruInstitutePlaceholder}
            placeholderTextColor="#94A3B8"
            value={data.guruInstitute}
            onChangeText={(guruInstitute) => onChange({ guruInstitute })}
          />
        </View>

        {/* Education / Qualification */}
        <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
          <View style={styles.labelRow}>
            <Text style={{ fontSize: scaleFont(13), marginRight: scaleWidth(6), color: '#800000' }}>📜</Text>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>{strings.educationQualificationLabel}</Text>
          </View>
          <TextInput
            style={[styles.textInput, { height: scaleHeight(46), fontSize: scaleFont(14), borderRadius: scaleWidth(8) }]}
            placeholder={strings.educationPlaceholder}
            placeholderTextColor="#94A3B8"
            value={data.educationQualification}
            onChangeText={(educationQualification) => onChange({ educationQualification })}
          />
        </View>

        {/* Certificates */}
        <View style={styles.inputGroup}>
          <View style={styles.labelRow}>
            <Text style={{ fontSize: scaleFont(13), marginRight: scaleWidth(6), color: '#800000' }}>📜</Text>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>{strings.certificatesLabel}</Text>
          </View>
          <TouchableOpacity
            style={[
              styles.uploadCertificateBox,
              data.certificateName && {
                borderColor: '#16A34A',
                backgroundColor: '#F0FDF4',
                borderStyle: 'solid',
              },
              { paddingVertical: scaleHeight(14), borderRadius: scaleWidth(8) },
            ]}
            onPress={() => setCertificateModalVisible(true)}
            activeOpacity={0.8}
          >
            <Text
              style={{
                fontSize: scaleFont(24),
                color: data.certificateName ? '#16A34A' : '#800000',
                marginBottom: 2,
              }}
            >
              {data.certificateName ? '📜' : '☁️'}
            </Text>
            <Text
              style={[
                styles.uploadCertificateTitle,
                data.certificateName && { color: '#166534', fontWeight: '700' },
                { fontSize: scaleFont(13) },
              ]}
              numberOfLines={1}
            >
              {data.certificateName ? `✓ ${data.certificateName}` : strings.uploadCertificate}
            </Text>
            <Text
              style={[
                styles.certificateHint,
                data.certificateName && { color: '#047857' },
                { fontSize: scaleFont(11), marginTop: 2 },
              ]}
            >
              {data.certificateName
                ? 'Tap to manage or change certificate'
                : strings.certificateFormatHint}
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Card 3: Professional Experience */}
      <View style={[styles.card, { padding: scaleWidth(16), borderRadius: scaleWidth(12) }]}>
        <View style={[styles.cardHeader, { marginBottom: scaleHeight(12) }]}>
          <Text style={{ fontSize: scaleFont(16), marginRight: scaleWidth(8) }}>💼</Text>
          <Text style={[styles.cardTitle, { fontSize: scaleFont(16) }]}>{strings.professionalExperience}</Text>
        </View>

        {/* Professional Introduction */}
        <View style={[styles.inputGroup, { marginBottom: scaleHeight(14) }]}>
          <View style={styles.labelRow}>
            <Text style={{ fontSize: scaleFont(13), marginRight: scaleWidth(6), color: '#800000' }}>📝</Text>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>{strings.professionalIntroLabel}</Text>
          </View>
          <TextInput
            style={[
              styles.textInput,
              styles.textArea,
              { height: scaleHeight(90), fontSize: scaleFont(13.5), borderRadius: scaleWidth(8) },
            ]}
            placeholder={strings.professionalIntroPlaceholder}
            placeholderTextColor="#94A3B8"
            multiline
            numberOfLines={4}
            maxLength={500}
            textAlignVertical="top"
            value={data.professionalIntro}
            onChangeText={(professionalIntro) => onChange({ professionalIntro })}
          />
          <Text style={[styles.charCounter, { fontSize: scaleFont(11), marginTop: scaleHeight(4) }]}>
            {data.professionalIntro.length} / 500 characters
          </Text>
        </View>

        {/* Worked on another platform? */}
        <View style={styles.inputGroup}>
          <View style={styles.labelRow}>
            <Text style={{ fontSize: scaleFont(13), marginRight: scaleWidth(6), color: '#800000' }}>👥</Text>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>{strings.workedOtherPlatformLabel}</Text>
          </View>

          <View style={[styles.radioRow, { marginVertical: scaleHeight(6) }]}>
            {/* Yes Radio */}
            <TouchableOpacity
              style={styles.radioOption}
              onPress={() => onChange({ workedOnOtherPlatform: true })}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.radioOuter,
                  { width: scaleWidth(18), height: scaleWidth(18), borderRadius: scaleWidth(9) },
                ]}
              >
                {data.workedOnOtherPlatform && (
                  <View
                    style={[
                      styles.radioInner,
                      { width: scaleWidth(10), height: scaleWidth(10), borderRadius: scaleWidth(5) },
                    ]}
                  />
                )}
              </View>
              <Text style={[styles.radioLabel, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(6) }]}>
                {strings.yesOption}
              </Text>
            </TouchableOpacity>

            {/* No Radio */}
            <TouchableOpacity
              style={[styles.radioOption, { marginLeft: scaleWidth(24) }]}
              onPress={() => onChange({ workedOnOtherPlatform: false, platformName: '' })}
              activeOpacity={0.7}
            >
              <View
                style={[
                  styles.radioOuter,
                  { width: scaleWidth(18), height: scaleWidth(18), borderRadius: scaleWidth(9) },
                ]}
              >
                {!data.workedOnOtherPlatform && (
                  <View
                    style={[
                      styles.radioInner,
                      { width: scaleWidth(10), height: scaleWidth(10), borderRadius: scaleWidth(5) },
                    ]}
                  />
                )}
              </View>
              <Text style={[styles.radioLabel, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(6) }]}>
                {strings.noOption}
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[styles.platformHint, { fontSize: scaleFont(11) }]}>
            {strings.workedOtherPlatformHint}
          </Text>

          {data.workedOnOtherPlatform && (
            <TextInput
              style={[
                styles.textInput,
                { height: scaleHeight(46), fontSize: scaleFont(13.5), borderRadius: scaleWidth(8), marginTop: scaleHeight(8) },
              ]}
              placeholder="e.g. Astrotalk, GaneshaSpeaks, InstaAstro"
              placeholderTextColor="#94A3B8"
              value={data.platformName}
              onChangeText={(platformName) => onChange({ platformName })}
            />
          )}
        </View>
      </View>

      {/* Review Notice Banner */}
      <View
        style={[
          styles.reviewBanner,
          {
            paddingVertical: scaleHeight(10),
            paddingHorizontal: scaleWidth(14),
            borderRadius: scaleWidth(10),
            marginTop: scaleHeight(14),
          },
        ]}
      >
        <Text style={{ fontSize: scaleFont(15), marginRight: scaleWidth(8) }}>🛡️</Text>
        <Text style={[styles.reviewBannerText, { fontSize: scaleFont(12.5) }]}>
          {strings.certificatesReviewedBadge}
        </Text>
      </View>

      {/* Modals */}
      {/* Expertise Modal */}
      <Modal visible={expertiseModalVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setExpertiseModalVisible(false)}>
          <View style={[styles.modalContent, { borderRadius: scaleWidth(14), padding: scaleWidth(16) }]}>
            <Text style={[styles.modalTitle, { fontSize: scaleFont(16), marginBottom: scaleHeight(12) }]}>
              {strings.selectPrimaryExpertise}
            </Text>
            {availableSystems.map((s) => (
              <TouchableOpacity
                key={s}
                style={[styles.modalOption, data.primaryExpertise === s && styles.modalOptionSelected, { paddingVertical: scaleHeight(10) }]}
                onPress={() => {
                  onChange({ primaryExpertise: s });
                  setExpertiseModalVisible(false);
                }}
              >
                <Text style={[styles.modalOptionText, data.primaryExpertise === s && styles.modalOptionTextSelected, { fontSize: scaleFont(13.5) }]}>
                  {s}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Language Modal */}
      <Modal visible={languageModalVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setLanguageModalVisible(false)}>
          <View style={[styles.modalContent, { borderRadius: scaleWidth(14), padding: scaleWidth(16) }]}>
            <Text style={[styles.modalTitle, { fontSize: scaleFont(16), marginBottom: scaleHeight(12) }]}>
              {strings.selectPrimaryLanguage}
            </Text>
            {availableLanguages.map((l) => (
              <TouchableOpacity
                key={l}
                style={[styles.modalOption, data.primaryLanguage === l && styles.modalOptionSelected, { paddingVertical: scaleHeight(10) }]}
                onPress={() => {
                  onChange({ primaryLanguage: l });
                  setLanguageModalVisible(false);
                }}
              >
                <Text style={[styles.modalOptionText, data.primaryLanguage === l && styles.modalOptionTextSelected, { fontSize: scaleFont(13.5) }]}>
                  {l}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Learning Background Modal */}
      <Modal
        visible={learningModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setLearningModalVisible(false)}
      >
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setLearningModalVisible(false)}>
          <TouchableOpacity
            activeOpacity={1}
            style={[styles.modalContent, { borderRadius: scaleWidth(14), padding: scaleWidth(16), maxHeight: '75%', flexShrink: 1 }]}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: scaleHeight(12),
                paddingBottom: scaleHeight(8),
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: '#E2E8F0',
              }}
            >
              <Text style={[styles.modalTitle, { fontSize: scaleFont(16) }]}>
                {strings.selectLearningBackground}
              </Text>
              <TouchableOpacity onPress={() => setLearningModalVisible(false)} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={{ fontSize: scaleFont(16), color: '#64748B', fontWeight: 'bold' }}>✕</Text>
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={true} keyboardShouldPersistTaps="handled">
              {LEARNING_BACKGROUNDS.map((lb) => (
                <TouchableOpacity
                  key={lb}
                  style={[styles.modalOption, data.learningBackground === lb && styles.modalOptionSelected, { paddingVertical: scaleHeight(12), paddingHorizontal: scaleWidth(8), borderRadius: scaleWidth(6) }]}
                  onPress={() => {
                    onChange({ learningBackground: lb });
                    setLearningModalVisible(false);
                  }}
                >
                  <Text style={[styles.modalOptionText, data.learningBackground === lb && styles.modalOptionTextSelected, { fontSize: scaleFont(13) }]}>
                    {lb} {data.learningBackground === lb ? ' ✓' : ''}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Upload Certificate Popup Modal */}
      <Modal
        visible={certificateModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setCertificateModalVisible(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setCertificateModalVisible(false)}
        >
          <TouchableOpacity
            activeOpacity={1}
            style={[
              styles.modalContent,
              {
                borderRadius: scaleWidth(14),
                padding: scaleWidth(16),
                maxHeight: '80%',
                maxWidth: 380,
                flexShrink: 1,
              },
            ]}
          >
            {/* Modal Header */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginBottom: scaleHeight(12),
                paddingBottom: scaleHeight(8),
                borderBottomWidth: StyleSheet.hairlineWidth,
                borderBottomColor: '#E2E8F0',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Text style={{ fontSize: scaleFont(18), marginRight: scaleWidth(8) }}>📜</Text>
                <Text style={[styles.modalTitle, { fontSize: scaleFont(16) }]}>
                  {strings.uploadCertificate}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setCertificateModalVisible(false)}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              >
                <Text style={{ fontSize: scaleFont(16), color: '#64748B', fontWeight: 'bold' }}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={true}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingBottom: scaleHeight(12) }}
            >
              <Text style={{ fontSize: scaleFont(12), color: '#64748B', marginBottom: scaleHeight(12) }}>
                Upload an authentic diploma, Jyotish Acharya certification, or Gurukul lineage document.
              </Text>

              {/* Upload Status Card if selected */}
              {data.certificateName && (
                <View
                  style={{
                    backgroundColor: '#ECFDF5',
                    borderWidth: 1,
                    borderColor: '#A7F3D0',
                    borderRadius: scaleWidth(8),
                    padding: scaleWidth(12),
                    marginBottom: scaleHeight(14),
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  }}
                >
                  <View style={{ flex: 1, marginRight: scaleWidth(8) }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text style={{ fontSize: scaleFont(14), color: '#059669', marginRight: 4 }}>✓</Text>
                      <Text style={{ fontSize: scaleFont(12.5), fontWeight: '700', color: '#065F46' }} numberOfLines={1}>
                        {data.certificateName}
                      </Text>
                    </View>
                    <Text style={{ fontSize: scaleFont(11), color: '#047857', marginTop: 2 }}>
                      {data.certificateUri ? 'Ready for verification' : 'Title selected'}
                    </Text>
                  </View>
                  <TouchableOpacity
                    onPress={() => onChange({ certificateName: null, certificateUri: null })}
                    style={{ padding: 4 }}
                  >
                    <Text style={{ fontSize: scaleFont(11.5), color: '#DC2626', fontWeight: '600' }}>Remove</Text>
                  </TouchableOpacity>
                </View>
              )}

              {/* Primary Action Tiles */}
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
                    <Text style={{ fontSize: scaleFont(13.5), fontWeight: '700', color: '#1E293B' }}>
                      Choose Photo / Document
                    </Text>
                    <Text style={{ fontSize: scaleFont(11), color: '#64748B', marginTop: 2 }}>
                      Upload certificate scan (JPG, PNG or PDF)
                    </Text>
                  </View>
                  {isUploading ? (
                    <ActivityIndicator size="small" color="#800000" />
                  ) : (
                    <Text style={{ fontSize: scaleFont(13), color: '#800000', fontWeight: '700' }}>Browse →</Text>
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
                    <Text style={{ fontSize: scaleFont(13.5), fontWeight: '700', color: '#1E293B' }}>
                      Capture with Camera
                    </Text>
                    <Text style={{ fontSize: scaleFont(11), color: '#64748B', marginTop: 2 }}>
                      Snap a photo of your paper certificate
                    </Text>
                  </View>
                  <Text style={{ fontSize: scaleFont(13), color: '#800000', fontWeight: '700' }}>Camera →</Text>
                </TouchableOpacity>
              </View>

              {/* Standard Certificate Presets */}
              <Text style={{ fontSize: scaleFont(12.5), fontWeight: '700', color: '#1E293B', marginBottom: scaleHeight(8) }}>
                Or select credential title:
              </Text>
              <View style={{ gap: scaleHeight(6), marginBottom: scaleHeight(12) }}>
                {CERTIFICATE_PRESETS.map((preset) => {
                  const isSelected = data.certificateName === preset;
                  return (
                    <TouchableOpacity
                      key={preset}
                      style={{
                        paddingVertical: scaleHeight(8),
                        paddingHorizontal: scaleWidth(10),
                        borderRadius: scaleWidth(6),
                        backgroundColor: isSelected ? '#FFF7ED' : '#F8FAFC',
                        borderWidth: 1,
                        borderColor: isSelected ? '#FDBA74' : '#E2E8F0',
                        flexDirection: 'row',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                      onPress={() => onChange({ certificateName: preset })}
                    >
                      <Text
                        style={{
                          fontSize: scaleFont(12),
                          color: isSelected ? '#C2410C' : '#334155',
                          fontWeight: isSelected ? '700' : '500',
                          flex: 1,
                        }}
                      >
                        {preset}
                      </Text>
                      {isSelected && <Text style={{ fontSize: scaleFont(12), color: '#C2410C', fontWeight: 'bold' }}>✓</Text>}
                    </TouchableOpacity>
                  );
                })}
              </View>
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
              onPress={() => setCertificateModalVisible(false)}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: scaleFont(14) }}>
                Done ✓
              </Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Vedic Feedback Modal for Permissions / Errors */}
      <VedicPopupModal
        visible={certFeedbackModal.visible}
        type="info"
        title={certFeedbackModal.title}
        badgeText={certFeedbackModal.badgeText}
        subBadgeText={certFeedbackModal.subBadgeText}
        message={certFeedbackModal.message}
        confirmText="Understood"
        onConfirm={() => setCertFeedbackModal((prev) => ({ ...prev, visible: false }))}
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
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  inputGroup: {
    width: '100%',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  fieldLabel: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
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
  textInput: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    paddingHorizontal: 12,
    color: '#0F172A',
    fontFamily: 'PlusJakartaSans_500Medium',
  },
  textArea: {
    paddingTop: 10,
  },
  charCounter: {
    textAlign: 'right',
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#94A3B8',
  },
  uploadCertificateBox: {
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    borderStyle: 'dashed',
    backgroundColor: '#FFFDF9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  uploadCertificateTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  certificateHint: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioOption: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioOuter: {
    borderWidth: 1.5,
    borderColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
  },
  radioInner: {
    backgroundColor: '#800000',
  },
  radioLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#1E293B',
  },
  platformHint: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
  reviewBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  reviewBannerText: {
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
});

export default Step5Qualifications;
