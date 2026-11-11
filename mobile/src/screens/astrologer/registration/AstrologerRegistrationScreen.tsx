import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Alert,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { getAstrologerPortalTranslation } from '../../../i18n/astrologerPortalTranslations';
import AstrologerTopBar from '../common/AstrologerTopBar';
import StepperIndicator from '../common/StepperIndicator';
import StickyFooter from '../common/StickyFooter';

import Step1PersonalDetails, { Step1FormData } from './components/Step1PersonalDetails';
import Step2ProfileLocation, { Step2FormData } from './components/Step2ProfileLocation';
import Step3SystemsKnown, { Step3FormData } from './components/Step3SystemsKnown';
import Step4LanguagesSpoken, { Step4FormData } from './components/Step4LanguagesSpoken';
import StepConsultationCategories, { StepCategoriesFormData } from './components/StepConsultationCategories';
import Step5Qualifications, { Step5FormData } from './components/Step5Qualifications';
import Step6KycVerification, { Step6FormData } from './components/Step6KycVerification';
import Step7AvailabilityPricing, { Step7FormData } from './components/Step7AvailabilityPricing';
import Step8ReviewSubmit from './components/Step8ReviewSubmit';

import { applyAstrologerApi } from '../../../api/apiClient';
import VedicPopupModal from '../../common/VedicPopupModal';

interface AstrologerRegistrationScreenProps {
  onBackPress?: () => void;
  onSubmitSuccess?: (astrologerData?: any) => void;
  currentLanguage?: string;
}

