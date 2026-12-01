import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  FlatList,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  StatusBar,
  ActivityIndicator,
  Image,
  Modal,
  ScrollView,
  AppState,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useResponsive } from '../../theme/useResponsive';
import { colors } from '../../theme/colors';
import { typography } from '../../theme/typography';
import DivineConfirmModal from '../user/common/DivineConfirmModal';
import ActiveCallModal from '../user/VerifiedAstrologers/components/ActiveCallModal';
import { formatLocalTime, getScheduleWindow } from '../../utils/timeUtils';
import * as ImagePicker from 'expo-image-picker';
import { useSSE } from '../../utils/useSSE';
import {
  startConsultationApi,
  fetchConsultationApi,
  sendConsultationMessageApi,
  endConsultationApi,
  deductConsultationMinuteApi,
  getUserProfile,
  uploadMediaFile,
  rechargeWalletApi,
  updateChatPresenceApi,
} from '../../api/apiClient';
import { useNotifications } from '../../context/NotificationContext';
import { useWallet } from '../../context/WalletContext';
import { useConsultation } from '../../context/ConsultationContext';
import { resolveAstrologerAvatar } from '../../utils/astrologerImageUtils';
import { setActiveChatSession } from '../../utils/callNotifications';

export interface ConsultationMessage {
  id: string;
  senderId: string;
  senderRole: 'user' | 'astrologer' | 'system';
  senderName: string;
  text: string;
  imageUrl?: string;
  time: string;
  timestamp?: string | Date;
}

interface ConsultationChatScreenProps {
  onBackPress?: () => void;
  role?: 'user' | 'astrologer';
  currentUserId?: string;
  currentUserName?: string;
  targetAstrologerId?: string;
  targetAstrologerName?: string;
  ratePerMin?: number;
  initialSessionId?: string;
  initialStatus?: 'active' | 'completed' | 'pending';
  devoteeAvatar?: string;
  devoteeName?: string;
  currentLanguage?: string;
  onNavigateProfile?: (initialTab?: 'personal' | 'birth') => void;
}

const ENDED_NOTICE_TRANSLATIONS: Record<string, string> = {
  English: 'This consultation has ended. Viewing history.',
  'हिन्दी (Hindi)': 'यह परामर्श समाप्त हो गया है। इतिहास देख रहे हैं।',
  'বাংলা (Bengali)': 'এই পরামর্শ শেষ হয়েছে। ইতিহাস দেখা হচ্ছে।',
  'తెలుగు (Telugu)': 'ఈ సంప్రదింపు ముగిసింది. చరిత్రను చూస్తున్నారు.',
  'मराठी (Marathi)': 'हा सल्लामसलत संपला आहे. इतिहास पाहत आहे.',
  'தமிழ் (Tamil)': 'இந்த ஆலோசனை முடிந்தது. வரலாற்றைப் பார்க்கிறீர்கள்.',
  'ગુજરાતી (Gujarati)': 'આ પરામર્શ સમાપ્ત થઈ ગયો છે. ઇતિહાસ જોઈ રહ્યા છીએ.',
  'ಕನ್ನಡ (Kannada)': 'ಈ ಸಮಾಲೋಚನೆ ಮುಕ್ತಾಯಗೊಂಡಿದೆ. ಇತಿಹಾಸವನ್ನು ನೋಡಲಾಗುತ್ತಿದೆ.',
  'മലയാളം (Malayalam)': 'ഈ കൂടിയാലോചന അവസാനിച്ചു. ചരിത്രം കാണുന്നു.',
  'ਪੰਜਾਬੀ (Punjabi)': 'ਇਹ ਸਲਾਹ-ਮਸ਼ਵਰਾ ਸਮਾਪਤ ਹੋ ਗਿਆ ਹੈ। ਇਤਿਹਾਸ ਦੇਖ ਰਹੇ ਹਾਂ।',
  'ଓଡ଼ିଆ (Odia)': 'ଏହି ପରାମର୍ଶ ଶେଷ ହୋଇଛି। ଇତିହାସ ଦେଖୁଛନ୍ତି।',
};

function getEndedNotice(lang?: string): string {
  if (!lang) return ENDED_NOTICE_TRANSLATIONS['English'];
  if (ENDED_NOTICE_TRANSLATIONS[lang]) return ENDED_NOTICE_TRANSLATIONS[lang];
  const matched = Object.keys(ENDED_NOTICE_TRANSLATIONS).find(
    (k) => k.toLowerCase().includes(lang.toLowerCase()) || lang.toLowerCase().includes(k.toLowerCase())
  );
  return matched ? ENDED_NOTICE_TRANSLATIONS[matched] : ENDED_NOTICE_TRANSLATIONS['English'];
}

const COMPLETE_PROFILE_TRANSLATIONS: Record<string, { title: string; desc: string; btn: string; back: string }> = {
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
    btn: 'ବର୍ତ୍ତମାନ ପ୍ରୋଫାଇଲ୍ ସମ୍ପୂର୍ଣ୍ଣ କରନ୍ତୁ',
    back: 'ପଛକୁ ଯାଆନ୍ତୁ',
  },
};

function resolveLocalizedMap<T>(map: Record<string, T>, lang?: string): T {
  if (!lang) return map['English'];
  if (map[lang]) return map[lang];
  const matched = Object.keys(map).find(
    (k) => k.toLowerCase().includes(lang.toLowerCase()) || lang.toLowerCase().includes(k.toLowerCase())
  );
  return matched ? map[matched] : map['English'];
}

function getCompleteProfileStrings(lang?: string) {
  return resolveLocalizedMap(COMPLETE_PROFILE_TRANSLATIONS, lang);
}

const IMAGE_VIEWER_TRANSLATIONS: Record<string, { close: string; loading: string; failed: string }> = {
  English: { close: 'Close', loading: 'Loading image...', failed: 'Unable to load image' },
  'हिन्दी (Hindi)': { close: 'बंद करें', loading: 'चित्र लोड हो रहा है...', failed: 'चित्र लोड नहीं हो सका' },
  'বাংলা (Bengali)': { close: 'বন্ধ করুন', loading: 'ছবি লোড হচ্ছে...', failed: 'ছবি লোড করা যায়নি' },
  'తెలుగు (Telugu)': { close: 'మూసివేయండి', loading: 'చిత్రం లోడ్ అవుతోంది...', failed: 'చిత్రాన్ని లోడ్ చేయలేకపోయింది' },
  'मराठी (Marathi)': { close: 'बंद करा', loading: 'प्रतिमा लोड होत आहे...', failed: 'प्रतिमा लोड होऊ शकली नाही' },
  'தமிழ் (Tamil)': { close: 'மூடு', loading: 'படம் ஏற்றப்படுகிறது...', failed: 'படத்தை ஏற்ற முடியவில்லை' },
  'ગુજરાતી (Gujarati)': { close: 'બંધ કરો', loading: 'છબી લોડ થઈ રહી છે...', failed: 'છબી લોડ થઈ શકી નથી' },
  'ಕನ್ನಡ (Kannada)': { close: 'ಮುಚ್ಚಿ', loading: 'ಚಿತ್ರ ಲೋಡ್ ಆಗುತ್ತಿದೆ...', failed: 'ಚಿತ್ರವನ್ನು ಲೋಡ್ ಮಾಡಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ' },
  'മലയാളം (Malayalam)': { close: 'അടയ്ക്കുക', loading: 'ചിത്രം ലോഡ് ചെയ്യുന്നു...', failed: 'ചിത്രം ലോഡ് ചെയ്യാനായില്ല' },
  'ਪੰਜਾਬੀ (Punjabi)': { close: 'ਬੰਦ ਕਰੋ', loading: 'ਤਸਵੀਰ ਲੋਡ ਹੋ ਰਹੀ ਹੈ...', failed: 'ਤਸਵੀਰ ਲੋਡ ਨਹੀਂ ਹੋ ਸਕੀ' },
  'ଓଡ଼ିଆ (Odia)': { close: 'ବନ୍ଦ କରନ୍ତୁ', loading: 'ଛବି ଲୋଡ୍ ହେଉଛି...', failed: 'ଛବି ଲୋଡ୍ ହୋଇପାରିଲା ନାହିଁ' },
};

