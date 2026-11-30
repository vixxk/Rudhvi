import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
import { resolveRemoteAvatarUrl } from '../../../../utils/astrologerImageUtils';

export interface DevoteeCallDetailsModalProps {
  visible: boolean;
  onClose: () => void;
  currentLanguage?: string;
  devoteeName?: string;
  devoteeAvatar?: string;
  callType: 'audio' | 'video';
  ratePerMin: number;
  sessionTopic?: string;
  devoteeDetails: any;
  devoteeKundli: any;
  isLoading?: boolean;
}

export interface DevoteeModalCopy {
  buttonLabel: string;
  modalTitle: string;
  modalSubtitle: string;
  loadingText: string;
  sectionPersonal: string;
  sectionBirth: string;
  sectionKundli: string;
  sectionPlanets: string;
  gender: string;
  gotra: string;
  language: string;
  topic: string;
  primaryConcern: string;
  maritalStatus: string;
  occupation: string;
  callMode: string;
  audioCall: string;
  videoCall: string;
  dob: string;
  tob: string;
  pob: string;
  ageUnit: string;
  rashi: string;
  nakshatra: string;
  lagna: string;
  manglik: string;
  manglikYes: string;
  manglikNo: string;
  housePrefix: string;
  notSpecified: string;
}

const DEVOTEE_MODAL_COPY: Record<string, DevoteeModalCopy> = {
  English: {
    buttonLabel: 'Details',
    modalTitle: 'Devotee Profile & Kundli',
    modalSubtitle: 'Birth & Vedic details for this consultation',
    loadingText: 'Fetching devotee records...',
    sectionPersonal: 'Consultation & Personal Context',
    sectionBirth: 'Birth Details (Janam Lagna)',
    sectionKundli: 'Vedic Chart Summary',
    sectionPlanets: 'Planetary Placements (Graha Sthiti)',
    gender: 'Gender',
    gotra: 'Gotra',
    language: 'Preferred Language',
    topic: 'Consultation Topic',
    primaryConcern: 'Primary Concern',
    maritalStatus: 'Marital Status',
    occupation: 'Occupation',
    callMode: 'Session Mode',
    audioCall: 'Audio Call',
    videoCall: 'Video Call',
    dob: 'Date of Birth',
    tob: 'Time of Birth',
    pob: 'Place of Birth',
    ageUnit: 'yrs',
    rashi: 'Rashi (Moon Sign)',
    nakshatra: 'Nakshatra',
    lagna: 'Lagna (Ascendant)',
    manglik: 'Manglik Status',
    manglikYes: 'Manglik',
    manglikNo: 'Non-Manglik',
    housePrefix: 'House',
    notSpecified: 'Not provided',
  },
  Hindi: {
    buttonLabel: 'विवरण',
    modalTitle: 'भक्त प्रोफ़ाइल और कुंडली',
    modalSubtitle: 'इस परामर्श के लिए जन्म और वैदिक विवरण',
    loadingText: 'भक्त का विवरण लोड हो रहा है...',
    sectionPersonal: 'परामर्श एवं व्यक्तिगत विवरण',
    sectionBirth: 'जन्म विवरण (जन्म लग्न)',
    sectionKundli: 'वैदिक कुंडली सारांश',
    sectionPlanets: 'ग्रह स्थिति',
    gender: 'लिंग',
    gotra: 'गोत्र',
    language: 'पसंदीदा भाषा',
    topic: 'परामर्श विषय',
    primaryConcern: 'मुख्य चिंता',
    maritalStatus: 'वैवाहिक स्थिति',
    occupation: 'व्यवसाय',
    callMode: 'सत्र माध्यम',
    audioCall: 'ऑडियो कॉल',
    videoCall: 'वीडियो कॉल',
    dob: 'जन्म तिथि',
    tob: 'जन्म समय',
    pob: 'जन्म स्थान',
    ageUnit: 'वर्ष',
    rashi: 'राशि',
    nakshatra: 'नक्षत्र',
    lagna: 'लग्न',
    manglik: 'मांगलिक स्थिति',
    manglikYes: 'मांगलिक',
    manglikNo: 'गैर-मांगलिक',
    housePrefix: 'भाव',
    notSpecified: 'उपलब्ध नहीं',
  },
  Bengali: {
    buttonLabel: 'বিবরণ',
    modalTitle: 'ভক্তের প্রোফাইল ও কুণ্ডলী',
    modalSubtitle: 'এই পরামর্শের জন্য জন্ম ও বৈদিক বিবরণ',
    loadingText: 'ভক্তের তথ্য লোড হচ্ছে...',
    sectionPersonal: 'পরামর্শ ও ব্যক্তিগত তথ্য',
    sectionBirth: 'জন্ম বিবরণ (জন্ম লগ্ন)',
    sectionKundli: 'বৈদিক কুণ্ডলী সারাংশ',
    sectionPlanets: 'গ্রহ অবস্থান',
    gender: 'লিঙ্গ',
    gotra: 'গোত্র',
    language: 'পছন্দের ভাষা',
    topic: 'পরামর্শের বিষয়',
    primaryConcern: 'মূল সমস্যা',
    maritalStatus: 'বৈবাহিক অবস্থা',
    occupation: 'পেশা',
    callMode: 'সেশন ধরন',
    audioCall: 'অডিও কল',
    videoCall: 'ভিডিও কল',
    dob: 'জন্ম তারিখ',
    tob: 'জন্ম সময়',
    pob: 'জন্ম স্থান',
    ageUnit: 'বছর',
    rashi: 'রাশি',
    nakshatra: 'নক্ষত্র',
    lagna: 'লগ্ন',
    manglik: 'মাঙ্গলিক অবস্থা',
    manglikYes: 'মাঙ্গলিক',
    manglikNo: 'অ-মাঙ্গলিক',
    housePrefix: 'ভাব',
    notSpecified: 'প্রদত্ত নয়',
  },
  Telugu: {
    buttonLabel: 'వివరాలు',
    modalTitle: 'భక్తుని ప్రొఫైల్ & కుండలి',
    modalSubtitle: 'ఈ సంప్రదింపు కోసం జన్మ & వైదిక వివరాలు',
    loadingText: 'భక్తుని వివరాలు లోడ్ అవుతున్నాయి...',
    sectionPersonal: 'సంప్రదింపు & వ్యక్తిగత వివరాలు',
    sectionBirth: 'జన్మ వివరాలు (జన్మ లగ్నం)',
    sectionKundli: 'వైదిక చార్ట్ సారాంశం',
    sectionPlanets: 'గ్రహ స్థితి',
    gender: 'లింగం',
    gotra: 'గోత్రం',
    language: 'ప్రాధాన్య భాష',
    topic: 'సంప్రదింపు అంశం',
    primaryConcern: 'ప్రధాన సమస్య',
    maritalStatus: 'వివాహ స్థితి',
    occupation: 'వృత్తి',
    callMode: 'సెషన్ రకం',
    audioCall: 'ఆడియో కాల్',
    videoCall: 'వీడియో కాల్',
    dob: 'పుట్టిన తేదీ',
    tob: 'పుట్టిన సమయం',
    pob: 'పుట్టిన ప్రదేశం',
    ageUnit: 'సం॥',
    rashi: 'రాశి',
    nakshatra: 'నక్షత్రం',
    lagna: 'లగ్నం',
    manglik: 'మాంగలిక స్థితి',
    manglikYes: 'మాంగలిక',
    manglikNo: 'నాన్-మాంగలిక',
    housePrefix: 'స్థానం',
    notSpecified: 'నమోదు కాలేదు',
  },
  Marathi: {
    buttonLabel: 'तपशील',
    modalTitle: 'भाविक प्रोफाइल आणि कुंडली',
    modalSubtitle: 'या सल्लामसलतीसाठी जन्म व वैदिक तपशील',
    loadingText: 'भाविकाचा तपशील लोड होत आहे...',
    sectionPersonal: 'सल्लामसलत व वैयक्तिक माहिती',
    sectionBirth: 'जन्म तपशील (जन्म लग्न)',
    sectionKundli: 'वैदिक कुंडली सारांश',
    sectionPlanets: 'ग्रह स्थिती',
    gender: 'लिंग',
    gotra: 'गोत्र',
    language: 'पसंतीची भाषा',
    topic: 'सल्लामसलत विषय',
    primaryConcern: 'मुख्य चिंता',
    maritalStatus: 'वैवाहिक स्थिती',
    occupation: 'व्यवसाय',
    callMode: 'सत्र प्रकार',
    audioCall: 'ऑडिओ कॉल',
    videoCall: 'व्हिडिओ कॉल',
    dob: 'जन्मतारीख',
    tob: 'जन्म वेळ',
    pob: 'जन्म ठिकाण',
    ageUnit: 'वर्षे',
    rashi: 'राशी',
    nakshatra: 'नक्षत्र',
    lagna: 'लग्न',
    manglik: 'मांगलिक स्थिती',
    manglikYes: 'मांगलिक',
    manglikNo: 'अमांगलिक',
    housePrefix: 'भाव',
    notSpecified: 'दिलेले नाही',
  },
  Tamil: {
    buttonLabel: 'விவரம்',
    modalTitle: 'பக்தர் விவரம் & ஜாதகம்',
    modalSubtitle: 'இந்த ஆலோசனைக்கான பிறப்பு & வேத விவரங்கள்',
    loadingText: 'பக்தர் விவரங்கள் ஏற்றப்படுகின்றன...',
    sectionPersonal: 'ஆலோசனை & தனிப்பட்ட விவரம்',
    sectionBirth: 'பிறப்பு விவரங்கள் (லக்னம்)',
    sectionKundli: 'வேத ஜாதக சுருக்கம்',
    sectionPlanets: 'கிரக நிலைகள்',
    gender: 'பாலினம்',
    gotra: 'கோத்திரம்',
    language: 'விருப்ப மொழி',
    topic: 'ஆலோசனை தலைப்பு',
    primaryConcern: 'முக்கிய கவலை',
    maritalStatus: 'திருமண நிலை',
    occupation: 'தொழில்',
    callMode: 'அழைப்பு வகை',
    audioCall: 'ஆடியோ அழைப்பு',
    videoCall: 'வீடியோ அழைப்பு',
    dob: 'பிறந்த தேதி',
    tob: 'பிறந்த நேரம்',
    pob: 'பிறந்த இடம்',
    ageUnit: 'வயது',
    rashi: 'ராசி',
    nakshatra: 'நட்சத்திரம்',
    lagna: 'லக்னம்',
    manglik: 'செவ்வாய் தோஷம்',
    manglikYes: 'மாங்கல்ய/தோஷம் உண்டு',
    manglikNo: 'தோஷம் இல்லை',
    housePrefix: 'பாவம்',
    notSpecified: 'வழங்கப்படவில்லை',
  },
  Gujarati: {
    buttonLabel: 'વિગત',
    modalTitle: 'ભક્ત પ્રોફાઇલ અને કુંડળી',
    modalSubtitle: 'આ પરામર્શ માટે જન્મ અને વૈદિક વિગતો',
    loadingText: 'ભક્તની વિગતો લોડ થઈ રહી છે...',
    sectionPersonal: 'પરામર્શ અને વ્યક્તિગત માહિતી',
    sectionBirth: 'જન્મ વિગતો (જન્મ લગ્ન)',
    sectionKundli: 'વૈદિક કુંડળી સારાંશ',
    sectionPlanets: 'ગ્રહ સ્થિતિ',
    gender: 'લિંગ',
    gotra: 'ગોત્ર',
    language: 'પસંદગીની ભાષા',
    topic: 'પરામર્શ વિષય',
    primaryConcern: 'મુખ્ય ચિંતા',
    maritalStatus: 'વૈવાહિક સ્થિતિ',
    occupation: 'વ્યવસાય',
    callMode: 'સત્ર પ્રકાર',
    audioCall: 'ઓડિયો કૉલ',
    videoCall: 'વિડિયો કૉલ',
    dob: 'જન્મ તારીખ',
    tob: 'જન્મ સમય',
    pob: 'જન્મ સ્થળ',
    ageUnit: 'વર્ષ',
    rashi: 'રાશિ',
    nakshatra: 'નક્ષત્ર',
    lagna: 'લગ્ન',
    manglik: 'માંગલિક સ્થિતિ',
    manglikYes: 'માંગલિક',
    manglikNo: 'બિન-માંગલિક',
    housePrefix: 'ભાવ',
    notSpecified: 'આપેલ નથી',
  },
  Kannada: {
    buttonLabel: 'ವಿವರ',
    modalTitle: 'ಭಕ್ತರ ಪ್ರೊಫೈಲ್ ಮತ್ತು ಕುಂಡಲಿ',
    modalSubtitle: 'ಈ ಸಮಾಲೋಚನೆಗಾಗಿ ಜನ್ಮ ಮತ್ತು ವೈದಿಕ ವಿವರಗಳು',
    loadingText: 'ಭಕ್ತರ ವಿವರಗಳನ್ನು ಲೋಡ್ ಮಾಡಲಾಗುತ್ತಿದೆ...',
    sectionPersonal: 'ಸಮಾಲೋಚನೆ ಮತ್ತು ವೈಯಕ್ತಿಕ ವಿವರ',
    sectionBirth: 'ಜನ್ಮ ವಿವರಗಳು (ಜನ್ಮ ಲಗ್ನ)',
    sectionKundli: 'ವೈದಿಕ ಕುಂಡಲಿ ಸಾರಾಂಶ',
    sectionPlanets: 'ಗ್ರಹ ಸ್ಥಿತಿ',
    gender: 'ಲಿಂಗ',
    gotra: 'ಗೋತ್ರ',
    language: 'ಆದ್ಯತೆಯ ಭಾಷೆ',
    topic: 'ಸಮಾಲೋಚನೆ ವಿಷಯ',
    primaryConcern: 'ಮುಖ್ಯ ಸಮಸ್ಯೆ',
    maritalStatus: 'ವೈವಾಹಿಕ ಸ್ಥಿತಿ',
    occupation: 'ವೃತ್ತಿ',
    callMode: 'ಕರೆ ಪ್ರಕಾರ',
    audioCall: 'ಆಡಿಯೋ ಕರೆ',
    videoCall: 'ವೀಡಿಯೊ ಕರೆ',
    dob: 'ಹುಟ್ಟಿದ ದಿನಾಂಕ',
    tob: 'ಹುಟ್ಟಿದ ಸಮಯ',
    pob: 'ಹುಟ್ಟಿದ ಸ್ಥಳ',
    ageUnit: 'ವರ್ಷ',
    rashi: 'ರಾಶಿ',
    nakshatra: 'ನಕ್ಷತ್ರ',
    lagna: 'ಲಗ್ನ',
    manglik: 'ಮಾಂಗಲ್ಯ ಸ್ಥಿತಿ',
    manglikYes: 'ಮಾಂಗಲ್ಯ ದೋಷ',
    manglikNo: 'ದೋಷವಿಲ್ಲ',
    housePrefix: 'ಭಾವ',
    notSpecified: 'ಒದಗಿಸಿಲ್ಲ',
  },
  Malayalam: {
    buttonLabel: 'വിവരം',
    modalTitle: 'ഭക്തന്റെ പ്രൊഫൈലും ജാതകവും',
    modalSubtitle: 'ഈ കൺസൾട്ടേഷനുള്ള ജനന & വേദ വിവരങ്ങൾ',
    loadingText: 'വിവരങ്ങൾ ലോഡ് ചെയ്യുന്നു...',
    sectionPersonal: 'കൺസൾട്ടേഷനും വ്യക്തിഗത വിവരങ്ങളും',
    sectionBirth: 'ജനന വിവരങ്ങൾ (ജന്മ ലഗ്നം)',
    sectionKundli: 'ജാതക സംഗ്രഹം',
    sectionPlanets: 'ഗ്രഹ നില',
    gender: 'ലിംഗഭേദം',
    gotra: 'ഗോത്രം',
    language: 'ഭാഷ',
    topic: 'വിഷയം',
    primaryConcern: 'പ്രധാന ആശങ്ക',
    maritalStatus: 'വൈവാഹിക നില',
    occupation: 'തൊഴിൽ',
    callMode: 'സെഷൻ രീതി',
    audioCall: 'ഓഡിയോ കോൾ',
    videoCall: 'വീഡിയോ കോൾ',
    dob: 'ജനനത്തീയതി',
    tob: 'ജനന സമയം',
    pob: 'ജനന സ്ഥലം',
    ageUnit: 'വയസ്സ്',
    rashi: 'രാശി',
    nakshatra: 'നക്ഷത്രം',
    lagna: 'ലഗ്നം',
    manglik: 'ചൊവ്വാ ദോഷം',
    manglikYes: 'ദോഷമുണ്ട്',
    manglikNo: 'ദോഷമില്ല',
    housePrefix: 'ഭാവം',
    notSpecified: 'നൽകിയിട്ടില്ല',
  },
  Punjabi: {
    buttonLabel: 'ਵੇਰਵਾ',
    modalTitle: 'ਸ਼ਰਧਾਲੂ ਪ੍ਰੋਫਾਈਲ ਅਤੇ ਕੁੰਡਲੀ',
    modalSubtitle: 'ਇਸ ਸਲਾਹ-ਮਸ਼ਵਰੇ ਲਈ ਜਨਮ ਅਤੇ ਵੈਦਿਕ ਵੇਰਵੇ',
    loadingText: 'ਸ਼ਰਧਾਲੂ ਦੇ ਵੇਰਵੇ ਲੋਡ ਹੋ ਰਹੇ ਹਨ...',
    sectionPersonal: 'ਸਲਾਹ ਅਤੇ ਨਿੱਜੀ ਜਾਣਕਾਰੀ',
    sectionBirth: 'ਜਨਮ ਵੇਰਵੇ (ਜਨਮ ਲਗਨ)',
    sectionKundli: 'ਵੈਦਿਕ ਕੁੰਡਲੀ ਸਾਰ',
    sectionPlanets: 'ਗ੍ਰਹਿ ਸਥਿਤੀ',
    gender: 'ਲਿੰਗ',
    gotra: 'ਗੋਤ',
    language: 'ਪਸੰਦੀਦਾ ਭਾਸ਼ਾ',
    topic: 'ਸਲਾਹ ਵਿਸ਼ਾ',
    primaryConcern: 'ਮੁੱਖ ਚਿੰਤਾ',
    maritalStatus: 'ਵਿਆਹੁਤਾ ਸਥਿਤੀ',
    occupation: 'ਕਿੱਤਾ',
    callMode: 'ਕਾਲ ਕਿਸਮ',
    audioCall: 'ਆਡੀਓ ਕਾਲ',
    videoCall: 'ਵੀਡੀਓ ਕਾਲ',
    dob: 'ਜਨਮ ਮਿਤੀ',
    tob: 'ਜਨਮ ਸਮਾਂ',
    pob: 'ਜਨਮ ਸਥਾਨ',
    ageUnit: 'ਸਾਲ',
    rashi: 'ਰਾਸ਼ੀ',
    nakshatra: 'ਨਕਸ਼ੱਤਰ',
    lagna: 'ਲਗਨ',
    manglik: 'ਮਾਂਗਲਿਕ ਸਥਿਤੀ',
    manglikYes: 'ਮਾਂਗਲਿਕ',
    manglikNo: 'ਗੈਰ-ਮਾਂਗਲਿਕ',
    housePrefix: 'ਭਾਵ',
    notSpecified: 'ਦੱਸਿਆ ਨਹੀਂ ਗਿਆ',
  },
  Odia: {
    buttonLabel: 'ବିବରଣୀ',
    modalTitle: 'ଭକ୍ତ ପ୍ରୋଫାଇଲ୍ ଏବଂ କୁଣ୍ଡଳୀ',
    modalSubtitle: 'ଏହି ପରାମର୍ଶ ପାଇଁ ଜନ୍ମ ଏବଂ ବୈଦିକ ବିବରଣୀ',
    loadingText: 'ଭକ୍ତଙ୍କ ତଥ୍ୟ ଲୋଡ୍ ହେଉଛି...',
    sectionPersonal: 'ପରାମର୍ଶ ଏବଂ ବ୍ୟକ୍ତିଗତ ତଥ୍ୟ',
    sectionBirth: 'ଜନ୍ମ ବିବରଣୀ (ଜନ୍ମ ଲଗ୍ନ)',
    sectionKundli: 'ବୈଦିକ କୁଣ୍ଡଳୀ ସାରାଂଶ',
    sectionPlanets: 'ଗ୍ରହ ଅବସ୍ଥାନ',
    gender: 'ଲିଙ୍ଗ',
    gotra: 'ଗୋତ୍ର',
    language: 'ପସନ୍ଦର ଭାଷା',
    topic: 'ପରାମର୍ଶ ବିଷୟ',
    primaryConcern: 'ମୁଖ୍ୟ ଚିନ୍ତା',
    maritalStatus: 'ବୈବାହିକ ସ୍ଥିତି',
    occupation: 'ବୃତ୍ତି',
    callMode: 'ସେସନ୍ ପ୍ରକାର',
    audioCall: 'ଅଡିଓ କଲ୍',
    videoCall: 'ଭିଡିଓ କଲ୍',
    dob: 'ଜନ୍ମ ତାରିଖ',
    tob: 'ଜନ୍ମ ସମୟ',
    pob: 'ଜନ୍ମ ସ୍ଥାନ',
    ageUnit: 'ବର୍ଷ',
    rashi: 'ରାଶି',
    nakshatra: 'ନକ୍ଷତ୍ର',
    lagna: 'ଲଗ୍ନ',
    manglik: 'ମାଙ୍ଗଳିକ ସ୍ଥିତି',
    manglikYes: 'ମାଙ୍ଗଳିକ',
    manglikNo: 'ଅ-ମାଙ୍ଗଳିକ',
    housePrefix: 'ଭାବ',
    notSpecified: 'ଦିଆଯାଇନାହିଁ',
  },
};

