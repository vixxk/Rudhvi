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
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { useResponsive } from '../../../../theme/useResponsive';
import {
  isNativeSpeechSupported,
  requestSpeechPermissions,
  startNativeSpeech,
  stopNativeSpeech,
  abortNativeSpeech,
  subscribeSpeechEvents,
} from '../../../../services/safeSpeechRecognition';

interface VoiceSearchModalProps {
  visible: boolean;
  onClose: () => void;
  onSelectQuery: (query: string) => void;
  currentLanguage?: string;
}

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
  speakNow: string;
  tapToStop: string;
  tapToSpeak: string;
  searchingFor: string;
  expoGoNotice: string;
  hintExamples: string[];
}

const VOICE_I18N: Record<string, VoiceModalStrings> = {
  English: {
    listening: 'Listening...',
    speakNow: 'Speak clearly into your microphone',
    tapToStop: 'Tap mic when finished',
    tapToSpeak: 'Tap mic to start speaking',
    searchingFor: 'Searching for:',
    expoGoNotice: 'Voice recognition enabled in built APK. Tap any topic below to search:',
    hintExamples: ['Ganesh Puja', 'Rudraksha Mala', 'Mesh Rashifal', 'Navgrah Shanti'],
  },
  'हिन्दी (Hindi)': {
    listening: 'सुन रहे हैं...',
    speakNow: 'कृपया साफ़ आवाज़ में बोलें',
    tapToStop: 'समाप्त करने के लिए माइक दबाएं',
    tapToSpeak: 'बोलने के लिए माइक दबाएं',
    searchingFor: 'खोज रहे हैं:',
    expoGoNotice: 'बिल्ट ऐप में वॉयस सक्रिय है। खोजने के लिए नीचे विषय चुनें:',
    hintExamples: ['गणेश पूजा', 'रुद्राक्ष माला', 'मेष राशिफल', 'नवग्रह शांति'],
  },
  'বাংলা (Bengali)': {
    listening: 'শুনছি...',
    speakNow: 'স্পষ্টভাবে কথা বলুন',
    tapToStop: 'থামতে মাইকে ট্যাপ করুন',
    tapToSpeak: 'বলতে মাইকে ট্যাপ করুন',
    searchingFor: 'অনুসন্ধান করা হচ্ছে:',
    expoGoNotice: 'বিল্ট অ্যাপে ভয়েস সক্রিয়। অনুসন্ধান করতে নীচে ট্যাপ করুন:',
    hintExamples: ['গণেশ পূজা', 'রুদ্রাক্ষ মালা', 'মেষ রাশিফল', 'নবগ্রহ শান্তি'],
  },
  'తెలుగు (Telugu)': {
    listening: 'వింటున్నాము...',
    speakNow: 'స్పష్టంగా మాట్లాడండి',
    tapToStop: 'ముగించడానికి మైక్‌పై నొక్కండి',
    tapToSpeak: 'మాట్లాడటానికి మైక్‌పై నొక్కండి',
    searchingFor: 'శోధిస్తోంది:',
    expoGoNotice: 'బిల్డ్ యాప్‌లో వాయిస్ అందుబాటులో ఉంది. శోధించడానికి ఎంచుకోండి:',
    hintExamples: ['గణేష్ పూజ', 'రుద్రాక్ష మాల', 'మేష రాశిఫలాలు', 'నవగ్రహ శాంతి'],
  },
  'मराठी (Marathi)': {
    listening: 'ऐकत आहोत...',
    speakNow: 'कृपया स्पष्ट आवाजात बोला',
    tapToStop: 'थांबवण्यासाठी माइक दाबा',
    tapToSpeak: 'बोलण्यासाठी माइक दाबा',
    searchingFor: 'शोधत आहे:',
    expoGoNotice: 'बिल्ट अॅपमध्ये व्हॉइस सक्रिय आहे. शोधण्यासाठी खाली निवडा:',
    hintExamples: ['गणेश पूजा', 'रुद्राक्ष माळ', 'मेष राशीभविष्य', 'नवग्रह शांती'],
  },
  'தமிழ் (Tamil)': {
    listening: 'கேட்கிறது...',
    speakNow: 'தெளிவாகப் பேசுங்கள்',
    tapToStop: 'நிறுத்த மைக்கை தட்டவும்',
    tapToSpeak: 'பேச மைக்கை தட்டவும்',
    searchingFor: 'தேடுகிறது:',
    expoGoNotice: 'பில்ட் பயன்பாட்டில் குரல் செயலில் உள்ளது. தேர்ந்தெடுக்கவும்:',
    hintExamples: ['விநாயகர் பூஜை', 'ருத்ராட்ச மாலை', 'மேஷ ராசி பலன்', 'நவகிரக சாந்தி'],
  },
  'ગુજરાતી (Gujarati)': {
    listening: 'સાંભળી રહ્યા છીએ...',
    speakNow: 'કૃપા કરીને સ્પષ્ટ રીતે બોલો',
    tapToStop: 'બંધ કરવા માઇક પર ટેપ કરો',
    tapToSpeak: 'બોલવા માટે માઇક દબાવો',
    searchingFor: 'શોધી રહ્યું છે:',
    expoGoNotice: 'બિલ્ટ એપમાં વૉઇસ સક્ષમ છે. શોધવા માટે નીચે ક્લિક કરો:',
    hintExamples: ['ગણેશ પૂજા', 'રુદ્રાક્ષ માળા', 'મેષ રાશિફળ', 'નવગ્રહ શાંતિ'],
  },
  'ಕನ್ನಡ (Kannada)': {
    listening: 'ಆಲಿಸುತ್ತಿದ್ದೇವೆ...',
    speakNow: 'ಸ್ಪಷ್ಟವಾಗಿ ಮಾತನಾಡಿ',
    tapToStop: 'ನಿಲ್ಲಿಸಲು ಮೈಕ್ ಮೇಲೆ ಸ್ಪರ್ಶಿಸಿ',
    tapToSpeak: 'ಮಾತನಾಡಲು ಮೈಕ್ ಒತ್ತಿರಿ',
    searchingFor: 'ಹುಡುಕಲಾಗುತ್ತಿದೆ:',
    expoGoNotice: 'ಬಿಲ್ಟ್ ಆ್ಯಪ್‌ನಲ್ಲಿ ಧ್ವನಿ ಸಕ್ರಿಯವಾಗಿದೆ. ಕೆಳಗೆ ಆಯ್ಕೆಮಾಡಿ:',
    hintExamples: ['ಗಣೇಶ ಪೂಜೆ', 'ರುದ್ರಾಕ್ಷಿ ಮಾಲೆ', 'ಮೇಷ ರಾಶಿ ಭವಿಷ್ಯ', 'ನವಗ್ರಹ ಶಾಂತಿ'],
  },
  'മലയാളം (Malayalam)': {
    listening: 'കേൾക്കുന്നു...',
    speakNow: 'വ്യക്തമായി സംസാരിക്കുക',
    tapToStop: 'നിർത്താൻ മൈക്കിൽ അമർത്തുക',
    tapToSpeak: 'സംസാരിക്കാൻ മൈക്കിൽ അമർത്തുക',
    searchingFor: 'തിരയുന്നു:',
    expoGoNotice: 'ബിൽറ്റ് ആപ്പിൽ വോയ്സ് ലഭ്യമാണ്. തിരയാൻ തിരഞ്ഞെടുക്കുക:',
    hintExamples: ['ഗണേശ പൂജ', 'രുദ്രാക്ഷ മാല', 'മേടം രാശിഫലം', 'നവഗ്രഹ ശാന്തി'],
  },
  'ਪੰਜਾਬੀ (Punjabi)': {
    listening: 'ਸੁਣ ਰਹੇ ਹਾਂ...',
    speakNow: 'ਕਿਰਪਾ ਕਰਕੇ ਸਾਫ਼ ਬੋਲੋ',
    tapToStop: 'ਰੋਕਣ ਲਈ ਮਾਈਕ ਦਬਾਓ',
    tapToSpeak: 'ਬੋਲਣ ਲਈ ਮਾਈਕ ਦਬਾਓ',
    searchingFor: 'ਖੋਜ ਕਰ ਰਹੇ ਹਾਂ:',
    expoGoNotice: 'ਬਿਲਟ ਐਪ ਵਿੱਚ ਵੌਇਸ ਸਰਗਰਮ ਹੈ। ਹੇਠਾਂ ਦਿੱਤੇ ਵਿਸ਼ੇ ਚੁਣੋ:',
    hintExamples: ['ਗਣੇਸ਼ ਪੂਜਾ', 'ਰੁਦਰਾਕਸ਼ ਮਾਲਾ', 'ਮੇਖ ਰਾਸ਼ੀਫਲ', 'ਨਵਗ੍ਰਹਿ ਸ਼ਾਂਤੀ'],
  },
  'ଓଡ଼ିଆ (Odia)': {
    listening: 'ଶୁଣୁଛୁ...',
    speakNow: 'ଦୟାକରି ସ୍ପଷ୍ଟ ଭାବରେ କୁହନ୍ତୁ',
    tapToStop: 'ବନ୍ଦ କରିବାକୁ ମାଇକ୍ ଦବାନ୍ତୁ',
    tapToSpeak: 'କହିବାକୁ ମାଇକ୍ ଦବାନ୍ତୁ',
    searchingFor: 'ସନ୍ଧାନ କରାଯାଉଛି:',
    expoGoNotice: 'ବିଲ୍ଟ ଆପରେ ଭଏସ୍ ସକ୍ରିୟ। ଖୋଜିବା ପାଇଁ ତଳେ ଚୟନ କରନ୍ତୁ:',
    hintExamples: ['ଗଣେଶ ପୂଜା', 'ରୁଦ୍ରାକ୍ଷ ମାଳା', 'ମେଷ ରାଶିଫଳ', 'ନବଗ୍ରହ ଶାନ୍ତି'],
  },
};

