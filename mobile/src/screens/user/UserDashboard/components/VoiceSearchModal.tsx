import React, { useEffect, useRef, useState, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  TouchableWithoutFeedback,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { useResponsive } from '../../../../theme/useResponsive';
import {
  isNativeSpeechSupported,
  isNativeRecognitionAvailable,
  requestSpeechPermissions,
  openSpeechPermissionSettings,
  getRecognitionCandidates,
  ensureNativeSpeechInactive,
  startNativeSpeech,
  stopNativeSpeech,
  abortNativeSpeech,
  subscribeSpeechEvents,
  SpeechStartCandidate,
} from '../../../../services/safeSpeechRecognition';

interface VoiceSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectQuery: (query: string) => void;
  currentLanguage?: string;
}

type MicState =
  | 'idle'
  | 'starting'
  | 'listening'
  | 'searching'
  | 'permission_denied'
  | 'error'
  | 'unavailable';

// BCP 47 Language mapping for speech recognition engine
const getSpeechLanguageCode = (lang?: string): string => {
  if (!lang) return 'en-IN';
  if (lang.includes('Hindi') || lang.includes('हिन्दी')) return 'hi-IN';
  if (lang.includes('Bengali') || lang.includes('বাংলা')) return 'bn-IN';
  if (lang.includes('Telugu') || lang.includes('తెలుగు')) return 'te-IN';
  if (lang.includes('Marathi') || lang.includes('मराठी')) return 'mr-IN';
  if (lang.includes('Tamil') || lang.includes('தமிழ்')) return 'ta-IN';
  if (lang.includes('Gujarati') || lang.includes('ગુજરાતી')) return 'gu-IN';
  if (lang.includes('Kannada') || lang.includes('ಕನ್ನಡ')) return 'kn-IN';
  if (lang.includes('Malayalam') || lang.includes('മലയാളം')) return 'ml-IN';
  if (lang.includes('Punjabi') || lang.includes('ਪੰਜਾਬੀ')) return 'pa-IN';
  if (lang.includes('Odia') || lang.includes('ଓଡ଼ିଆ')) return 'or-IN';
  return 'en-IN';
};

interface VoiceModalStrings {
  listening: string;
  startingMic: string;
  speakNow: string;
  tapToStop: string;
  tapToSpeak: string;
  searchingFor: string;
  expoGoNotice: string;
  noSpeechRetry: string;
  permissionDenied: string;
  allowMic: string;
  openSettings: string;
  networkError: string;
  serviceUnavailable: string;
  hintExamples: string[];
}

