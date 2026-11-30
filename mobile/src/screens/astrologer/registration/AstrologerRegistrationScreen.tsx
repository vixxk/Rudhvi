import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  BackHandler,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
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

import { applyAstrologerApi, uploadMediaFile } from '../../../api/apiClient';
import VedicPopupModal from '../../common/VedicPopupModal';
import { AstrologerFormSkeleton } from '../../user/common/Skeleton';
import { isValidDateOfBirth } from '../../../utils/dateValidationUtils';
import { isPortableImageUri } from '../../../utils/astrologerImageUtils';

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
  const [agreedToTerms, setAgreedToTerms] = useState<boolean>(false);
  const [confirmSubmitModalVisible, setConfirmSubmitModalVisible] = useState<boolean>(false);
  const [submittedSuccessModalVisible, setSubmittedSuccessModalVisible] = useState<boolean>(false);
  const [exitModalVisible, setExitModalVisible] = useState<boolean>(false);
  const [declarationModalVisible, setDeclarationModalVisible] = useState<boolean>(false);

  // Form Validation Vedic Popup Modal State (No Native Alerts)
  const [validationModal, setValidationModal] = useState<{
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

  const showValidationAlert = (title: string, message: string, badgeText = 'Required Field', subBadgeText?: string) => {
    setValidationModal({
      visible: true,
      title,
      badgeText,
      subBadgeText,
      message,
    });
  };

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
    certificateUri: null,
    professionalIntro: '',
    workedOnOtherPlatform: false,
    platformName: '',
  });

  const [step6, setStep6] = useState<Step6FormData>({
    idType: 'Aadhaar Card',
    idNumber: '',
    idProofUploaded: false,
    idDocumentUri: '',
    idDocumentName: '',
    aadhaarFrontUri: '',
    aadhaarFrontName: '',
    aadhaarBackUri: '',
    aadhaarBackName: '',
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
    } else {
      setExitModalVisible(true);
    }
  };

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (validationModal.visible) {
        setValidationModal((prev) => ({ ...prev, visible: false }));
        return true;
      }
      if (confirmSubmitModalVisible) {
        setConfirmSubmitModalVisible(false);
        return true;
      }
      if (declarationModalVisible) {
        setDeclarationModalVisible(false);
        return true;
      }
      if (submittedSuccessModalVisible) {
        setSubmittedSuccessModalVisible(false);
        return true;
      }
      if (exitModalVisible) {
        setExitModalVisible(false);
        return true;
      }
      if (currentStep > 1) {
        setCurrentStep((prev) => prev - 1);
        return true;
      }
      setExitModalVisible(true);
      return true;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [currentStep, confirmSubmitModalVisible, submittedSuccessModalVisible, exitModalVisible, declarationModalVisible, validationModal.visible]);

  const handleContinue = async () => {
    if (currentStep === 1) {
      if (!step1.fullName.trim()) {
        showValidationAlert('Required Field', 'Please enter your Full Legal Name.', 'Personal Details', 'Legal Identity');
        return;
      }
      const dobValidation = isValidDateOfBirth(step1.dob, { minAge: 18, minYear: 1940 });
      if (!dobValidation.isValid) {
        showValidationAlert(
          'Invalid Date of Birth',
          dobValidation.error || 'Please enter a valid Date of Birth (DD/MM/YYYY). Astrologer must be at least 18 years old.',
          'Date of Birth',
          'Personal Details'
        );
        return;
      }
      if (!step1.gender.trim()) {
        showValidationAlert('Required Field', 'Please select your Gender. Gender is required for Vedic credentials.', 'Gender');
        return;
      }
      if (!step1.mobileNumber.trim() || step1.mobileNumber.trim().length < 10) {
        showValidationAlert('Required Field', 'Please enter a valid 10-digit Mobile Number.', 'Mobile Number');
        return;
      }
      if (!step1.isMobileVerified) {
        showValidationAlert(
          'Mobile Verification Required',
          `Please tap "Verify OTP" and verify your mobile number (+91 ${step1.mobileNumber.trim()}) with OTP before proceeding to the next step.`,
          'OTP Verification',
          'Security Check'
        );
        return;
      }
    } else if (currentStep === 2) {
      if (!step2.profilePhotoUri) {
        showValidationAlert('Photo Required', 'Please upload a professional profile photo for devotees to recognize you.', 'Profile Photo', 'Public Profile');
        return;
      }
      if (!step2.displayName.trim()) {
        showValidationAlert('Required Field', 'Please enter your Professional Display Name.', 'Display Name');
        return;
      }
      if (!step2.experienceYears.trim()) {
        showValidationAlert('Required Field', 'Please enter your Experience in Years.', 'Years of Experience');
        return;
      }
      if (!step2.city.trim()) {
        showValidationAlert('Required Field', 'Please enter your City.', 'Location');
        return;
      }
    } else if (currentStep === 3) {
      if (step3.selectedSystems.length === 0) {
        showValidationAlert('Selection Required', 'Please select at least one astrology system.', 'Astrology Systems');
        return;
      }
    } else if (currentStep === 4) {
      if (step4.selectedLanguages.length === 0) {
        showValidationAlert('Selection Required', 'Please select at least one language.', 'Languages Known');
        return;
      }
    } else if (currentStep === 5) {
      if (categoriesData.selectedCategories.length === 0) {
        showValidationAlert('Selection Required', 'Please select at least one consultation category.', 'Consultation Focus');
        return;
      }
    } else if (currentStep === 7) {
      if (!step6.idNumber.trim()) {
        showValidationAlert('Required Field', `Please enter your ${step6.idType} number.`, 'Government KYC');
        return;
      }
      if (step6.idType === 'Aadhaar Card') {
        const hasFront = Boolean(step6.aadhaarFrontUri || step6.idDocumentUri);
        const hasBack = Boolean(step6.aadhaarBackUri);
        if (!hasFront || !hasBack) {
          showValidationAlert(
            'Both Sides Required',
            'Please upload both the front and back side photos of your Aadhaar Card.',
            'Aadhaar KYC'
          );
          return;
        }
      } else {
        if (!step6.idProofUploaded && !step6.idDocumentUri) {
          showValidationAlert(
            'ID Proof Required',
            `Please upload your ${step6.idType} document for administrative KYC verification.`,
            'Document Upload'
          );
          return;
        }
      }
      if (!step6.payoutUpiId.trim()) {
        showValidationAlert('Required Field', 'Please enter your UPI ID for consultation payouts.', 'Payout Account');
        return;
      }
    } else if (currentStep === 9) {
      if (!agreedToTerms) {
        setDeclarationModalVisible(true);
        return;
      }
      setConfirmSubmitModalVisible(true);
      return;
    }

    setCurrentStep((prev) => prev + 1);
  };

  const executeSubmit = async () => {
    if (!step1.isMobileVerified) {
      showValidationAlert('Verification Required', 'Please verify your mobile number with OTP before submitting.', 'OTP Verification');
      return;
    }
    setConfirmSubmitModalVisible(false);
    setIsSubmitting(true);
    try {
      let finalAvatarUrl = step2.profilePhotoUri || '';
      // If photo is still a local file URI (e.g. offline when selected), attempt upload now
      if (
        finalAvatarUrl &&
        (finalAvatarUrl.startsWith('file://') ||
          finalAvatarUrl.startsWith('content://') ||
          finalAvatarUrl.startsWith('/data') ||
          finalAvatarUrl.startsWith('data:'))
      ) {
        try {
          const uploadRes = await uploadMediaFile(
            finalAvatarUrl,
            'image/jpeg',
            `astrologer_${Date.now()}.jpg`,
            'astrologers'
          );
          const uploadedUrl = uploadRes?.data?.url || uploadRes?.url;
          if (uploadedUrl) {
            finalAvatarUrl = uploadedUrl;
            setStep2((p) => ({ ...p, profilePhotoUri: uploadedUrl }));
          }
        } catch (photoErr) {
          console.warn('Final profile photo upload fallback:', photoErr);
        }
      }

      const portableAvatarUrl = isPortableImageUri(finalAvatarUrl) ? finalAvatarUrl : '';
      if (portableAvatarUrl) {
        AsyncStorage.setItem('@rudhvi_astrologer_avatar', portableAvatarUrl).catch(() => {});
      }

      let finalCertUrl = step5.certificateUri || '';
      if (
        finalCertUrl &&
        (finalCertUrl.startsWith('file://') ||
          finalCertUrl.startsWith('content://') ||
          finalCertUrl.startsWith('/data'))
      ) {
        try {
          const certUpload = await uploadMediaFile(
            finalCertUrl,
            'image/jpeg',
            step5.certificateName || `certificate_${Date.now()}.jpg`,
            'certificates'
          );
          const uploadedUrl = certUpload?.data?.url || certUpload?.url;
          if (uploadedUrl) {
            finalCertUrl = uploadedUrl;
          }
        } catch (certErr) {
          console.warn('Final certificate upload fallback:', certErr);
        }
      }

      let finalIdDocumentUrl = step6.idDocumentUri || step6.aadhaarFrontUri || '';
      if (
        finalIdDocumentUrl &&
        (finalIdDocumentUrl.startsWith('file://') ||
          finalIdDocumentUrl.startsWith('content://') ||
          finalIdDocumentUrl.startsWith('/data'))
      ) {
        try {
          const idUpload = await uploadMediaFile(
            finalIdDocumentUrl,
            'image/jpeg',
            step6.aadhaarFrontName || step6.idDocumentName || `id_front_${Date.now()}.jpg`,
            'kyc-documents'
          );
          const uploadedUrl = idUpload?.data?.url || idUpload?.url;
          if (uploadedUrl) {
            finalIdDocumentUrl = uploadedUrl;
          }
        } catch (idErr) {
          console.warn('Final ID document upload fallback:', idErr);
        }
      }

      let finalIdDocumentBackUrl = step6.aadhaarBackUri || '';
      if (
        finalIdDocumentBackUrl &&
        (finalIdDocumentBackUrl.startsWith('file://') ||
          finalIdDocumentBackUrl.startsWith('content://') ||
          finalIdDocumentBackUrl.startsWith('/data'))
      ) {
        try {
          const backUpload = await uploadMediaFile(
            finalIdDocumentBackUrl,
            'image/jpeg',
            step6.aadhaarBackName || `id_back_${Date.now()}.jpg`,
            'kyc-documents'
          );
          const uploadedBackUrl = backUpload?.data?.url || backUpload?.url;
          if (uploadedBackUrl) {
            finalIdDocumentBackUrl = uploadedBackUrl;
          }
        } catch (backErr) {
          console.warn('Final back ID document upload fallback:', backErr);
        }
      }

      const payload = {
        name: step1.fullName,
        displayName: step2.displayName,
        email: step1.email,
        phone: step1.mobileNumber,
        dob: step1.dob,
        gender: step1.gender,
        avatarUrl: portableAvatarUrl,
        profilePhoto: portableAvatarUrl,
        certificateUrl: finalCertUrl,
        certificateName: step5.certificateName || '',
        idDocumentUrl: finalIdDocumentUrl,
        idDocumentName: step6.idDocumentName || step6.aadhaarFrontName || '',
        idDocumentBackUrl: finalIdDocumentBackUrl,
        idDocumentBackName: step6.aadhaarBackName || '',
        aadhaarFrontUrl: finalIdDocumentUrl,
        aadhaarBackUrl: finalIdDocumentBackUrl,
        experience: parseInt(step2.experienceYears, 10) || 0,
        specializations: step3.selectedSystems,
        languages: step4.selectedLanguages,
        consultationCategories: categoriesData.selectedCategories,
        primarySpecialization: step5.primaryExpertise,
        primaryLanguage: step5.primaryLanguage,
        learningBackground: step5.learningBackground,
        bio: step5.professionalIntro,
        city: step2.city,
        district: step2.district || '',
        state: step2.state,
        country: step2.country,
        pincode: step2.pincode,
        whatsappNumber: step1.sameAsMobile ? step1.mobileNumber : (step1.whatsappNumber || ''),
        guruInstitute: step5.guruInstitute || '',
        educationQualification: step5.educationQualification || '',
        workedOnOtherPlatform: Boolean(step5.workedOnOtherPlatform),
        platformName: step5.platformName || '',
        selectedSlots: step7.selectedSlots || [],
        maxHoursPerDay: step7.maxHoursPerDay || '',
        pricing: {
          chatRate: parseFloat(step7.chatRate) || 25,
          callRate: parseFloat(step7.audioRate) || 35,
          videoRate: parseFloat(step7.videoRate) || 50,
        },
        idType: step6.idType,
        idNumber: step6.idNumber,
        idProofUploaded: Boolean(finalIdDocumentUrl || step6.idProofUploaded),
        upiId: step6.payoutUpiId,
        bankAccountNumber: step6.bankAccountNumber,
        bankIfscCode: step6.bankIfscCode,
        accountHolder: step1.fullName,
      };

      await applyAstrologerApi(payload);
      setSubmittedSuccessModalVisible(true);
    } catch (err: any) {
      showValidationAlert('Submission Error', err.message || 'Unable to submit application.', 'Application Error', 'Please Try Again');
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

        {isSubmitting ? (
          <AstrologerFormSkeleton />
        ) : (
          <>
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
          </>
        )}
      </ScrollView>

      <StickyFooter
        onSaveAndContinue={handleContinue}
        continueText={currentStep === 9 ? 'Submit Application ✓' : strings.saveAndContinue}
        isLoading={isSubmitting}
        showRequiredNote={currentStep <= 6}
        requiredNoteText={strings.requiredFieldsMarked}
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

      {/* Declaration Required Modal */}
      <VedicPopupModal
        visible={declarationModalVisible}
        type="confirm"
        iconName="shield-checkmark-outline"
        title={strings.declarationRequiredTitle || 'Declaration Required'}
        badgeText={strings.declarationBadge || '📜 Vedic Code of Ethics'}
        subBadgeText="Astrologer Partner Agreement"
        message={
          strings.declarationRequiredMessage ||
          'To uphold the sacred standards of Vedic guidance and devotee trust on Rudhvi, please accept the Astrologer Code of Conduct and Authenticity Declaration before submitting.'
        }
        confirmText={strings.declarationRequiredConfirm || 'I Agree & Proceed'}
        cancelText={strings.declarationRequiredCancel || 'Review Again'}
        onConfirm={() => {
          setAgreedToTerms(true);
          setDeclarationModalVisible(false);
          setConfirmSubmitModalVisible(true);
        }}
        onCancel={() => setDeclarationModalVisible(false)}
      />

      {/* Success Modal After Submit */}
      <VedicPopupModal
        visible={submittedSuccessModalVisible}
        type="success"
        title="Application Submitted!"
        badgeText={`🙏 Dhanyavaad ${step2.displayName || step1.fullName} Ji`}
        subBadgeText="Request Sent to Rudhvi Council"
        message="Your Astrologer Partner Application & ID proof have been successfully submitted for administrative verification. You can track your approval status below."
        confirmText="Track Approval Status →"
        onConfirm={() => {
          setSubmittedSuccessModalVisible(false);
          if (onSubmitSuccess) {
            onSubmitSuccess({
              name: step2.displayName || step1.fullName || 'Acharya Applicant',
              displayName: step2.displayName || step1.fullName,
              email: step1.email,
              phone: step1.mobileNumber,
              profilePhoto: step2.profilePhotoUri || undefined,
              avatarUrl: step2.profilePhotoUri || undefined,
              idType: step6.idType,
              idNumber: step6.idNumber,
              idProofUploaded: Boolean(step6.idProofUploaded || step6.idDocumentUri || step6.aadhaarFrontUri),
              idDocumentUrl: step6.idDocumentUri || step6.aadhaarFrontUri || undefined,
              idDocumentBackUrl: step6.aadhaarBackUri || undefined,
              aadhaarFrontUrl: step6.aadhaarFrontUri || step6.idDocumentUri || undefined,
              aadhaarBackUrl: step6.aadhaarBackUri || undefined,
              status: 'pending',
              rawStatus: 'submitted',
              isVerified: false,
            });
          }
        }}
      />

      {/* Exit Registration Modal */}
      <VedicPopupModal
        visible={exitModalVisible}
        type="confirm"
        iconName="exit-outline"
        title={strings.exitRegistrationTitle || 'Exit Registration?'}
        badgeText="⚠️ Unsaved Progress"
        subBadgeText="Astrologer Partner Application"
        message={
          strings.exitRegistrationMessage ||
          'Are you sure you want to exit registration? Any unsaved progress will be lost.'
        }
        confirmText={strings.exitRegistrationConfirm || 'Yes, Exit'}
        cancelText={strings.exitRegistrationCancel || 'Stay'}
        onConfirm={() => {
          setExitModalVisible(false);
          if (onBackPress) {
            onBackPress();
          }
        }}
        onCancel={() => setExitModalVisible(false)}
      />

      {/* Validation Alert Vedic Popup Modal */}
      <VedicPopupModal
        visible={validationModal.visible}
        type="info"
        title={validationModal.title}
        badgeText={validationModal.badgeText}
        subBadgeText={validationModal.subBadgeText}
        message={validationModal.message}
        confirmText="Understood"
        onConfirm={() => setValidationModal((prev) => ({ ...prev, visible: false }))}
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
