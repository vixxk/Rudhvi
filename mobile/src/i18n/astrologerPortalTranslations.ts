export interface AstrologerPortalTranslationDictionary {
  astrologerPartnerPortal: string;
  welcomeBack: string;
  signInSubtitle: string;
  emailAddressLabel: string;
  emailAddressPlaceholder: string;
  passwordLabel: string;
  passwordPlaceholder: string;
  rememberMe: string;
  forgotPassword: string;
  secureLogin: string;
  secureAccessBadge: string;
  newToRudhvi: string;
  applyAsAstrologer: string;
  signInAsDevotee?: string;
  loginSuccess: string;
  welcomeMessage: string;
  emailRequired: string;
  passwordRequired: string;

  // Astrologer Auth & OTP
  loginWithMobileOtp: string;
  loginWithEmailPassword: string;
  enterMobileNumberForOtp: string;
  getOtpButton: string;
  enter4DigitOtp: string;
  weSentCodeTo: string;
  editPhone: string;
  resendOtp: string;
  resendOtpIn: string;
  verifyAndEnterPortal: string;
  invalidOtpError: string;
  invalidPhoneError: string;
  astrologerSignOutTitle: string;
  astrologerSignOutMessage: string;
  astrologerSignOutStay: string;
  astrologerSignOutConfirm: string;
  astrologerWelcomeBlessing: string;
  proceedToPartnerPortal: string;
  astrologerOtpResentTitle: string;
  astrologerOtpResentMessage: string;
  pwdResetSentTitle: string;
  pwdResetSentMessage: string;
  availabilityOnlineTitle: string;
  availabilityOnlineMessage: string;
  availabilityOfflineTitle: string;
  availabilityOfflineMessage: string;
  goOnlineBtn: string;
  goOfflineBtn: string;
  cancelBtn: string;

  // Exit Registration Popup
  exitRegistrationTitle: string;
  exitRegistrationMessage: string;
  exitRegistrationConfirm: string;
  exitRegistrationCancel: string;
  exitButtonLabel: string;

  // Declaration Required Popup
  declarationRequiredTitle: string;
  declarationRequiredMessage: string;
  declarationRequiredConfirm: string;
  declarationRequiredCancel: string;
  declarationBadge: string;

  // Landing Page
  rudhviPartners: string;
  shareYourWisdom: string;
  shareWisdomSubtitle: string;
  yourJourneyToRudhvi: string;
  journeyStep1Title: string;
  journeyStep1Desc: string;
  journeyStep2Title: string;
  journeyStep2Desc: string;
  journeyStep3Title: string;
  journeyStep3Desc: string;
  journeyStep4Title: string;
  journeyStep4Desc: string;
  whyJoinRudhvi: string;
  whyJoin1Title: string;
  whyJoin1Desc: string;
  whyJoin2Title: string;
  whyJoin2Desc: string;
  whyJoin3Title: string;
  whyJoin3Desc: string;
  applicationReviewBadge: string;
  applyAsAstrologerBtn: string;
  alreadyAppliedLink: string;
  detailsHandledSecurely: string;

  // Registration Stepper & Common
  astrologerRegistration: string;
  saveDraft: string;
  saveAndContinue: string;
  requiredFieldsMarked: string;
  selectStatePlaceholder: string;
  selectCountryPlaceholder: string;

  // Step 1: Personal & Contact
  personalContactTitle: string;
  personalContactSubtitle: string;
  personalDetailsSection: string;
  fullLegalNameLabel: string;
  fullLegalNamePlaceholder: string;
  dobLabel: string;
  dobPlaceholder: string;
  mobileNumberLabel: string;
  mobileNumberPlaceholder: string;
  verifyOtp: string;
  otpVerified: string;
  whatsAppNumberLabel: string;
  whatsAppPlaceholder: string;
  sameAsMobile: string;
  genderLabel: string;
  selectGender: string;
  personalDetailsPrivate: string;

  // Step 2: Profile & Location
  profileLocationTitle: string;
  profileLocationSubtitle: string;
  publicProfileSection: string;
  profilePhotoLabel: string;
  uploadPhoto: string;
  photoGuidelines: string;
  displayNameLabel: string;
  displayNamePlaceholder: string;
  displayNameHint: string;
  experienceYearsLabel: string;
  experienceYearsPlaceholder: string;
  yourLocationSection: string;
  cityLabel: string;
  cityPlaceholder: string;
  districtLabel: string;
  districtPlaceholder: string;
  stateLabel: string;
  pincodeLabel: string;
  pincodePlaceholder: string;
  countryLabel: string;
  addressPrivate: string;

  // Step 3: Systems Known
  systemsKnownTitle: string;
  systemsKnownSubtitle: string;
  searchSystemsPlaceholder: string;
  selectedCount: string;
  selectAreasOfExpertise: string;
  traditionalAstrology: string;
  divinationGuidance: string;
  spiritualHolistic: string;
  primaryExpertiseHint: string;

  // Step 4: Languages Spoken
  languagesSpokenTitle: string;
  languagesSpokenSubtitle: string;

  // Step 5: Qualifications & Background
  qualificationsTitle: string;
  qualificationsSubtitle: string;
  professionalDetailsSection: string;
  yourSpecialisation: string;
  primaryExpertiseLabel: string;
  selectPrimaryExpertise: string;
  primaryLanguageLabel: string;
  selectPrimaryLanguage: string;
  learningQualifications: string;
  howDidYouLearnLabel: string;
  selectLearningBackground: string;
  guruInstituteLabel: string;
  guruInstitutePlaceholder: string;
  educationQualificationLabel: string;
  educationPlaceholder: string;
  certificatesLabel: string;
  uploadCertificate: string;
  certificateFormatHint: string;
  professionalExperience: string;
  professionalIntroLabel: string;
  professionalIntroPlaceholder: string;
  workedOtherPlatformLabel: string;
  workedOtherPlatformHint: string;
  yesOption: string;
  noOption: string;
  certificatesReviewedBadge: string;

  // Partner Profile Editing
  editProfileTitle: string;
  editProfileSubtitle: string;
  editProfileBtn: string;
  changePhoto: string;
  chooseFromGallery: string;
  takePhoto: string;
  registeredPhoneLabel: string;
  payoutUpiLabel: string;
  primarySpecializationLabel: string;
  consultationRatesLabel: string;
  chatRateLabel: string;
  callRateLabel: string;
  videoRateLabel: string;
  saveChangesBtn: string;
  profileUpdatedSuccess: string;
  bioLabel: string;

  // Partner Access Rejection
  accessRejectedTitle: string;
  accessRejectedBadge: string;
  accessRejectedDesc: string;
  accessRejectedActionApply: string;
  accessRejectedActionSignOut: string;
  connectionErrorTitle?: string;
  networkError?: string;
}

