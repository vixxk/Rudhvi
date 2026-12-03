import React from 'react';
import { Modal, View, Text, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../theme/useResponsive';

export interface CompleteProfileStrings {
  title: string;
  desc: string;
  btn: string;
  back: string;
}

export const COMPLETE_PROFILE_TRANSLATIONS: Record<string, CompleteProfileStrings> = {
  English: {
    title: 'Complete Your Profile First',
    desc: 'Vedic astrologers require your full name, gender, date of birth, time of birth, and place of birth to accurately read your Kundli before consultation can start.',
    btn: 'Complete Profile Now',
    back: 'Go Back',
  },
  'हिन्दी (Hindi)': {
    title: 'पहले अपनी प्रोफाइल पूरी करें',
    desc: 'परामर्श शुरू करने से पहले आपकी जन्म कुंडली पढ़ने के लिए वैदिक ज्योतिषियों को आपका पूरा नाम, लिंग, जन्म तिथि, जन्म समय और जन्म स्थान की आवश्यकता होती है।',
    btn: 'अभी प्रोफाइल पूरी करें',
    back: 'वापस जाएं',
  },
  'বাংলা (Bengali)': {
    title: 'প্রথমে আপনার প্রোফাইল সম্পূর্ণ করুন',
    desc: 'পরামর্শ শুরু করার আগে আপনার জন্ম কুণ্ডলী পড়ার জন্য বৈদিক জ্যোতিষীদের আপনার সম্পূর্ণ নাম, লিঙ্গ, জন্ম তারিখ, জন্ম সময় এবং জন্ম স্থানের প্রয়োজন।',
    btn: 'এখন প্রোফাইল সম্পূর্ণ করুন',
    back: 'ফিরে যান',
  },
  'తెలుగు (Telugu)': {
    title: 'ముందుగా మీ ప్రొఫైల్‌ను పూర్తి చేయండి',
    desc: 'సంప్రదింపు ప్రారంభించడానికి ముందు మీ జన్మ కుండలిని చదవడానికి వైదిక జ్యోతిష్కులకు మీ పూర్తి పేరు, లింగం, పుట్టిన తేదీ, పుట్టిన సమయం మరియు పుట్టిన ప్రదేశం అవసరం.',
    btn: 'ఇప్పుడే ప్రొఫైల్ పూర్తి చేయండి',
    back: 'వెనుకకు వెళ్లండి',
  },
  'मराठी (Marathi)': {
    title: 'प्रथम आपले प्रोफाइल पूर्ण करा',
    desc: 'सल्लामसलत सुरू करण्यापूर्वी आपली जन्म कुंडली वाचण्यासाठी वैदिक ज्योतिषांना आपले पूर्ण नाव, लिंग, जन्मतारीख, जन्म वेळ आणि जन्म स्थान आवश्यक आहे.',
    btn: 'आता प्रोफाइल पूर्ण करा',
    back: 'मागे जा',
  },
  'தமிழ் (Tamil)': {
    title: 'முதலில் உங்கள் சுயவிவரத்தை முடிக்கவும்',
    desc: 'ஆலோசனை தொடங்குவதற்கு முன் உங்கள் ஜாதகத்தைப் படிக்க வேத ஜோதிடர்களுக்கு உங்கள் முழு பெயர், பாலினம், பிறந்த தேதி, பிறந்த நேரம் மற்றும் பிறந்த இடம் தேவை.',
    btn: 'இப்போது சுயவிவரத்தை முடிக்கவும்',
    back: 'திரும்பிச் செல்லவும்',
  },
  'ગુજરાતી (Gujarati)': {
    title: 'પ્રથમ તમારી પ્રોફાઇલ પૂર્ણ કરો',
    desc: 'પરામર્શ શરૂ કરતા પહેલા તમારી જન્મ કુંડળી વાંચવા માટે વૈદિક જ્યોતિષીઓને તમારું પૂરું નામ, લિંગ, જન્મ તારીખ, જન્મ સમય અને જન્મ સ્થળની જરૂર પડે છે.',
    btn: 'હવે પ્રોફાઇલ પૂર્ણ કરો',
    back: 'પાછા જાઓ',
  },
  'ಕನ್ನಡ (Kannada)': {
    title: 'ಮೊದಲು ನಿಮ್ಮ ಪ್ರೊಫೈಲ್ ಪೂರ್ಣಗೊಳಿಸಿ',
    desc: 'ಸಮಾಲೋಚನೆ ಪ್ರಾರಂಭಿಸುವ ಮೊದಲು ನಿಮ್ಮ ಜನ್ಮ ಕುಂಡಲಿಯನ್ನು ಓದಲು ವೈದಿಕ ಜ್ಯೋತಿಷಿಗಳಿಗೆ ನಿಮ್ಮ ಪೂರ್ಣ ಹೆಸರು, ಲಿಂಗ, ಹುಟ್ಟಿದ ದಿನಾಂಕ, ಹುಟ್ಟಿದ ಸಮಯ ಮತ್ತು ಹುಟ್ಟಿದ ಸ್ಥಳದ ಅಗತ್ಯವಿದೆ.',
    btn: 'ಈಗಲೇ ಪ್ರೊಫೈಲ್ ಪೂರ್ಣಗೊಳಿಸಿ',
    back: 'ಹಿಂದೆ ಹೋಗಿ',
  },
  'മലയാളം (Malayalam)': {
    title: 'ആദ്യം നിങ്ങളുടെ പ്രൊഫൈൽ പൂർത്തിയാക്കുക',
    desc: 'കൺസൾട്ടേഷൻ ആരംഭിക്കുന്നതിന് മുമ്പ് നിങ്ങളുടെ ജാതകം വായിക്കാൻ വേദ ജ്യോതിഷികൾക്ക് നിങ്ങളുടെ മുഴുവൻ പേര്, ലിംഗഭേദം, ജനനത്തീയതി, ജനന സമയം, ജനന സ്ഥലം എന്നിവ ആവശ്യമാണ്.',
    btn: 'ഇപ്പോൾ പ്രൊഫൈൽ പൂർത്തിയാക്കുക',
    back: 'തിരികെ പോകുക',
  },
  'ਪੰਜਾਬੀ (Punjabi)': {
    title: 'ਪਹਿਲਾਂ ਆਪਣਾ ਪ੍ਰੋਫਾਈਲ ਪੂਰਾ ਕਰੋ',
    desc: 'ਸਲਾਹ-ਮਸ਼ਵਰਾ ਸ਼ੁਰੂ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਤੁਹਾਡੀ ਜਨਮ ਕੁੰਡਲੀ ਪੜ੍ਹਨ ਲਈ ਵੈਦਿਕ ਜੋਤਸ਼ੀਆਂ ਨੂੰ ਤੁਹਾਡੇ ਪੂਰੇ ਨਾਮ, ਲਿੰਗ, ਜਨਮ ਮਿਤੀ, ਜਨਮ ਸਮਾਂ ਅਤੇ ਜਨਮ ਸਥਾਨ ਦੀ ਲੋੜ ਹੁੰਦੀ ਹੈ।',
    btn: 'ਹੁਣੇ ਪ੍ਰੋਫਾਈਲ ਪੂਰਾ ਕਰੋ',
    back: 'ਵਾਪਸ ਜਾਓ',
  },
  'ଓଡ଼ିଆ (Odia)': {
    title: 'ପ୍ରଥମେ ଆପଣଙ୍କର ପ୍ରୋଫାଇଲ୍ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ',
    desc: 'ପରାମର୍ଶ ଆରମ୍ଭ କରିବା ପୂର୍ବରୁ ଆପଣଙ୍କ ଜନ୍ମ କୁଣ୍ଡଳୀ ପଢ଼ିବା ପାଇଁ ବୈଦିକ ଜ୍ୟୋତିଷମାନଙ୍କୁ ଆପଣଙ୍କ ପୂରା ନାମ, ଲିଙ୍ଗ, ଜନ୍ମ ତାରିଖ, ଜନ୍ମ ସମୟ ଏବଂ ଜନ୍ମ ସ୍ଥାନ ଆବଶ୍ୟକ।',
    btn: 'ବର୍ତ୍ତମାନ ପ୍ରୋଫਾਈଲ୍ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ',
    back: 'ପଛକୁ ଯାଆନ୍ତୁ',
  },
};

export function getCompleteProfileStrings(lang?: string): CompleteProfileStrings {
  if (!lang) return COMPLETE_PROFILE_TRANSLATIONS['English'];
  if (COMPLETE_PROFILE_TRANSLATIONS[lang]) return COMPLETE_PROFILE_TRANSLATIONS[lang];
  const matched = Object.keys(COMPLETE_PROFILE_TRANSLATIONS).find(
    (k) => k.toLowerCase().includes(lang.toLowerCase()) || lang.toLowerCase().includes(k.toLowerCase())
  );
  return matched ? COMPLETE_PROFILE_TRANSLATIONS[matched] : COMPLETE_PROFILE_TRANSLATIONS['English'];
}

export function getMissingProfileStatus(user: any): {
  isComplete: boolean;
  targetTab: 'personal' | 'birth';
} {
  const hasFullName = Boolean(user?.fullName && String(user.fullName).trim());
  const hasGender = Boolean(user?.gender && String(user.gender).trim());
  const hasDob = Boolean(user?.dateOfBirth && String(user.dateOfBirth).trim());
  const hasBirthTime = Boolean(user?.birthTime && String(user.birthTime).trim());
  const hasBirthCity = Boolean(user?.birthPlace?.city && String(user.birthPlace.city).trim());
  const isComplete = hasFullName && hasGender && hasDob && hasBirthTime && hasBirthCity;
  const targetTab: 'personal' | 'birth' = !hasFullName || !hasGender ? 'personal' : 'birth';
  return { isComplete, targetTab };
}

interface ProfileIncompleteModalProps {
  visible: boolean;
  currentLanguage?: string;
  onCompleteProfile: () => void;
  onGoBack: () => void;
}

/**
 * Shared devotee profile-incomplete modal shown across Consultation Chat, Call, and AI Astrologer Chat.
 */
export default function ProfileIncompleteModal({
  visible,
  currentLanguage = 'English',
  onCompleteProfile,
  onGoBack,
}: ProfileIncompleteModalProps): React.JSX.Element {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const cpStrings = getCompleteProfileStrings(currentLanguage);

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="fade"
      onRequestClose={onGoBack}
    >
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.6)',
          justifyContent: 'center',
          alignItems: 'center',
          padding: scaleWidth(20),
        }}
      >
        <View
          style={{
            backgroundColor: '#FFFFFF',
            borderRadius: scaleWidth(16),
            padding: scaleWidth(20),
            width: '100%',
            maxWidth: 360,
            alignItems: 'center',
          }}
        >
          <View
            style={{
              width: scaleWidth(52),
              height: scaleWidth(52),
              borderRadius: scaleWidth(26),
              backgroundColor: '#FEF3C7',
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: scaleHeight(12),
            }}
          >
            <Ionicons name="person-outline" size={scaleFont(26)} color="#D97706" />
          </View>
          <Text
            style={{
              fontSize: scaleFont(16),
              fontWeight: '700',
              color: '#1E293B',
              textAlign: 'center',
              marginBottom: scaleHeight(6),
            }}
          >
            {cpStrings.title}
          </Text>
          <Text
            style={{
              fontSize: scaleFont(12.5),
              color: '#64748B',
              textAlign: 'center',
              lineHeight: scaleFont(18),
              marginBottom: scaleHeight(18),
            }}
          >
            {cpStrings.desc}
          </Text>
          <TouchableOpacity
            onPress={onCompleteProfile}
            style={{
              backgroundColor: '#D97706',
              borderRadius: scaleWidth(10),
              paddingVertical: scaleHeight(12),
              width: '100%',
              alignItems: 'center',
              marginBottom: scaleHeight(8),
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: scaleFont(14), fontWeight: '700' }}>
              {cpStrings.btn}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onGoBack} style={{ paddingVertical: scaleHeight(8) }}>
            <Text style={{ color: '#94A3B8', fontSize: scaleFont(12.5), fontWeight: '600' }}>
              {cpStrings.back}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
}