const VOICE_I18N: Record<string, VoiceModalStrings> = {
  English: {
    listening: 'Listening...',
    startingMic: 'Starting microphone...',
    speakNow: 'Speak clearly into your microphone',
    tapToStop: 'Tap mic when finished',
    tapToSpeak: 'Tap mic to start speaking',
    searchingFor: 'Searching for:',
    expoGoNotice: 'Voice recognition works in the installed app build. Tap any topic below:',
    noSpeechRetry: "Didn't catch that. Tap mic to try again.",
    permissionDenied: 'Microphone permission is required for voice search.',
    allowMic: 'Allow Microphone',
    openSettings: 'Open Settings',
    networkError: 'Check your internet connection or tap a topic below.',
    serviceUnavailable: 'Speech service is unavailable right now. Tap a topic below:',
    hintExamples: ['Ganesh Puja', 'Rudraksha Mala', 'Mesh Rashifal', 'Navgrah Shanti'],
  },
  'हिन्दी (Hindi)': {
    listening: 'सुन रहे हैं...',
    startingMic: 'माइक चालू हो रहा है...',
    speakNow: 'कृपया साफ़ आवाज़ में बोलें',
    tapToStop: 'समाप्त करने के लिए माइक दबाएं',
    tapToSpeak: 'बोलने के लिए माइक दबाएं',
    searchingFor: 'खोज रहे हैं:',
    expoGoNotice: 'वॉयस खोज इंस्टॉल्ड ऐप बिल्ड में काम करती है। नीचे कोई विषय चुनें:',
    noSpeechRetry: 'आवाज़ स्पष्ट नहीं थी। फिर से प्रयास करने के लिए माइक दबाएं।',
    permissionDenied: 'वॉयस खोज के लिए माइक्रोफ़ोन की अनुमति आवश्यक है।',
    allowMic: 'माइक की अनुमति दें',
    openSettings: 'सेटिंग्स खोलें',
    networkError: 'अपना इंटरनेट कनेक्शन जांचें या नीचे विषय चुनें।',
    serviceUnavailable: 'स्पीच सेवा अभी उपलब्ध नहीं है। नीचे विषय चुनें:',
    hintExamples: ['गणेश पूजा', 'रुद्राक्ष माला', 'मेष राशिफल', 'नवग्रह शांति'],
  },
  'বাংলা (Bengali)': {
    listening: 'শুনছি...',
    startingMic: 'মাইক চালু হচ্ছে...',
    speakNow: 'স্পষ্টভাবে কথা বলুন',
    tapToStop: 'থামতে মাইকে ট্যাপ করুন',
    tapToSpeak: 'বলতে মাইকে ট্যাপ করুন',
    searchingFor: 'অনুসন্ধান করা হচ্ছে:',
    expoGoNotice: 'ইনস্টল করা অ্যাপ বিল্ডে ভয়েস সার্চ সক্রিয়। নীচে ট্যাপ করুন:',
    noSpeechRetry: 'শোনা যায়নি। আবার চেষ্টা করতে মাইকে ট্যাপ করুন।',
    permissionDenied: 'ভয়েস সার্চের জন্য মাইক্রোফোনের অনুমতি প্রয়োজন।',
    allowMic: 'মাইক অনুমতি দিন',
    openSettings: 'সেটিংস খুলুন',
    networkError: 'ইন্টারনেট সংযোগ পরীক্ষা করুন বা নীচে থেকে বেছে নিন।',
    serviceUnavailable: 'স্পিচ পরিষেবা উপলব্ধ নয়। নীচে থেকে বেছে নিন:',
    hintExamples: ['গণেশ পূজা', 'রুদ্রাক্ষ মালা', 'মেষ রাশিফল', 'নবগ্রহ শান্তি'],
  },
  'తెలుగు (Telugu)': {
    listening: 'వింటున్నాము...',
    startingMic: 'మైక్ ప్రారంభమవుతోంది...',
    speakNow: 'స్పష్టంగా మాట్లాడండి',
    tapToStop: 'ముగించడానికి మైక్‌పై నొక్కండి',
    tapToSpeak: 'మాట్లాడటానికి మైక్‌పై నొక్కండి',
    searchingFor: 'శోధిస్తోంది:',
    expoGoNotice: 'ఇన్‌స్టాల్ చేసిన యాప్‌లో వాయిస్ శోధన పనిచేస్తుంది. క్రింద ఎంచుకోండి:',
    noSpeechRetry: 'వినబడలేదు. మళ్ళీ ప్రయత్నించడానికి మైక్ నొక్కండి.',
    permissionDenied: 'వాయిస్ శోధన కోసం మైక్రోఫోన్ అనుమతి అవసరం.',
    allowMic: 'మైక్ అనుమతి ఇవ్వండి',
    openSettings: 'సెట్టింగ్‌లు తెరవండి',
    networkError: 'ఇంటర్నెట్ కనెక్షన్ తనిఖీ చేయండి లేదా క్రింద ఎంచుకోండి.',
    serviceUnavailable: 'స్పీచ్ సేవ అందుబాటులో లేదు. క్రింద ఎంచుకోండి:',
    hintExamples: ['గణేష్ పూజ', 'రుద్రాక్ష మాల', 'మేష రాశిఫలాలు', 'నవగ్రహ శాంతి'],
  },
  'मराठी (Marathi)': {
    listening: 'ऐकत आहोत...',
    startingMic: 'माइक सुरू होत आहे...',
    speakNow: 'कृपया स्पष्ट आवाजात बोला',
    tapToStop: 'थांबवण्यासाठी माइक दाबा',
    tapToSpeak: 'बोलण्यासाठी माइक दाबा',
    searchingFor: 'शोधत आहे:',
    expoGoNotice: 'इंस्टॉल केलेल्या अॅप बिल्डमध्ये व्हॉइस शोध सक्रिय आहे. खाली निवडा:',
    noSpeechRetry: 'आवाज ऐकू आला नाही. पुन्हा प्रयत्न करण्यासाठी माइक दाबा.',
    permissionDenied: 'व्हॉइस शोधासाठी मायक्रोफोनची परवानगी आवश्यक आहे.',
    allowMic: 'माइक परवानगी द्या',
    openSettings: 'सेटिंग्ज उघडा',
    networkError: 'इंटरनेट कनेक्शन तपासा किंवा खालील विषय निवडा.',
    serviceUnavailable: 'स्पीच सेवा उपलब्ध नाही. खालील विषय निवडा:',
    hintExamples: ['गणेश पूजा', 'रुद्राक्ष माळ', 'मेष राशीभविष्य', 'नवग्रह शांती'],
  },
  'தமிழ் (Tamil)': {
    listening: 'கேட்கிறது...',
    startingMic: 'மைக் தொடங்குகிறது...',
    speakNow: 'தெளிவாகப் பேசுங்கள்',
    tapToStop: 'நிறுத்த மைக்கை தட்டவும்',
    tapToSpeak: 'பேச மைக்கை தட்டவும்',
    searchingFor: 'தேடுகிறது:',
    expoGoNotice: 'நிறுவப்பட்ட ஆப் பதிப்பில் குரல் தேடல் செயல்படும். கீழே தேர்ந்தெடுக்கவும்:',
    noSpeechRetry: 'குரல் கேட்கவில்லை. மீண்டும் முயற்சிக்க மைக்கை தட்டவும்.',
    permissionDenied: 'குரல் தேடலுக்கு மைக்ரோஃபோன் அனுமதி தேவை.',
    allowMic: 'மைக் அனுமதி வழங்கவும்',
    openSettings: 'அமைப்புகளைத் திற',
    networkError: 'இணைய இணைப்பைச் சரிபார்க்கவும் அல்லது கீழே தேர்ந்தெடுக்கவும்.',
    serviceUnavailable: 'பேச்சு சேவை கிடைக்கவில்லை. கீழே தேர்ந்தெடுக்கவும்:',
    hintExamples: ['விநாயகர் பூஜை', 'ருத்ராட்ச மாலை', 'மேஷ ராசி பலன்', 'நவகிரக சாந்தி'],
  },
  'ગુજરાતી (Gujarati)': {
    listening: 'સાંભળી રહ્યા છીએ...',
    startingMic: 'માઇક શરૂ થઈ રહ્યું છે...',
    speakNow: 'કૃપા કરીને સ્પષ્ટ રીતે બોલો',
    tapToStop: 'બંધ કરવા માઇક પર ટેપ કરો',
    tapToSpeak: 'બોલવા માટે માઇક દબાવો',
    searchingFor: 'શોધી રહ્યું છે:',
    expoGoNotice: 'ઇન્સ્ટોલ કરેલ એપ બિલ્ડમાં વૉઇસ સક્રિય છે. નીચે ક્લિક કરો:',
    noSpeechRetry: 'અવાજ સંભળાયો નહીં. ફરી પ્રયાસ કરવા માઇક દબાવો.',
    permissionDenied: 'વૉઇસ સર્ચ માટે માઇક્રોફોન પરવાનગી જરૂરી છે.',
    allowMic: 'માઇક પરવાનગી આપો',
    openSettings: 'સેટિંગ્સ ખોલો',
    networkError: 'ઇન્ટરનેટ કનેક્શન તપાસો અથવા નીચેથી વિષય પસંદ કરો.',
    serviceUnavailable: 'સ્પીચ સેવા ઉપલબ્ધ નથી. નીચેથી વિષય પસંદ કરો:',
    hintExamples: ['ગણેશ પૂજા', 'રુદ્રાક્ષ માળા', 'મેષ રાશિફળ', 'નવગ્રહ શાંતિ'],
  },
  'ಕನ್ನಡ (Kannada)': {
    listening: 'ಆಲಿಸುತ್ತಿದ್ದೇವೆ...',
    startingMic: 'ಮೈಕ್ ಪ್ರಾರಂಭವಾಗುತ್ತಿದೆ...',
    speakNow: 'ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ',
    tapToStop: 'ನಿಲ್ಲಿಸಲು ಮೈಕ್ ಮೇಲೆ ಸ್ಪರ್ಶಿಸಿ',
    tapToSpeak: 'ಮಾತನಾಡಲು ಮೈಕ್ ಒತ್ತಿರಿ',
    searchingFor: 'ಹುಡುಕಲಾಗುತ್ತಿದೆ:',
    expoGoNotice: 'ಇನ್‌ಸ್ಟಾಲ್ ಮಾಡಿದ ಆ್ಯಪ್‌ನಲ್ಲಿ ಧ್ವನಿ ಹುಡುಕಾಟ ಸಕ್ರಿಯವಾಗಿದೆ. ಕೆಳಗೆ ಆಯ್ಕೆಮಾಡಿ:',
    noSpeechRetry: 'ಧ್ವನಿ ಕೇಳಿಸಲಿಲ್ಲ. ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಲು ಮೈಕ್ ಒತ್ತಿರಿ.',
    permissionDenied: 'ಧ್ವನಿ ಹುಡುಕಾಟಕ್ಕೆ ಮೈಕ್ರೋಫೋನ್ ಅನುಮತಿ ಅಗತ್ಯವಿದೆ.',
    allowMic: 'ಮೈಕ್ ಅನುಮತಿ ನೀಡಿ',
    openSettings: 'ಸೆಟ್ಟಿಂಗ್‌ಗಳನ್ನು ತೆರೆಯಿರಿ',
    networkError: 'ಇಂಟರ್ನೆಟ್ ಸಂಪರ್ಕ ಪರಿಶೀಲಿಸಿ ಅಥವಾ ಕೆಳಗೆ ಆಯ್ಕೆಮಾಡಿ.',
    serviceUnavailable: 'ಧ್ವನಿ ಸೇವೆ ಲಭ್ಯವಿಲ್ಲ. ಕೆಳಗೆ ಆಯ್ಕೆಮಾಡಿ:',
    hintExamples: ['ಗಣೇಶ ಪೂಜೆ', 'ರುದ್ರಾಕ್ಷಿ ಮಾಲೆ', 'ಮೇಷ ರಾಶಿ ಭವಿಷ್ಯ', 'ನವಗ್ರಹ ಶಾಂತಿ'],
  },
  'മലയാളം (Malayalam)': {
    listening: 'കേൾക്കുന്നു...',
    startingMic: 'മൈക്ക് ആരംഭിക്കുന്നു...',
    speakNow: 'വ്യക്തമായി സംസാരിക്കുക',
    tapToStop: 'നിർത്താൻ മൈക്കിൽ അമർത്തുക',
    tapToSpeak: 'സംസാരിക്കാൻ മൈക്കിൽ അമർത്തുക',
    searchingFor: 'തിരയുന്നു:',
    expoGoNotice: 'ഇൻസ്റ്റാൾ ചെയ്ത ആപ്പിൽ വോയ്‌സ് തിരയൽ ലഭ്യമാണ്. താഴെ തിരഞ്ഞെടുക്കുക:',
    noSpeechRetry: 'ശബ്ദം കേട്ടില്ല. വീണ്ടും ശ്രമിക്കാൻ മൈക്കിൽ അമർത്തുക.',
    permissionDenied: 'വോയ്‌സ് തിരയലിന് മൈക്രോഫോൺ അനുമതി ആവശ്യമാണ്.',
    allowMic: 'അനുമതി നൽകുക',
    openSettings: 'സെറ്റിംഗ്സ് തുറക്കുക',
    networkError: 'ഇന്റർനെറ്റ് പരിശോധിക്കുക അല്ലെങ്കിൽ താഴെ നിന്ന് തിരഞ്ഞെടുക്കുക.',
    serviceUnavailable: 'സ്പീച്ച് സേവനം ലഭ്യമല്ല. താഴെ നിന്ന് തിരഞ്ഞെടുക്കുക:',
    hintExamples: ['ഗണേശ പൂജ', 'രുദ്രാക്ഷ മാല', 'മേടം രാശിഫലം', 'നവഗ്രഹ ശാന്തി'],
  },
  'ਪੰਜਾਬੀ (Punjabi)': {
    listening: 'ਸੁਣ ਰਹੇ ਹਾਂ...',
    startingMic: 'ਮਾਈਕ ਸ਼ੁਰੂ ਹੋ ਰਿਹਾ ਹੈ...',
    speakNow: 'ਕਿਰਪਾ ਕਰਕੇ ਸਾਫ਼ ਬੋਲੋ',
    tapToStop: 'ਰੋਕਣ ਲਈ ਮਾਈਕ ਦਬਾਓ',
    tapToSpeak: 'ਬੋਲਣ ਲਈ ਮਾਈਕ ਦਬਾਓ',
    searchingFor: 'ਖੋਜ ਕਰ ਰਹੇ ਹਾਂ:',
    expoGoNotice: 'ਇੰਸਟਾਲ ਐਪ ਬਿਲਡ ਵਿੱਚ ਵੌਇਸ ਖੋਜ ਸਰਗਰਮ ਹੈ। ਹੇਠਾਂ ਚੁਣੋ:',
    noSpeechRetry: 'ਆਵਾਜ਼ ਸੁਣਾਈ ਨਹੀਂ ਦਿੱਤੀ। ਦੁਬਾਰਾ ਕੋਸ਼ਿਸ਼ ਕਰਨ ਲਈ ਮਾਈਕ ਦਬਾਓ।',
    permissionDenied: 'ਵੌਇਸ ਖੋਜ ਲਈ ਮਾਈਕ੍ਰੋਫ਼ੋਨ ਦੀ ਇਜਾਜ਼ਤ ਲੋੜੀਂਦੀ ਹੈ।',
    allowMic: 'ਮਾਈਕ ਇਜਾਜ਼ਤ ਦਿਓ',
    openSettings: 'ਸੈਟਿੰਗਜ਼ ਖੋਲ੍ਹੋ',
    networkError: 'ਇੰਟਰਨੈੱਟ ਕਨੈਕਸ਼ਨ ਜਾਂਚੋ ਜਾਂ ਹੇਠਾਂ ਤੋਂ ਵਿਸ਼ਾ ਚੁਣੋ।',
    serviceUnavailable: 'ਸਪੀਚ ਸੇਵਾ ਉਪਲਬਧ ਨਹੀਂ ਹੈ। ਹੇਠਾਂ ਤੋਂ ਵਿਸ਼ਾ ਚੁਣੋ:',
    hintExamples: ['ਗਣੇਸ਼ ਪੂਜਾ', 'ਰੁਦਰਾਕਸ਼ ਮਾਲਾ', 'ਮੇਖ ਰਾਸ਼ੀਫਲ', 'ਨਵਗ੍ਰਹਿ ਸ਼ਾਂਤੀ'],
  },
  'ଓଡ଼ିଆ (Odia)': {
    listening: 'ଶୁଣୁଛୁ...',
    startingMic: 'ମାଇକ୍ ଆରମ୍ଭ ହେଉଛି...',
    speakNow: 'ଦୟାକରି ସ୍ପଷ୍ଟ ଭାବରେ କୁହନ୍ତୁ',
    tapToStop: 'ବନ୍ଦ କରିବାକୁ ମାଇକ୍ ଦବାନ୍ତୁ',
    tapToSpeak: 'କହିବାକୁ ମାଇକ୍ ଦବାନ୍ତୁ',
    searchingFor: 'ସନ୍ଧାନ କରାଯାଉଛି:',
    expoGoNotice: 'ଇନଷ୍ଟଲ୍ ହୋଇଥିବା ଆପ୍‌ରେ ଭଏସ୍ ସର୍ଚ୍ଚ ଉପଲବ୍ଧ। ତଳେ ଚୟନ କରନ୍ତୁ:',
    noSpeechRetry: 'ଶବ୍ଦ ଶୁଣାଗଲା ନାହିଁ। ପୁଣି ଚେଷ୍ଟା କରିବାକୁ ମାଇକ୍ ଦବାନ୍ତୁ।',
    permissionDenied: 'ଭଏସ୍ ସନ୍ଧାନ ପାଇଁ ମାଇକ୍ରୋଫୋନ୍ ଅନୁମତି ଆବଶ୍ୟକ।',
    allowMic: 'ମାଇକ୍ ଅନୁମତି ଦିଅନ୍ତୁ',
    openSettings: 'ସେଟିଂସ୍ ଖୋଲନ୍ତୁ',
    networkError: 'ଇଣ୍ଟରനെଟ୍ ଯାଞ୍ଚ କରନ୍ତୁ କିମ୍ବା ତଳୁ ବିଷୟ ବାଛନ୍ତୁ।',
    serviceUnavailable: 'ସ୍ପିଚ୍ ସେବା ଉପଲବ୍ଧ ନାହିଁ। ତଳୁ ବିଷୟ ବାଛନ୍ତୁ:',
    hintExamples: ['ଗଣେଶ ପୂଜା', 'ରୁଦ୍ରାକ୍ଷ ମାଳା', 'ମେଷ ରାଶିଫଳ', 'ନବଗ੍ਰହ ଶାନ୍ତି'],
  },
};