export function getDevoteeModalCopy(lang?: string): DevoteeModalCopy {
  if (!lang) return DEVOTEE_MODAL_COPY.English;
  if (DEVOTEE_MODAL_COPY[lang]) return DEVOTEE_MODAL_COPY[lang];
  const lower = lang.toLowerCase();
  const matchedKey = Object.keys(DEVOTEE_MODAL_COPY).find((key) =>
    lower.includes(key.toLowerCase())
  );
  return matchedKey ? DEVOTEE_MODAL_COPY[matchedKey] : DEVOTEE_MODAL_COPY.English;
}

function computeAgeFromDob(dob?: string): number | null {
  if (!dob || typeof dob !== 'string') return null;
  const cleaned = dob.trim();
  const ddmmyyyy = cleaned.match(/^(\d{1,2})\s*[\/\-]\s*(\d{1,2})\s*[\/\-]\s*(\d{4})$/);
  const yyyymmdd = cleaned.match(/^(\d{4})\s*[\/\-]\s*(\d{1,2})\s*[\/\-]\s*(\d{1,2})$/);

  let day: number;
  let month: number;
  let year: number;

  if (ddmmyyyy) {
    day = parseInt(ddmmyyyy[1], 10);
    month = parseInt(ddmmyyyy[2], 10);
    year = parseInt(ddmmyyyy[3], 10);
  } else if (yyyymmdd) {
    year = parseInt(yyyymmdd[1], 10);
    month = parseInt(yyyymmdd[2], 10);
    day = parseInt(yyyymmdd[3], 10);
  } else {
    return null;
  }

  const now = new Date();
  if (year < 1900 || year > now.getFullYear() || month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  let age = now.getFullYear() - year;
  const monthDiff = now.getMonth() + 1 - month;
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < day)) {
    age -= 1;
  }
  return age >= 0 && age <= 120 ? age : null;
}

