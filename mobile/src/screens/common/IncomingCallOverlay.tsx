import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  Animated,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../theme/useResponsive';
import { typography } from '../../theme/typography';
import {
  acceptCallApi,
  getCallSessionApi,
  IncomingCallPayload,
  rejectCallApi,
} from '../../api/apiClient';
import { dismissNativeIncomingCall } from '../../utils/callNotifications';
import incomingCallNative from '../../utils/incomingCall';

interface IncomingCallOverlayProps {
  visible: boolean;
  call: IncomingCallPayload | null;
  astrologerId?: string;
  currentLanguage?: string;
  onAccepted: (acceptedData: any, originalCall: IncomingCallPayload) => void;
  onDismissed: () => void;
}

const LABELS: Record<string, {
  incomingAudio: string;
  incomingVideo: string;
  perMin: string;
  decline: string;
  accept: string;
  connecting: string;
  sacredCall: string;
}> = {
  English: {
    incomingAudio: 'Incoming Audio Consultation',
    incomingVideo: 'Incoming Video Consultation',
    perMin: '/min',
    decline: 'Decline',
    accept: 'Accept',
    connecting: 'Connecting...',
    sacredCall: 'RUDHVI LIVE CONSULTATION',
  },
  Hindi: {
    incomingAudio: 'आने वाली ऑडियो परामर्श कॉल',
    incomingVideo: 'आने वाली वीडियो परामर्श कॉल',
    perMin: '/मिनट',
    decline: 'अस्वीकार करें',
    accept: 'स्वीकार करें',
    connecting: 'जुड़ रहा है...',
    sacredCall: 'रुध्वी लाइव परामर्श',
  },
  Bengali: {
    incomingAudio: 'আসন্ন অডিও পরামর্শ কল',
    incomingVideo: 'আসন্ন ভিডিও পরামর্শ কল',
    perMin: '/মিনিট',
    decline: 'প্রত্যাখ্যান',
    accept: 'গ্রহণ করুন',
    connecting: 'সংযোগ হচ্ছে...',
    sacredCall: 'রুধ্বি লাইভ পরামর্শ',
  },
  Marathi: {
    incomingAudio: 'येणारा ऑडिओ सल्लामसलत कॉल',
    incomingVideo: 'येणारा व्हिडिओ सल्लामसलत कॉल',
    perMin: '/मिनिट',
    decline: 'नाकारा',
    accept: 'स्वीकारा',
    connecting: 'कनेक्ट होत आहे...',
    sacredCall: 'रुध्वी लाईव्ह सल्लामसलत',
  },
  Gujarati: {
    incomingAudio: 'આવતો ઓડિયો પરામર્શ કૉલ',
    incomingVideo: 'આવતો વિડિયો પરામર્શ કૉલ',
    perMin: '/મિનિટ',
    decline: 'નકારો',
    accept: 'સ્વીકારો',
    connecting: 'કનેક્ટ થઈ રહ્યું છે...',
    sacredCall: 'રુધ્વિ લાઇવ પરામર્શ',
  },
  Tamil: {
    incomingAudio: 'உள்வரும் ஆடியோ ஆலோசனை',
    incomingVideo: 'உள்வரும் வீடியோ ஆலோசனை',
    perMin: '/நிமிடம்',
    decline: 'நிராகரி',
    accept: 'ஏற்கவும்',
    connecting: 'இணைக்கிறது...',
    sacredCall: 'ருத்வி நேரலை ஆலோசனை',
  },
  Telugu: {
    incomingAudio: 'ఇన్‌కమింగ్ ఆడియో సంప్రదింపు',
    incomingVideo: 'ఇన్‌కమింగ్ వీడియో సంప్రదింపు',
    perMin: '/నిమిషం',
    decline: 'తిరస్కరించు',
    accept: 'అంగీకరించు',
    connecting: 'కనెక్ట్ అవుతోంది...',
    sacredCall: 'రుధ్వి లైవ్ సంప్రదింపు',
  },
  Kannada: {
    incomingAudio: 'ಒಳಬರುವ ಆಡಿಯೋ ಸಮಾಲೋಚನೆ',
    incomingVideo: 'ಒಳಬರುವ ವೀಡಿಯೋ ಸಮಾಲೋಚನೆ',
    perMin: '/ನಿಮಿಷ',
    decline: 'ನಿರಾಕರಿಸಿ',
    accept: 'ಸ್ವೀಕರಿಸಿ',
    connecting: 'ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ...',
    sacredCall: 'ರುಧ್ವಿ ಲೈವ್ ಸಮಾಲೋಚನೆ',
  },
  Malayalam: {
    incomingAudio: 'ഇൻകമിംഗ് ഓഡിയോ കൺസൾട്ടേഷൻ',
    incomingVideo: 'ഇൻകമിംഗ് വീഡിയോ കൺസൾട്ടേഷൻ',
    perMin: '/മിനിറ്റ്',
    decline: 'നിരസിക്കുക',
    accept: 'സ്വീകരിക്കുക',
    connecting: 'കണക്റ്റ് ചെയ്യുന്നു...',
    sacredCall: 'രുധ്വി ലൈവ് കൺസൾട്ടേഷൻ',
  },
  Punjabi: {
    incomingAudio: 'ਆ ਰਹੀ ਆਡੀਓ ਸਲਾਹ ਕਾਲ',
    incomingVideo: 'ਆ ਰਹੀ ਵੀਡੀਓ ਸਲਾਹ ਕਾਲ',
    perMin: '/ਮਿੰਟ',
    decline: 'ਇਨਕਾਰ ਕਰੋ',
    accept: 'ਸਵੀਕਾਰ ਕਰੋ',
    connecting: 'ਜੁੜ ਰਿਹਾ ਹੈ...',
    sacredCall: 'ਰੁਧਵੀ ਲਾਈਵ ਸਲਾਹ',
  },
  Odia: {
    incomingAudio: 'ଆସୁଥିବା ଅଡିଓ ପରାମର୍ଶ କଲ୍',
    incomingVideo: 'ଆସୁଥିବା ଭିଡିଓ ପରାମର୍ଶ କଲ୍',
    perMin: '/ମିନିଟ୍',
    decline: 'ପ୍ରତ୍ୟାଖ୍ୟାନ',
    accept: 'ଗ୍ରହଣ କରନ୍ତୁ',
    connecting: 'ସଂଯୋଗ ହେଉଛି...',
    sacredCall: 'ରୁଧ୍ୱି ଲାଇଭ୍ ପରାମର୍ଶ',
  },
};

