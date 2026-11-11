import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  TouchableOpacity,
  Modal,
  Alert,
} from 'react-native';
import { useResponsive } from '../../../../theme/useResponsive';
import { AstrologerPortalTranslationDictionary } from '../../../../i18n/astrologerPortalTranslations';

export interface Step5FormData {
  primaryExpertise: string;
  primaryLanguage: string;
  learningBackground: string;
  guruInstitute: string;
  educationQualification: string;
  certificateName: string | null;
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

  const availableSystems = chosenSystems.length > 0 ? chosenSystems : ['Vedic', 'KP System', 'Numerology', 'Tarot Reading'];
  const availableLanguages = chosenLanguages.length > 0 ? chosenLanguages : ['English', 'हिन्दी (Hindi)'];

  const handleUploadCertificate = () => {
    Alert.alert(
      'Upload Certificate',
      'Choose certificate file (PDF, JPG or PNG):',
      [
        {
          text: 'Upload Jyotish Acharya Certificate',
          onPress: () => onChange({ certificateName: 'Jyotish_Acharya_Certificate.pdf' }),
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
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
            <Text style={{ fontSize: scaleFont(13), marginRight: scaleWidth(6), color: '#800000' }}>☁️</Text>
            <Text style={[styles.fieldLabel, { fontSize: scaleFont(13) }]}>{strings.certificatesLabel}</Text>
          </View>
          <TouchableOpacity
            style={[
              styles.uploadCertificateBox,
              { paddingVertical: scaleHeight(14), borderRadius: scaleWidth(8) },
            ]}
            onPress={handleUploadCertificate}
            activeOpacity={0.8}
          >
            <Text style={{ fontSize: scaleFont(22), color: '#800000', marginBottom: 2 }}>☁️</Text>
            <Text style={[styles.uploadCertificateTitle, { fontSize: scaleFont(13) }]}>
              {data.certificateName || strings.uploadCertificate}
            </Text>
            <Text style={[styles.certificateHint, { fontSize: scaleFont(11), marginTop: 2 }]}>
              {strings.certificateFormatHint}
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
      <Modal visible={learningModalVisible} transparent animationType="fade">
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setLearningModalVisible(false)}>
          <View style={[styles.modalContent, { borderRadius: scaleWidth(14), padding: scaleWidth(16) }]}>
            <Text style={[styles.modalTitle, { fontSize: scaleFont(16), marginBottom: scaleHeight(12) }]}>
              {strings.selectLearningBackground}
            </Text>
            {LEARNING_BACKGROUNDS.map((lb) => (
              <TouchableOpacity
                key={lb}
                style={[styles.modalOption, data.learningBackground === lb && styles.modalOptionSelected, { paddingVertical: scaleHeight(10) }]}
                onPress={() => {
                  onChange({ learningBackground: lb });
                  setLearningModalVisible(false);
                }}
              >
                <Text style={[styles.modalOptionText, data.learningBackground === lb && styles.modalOptionTextSelected, { fontSize: scaleFont(13) }]}>
                  {lb}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </TouchableOpacity>
      </Modal>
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