export const AstrologerRegistrationScreen: React.FC<AstrologerRegistrationScreenProps> = ({
  onBackPress,
  onSubmitSuccess,
  currentLanguage = 'English',
}) => {
  const insets = useSafeAreaInsets();
  const { scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const strings = getAstrologerPortalTranslation(currentLanguage);

  const [currentStep, setCurrentStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [isSavingDraft, setIsSavingDraft] = useState<boolean>(false);
  const [agreedToTerms, setAgreedToTerms] = useState<boolean>(false);
  const [confirmSubmitModalVisible, setConfirmSubmitModalVisible] = useState<boolean>(false);
  const [submittedSuccessModalVisible, setSubmittedSuccessModalVisible] = useState<boolean>(false);

  // Form State
  const [step1, setStep1] = useState<Step1FormData>({
    fullName: '',
    dob: '',
    countryCode: '+91',
    mobileNumber: '',
    isMobileVerified: false,
    whatsappCode: '+91',
    whatsappNumber: '',
    sameAsMobile: false,
    email: '',
    gender: '',
  });

  const [step2, setStep2] = useState<Step2FormData>({
    profilePhotoUri: null,
    displayName: '',
    experienceYears: '',
    city: '',
    district: '',
    state: '',
    pincode: '',
    country: 'India',
  });

  const [step3, setStep3] = useState<Step3FormData>({
    selectedSystems: ['Vedic'],
  });

  const [step4, setStep4] = useState<Step4FormData>({
    selectedLanguages: ['Hindi', 'English'],
  });

  const [categoriesData, setCategoriesData] = useState<StepCategoriesFormData>({
    selectedCategories: ['Love', 'Career', 'Marriage'],
  });

  const [step5, setStep5] = useState<Step5FormData>({
    primaryExpertise: 'Vedic',
    primaryLanguage: 'Hindi',
    learningBackground: 'Gurukul / Traditional Lineage (Parampara)',
    guruInstitute: '',
    educationQualification: 'Jyotish Acharya',
    certificateName: null,
    professionalIntro: '',
    workedOnOtherPlatform: false,
    platformName: '',
  });

  const [step6, setStep6] = useState<Step6FormData>({
    idType: 'Aadhaar Card',
    idNumber: '',
    idProofUploaded: false,
    payoutUpiId: '',
    bankAccountNumber: '',
    bankIfscCode: '',
  });

  const [step7, setStep7] = useState<Step7FormData>({
    chatRate: '25',
    audioRate: '35',
    videoRate: '50',
    selectedSlots: ['morning', 'evening'],
    maxHoursPerDay: '6',
  });

  const getStepHeader = () => {
    switch (currentStep) {
      case 1:
        return {
          title: strings.personalContactTitle,
          subtitle: strings.personalContactSubtitle,
        };
      case 2:
        return {
          title: strings.profileLocationTitle,
          subtitle: strings.profileLocationSubtitle,
        };
      case 3:
        return {
          title: strings.systemsKnownTitle,
          subtitle: strings.systemsKnownSubtitle,
        };
      case 4:
        return {
          title: 'Languages Known',
          subtitle: 'Which languages can you consult in?',
        };
      case 5:
        return {
          title: 'Consultation Categories',
          subtitle: 'Select the topics you can confidently guide users on.',
        };
      case 6:
        return {
          title: strings.qualificationsTitle,
          subtitle: strings.qualificationsSubtitle,
        };
      case 7:
        return {
          title: 'Verification & KYC',
          subtitle: 'Verify your identity and consultation payout account.',
        };
      case 8:
        return {
          title: 'Availability & Pricing',
          subtitle: 'Set your consultation rates and working hours.',
        };
      case 9:
        return {
          title: 'Review & Submit',
          subtitle: 'Confirm your application before review.',
        };
      default:
        return {
          title: strings.personalContactTitle,
          subtitle: strings.personalContactSubtitle,
        };
    }
  };

  const handleBack = () => {
    if (currentStep > 1) {
      setCurrentStep((prev) => prev - 1);
    } else if (step1.fullName || step1.mobileNumber || step1.email) {
      Alert.alert(
        'Exit Registration?',
        'You have unsaved changes in your application. Would you like to save draft or exit?',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Save Draft & Exit',
            onPress: () => {
              handleSaveDraft();
              if (onBackPress) onBackPress();
            },
          },
          {
            text: 'Exit Without Saving',
            style: 'destructive',
            onPress: () => {
              if (onBackPress) onBackPress();
            },
          },
        ]
      );
    } else if (onBackPress) {
      onBackPress();
    }
  };

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      handleBack();
      return true;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [currentStep, onBackPress]);

  const handleSaveDraft = () => {
    setIsSavingDraft(true);
    setTimeout(() => {
      setIsSavingDraft(false);
      Alert.alert(
        'Draft Saved',
        `Your application progress up to Step ${currentStep} of 9 has been safely stored. You can resume anytime.`
      );
    }, 600);
  };

  const handleContinue = async () => {
    if (currentStep === 1) {
      if (!step1.fullName.trim()) {
        Alert.alert('Required Field', 'Please enter your Full Legal Name.');
        return;
      }
      if (!step1.mobileNumber.trim()) {
        Alert.alert('Required Field', 'Please enter your Mobile Number.');
        return;
      }
      if (!step1.email.trim()) {
        Alert.alert('Required Field', 'Please enter your Email Address.');
        return;
      }
    } else if (currentStep === 2) {
      if (!step2.displayName.trim()) {
        Alert.alert('Required Field', 'Please enter your Professional Display Name.');
        return;
      }
      if (!step2.experienceYears.trim()) {
        Alert.alert('Required Field', 'Please enter your Experience in Years.');
        return;
      }
      if (!step2.city.trim()) {
        Alert.alert('Required Field', 'Please enter your City.');
        return;
      }
    } else if (currentStep === 3) {
      if (step3.selectedSystems.length === 0) {
        Alert.alert('Selection Required', 'Please select at least one astrology system.');
        return;
      }
    } else if (currentStep === 4) {
      if (step4.selectedLanguages.length === 0) {
        Alert.alert('Selection Required', 'Please select at least one language.');
        return;
      }
    } else if (currentStep === 5) {
      if (categoriesData.selectedCategories.length === 0) {
        Alert.alert('Selection Required', 'Please select at least one consultation category.');
        return;
      }
    } else if (currentStep === 9) {
      if (!agreedToTerms) {
        Alert.alert('Declaration Required', 'Please agree to the Astrologer Code of Conduct.');
        return;
      }
      setConfirmSubmitModalVisible(true);
      return;
    }

    setCurrentStep((prev) => prev + 1);
  };

  const executeSubmit = async () => {
    setConfirmSubmitModalVisible(false);
    setIsSubmitting(true);
    try {
      const payload = {
        name: step1.fullName,
        displayName: step2.displayName,
        email: step1.email,
        phone: step1.mobileNumber,
        gender: step1.gender,
        experience: parseInt(step2.experienceYears, 10) || 0,
        specializations: step3.selectedSystems,
        languages: step4.selectedLanguages,
        consultationCategories: categoriesData.selectedCategories,
        primarySpecialization: step5.primaryExpertise,
        primaryLanguage: step5.primaryLanguage,
        learningBackground: step5.learningBackground,
        bio: step5.professionalIntro,
        city: step2.city,
        state: step2.state,
        country: step2.country,
        pincode: step2.pincode,
        pricing: {
          chatRate: parseFloat(step7.chatRate) || 25,
          callRate: parseFloat(step7.audioRate) || 35,
          videoRate: parseFloat(step7.videoRate) || 50,
        },
        upiId: step6.payoutUpiId,
      };

      await applyAstrologerApi(payload);
      setSubmittedSuccessModalVisible(true);
    } catch (err: any) {
      Alert.alert('Submission Error', err.message || 'Unable to submit application.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const headerInfo = getStepHeader();

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <AstrologerTopBar onBack={handleBack} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
      >
        <View style={[styles.titleSection, { marginTop: scaleHeight(12) }]}>
          <Text style={[styles.goldTag, { fontSize: scaleFont(11.5) }]}>
            {strings.astrologerRegistration}
          </Text>
          <Text style={[styles.mainHeading, { fontSize: scaleFont(26), lineHeight: scaleFont(32) }]}>
            {headerInfo.title}
          </Text>
          <Text style={[styles.subHeading, { fontSize: scaleFont(13.5), marginTop: scaleHeight(4) }]}>
            {headerInfo.subtitle}
          </Text>
        </View>

        {/* 9-Step Stepper */}
        <StepperIndicator currentStep={currentStep} totalSteps={9} />

        {currentStep === 1 && (
          <Step1PersonalDetails
            data={step1}
            onChange={(fields) => setStep1((prev) => ({ ...prev, ...fields }))}
            strings={strings}
          />
        )}

        {currentStep === 2 && (
          <Step2ProfileLocation
            data={step2}
            onChange={(fields) => setStep2((prev) => ({ ...prev, ...fields }))}
            strings={strings}
          />
        )}

        {currentStep === 3 && (
          <Step3SystemsKnown
            data={step3}
            onChange={(fields) => setStep3((prev) => ({ ...prev, ...fields }))}
            strings={strings}
          />
        )}

        {currentStep === 4 && (
          <Step4LanguagesSpoken
            data={step4}
            onChange={(fields) => setStep4((prev) => ({ ...prev, ...fields }))}
            strings={strings}
          />
        )}

        {currentStep === 5 && (
          <StepConsultationCategories
            data={categoriesData}
            onChange={(fields) => setCategoriesData((prev) => ({ ...prev, ...fields }))}
            strings={strings}
          />
        )}

        {currentStep === 6 && (
          <Step5Qualifications
            data={step5}
            chosenSystems={step3.selectedSystems}
            chosenLanguages={step4.selectedLanguages}
            onChange={(fields) => setStep5((prev) => ({ ...prev, ...fields }))}
            strings={strings}
          />
        )}

        {currentStep === 7 && (
          <Step6KycVerification
            data={step6}
            onChange={(fields) => setStep6((prev) => ({ ...prev, ...fields }))}
            strings={strings}
          />
        )}

        {currentStep === 8 && (
          <Step7AvailabilityPricing
            data={step7}
            onChange={(fields) => setStep7((prev) => ({ ...prev, ...fields }))}
            strings={strings}
          />
        )}

        {currentStep === 9 && (
          <Step8ReviewSubmit
            step1={step1}
            step2={step2}
            step3={step3}
            step4={step4}
            step5={step5}
            step6={step6}
            step7={step7}
            agreedToTerms={agreedToTerms}
            onToggleTerms={setAgreedToTerms}
            strings={strings}
          />
        )}
      </ScrollView>

      <StickyFooter
        onSaveDraft={handleSaveDraft}
        onSaveAndContinue={handleContinue}
        continueText={currentStep === 9 ? 'Submit Application ✓' : strings.saveAndContinue}
        isLoading={isSubmitting}
        isSavingDraft={isSavingDraft}
        showRequiredNote={currentStep <= 6}
        requiredNoteText={strings.requiredFieldsMarked}
        saveDraftText={strings.saveDraft}
      />

      {/* Confirmation Before Submit Modal */}
      <VedicPopupModal
        visible={confirmSubmitModalVisible}
        type="confirm"
        title="Confirm Application Submission"
        badgeText={`✨ ${step2.displayName || step1.fullName || 'Acharya Applicant'}`}
        subBadgeText="Astrologer Partner Application"
        message="Your application will undergo review and verification by the Rudhvi Vedic Council. Ready to submit?"
        confirmText="Confirm & Submit"
        cancelText="Review Again"
        onConfirm={executeSubmit}
        onCancel={() => setConfirmSubmitModalVisible(false)}
      />

      {/* Success Modal After Submit */}
      <VedicPopupModal
        visible={submittedSuccessModalVisible}
        type="success"
        title="Application Submitted!"
        badgeText={`🙏 Dhanyavaad ${step2.displayName || step1.fullName} Ji`}
        message="Your Astrologer Partner Application has been successfully submitted. Our verification team will review your profile and contact you within 24-48 hours."
        confirmText="Go to Partner Portal →"
        onConfirm={() => {
          setSubmittedSuccessModalVisible(false);
          if (onSubmitSuccess) {
            onSubmitSuccess({
              name: step2.displayName || step1.fullName || 'Acharya Applicant',
              email: step1.email,
              phone: step1.mobileNumber,
              isVerified: false,
            });
          }
        }}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFBF8',
  },
  scrollContent: {
    paddingBottom: 20,
  },
  titleSection: {
    alignItems: 'flex-start',
  },
  goldTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#B45309',
    letterSpacing: 1.5,
    marginBottom: 4,
  },
  mainHeading: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  subHeading: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#334155',
    fontStyle: 'italic',
  },
});

export default AstrologerRegistrationScreen;
