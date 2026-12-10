import React, { useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  TextInput,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Astrologer } from '../../../../types/astrologer';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { getTranslation } from '../../../../i18n/translations';
import SunLogo from '../../UserDashboard/components/SunLogo';
import { resolveAstrologerAvatar } from '../../../../utils/astrologerImageUtils';
import { scheduleConsultationApi } from '../../../../api/apiClient';
import { useAuth } from '../../../../context/AuthContext';
import KeyboardAwareModal from '../../common/KeyboardAwareModalContainer';

const MODE_SWITCHER_TRANSLATIONS: Record<string, {
  liveTitle: string;
  liveSub: string;
  scheduleTitle: string;
  scheduleSub: string;
  purposeLabel?: string;
  purposePlaceholder?: string;
  purposeSummaryPrefix?: string;
  doneLabel?: string;
  audioCallLabel?: string;
  videoCallLabel?: string;
  offlineNotice?: string;
}> = {
  English: {
    liveTitle: 'Start Live Now',
    liveSub: 'Instant Connect',
    scheduleTitle: 'Schedule for Later',
    scheduleSub: 'Book Future Slot',
    purposeLabel: '3. Purpose / Topic (Optional)',
    purposePlaceholder: 'e.g., Career guidance, Kundli matching, health...',
    purposeSummaryPrefix: 'Purpose',
    doneLabel: 'Done',
    audioCallLabel: 'Audio Call',
    videoCallLabel: 'Video Call',
    offlineNotice: 'Currently offline — schedule a consultation slot for later',
  },
  'हिन्दी (Hindi)': {
    liveTitle: 'अभी लाइव शुरू करें',
    liveSub: 'तुरंत जुड़ें',
    scheduleTitle: 'बाद के लिए समय तय करें',
    scheduleSub: 'स्लॉट बुक करें',
    offlineNotice: 'अभी ऑफ़लाइन हैं — बाद के लिए परामर्श स्लॉट शेड्यूल करें',
  },
  'বাংলা (Bengali)': {
    liveTitle: 'এখনই লাইভ শুরু করুন',
    liveSub: 'তাত্ক্ষণিক সংযোগ',
    scheduleTitle: 'পরের জন্য সময় নির্ধারণ করুন',
    scheduleSub: 'স্লট বুক করুন',
    offlineNotice: 'বর্তমানে অফলাইন — পরের জন্য পরামর্শ স্লট বুক করুন',
  },
  'తెలుగు (Telugu)': {
    liveTitle: 'ఇప్పుడే లైవ్ ప్రారంభించండి',
    liveSub: 'తక్షణ కనెక్ట్',
    scheduleTitle: 'తర్వాత కోసం షెడ్యూల్ చేయండి',
    scheduleSub: 'స్లాట్ బుక్ చేయండి',
    offlineNotice: 'ప్రస్తుతం ఆఫ్‌లైన్‌లో ఉన్నారు — తర్వాత కోసం స్లాట్ షెడ్యూల్ చేయండి',
  },
  'मराठी (Marathi)': {
    liveTitle: 'आता थेट सुरू करा',
    liveSub: 'त्वरित जोडा',
    scheduleTitle: 'नंतरसाठी शेड्यूल करा',
    scheduleSub: 'स्लॉट बुक करा',
    offlineNotice: 'सध्या ऑफलाइन आहेत — नंतरसाठी सल्लामसलत स्लॉट बुक करा',
  },
  'தமிழ் (Tamil)': {
    liveTitle: 'இப்போது நேரலையைத் தொடங்குங்கள்',
    liveSub: 'உடனடி இணைப்பு',
    scheduleTitle: 'பின்னர் திட்டமிடுங்கள்',
    scheduleSub: 'ஸ்லாட்டை பதிவு செய்யுங்கள்',
    offlineNotice: 'தற்போது ஆஃப்லைனில் உள்ளார் — பின்னரான நேரத்தை முன்பதிவு செய்யுங்கள்',
  },
  'ગુજરાતી (Gujarati)': {
    liveTitle: 'હવે લાઇવ શરૂ કરો',
    liveSub: 'ત્વરિત જોડાઓ',
    scheduleTitle: 'પછી માટે શેડ્યૂલ કરો',
    scheduleSub: 'સ્લોટ બુક કરો',
    purposeLabel: '3. હેતુ / વિષય (વૈકલ્પિક)',
    purposePlaceholder: 'દા.ત.: કારકિર્દી માર્ગદર્શન, કુંડળી મિલન, આરોગ્ય...',
    purposeSummaryPrefix: 'હેતુ',
    offlineNotice: 'હાલમાં ઓફલાઇન છે — પછી માટે પરામર્શ સ્લોટ શેડ્યૂલ કરો',
  },
  'ಕನ್ನಡ (Kannada)': {
    liveTitle: 'ಈಗಲೇ ಲೈವ್ ಪ್ರಾರಂಭಿಸಿ',
    liveSub: 'ತ್ವರಿತ ಸಂಪರ್ಕ',
    scheduleTitle: 'ನಂತರಕ್ಕಾಗಿ ನಿಗದಿಪಡಿಸಿ',
    scheduleSub: 'ಸ್ಲಾಟ್ ಬುಕ್ ಮಾಡಿ',
    purposeLabel: '3. ಉದ್ದೇಶ / ವಿಷಯ (ಐಚ್ಛಿಕ)',
    purposePlaceholder: 'ಉದಾ: ವೃತ್ತಿ ಮಾರ್ಗದರ್ಶನ, ಕುಂಡಲಿ ಹೊಂದಾಣಿಕೆ, ಆರೋಗ್ಯ...',
    purposeSummaryPrefix: 'ಉದ್ದೇಶ',
    offlineNotice: 'ಪ್ರಸ್ತುತ ಆಫ್‌ಲೈನ್‌ನಲ್ಲಿದ್ದಾರೆ — ನಂತರಕ್ಕಾಗಿ ಸ್ಲಾಟ್ ನಿಗದಿಪಡಿಸಿ',
  },
  'മലയാളം (Malayalam)': {
    liveTitle: 'ഇപ്പോൾ ലൈവ് ആരംഭിക്കുക',
    liveSub: 'ഉടൻ ബന്ധപ്പെടുക',
    scheduleTitle: 'പിന്നീടത്തേക്ക് ഷെഡ്യൂൾ ചെയ്യുക',
    scheduleSub: 'സ്ലോട്ട് ബുക്ക് ചെയ്യുക',
    purposeLabel: '3. ഉദ്ദേശ്യം / വിഷയം (ഓപ്ഷണൽ)',
    purposePlaceholder: 'ഉദാ: കരിയർ മാർഗ്ഗനിർദ്ദേശം, ജാതക പൊരുത്തം, ആരോഗ്യം...',
    purposeSummaryPrefix: 'ഉദ്ദേശ്യം',
    offlineNotice: 'ഇപ്പോൾ ഓഫ്‌ലൈനാണ് — പിന്നീടത്തേക്കുള്ള സ്ലോട്ട് ഷെഡ്യൂൾ ചെയ്യുക',
  },
  'ਪੰਜਾਬੀ (Punjabi)': {
    liveTitle: 'ਹੁਣੇ ਲਾਈਵ ਸ਼ੁਰੂ ਕਰੋ',
    liveSub: 'ਤੁਰੰਤ ਜੁੜੋ',
    scheduleTitle: 'ਬਾਅਦ ਲਈ ਸਮਾਂ ਤਹਿ ਕਰੋ',
    scheduleSub: 'ਸਲਾਟ ਬੁੱਕ ਕਰੋ',
    purposeLabel: '3. ਉਦੇਸ਼ / ਵਿਸ਼ਾ (ਵਿਕਲਪਿਕ)',
    purposePlaceholder: 'ਜਿਵੇਂ: ਕਰੀਅਰ ਮਾਰਗਦਰਸ਼ਨ, ਕੁੰਡਲੀ ਮਿਲਾਨ, ਸਿਹਤ...',
    purposeSummaryPrefix: 'ਉਦੇਸ਼',
    offlineNotice: 'ਇਸ ਵੇਲੇ ਔਫਲਾਈਨ ਹਨ — ਬਾਅਦ ਲਈ ਸਲਾਟ ਬੁੱਕ ਕਰੋ',
  },
  'ଓଡ଼ିଆ (Odia)': {
    liveTitle: 'ବର୍ତ୍ତମାନ ଲାଇଭ୍ ଆରମ୍ଭ କରନ୍ତୁ',
    liveSub: 'ତୁରନ୍ତ ସଂଯୋଗ',
    scheduleTitle: 'ପରେ ସମୟ ସ୍ଥିର କରନ୍ତୁ',
    scheduleSub: 'ସ୍ଲଟ୍ ବୁକ୍ କରନ୍ତୁ',
    purposeLabel: '3. ଉଦ୍ଦେଶ୍ୟ / ବିଷୟ (ବୈକଳ୍ପିକ)',
    purposePlaceholder: 'ଯଥା: କ୍ୟାରିଅର୍ ପରାମର୍ଶ, କୁଣ୍ଡଳୀ ମିଳନ, ସ୍ୱାସ୍ଥ୍ୟ...',
    purposeSummaryPrefix: 'ଉଦ୍ଦେଶ୍ୟ',
    offlineNotice: 'ବର୍ତ୍ତମାନ ଅଫଲାଇନ୍ ଅଛନ୍ତି — ପରେ ପାଇଁ ସ୍ଲଟ୍ ବୁକ୍ କରନ୍ତୁ',
  },
};