export default function IncomingCallOverlay({
  visible,
  call,
  astrologerId,
  currentLanguage = 'English',
  onAccepted,
  onDismissed,
}: IncomingCallOverlayProps): React.JSX.Element | null {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const [isBusyAction, setIsBusyAction] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const strings = LABELS[currentLanguage] || LABELS.English;

  useEffect(() => {
    if (!visible || !call) return;
    setIsBusyAction(false);

    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.15, duration: 750, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 750, useNativeDriver: true }),
      ])
    );
    pulse.start();

    // Poll every 2s so if caller cancels or session expires, incoming overlay dismisses immediately
    const sessionId = call.sessionId || call.callId;
    const pollCancel = setInterval(async () => {
      if (!sessionId) return;
      try {
        const res = await getCallSessionApi(sessionId);
        const sess = res?.data?.session;
        if (sess && (sess.status === 'cancelled' || sess.status === 'rejected' || sess.status === 'completed')) {
          dismissNativeIncomingCall();
          onDismissed();
        }
      } catch {}
    }, 2000);

    // 45-second auto-timeout (Mingo pattern)
    const timeout = setTimeout(async () => {
      try {
        dismissNativeIncomingCall();
        await rejectCallApi({ sessionId: call.sessionId || call.callId, reason: 'missed_timeout' });
      } catch {}
      onDismissed();
    }, 45_000);

    return () => {
      pulse.stop();
      clearInterval(pollCancel);
      clearTimeout(timeout);
    };
  }, [visible, call?.sessionId]);

  if (!visible || !call) return null;

  const isVideo = call.callType === 'video';

  const handleDecline = async () => {
    if (isBusyAction) return;
    setIsBusyAction(true);
    try {
      dismissNativeIncomingCall();
      await rejectCallApi({
        sessionId: call.sessionId || call.callId,
        reason: 'Declined by astrologer',
      });
    } catch {}
    setIsBusyAction(false);
    onDismissed();
  };

  const handleAccept = async () => {
    if (isBusyAction) return;
    setIsBusyAction(true);
    try {
      dismissNativeIncomingCall();
      const res = await acceptCallApi({
        sessionId: call.sessionId || call.callId,
        astrologerId,
      });
      if (res?.success && res?.data) {
        incomingCallNative.startCallService(call.callerName || 'Devotee', call.callType);
        onAccepted(res.data, call);
      } else {
        onDismissed();
      }
    } catch {
      onDismissed();
    } finally {
      setIsBusyAction(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />
        <View style={[styles.badge, { paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(6), marginTop: scaleHeight(48) }]}>
          <Ionicons name={isVideo ? 'videocam' : 'call'} size={scaleFont(14)} color="#D99426" />
          <Text style={[styles.badgeText, { fontSize: scaleFont(11) }]}>{strings.sacredCall}</Text>
        </View>

        <View style={styles.centerBlock}>
          <Animated.View
            style={[
              styles.pulseRing,
              {
                width: scaleWidth(148),
                height: scaleWidth(148),
                borderRadius: scaleWidth(74),
                transform: [{ scale: pulseAnim }],
              },
            ]}
          />
          <View
            style={[
              styles.avatarCircle,
              {
                width: scaleWidth(122),
                height: scaleWidth(122),
                borderRadius: scaleWidth(61),
              },
            ]}
          >
            {call.callerPhoto ? (
              <Image source={{ uri: call.callerPhoto }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="person" size={scaleFont(52)} color="#D99426" />
            )}
          </View>

          <Text style={[styles.callerName, { fontSize: scaleFont(26), marginTop: scaleHeight(24) }]}>
            {call.callerName || 'Devotee'}
          </Text>
          <Text style={[styles.callSubtitle, { fontSize: scaleFont(15), marginTop: scaleHeight(8) }]}>
            {isVideo ? strings.incomingVideo : strings.incomingAudio}
          </Text>
          <View style={[styles.ratePill, { marginTop: scaleHeight(14), paddingHorizontal: scaleWidth(16), paddingVertical: scaleHeight(6) }]}>
            <Text style={[styles.rateText, { fontSize: scaleFont(14) }]}>
              ₹{call.ratePerMin || 35}{strings.perMin}
            </Text>
          </View>
        </View>

        <View style={[styles.actionsRow, { paddingBottom: scaleHeight(54), paddingHorizontal: scaleWidth(36) }]}>
          <View style={styles.actionCol}>
            <TouchableOpacity
              style={[
                styles.actionBtn,
                styles.declineBtn,
                { width: scaleWidth(68), height: scaleWidth(68), borderRadius: scaleWidth(34) },
              ]}
              onPress={handleDecline}
              disabled={isBusyAction}
              activeOpacity={0.85}
            >
              <Ionicons name="call" size={scaleFont(28)} color="#FFFFFF" style={{ transform: [{ rotate: '135deg' }] }} />
            </TouchableOpacity>
            <Text style={[styles.actionLabel, { fontSize: scaleFont(13), marginTop: scaleHeight(10) }]}>
              {strings.decline}
            </Text>
          </View>

          <View style={styles.actionCol}>
            <TouchableOpacity
              style={[
                styles.actionBtn,
                styles.acceptBtn,
                { width: scaleWidth(68), height: scaleWidth(68), borderRadius: scaleWidth(34) },
              ]}
              onPress={handleAccept}
              disabled={isBusyAction}
              activeOpacity={0.85}
            >
              {isBusyAction ? (
                <ActivityIndicator color="#FFFFFF" />
              ) : (
                <Ionicons name={isVideo ? 'videocam' : 'call'} size={scaleFont(28)} color="#FFFFFF" />
              )}
            </TouchableOpacity>
            <Text style={[styles.actionLabel, { fontSize: scaleFont(13), marginTop: scaleHeight(10) }]}>
              {isBusyAction ? strings.connecting : strings.accept}
            </Text>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#240404',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(217, 148, 38, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(217, 148, 38, 0.35)',
    borderRadius: 999,
  },
  badgeText: {
    color: '#D99426',
    fontFamily: typography.sansBold,
    letterSpacing: 1,
  },
  centerBlock: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    top: -13,
    borderWidth: 2,
    borderColor: 'rgba(217, 148, 38, 0.35)',
    backgroundColor: 'rgba(128, 0, 0, 0.28)',
  },
  avatarCircle: {
    backgroundColor: '#430A0A',
    borderWidth: 3,
    borderColor: '#D99426',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  callerName: {
    color: '#FCFAF7',
    fontFamily: typography.serifBold,
    textAlign: 'center',
  },
  callSubtitle: {
    color: '#F3DEC0',
    fontFamily: typography.sansRegular,
    textAlign: 'center',
  },
  ratePill: {
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(217, 148, 38, 0.4)',
  },
  rateText: {
    color: '#F5C45E',
    fontFamily: typography.sansBold,
  },
  actionsRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  actionCol: {
    alignItems: 'center',
  },
  actionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
  },
  declineBtn: {
    backgroundColor: '#C62828',
  },
  acceptBtn: {
    backgroundColor: '#2E7D32',
  },
  actionLabel: {
    color: '#FCFAF7',
    fontFamily: typography.sansSemiBold,
  },
});