const getVoiceStrings = (lang?: string): VoiceModalStrings => {
  if (!lang) return VOICE_I18N['English'];
  for (const [key, value] of Object.entries(VOICE_I18N)) {
    if (lang.includes(key) || key.includes(lang)) {
      return value;
    }
  }
  return VOICE_I18N['English'];
};

export default function VoiceSearchModal({
  visible,
  onClose,
  onSelectQuery,
  currentLanguage = 'English',
}: VoiceSearchModalProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();
  const strings = getVoiceStrings(currentLanguage);

  const [transcript, setTranscript] = useState<string>('');
  const [isListening, setIsListening] = useState<boolean>(false);
  const [isSearching, setIsSearching] = useState<boolean>(false);

  const transcriptRef = useRef<string>('');
  const webRecognitionRef = useRef<any>(null);
  const autoSearchTimerRef = useRef<any>(null);
  const isExecutingRef = useRef<boolean>(false);

  // Animations
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const ringAnim = useRef(new Animated.Value(0.7)).current;
  const ringAnim2 = useRef(new Animated.Value(0.5)).current;
  const bar1Anim = useRef(new Animated.Value(0.4)).current;
  const bar2Anim = useRef(new Animated.Value(0.9)).current;
  const bar3Anim = useRef(new Animated.Value(0.5)).current;
  const bar4Anim = useRef(new Animated.Value(0.8)).current;

  // Clean and trigger automated search
  const executeSearch = useCallback(
    (queryToSearch: string) => {
      const clean = queryToSearch.trim();
      if (!clean || isExecutingRef.current) return;
      isExecutingRef.current = true;

      setIsSearching(true);
      setIsListening(false);

      if (autoSearchTimerRef.current) {
        clearTimeout(autoSearchTimerRef.current);
        autoSearchTimerRef.current = null;
      }

      // Stop recognizers
      abortNativeSpeech();
      if (webRecognitionRef.current) {
        try {
          webRecognitionRef.current.abort();
        } catch {}
      }

      setTimeout(() => {
        onSelectQuery(clean);
        onClose();
        setIsSearching(false);
        isExecutingRef.current = false;
      }, 350);
    },
    [onSelectQuery, onClose]
  );

  // Subscribe to native speech recognition events (Active in Standalone APK/Dev Client)
  useEffect(() => {
    if (!visible) return;

    const unsubscribe = subscribeSpeechEvents({
      onStart: () => {
        setIsListening(true);
      },
      onResult: (result) => {
        const raw = result.transcript || '';
        if (raw) {
          setTranscript(raw);
          transcriptRef.current = raw;
          if (autoSearchTimerRef.current) {
            clearTimeout(autoSearchTimerRef.current);
          }
          if (result.isFinal) {
            autoSearchTimerRef.current = setTimeout(() => {
              executeSearch(raw);
            }, 550);
          }
        }
      },
      onEnd: () => {
        setIsListening(false);
        if (transcriptRef.current && transcriptRef.current.trim().length > 0 && !autoSearchTimerRef.current) {
          autoSearchTimerRef.current = setTimeout(() => {
            executeSearch(transcriptRef.current);
          }, 500);
        }
      },
      onError: (err) => {
        if (err?.error !== 'no-speech') {
          console.warn('Native speech recognition event error:', err);
        }
        setIsListening(false);
      },
    });

    return () => {
      unsubscribe();
    };
  }, [visible, executeSearch]);

  // Start Speech Recognition
  const startSpeechRecognition = useCallback(async () => {
    setTranscript('');
    transcriptRef.current = '';
    setIsSearching(false);
    isExecutingRef.current = false;

    if (autoSearchTimerRef.current) {
      clearTimeout(autoSearchTimerRef.current);
      autoSearchTimerRef.current = null;
    }

    const langCode = getSpeechLanguageCode(currentLanguage);

    // 1. Primary: Native on-device engine (Standalone APK / iOS IPA)
    if (isNativeSpeechSupported()) {
      try {
        const granted = await requestSpeechPermissions();
        if (granted) {
          startNativeSpeech({
            lang: langCode,
            interimResults: true,
            continuous: false,
          });
          setIsListening(true);
          return;
        } else {
          console.warn('Microphone permission not granted for voice search');
        }
      } catch (err) {
        console.warn('Native speech recognition start failed:', err);
      }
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

        const recognition = new WebSpeech();
        recognition.continuous = false;
        recognition.interimResults = true;
        recognition.maxAlternatives = 1;
        recognition.lang = langCode;

        recognition.onstart = () => setIsListening(true);
        recognition.onresult = (event: any) => {
          let final = '';
          for (let i = 0; i < event.results.length; ++i) {
            final += event.results[i][0].transcript;
          }
          if (final) {
            setTranscript(final);
            transcriptRef.current = final;
            if (autoSearchTimerRef.current) {
              clearTimeout(autoSearchTimerRef.current);
            }
            autoSearchTimerRef.current = setTimeout(() => {
              executeSearch(final.trim());
            }, 600);
          }
        };
        recognition.onerror = () => setIsListening(false);
        recognition.onspeechend = () => setIsListening(false);
        recognition.onend = () => {
          setIsListening(false);
          if (transcriptRef.current && transcriptRef.current.trim().length > 0 && !autoSearchTimerRef.current) {
            autoSearchTimerRef.current = setTimeout(() => {
              executeSearch(transcriptRef.current.trim());
            }, 500);
          }
        };

        webRecognitionRef.current = recognition;
        recognition.start();
        return;
      } catch (err: any) {
        console.warn('Web speech fallback failed:', err);
      }
    }

    setIsListening(true);
  }, [currentLanguage, executeSearch]);

  const stopRecognition = useCallback(() => {
    setIsListening(false);
    stopNativeSpeech();
    if (webRecognitionRef.current) {
      try {
        webRecognitionRef.current.stop();
      } catch {}
    }
  }, []);

  const abortRecognition = useCallback(() => {
    setIsListening(false);
    abortNativeSpeech();
    if (webRecognitionRef.current) {
      try {
        webRecognitionRef.current.abort();
      } catch {}
    }
  }, []);

  // Modal lifecycle & pulse animations
  useEffect(() => {
    if (visible) {
      startSpeechRecognition();

      const pulse = Animated.loop(
        Animated.sequence([
          Animated.parallel([
            Animated.timing(pulseAnim, {
              toValue: 1.15,
              duration: 700,
              useNativeDriver: true,
            }),
            Animated.timing(ringAnim, {
              toValue: 1.35,
              duration: 700,
              useNativeDriver: true,
            }),
            Animated.timing(ringAnim2, {
              toValue: 1.55,
              duration: 700,
              useNativeDriver: true,
            }),
            Animated.timing(bar1Anim, { toValue: 1.0, duration: 350, useNativeDriver: true }),
            Animated.timing(bar2Anim, { toValue: 0.4, duration: 450, useNativeDriver: true }),
            Animated.timing(bar3Anim, { toValue: 1.1, duration: 400, useNativeDriver: true }),
            Animated.timing(bar4Anim, { toValue: 0.3, duration: 500, useNativeDriver: true }),
          ]),
          Animated.parallel([
            Animated.timing(pulseAnim, {
              toValue: 1,
              duration: 700,
              useNativeDriver: true,
            }),
            Animated.timing(ringAnim, {
              toValue: 0.8,
              duration: 700,
              useNativeDriver: true,
            }),
            Animated.timing(ringAnim2, {
              toValue: 0.9,
              duration: 700,
              useNativeDriver: true,
            }),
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
        if (autoSearchTimerRef.current) {
          clearTimeout(autoSearchTimerRef.current);
          autoSearchTimerRef.current = null;
        }
        abortRecognition();
      };
    } else {
      abortRecognition();
      setTranscript('');
      transcriptRef.current = '';
      setIsSearching(false);
    }
  }, [
    visible,
    startSpeechRecognition,
    abortRecognition,
    pulseAnim,
    ringAnim,
    ringAnim2,
    bar1Anim,
    bar2Anim,
    bar3Anim,
    bar4Anim,
  ]);

  const handleMicToggle = () => {
    if (isListening) {
      stopRecognition();
      if (transcript.trim()) {
        executeSearch(transcript);
      }
    } else {
      startSpeechRecognition();
    }
  };

  const waveBars = [bar1Anim, bar2Anim, bar3Anim, bar4Anim, bar3Anim, bar2Anim, bar1Anim];

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <TouchableWithoutFeedback onPress={onClose}>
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
                onPress={onClose}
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
                      color: isListening ? colors.primary : '#475569',
                    },
                  ]}
                >
                  {isListening ? strings.listening : strings.tapToSpeak}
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
                  {isListening ? strings.speakNow : strings.tapToSpeak}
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
                        backgroundColor: isListening ? colors.primary : '#64748B',
                        transform: [{ scale: isListening ? pulseAnim : 1 }],
                      },
                    ]}
                  >
                    {isSearching ? (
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
  },
  titleText: {
    fontWeight: '700',
    fontFamily: 'serif',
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