function getModeSwitcherStrings(lang?: string) {
  const base = MODE_SWITCHER_TRANSLATIONS['English'];
  if (!lang) return base;
  if (MODE_SWITCHER_TRANSLATIONS[lang]) return { ...base, ...MODE_SWITCHER_TRANSLATIONS[lang] };
  const matched = Object.keys(MODE_SWITCHER_TRANSLATIONS).find(
    (k) => k.toLowerCase().includes(lang.toLowerCase()) || lang.toLowerCase().includes(k.toLowerCase())
  );
  return matched ? { ...base, ...MODE_SWITCHER_TRANSLATIONS[matched] } : base;
}

export interface SessionConfirmationModalProps {
  visible: boolean;
  onClose: () => void;
  astrologer: Astrologer | null;
  mode: 'chat' | 'call';
  userBalance: number;
  onConfirm: (callType?: 'audio' | 'video') => void;
  onRechargePress?: () => void;
  onNavigateProfile?: (initialTab?: 'personal' | 'birth') => void;
  currentLanguage?: string;
}

export default function SessionConfirmationModal({
  visible,
  onClose,
  astrologer,
  mode,
  userBalance,
  onConfirm,
  onRechargePress,
  onNavigateProfile,
  currentLanguage = 'English',
}: SessionConfirmationModalProps): React.JSX.Element | null {
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();
  const strings = getTranslation(currentLanguage);
  const { user } = useAuth();

  const [isScheduleMode, setIsScheduleMode] = useState<boolean>(false);
  const [selectedCallType, setSelectedCallType] = useState<'audio' | 'video'>('audio');
  const [selectedDateIndex, setSelectedDateIndex] = useState<number>(0);
  const [selectedSlotIndex, setSelectedSlotIndex] = useState<number>(0);
  const [purpose, setPurpose] = useState<string>('');
  const [isScheduling, setIsScheduling] = useState<boolean>(false);
  const [scheduleSuccess, setScheduleSuccess] = useState<boolean>(false);
  const [profileError, setProfileError] = useState<string | null>(null);
  const [missingProfileTab, setMissingProfileTab] = useState<'personal' | 'birth'>('birth');
  const [avatarError, setAvatarError] = useState<boolean>(false);

  React.useEffect(() => {
    setAvatarError(false);
    setIsScheduleMode(Boolean(astrologer && !astrologer.isOnline));
  }, [astrologer?.id, astrologer?.isOnline, visible]);

  if (!astrologer) return null;

  const isOffline = !astrologer.isOnline;
  const effectiveScheduleMode = isOffline || isScheduleMode;

  const isChat = mode === 'chat';
  const baseChatRate = Number(astrologer.pricing?.chatRate || astrologer.pricePerMin || 25);
  const callRate = Number(astrologer.pricing?.callRate || Math.max(baseChatRate, 35));
  const videoRate = Number(astrologer.pricing?.videoRate || Math.max(callRate, 50));
  const ratePerMin = isChat ? baseChatRate : selectedCallType === 'video' ? videoRate : callRate;
  const isBalanceSufficient = userBalance >= ratePerMin;
  const availableMinutes = ratePerMin > 0 ? Math.floor(userBalance / ratePerMin) : 0;
  const avatarSource = avatarError
    ? resolveAstrologerAvatar(undefined, astrologer.name)
    : resolveAstrologerAvatar(astrologer.rawAvatarUrl || astrologer.avatarUrl, astrologer.name);

  const modeTitle = isChat
    ? `${strings.chat || 'Chat'} Consultation`
    : `${strings.call || 'Call'} Consultation`;

  // Compute 3 upcoming dates (using local calendar date)
  const dateOptions = [1, 2, 3].map((offset) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    return {
      dateString: `${yyyy}-${mm}-${dd}`,
      display: d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }),
      relative: offset === 1 ? 'Tomorrow' : offset === 2 ? 'Day After' : d.toLocaleDateString('en-IN', { weekday: 'long' }),
    };
  });

  const timeSlots = [
    '10:00 AM - 10:30 AM',
    '02:30 PM - 03:00 PM',
    '06:00 PM - 06:30 PM',
    '08:30 PM - 09:00 PM',
  ];

  const handleScheduleSubmit = async () => {
    try {
      setIsScheduling(true);
      setProfileError(null);
      const chosenDate = dateOptions[selectedDateIndex].dateString;
      const chosenSlot = timeSlots[selectedSlotIndex];

      await scheduleConsultationApi({
        userId: user?.userId || 'default_user',
        userName: user?.fullName || 'Devotee',
        userAvatar: user?.avatarUrl,
        astrologerId: String(astrologer.id),
        astrologerName: astrologer.name,
        astrologerAvatar: astrologer.rawAvatarUrl || (typeof astrologer.avatarUrl === 'string' ? astrologer.avatarUrl : ''),
        channel: isChat ? 'chat' : selectedCallType,
        ratePerMin,
        topic: purpose.trim(),
        scheduledDate: chosenDate,
        scheduledTimeSlot: chosenSlot,
        timezoneOffsetMinutes: new Date().getTimezoneOffset(),
      });

      setScheduleSuccess(true);
    } catch (err: any) {
      if (
        err?.status === 422 ||
        err?.message?.includes('complete your profile') ||
        err?.code === 'PROFILE_INCOMPLETE' ||
        err?.data?.code === 'PROFILE_INCOMPLETE'
      ) {
        const missing = err?.data?.missing;
        const targetTab: 'personal' | 'birth' =
          missing?.fullName || missing?.gender ? 'personal' : 'birth';
        setMissingProfileTab(targetTab);
        setProfileError(err?.message || 'Please complete your devotee profile first (Full Name, Gender, Birth Date, Time & City) before scheduling.');
      } else {
        setProfileError(err?.message || 'Unable to schedule consultation at this moment.');
      }
    } finally {
      setIsScheduling(false);
    }
  };

  const handleModalClose = () => {
    setIsScheduleMode(false);
    setSelectedCallType('audio');
    setScheduleSuccess(false);
    setProfileError(null);
    setPurpose('');
    onClose();
  };

  return (
    <KeyboardAwareModal
      visible={visible}
      variant="center"
      animationType="fade"
      backdropColor="rgba(15, 10, 8, 0.72)"
      contentContainerStyle={{ maxWidth: 440, paddingHorizontal: scaleWidth(16) }}
      onRequestClose={handleModalClose}
    >
      {({ isKeyboardVisible, maxCardHeight }) => (
        <View
          style={[
            styles.cardContainer,
            {
              width: Math.min(width - scaleWidth(32), 440),
              maxHeight: isKeyboardVisible ? maxCardHeight : Math.min(maxCardHeight, 680),
              borderRadius: scaleWidth(24),
              paddingHorizontal: scaleWidth(20),
              paddingTop: scaleHeight(18),
              paddingBottom: scaleHeight(16),
            },
          ]}
        >
          {/* Header Row */}
          <View style={styles.headerRow}>
            <View style={styles.kickerRow}>
              <SunLogo size={scaleFont(16)} color={colors.gold} />
              <Text style={[styles.kickerText, { fontSize: scaleFont(11), marginLeft: scaleWidth(6) }]}>
                {effectiveScheduleMode
                  ? 'SCHEDULE FUTURE CONSULTATION'
                  : `CONFIRM ${isChat ? 'CHAT' : selectedCallType === 'video' ? 'VIDEO CALL' : 'AUDIO CALL'} SESSION`}
              </Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.7}
              onPress={handleModalClose}
              style={[
                styles.closeButton,
                {
                  width: scaleWidth(30),
                  height: scaleWidth(30),
                  borderRadius: scaleWidth(15),
                },
              ]}
              accessibilityLabel="Cancel and close"
            >
              <Ionicons name="close" size={scaleFont(18)} color="#64748B" />
            </TouchableOpacity>
          </View>

          {/* Prominently Highlighted Mode Switcher Toggle (or Offline Schedule Notice) */}
          {!scheduleSuccess && (() => {
            const ms = getModeSwitcherStrings(currentLanguage);
            if (isOffline) {
              return (
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    backgroundColor: '#FFFBEB',
                    borderWidth: 1,
                    borderColor: '#FDE68A',
                    borderRadius: scaleWidth(12),
                    paddingHorizontal: scaleWidth(12),
                    paddingVertical: scaleHeight(9),
                    marginVertical: scaleHeight(8),
                  }}
                >
                  <Ionicons
                    name="calendar"
                    size={scaleFont(16)}
                    color="#B45309"
                    style={{ marginRight: scaleWidth(8) }}
                  />
                  <Text
                    style={{
                      flex: 1,
                      fontSize: scaleFont(12),
                      fontWeight: '600',
                      color: '#92400E',
                    }}
                  >
                    {ms.offlineNotice}
                  </Text>
                </View>
              );
            }
            return (
              <View
                style={{
                  flexDirection: 'row',
                  backgroundColor: '#FFFDF7',
                  borderWidth: 1.5,
                  borderColor: '#D4AF37',
                  borderRadius: scaleWidth(14),
                  padding: scaleWidth(4),
                  marginVertical: scaleHeight(10),
                  shadowColor: '#800000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.08,
                  shadowRadius: 4,
                  elevation: 2,
                }}
              >
                {/* ⚡ Start Live Now Tab */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setIsScheduleMode(false)}
                  style={{
                    flex: 1,
                    paddingVertical: scaleHeight(8),
                    paddingHorizontal: scaleWidth(6),
                    borderRadius: scaleWidth(10),
                    backgroundColor: !isScheduleMode ? '#800000' : 'transparent',
                    borderWidth: !isScheduleMode ? 1.5 : 0,
                    borderColor: !isScheduleMode ? '#D4AF37' : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: !isScheduleMode ? '#800000' : 'transparent',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: !isScheduleMode ? 0.35 : 0,
                    shadowRadius: 3,
                    elevation: !isScheduleMode ? 3 : 0,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons
                      name="flash"
                      size={scaleFont(14)}
                      color={!isScheduleMode ? '#FBBF24' : '#64748B'}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={{
                        fontSize: scaleFont(12.5),
                        fontWeight: !isScheduleMode ? '800' : '600',
                        color: !isScheduleMode ? '#FFFFFF' : '#334155',
                      }}
                    >
                      {ms.liveTitle}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: scaleFont(9.5),
                      fontWeight: !isScheduleMode ? '700' : '500',
                      color: !isScheduleMode ? '#FDE68A' : '#94A3B8',
                      marginTop: 2,
                    }}
                  >
                    {ms.liveSub}
                  </Text>
                </TouchableOpacity>

                {/* 📅 Schedule for Later Tab */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setIsScheduleMode(true)}
                  style={{
                    flex: 1,
                    paddingVertical: scaleHeight(8),
                    paddingHorizontal: scaleWidth(6),
                    borderRadius: scaleWidth(10),
                    backgroundColor: isScheduleMode ? '#800000' : 'transparent',
                    borderWidth: isScheduleMode ? 1.5 : 0,
                    borderColor: isScheduleMode ? '#D4AF37' : 'transparent',
                    alignItems: 'center',
                    justifyContent: 'center',
                    shadowColor: isScheduleMode ? '#800000' : 'transparent',
                    shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: isScheduleMode ? 0.35 : 0,
                    shadowRadius: 3,
                    elevation: isScheduleMode ? 3 : 0,
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    <Ionicons
                      name="calendar"
                      size={scaleFont(14)}
                      color={isScheduleMode ? '#FBBF24' : '#64748B'}
                      style={{ marginRight: 4 }}
                    />
                    <Text
                      style={{
                        fontSize: scaleFont(12.5),
                        fontWeight: isScheduleMode ? '800' : '600',
                        color: isScheduleMode ? '#FFFFFF' : '#334155',
                      }}
                    >
                      {ms.scheduleTitle}
                    </Text>
                  </View>
                  <Text
                    style={{
                      fontSize: scaleFont(9.5),
                      fontWeight: isScheduleMode ? '700' : '500',
                      color: isScheduleMode ? '#FDE68A' : '#94A3B8',
                      marginTop: 2,
                    }}
                  >
                    {ms.scheduleSub}
                  </Text>
                </TouchableOpacity>
              </View>
            );
          })()}

          <ScrollView
            showsVerticalScrollIndicator={false}
            bounces={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingVertical: scaleHeight(6) }}
          >
            {/* Audio / Video Call Selector (shown when Call mode is selected) */}
            {!isChat && !scheduleSuccess && (() => {
              const ms = getModeSwitcherStrings(currentLanguage);
              return (
                <View
                  style={{
                    flexDirection: 'row',
                    gap: scaleWidth(8),
                    marginBottom: scaleHeight(10),
                  }}
                >
                  {(['audio', 'video'] as const).map((type) => {
                    const isSelected = selectedCallType === type;
                    return (
                      <TouchableOpacity
                        key={type}
                        activeOpacity={0.85}
                        onPress={() => setSelectedCallType(type)}
                        style={{
                          flex: 1,
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'center',
                          paddingVertical: scaleHeight(9),
                          paddingHorizontal: scaleWidth(10),
                          borderRadius: scaleWidth(10),
                          backgroundColor: isSelected ? '#FFF7ED' : '#F8FAFC',
                          borderWidth: 1.5,
                          borderColor: isSelected ? '#800000' : '#E2E8F0',
                        }}
                      >
                        <Ionicons
                          name={type === 'video' ? 'videocam' : 'call'}
                          size={scaleFont(15)}
                          color={isSelected ? '#800000' : '#64748B'}
                          style={{ marginRight: scaleWidth(6) }}
                        />
                        <Text
                          style={{
                            fontSize: scaleFont(12.5),
                            fontWeight: isSelected ? '700' : '600',
                            color: isSelected ? '#800000' : '#475569',
                          }}
                        >
                          {type === 'video' ? ms.videoCallLabel || 'Video Call' : ms.audioCallLabel || 'Audio Call'}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              );
            })()}
            {scheduleSuccess ? (
              <View style={{ alignItems: 'center', paddingVertical: scaleHeight(24) }}>
                <View style={{ width: scaleWidth(60), height: scaleWidth(60), borderRadius: scaleWidth(30), backgroundColor: '#DCFCE7', alignItems: 'center', justifyContent: 'center', marginBottom: scaleHeight(12) }}>
                  <Ionicons name="checkmark-circle" size={scaleFont(36)} color="#16A34A" />
                </View>
                <Text style={{ fontSize: scaleFont(18), fontWeight: '700', color: '#166534', marginBottom: scaleHeight(6) }}>
                  Consultation Scheduled!
                </Text>
                <Text style={{ fontSize: scaleFont(13), color: '#4B5563', textAlign: 'center', lineHeight: scaleFont(19), marginBottom: scaleHeight(14) }}>
                  Your {isChat ? 'chat' : selectedCallType} consultation with {astrologer.name} is booked for {dateOptions[selectedDateIndex].display} ({timeSlots[selectedSlotIndex]}).
                </Text>
                <Text style={{ fontSize: scaleFont(12), color: '#6B7280', textAlign: 'center', backgroundColor: '#F3F4F6', padding: scaleWidth(10), borderRadius: scaleWidth(8), width: '100%' }}>
                  {purpose.trim()
                    ? `${getModeSwitcherStrings(currentLanguage).purposeSummaryPrefix}: ${purpose.trim()} • `
                    : ''}
                  The astrologer will review your Janam Kundli and notify you when the session begins.
                </Text>
              </View>
            ) : effectiveScheduleMode ? (
              <View>
                {/* Astrologer Hero Badge */}
                <View style={[styles.astrologerHero, { padding: scaleWidth(10), borderRadius: scaleWidth(14), marginBottom: scaleHeight(12) }]}>
                  <View style={styles.avatarWrapper}>
                    <Image
                      source={avatarSource}
                      onError={() => setAvatarError(true)}
                      style={[styles.avatar, { width: scaleWidth(48), height: scaleWidth(48), borderRadius: scaleWidth(24) }]}
                      resizeMode="cover"
                    />
                  </View>
                  <View style={[styles.astroMeta, { marginLeft: scaleWidth(10) }]}>
                    <Text numberOfLines={1} style={[styles.astroName, { fontSize: scaleFont(15) }]}>
                      {astrologer.name}
                    </Text>
                    <Text style={{ fontSize: scaleFont(11.5), color: '#64748B' }}>
                      Rate: ₹{ratePerMin}/min • Vedic Scholar
                    </Text>
                  </View>
                </View>

                {profileError && (
                  <View style={{ backgroundColor: '#FEF2F2', borderWidth: 1.5, borderColor: '#FCA5A5', borderRadius: scaleWidth(12), padding: scaleWidth(14), marginBottom: scaleHeight(12) }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(4) }}>
                      <Ionicons name="alert-circle" size={scaleFont(18)} color="#DC2626" style={{ marginRight: 6 }} />
                      <Text style={{ fontSize: scaleFont(13), fontWeight: '700', color: '#991B1B' }}>
                        Profile Incomplete
                      </Text>
                    </View>
                    <Text style={{ fontSize: scaleFont(11.5), color: '#7F1D1D', lineHeight: scaleFont(16) }}>
                      {profileError}
                    </Text>
                    {onNavigateProfile && (
                      <TouchableOpacity
                        activeOpacity={0.85}
                        onPress={() => {
                          handleModalClose();
                          onNavigateProfile(missingProfileTab);
                        }}
                        style={{
                          marginTop: scaleHeight(10),
                          backgroundColor: '#991B1B',
                          paddingVertical: scaleHeight(8),
                          paddingHorizontal: scaleWidth(14),
                          borderRadius: scaleWidth(8),
                          alignSelf: 'flex-start',
                          flexDirection: 'row',
                          alignItems: 'center',
                        }}
                      >
                        <Text style={{ fontSize: scaleFont(12), color: '#FFFFFF', fontWeight: '700', marginRight: 4 }}>
                          Complete Your Profile First
                        </Text>
                        <Ionicons name="arrow-forward" size={scaleFont(13)} color="#FFFFFF" />
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                {/* Date Selection */}
                <Text style={{ fontSize: scaleFont(12.5), fontWeight: '700', color: '#1E293B', marginBottom: scaleHeight(6) }}>
                  1. Select Date
                </Text>
                <View style={{ flexDirection: 'row', gap: scaleWidth(8), marginBottom: scaleHeight(14) }}>
                  {dateOptions.map((opt, idx) => (
                    <TouchableOpacity
                      key={opt.dateString}
                      onPress={() => setSelectedDateIndex(idx)}
                      style={{
                        flex: 1,
                        paddingVertical: scaleHeight(8),
                        paddingHorizontal: scaleWidth(6),
                        borderRadius: scaleWidth(10),
                        backgroundColor: selectedDateIndex === idx ? '#FFF7ED' : '#F8FAFC',
                        borderWidth: 1.5,
                        borderColor: selectedDateIndex === idx ? '#EA580C' : '#E2E8F0',
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ fontSize: scaleFont(11), color: '#64748B' }}>{opt.relative}</Text>
                      <Text style={{ fontSize: scaleFont(12), fontWeight: '700', color: selectedDateIndex === idx ? '#C2410C' : '#1E293B' }}>
                        {opt.display}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Time Slot Selection */}
                <Text style={{ fontSize: scaleFont(12.5), fontWeight: '700', color: '#1E293B', marginBottom: scaleHeight(6) }}>
                  2. Select Preferred Time Slot
                </Text>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: scaleWidth(8), marginBottom: scaleHeight(14) }}>
                  {timeSlots.map((slot, idx) => (
                    <TouchableOpacity
                      key={slot}
                      onPress={() => setSelectedSlotIndex(idx)}
                      style={{
                        width: '48%',
                        paddingVertical: scaleHeight(8),
                        borderRadius: scaleWidth(8),
                        backgroundColor: selectedSlotIndex === idx ? '#FFF7ED' : '#F8FAFC',
                        borderWidth: 1.5,
                        borderColor: selectedSlotIndex === idx ? '#EA580C' : '#E2E8F0',
                        alignItems: 'center',
                      }}
                    >
                      <Text style={{ fontSize: scaleFont(11.5), fontWeight: selectedSlotIndex === idx ? '700' : '500', color: selectedSlotIndex === idx ? '#C2410C' : '#334155' }}>
                        {slot}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                {/* Consultation Purpose (Optional) */}
                {(() => {
                  const ms = getModeSwitcherStrings(currentLanguage);
                  return (
                    <View style={{ marginBottom: scaleHeight(14) }}>
                      <Text style={{ fontSize: scaleFont(12.5), fontWeight: '700', color: '#1E293B', marginBottom: scaleHeight(6) }}>
                        {ms.purposeLabel}
                      </Text>
                      <TextInput
                        value={purpose}
                        onChangeText={setPurpose}
                        placeholder={ms.purposePlaceholder}
                        placeholderTextColor="#94A3B8"
                        multiline
                        numberOfLines={2}
                        maxLength={200}
                        textAlignVertical="top"
                        style={{
                          backgroundColor: '#F8FAFC',
                          borderWidth: 1.5,
                          borderColor: '#E2E8F0',
                          borderRadius: scaleWidth(10),
                          paddingHorizontal: scaleWidth(12),
                          paddingVertical: scaleHeight(10),
                          fontSize: scaleFont(12.5),
                          color: '#1E293B',
                          minHeight: scaleHeight(64),
                        }}
                      />
                    </View>
                  );
                })()}
              </View>
            ) : (
              <View>
                {/* Astrologer Hero Badge */}
                <View style={[styles.astrologerHero, { padding: scaleWidth(12), borderRadius: scaleWidth(16) }]}>
                  <View style={styles.avatarWrapper}>
                    <Image
                      source={avatarSource}
                      onError={() => setAvatarError(true)}
                      style={[
                        styles.avatar,
                        {
                          width: scaleWidth(64),
                          height: scaleWidth(64),
                          borderRadius: scaleWidth(32),
                        },
                      ]}
                      resizeMode="cover"
                    />
                    <View style={styles.onlineBadge} />
                  </View>

                  <View style={[styles.astroMeta, { marginLeft: scaleWidth(12) }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <Text numberOfLines={1} style={[styles.astroName, { fontSize: scaleFont(16) }]}>
                        {astrologer.name}
                      </Text>
                      {astrologer.isVerified && (
                        <MaterialCommunityIcons
                          name="check-decagram"
                          size={scaleFont(16)}
                          color="#1D9BF0"
                          style={{ marginLeft: 4 }}
                        />
                      )}
                    </View>

                    <View style={[styles.sessionTypePill, { marginTop: scaleHeight(4) }]}>
                      <Ionicons
                        name={isChat ? 'chatbubbles' : 'call'}
                        size={scaleFont(11)}
                        color={colors.primary}
                        style={{ marginRight: 4 }}
                      />
                      <Text style={[styles.sessionTypePillText, { fontSize: scaleFont(11) }]}>
                        {modeTitle}
                      </Text>
                    </View>

                    <Text style={[styles.expText, { fontSize: scaleFont(11), marginTop: scaleHeight(3) }]}>
                      {astrologer.experienceYears || 10}+ Years Exp • Vedic Astrologer
                    </Text>
                  </View>
                </View>

                {/* Pricing & Wallet Details Box */}
                <View
                  style={[
                    styles.pricingCard,
                    {
                      marginTop: scaleHeight(12),
                      padding: scaleWidth(14),
                      borderRadius: scaleWidth(14),
                      borderColor: isBalanceSufficient ? '#F3E8D6' : '#FECACA',
                    },
                  ]}
                >
                  <View style={styles.pricingRow}>
                    <View>
                      <Text style={[styles.priceLabel, { fontSize: scaleFont(11) }]}>
                        CONSULTATION RATE
                      </Text>
                      <Text style={[styles.priceValue, { fontSize: scaleFont(18) }]}>
                        ₹{ratePerMin}
                        <Text style={[styles.perMinUnit, { fontSize: scaleFont(12) }]}> / min</Text>
                      </Text>
                    </View>

                    <View style={{ alignItems: 'flex-end' }}>
                      <Text style={[styles.priceLabel, { fontSize: scaleFont(11) }]}>
                        WALLET BALANCE
                      </Text>
                      <Text
                        style={[
                          styles.balanceValue,
                          {
                            fontSize: scaleFont(18),
                            color: isBalanceSufficient ? '#16A34A' : '#DC2626',
                          },
                        ]}
                      >
                        ₹{userBalance.toLocaleString('en-IN')}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.divider} />

                  <View style={styles.timeEstRow}>
                    <Ionicons
                      name={isBalanceSufficient ? 'time-outline' : 'warning-outline'}
                      size={scaleFont(15)}
                      color={isBalanceSufficient ? colors.gold : '#DC2626'}
                      style={{ marginRight: 6 }}
                    />
                    <Text
                      style={[
                        styles.timeEstText,
                        {
                          fontSize: scaleFont(11.5),
                          color: isBalanceSufficient ? '#475569' : '#DC2626',
                        },
                      ]}
                    >
                      {isBalanceSufficient
                        ? `Estimated talktime available: ~${availableMinutes} mins`
                        : `Low wallet balance. Need at least ₹${ratePerMin} to start this session.`}
                    </Text>
                  </View>
                </View>

                {/* Guarantees Checklist */}
                <View style={[styles.guaranteesBox, { marginTop: scaleHeight(12) }]}>
                  <View style={styles.guaranteeItem}>
                    <Ionicons name="shield-checkmark" size={scaleFont(14)} color="#16A34A" style={{ marginRight: 8 }} />
                    <Text style={[styles.guaranteeText, { fontSize: scaleFont(11.5) }]}>
                      100% Private, encrypted & confidential Vedic session
                    </Text>
                  </View>

                  <View style={[styles.guaranteeItem, { marginTop: scaleHeight(6) }]}>
                    <Ionicons name="card-outline" size={scaleFont(14)} color={colors.primary} style={{ marginRight: 8 }} />
                    <Text style={[styles.guaranteeText, { fontSize: scaleFont(11.5) }]}>
                      Billed per minute directly from your Rudhvi wallet
                    </Text>
                  </View>

                  <View style={[styles.guaranteeItem, { marginTop: scaleHeight(6) }]}>
                    <Ionicons name="stopwatch-outline" size={scaleFont(14)} color={colors.gold} style={{ marginRight: 8 }} />
                    <Text style={[styles.guaranteeText, { fontSize: scaleFont(11.5) }]}>
                      Session timer starts ONLY after first reply from astrologer
                    </Text>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>

          {/* Action Buttons */}
          <View style={[styles.footerRow, { marginTop: scaleHeight(12) }]}>
            {scheduleSuccess ? (
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleModalClose}
                style={[
                  styles.confirmButton,
                  {
                    height: scaleHeight(46),
                    borderRadius: scaleWidth(12),
                    backgroundColor: '#800000',
                    borderWidth: 1,
                    borderColor: '#D4AF37',
                  },
                ]}
              >
                <Ionicons
                  name="checkmark-circle"
                  size={scaleFont(17)}
                  color="#FDE68A"
                  style={{ marginRight: scaleWidth(6) }}
                />
                <Text style={[styles.confirmBtnText, { fontSize: scaleFont(14) }]}>
                  {getModeSwitcherStrings(currentLanguage).doneLabel || 'Done'}
                </Text>
              </TouchableOpacity>
            ) : (
              <>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={handleModalClose}
                  style={[
                    styles.cancelButton,
                    {
                      height: scaleHeight(44),
                      borderRadius: scaleWidth(12),
                      paddingHorizontal: scaleWidth(16),
                    },
                  ]}
                >
                  <Text style={[styles.cancelBtnText, { fontSize: scaleFont(13) }]}>
                    {strings.cancelAction || 'Cancel'}
                  </Text>
                </TouchableOpacity>

                {effectiveScheduleMode ? (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleScheduleSubmit}
                    disabled={isScheduling}
                    style={[
                      styles.confirmButton,
                      {
                        height: scaleHeight(44),
                        borderRadius: scaleWidth(12),
                        marginLeft: scaleWidth(10),
                        backgroundColor: '#800000',
                      },
                    ]}
                  >
                    {isScheduling ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <>
                        <Ionicons name="calendar" size={scaleFont(15)} color="#FFFFFF" style={{ marginRight: 6 }} />
                        <Text style={[styles.confirmBtnText, { fontSize: scaleFont(13) }]}>
                          Confirm Booking
                        </Text>
                      </>
                    )}
                  </TouchableOpacity>
                ) : isBalanceSufficient ? (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      const chosenCallType = selectedCallType;
                      onClose();
                      onConfirm(isChat ? undefined : chosenCallType);
                    }}
                    style={[
                      styles.confirmButton,
                      {
                        height: scaleHeight(44),
                        borderRadius: scaleWidth(12),
                        marginLeft: scaleWidth(10),
                      },
                    ]}
                  >
                    <Ionicons
                      name={isChat ? 'chatbubbles' : selectedCallType === 'video' ? 'videocam' : 'call'}
                      size={scaleFont(15)}
                      color="#FFFFFF"
                      style={{ marginRight: 6 }}
                    />
                    <Text style={[styles.confirmBtnText, { fontSize: scaleFont(13) }]}>
                      Start {isChat ? 'Chat' : selectedCallType === 'video' ? 'Video Call' : 'Audio Call'} (₹{ratePerMin}/min)
                    </Text>
                  </TouchableOpacity>
                ) : (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      onClose();
                      if (onRechargePress) onRechargePress();
                    }}
                    style={[
                      styles.rechargeButton,
                      {
                        height: scaleHeight(44),
                        borderRadius: scaleWidth(12),
                        marginLeft: scaleWidth(10),
                      },
                    ]}
                  >
                    <Ionicons name="wallet-outline" size={scaleFont(15)} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={[styles.rechargeBtnText, { fontSize: scaleFont(13) }]}>
                      Recharge Wallet
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}
          </View>
        </View>
      )}
    </KeyboardAwareModal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 10, 8, 0.72)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  cardContainer: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F3E8D6',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
  },
  kickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  kickerText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    letterSpacing: 0.6,
  },
  closeButton: {
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  astrologerHero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: '#F3E8D6',
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatar: {
    borderWidth: 2,
    borderColor: '#FEF3C7',
  },
  onlineBadge: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#16A34A',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  astroMeta: {
    flex: 1,
  },
  astroName: {
    fontFamily: typography.serifBold,
    color: '#1E293B',
    fontWeight: '700',
  },
  sessionTypePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#FFF1F2',
    paddingHorizontal: 8,
    paddingVertical: 2.5,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FFE4E6',
  },
  sessionTypePillText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary,
  },
  expText: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
  },
  pricingCard: {
    backgroundColor: '#FAFAF9',
    borderWidth: 1,
  },
  pricingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  priceLabel: {
    fontFamily: typography.sansBold,
    color: '#64748B',
    letterSpacing: 0.5,
  },
  priceValue: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.primary,
    marginTop: 2,
    fontWeight: '700',
  },
  perMinUnit: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
    fontWeight: '400',
  },
  balanceValue: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    marginTop: 2,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#EFEAE4',
    marginVertical: 10,
  },
  timeEstRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeEstText: {
    fontFamily: typography.sansMedium,
    flex: 1,
  },
  guaranteesBox: {
    backgroundColor: '#FAF8F5',
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#EFEAE4',
  },
  guaranteeItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  guaranteeText: {
    fontFamily: typography.sansRegular,
    color: '#334155',
    flex: 1,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cancelButton: {
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelBtnText: {
    fontFamily: typography.sansSemiBold,
    color: '#64748B',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  confirmBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
  rechargeButton: {
    flex: 1,
    backgroundColor: '#EA580C',
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#EA580C',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  rechargeBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
});