const getVoiceStrings = (lang?: string): VoiceModalStrings => {
  if (!lang) return VOICE_I18N.English;
  if (VOICE_I18N[lang]) return VOICE_I18N[lang];
  const lower = lang.toLowerCase();
  for (const [key, value] of Object.entries(VOICE_I18N)) {
    if (lower.includes(key.toLowerCase()) || key.toLowerCase().includes(lower)) {
      return value;
    }
  }
  return VOICE_I18N.English;
};

const RECOVERABLE_NATIVE_ERRORS = new Set([
  'language-not-supported',
  'client',
  'service-not-allowed',
  'busy',
  'audio-capture',
]);

export default function VoiceSearchModal({
  visible,
  onClose,
  onSelectQuery,
  currentLanguage = 'English',
}: VoiceSearchModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();
  const strings = getVoiceStrings(currentLanguage);

  const [transcript, setTranscript] = useState<string>('');
  const [micState, setMicState] = useState<MicState>('idle');
  const [statusHint, setStatusHint] = useState<string>('');
  const [canAskMicAgain, setCanAskMicAgain] = useState<boolean>(true);

  const isListening = micState === 'listening';
  const isStarting = micState === 'starting';
  const isSearching = micState === 'searching';

  // Keep parent callbacks & props in refs so parent re-renders never abort/restart speech recognition
  const visibleRef = useRef<boolean>(visible);
  const onCloseRef = useRef(onClose);
  const onSelectQueryRef = useRef(onSelectQuery);
  const currentLanguageRef = useRef(currentLanguage);
  const stringsRef = useRef(strings);
  const micStateRef = useRef<MicState>(micState);

  visibleRef.current = visible;
  onCloseRef.current = onClose;
  onSelectQueryRef.current = onSelectQuery;
  currentLanguageRef.current = currentLanguage;
  stringsRef.current = strings;
  micStateRef.current = micState;

  const transcriptRef = useRef<string>('');
  const webRecognitionRef = useRef<any>(null);
  const autoSearchTimerRef = useRef<any>(null);
  const startWatchdogRef = useRef<any>(null);
  const retryTimerRef = useRef<any>(null);
  const unsubscribeRef = useRef<(() => void) | null>(null);

  const sessionRunIdRef = useRef<number>(0);
  const isExecutingRef = useRef<boolean>(false);
  const intentionalStopRef = useRef<boolean>(false);
  const retryPendingRef = useRef<boolean>(false);
  const hasHeardSpeechRef = useRef<boolean>(false);
  const attemptsRef = useRef<SpeechStartCandidate[]>([]);
  const attemptIndexRef = useRef<number>(0);

  // Animations
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ringAnim = useRef(new Animated.Value(0.8)).current;
  const ringAnim2 = useRef(new Animated.Value(0.9)).current;
  const bar1Anim = useRef(new Animated.Value(0.25)).current;
  const bar2Anim = useRef(new Animated.Value(0.25)).current;
  const bar3Anim = useRef(new Animated.Value(0.25)).current;
  const bar4Anim = useRef(new Animated.Value(0.25)).current;

  const clearTimers = useCallback(() => {
    if (autoSearchTimerRef.current) {
      clearTimeout(autoSearchTimerRef.current);
      autoSearchTimerRef.current = null;
    }
    if (startWatchdogRef.current) {
      clearTimeout(startWatchdogRef.current);
      startWatchdogRef.current = null;
    }
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const teardownRecognizers = useCallback(() => {
    intentionalStopRef.current = true;
    retryPendingRef.current = false;
    clearTimers();

    if (unsubscribeRef.current) {
      try {
        unsubscribeRef.current();
      } catch {}
      unsubscribeRef.current = null;
    }

    abortNativeSpeech();

    if (webRecognitionRef.current) {
      try {
        webRecognitionRef.current.abort();
      } catch {}
      webRecognitionRef.current = null;
    }
  }, [clearTimers]);

  const executeSearch = useCallback(
    (queryToSearch: string) => {
      const clean = queryToSearch.trim();
      if (!clean || isExecutingRef.current) return;
      isExecutingRef.current = true;
      sessionRunIdRef.current += 1;

      setMicState('searching');
      teardownRecognizers();

      setTimeout(() => {
        onSelectQueryRef.current(clean);
        onCloseRef.current();
        setMicState('idle');
        isExecutingRef.current = false;
      }, 280);
    },
    [teardownRecognizers]
  );

  const launchNativeAttempt = useCallback((runId: number, idx: number) => {
    if (sessionRunIdRef.current !== runId || !visibleRef.current || isExecutingRef.current) {
      return;
    }
    const candidate = attemptsRef.current[idx];
    if (!candidate) {
      setMicState('error');
      setStatusHint(stringsRef.current.serviceUnavailable);
      return;
    }

    attemptIndexRef.current = idx;
    retryPendingRef.current = false;

    if (startWatchdogRef.current) {
      clearTimeout(startWatchdogRef.current);
    }

    startWatchdogRef.current = setTimeout(() => {
      if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
      if (micStateRef.current === 'starting') {
        intentionalStopRef.current = true;
        abortNativeSpeech();
        setMicState('idle');
        setStatusHint(stringsRef.current.noSpeechRetry);
      }
    }, 5000);

    const started = startNativeSpeech({
      lang: candidate.lang,
      interimResults: true,
      continuous: false,
      androidRecognitionServicePackage: candidate.androidRecognitionServicePackage,
    });

    if (!started) {
      if (startWatchdogRef.current) {
        clearTimeout(startWatchdogRef.current);
        startWatchdogRef.current = null;
      }
      setMicState('error');
      setStatusHint(stringsRef.current.serviceUnavailable);
    }
  }, []);

  const attachNativeListeners = useCallback(
    (runId: number) => {
      if (unsubscribeRef.current) {
        try {
          unsubscribeRef.current();
        } catch {}
      }

      unsubscribeRef.current = subscribeSpeechEvents({
        onStart: () => {
          if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
          if (startWatchdogRef.current) {
            clearTimeout(startWatchdogRef.current);
            startWatchdogRef.current = null;
          }
          retryPendingRef.current = false;
          setStatusHint('');
          setMicState('listening');
        },
        onResult: (result) => {
          if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
          const raw = result.transcript || '';
          if (raw.trim().length > 0) {
            hasHeardSpeechRef.current = true;
            setTranscript(raw);
            transcriptRef.current = raw;
            setStatusHint('');

            if (autoSearchTimerRef.current) {
              clearTimeout(autoSearchTimerRef.current);
              autoSearchTimerRef.current = null;
            }
            if (result.isFinal) {
              autoSearchTimerRef.current = setTimeout(() => {
                if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
                executeSearch(raw);
              }, 450);
            }
          }
        },
        onNoMatch: () => {
          if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
          if (transcriptRef.current.trim().length > 0) {
            executeSearch(transcriptRef.current);
          }
        },
        onEnd: () => {
          if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
          if (startWatchdogRef.current) {
            clearTimeout(startWatchdogRef.current);
            startWatchdogRef.current = null;
          }
          if (retryPendingRef.current || isExecutingRef.current) {
            return;
          }
          const finalText = transcriptRef.current.trim();
          if (finalText.length > 0) {
            autoSearchTimerRef.current = setTimeout(() => {
              if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
              executeSearch(finalText);
            }, 250);
          } else if (
            micStateRef.current === 'starting' ||
            micStateRef.current === 'listening'
          ) {
            setMicState('idle');
            if (!intentionalStopRef.current && !hasHeardSpeechRef.current) {
              setStatusHint(stringsRef.current.noSpeechRetry);
            }
          }
        },
        onError: (err) => {
          if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
          if (startWatchdogRef.current) {
            clearTimeout(startWatchdogRef.current);
            startWatchdogRef.current = null;
          }
          const errorCode = String(err?.error || 'unknown');
          if (errorCode === 'aborted' || intentionalStopRef.current || isExecutingRef.current) {
            return;
          }

          if (transcriptRef.current.trim().length > 0) {
            executeSearch(transcriptRef.current);
            return;
          }

          const nextAttemptIdx = attemptIndexRef.current + 1;
          if (
            !hasHeardSpeechRef.current &&
            RECOVERABLE_NATIVE_ERRORS.has(errorCode) &&
            nextAttemptIdx < attemptsRef.current.length
          ) {
            retryPendingRef.current = true;
            setMicState('starting');
            retryTimerRef.current = setTimeout(() => {
              if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
              launchNativeAttempt(runId, nextAttemptIdx);
            }, 220);
            return;
          }

          if (errorCode === 'no-speech' || errorCode === 'speech-timeout') {
            setMicState('idle');
            setStatusHint(stringsRef.current.noSpeechRetry);
          } else if (errorCode === 'not-allowed') {
            setCanAskMicAgain(true);
            setMicState('permission_denied');
            setStatusHint(stringsRef.current.permissionDenied);
          } else if (errorCode === 'network') {
            setMicState('error');
            setStatusHint(stringsRef.current.networkError);
          } else {
            setMicState('error');
            setStatusHint(stringsRef.current.serviceUnavailable);
          }
        },
      });
    },
    [executeSearch, launchNativeAttempt]
  );

  const startSpeechRecognition = useCallback(async () => {
    if (!visibleRef.current) return;

    const runId = ++sessionRunIdRef.current;
    isExecutingRef.current = false;
    intentionalStopRef.current = false;
    retryPendingRef.current = false;
    hasHeardSpeechRef.current = false;
    clearTimers();

    setTranscript('');
    transcriptRef.current = '';
    setStatusHint('');

    const langCode = getSpeechLanguageCode(currentLanguageRef.current);

    // 1. Native on-device speech engine (Android APK / iOS IPA / Dev Client)
    if (isNativeSpeechSupported()) {
      setMicState('starting');

      if (!isNativeRecognitionAvailable()) {
        if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
        setMicState('unavailable');
        setStatusHint(stringsRef.current.serviceUnavailable);
        return;
      }

      const perm = await requestSpeechPermissions();
      if (sessionRunIdRef.current !== runId || !visibleRef.current) return;

      if (!perm.granted) {
        setCanAskMicAgain(perm.canAskAgain);
        setMicState('permission_denied');
        setStatusHint(stringsRef.current.permissionDenied);
        return;
      }

      setCanAskMicAgain(true);

      // Ensure any prior Android SpeechRecognizer session has fully destroyed before starting a new one
      await ensureNativeSpeechInactive();
      if (sessionRunIdRef.current !== runId || !visibleRef.current) return;

      attemptsRef.current = getRecognitionCandidates(langCode);
      attemptIndexRef.current = 0;

      attachNativeListeners(runId);
      launchNativeAttempt(runId, 0);
      return;
    }

    // 2. Web browser SpeechRecognition fallback
    const WebSpeech =
      typeof window !== 'undefined'
        ? (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
        : null;

    if (WebSpeech) {
      try {
        if (webRecognitionRef.current) {
          try {
            webRecognitionRef.current.abort();
          } catch {}
        }

        setMicState('starting');
        const recognition = new WebSpeech();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        recognition.lang = langCode;

        recognition.onstart = () => {
          if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
          setMicState('listening');
        };
        recognition.onresult = (event: any) => {
          if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
          let combined = '';
          let hasFinal = false;
          for (let i = 0; i < event.results.length; ++i) {
            combined += event.results[i][0].transcript;
            if (event.results[i].isFinal) hasFinal = true;
          }
          if (combined.trim()) {
            hasHeardSpeechRef.current = true;
            setTranscript(combined);
            transcriptRef.current = combined;
            if (autoSearchTimerRef.current) {
              clearTimeout(autoSearchTimerRef.current);
            }
            if (hasFinal) {
              autoSearchTimerRef.current = setTimeout(() => {
                if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
                executeSearch(combined.trim());
              }, 450);
            }
          }
        };
        recognition.onerror = (ev: any) => {
          if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
          if (ev?.error === 'not-allowed') {
            setMicState('permission_denied');
            setStatusHint(stringsRef.current.permissionDenied);
          } else {
            setMicState('idle');
            setStatusHint(stringsRef.current.noSpeechRetry);
          }
        };
        recognition.onend = () => {
          if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
          const text = transcriptRef.current.trim();
          if (text.length > 0 && !autoSearchTimerRef.current && !isExecutingRef.current) {
            autoSearchTimerRef.current = setTimeout(() => {
              if (sessionRunIdRef.current !== runId || !visibleRef.current) return;
              executeSearch(text);
            }, 250);
          } else if (micStateRef.current !== 'permission_denied') {
            setMicState('idle');
          }
        };

        webRecognitionRef.current = recognition;
        recognition.start();
        return;
      } catch (err) {
        console.warn('Web speech fallback failed:', err);
      }
    }

    // 3. No speech engine present (e.g. Expo Go without custom native binary)
    setMicState('unavailable');
    setStatusHint(stringsRef.current.expoGoNotice);
  }, [attachNativeListeners, clearTimers, executeSearch, launchNativeAttempt]);

  // Modal visibility lifecycle: strictly start on open, tear down cleanly on close/unmount
  useEffect(() => {
    if (!visible) {
      return;
    }

    startSpeechRecognition();

    return () => {
      sessionRunIdRef.current += 1;
      teardownRecognizers();
      setMicState('idle');
      setTranscript('');
      transcriptRef.current = '';
      setStatusHint('');
      isExecutingRef.current = false;
    };
  }, [visible, startSpeechRecognition, teardownRecognizers]);

  // Pulse & waveform animation strictly synced to real active listening state
  useEffect(() => {
    if (!visible || !isListening) {
      pulseAnim.setValue(1);
      ringAnim.setValue(0.8);
      ringAnim2.setValue(0.9);
      bar1Anim.setValue(0.25);
      bar2Anim.setValue(0.25);
      bar3Anim.setValue(0.25);
      bar4Anim.setValue(0.25);
      return;
    }

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.parallel([
          Animated.timing(pulseAnim, { toValue: 1.15, duration: 700, useNativeDriver: true }),
          Animated.timing(ringAnim, { toValue: 1.35, duration: 700, useNativeDriver: true }),
          Animated.timing(ringAnim2, { toValue: 1.55, duration: 700, useNativeDriver: true }),
          Animated.timing(bar1Anim, { toValue: 1.0, duration: 350, useNativeDriver: true }),
          Animated.timing(bar2Anim, { toValue: 0.4, duration: 450, useNativeDriver: true }),
          Animated.timing(bar3Anim, { toValue: 1.1, duration: 400, useNativeDriver: true }),
          Animated.timing(bar4Anim, { toValue: 0.3, duration: 500, useNativeDriver: true }),
        ]),
        Animated.parallel([
          Animated.timing(pulseAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
          Animated.timing(ringAnim, { toValue: 0.8, duration: 700, useNativeDriver: true }),
          Animated.timing(ringAnim2, { toValue: 0.9, duration: 700, useNativeDriver: true }),
          Animated.timing(bar1Anim, { toValue: 0.3, duration: 400, useNativeDriver: true }),
          Animated.timing(bar2Anim, { toValue: 0.9, duration: 350, useNativeDriver: true }),
          Animated.timing(bar3Anim, { toValue: 0.4, duration: 450, useNativeDriver: true }),
          Animated.timing(bar4Anim, { toValue: 0.9, duration: 350, useNativeDriver: true }),
        ]),
      ])
    );

    pulse.start();
    return () => {
      pulse.stop();
    };
  }, [
    visible,
    isListening,
    pulseAnim,
    ringAnim,
    ringAnim2,
    bar1Anim,
    bar2Anim,
    bar3Anim,
    bar4Anim,
  ]);

  const handleClose = useCallback(() => {
    sessionRunIdRef.current += 1;
    teardownRecognizers();
    onCloseRef.current();
  }, [teardownRecognizers]);

  const handleMicToggle = () => {
    if (isSearching || micState === 'unavailable') return;

    if (micState === 'permission_denied') {
      if (canAskMicAgain) {
        startSpeechRecognition();
      } else {
        openSpeechPermissionSettings();
      }
      return;
    }

    if (isListening || isStarting) {
      const pendingTranscript = transcriptRef.current.trim();
      if (pendingTranscript.length > 0) {
        executeSearch(pendingTranscript);
        return;
      }
      sessionRunIdRef.current += 1;
      intentionalStopRef.current = true;
      clearTimers();
      stopNativeSpeech();
      if (webRecognitionRef.current) {
        try {
          webRecognitionRef.current.stop();
        } catch {}
      }
      setMicState('idle');
      setStatusHint('');
      return;
    }

    startSpeechRecognition();
  };

  const waveBars = [bar1Anim, bar2Anim, bar3Anim, bar4Anim, bar3Anim, bar2Anim, bar1Anim];

  const headerTitle = isListening
    ? strings.listening
    : isStarting
    ? strings.startingMic
    : strings.tapToSpeak;

  const headerSubtitle = isListening
    ? strings.speakNow
    : statusHint || (isStarting ? strings.speakNow : strings.tapToSpeak);

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <TouchableWithoutFeedback onPress={handleClose}>
        <View style={styles.overlay}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.modalCard,
                {
                  width: Math.min(width - scaleWidth(40), scaleWidth(320)),
                  paddingHorizontal: scaleWidth(20),
                  paddingTop: scaleHeight(22),
                  paddingBottom: scaleHeight(20),
                  borderRadius: scaleWidth(22),
                },
              ]}
            >
              {/* Close Button */}
              <TouchableOpacity
                onPress={handleClose}
                activeOpacity={0.7}
                style={[
                  styles.closeBtn,
                  {
                    top: scaleHeight(12),
                    right: scaleWidth(12),
                    padding: scaleWidth(6),
                  },
                ]}
                hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                accessibilityLabel="Close voice search"
              >
                <Ionicons name="close" size={scaleFont(20)} color="#8E8E93" />
              </TouchableOpacity>

              {/* Status Header */}
              <View style={styles.headerBox}>
                <Text
                  style={[
                    styles.titleText,
                    {
                      fontSize: scaleFont(16),
                      color: isListening || isStarting ? colors.primary : '#475569',
                    },
                  ]}
                >
                  {headerTitle}
                </Text>
                <Text
                  style={[
                    styles.subtitleText,
                    {
                      fontSize: scaleFont(12),
                      marginTop: scaleHeight(4),
                    },
                  ]}
                >
                  {headerSubtitle}
                </Text>
              </View>

              {/* Pulsing Mic Visualizer */}
              <View
                style={[
                  styles.micVisualContainer,
                  {
                    width: scaleWidth(120),
                    height: scaleWidth(120),
                    marginVertical: scaleHeight(12),
                  },
                ]}
              >
                {isListening && (
                  <>
                    <Animated.View
                      style={[
                        styles.pulseRingOuter,
                        {
                          width: scaleWidth(120),
                          height: scaleWidth(120),
                          borderRadius: scaleWidth(60),
                          transform: [{ scale: ringAnim2 }],
                        },
                      ]}
                    />
                    <Animated.View
                      style={[
                        styles.pulseRingInner,
                        {
                          width: scaleWidth(94),
                          height: scaleWidth(94),
                          borderRadius: scaleWidth(47),
                          transform: [{ scale: ringAnim }],
                        },
                      ]}
                    />
                  </>
                )}

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleMicToggle}
                  style={{ zIndex: 5 }}
                  accessibilityLabel="Microphone toggle"
                >
                  <Animated.View
                    style={[
                      styles.micCircle,
                      {
                        width: scaleWidth(72),
                        height: scaleWidth(72),
                        borderRadius: scaleWidth(36),
                        backgroundColor:
                          isListening || isSearching
                            ? colors.primary
                            : isStarting
                            ? '#B45309'
                            : '#64748B',
                        transform: [{ scale: isListening ? pulseAnim : 1 }],
                      },
                    ]}
                  >
                    {isSearching || isStarting ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Ionicons
                        name={isListening ? 'mic' : 'mic-off'}
                        size={scaleFont(32)}
                        color="#FFFFFF"
                      />
                    )}
                  </Animated.View>
                </TouchableOpacity>
              </View>

              {/* Permission Action Button when denied */}
              {micState === 'permission_denied' && (
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={handleMicToggle}
                  style={[
                    styles.permBtn,
                    {
                      paddingHorizontal: scaleWidth(16),
                      paddingVertical: scaleHeight(8),
                      borderRadius: scaleWidth(18),
                      marginBottom: scaleHeight(8),
                    },
                  ]}
                >
                  <Text style={[styles.permBtnText, { fontSize: scaleFont(12.5) }]}>
                    {canAskMicAgain ? strings.allowMic : strings.openSettings}
                  </Text>
                </TouchableOpacity>
              )}

              {/* Audio Waveform Bars */}
              <View
                style={[
                  styles.waveRow,
                  {
                    marginVertical: scaleHeight(8),
                    height: scaleHeight(24),
                  },
                ]}
              >
                {waveBars.map((anim, idx) => (
                  <Animated.View
                    key={`wave_${idx}`}
                    style={[
                      styles.waveBar,
                      {
                        width: scaleWidth(4),
                        height: scaleHeight(18),
                        marginHorizontal: scaleWidth(2.5),
                        borderRadius: scaleWidth(2),
                        backgroundColor: isListening ? colors.primary : '#CBD5E1',
                        transform: [{ scaleY: isListening ? anim : 0.25 }],
                      },
                    ]}
                  />
                ))}
              </View>

              {/* Live Transcript Bubble */}
              {transcript.trim().length > 0 ? (
                <View
                  style={[
                    styles.transcriptBox,
                    {
                      paddingVertical: scaleHeight(8),
                      paddingHorizontal: scaleWidth(12),
                      borderRadius: scaleWidth(10),
                      marginTop: scaleHeight(8),
                      marginBottom: scaleHeight(6),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.transcriptLabel,
                      { fontSize: scaleFont(11), color: '#92400E' },
                    ]}
                  >
                    {strings.searchingFor}
                  </Text>
                  <Text
                    style={[
                      styles.transcriptText,
                      { fontSize: scaleFont(14), color: '#78350F' },
                    ]}
                    numberOfLines={2}
                  >
                    "{transcript}"
                  </Text>
                </View>
              ) : null}

              {/* Fast search topic options */}
              <View
                style={[
                  styles.hintsWrapper,
                  {
                    marginTop: scaleHeight(10),
                    paddingTop: scaleHeight(8),
                  },
                ]}
              >
                <View style={styles.hintsRow}>
                  {strings.hintExamples.slice(0, 3).map((hint, idx) => (
                    <TouchableOpacity
                      key={`hint_${idx}`}
                      activeOpacity={0.7}
                      onPress={() => executeSearch(hint)}
                      style={[
                        styles.hintPill,
                        {
                          paddingVertical: scaleHeight(4),
                          paddingHorizontal: scaleWidth(10),
                          borderRadius: scaleWidth(12),
                          margin: scaleWidth(3),
                        },
                      ]}
                    >
                      <Text
                        style={[
                          styles.hintText,
                          { fontSize: scaleFont(11), color: colors.primary },
                        ]}
                      >
                        {hint}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 10, 8, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  modalCard: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.18,
    shadowRadius: 16,
    elevation: 10,
    position: 'relative',
  },
  closeBtn: {
    position: 'absolute',
    zIndex: 10,
  },
  headerBox: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    paddingHorizontal: 14,
  },
  titleText: {
    fontWeight: '700',
    fontFamily: 'serif',
    textAlign: 'center',
  },
  subtitleText: {
    color: '#64748B',
    textAlign: 'center',
  },
  micVisualContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  pulseRingOuter: {
    position: 'absolute',
    backgroundColor: 'rgba(217, 119, 6, 0.12)',
  },
  pulseRingInner: {
    position: 'absolute',
    backgroundColor: 'rgba(217, 119, 6, 0.22)',
  },
  micCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 6,
  },
  permBtn: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  permBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  waveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  waveBar: {},
  transcriptBox: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    width: '100%',
    alignItems: 'center',
  },
  transcriptLabel: {
    fontWeight: '600',
    marginBottom: 2,
    textTransform: 'uppercase',
  },
  transcriptText: {
    fontWeight: '700',
    textAlign: 'center',
  },
  hintsWrapper: {
    width: '100%',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    alignItems: 'center',
  },
  hintsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  hintPill: {
    backgroundColor: '#FAF5EE',
    borderWidth: 1,
    borderColor: '#EADBCC',
  },
  hintText: {
    fontWeight: '600',
  },
});