const englishTranslations: AstrologerPortalTranslationDictionary = {
  astrologerPartnerPortal: 'ASTROLOGER PARTNER PORTAL',
  welcomeBack: 'Welcome Back',
  signInSubtitle: 'Sign in to manage your consultations.',
  emailAddressLabel: 'Email Address (Optional)',
  emailAddressPlaceholder: 'Enter registered email',
  passwordLabel: 'Password',
  passwordPlaceholder: 'Enter your password',
  rememberMe: 'Remember me',
  forgotPassword: 'Forgot Password?',
  secureLogin: 'Secure Login',
  secureAccessBadge: 'Secure access for verified astrologers.',
  newToRudhvi: 'New to Rudhvi?',
  applyAsAstrologer: 'Apply as an Astrologer',
  signInAsDevotee: 'Sign in as Devotee',
  loginSuccess: 'Login Successful',
  welcomeMessage: 'Welcome to your Astrologer Partner dashboard.',
  emailRequired: 'Please enter your registered email address.',
  passwordRequired: 'Please enter your password.',

  loginWithMobileOtp: 'Mobile OTP',
  loginWithEmailPassword: 'Email & Password',
  enterMobileNumberForOtp: 'Enter Registered Mobile Number',
  getOtpButton: 'Get OTP',
  enter4DigitOtp: 'Enter 4-Digit OTP',
  weSentCodeTo: 'We sent a 4-digit code to',
  editPhone: 'Edit',
  resendOtp: 'Resend OTP',
  resendOtpIn: 'Resend in',
  verifyAndEnterPortal: 'Verify & Enter Portal',
  invalidOtpError: 'Please enter the complete 4-digit OTP.',
  invalidPhoneError: 'Please enter a valid 10-digit registered mobile number.',
  astrologerSignOutTitle: 'Sign Out of Partner Portal',
  astrologerSignOutMessage: 'You will be logged out of your consultations, client queue, and earnings dashboard.',
  astrologerSignOutStay: 'Stay Signed In',
  astrologerSignOutConfirm: 'Yes, Sign Out',
  astrologerWelcomeBlessing: 'Your verified partner console and seekers await your guidance and wisdom.',
  proceedToPartnerPortal: 'Enter Partner Portal →',
  astrologerOtpResentTitle: 'OTP Resent',
  astrologerOtpResentMessage: 'A new 4-digit code has been sent to your registered mobile number.',
  pwdResetSentTitle: 'Reset Instructions Sent',
  pwdResetSentMessage: 'Password reset instructions have been dispatched to your registered email address.',
  availabilityOnlineTitle: 'Go Online for Consultations?',
  availabilityOnlineMessage: 'You will appear as active and available to devotees on the Rudhvi consultation directory.',
  availabilityOfflineTitle: 'Go Offline?',
  availabilityOfflineMessage: 'You will not receive any incoming chat or call requests until you go back online.',
  goOnlineBtn: 'Go Online',
  goOfflineBtn: 'Go Offline',
  cancelBtn: 'Cancel',

  // Exit Registration Popup
  exitRegistrationTitle: 'Exit Registration?',
  exitRegistrationMessage: 'Are you sure you want to exit registration? Any unsaved progress will be lost.',
  exitRegistrationConfirm: 'Yes, Exit',
  exitRegistrationCancel: 'Stay',
  exitButtonLabel: 'Exit',

  // Declaration Required Popup
  declarationRequiredTitle: 'Declaration Required',
  declarationRequiredMessage:
    'To uphold the highest sacred standards of Vedic guidance and devotee trust on Rudhvi, please accept the Astrologer Code of Conduct and Authenticity Declaration before submitting.',
  declarationRequiredConfirm: 'I Agree & Proceed',
  declarationRequiredCancel: 'Review Again',
  declarationBadge: '📜 Vedic Code of Ethics',

  rudhviPartners: 'RUDHVI PARTNERS',
  shareYourWisdom: 'Share Your Wisdom\nwith Rudhvi',
  shareWisdomSubtitle: 'Begin your journey as a Rudhvi astrologer.',
  yourJourneyToRudhvi: 'Your Journey to Rudhvi',
  journeyStep1Title: 'Create Your Profile',
  journeyStep1Desc: 'Tell us about yourself and your background.',
  journeyStep2Title: 'Share Your Expertise',
  journeyStep2Desc: 'Add your areas of expertise and experience.',
  journeyStep3Title: 'Verification & Interview',
  journeyStep3Desc: 'Our team reviews your application and conducts a short interview.',
  journeyStep4Title: 'Go Live After Approval',
  journeyStep4Desc: 'Start helping seekers on Rudhvi.',
  whyJoinRudhvi: 'Why Join as a Rudhvi Partner?',
  whyJoin1Title: 'Connect with Seekers',
  whyJoin1Desc: 'Make a positive difference in people\'s lives.',
  whyJoin2Title: 'Flexible Availability',
  whyJoin2Desc: 'Set your own consultation hours.',
  whyJoin3Title: 'Chat & Call Consultations',
  whyJoin3Desc: 'Engage with seekers in the way you prefer.',
  applicationReviewBadge: 'Every application is reviewed before activation.',
  applyAsAstrologerBtn: 'Apply as an Astrologer →',
  alreadyAppliedLink: 'Already applied? Track your application',
  detailsHandledSecurely: 'Your details are handled securely.',

  astrologerRegistration: 'ASTROLOGER REGISTRATION',
  saveDraft: 'Save Draft',
  saveAndContinue: 'Save & Continue →',
  requiredFieldsMarked: 'Required fields are marked *',
  selectStatePlaceholder: 'Select state',
  selectCountryPlaceholder: 'Select country',

  personalContactTitle: 'Personal & Contact Details',
  personalContactSubtitle: 'Let\'s begin with your basic information.',
  personalDetailsSection: 'Personal Details',
  fullLegalNameLabel: 'Full Legal Name *',
  fullLegalNamePlaceholder: 'As shown on your ID',
  dobLabel: 'Date of Birth *',
  dobPlaceholder: 'DD / MM / YYYY',
  mobileNumberLabel: 'Mobile Number *',
  mobileNumberPlaceholder: 'Enter mobile number',
  verifyOtp: 'Verify OTP',
  otpVerified: 'Verified ✓',
  whatsAppNumberLabel: 'WhatsApp Number (Optional)',
  whatsAppPlaceholder: 'Enter WhatsApp number',
  sameAsMobile: 'Same as mobile number',
  genderLabel: 'Gender *',
  selectGender: 'Select gender',
  personalDetailsPrivate: 'Your personal details will remain private.',

  profileLocationTitle: 'Profile & Location',
  profileLocationSubtitle: 'Create your professional identity on Rudhvi.',
  publicProfileSection: 'Public Profile',
  profilePhotoLabel: 'Profile Photo *',
  uploadPhoto: 'Upload Photo',
  photoGuidelines: 'Use a clear, recent photo of yourself.',
  displayNameLabel: 'Professional Display Name *',
  displayNamePlaceholder: 'Name customers will see',
  displayNameHint: 'Shown publicly after approval.',
  experienceYearsLabel: 'Experience (Years) *',
  experienceYearsPlaceholder: 'Enter years of experience',
  yourLocationSection: 'Your Location',
  cityLabel: 'City *',
  cityPlaceholder: 'Enter city',
  districtLabel: 'District *',
  districtPlaceholder: 'Enter district',
  stateLabel: 'State *',
  pincodeLabel: 'Pincode *',
  pincodePlaceholder: '6-digit PIN',
  countryLabel: 'Country *',
  addressPrivate: 'Your complete address remains private.',

  systemsKnownTitle: 'Systems Known',
  systemsKnownSubtitle: 'Select every system you practise.',
  searchSystemsPlaceholder: 'Search astrology systems',
  selectedCount: 'Selected',
  selectAreasOfExpertise: 'Select one or more areas of expertise.',
  traditionalAstrology: 'Traditional Astrology',
  divinationGuidance: 'Divination & Guidance',
  spiritualHolistic: 'Spiritual & Holistic',
  primaryExpertiseHint: 'Choose a primary expertise in the next step.',

  languagesSpokenTitle: 'Languages Spoken',
  languagesSpokenSubtitle: 'Select languages you can consult in fluently.',

  qualificationsTitle: 'Qualifications & Background',
  qualificationsSubtitle: 'Help us understand your experience and training.',
  professionalDetailsSection: 'Professional Details',
  yourSpecialisation: 'Your Specialisation',
  primaryExpertiseLabel: 'Primary Expertise *',
  selectPrimaryExpertise: 'Select from chosen systems',
  primaryLanguageLabel: 'Primary Language *',
  selectPrimaryLanguage: 'Select from chosen languages',
  learningQualifications: 'Learning & Qualifications',
  howDidYouLearnLabel: 'How Did You Learn Astrology? *',
  selectLearningBackground: 'Select learning background',
  guruInstituteLabel: 'Guru / Institute (Optional)',
  guruInstitutePlaceholder: 'Name, if applicable',
  educationQualificationLabel: 'Education / Qualification (Optional)',
  educationPlaceholder: 'Enter qualification',
  certificatesLabel: 'Certificates (Optional)',
  uploadCertificate: 'Upload Certificate',
  certificateFormatHint: 'PDF, JPG or PNG',
  professionalExperience: 'Professional Experience',
  professionalIntroLabel: 'Professional Introduction *',
  professionalIntroPlaceholder: 'Describe your approach to astrology and consultations...',
  workedOtherPlatformLabel: 'Worked on another platform?',
  workedOtherPlatformHint: 'If yes, you\'ll be asked to provide the platform name.',
  yesOption: 'Yes',
  noOption: 'No',
  certificatesReviewedBadge: 'Certificates are optional. Every profile is reviewed.',

  // Partner Profile Editing
  editProfileTitle: 'Edit Partner Profile',
  editProfileSubtitle: 'Update your profile information, consultation rates, and payout info.',
  editProfileBtn: 'Edit Profile Information',
  changePhoto: 'Change Photo',
  chooseFromGallery: 'Choose from Gallery',
  takePhoto: 'Take Photo',
  registeredPhoneLabel: 'Registered Mobile',
  payoutUpiLabel: 'Payout UPI ID',
  primarySpecializationLabel: 'Primary Specialization',
  consultationRatesLabel: 'Consultation Fees (₹ / Min)',
  chatRateLabel: 'Chat Rate',
  callRateLabel: 'Audio Call Rate',
  videoRateLabel: 'Video Call Rate',
  saveChangesBtn: 'Save Changes',
  profileUpdatedSuccess: 'Profile information updated successfully.',
  bioLabel: 'About / Professional Bio',

  // Partner Access Rejection
  accessRejectedTitle: 'Partner Access Rejected',
  accessRejectedBadge: 'Declined by Administration',
  accessRejectedDesc: 'Your astrologer partner profile was reviewed and declined by the Rudhvi Vedic Council. Access to live consultations and the partner dashboard is suspended.',
  accessRejectedActionApply: 'Submit New Partner Application',
  accessRejectedActionSignOut: 'Sign Out & Return',
  connectionErrorTitle: 'Connection Failed',
  networkError: 'Unable to connect to the server. Please check your Wi-Fi connection and ensure the backend server is running.',
};