function formatBirthPlace(place: any, fallback: string): string {
  if (!place || typeof place !== 'object') return fallback;
  const parts = [place.city, place.district, place.state, place.country]
    .map((p) => (typeof p === 'string' ? p.trim() : ''))
    .filter(Boolean);
  const deduped: string[] = [];
  for (const part of parts) {
    if (!deduped.some((existing) => existing.toLowerCase() === part.toLowerCase())) {
      deduped.push(part);
    }
  }
  return deduped.length > 0 ? deduped.join(', ') : fallback;
}

export default function DevoteeCallDetailsModal({
  visible,
  onClose,
  currentLanguage = 'English',
  devoteeName,
  devoteeAvatar,
  callType,
  ratePerMin,
  sessionTopic,
  devoteeDetails,
  devoteeKundli,
  isLoading = false,
}: DevoteeCallDetailsModalProps): React.JSX.Element | null {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const [avatarFailed, setAvatarFailed] = useState(false);

  const resolvedAvatarUrl = devoteeDetails?.avatarUrl || devoteeAvatar || '';

  useEffect(() => {
    setAvatarFailed(false);
  }, [resolvedAvatarUrl, visible]);

  if (!visible) return null;

  const copy = getDevoteeModalCopy(currentLanguage);
  const displayName = devoteeDetails?.fullName || devoteeName || 'Devotee';
  const avatarSource = !avatarFailed ? resolveRemoteAvatarUrl(resolvedAvatarUrl) : null;

  const dobRaw = devoteeDetails?.dateOfBirth || devoteeKundli?.dateOfBirth || '';
  const age = computeAgeFromDob(dobRaw);
  const dobDisplay = dobRaw
    ? age !== null
      ? `${dobRaw} (${age} ${copy.ageUnit})`
      : dobRaw
    : copy.notSpecified;

  const birthTimeRaw = devoteeDetails?.birthTime || devoteeKundli?.birthTime || '';
  const birthPeriodRaw = devoteeDetails?.birthPeriod || devoteeKundli?.birthPeriod || '';
  const tobDisplay = birthTimeRaw
    ? `${birthTimeRaw}${birthPeriodRaw ? ` ${birthPeriodRaw}` : ''}`
    : copy.notSpecified;

  const pobDisplay = formatBirthPlace(
    devoteeDetails?.birthPlace?.city
      ? devoteeDetails.birthPlace
      : devoteeKundli?.birthPlace || devoteeDetails?.birthPlace,
    copy.notSpecified
  );

  const rashiBase = devoteeDetails?.rashi || devoteeKundli?.rashi || '';
  const rashiDisplay = rashiBase
    ? devoteeKundli?.rashiLord && !rashiBase.includes(devoteeKundli.rashiLord)
      ? `${rashiBase} (${devoteeKundli.rashiLord})`
      : rashiBase
    : copy.notSpecified;

  const nakshatraBase = devoteeDetails?.nakshatra || devoteeKundli?.nakshatra || '';
  const nakshatraDisplay = nakshatraBase
    ? devoteeKundli?.charan
      ? `${nakshatraBase} (Pada ${devoteeKundli.charan})`
      : nakshatraBase
    : copy.notSpecified;

  const lagnaBase = devoteeDetails?.lagna || devoteeKundli?.lagna || '';
  const lagnaDisplay = lagnaBase
    ? devoteeKundli?.lagnaLord && !lagnaBase.includes(devoteeKundli.lagnaLord)
      ? `${lagnaBase} (${devoteeKundli.lagnaLord})`
      : lagnaBase
    : copy.notSpecified;

  const hasExplicitManglik = Boolean(
    devoteeDetails?.manglikStatus || devoteeKundli?.manglik
  );
  const isManglik = Boolean(
    (typeof devoteeDetails?.manglikStatus === 'string' &&
      devoteeDetails.manglikStatus.toLowerCase().includes('manglik') &&
      !devoteeDetails.manglikStatus.toLowerCase().includes('non')) ||
      devoteeKundli?.manglik?.isManglik
  );
  const manglikDisplay = devoteeDetails?.manglikStatus
    ? devoteeDetails.manglikStatus
    : devoteeKundli?.manglik
    ? devoteeKundli.manglik.isManglik
      ? `${copy.manglikYes}${
          devoteeKundli.manglik.percentage ? ` (${devoteeKundli.manglik.percentage}%)` : ''
        }`
      : copy.manglikNo
    : copy.notSpecified;

  const panchangBadges = [
    devoteeKundli?.varna ? `Varna: ${devoteeKundli.varna}` : '',
    devoteeKundli?.gan ? `Gan: ${devoteeKundli.gan}` : '',
    devoteeKundli?.nadi ? `Nadi: ${devoteeKundli.nadi}` : '',
    devoteeKundli?.yoni ? `Yoni: ${devoteeKundli.yoni}` : '',
  ].filter(Boolean);

  const planets = Array.isArray(devoteeKundli?.planets) ? devoteeKundli.planets : [];

  const renderInfoRow = (label: string, value: string, isLast = false, valueColor?: string) => (
    <View style={[styles.infoRow, isLast && styles.infoRowLast]}>
      <Text style={[styles.infoLabel, { fontSize: scaleFont(12.5) }]}>{label}</Text>
      <Text
        style={[
          styles.infoVal,
          { fontSize: scaleFont(12.5) },
          valueColor ? { color: valueColor } : null,
        ]}
      >
        {value}
      </Text>
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <TouchableOpacity style={StyleSheet.absoluteFill} activeOpacity={1} onPress={onClose} />
        <View
          style={[
            styles.card,
            {
              maxHeight: '84%',
              borderTopLeftRadius: scaleWidth(22),
              borderTopRightRadius: scaleWidth(22),
              paddingBottom: Math.max(insets.bottom, scaleHeight(16)),
            },
          ]}
        >
          {/* Header */}
          <View
            style={[
              styles.header,
              { paddingHorizontal: scaleWidth(16), paddingVertical: scaleHeight(14) },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { fontSize: scaleFont(16.5) }]}>{copy.modalTitle}</Text>
              <Text style={[styles.subtitle, { fontSize: scaleFont(11) }]}>
                {copy.modalSubtitle}
              </Text>
            </View>
            <TouchableOpacity
              onPress={onClose}
              style={styles.closeBtn}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              accessibilityLabel="Close devotee details"
            >
              <Ionicons name="close" size={scaleFont(22)} color="#64748B" />
            </TouchableOpacity>
          </View>

          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ padding: scaleWidth(16) }}
          >
            {/* Devotee Summary Banner */}
            <View
              style={[
                styles.banner,
                {
                  borderRadius: scaleWidth(14),
                  padding: scaleWidth(14),
                  marginBottom: scaleHeight(14),
                },
              ]}
            >
              <View
                style={[
                  styles.avatarBox,
                  {
                    width: scaleWidth(54),
                    height: scaleWidth(54),
                    borderRadius: scaleWidth(27),
                  },
                ]}
              >
                {avatarSource ? (
                  <Image
                    source={avatarSource}
                    onError={() => setAvatarFailed(true)}
                    style={{ width: '100%', height: '100%' }}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={[styles.avatarInitial, { fontSize: scaleFont(21) }]}>
                    {displayName.trim().charAt(0).toUpperCase() || 'D'}
                  </Text>
                )}
              </View>

              <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
                <Text style={[styles.bannerName, { fontSize: scaleFont(16) }]} numberOfLines={1}>
                  {displayName}
                </Text>
                <Text style={[styles.bannerMeta, { fontSize: scaleFont(12) }]} numberOfLines={2}>
                  {devoteeDetails?.gender || copy.notSpecified}
                  {age !== null ? ` • ${age} ${copy.ageUnit}` : ''}
                  {devoteeDetails?.gotra ? ` • ${copy.gotra}: ${devoteeDetails.gotra}` : ''}
                </Text>
                {Boolean(devoteeDetails?.preferredLanguage) && (
                  <View
                    style={[
                      styles.langPill,
                      {
                        marginTop: scaleHeight(5),
                        paddingHorizontal: scaleWidth(8),
                        paddingVertical: scaleHeight(2),
                        borderRadius: scaleWidth(10),
                      },
                    ]}
                  >
                    <Ionicons
                      name="language-outline"
                      size={scaleFont(11)}
                      color="#800000"
                      style={{ marginRight: 4 }}
                    />
                    <Text style={[styles.langPillText, { fontSize: scaleFont(10.5) }]}>
                      {devoteeDetails.preferredLanguage}
                    </Text>
                  </View>
                )}
              </View>
            </View>

            {isLoading && !devoteeDetails && !devoteeKundli ? (
              <View style={{ paddingVertical: scaleHeight(24), alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#800000" />
                <Text style={[styles.loadingText, { fontSize: scaleFont(12.5) }]}>
                  {copy.loadingText}
                </Text>
              </View>
            ) : (
              <>
                {/* Birth Details */}
                <Text
                  style={[
                    styles.sectionTitle,
                    { fontSize: scaleFont(13.5), marginBottom: scaleHeight(8) },
                  ]}
                >
                  {copy.sectionBirth}
                </Text>
                <View
                  style={[
                    styles.cardSection,
                    {
                      borderRadius: scaleWidth(12),
                      paddingHorizontal: scaleWidth(12),
                      paddingVertical: scaleHeight(4),
                      marginBottom: scaleHeight(14),
                    },
                  ]}
                >
                  {renderInfoRow(copy.dob, dobDisplay)}
                  {renderInfoRow(copy.tob, tobDisplay)}
                  {renderInfoRow(copy.pob, pobDisplay, true)}
                </View>

                {/* Vedic Chart Summary */}
                <Text
                  style={[
                    styles.sectionTitle,
                    { fontSize: scaleFont(13.5), marginBottom: scaleHeight(8) },
                  ]}
                >
                  {copy.sectionKundli}
                </Text>
                <View
                  style={[
                    styles.cardSection,
                    {
                      borderRadius: scaleWidth(12),
                      paddingHorizontal: scaleWidth(12),
                      paddingVertical: scaleHeight(4),
                      marginBottom: scaleHeight(14),
                    },
                  ]}
                >
                  {renderInfoRow(copy.rashi, rashiDisplay)}
                  {renderInfoRow(copy.nakshatra, nakshatraDisplay)}
                  {renderInfoRow(copy.lagna, lagnaDisplay)}
                  {renderInfoRow(
                    copy.manglik,
                    manglikDisplay,
                    panchangBadges.length === 0,
                    hasExplicitManglik ? (isManglik ? '#D97706' : '#15803D') : undefined
                  )}

                  {panchangBadges.length > 0 && (
                    <View
                      style={{
                        flexDirection: 'row',
                        flexWrap: 'wrap',
                        gap: scaleWidth(6),
                        paddingVertical: scaleHeight(10),
                      }}
                    >
                      {panchangBadges.map((badge) => (
                        <View
                          key={badge}
                          style={[
                            styles.attributeChip,
                            {
                              paddingHorizontal: scaleWidth(8),
                              paddingVertical: scaleHeight(4),
                              borderRadius: scaleWidth(8),
                            },
                          ]}
                        >
                          <Text style={[styles.attributeChipText, { fontSize: scaleFont(11) }]}>
                            {badge}
                          </Text>
                        </View>
                      ))}
                    </View>
                  )}
                </View>

                {/* Planetary Placements when Kundli is available */}
                {planets.length > 0 && (
                  <>
                    <Text
                      style={[
                        styles.sectionTitle,
                        { fontSize: scaleFont(13.5), marginBottom: scaleHeight(8) },
                      ]}
                    >
                      {copy.sectionPlanets}
                    </Text>
                    <View
                      style={[
                        styles.cardSection,
                        {
                          borderRadius: scaleWidth(12),
                          paddingHorizontal: scaleWidth(12),
                          paddingVertical: scaleHeight(6),
                          marginBottom: scaleHeight(14),
                        },
                      ]}
                    >
                      {planets.map((planet: any, idx: number) => {
                        const planetTitle = `${planet.name || ''}${
                          planet.isRetrograde ? ' (R)' : ''
                        }`;
                        const planetVal = [
                          planet.sign || '',
                          planet.house ? `${copy.housePrefix} ${planet.house}` : '',
                        ]
                          .filter(Boolean)
                          .join(' • ');
                        return (
                          <View
                            key={`${planet.name || 'p'}_${idx}`}
                            style={[
                              styles.infoRow,
                              idx === planets.length - 1 && styles.infoRowLast,
                            ]}
                          >
                            <Text style={[styles.infoLabel, { fontSize: scaleFont(12) }]}>
                              {planetTitle}
                            </Text>
                            <Text style={[styles.infoVal, { fontSize: scaleFont(12) }]}>
                              {planetVal || copy.notSpecified}
                            </Text>
                          </View>
                        );
                      })}
                    </View>
                  </>
                )}

                {/* Consultation & Personal Context */}
                <Text
                  style={[
                    styles.sectionTitle,
                    { fontSize: scaleFont(13.5), marginBottom: scaleHeight(8) },
                  ]}
                >
                  {copy.sectionPersonal}
                </Text>
                <View
                  style={[
                    styles.cardSection,
                    {
                      borderRadius: scaleWidth(12),
                      paddingHorizontal: scaleWidth(12),
                      paddingVertical: scaleHeight(4),
                    },
                  ]}
                >
                  {renderInfoRow(
                    copy.primaryConcern,
                    devoteeDetails?.primaryConcern || sessionTopic || copy.notSpecified
                  )}
                  {Boolean(sessionTopic && devoteeDetails?.primaryConcern && sessionTopic !== devoteeDetails.primaryConcern) &&
                    renderInfoRow(copy.topic, sessionTopic!)}
                  {renderInfoRow(copy.gotra, devoteeDetails?.gotra || copy.notSpecified)}
                  {renderInfoRow(
                    copy.language,
                    devoteeDetails?.preferredLanguage || copy.notSpecified
                  )}
                  {renderInfoRow(
                    copy.maritalStatus,
                    devoteeDetails?.maritalStatus || copy.notSpecified
                  )}
                  {renderInfoRow(copy.occupation, devoteeDetails?.occupation || copy.notSpecified)}
                  {renderInfoRow(
                    copy.callMode,
                    `${callType === 'video' ? copy.videoCall : copy.audioCall} • ₹${ratePerMin}/min`,
                    true,
                    '#800000'
                  )}
                </View>
              </>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.62)',
    justifyContent: 'flex-end',
  },
  card: {
    backgroundColor: '#FAF8F5',
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.28)',
    backgroundColor: '#FFFFFF',
  },
  title: {
    fontFamily: typography.serifBold,
    color: '#800000',
    fontWeight: '700',
  },
  subtitle: {
    fontFamily: typography.sansMedium,
    color: '#64748B',
    marginTop: 2,
  },
  closeBtn: {
    padding: 4,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  avatarBox: {
    backgroundColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarInitial: {
    fontFamily: typography.serifBold,
    color: '#800000',
    fontWeight: '700',
  },
  bannerName: {
    fontFamily: typography.serifBold,
    color: '#1E293B',
    fontWeight: '700',
  },
  bannerMeta: {
    fontFamily: typography.sansMedium,
    color: '#64748B',
    marginTop: 2,
  },
  langPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
  },
  langPillText: {
    fontFamily: typography.sansMedium,
    color: '#800000',
  },
  loadingText: {
    fontFamily: typography.sansMedium,
    color: '#64748B',
    marginTop: 8,
  },
  sectionTitle: {
    fontFamily: typography.serifSemiBold,
    color: '#800000',
    fontWeight: '700',
  },
  cardSection: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 9,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
    gap: 12,
  },
  infoRowLast: {
    borderBottomWidth: 0,
  },
  infoLabel: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
    flexShrink: 0,
  },
  infoVal: {
    fontFamily: typography.sansMedium,
    color: '#1E293B',
    fontWeight: '600',
    flex: 1,
    textAlign: 'right',
  },
  attributeChip: {
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  attributeChipText: {
    fontFamily: typography.sansMedium,
    color: '#78350F',
  },
});