const DEVOTEE_SUGGESTIONS = [
  'Will my upcoming dasha bring career promotion?',
  'When is the auspicious timing for my marriage?',
  'Which gemstone or puja aligns best with my Kundli?',
  'Can you check my Manglik dosha placement?',
];

const ASTROLOGER_REMEDIES = [
  'Recite Hanuman Chalisa daily at dawn for Mars pacification.',
  'Your 10th quadrant indicates strong growth after next Shukla Paksha.',
  'Light a pure cow-ghee lamp on Fridays for Venus blessings.',
  'Chant "Om Namah Shivaya" 108 times during Pradosh Vrat.',
];

export const ConsultationChatScreen: React.FC<ConsultationChatScreenProps> = ({
  onBackPress,
  role = 'user',
  currentUserId = 'default_user',
  currentUserName = 'Devotee',
  targetAstrologerId = 'astro_partner_default',
  targetAstrologerName = 'Acharya Arjun',
  ratePerMin = 25,
  initialSessionId,
  initialStatus,
  devoteeAvatar,
  devoteeName,
  currentLanguage = 'English',
  onNavigateProfile,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding, rawWidth, rawHeight } = useResponsive();
  const flatListRef = useRef<FlatList>(null);
  const { addNotification } = useNotifications();
  const { balance: devoteeBalance, refreshBalance } = useWallet();
  const { activeSession, startSession, setHasReplied, concludeSession, clearSession, timerSeconds: globalTimer } = useConsultation();

  const [sessionId, setSessionId] = useState<string>(initialSessionId || activeSession?.sessionId || '');
  const [effectiveRatePerMin, setEffectiveRatePerMin] = useState<number>(ratePerMin);
  useEffect(() => {
    if (ratePerMin && ratePerMin > 0) {
      setEffectiveRatePerMin(ratePerMin);
    }
  }, [ratePerMin]);
  const [messages, setMessages] = useState<ConsultationMessage[]>([]);
  const [inputText, setInputText] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSending, setIsSending] = useState<boolean>(false);
  const [timerSeconds, setTimerSeconds] = useState<number>(globalTimer > 0 ? globalTimer : 0);
  const [isSessionActive, setIsSessionActive] = useState<boolean>(initialStatus ? initialStatus === 'active' : true);
  const [partnerAvatar, setPartnerAvatar] = useState<string>(devoteeAvatar || '');
  const [showDevoteeDetailsModal, setShowDevoteeDetailsModal] = useState<boolean>(false);
  const [devoteeDetails, setDevoteeDetails] = useState<any>(null);
  const [isEndConfirmModalVisible, setIsEndConfirmModalVisible] = useState<boolean>(false);
  const [concludedModalData, setConcludedModalData] = useState<{ visible: boolean; mins: number; billed: number } | null>(null);
  const [activeCallType, setActiveCallType] = useState<'audio' | 'video' | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState<number>(0);
  const [showLowBalanceWarning, setShowLowBalanceWarning] = useState<boolean>(false);
  const [showQuickRechargeModal, setShowQuickRechargeModal] = useState<boolean>(false);
  const [isRecharging, setIsRecharging] = useState<boolean>(false);
  const [profileIncompleteModal, setProfileIncompleteModal] = useState<boolean>(false);
  const [missingProfileTab, setMissingProfileTab] = useState<'personal' | 'birth'>('birth');
  const [fullScreenImage, setFullScreenImage] = useState<{
    url: string;
    senderName?: string;
    time?: string;
  } | null>(null);
  const [fullScreenImageLoading, setFullScreenImageLoading] = useState<boolean>(false);
  const [fullScreenImageError, setFullScreenImageError] = useState<boolean>(false);

  // Load devotee profile for astrologer
  useEffect(() => {
    if (role === 'astrologer') {
      const targetUid = currentUserId && currentUserId !== 'astro_partner_id' && currentUserId !== 'astro_partner_default' ? currentUserId : 'default_user';
      getUserProfile(targetUid)
        .then((res) => {
          if (res?.data) {
            setDevoteeDetails((prev: any) => ({ ...prev, ...res.data }));
            if (res.data.avatarUrl && !partnerAvatar) {
              setPartnerAvatar(res.data.avatarUrl);
            }
          }
        })
        .catch(() => {});
    }
  }, [role, currentUserId]);

  // Keyboard listener
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => {
        setKeyboardHeight(e.endCoordinates.height);
        setTimeout(() => {
          flatListRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => {
        setKeyboardHeight(0);
      }
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const isUserRole = role === 'user';
  const partnerTitle = isUserRole
    ? (targetAstrologerName || 'Verified Astrologer')
    : (devoteeName || currentUserName || 'Devotee');

  // The chat session timer must ONLY start after the first reply from the astrologer
  const hasAstrologerReplied = messages.some(
    (m) => m.senderRole === 'astrologer' && !m.id.startsWith('sys_') && m.senderId !== 'system'
  ) || Boolean(activeSession?.hasReplied);

  // Sync global consultation timing active state when astrologer has replied
  useEffect(() => {
    if (hasAstrologerReplied) {
      setHasReplied(true);
    }
  }, [hasAstrologerReplied]);

  // Sync consultation timer locally & globally + per-minute credit deduction
  useEffect(() => {
    if (!isSessionActive || !hasAstrologerReplied) return;
    const interval = setInterval(async () => {
      setTimerSeconds((prev) => {
        const next = prev + 1;
        if (next > 0 && next % 60 === 0 && isUserRole && sessionId) {
          deductConsultationMinuteApi(sessionId)
            .then(() => {
              refreshBalance().catch(() => {});
            })
            .catch((err) => {
              if (err?.status === 402 || err?.message?.includes('credits depleted') || err?.message?.includes('Insufficient')) {
                setIsSessionActive(false);
                clearSession();
                const mins = Math.max(1, Math.ceil(next / 60));
                setConcludedModalData({ visible: true, mins, billed: mins * effectiveRatePerMin });
              }
            });
        }
        return next;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [isSessionActive, hasAstrologerReplied, sessionId, isUserRole, effectiveRatePerMin]);

  // Automatic Low Balance Warning (when <= 1 min of this session's rate remains) & Zero Balance Auto-End
  useEffect(() => {
    if (!isSessionActive || !isUserRole) return;

    if (hasAstrologerReplied && devoteeBalance <= 0 && timerSeconds > 0) {
      setIsSessionActive(false);
      clearSession();
      if (sessionId) {
        endConsultationApi(sessionId).catch(() => null);
      }
      const mins = Math.max(1, Math.ceil(timerSeconds / 60));
      setConcludedModalData({ visible: true, mins, billed: mins * effectiveRatePerMin });
      refreshBalance().catch(() => {});
    } else if (devoteeBalance < effectiveRatePerMin * 2) {
      setShowLowBalanceWarning(true);
    } else {
      setShowLowBalanceWarning(false);
    }
  }, [devoteeBalance, effectiveRatePerMin, isSessionActive, isUserRole, hasAstrologerReplied, timerSeconds, sessionId]);

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // Load or initialize consultation
  useEffect(() => {
    let isMounted = true;

    async function initSession() {
      try {
        setIsLoading(true);
        const sessionToLoad = initialSessionId || (activeSession?.sessionId && isSessionActive ? activeSession.sessionId : undefined);
        if (sessionToLoad) {
          const res = await fetchConsultationApi(
            sessionToLoad,
            AppState.currentState === 'active' ? role : undefined
          );
          if (isMounted && res?.data) {
            setSessionId(res.data.consultationId);
            setMessages(res.data.messages || []);
            const sessionRate = Number(res.data.ratePerMin) || effectiveRatePerMin;
            setEffectiveRatePerMin(sessionRate);
            const isActive =
              res.data.status === 'active' ||
              (res.data.status === 'scheduled' &&
                getScheduleWindow(res.data).state === 'active_window');
            setIsSessionActive(isActive);

            if (isUserRole && res.data.astrologerAvatar) {
              setPartnerAvatar(res.data.astrologerAvatar);
            } else if (!isUserRole && (res.data.userAvatar || res.data.devoteeDetails?.avatarUrl)) {
              setPartnerAvatar(res.data.userAvatar || res.data.devoteeDetails?.avatarUrl);
            }
            if (res.data.devoteeDetails) {
              setDevoteeDetails(res.data.devoteeDetails);
            }

            if (isActive) {
              const repliedAtTime = res.data.astrologerRepliedAt ? new Date(res.data.astrologerRepliedAt).getTime() : undefined;
              const alreadyReplied = Boolean(
                repliedAtTime ||
                (res.data.messages || []).some((m: any) => m.senderRole === 'astrologer' && !m.id.startsWith('sys_') && m.senderId !== 'system')
              );
              if (alreadyReplied) {
                setHasReplied(true, repliedAtTime);
              }

              startSession({
                sessionId: res.data.consultationId,
                role,
                partnerId: isUserRole ? targetAstrologerId : currentUserId,
                partnerName: partnerTitle,
                partnerAvatar: isUserRole
                  ? (res.data.astrologerAvatar || (typeof partnerAvatar === 'string' ? partnerAvatar : undefined))
                  : (res.data.userAvatar || res.data.devoteeDetails?.avatarUrl || devoteeAvatar),
                ratePerMin,
                channel: 'chat',
                startedAt: new Date(res.data.startedAt || Date.now()).getTime(),
                timerStartedAt: repliedAtTime,
                hasReplied: alreadyReplied,
              });

              if (role === 'user') {
                addNotification({
                  title: `Consultation Live: ${targetAstrologerName} 🌟`,
                  message: `You are connected with ${targetAstrologerName}. Your consultation session is active.`,
                  type: 'consultation',
                  actionRoute: 'verified_astrologers',
                  iconName: 'chatbubbles',
                  iconColor: '#7B1FA2',
                }).catch(() => {});
              }
            } else {
              clearSession();
            }
          }
        } else {
          const res = await startConsultationApi({
            userId: currentUserId,
            userName: currentUserName,
            astrologerId: targetAstrologerId,
            astrologerName: targetAstrologerName,
            channel: 'chat',
            ratePerMin,
          });
          if (isMounted && res?.data) {
            setSessionId(res.data.consultationId);
            setMessages(res.data.messages || []);
            const sessionRate = Number(res.data.ratePerMin) || effectiveRatePerMin;
            setEffectiveRatePerMin(sessionRate);
            if (isUserRole && res.data.astrologerAvatar) {
              setPartnerAvatar(res.data.astrologerAvatar);
            } else if (!isUserRole && (res.data.userAvatar || res.data.devoteeDetails?.avatarUrl)) {
              setPartnerAvatar(res.data.userAvatar || res.data.devoteeDetails?.avatarUrl);
            }
            setIsSessionActive(res.data.status === 'active');

            if (res.data.status === 'active') {
              startSession({
                sessionId: res.data.consultationId,
                role,
                partnerId: isUserRole ? targetAstrologerId : currentUserId,
                partnerName: partnerTitle,
                partnerAvatar: isUserRole
                  ? (res.data.astrologerAvatar || (typeof partnerAvatar === 'string' ? partnerAvatar : undefined))
                  : (res.data.userAvatar || res.data.devoteeDetails?.avatarUrl || devoteeAvatar),
                ratePerMin,
                channel: 'chat',
                startedAt: Date.now(),
                hasReplied: false,
              });

              if (role === 'user') {
                addNotification({
                  title: `Consultation Live: ${targetAstrologerName} 🌟`,
                  message: `You are connected with ${targetAstrologerName}. Your consultation session is active.`,
                  type: 'consultation',
                  actionRoute: 'verified_astrologers',
                  iconName: 'chatbubbles',
                  iconColor: '#7B1FA2',
                }).catch(() => {});
              }
            }
          }
        }
      } catch (err: any) {
        console.warn('Consultation init fallback:', err);
        if (isMounted) {
          const isProfileIncomplete =
            err?.status === 422 ||
            err?.message?.includes('complete your profile') ||
            err?.code === 'PROFILE_INCOMPLETE' ||
            err?.data?.code === 'PROFILE_INCOMPLETE';
          if (isProfileIncomplete) {
            const missing = err?.data?.missing;
            const targetTab: 'personal' | 'birth' =
              missing?.fullName || missing?.gender ? 'personal' : 'birth';
            setMissingProfileTab(targetTab);
            setIsSessionActive(false);
            setMessages([]);
            setProfileIncompleteModal(true);
            return;
          }
          if (initialStatus === 'completed') {
            setIsSessionActive(false);
            clearSession();
          }
          const fallbackSessionId = initialSessionId || 'CHAT-' + Math.floor(10000 + Math.random() * 90000);
          setSessionId(fallbackSessionId);
          setMessages([
            {
              id: 'sys_connect',
              senderId: 'system',
              senderRole: 'user',
              senderName: 'System',
              text: `Consultation session connected with ${targetAstrologerName}. Ask your question below — timer and Dakshina deduction will start once ${targetAstrologerName} replies.`,
              time: formatLocalTime(new Date()),
              timestamp: new Date(),
            },
          ]);
        }
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    initSession();
    return () => {
      isMounted = false;
    };
  }, [initialSessionId, currentUserId, currentUserName, targetAstrologerId, targetAstrologerName, ratePerMin]);

  // Track whether this specific chat page is open in the foreground so incoming pushes for this chat are suppressed
  const [isAppActive, setIsAppActive] = useState<boolean>(AppState.currentState === 'active');

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      setIsAppActive(nextState === 'active');
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    if (!sessionId || !isAppActive) {
      setActiveChatSession(null);
      if (sessionId) {
        updateChatPresenceApi(sessionId, { role, active: false }).catch(() => {});
      }
      return;
    }

    setActiveChatSession({
      sessionId,
      partnerId: isUserRole ? targetAstrologerId : currentUserId,
      role,
    });
    updateChatPresenceApi(sessionId, { role, active: true }).catch(() => {});

    return () => {
      setActiveChatSession(null);
      updateChatPresenceApi(sessionId, { role, active: false }).catch(() => {});
    };
  }, [sessionId, isAppActive, role, isUserRole, targetAstrologerId, currentUserId]);

  // Real-time SSE updates for live chat session without polling
  const sseTargetId = isUserRole ? currentUserId : (targetAstrologerId || 'astro_partner_default');
  const { latestMessage } = useSSE(sseTargetId);

  useEffect(() => {
    if (!latestMessage || !sessionId) return;

    if (
      latestMessage.sessionId === sessionId ||
      latestMessage.type === 'new_message' ||
      latestMessage.type === 'call_ended'
    ) {
      if (latestMessage.type === 'call_ended' || latestMessage.type === 'insufficient_credits') {
        setIsSessionActive(false);
        clearSession();
        return;
      }

      fetchConsultationApi(sessionId, isAppActive ? role : undefined)
        .then((res) => {
          if (res?.data?.messages && Array.isArray(res.data.messages)) {
            setMessages((prev) => {
              const incoming = res.data.messages;
              if (!incoming || incoming.length === 0) return prev;
              const pending = prev.filter(
                (p) => p.id.startsWith('local_') && !incoming.some((b: any) => b.text === p.text && b.senderRole === p.senderRole)
              );
              return [...incoming, ...pending];
            });
            if (res.data.status === 'completed' && isSessionActive) {
              setIsSessionActive(false);
              clearSession();
            }
          }
        })
        .catch(() => {});
    }
  }, [latestMessage, sessionId, isSessionActive, isAppActive, role]);

  // Active chat real-time synchronization interval (2.5s) to guarantee zero message loss or delay
  useEffect(() => {
    if (!isSessionActive || !sessionId) return;
    const interval = setInterval(() => {
      fetchConsultationApi(sessionId, isAppActive ? role : undefined)
        .then((res) => {
          if (res?.data?.messages && Array.isArray(res.data.messages)) {
            setMessages((prev) => {
              const incoming = res.data.messages;
              if (!incoming || incoming.length === 0) return prev;
              const hasDiff =
                incoming.length !== prev.length ||
                (incoming[incoming.length - 1]?.id !== prev[prev.length - 1]?.id &&
                  incoming[incoming.length - 1]?.text !== prev[prev.length - 1]?.text);
              if (hasDiff) {
                const pending = prev.filter(
                  (p) => p.id.startsWith('local_') && !incoming.some((b: any) => b.text === p.text && b.senderRole === p.senderRole)
                );
                return [...incoming, ...pending];
              }
              return prev;
            });
            if (res.data.astrologerRepliedAt) {
              setHasReplied(true, new Date(res.data.astrologerRepliedAt).getTime());
            }
            if (res.data.status === 'completed' && isSessionActive) {
              setIsSessionActive(false);
              clearSession();
            }
          }
        })
        .catch(() => {});
    }, 2500);

    return () => clearInterval(interval);
  }, [isSessionActive, sessionId]);

  const handleSendMessage = async (textToSend?: string, imageToSend?: string) => {
    const content = (textToSend !== undefined ? textToSend : inputText).trim();
    const imgUrl = imageToSend || '';
    if ((!content && !imgUrl) || isSending) return;

    setInputText('');
    setIsSending(true);

    const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const mySenderId = isUserRole ? currentUserId : (targetAstrologerId || currentUserId || 'astro_partner');
    const mySenderRole: 'user' | 'astrologer' = isUserRole ? 'user' : 'astrologer';
    const mySenderName = isUserRole ? currentUserName : (targetAstrologerName || currentUserName || 'Acharya');

    const tempId = 'local_' + Date.now();
    const localMsg: ConsultationMessage = {
      id: tempId,
      senderId: mySenderId,
      senderRole: mySenderRole,
      senderName: mySenderName,
      text: content,
      imageUrl: imgUrl,
      time: timeStr,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, localMsg]);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

    try {
      if (sessionId) {
        const res = await sendConsultationMessageApi(sessionId, {
          senderId: mySenderId,
          senderRole: mySenderRole,
          senderName: mySenderName,
          text: content,
          imageUrl: imgUrl,
        });
        if (res?.data?.message) {
          const confirmed = res.data.message;
          setMessages((prev) =>
            prev.map((m) => (m.id === tempId ? { ...confirmed, id: confirmed.id || tempId } : m))
          );
        }
      }
    } catch (err) {
      console.warn('Send message fallback:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handlePickAndSendImage = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        quality: 0.8,
        base64: true,
      });

      if (!res.canceled && res.assets && res.assets[0]?.uri) {
        const asset = res.assets[0];
        setIsSending(true);

        const originalName = asset.fileName || `chat_image_${Date.now()}.jpg`;
        const mimeType = asset.mimeType || 'image/jpeg';
        const uploadRes = await uploadMediaFile(
          asset.uri,
          mimeType,
          originalName,
          'consultation_chats',
          asset.base64 || undefined
        );
        const imageUrl = uploadRes?.url || uploadRes?.data?.url || asset.uri;

        await handleSendMessage('', imageUrl);
      }
    } catch (err) {
      console.warn('Image send error:', err);
    } finally {
      setIsSending(false);
    }
  };

  const handleQuickRecharge = async (amount: number) => {
    try {
      setIsRecharging(true);
      await rechargeWalletApi({
        userId: currentUserId,
        amount,
        paymentMethod: 'UPI',
        planTitle: 'Quick Consultation Top-up',
      });
      await refreshBalance();
      setShowQuickRechargeModal(false);
      setShowLowBalanceWarning(false);
    } catch (err) {
      console.warn('Quick recharge error:', err);
    } finally {
      setIsRecharging(false);
    }
  };

  const handleSwitchToCall = async (callType: 'audio' | 'video') => {
    if (isSessionActive && sessionId) {
      setIsSessionActive(false);
      clearSession();
      try {
        await endConsultationApi(sessionId);
      } catch {}
      refreshBalance().catch(() => {});
    }
    setActiveCallType(callType);
  };

  const handleEndSession = () => {
    setIsEndConfirmModalVisible(true);
  };

  const handleConfirmConclude = async () => {
    setIsEndConfirmModalVisible(false);
    setIsSessionActive(false);
    clearSession();
    let mins = hasAstrologerReplied ? Math.max(1, Math.ceil(timerSeconds / 60)) : 0;
    let billed = hasAstrologerReplied ? mins * effectiveRatePerMin : 0;

    if (sessionId) {
      try {
        const res = await endConsultationApi(sessionId);
        const summary = res?.data?.billingSummary;
        if (summary) {
          mins = Number(summary.totalMinutes ?? mins);
          billed = Number(summary.totalBilled ?? billed);
        }
      } catch {}
    }

    setConcludedModalData({ visible: true, mins, billed });
    refreshBalance().catch(() => {});
  };

  const suggestions = isUserRole ? DEVOTEE_SUGGESTIONS : ASTROLOGER_REMEDIES;

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View style={[styles.topHeader, { paddingHorizontal: horizontalPadding }]}>
        <TouchableOpacity
          onPress={onBackPress}
          style={styles.backBtn}
          activeOpacity={0.7}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={scaleFont(22)} color={colors.primary} />
        </TouchableOpacity>

        {/* Real User Avatar Thumbnail */}
        <View
          style={[
            styles.headerAvatarCircle,
            { width: scaleWidth(34), height: scaleWidth(34), borderRadius: scaleWidth(17), marginRight: scaleWidth(8) },
          ]}
        >
          {isUserRole ? (
            <Image
              source={resolveAstrologerAvatar(partnerAvatar, partnerTitle)}
              style={{ width: '100%', height: '100%', borderRadius: scaleWidth(17) }}
              resizeMode="cover"
            />
          ) : partnerAvatar && partnerAvatar.trim().length > 0 ? (
            <Image
              source={{ uri: partnerAvatar }}
              style={{ width: '100%', height: '100%', borderRadius: scaleWidth(17) }}
              resizeMode="cover"
            />
          ) : (
            <Text style={[styles.headerAvatarInitial, { fontSize: scaleFont(14) }]}>
              {(partnerTitle || 'D').charAt(0).toUpperCase()}
            </Text>
          )}
        </View>

        <View style={styles.partnerInfoCol}>
          <View style={styles.partnerNameRow}>
            <Text style={[styles.partnerName, { fontSize: scaleFont(14.5) }]} numberOfLines={1}>
              {partnerTitle}
            </Text>
            {isUserRole && (
              <View style={styles.verifiedBadge}>
                <MaterialCommunityIcons name="check-decagram" size={scaleFont(16)} color="#1D9BF0" />
              </View>
            )}
          </View>

          {isSessionActive ? (
            <View style={styles.statusRow}>
              <View style={[styles.liveGreenDot, !hasAstrologerReplied && { backgroundColor: '#F59E0B' }]} />
              <Text style={[styles.timerText, { fontSize: scaleFont(11) }]} numberOfLines={1}>
                {hasAstrologerReplied
                  ? `${formatTimer(globalTimer > 0 ? globalTimer : timerSeconds)} • ₹${effectiveRatePerMin}/min`
                  : `⏳ Waiting for astrologer reply • ₹${effectiveRatePerMin}/min`}
              </Text>
            </View>
          ) : (
            <View style={styles.statusRow}>
              <View style={[styles.liveGreenDot, { backgroundColor: '#94A3B8' }]} />
              <Text style={[styles.timerText, { fontSize: scaleFont(11), color: '#64748B' }]} numberOfLines={1}>
                Consultation Ended
              </Text>
            </View>
          )}
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(6) }}>
          {!isUserRole && (
            <TouchableOpacity
              onPress={() => setShowDevoteeDetailsModal(true)}
              style={[styles.devoteeDetailsBtn, { paddingHorizontal: scaleWidth(8), paddingVertical: scaleHeight(4) }]}
              activeOpacity={0.75}
              accessibilityLabel="Devotee Details"
            >
              <Ionicons name="person-circle-outline" size={scaleFont(16)} color="#800000" style={{ marginRight: 3 }} />
              <Text style={[styles.devoteeDetailsBtnText, { fontSize: scaleFont(11) }]}>Details</Text>
            </TouchableOpacity>
          )}

          {isUserRole && isSessionActive && (
            <>
              <TouchableOpacity
                onPress={() => handleSwitchToCall('audio')}
                style={{
                  width: scaleWidth(32),
                  height: scaleWidth(32),
                  borderRadius: scaleWidth(16),
                  backgroundColor: '#FEF3C7',
                  borderWidth: 1,
                  borderColor: '#FDE68A',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Audio Call"
              >
                <Ionicons name="call" size={scaleFont(15)} color="#B45309" />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => handleSwitchToCall('video')}
                style={{
                  width: scaleWidth(32),
                  height: scaleWidth(32),
                  borderRadius: scaleWidth(16),
                  backgroundColor: '#FEF3C7',
                  borderWidth: 1,
                  borderColor: '#FDE68A',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                activeOpacity={0.7}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityLabel="Video Call"
              >
                <Ionicons name="videocam" size={scaleFont(15)} color="#B45309" />
              </TouchableOpacity>
            </>
          )}

          {isSessionActive && (
            <TouchableOpacity
              onPress={handleEndSession}
              style={[styles.endBtn, { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(5) }]}
              activeOpacity={0.8}
            >
              <Text style={[styles.endBtnText, { fontSize: scaleFont(11.5) }]}>End</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Main Chat Area Wrapped in KeyboardAvoidingView */}
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={Platform.OS === 'ios' ? insets.top + 50 : 0}
      >
        <View style={{ flex: 1, paddingBottom: Platform.OS === 'android' ? keyboardHeight : 0 }}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.loadingText, { fontSize: scaleFont(13) }]}>
                Connecting to sacred consultation...
              </Text>
            </View>
          ) : (
            <FlatList
              ref={flatListRef}
              data={messages}
              keyExtractor={(item) => item.id}
              contentContainerStyle={[styles.messagesList, { paddingHorizontal: horizontalPadding }]}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
              renderItem={({ item }) => {
                const isSystem = item.senderRole === 'system' || item.senderId === 'system' || item.id.startsWith('sys_');

                if (isSystem) {
                  return (
                    <View style={[styles.systemMessageContainer, { marginVertical: scaleHeight(8) }]}>
                      <View
                        style={[
                          styles.systemMessageCard,
                          {
                            paddingHorizontal: scaleWidth(14),
                            paddingVertical: scaleHeight(10),
                            borderRadius: scaleWidth(14),
                          },
                        ]}
                      >
                        <Text style={[styles.systemBadgeText, { fontSize: scaleFont(11.5) }]}>System</Text>
                        <Text style={[styles.systemMessageText, { fontSize: scaleFont(13), lineHeight: scaleFont(18) }]}>
                          {item.text}
                        </Text>
                        <Text style={[styles.systemMessageTime, { fontSize: scaleFont(10), marginTop: scaleHeight(4) }]}>
                          {formatLocalTime(item.timestamp, item.time)}
                        </Text>
                      </View>
                    </View>
                  );
                }

                const isMe = isUserRole ? item.senderRole === 'user' : item.senderRole === 'astrologer';

                return (
                  <View
                    style={[
                      styles.messageRow,
                      isMe ? styles.messageRowRight : styles.messageRowLeft,
                    ]}
                  >
                    <View
                      style={[
                        styles.bubble,
                        isMe ? styles.bubbleRight : styles.bubbleLeft,
                        { maxWidth: '82%', borderRadius: scaleWidth(14), padding: scaleWidth(12) },
                      ]}
                    >
                      {!isMe && (
                        <Text style={[styles.senderNameLabel, { fontSize: scaleFont(11) }]}>
                          {item.senderName}
                        </Text>
                      )}
                      {Boolean(item.imageUrl) && (
                        <TouchableOpacity
                          activeOpacity={0.88}
                          onPress={() => {
                            setFullScreenImageError(false);
                            setFullScreenImageLoading(false);
                            setFullScreenImage({
                              url: item.imageUrl!,
                              senderName: item.senderName,
                              time: formatLocalTime(item.timestamp, item.time),
                            });
                          }}
                          accessibilityLabel="View image full screen"
                        >
                          <View style={{ position: 'relative', marginBottom: scaleHeight(6) }}>
                            <Image
                              source={{ uri: item.imageUrl }}
                              style={{
                                width: scaleWidth(200),
                                height: scaleWidth(180),
                                borderRadius: scaleWidth(8),
                              }}
                              resizeMode="cover"
                            />
                            <View
                              style={{
                                position: 'absolute',
                                right: scaleWidth(6),
                                bottom: scaleWidth(6),
                                backgroundColor: 'rgba(0, 0, 0, 0.55)',
                                borderRadius: scaleWidth(12),
                                padding: scaleWidth(5),
                              }}
                            >
                              <Ionicons name="expand-outline" size={scaleFont(14)} color="#FFFFFF" />
                            </View>
                          </View>
                        </TouchableOpacity>
                      )}
                      {Boolean(item.text) && (
                        <Text
                          style={[
                            styles.messageText,
                            isMe ? styles.messageTextRight : styles.messageTextLeft,
                            { fontSize: scaleFont(14), lineHeight: scaleFont(20) },
                          ]}
                        >
                          {item.text}
                        </Text>
                      )}
                      <Text
                        style={[
                          styles.messageTime,
                          isMe ? styles.messageTimeRight : styles.messageTimeLeft,
                          { fontSize: scaleFont(10), marginTop: scaleHeight(4) },
                        ]}
                      >
                        {formatLocalTime(item.timestamp, item.time)}
                      </Text>
                    </View>
                  </View>
                );
              }}
            />
          )}

          {/* Low Balance Warning Banner */}
          {isSessionActive && showLowBalanceWarning && isUserRole && (
            <View
              style={{
                backgroundColor: '#FEF2F2',
                borderTopWidth: 1,
                borderBottomWidth: 1,
                borderColor: '#FCA5A5',
                paddingHorizontal: horizontalPadding,
                paddingVertical: scaleHeight(8),
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: 8 }}>
                <Ionicons name="warning" size={scaleFont(16)} color="#DC2626" style={{ marginRight: 6 }} />
                <Text style={{ fontSize: scaleFont(11.5), color: '#991B1B', fontWeight: '500' }}>
                  Low Balance: ₹{devoteeBalance}. Auto-ends in ~1 min.
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowQuickRechargeModal(true)}
                style={{
                  backgroundColor: '#DC2626',
                  paddingHorizontal: scaleWidth(10),
                  paddingVertical: scaleHeight(4),
                  borderRadius: scaleWidth(6),
                }}
              >
                <Text style={{ color: '#FFFFFF', fontSize: scaleFont(11), fontWeight: '700' }}>Recharge</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Quick Vedic Suggestions / Remedies Pill Strip (Only when active) */}
          {isSessionActive && (
            <View style={styles.suggestionsContainer}>
              <FlatList
                data={suggestions}
                horizontal
                showsHorizontalScrollIndicator={false}
                keyExtractor={(_, index) => `sug_${index}`}
                contentContainerStyle={{ paddingHorizontal: horizontalPadding }}
                keyboardShouldPersistTaps="handled"
                renderItem={({ item }) => (
                  <TouchableOpacity
                    style={[styles.suggestionPill, { paddingHorizontal: scaleWidth(12), paddingVertical: scaleHeight(6) }]}
                    onPress={() => handleSendMessage(item)}
                    activeOpacity={0.7}
                  >
                    <Text style={[styles.suggestionText, { fontSize: scaleFont(11.5) }]}>
                      {item}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            </View>
          )}

          {/* Bottom Chat Input Bar or Ended Notice */}
          {isSessionActive ? (
            <View
              style={[
                styles.inputBar,
                {
                  paddingHorizontal: horizontalPadding,
                  paddingBottom:
                    Platform.OS === 'android' && keyboardHeight > 0
                      ? scaleHeight(6)
                      : Math.max(insets.bottom, scaleHeight(10)),
                  paddingTop: scaleHeight(8),
                },
              ]}
            >
              <TouchableOpacity
                onPress={handlePickAndSendImage}
                style={[
                  styles.imagePickBtn,
                  {
                    width: scaleWidth(38),
                    height: scaleWidth(38),
                    borderRadius: scaleWidth(19),
                    marginRight: scaleWidth(8),
                    backgroundColor: '#FFF7ED',
                    borderWidth: 1,
                    borderColor: '#FED7AA',
                    alignItems: 'center',
                    justifyContent: 'center',
                  },
                ]}
                activeOpacity={0.7}
                disabled={isSending}
                accessibilityLabel="Send Image"
              >
                <Ionicons name="image-outline" size={scaleFont(20)} color="#C2410C" />
              </TouchableOpacity>

              <TextInput
                style={[styles.textInput, { fontSize: scaleFont(14), minHeight: scaleHeight(42) }]}
                placeholder={
                  isUserRole
                    ? 'Type your question for Acharya...'
                    : 'Type your guidance for devotee...'
                }
                placeholderTextColor="#8E8E93"
                value={inputText}
                onChangeText={setInputText}
                multiline
                maxLength={600}
              />

              <TouchableOpacity
                style={[
                  styles.sendBtn,
                  {
                    width: scaleWidth(42),
                    height: scaleWidth(42),
                    borderRadius: scaleWidth(21),
                    opacity: inputText.trim() ? 1 : 0.5,
                  },
                ]}
                onPress={() => handleSendMessage()}
                disabled={!inputText.trim() || isSending}
                activeOpacity={0.8}
              >
                <Ionicons name="send" size={scaleFont(18)} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
          ) : (
            <View
              style={[
                styles.endedNoticeBar,
                {
                  paddingHorizontal: horizontalPadding,
                  paddingBottom: Math.max(insets.bottom, scaleHeight(12)),
                  paddingTop: scaleHeight(10),
                },
              ]}
            >
              <Ionicons name="lock-closed-outline" size={scaleFont(15)} color="#64748B" style={{ marginRight: 6 }} />
              <Text style={[styles.endedNoticeText, { fontSize: scaleFont(12) }]}>
                {getEndedNotice(currentLanguage)}
              </Text>
            </View>
          )}
        </View>
      </KeyboardAvoidingView>

      {/* App-Relevant Exit / Conclude Consultation Modal */}
      <DivineConfirmModal
        visible={isEndConfirmModalVisible}
        onClose={() => setIsEndConfirmModalVisible(false)}
        onConfirm={handleConfirmConclude}
        title="Conclude Consultation?"
        message={`Are you sure you want to conclude this private consultation session with ${partnerTitle}?`}
        confirmText="Conclude Session"
        cancelText="Continue Chat"
        isDestructive={true}
        iconName="log-out-outline"
        iconColor="#C62828"
        iconBg="#FFEBEE"
        badgeText="CONSULTATION SUMMARY"
      />

      {/* Consultation Concluded Branded Receipt Modal */}
      <DivineConfirmModal
        visible={!!concludedModalData}
        onClose={() => {
          setConcludedModalData(null);
          if (onBackPress) onBackPress();
        }}
        title="Consultation Concluded"
        message={
          isUserRole
            ? `Session Duration: ${concludedModalData?.mins ?? 0} minute(s)\nTotal Consultation Fee: ₹${concludedModalData?.billed ?? 0}\n\nDivine blessings have been transferred to your sacred journey.`
            : `Session Duration: ${concludedModalData?.mins ?? 0} minute(s)\nEarnings Credited: ₹${concludedModalData?.billed ?? 0}\n\nDevotee record has been updated in your sessions log.`
        }
        singleButton={true}
        confirmText="Done"
        iconName="checkmark-circle-outline"
        iconColor="#2E7D32"
        iconBg="#E8F5E9"
        badgeText="BLESSINGS COMPLETE"
      />

      {/* Active Agora Audio / Video Calling Modal */}
      {Boolean(activeCallType) && (
        <ActiveCallModal
          visible={Boolean(activeCallType)}
          onClose={() => setActiveCallType(null)}
          astrologer={{
            id: targetAstrologerId,
            name: targetAstrologerName,
            rating: 4.9,
            reviewsCount: 108,
            skills: ['Vedic Astrology', 'Kundli'],
            languages: ['Hindi', 'English'],
            experienceYears: 8,
            pricePerMin: effectiveRatePerMin,
            rawAvatarUrl: typeof partnerAvatar === 'string' ? partnerAvatar : '',
            avatarUrl: partnerAvatar || '/assets/astrologers/mentor_hero.jpg',
            pricing: {
              chatRate: effectiveRatePerMin,
              callRate: effectiveRatePerMin,
              videoRate: effectiveRatePerMin,
            },
            callEnabled: true,
            chatEnabled: true,
            isOnline: true,
          } as any}
          initialCallType={activeCallType || 'audio'}
          onCallCompleted={(data) => {
            setActiveCallType(null);
            setConcludedModalData({
              visible: true,
              mins: data.mins,
              billed: data.billed,
            });
          }}
        />
      )}

      {/* Devotee Vedic Kundli & Profile Details Modal */}
      <Modal
        visible={showDevoteeDetailsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowDevoteeDetailsModal(false)}
      >
        <View style={styles.devoteeModalOverlay}>
          <View style={[styles.devoteeModalCard, { maxHeight: '85%', paddingBottom: Math.max(insets.bottom, 16) }]}>
            {/* Modal Header */}
            <View style={styles.devoteeModalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={[styles.devoteeModalTitle, { fontSize: scaleFont(16) }]}>
                  Devotee Vedic Profile
                </Text>
                <Text style={[styles.devoteeModalSubtitle, { fontSize: scaleFont(11) }]}>
                  Kundli & Birth Sanctuary Records
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setShowDevoteeDetailsModal(false)}
                style={styles.devoteeModalCloseBtn}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              >
                <Ionicons name="close" size={scaleFont(22)} color="#64748B" />
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: scaleWidth(16) }}>
              {/* Devotee Banner */}
              <View style={[styles.devoteeBanner, { borderRadius: scaleWidth(12), padding: scaleWidth(14), marginBottom: scaleHeight(12) }]}>
                <View
                  style={[
                    styles.devoteeBannerAvatar,
                    { width: scaleWidth(52), height: scaleWidth(52), borderRadius: scaleWidth(26), overflow: 'hidden' },
                  ]}
                >
                  {partnerAvatar ? (
                    <Image source={{ uri: partnerAvatar }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                  ) : (
                    <Text style={{ fontSize: scaleFont(20), fontWeight: '700', color: '#800000' }}>
                      {(devoteeDetails?.fullName || currentUserName || 'D').charAt(0).toUpperCase()}
                    </Text>
                  )}
                </View>
                <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
                  <Text style={[styles.devoteeBannerName, { fontSize: scaleFont(16) }]} numberOfLines={1}>
                    {devoteeDetails?.fullName || currentUserName || 'Devotee'}
                  </Text>
                  <Text style={[styles.devoteeBannerSub, { fontSize: scaleFont(12) }]}>
                    Gotra: {devoteeDetails?.gotra || 'Not specified'} • {devoteeDetails?.gender || 'Not specified'}
                  </Text>
                  <Text style={[styles.devoteeBannerPhone, { fontSize: scaleFont(11.5) }]}>
                    📞 {devoteeDetails?.mobileNumber || devoteeDetails?.phone || 'Not specified'}
                  </Text>
                </View>
              </View>

              {/* Janam Kundli Birth Details */}
              <Text style={[styles.devoteeSectionTitle, { fontSize: scaleFont(13.5), marginBottom: scaleHeight(8) }]}>
                Birth Details (Janam Lagna)
              </Text>
              <View style={[styles.devoteeCardSection, { borderRadius: scaleWidth(10), padding: scaleWidth(12), marginBottom: scaleHeight(12) }]}>
                <View style={styles.devoteeInfoRow}>
                  <Text style={styles.devoteeInfoLabel}>Date of Birth:</Text>
                  <Text style={styles.devoteeInfoVal}>
                    {devoteeDetails?.dateOfBirth || 'Not specified'}
                  </Text>
                </View>
                <View style={styles.devoteeInfoRow}>
                  <Text style={styles.devoteeInfoLabel}>Time of Birth:</Text>
                  <Text style={styles.devoteeInfoVal}>
                    {devoteeDetails?.birthTime ? `${devoteeDetails.birthTime} ${devoteeDetails.birthPeriod || ''}` : 'Not specified'}
                  </Text>
                </View>
                <View style={[styles.devoteeInfoRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.devoteeInfoLabel}>Place of Birth:</Text>
                  <Text style={styles.devoteeInfoVal}>
                    {devoteeDetails?.birthPlace?.city
                      ? `${devoteeDetails.birthPlace.city}${devoteeDetails.birthPlace.state ? ', ' + devoteeDetails.birthPlace.state : ''}`
                      : 'Not specified'}
                  </Text>
                </View>
              </View>

              {/* Vedic Astrology Placements */}
              <Text style={[styles.devoteeSectionTitle, { fontSize: scaleFont(13.5), marginBottom: scaleHeight(8) }]}>
                Planetary Placements & Astrological Chart
              </Text>
              <View style={[styles.devoteeCardSection, { borderRadius: scaleWidth(10), padding: scaleWidth(12), marginBottom: scaleHeight(12) }]}>
                <View style={styles.devoteeInfoRow}>
                  <Text style={styles.devoteeInfoLabel}>Rashi (Moon Sign):</Text>
                  <Text style={styles.devoteeInfoVal}>
                    {devoteeDetails?.rashi || devoteeDetails?.kundli?.rashi || 'Not specified'}
                  </Text>
                </View>
                <View style={styles.devoteeInfoRow}>
                  <Text style={styles.devoteeInfoLabel}>Nakshatra:</Text>
                  <Text style={styles.devoteeInfoVal}>
                    {devoteeDetails?.nakshatra || devoteeDetails?.kundli?.nakshatra || 'Not specified'}
                  </Text>
                </View>
                <View style={styles.devoteeInfoRow}>
                  <Text style={styles.devoteeInfoLabel}>Lagna (Ascendant):</Text>
                  <Text style={styles.devoteeInfoVal}>
                    {devoteeDetails?.lagna || devoteeDetails?.kundli?.lagna || 'Not specified'}
                  </Text>
                </View>
                <View style={styles.devoteeInfoRow}>
                  <Text style={styles.devoteeInfoLabel}>Manglik Status:</Text>
                  <Text style={[styles.devoteeInfoVal, { color: devoteeDetails?.manglikStatus?.includes('Manglik') || devoteeDetails?.kundli?.manglik?.isManglik ? '#D97706' : '#15803D' }]}>
                    {devoteeDetails?.manglikStatus || (devoteeDetails?.kundli?.manglik?.isManglik ? 'Manglik' : 'Non-Manglik') || 'Not specified'}
                  </Text>
                </View>
                <View style={styles.devoteeInfoRow}>
                  <Text style={styles.devoteeInfoLabel}>Marital Status:</Text>
                  <Text style={styles.devoteeInfoVal}>
                    {devoteeDetails?.maritalStatus || 'Not specified'}
                  </Text>
                </View>
                <View style={styles.devoteeInfoRow}>
                  <Text style={styles.devoteeInfoLabel}>Occupation:</Text>
                  <Text style={styles.devoteeInfoVal}>
                    {devoteeDetails?.occupation || 'Not specified'}
                  </Text>
                </View>
                <View style={[styles.devoteeInfoRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.devoteeInfoLabel}>Primary Concern:</Text>
                  <Text style={styles.devoteeInfoVal}>
                    {devoteeDetails?.primaryConcern || 'Not specified'}
                  </Text>
                </View>
              </View>

              {/* Consultation Context */}
              <Text style={[styles.devoteeSectionTitle, { fontSize: scaleFont(13.5), marginBottom: scaleHeight(8) }]}>
                Consultation Session Info
              </Text>
              <View style={[styles.devoteeCardSection, { borderRadius: scaleWidth(10), padding: scaleWidth(12) }]}>
                <View style={styles.devoteeInfoRow}>
                  <Text style={styles.devoteeInfoLabel}>Consultation ID:</Text>
                  <Text style={styles.devoteeInfoVal}>{sessionId || 'CHAT-77102'}</Text>
                </View>
                <View style={styles.devoteeInfoRow}>
                  <Text style={styles.devoteeInfoLabel}>Channel & Rate:</Text>
                  <Text style={styles.devoteeInfoVal}>Live Chat • ₹{effectiveRatePerMin}/min</Text>
                </View>
                <View style={[styles.devoteeInfoRow, { borderBottomWidth: 0 }]}>
                  <Text style={styles.devoteeInfoLabel}>Status:</Text>
                  <Text style={[styles.devoteeInfoVal, { color: isSessionActive ? '#15803D' : '#64748B', fontWeight: '700' }]}>
                    {isSessionActive ? 'Active Consultation' : 'Concluded'}
                  </Text>
                </View>
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Fullscreen Chat Image Viewer Modal */}
      {(() => {
        const imgStrings = resolveLocalizedMap(IMAGE_VIEWER_TRANSLATIONS, currentLanguage);
        return (
          <Modal
            visible={Boolean(fullScreenImage)}
            transparent={true}
            statusBarTranslucent={true}
            navigationBarTranslucent={true}
            animationType="fade"
            onRequestClose={() => setFullScreenImage(null)}
          >
            <View style={styles.fullScreenImageOverlay}>
              <TouchableOpacity
                style={StyleSheet.absoluteFill}
                activeOpacity={1}
                onPress={() => setFullScreenImage(null)}
              />

              {/* Top Controls Bar */}
              <View
                style={[
                  styles.fullScreenImageTopBar,
                  {
                    paddingTop: Math.max(insets.top, scaleHeight(16)) + scaleHeight(8),
                    paddingHorizontal: scaleWidth(16),
                    paddingBottom: scaleHeight(12),
                  },
                ]}
              >
                <View style={{ flex: 1, marginRight: scaleWidth(12) }}>
                  {Boolean(fullScreenImage?.senderName) && (
                    <Text
                      style={[styles.fullScreenImageSender, { fontSize: scaleFont(14.5) }]}
                      numberOfLines={1}
                    >
                      {fullScreenImage?.senderName}
                    </Text>
                  )}
                  {Boolean(fullScreenImage?.time) && (
                    <Text style={[styles.fullScreenImageTime, { fontSize: scaleFont(11.5) }]}>
                      {fullScreenImage?.time}
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  onPress={() => setFullScreenImage(null)}
                  activeOpacity={0.8}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                  accessibilityLabel={imgStrings.close}
                  style={[
                    styles.fullScreenImageCloseBtn,
                    {
                      width: scaleWidth(40),
                      height: scaleWidth(40),
                      borderRadius: scaleWidth(20),
                    },
                  ]}
                >
                  <Ionicons name="close" size={scaleFont(22)} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              {/* Image Viewport */}
              <View
                pointerEvents="box-none"
                style={{
                  flex: 1,
                  width: rawWidth,
                  alignItems: 'center',
                  justifyContent: 'center',
                  paddingBottom: Math.max(insets.bottom, scaleHeight(24)),
                  paddingHorizontal: scaleWidth(8),
                }}
              >
                {fullScreenImageLoading && !fullScreenImageError && (
                  <View style={styles.fullScreenImageStateBox}>
                    <ActivityIndicator size="large" color="#FDE68A" />
                    <Text style={[styles.fullScreenImageStateText, { fontSize: scaleFont(13) }]}>
                      {imgStrings.loading}
                    </Text>
                  </View>
                )}

                {fullScreenImageError ? (
                  <View style={styles.fullScreenImageStateBox}>
                    <Ionicons name="image-outline" size={scaleFont(40)} color="#94A3B8" />
                    <Text style={[styles.fullScreenImageStateText, { fontSize: scaleFont(13.5) }]}>
                      {imgStrings.failed}
                    </Text>
                  </View>
                ) : fullScreenImage?.url ? (
                  <Image
                    source={{ uri: fullScreenImage.url }}
                    onLoadStart={() => setFullScreenImageLoading(true)}
                    onLoad={() => setFullScreenImageLoading(false)}
                    onLoadEnd={() => setFullScreenImageLoading(false)}
                    onError={() => {
                      setFullScreenImageLoading(false);
                      setFullScreenImageError(true);
                    }}
                    style={{
                      width: rawWidth - scaleWidth(16),
                      height: rawHeight - insets.top - insets.bottom - scaleHeight(100),
                    }}
                    resizeMode="contain"
                  />
                ) : null}
              </View>
            </View>
          </Modal>
        );
      })()}

      {/* Quick Recharge Modal */}
      <Modal
        visible={showQuickRechargeModal}
        transparent={true}
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        animationType="fade"
        onRequestClose={() => setShowQuickRechargeModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center', padding: scaleWidth(20) }}>
          <View style={{ backgroundColor: '#FFFFFF', borderRadius: scaleWidth(16), padding: scaleWidth(20), width: '100%', maxWidth: 360 }}>
            <Text style={{ fontSize: scaleFont(16), fontWeight: '700', color: '#1E293B', marginBottom: scaleHeight(4) }}>
              Quick Consultation Top-up
            </Text>
            <Text style={{ fontSize: scaleFont(12), color: '#64748B', marginBottom: scaleHeight(16) }}>
              Add credits instantly to prevent consultation interruption. Current balance: ₹{devoteeBalance}.
            </Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: scaleWidth(8), marginBottom: scaleHeight(16) }}>
              {[100, 250, 500, 1000].map((amt) => (
                <TouchableOpacity
                  key={amt}
                  onPress={() => handleQuickRecharge(amt)}
                  disabled={isRecharging}
                  style={{
                    flex: 1,
                    minWidth: '45%',
                    backgroundColor: '#FFF7ED',
                    borderWidth: 1.5,
                    borderColor: '#FED7AA',
                    borderRadius: scaleWidth(10),
                    paddingVertical: scaleHeight(12),
                    alignItems: 'center',
                  }}
                >
                  <Text style={{ fontSize: scaleFont(15), fontWeight: '700', color: '#C2410C' }}>
                    +₹{amt}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TouchableOpacity
              onPress={() => setShowQuickRechargeModal(false)}
              disabled={isRecharging}
              style={{
                alignItems: 'center',
                paddingVertical: scaleHeight(10),
              }}
            >
              <Text style={{ color: '#64748B', fontSize: scaleFont(13), fontWeight: '600' }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Devotee Profile Incomplete Modal */}
      {(() => {
        const cpStrings = getCompleteProfileStrings(currentLanguage);
        return (
          <Modal
            visible={profileIncompleteModal}
            transparent={true}
            animationType="fade"
            onRequestClose={() => setProfileIncompleteModal(false)}
          >
            <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: scaleWidth(20) }}>
              <View style={{ backgroundColor: '#FFFFFF', borderRadius: scaleWidth(16), padding: scaleWidth(20), width: '100%', maxWidth: 360, alignItems: 'center' }}>
                <View style={{ width: scaleWidth(52), height: scaleWidth(52), borderRadius: scaleWidth(26), backgroundColor: '#FEF3C7', alignItems: 'center', justifyContent: 'center', marginBottom: scaleHeight(12) }}>
                  <Ionicons name="person-outline" size={scaleFont(26)} color="#D97706" />
                </View>
                <Text style={{ fontSize: scaleFont(16), fontWeight: '700', color: '#1E293B', textAlign: 'center', marginBottom: scaleHeight(6) }}>
                  {cpStrings.title}
                </Text>
                <Text style={{ fontSize: scaleFont(12.5), color: '#64748B', textAlign: 'center', lineHeight: scaleFont(18), marginBottom: scaleHeight(18) }}>
                  {cpStrings.desc}
                </Text>
                <TouchableOpacity
                  onPress={() => {
                    setProfileIncompleteModal(false);
                    if (onNavigateProfile) onNavigateProfile(missingProfileTab);
                    else if (onBackPress) onBackPress();
                  }}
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
                <TouchableOpacity
                  onPress={() => {
                    setProfileIncompleteModal(false);
                    if (onBackPress) onBackPress();
                  }}
                  style={{ paddingVertical: scaleHeight(8) }}
                >
                  <Text style={{ color: '#94A3B8', fontSize: scaleFont(12.5), fontWeight: '600' }}>{cpStrings.back}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        );
      })()}
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#EBE5DF',
  },
  backBtn: {
    padding: 4,
    marginRight: 6,
  },
  headerAvatarCircle: {
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#E9D5FF',
    overflow: 'hidden',
  },
  headerAvatarInitial: {
    fontFamily: typography.serifSemiBold,
    color: '#7E22CE',
    fontWeight: '700',
  },
  partnerInfoCol: {
    flex: 1,
  },
  partnerNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  partnerName: {
    fontFamily: typography.serifSemiBold,
    color: colors.primary,
    fontWeight: '700',
  },
  verifiedBadge: {
    marginLeft: 5,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  liveGreenDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  timerText: {
    fontFamily: typography.sansMedium,
    color: '#6A5F56',
  },
  devoteeDetailsBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF7ED',
    borderWidth: 1,
    borderColor: '#FED7AA',
    borderRadius: 6,
  },
  devoteeDetailsBtnText: {
    fontFamily: typography.sansSemiBold,
    color: '#800000',
    fontWeight: '700',
  },
  endBtn: {
    backgroundColor: '#FEE2E2',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  endBtnText: {
    fontFamily: typography.sansSemiBold,
    color: '#DC2626',
    fontWeight: '700',
  },
  endedNoticeBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  endedNoticeText: {
    fontFamily: typography.sansMedium,
    color: '#64748B',
  },
  systemMessageContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  systemMessageCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    maxWidth: '92%',
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  systemBadgeText: {
    fontFamily: typography.sansBold,
    color: '#B45309',
    fontWeight: '700',
    marginBottom: 4,
  },
  systemMessageText: {
    fontFamily: typography.sansRegular,
    color: '#374151',
  },
  systemMessageTime: {
    fontFamily: typography.sansRegular,
    color: '#9CA3AF',
    alignSelf: 'flex-end',
  },
  devoteeModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  devoteeModalCard: {
    backgroundColor: '#FAF8F5',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    overflow: 'hidden',
  },
  devoteeModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(212, 175, 55, 0.25)',
    backgroundColor: '#FFFFFF',
  },
  devoteeModalTitle: {
    fontFamily: typography.serifBold,
    color: '#800000',
    fontWeight: '700',
  },
  devoteeModalSubtitle: {
    fontFamily: typography.sansMedium,
    color: '#64748B',
    marginTop: 2,
  },
  devoteeModalCloseBtn: {
    padding: 4,
  },
  devoteeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  devoteeBannerAvatar: {
    backgroundColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  devoteeBannerName: {
    fontFamily: typography.serifBold,
    color: '#1E293B',
    fontWeight: '700',
  },
  devoteeBannerSub: {
    fontFamily: typography.sansMedium,
    color: '#64748B',
    marginTop: 2,
  },
  devoteeBannerPhone: {
    fontFamily: typography.sansMedium,
    color: '#800000',
    marginTop: 2,
  },
  devoteeSectionTitle: {
    fontFamily: typography.serifSemiBold,
    color: '#800000',
    fontWeight: '700',
  },
  devoteeCardSection: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  devoteeInfoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  devoteeInfoLabel: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
    fontSize: 13,
  },
  devoteeInfoVal: {
    fontFamily: typography.sansMedium,
    color: '#1E293B',
    fontSize: 13,
    fontWeight: '600',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 10,
    fontFamily: typography.sansMedium,
    color: '#6A5F56',
  },
  messagesList: {
    paddingVertical: 14,
  },
  messageRow: {
    marginVertical: 4,
    flexDirection: 'row',
  },
  messageRowLeft: {
    justifyContent: 'flex-start',
  },
  messageRowRight: {
    justifyContent: 'flex-end',
  },
  bubble: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  bubbleLeft: {
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 3,
    borderWidth: 1,
    borderColor: '#EFEAE4',
  },
  bubbleRight: {
    backgroundColor: '#8B1E3F',
    borderBottomRightRadius: 3,
  },
  senderNameLabel: {
    fontFamily: typography.sansSemiBold,
    color: '#B45309',
    marginBottom: 4,
    fontWeight: '700',
  },
  messageText: {
    fontFamily: typography.sansRegular,
  },
  messageTextLeft: {
    color: '#1C1917',
  },
  messageTextRight: {
    color: '#FFFFFF',
  },
  messageTime: {
    fontFamily: typography.sansRegular,
    alignSelf: 'flex-end',
  },
  messageTimeLeft: {
    color: '#8E8E93',
  },
  messageTimeRight: {
    color: '#FCD34D',
  },
  suggestionsContainer: {
    paddingVertical: 6,
    backgroundColor: '#FAF7F2',
  },
  suggestionPill: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E6DFD5',
    marginRight: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  suggestionText: {
    fontFamily: typography.sansMedium,
    color: '#78350F',
  },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EBE5DF',
  },
  imagePickBtn: {},
  textInput: {
    flex: 1,
    backgroundColor: '#F5F2EC',
    borderRadius: 20,
    paddingHorizontal: 16,
    paddingVertical: 8,
    fontFamily: typography.sansRegular,
    color: '#1C1917',
    marginRight: 10,
  },
  sendBtn: {
    backgroundColor: '#D99426',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#D99426',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 3,
    elevation: 2,
  },
  fullScreenImageOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.96)',
  },
  fullScreenImageTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  fullScreenImageSender: {
    fontFamily: typography.serifSemiBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  fullScreenImageTime: {
    fontFamily: typography.sansRegular,
    color: '#CBD5E1',
    marginTop: 2,
  },
  fullScreenImageCloseBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullScreenImageStateBox: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
  },
  fullScreenImageStateText: {
    fontFamily: typography.sansMedium,
    color: '#E2E8F0',
  },
});

export default ConsultationChatScreen;