export const ASTROLOGER_PORTAL_TRANSLATIONS: Record<string, AstrologerPortalTranslationDictionary> = {
  English: englishTranslations,
  'हिन्दी (Hindi)': {
    ...englishTranslations,
    accessRejectedTitle: 'पार्टनर एक्सेस अस्वीकृत',
    accessRejectedBadge: 'प्रशासन द्वारा अस्वीकृत',
    accessRejectedDesc: 'रुध्वी वैदिक परिषद द्वारा आपकी प्रोफाइल अस्वीकृत कर दी गई है। पार्टनर डैशबोर्ड और परामर्श सेवाएं निलंबित कर दी गई हैं।',
    accessRejectedActionApply: 'नया आवेदन जमा करें',
    accessRejectedActionSignOut: 'लॉग आउट करें',
    astrologerPartnerPortal: 'ज्योतिषी पार्टनर पोर्टल',
    welcomeBack: 'पुनः स्वागत है',
    signInSubtitle: 'अपने परामर्श प्रबंधित करने के लिए साइन इन करें।',
    emailAddressLabel: 'ईमेल पता (वैकल्पिक)',
    emailAddressPlaceholder: 'पंजीकृत ईमेल दर्ज करें',
    passwordLabel: 'पासवर्ड',
    passwordPlaceholder: 'अपना पासवर्ड दर्ज करें',
    rememberMe: 'मुझे याद रखें',
    forgotPassword: 'पासवर्ड भूल गए?',
    secureLogin: 'सुरक्षित लॉगिन',
    secureAccessBadge: 'सत्यापित ज्योतिषियों के लिए सुरक्षित पहुँच।',
    newToRudhvi: 'रुध्वी में नए हैं?',
    applyAsAstrologer: 'ज्योतिषी के रूप में आवेदन करें',
    loginSuccess: 'लॉगिन सफल रहा',
    welcomeMessage: 'आपके ज्योतिषी पार्टनर डैशबोर्ड में स्वागत है।',
    emailRequired: 'कृपया अपना पंजीकृत ईमेल पता दर्ज करें।',
    passwordRequired: 'कृपया अपना पासवर्ड दर्ज करें।',
    loginWithMobileOtp: 'मोबाइल ओटीपी',
    loginWithEmailPassword: 'ईमेल और पासवर्ड',
    enterMobileNumberForOtp: 'पंजीकृत मोबाइल नंबर दर्ज करें',
    getOtpButton: 'ओटीपी प्राप्त करें',
    enter4DigitOtp: '4-अंकीय ओटीपी दर्ज करें',
    weSentCodeTo: 'हमने 4-अंकीय कोड भेजा है',
    editPhone: 'बदलें',
    resendOtp: 'ओटीपी पुनः भेजें',
    resendOtpIn: 'पुनः भेजें',
    verifyAndEnterPortal: 'सत्यापित करें और प्रवेश करें',
    invalidOtpError: 'कृपया पूरा 4-अंकीय ओटीपी दर्ज करें।',
    invalidPhoneError: 'कृपया 10 अंकों का वैध मोबाइल नंबर दर्ज करें।',
    astrologerSignOutTitle: 'पार्टनर पोर्टल से साइन आउट करें',
    astrologerSignOutMessage: 'आप अपने परामर्श, क्लाइंट कतार और कमाई डैशबोर्ड से लॉग आउट हो जाएंगे।',
    astrologerSignOutStay: 'लॉग इन रहें',
    astrologerSignOutConfirm: 'हाँ, साइन आउट करें',
    astrologerWelcomeBlessing: 'आपका सत्यापित पार्टनर कंसोल और भक्त आपके मार्गदर्शन की प्रतीक्षा कर रहे हैं।',
    proceedToPartnerPortal: 'पार्टनर पोर्टल में प्रवेश करें →',
    astrologerOtpResentTitle: 'ओटीपी पुनः भेजा गया',
    astrologerOtpResentMessage: 'आपके पंजीकृत मोबाइल नंबर पर नया ४-अंकीय कोड भेजा गया है।',
    pwdResetSentTitle: 'पासवर्ड रीसेट लिंक भेजा गया',
    pwdResetSentMessage: 'पासवर्ड रीसेट के निर्देश आपके पंजीकृत ईमेल पते पर भेज दिए गए हैं।',
    availabilityOnlineTitle: 'परामर्श के लिए ऑनलाइन जाएं?',
    availabilityOnlineMessage: 'आप रुध्वी परामर्श निर्देशिका पर भक्तों को सक्रिय और उपलब्ध दिखाई देंगे।',
    availabilityOfflineTitle: 'ऑफ़लाइन जाएं?',
    availabilityOfflineMessage: 'जब तक आप पुनः ऑनलाइन नहीं आते, आपको कोई नया चैट या कॉल अनुरोध प्राप्त नहीं होगा।',
    goOnlineBtn: 'ऑनलाइन जाएं',
    goOfflineBtn: 'ऑफ़लाइन जाएं',
    rudhviPartners: 'रुध्वी पार्टनर्स',
    shareYourWisdom: 'रुध्वी के साथ अपना\nज्ञान साझा करें',
    shareWisdomSubtitle: 'रुध्वी ज्योतिषी के रूप में अपनी यात्रा शुरू करें।',
    yourJourneyToRudhvi: 'रुध्वी तक आपकी यात्रा',
    journeyStep1Title: 'अपनी प्रोफ़ाइल बनाएं',
    journeyStep1Desc: 'हमें अपने और अपनी पृष्ठभूमि के बारे में बताएं।',
    journeyStep2Title: 'अपनी विशेषज्ञता साझा करें',
    journeyStep2Desc: 'अपनी विशेषज्ञता और अनुभव जोड़ें।',
    journeyStep3Title: 'सत्यापन और साक्षात्कार',
    journeyStep3Desc: 'हमारी टीम आपके आवेदन की समीक्षा करती है।',
    journeyStep4Title: 'स्वीकृति के बाद लाइव जाएं',
    journeyStep4Desc: 'रुध्वी पर जिज्ञासुओं की मदद करना शुरू करें।',
    whyJoinRudhvi: 'रुध्वी पार्टनर के रूप में क्यों जुड़ें?',
    whyJoin1Title: 'जिज्ञासुओं से जुड़ें',
    whyJoin1Desc: 'लोगों के जीवन में सकारात्मक बदलाव लाएं।',
    whyJoin2Title: 'लचीली उपलब्धता',
    whyJoin2Desc: 'अपने परामर्श के घंटे स्वयं तय करें।',
    whyJoin3Title: 'चैट और कॉल परामर्श',
    whyJoin3Desc: 'अपनी पसंद के अनुसार परामर्श प्रदान करें।',
    applicationReviewBadge: 'सक्रियण से पहले प्रत्येक आवेदन की समीक्षा की जाती है।',
    applyAsAstrologerBtn: 'ज्योतिषी के रूप में आवेदन करें →',
    alreadyAppliedLink: 'पहले से आवेदन किया है? अपनी स्थिति ट्रैक करें',
    detailsHandledSecurely: 'आपका विवरण सुरक्षित रूप से संभाला जाता है।',
    astrologerRegistration: 'ज्योतिषी पंजीकरण',
    saveDraft: 'ड्राफ्ट सहेजें',
    saveAndContinue: 'सहेजें और आगे बढ़ें →',
    requiredFieldsMarked: 'आवश्यक फ़ील्ड * द्वारा चिह्नित हैं',
    personalContactTitle: 'व्यक्तिगत और संपर्क विवरण',
    personalContactSubtitle: 'आइए आपकी बुनियादी जानकारी से शुरुआत करें।',
    personalDetailsSection: 'व्यक्तिगत विवरण',
    fullLegalNameLabel: 'पूरा कानूनी नाम *',
    fullLegalNamePlaceholder: 'आईडी के अनुसार नाम',
    dobLabel: 'जन्म तिथि *',
    mobileNumberLabel: 'मोबाइल नंबर *',
    mobileNumberPlaceholder: 'मोबाइल नंबर दर्ज करें',
    verifyOtp: 'ओटीपी सत्यापित करें',
    otpVerified: 'सत्यापित ✓',
    whatsAppNumberLabel: 'व्हाट्सएप नंबर (वैकल्पिक)',
    whatsAppPlaceholder: 'व्हाट्सएप नंबर दर्ज करें',
    sameAsMobile: 'मोबाइल नंबर जैसा ही',
    genderLabel: 'लिंग *',
    selectGender: 'लिंग चुनें',
    personalDetailsPrivate: 'आपकी व्यक्तिगत जानकारी निजी रहेगी।',
    profileLocationTitle: 'प्रोफ़ाइल और स्थान',
    profileLocationSubtitle: 'रुध्वी पर अपनी पेशेवर पहचान बनाएं।',
    publicProfileSection: 'सार्वजनिक प्रोफ़ाइल',
    profilePhotoLabel: 'प्रोफ़ाइल फ़ोटो *',
    uploadPhoto: 'फ़ोटो अपलोड करें',
    photoGuidelines: 'अपनी स्पष्ट और हालिया तस्वीर लगाएं।',
    displayNameLabel: 'पेशेवर प्रदर्शन नाम *',
    displayNamePlaceholder: 'ग्राहकों को दिखने वाला नाम',
    displayNameHint: 'स्वीकृति के बाद सार्वजनिक रूप से प्रदर्शित होगा।',
    editProfileTitle: 'पार्टनर प्रोफ़ाइल संपादित करें',
    editProfileSubtitle: 'अपनी प्रोफ़ाइल जानकारी, परामर्श शुल्क और भुगतान विवरण अपडेट करें।',
    editProfileBtn: 'प्रोफ़ाइल जानकारी संपादित करें',
    changePhoto: 'फ़ोटो बदलें',
    chooseFromGallery: 'गैलरी से चुनें',
    takePhoto: 'कैमरा से लें',
    registeredPhoneLabel: 'पंजीकृत मोबाइल',
    payoutUpiLabel: 'पेआउट यूपीआई आईडी',
    primarySpecializationLabel: 'मुख्य विशेषज्ञता',
    consultationRatesLabel: 'परामर्श शुल्क (₹ / मिनट)',
    chatRateLabel: 'चैट शुल्क',
    callRateLabel: 'ऑडियो कॉल शुल्क',
    videoRateLabel: 'वीडियो कॉल शुल्क',
    saveChangesBtn: 'परिवर्तन सहेजें',
    profileUpdatedSuccess: 'प्रोफ़ाइल जानकारी सफलतापूर्वक अपडेट कर दी गई है।',
    bioLabel: 'परिचय / पेशेवर बायो',
    experienceYearsLabel: 'अनुभव (वर्ष) *',
    experienceYearsPlaceholder: 'वर्ष दर्ज करें',
    yourLocationSection: 'आपका स्थान',
    cityLabel: 'शहर *',
    cityPlaceholder: 'शहर दर्ज करें',
    districtLabel: 'जिला *',
    districtPlaceholder: 'जिला दर्ज करें',
    stateLabel: 'राज्य *',
    pincodeLabel: 'पिनकोड *',
    pincodePlaceholder: '6-अंकीय पिन',
    countryLabel: 'देश *',
    addressPrivate: 'आपका पूरा पता निजी रहेगा।',
    systemsKnownTitle: 'प्रणालियों का ज्ञान',
    systemsKnownSubtitle: 'वे सभी पद्धतियां चुनें जिनका आप अभ्यास करते हैं।',
    searchSystemsPlaceholder: 'ज्योतिष पद्धतियां खोजें',
    selectedCount: 'चयनित',
    traditionalAstrology: 'पारंपरिक ज्योतिष',
    divinationGuidance: 'भविष्यकथन और मार्गदर्शन',
    spiritualHolistic: 'आध्यात्मिक और समग्र',
    qualificationsTitle: 'योग्यता और पृष्ठभूमि',
    qualificationsSubtitle: 'अपने अनुभव और प्रशिक्षण को समझने में हमारी सहायता करें।',
    professionalDetailsSection: 'पेशेवर विवरण',
    yourSpecialisation: 'आपकी विशेषज्ञता',
    primaryExpertiseLabel: 'प्राथमिक विशेषज्ञता *',
    selectPrimaryExpertise: 'चयनित प्रणालियों में से चुनें',
    primaryLanguageLabel: 'प्राथमिक भाषा *',
    selectPrimaryLanguage: 'भाषा चुनें',
    learningQualifications: 'शिक्षा और योग्यता',
    howDidYouLearnLabel: 'आपने ज्योतिष कैसे सीखा? *',
    selectLearningBackground: 'सीखने की पृष्ठभूमि चुनें',
    guruInstituteLabel: 'गुरु / संस्थान (वैकल्पिक)',
    guruInstitutePlaceholder: 'नाम दर्ज करें',
    educationQualificationLabel: 'शिक्षा / योग्यता (वैकल्पिक)',
    educationPlaceholder: 'योग्यता दर्ज करें',
    certificatesLabel: 'प्रमाणपत्र (वैकल्पिक)',
    uploadCertificate: 'प्रमाणपत्र अपलोड करें',
    certificateFormatHint: 'PDF, JPG या PNG',
    professionalExperience: 'व्यावसायिक अनुभव',
    professionalIntroLabel: 'पेशेवर परिचय *',
    professionalIntroPlaceholder: 'ज्योतिष और परामर्श के प्रति अपने दृष्टिकोण का वर्णन करें...',
    workedOtherPlatformLabel: 'क्या किसी अन्य प्लेटफॉर्म पर काम किया है?',
    workedOtherPlatformHint: 'यदि हाँ, तो आपसे प्लेटफॉर्म का नाम पूछा जाएगा।',
    yesOption: 'हाँ',
    noOption: 'नहीं',
    certificatesReviewedBadge: 'प्रमाणपत्र वैकल्पिक हैं। प्रत्येक प्रोफ़ाइल की समीक्षा की जाती है।',
    exitRegistrationTitle: 'पंजीकरण से बाहर निकलें?',
    exitRegistrationMessage: 'क्या आप वाकई पंजीकरण से बाहर निकलना चाहते हैं? कोई भी अधूरा विवरण नष्ट हो जाएगा।',
    exitRegistrationConfirm: 'हाँ, बाहर निकलें',
    exitRegistrationCancel: 'रहें',
    exitButtonLabel: 'बाहर निकलें',
    declarationRequiredTitle: 'घोषणा आवश्यक है',
    declarationRequiredMessage:
      'रुध्वी पर वैदिक मार्गदर्शन की पवित्रता और भक्तों के विश्वास को बनाए रखने के लिए, कृपया आवेदन जमा करने से पहले आचार संहिता और प्रामाणिकता घोषणा को स्वीकार करें।',
    declarationRequiredConfirm: 'मैं सहमत हूँ और आगे बढ़ें',
    declarationRequiredCancel: 'पुनः समीक्षा करें',
    declarationBadge: '📜 वैदिक आचार संहिता',
    connectionErrorTitle: 'कनेक्शन विफल',
    networkError: 'सर्वर से कनेक्ट नहीं हो सका। कृपया अपना वाई-फाई कनेक्शन जांचें और सुनिश्चित करें कि बैकएंड सर्वर चल रहा है।',
  },
  'বাংলা (Bengali)': {
    ...englishTranslations,
    accessRejectedTitle: 'পার্টনার অ্যাক্সেস প্রত্যাখ্যান করা হয়েছে',
    accessRejectedBadge: 'প্রশাসন কর্তৃক প্রত্যাখ্যাত',
    accessRejectedDesc: 'রুধ্বী বৈদিক কাউন্সিল কর্তৃক আপনার প্রোফাইলটি পর্যালোচনা করে প্রত্যাখ্যান করা হয়েছে। পার্টনার ড্যাশবোর্ড এবং পরামর্শ পরিষেবা স্থগিত করা হয়েছে।',
    accessRejectedActionApply: 'নতুন আবেদন জমা দিন',
    accessRejectedActionSignOut: 'সাইন আউট করুন',
    astrologerPartnerPortal: 'জ্যোতিষী অংশীদার পোর্টাল',
    welcomeBack: 'স্বাগতম',
    signInSubtitle: 'পরামর্শ পরিচালনা করতে সাইন ইন করুন।',
    emailAddressLabel: 'ইমেল ঠিকানা',
    emailAddressPlaceholder: 'নিবন্ধিত ইমেল লিখুন',
    passwordLabel: 'পাসওয়ার্ড',
    passwordPlaceholder: 'পাসওয়ার্ড লিখুন',
    rememberMe: 'আমাকে মনে রাখুন',
    forgotPassword: 'পাসওয়ার্ড ভুলে গেছেন?',
    secureLogin: 'সুরক্ষিত লগইন',
    applyAsAstrologerBtn: 'জ্যোতিষী হিসেবে আবেদন করুন →',
    shareYourWisdom: 'রুধ্বীর সাথে আপনার\nজ্ঞান ভাগ করুন',
    yourJourneyToRudhvi: 'রুধ্বীতে আপনার যাত্রা',
    whyJoinRudhvi: 'কেন রুধ্বী পার্টনার হবেন?',
    saveDraft: 'খসড়া সংরক্ষণ',
    saveAndContinue: 'সংরক্ষণ ও এগিয়ে যান →',
    systemsKnownTitle: 'জ্ঞাত পদ্ধতিসমূহ',
    qualificationsTitle: 'যোগ্যতা ও অভিজ্ঞতা',
    exitRegistrationTitle: 'নিবন্ধন থেকে প্রস্থান করবেন?',
    exitRegistrationMessage: 'আপনি কি নিশ্চিত যে আপনি নিবন্ধন থেকে বের হতে চান? অসংরক্ষিত সমস্ত তথ্য হারিয়ে যাবে।',
    exitRegistrationConfirm: 'হ্যাঁ, প্রস্থান করুন',
    exitRegistrationCancel: 'থাকুন',
    exitButtonLabel: 'প্রস্থান',
    declarationRequiredTitle: 'ঘোষণা আবশ্যক',
    declarationRequiredMessage:
      'রুধ্বীতে বৈদিক নির্দেশনার পবিত্রতা এবং ভক্তদের বিশ্বাস বজায় রাখতে, আবেদন জমা দেওয়ার আগে অনুগ্রহ করে আচার সংহিতা এবং সত্যতা ঘোষণা স্বীকার করুন।',
    declarationRequiredConfirm: 'আমি সম্মত ও এগিয়ে যান',
    declarationRequiredCancel: 'আবার পর্যালোচনা করুন',
    declarationBadge: '📜 বৈদিক আচরণবিধি',
    connectionErrorTitle: 'সংযোগ ব্যর্থ হয়েছে',
    networkError: 'সার্ভারের সাথে সংযোগ করা যায়নি। অনুগ্রহ করে আপনার ওয়াই-ফাই সংযোগ পরীক্ষা করুন এবং নিশ্চিত করুন যে ব্যাকএন্ড সার্ভার চলছে।',
  },
  'తెలుగు (Telugu)': {
    ...englishTranslations,
    accessRejectedTitle: 'భాగస్వామి యాక్సెస్ తిరస్కరించబడింది',
    accessRejectedBadge: 'నిర్వాహకులచే తిరస్కరించబడింది',
    accessRejectedDesc: 'రుధ్వి వేద కౌన్సిల్ ద్వారా మీ ప్రొఫైల్ సమీక్షించబడి తిరస్కరించబడింది. భాగస్వామి డాష్‌బోర్డ్ మరియు సంప్రదింపు సేవలు నిలిపివేయబడ్డాయి.',
    accessRejectedActionApply: 'కొత్త దరఖాస్తును సమర్పించండి',
    accessRejectedActionSignOut: 'సైన్ అవుట్ చేయండి',
    astrologerPartnerPortal: 'జ్యోతిష్య భాగస్వామి పోర్టల్',
    welcomeBack: 'తిరిగి స్వాగతం',
    signInSubtitle: 'మీ సంప్రదింపులను నిర్వహించడానికి సైన్ ఇన్ చేయండి.',
    emailAddressLabel: 'ఇమెయిల్ చిరునామా',
    emailAddressPlaceholder: 'నమోదిత ఇమెయిల్ నమోదు చేయండి',
    passwordLabel: 'పాస్‌వర్డ్',
    passwordPlaceholder: 'మీ పాస్‌వర్డ్ నమోదు చేయండి',
    rememberMe: 'నన్ను గుర్తుంచుకో',
    forgotPassword: 'పాస్‌వర్డ్ మర్చిపోయారా?',
    secureLogin: 'సురక్షిత లాగిన్',
    applyAsAstrologerBtn: 'జ్యోతిష్కుడిగా దరఖాస్తు చేసుకోండి →',
    shareYourWisdom: 'రుధ్వీతో మీ జ్ఞానాన్ని\nపంచుకోండి',
    yourJourneyToRudhvi: 'రుధ్వీకి మీ ప్రయాణం',
    whyJoinRudhvi: 'రుధ్వీ భాగస్వామిగా ఎందుకు చేరాలి?',
    saveDraft: 'డ్రాఫ్ట్ సేవ్ చేయండి',
    saveAndContinue: 'సేవ్ చేసి కొనసాగించండి →',
    systemsKnownTitle: 'తెలిసిన పద్ధతులు',
    qualificationsTitle: 'అర్హతలు & నేపథ్యం',
    exitRegistrationTitle: 'నమోదు నుండి నిష్క్రమించాలా?',
    exitRegistrationMessage: 'మీరు ఖచ్చితంగా నమోదు నుండి నిష్క్రమించాలనుకుంటున్నారా? సేవ్ చేయని వివరాలు పోతాయి.',
    exitRegistrationConfirm: 'అవును, నిష్క్రమించు',
    exitRegistrationCancel: 'ఉండండి',
    exitButtonLabel: 'నిష్క్రమణ',
    declarationRequiredTitle: 'ప్రకటన అవసరం',
    declarationRequiredMessage:
      'రుధ్వీలో వేద మార్గదర్శకత్వం యొక్క పవిత్రత మరియు భక్తుల విశ్వాసాన్ని కాపాడటానికి, దరఖాస్తును సమర్పించే ముందు దయచేసి ప్రవర్తనా నియమావళి మరియు ప్రామాణికత ప్రకటనను అంగీకరించండి.',
    declarationRequiredConfirm: 'నేను అంగీకరిస్తున్నాను & కొనసాగండి',
    declarationRequiredCancel: 'మళ్ళీ సమీక్షించండి',
    declarationBadge: '📜 వైదిక నీతి నియమావళి',
    connectionErrorTitle: 'కనెక్షన్ విఫలమైంది',
    networkError: 'సర్వర్‌కు కనెక్ట్ చేయడం సాధ్యం కాలేదు. దయచేసి మీ వై-ఫై కనెక్షన్‌ను తనిఖీ చేసి, బ్యాకెండ్ సర్వర్ నడుస్తుందని నిర్ధారించుకోండి.',
  },
  'मराठी (Marathi)': {
    ...englishTranslations,
    accessRejectedTitle: 'भागीदार प्रवेश नाकारला',
    accessRejectedBadge: 'प्रशासनाकडून नाकारण्यात आले',
    accessRejectedDesc: 'रुध्वी वैदिक परिषदेने तुमचे प्रोफाइल तपासून नाकारले आहे. भागीदार डॅशबोर्ड आणि सल्लामसलत सेवा निलंबित करण्यात आल्या आहेत.',
    accessRejectedActionApply: 'नवीन अर्ज सादर करा',
    accessRejectedActionSignOut: 'साइन आउट करा',
    astrologerPartnerPortal: 'ज्योतिषी भागीदार पोर्टल',
    welcomeBack: 'पुन्हा स्वागत आहे',
    signInSubtitle: 'तुमचे सल्लामसलत व्यवस्थापित करण्यासाठी साइन इन करा.',
    emailAddressLabel: 'ईमेल पत्ता',
    emailAddressPlaceholder: 'नोंदणीकृत ईमेल प्रविष्ट करा',
    passwordLabel: 'पासवर्ड',
    passwordPlaceholder: 'तुमचा पासवर्ड प्रविष्ट करा',
    rememberMe: 'मला लक्षात ठेवा',
    forgotPassword: 'पासवर्ड विसरलात?',
    secureLogin: 'सुरक्षित लॉगिन',
    applyAsAstrologerBtn: 'ज्योतिषी म्हणून अर्ज करा →',
    shareYourWisdom: 'रुध्वीसह आपले\nज्ञान सामायिक करा',
    yourJourneyToRudhvi: 'रुध्वीचा आपला प्रवास',
    whyJoinRudhvi: 'रुध्वी भागीदार म्हणून का सामील व्हावे?',
    saveDraft: 'मसुदा जतन करा',
    saveAndContinue: 'जतन करा आणि पुढे जा →',
    systemsKnownTitle: 'ज्ञात पद्धती',
    qualificationsTitle: 'पात्रता आणि पार्श्वभूमी',
    exitRegistrationTitle: 'नोंदणीतून बाहेर पडायचे?',
    exitRegistrationMessage: 'तुम्हाला खात्री आहे का की तुम्ही नोंदणीतून बाहेर पडू इच्छिता? सेव्ह न केलेला तपशील गमावला जाईल.',
    exitRegistrationConfirm: 'होय, बाहेर पडा',
    exitRegistrationCancel: 'रहा',
    exitButtonLabel: 'बाहेर पडा',
    declarationRequiredTitle: 'घोषणा आवश्यक आहे',
    declarationRequiredMessage:
      'रुध्वीवर वैदिक मार्गदर्शनाची पवित्रता आणि भक्तांचा विश्वास राखण्यासाठी, अर्ज सादर करण्यापूर्वी कृपया आचारसंहिता आणि सत्यता घोषणा स्वीकारा.',
    declarationRequiredConfirm: 'मी सहमत आहे & पुढे जा',
    declarationRequiredCancel: 'पुन्हा पुनरावलोकन करा',
    declarationBadge: '📜 वैदिक आचारसंहिता',
    connectionErrorTitle: 'कनेक्शन अयशस्वी',
    networkError: 'सर्व्हरशी कनेक्ट होऊ शकले नाही. कृपया तुमचे वाय-फाय कनेक्शन तपासा आणि बॅकएंड सर्व्हर चालू असल्याची खात्री करा.',
  },
  'தமிழ் (Tamil)': {
    ...englishTranslations,
    accessRejectedTitle: 'கூட்டாளர் அணுகல் நிராகரிக்கப்பட்டது',
    accessRejectedBadge: 'நிர்வாகத்தால் நிராகரிக்கப்பட்டது',
    accessRejectedDesc: 'ருத்வி வேத கவுன்சிலால் உங்கள் சுயவிவரம் மதிப்பாய்வு செய்யப்பட்டு நிராகரிக்கப்பட்டது. கூட்டாளர் டாஷ்போர்டு மற்றும் ஆலோசனைகள் இடைநிறுத்தப்பட்டுள்ளன.',
    accessRejectedActionApply: 'புதிய விண்ணப்பத்தைச் சமர்ப்பிக்கவும்',
    accessRejectedActionSignOut: 'வெளியேறு',
    astrologerPartnerPortal: 'ஜோதிடர் கூட்டாளர் போர்டல்',
    welcomeBack: 'மீண்டும் வருக',
    signInSubtitle: 'உங்கள் ஆலோசனைகளை நிர்வகிக்க உள்நுழைக.',
    emailAddressLabel: 'மின்னஞ்சல் முகவரி',
    emailAddressPlaceholder: 'பதிவுசெய்த மின்னஞ்சலை உள்ளிடவும்',
    passwordLabel: 'கடவுச்சொல்',
    passwordPlaceholder: 'உங்கள் கடவுச்சொல்லை உள்ளிடவும்',
    rememberMe: 'என்னை நினைவில் கொள்க',
    forgotPassword: 'கடவுச்சொல் மறந்துவிட்டதா?',
    secureLogin: 'பாதுகாப்பான உள்நுழைவு',
    applyAsAstrologerBtn: 'ஜோதிடராக விண்ணப்பிக்கவும் →',
    shareYourWisdom: 'ருத்வியுடன் உங்கள்\nஞானத்தைப் பகிரவும்',
    yourJourneyToRudhvi: 'ருத்விக்கான உங்கள் பயணம்',
    whyJoinRudhvi: 'ருத்வி கூட்டாளராக ஏன் இணைய வேண்டும்?',
    saveDraft: 'வரைவைச் சேமிക്കുക',
    saveAndContinue: 'சேமித்து தொடரவும் →',
    systemsKnownTitle: 'அறிந்த முறைகள்',
    qualificationsTitle: 'தகுதிகள் மற்றும் பின்னணி',
    exitRegistrationTitle: 'பதிவிலிருந்து வெளியேறவா?',
    exitRegistrationMessage: 'நீங்கள் நிச்சயமாக பதிவிலிருந்து வெளியேற விரும்புகிறீர்களா? சேமிக்கப்படாத விவரங்கள் இழக்கப்படும்.',
    exitRegistrationConfirm: 'ஆம், வெளியேறு',
    exitRegistrationCancel: 'இருக்க',
    exitButtonLabel: 'வெளியேறு',
    declarationRequiredTitle: 'உறுதிமொழி தேவை',
    declarationRequiredMessage:
      'ருத்வியில் வேத வழிகாட்டுதலின் புனிதத்தன்மையையும் பக்தர்களின் நம்பிக்கையையும் நிலைநிறுத்த, விண்ணப்பத்தை சமர்ப்பிக்கும் முன் நடத்தை விதிகள் மற்றும் உறுதிமொழியை ஏற்கவும்.',
    declarationRequiredConfirm: 'ஏற்கிறேன் & தொடரவும்',
    declarationRequiredCancel: 'மீண்டும் மதிப்பாய்வு செய்',
    declarationBadge: '📜 வேத நடத்தை விதிகள்',
    connectionErrorTitle: 'இணைப்பு தோல்வியடைந்தது',
    networkError: 'சேவையகத்துடன் இணைக்க முடியவில்லை. உங்கள் Wi-Fi இணைப்பைச் சரிபார்த்து, பின்தளச் சேவையகம் இயங்குகிறதா என உறுதிப்படுத்தவும்.',
  },
  'ગુજરાતી (Gujarati)': {
    ...englishTranslations,
    accessRejectedTitle: 'પાર્ટનર ઍક્સેસ અસ્વીકાર્ય',
    accessRejectedBadge: 'વહીવટીતંત્ર દ્વારા અસ્વીકાર',
    accessRejectedDesc: 'રુધ્વી વૈદિક પરિષદ દ્વારા તમારી પ્રોફાઇલની સમીક્ષા કરી અસ્વીકાર કરવામાં આવ્યો છે. પાર્ટનર ડેશબોર્ડ અને સલાહ સેવાઓ સ્થગિત કરવામાં આવી છે.',
    accessRejectedActionApply: 'નવી અરજી સબમિટ કરો',
    accessRejectedActionSignOut: 'સાઇન આઉટ કરો',
    astrologerPartnerPortal: 'જ્યોતિષી પાર્ટનર પોર્ટલ',
    welcomeBack: 'પુનઃ સ્વાગત છે',
    signInSubtitle: 'તમારા પરામર્શનું સંચાલન કરવા માટે સાઇન ઇન કરો.',
    emailAddressLabel: 'ઇમેઇલ સરનામું',
    emailAddressPlaceholder: 'નોંધાયેલ ઇમેઇલ દાખલ કરો',
    passwordLabel: 'પાસવર્ડ',
    passwordPlaceholder: 'તમારો પાસવર્ડ દાખલ કરો',
    rememberMe: 'મને યાદ રાખો',
    forgotPassword: 'પાસવર્ડ ભૂલી ગયા છો?',
    secureLogin: 'સુરક્ષિત લૉગિન',
    applyAsAstrologerBtn: 'જ્યોતિષી તરીકે અરજી કરો →',
    shareYourWisdom: 'રુધ્વી સાથે તમારું\nજ્ઞાન શેર કરો',
    yourJourneyToRudhvi: 'રુધ્વી તરફ તમારી યાત્રા',
    whyJoinRudhvi: 'રુધ્વી પાર્ટનર તરીકે કેમ જોડાવું?',
    saveDraft: 'ડ્રાફ્ટ સાચવો',
    saveAndContinue: 'સાચવો અને ચાલુ રાખો →',
    systemsKnownTitle: 'જાણીતી પ્રણાલીઓ',
    qualificationsTitle: 'લાયકાત અને પૃષ્ઠભૂમિ',
    exitRegistrationTitle: 'નોંધણીમાંથી બહાર નીકળવું છે?',
    exitRegistrationMessage: 'શું તમે ખરેખર નોંધણીમાંથી બહાર નીકળવા માંગો છો? સાચવેલી ન હોય તેવી વિગતો ગુમ થઈ જશે.',
    exitRegistrationConfirm: 'હા, બહાર નીકળો',
    exitRegistrationCancel: 'રહો',
    exitButtonLabel: 'બહાર નીકળો',
    declarationRequiredTitle: 'ઘોષણા જરૂરી છે',
    declarationRequiredMessage:
      'રુધ્વી પર વૈદિક માર્ગદર્શનની પવિત્રતા અને ભક્તોના વિશ્વાસને જાળવવા માટે, કૃપા કરીને અરજી સબમિટ કરતા પહેલા આચારસંહિતા અને અધિકૃતતા ઘોષણા સ્વીકારો.',
    declarationRequiredConfirm: 'હું સંમત છું & આગળ વધો',
    declarationRequiredCancel: 'ફરી સમીક્ષા કરો',
    declarationBadge: '📜 વૈદિક આચારસંહિતા',
    connectionErrorTitle: 'કનેક્શન નિષ્ફળ ગયું',
    networkError: 'સર્વર સાથે કનેક્ટ થઈ શક્યું નથી. કૃપા કરીને તમારું Wi-Fi કનેક્શન તપાસો અને ખાતરી કરો કે બેકએન્ડ સર્વર ચાલી રહ્યું છે.',
  },
  'ಕನ್ನಡ (Kannada)': {
    ...englishTranslations,
    accessRejectedTitle: 'ಪಾಲುದಾರ ಪ್ರವೇಶವನ್ನು ತಿರಸ್ಕರಿಸಲಾಗಿದೆ',
    accessRejectedBadge: 'ಆಡಳಿತದಿಂದ ತಿರಸ್ಕರಿಸಲಾಗಿದೆ',
    accessRejectedDesc: 'ರುಧ್ವಿ ವೈದಿಕ ಮಂಡಳಿಯು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಅನ್ನು ಪರಿಶೀಲಿಸಿ ತಿರಸ್ಕರಿಸಿದೆ. ಪಾಲುದಾರ ಡ್ಯಾಶ್‌ಬೋರ್ಡ್ ಮತ್ತು ಸಮಾಲೋಚನೆ ಸೇವೆಗಳನ್ನು ಅಮಾನತುಗೊಳಿಸಲಾಗಿದೆ.',
    accessRejectedActionApply: 'ಹೊಸ ಅರ್ಜಿಯನ್ನು ಸಲ್ಲಿಸಿ',
    accessRejectedActionSignOut: 'ಸೈನ್ ಔಟ್ ಮಾಡಿ',
    astrologerPartnerPortal: 'ಜ್ಯೋತಿಷಿ ಪಾಲುದಾರ ಪೋರ್ಟಲ್',
    welcomeBack: 'ಮತ್ತೆ ಸ್ವಾಗತ',
    signInSubtitle: 'ನಿಮ್ಮ ಸಮಾಲೋಚನೆಗಳನ್ನು ನಿರ್ವಹಿಸಲು ಸೈನ್ ಇನ್ ಮಾಡಿ.',
    emailAddressLabel: 'ಇಮೇಲ್ ವಿಳಾಸ',
    emailAddressPlaceholder: 'ನೋಂದಾಯಿತ ಇಮೇಲ್ ನಮೂದಿಸಿ',
    passwordLabel: 'ಪಾಸ್‌ವರ್ಡ್',
    passwordPlaceholder: 'ನಿಮ್ಮ ಪಾಸ್‌ವರ್ಡ್ ನಮೂದಿಸಿ',
    rememberMe: 'ನನ್ನನ್ನು ನೆನಪಿಡಿ',
    forgotPassword: 'ಪಾಸ್‌ವರ್ಡ್ ಮರೆತಿರಾ?',
    secureLogin: 'ಸುರಕ್ಷಿತ ಲಾಗಿನ್',
    applyAsAstrologerBtn: 'ಜ್ಯೋತಿಷಿಯಾಗಿ ಅರ್ಜಿ ಸಲ್ಲಿಸಿ →',
    shareYourWisdom: 'ರುಧ್ವಿಯೊಂದಿಗೆ ನಿಮ್ಮ\nಜ್ಞಾನವನ್ನು ಹಂಚಿಕೊಳ್ಳಿ',
    yourJourneyToRudhvi: 'ರುಧ್ವಿಗೆ ನಿಮ್ಮ ಪ್ರಯಾಣ',
    whyJoinRudhvi: 'ರುಧ್ವಿ ಪಾಲುದಾರರಾಗಿ ಏಕೆ ಸೇರಬೇಕು?',
    saveDraft: 'ಕರಡು ಉಳಿಸಿ',
    saveAndContinue: 'ಉಳಿಸಿ ಮತ್ತು ಮುಂದುವರಿಯಿರಿ →',
    systemsKnownTitle: 'ತಿಳಿದಿರುವ ಪದ್ಧತಿಗಳು',
    qualificationsTitle: 'ಅರ್ಹತೆಗಳು ಮತ್ತು ಹಿನ್ನೆಲೆ',
    exitRegistrationTitle: 'ನೋಂದಣಿಯಿಂದ ನಿರ್ಗಮಿಸಬೇಕೆ?',
    exitRegistrationMessage: 'ನೀವು ಖಚಿತವಾಗಿ ನೋಂದಣಿಯಿಂದ ನಿರ್ಗಮಿಸಲು ಬಯಸುವಿರಾ? ಉಳಿಸದ ವಿವರಗಳು ಕಳೆದುಹೋಗುತ್ತವೆ.',
    exitRegistrationConfirm: 'ಹೌದು, ನಿರ್ಗಮಿಸಿ',
    exitRegistrationCancel: 'ಇಲ್ಲಿಯೇ ಇರಿ',
    exitButtonLabel: 'ನಿರ್ಗಮಿಸಿ',
    declarationRequiredTitle: 'ಘೋಷಣೆ ಅಗತ್ಯವಿದೆ',
    declarationRequiredMessage:
      'ರುಧ್ವಿಯಲ್ಲಿ ವೈದಿಕ ಮಾರ್ಗದರ್ಶನದ ಪಾವಿತ್ರ್ಯ ಮತ್ತು ಭಕ್ತರ ನಂಬಿಕೆಯನ್ನು ಕಾಪಾಡಿಕೊಳ್ಳಲು, ಅರ್ಜಿಯನ್ನು ಸಲ್ಲಿಸುವ ಮೊದಲು ದಯವಿಟ್ಟು ನೀತಿ ಸಂಹಿತೆ ಮತ್ತು ದೃಢೀಕರಣ ಘೋಷಣೆಯನ್ನು ಒಪ್ಪಿಕೊಳ್ಳಿ.',
    declarationRequiredConfirm: 'ನಾನು ಒಪ್ಪುತ್ತೇನೆ & ಮುಂದುವರಿಯಿರಿ',
    declarationRequiredCancel: 'ಮತ್ತೆ ಪರಿಶೀಲಿಸಿ',
    declarationBadge: '📜 ವೈದಿಕ ನೀತಿ ಸಂಹಿತೆ',
    connectionErrorTitle: 'ಸಂಪರ್ಕ ವಿಫಲವಾಗಿದೆ',
    networkError: 'ಸರ್ವರ್‌ಗೆ ಸಂಪರ್ಕಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ Wi-Fi ಸಂಪರ್ಕವನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತು ಬ್ಯಾಕೆಂಡ್ ಸರ್ವರ್ ಚಾಲನೆಯಲ್ಲಿದೆ ಎಂದು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.',
  },
  'മലയാളം (Malayalam)': {
    ...englishTranslations,
    accessRejectedTitle: 'പങ്കാളി ആക്സസ് നിരസിച്ചു',
    accessRejectedBadge: 'അഡ്മിനിസ്ട്രേഷൻ നിരസിച്ചു',
    accessRejectedDesc: 'രുധ്വി വൈദിക കൗൺസിൽ നിങ്ങളുടെ പ്രൊഫൈൽ അവലോകനം ചെയ്ത് നിരസിച്ചു. പങ്കാളി ഡാഷ്‌ബോർഡും കൺസൾട്ടേഷനുകളും സസ്പെൻഡ് ചെയ്തിരിക്കുന്നു.',
    accessRejectedActionApply: 'പുതിയ അപേക്ഷ സമർപ്പിക്കുക',
    accessRejectedActionSignOut: 'സൈൻ ഔട്ട് ചെയ്യുക',
    astrologerPartnerPortal: 'ജ്യോതിഷി പങ്കാളി പോർട്ടൽ',
    welcomeBack: 'വീണ്ടും സ്വാഗതം',
    signInSubtitle: 'നിങ്ങളുടെ കൂടിയാലോചനകൾ കൈകാര്യം ചെയ്യാൻ സൈൻ ഇൻ ചെയ്യുക.',
    emailAddressLabel: 'ഇമെയിൽ വിലാസം',
    emailAddressPlaceholder: 'രജിസ്റ്റർ ചെയ്ത ഇമെയിൽ നൽകുക',
    passwordLabel: 'പാസ്‌വേഡ്',
    passwordPlaceholder: 'നിങ്ങളുടെ പാസ്‌വേഡ് നൽകുക',
    rememberMe: 'എന്നെ ഓർക്കുക',
    forgotPassword: 'പാസ്‌വേഡ് മറന്നോ?',
    secureLogin: 'സുരക്ഷിത ലോഗിൻ',
    applyAsAstrologerBtn: 'ജ്യോതിഷിയായി അപേക്ഷിക്കുക →',
    shareYourWisdom: 'രുധ്വിയുമായി നിങ്ങളുടെ\nജ്ഞാനം പങ്കിടുക',
    yourJourneyToRudhvi: 'രുധ്വിയിലേക്കുള്ള നിങ്ങളുടെ യാത്ര',
    whyJoinRudhvi: 'എന്തുകൊണ്ട് രുധ്വി പങ്കാളിയാകണം?',
    saveDraft: 'ഡ്രാഫ്റ്റ് സംരക്ഷിക്കുക',
    saveAndContinue: 'സംരക്ഷിച്ച് തുടരുക →',
    systemsKnownTitle: 'അറിയപ്പെടുന്ന സമ്പ്രദായങ്ങൾ',
    qualificationsTitle: 'യോഗ്യതകളും പശ്ചാത്തലവും',
    exitRegistrationTitle: 'രജിസ്ട്രേഷനിൽ നിന്ന് പുറത്തുകടക്കണോ?',
    exitRegistrationMessage: 'രജിസ്ട്രേഷനിൽ നിന്ന് പുറത്തുകടക്കാൻ നിങ്ങൾ തീർച്ചയായും ആഗ്രഹിക്കുന്നുണ്ടോ? സംരക്ഷിക്കാത്ത വിവരങ്ങൾ നഷ്ടപ്പെടും.',
    exitRegistrationConfirm: 'അതെ, പുറത്തുകടക്കുക',
    exitRegistrationCancel: 'തുടരുക',
    exitButtonLabel: 'പുറത്തുകടക്കുക',
    declarationRequiredTitle: 'പ്രഖ്യാപനം ആവശ്യമാണ്',
    declarationRequiredMessage:
      'രുധ്വിയിലെ വൈദിക മാർഗ്ഗനിർദ്ദേശങ്ങളുടെ പവിത്രതയും ഭക്തരുടെ വിശ്വാസവും കാത്തുസൂക്ഷിക്കാൻ, അപേക്ഷ സമർപ്പിക്കുന്നതിന് മുമ്പ് ദയവായി പെരുമാറ്റച്ചട്ടവും ആധികാരികതാ പ്രഖ്യാപനവും അംഗീകരിക്കുക.',
    declarationRequiredConfirm: 'ഞാൻ സമ്മതിക്കുന്നു & തുടരുക',
    declarationRequiredCancel: 'വീണ്ടും അവലോകനം ചെയ്യുക',
    declarationBadge: '📜 വൈദിക ധാർമ്മിക കോഡ്',
    connectionErrorTitle: 'കണക്ഷൻ പരാജയപ്പെട്ടു',
    networkError: 'സെർവറുമായി ബന്ധപ്പെടാൻ കഴിഞ്ഞില്ല. ദയവായി നിങ്ങളുടെ Wi-Fi കണക്ഷൻ പരിശോധിച്ച് ബാക്കെൻഡ് സെർവർ പ്രവർത്തിക്കുന്നുണ്ടെന്ന് ഉറപ്പാക്കുക.',
  },
  'ਪੰਜਾਬੀ (Punjabi)': {
    ...englishTranslations,
    accessRejectedTitle: 'ਸਾਥੀ ਪਹੁੰਚ ਰੱਦ ਕੀਤੀ ਗਈ',
    accessRejectedBadge: 'ਪ੍ਰਸ਼ਾਸਨ ਵੱਲੋਂ ਰੱਦ',
    accessRejectedDesc: 'ਰੁਧਵੀ ਵੈਦਿਕ ਕੌਂਸਲ ਦੁਆਰਾ ਤੁਹਾਡੀ ਪ੍ਰੋਫਾਈਲ ਦੀ ਸਮੀਖਿਆ ਕਰਕੇ ਰੱਦ ਕਰ ਦਿੱਤੀ ਗਈ ਹੈ। ਪਾਰਟਨਰ ਡੈਸ਼ਬੋਰਡ ਅਤੇ ਸਲਾਹ-ਮਸ਼ਵਰੇ ਨੂੰ ਮੁਅੱਤਲ ਕਰ ਦਿੱਤਾ ਗਿਆ ਹੈ।',
    accessRejectedActionApply: 'ਨਵੀਂ ਅਰਜ਼ੀ ਜਮ੍ਹਾਂ ਕਰੋ',
    accessRejectedActionSignOut: 'ਸਾਈਨ ਆਊਟ ਕਰੋ',
    astrologerPartnerPortal: 'ਜੋਤਸ਼ੀ ਪਾਰਟਨਰ ਪੋਰਟਲ',
    welcomeBack: 'ਜੀ ਆਇਆਂ ਨੂੰ',
    signInSubtitle: 'ਆਪਣੀਆਂ ਸਲਾਹਾਂ ਦਾ ਪ੍ਰਬੰਧਨ ਕਰਨ ਲਈ ਸਾਈਨ ਇਨ ਕਰੋ।',
    emailAddressLabel: 'ਈਮੇਲ ਪਤਾ',
    emailAddressPlaceholder: 'ਰਜਿਸਟਰਡ ਈਮੇਲ ਦਰਜ ਕਰੋ',
    passwordLabel: 'ਪਾਸਵਰਡ',
    passwordPlaceholder: 'ਆਪਣਾ ਪਾਸਵਰਡ ਦਰਜ ਕਰੋ',
    rememberMe: 'ਮੈਨੂੰ ਯਾਦ ਰੱਖੋ',
    forgotPassword: 'ਪਾਸਵਰਡ ਭੁੱਲ ਗਏ?',
    secureLogin: 'ਸੁਰੱਖਿਅਤ ਲੌਗਇਨ',
    applyAsAstrologerBtn: 'ਜੋਤਸ਼ੀ ਵਜੋਂ ਅਰਜ਼ੀ ਦਿਓ →',
    shareYourWisdom: 'ਰੁਧਵੀ ਨਾਲ ਆਪਣਾ\nਗਿਆਨ ਸਾਂਝਾ ਕਰੋ',
    yourJourneyToRudhvi: 'ਰੁਧਵੀ ਤੱਕ ਤੁਹਾਡਾ ਸਫ਼ਰ',
    whyJoinRudhvi: 'ਰੁਧਵੀ ਪਾਰਟਨਰ ਵਜੋਂ ਕਿਉਂ ਜੁੜੋ?',
    saveDraft: 'ਡਰਾਫਟ ਸੁਰੱਖਿਅਤ ਕਰੋ',
    saveAndContinue: 'ਸੁਰੱਖਿਅਤ ਕਰੋ ਅਤੇ ਜਾਰੀ ਰੱਖੋ →',
    systemsKnownTitle: 'ਜਾਣੀਆਂ ਜਾਂਦੀਆਂ ਪ੍ਰਣਾਲੀਆਂ',
    qualificationsTitle: 'ਯੋਗਤਾ ਅਤੇ ਪਿਛੋਕੜ',
    exitRegistrationTitle: 'ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਤੋਂ ਬਾਹਰ ਜਾਣਾ ਹੈ?',
    exitRegistrationMessage: 'ਕੀ ਤੁਸੀਂ ਯਕੀਨਨ ਰਜਿਸਟ੍ਰੇਸ਼ਨ ਤੋਂ ਬਾਹਰ ਜਾਣਾ ਚਾਹੁੰਦੇ ਹੋ? ਅਣਸੁਰੱਖਿਅਤ ਜਾਣਕਾਰੀ ਗੁੰਮ ਹੋ ਜਾਵੇਗੀ।',
    exitRegistrationConfirm: 'ਹਾਂ, ਬਾਹਰ ਜਾਓ',
    exitRegistrationCancel: 'ਰਹੋ',
    exitButtonLabel: 'ਬਾਹਰ ਜਾਓ',
    declarationRequiredTitle: 'ਘੋਸ਼ਣਾ ਲੋੜੀਂਦੀ ਹੈ',
    declarationRequiredMessage:
      'ਰੁਧਵੀ ਤੇ ਵੈਦਿਕ ਮਾਰਗਦਰਸ਼ਨ ਦੀ ਪਵਿੱਤਰਤਾ ਅਤੇ ਸ਼ਰਧਾਲੂਆਂ ਦੇ ਵਿਸ਼ਵਾਸ ਨੂੰ ਬਣਾਈ ਰੱਖਣ ਲਈ, ਕਿਰਪਾ ਕਰਕੇ ਅਰਜ਼ੀ ਜਮ੍ਹਾਂ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਚੋਣ ਜ਼ਾਬਤਾ ਅਤੇ ਪ੍ਰਮਾਣਿਕਤਾ ਘੋਸ਼ਣਾ ਨੂੰ ਸਵੀਕਾਰ ਕਰੋ।',
    declarationRequiredConfirm: 'ਮੈਂ ਸਹਿਮਤ ਹਾਂ & ਅੱਗੇ ਵਧੋ',
    declarationRequiredCancel: 'ਦੁਬਾਰਾ ਸਮੀਖਿਆ ਕਰੋ',
    declarationBadge: '📜 ਵੈਦਿਕ ਆਚਾਰ ਸੰਹਿਤਾ',
    connectionErrorTitle: 'ਕਨੈਕਸ਼ਨ ਅਸਫਲ',
    networkError: 'ਸਰਵਰ ਨਾਲ ਕਨੈਕਟ ਨਹੀਂ ਹੋ ਸਕਿਆ। ਕਿਰਪਾ ਕਰਕੇ ਆਪਣਾ Wi-Fi ਕਨੈਕਸ਼ਨ ਚੈੱਕ ਕਰੋ ਅਤੇ ਯਕੀਨੀ ਬਣਾਓ ਕਿ ਬੈਕਐਂਡ ਸਰਵਰ ਚੱਲ ਰਿਹਾ ਹੈ।',
  },
  'ଓଡ଼ିଆ (Odia)': {
    ...englishTranslations,
    accessRejectedTitle: 'ପାର୍ଟନର ପ୍ରବେଶ ପ୍ରତ୍ୟାଖ୍ୟାନ କରାଗଲା',
    accessRejectedBadge: 'ପ୍ରଶାସନ ଦ୍ୱାରା ପ୍ରତ୍ୟାଖ୍ୟାତ',
    accessRejectedDesc: 'ରୁଧ୍ୱୀ ବୈଦିକ ପରିଷଦ ଦ୍ୱାରା ଆପଣଙ୍କ ପ୍ରୋଫାଇଲ ସମୀକ୍ଷା କରି ପ୍ରତ୍ୟାଖ୍ୟାନ କରାଯାଇଛି। ପାର୍ଟନର ଡ୍ୟାସବୋର୍ଡ ଏବଂ ପରାମର୍ଶ ସେବା ସ୍ଥଗିତ ରଖାଯାଇଛି।',
    accessRejectedActionApply: 'ନୂତନ ଆବେଦନ ଦାଖଲ କରନ୍ତୁ',
    accessRejectedActionSignOut: 'ସାଇନ୍ ଆଉଟ୍ କରନ୍ତୁ',
    astrologerPartnerPortal: 'ଜ୍ୟୋତିଷ ପାର୍ଟନର ପୋର୍ଟାଲ',
    welcomeBack: 'ପୁନର୍ବାର ସ୍ୱାଗତ',
    signInSubtitle: 'ଆପଣଙ୍କ ପରାମର୍ଶ ପରିଚାଳନା କରିବାକୁ ସାଇନ୍ ଇନ୍ କରନ୍ତୁ।',
    emailAddressLabel: 'ଇମେଲ୍ ଠିକଣା',
    emailAddressPlaceholder: 'ପଞ୍ଜୀକୃତ ଇମେଲ୍ ପ୍ରବେଶ କରନ୍ତୁ',
    passwordLabel: 'ପାସୱାର୍ଡ',
    passwordPlaceholder: 'ଆପଣଙ୍କ ପାସୱାର୍ଡ ପ୍ରବେଶ କରନ୍ତୁ',
    rememberMe: 'ମୋତେ ମନେ ରଖନ୍ତୁ',
    forgotPassword: 'ପାସୱାର୍ଡ ଭୁଲିଗଲେ କି?',
    secureLogin: 'ସୁରକ୍ଷିତ ଲଗଇନ୍',
    applyAsAstrologerBtn: 'ଜ୍ୟୋତିଷ ଭାବରେ ଆବେଦନ କରନ୍ତୁ →',
    shareYourWisdom: 'ରୁଧ୍ୱୀ ସହିତ ଆପଣଙ୍କ\nଜ୍ଞାନ ବାଣ୍ଟନ୍ତୁ',
    yourJourneyToRudhvi: 'ରୁଧ୍ୱୀ ପାଇଁ ଆପଣଙ୍କ ଯାତ୍ରା',
    whyJoinRudhvi: 'ରୁଧ୍ୱୀ ପାର୍ଟନର ଭାବରେ କାହିଁକି ଯୋଗଦେବେ?',
    saveDraft: 'ଡ୍ରାଫ୍ଟ ସଂରକ୍ଷଣ କରନ୍ତୁ',
    saveAndContinue: 'ସଂରକ୍ଷଣ ଏବଂ ଆଗକୁ ବଢ଼ନ୍ତୁ →',
    systemsKnownTitle: 'ଜଣାଶୁଣା ପଦ୍ଧତିଗୁଡ଼ିକ',
    qualificationsTitle: 'ଯୋଗ୍ୟତା ଏବଂ ପୃଷ୍ଠଭୂମି',
    exitRegistrationTitle: 'ପଞ୍ଜୀକରଣରୁ ପ୍ରସ୍ଥାନ କରିବେ କି?',
    exitRegistrationMessage: 'ଆପଣ ନିଶ୍ଚିତ ଭାବରେ ପଞ୍ଜୀକରଣରୁ ପ୍ରସ୍ଥାନ କରିବାକୁ ଚାହୁଁଛନ୍ତି କି? ଅସଂରକ୍ଷିତ ତଥ୍ୟ ହଜିଯିବ।',
    exitRegistrationConfirm: 'ହଁ, ପ୍ରସ୍ଥାନ କରନ୍ତୁ',
    exitRegistrationCancel: 'ରୁହନ୍ତୁ',
    exitButtonLabel: 'ପ୍ରସ୍ଥାନ',
    declarationRequiredTitle: 'ଘୋଷଣାନାମା ଆବଶ୍ୟକ',
    declarationRequiredMessage:
      'ରୁଧ୍ୱୀରେ ବୈଦିକ ମାର୍ଗଦର୍ଶନର ପବିତ୍ରତା ଏବଂ ଭକ୍ତମାନଙ୍କ ବିଶ୍ୱାସ ବଜାୟ ରଖିବା ପାଇଁ, ଦରଖାସ୍ତ ଦାଖଲ କରିବା ପୂର୍ବରୁ ଦୟାକରି ଆଚରଣ ସଂହିତା ଏବଂ ପ୍ରମାଣିକତା ଘୋଷଣା ସ୍ୱୀକାର କରନ୍ତୁ।',
    declarationRequiredConfirm: 'ମୁଁ ସହମତ & ଆଗକୁ ବଢ଼ନ୍ତୁ',
    declarationRequiredCancel: 'ପୁନର୍ବାର ସମୀକ୍ଷା କରନ୍ତୁ',
    declarationBadge: '📜 ବୈଦିକ ଆଚରଣ ସଂହିତା',
    connectionErrorTitle: 'ସଂଯୋଗ ବିଫଳ ହେଲା',
    networkError: 'ସର୍ଭର ସହିତ ସଂଯୋଗ ହୋଇପାରିଲା ନାହିଁ। ଦୟାକରି ଆପଣଙ୍କ Wi-Fi ସଂଯୋଗ ଯାଞ୍ଚ କରନ୍ତୁ ଏବଂ ବ୍ୟାକଏଣ୍ଡ ସର୍ଭର ଚାଲୁଛି କି ନାହିଁ ନିଶ୍ଚିତ କରନ୍ତୁ।',
  },
};

export function getAstrologerPortalTranslation(lang?: string): AstrologerPortalTranslationDictionary {
  if (!lang) return ASTROLOGER_PORTAL_TRANSLATIONS['English'];
  const exact = ASTROLOGER_PORTAL_TRANSLATIONS[lang];
  if (exact) return exact;

  const foundKey = Object.keys(ASTROLOGER_PORTAL_TRANSLATIONS).find(
    (k) => k.toLowerCase().includes(lang.toLowerCase()) || lang.toLowerCase().includes(k.toLowerCase())
  );

  return foundKey ? ASTROLOGER_PORTAL_TRANSLATIONS[foundKey] : ASTROLOGER_PORTAL_TRANSLATIONS['English'];
}
