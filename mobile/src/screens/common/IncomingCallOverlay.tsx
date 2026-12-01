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
import { colors } from '../../theme/colors';
import {
  acceptCallApi,
  getCallSessionApi,
  IncomingCallPayload,
  rejectCallApi,
} from '../../api/apiClient';
import { dismissNativeIncomingCall } from '../../utils/callNotifications';
import { resolveRemoteAvatarUrl } from '../../utils/astrologerImageUtils';
import incomingCallNative from '../../utils/incomingCall';
import SunLogo from '../user/UserDashboard/components/SunLogo';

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
  const [imgError, setImgError] = useState(false);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const strings = LABELS[currentLanguage] || LABELS.English;

  useEffect(() => {
    if (!visible || !call) return;
    setIsBusyAction(false);
    setImgError(false);

    // Clear any native heads-up/full-screen call notification when the in-app overlay is active,
    // then play loud looping ringtone + vibration for both incoming audio & video calls
    dismissNativeIncomingCall();
    incomingCallNative.startRingtone((call as any).customRingtoneUrl);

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
          incomingCallNative.stopRingtone();
          dismissNativeIncomingCall();
          onDismissed();
        }
      } catch {}
    }, 2000);

    // 45-second auto-timeout (Mingo pattern)
    const timeout = setTimeout(async () => {
      try {
        incomingCallNative.stopRingtone();
        dismissNativeIncomingCall();
        await rejectCallApi({ sessionId: call.sessionId || call.callId, reason: 'missed_timeout' });
      } catch {}
      onDismissed();
    }, 45_000);

    return () => {
      pulse.stop();
      incomingCallNative.stopRingtone();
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
      incomingCallNative.stopRingtone();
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
      incomingCallNative.stopRingtone();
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

  const resolvedPhoto = !imgError
    ? resolveRemoteAvatarUrl(call.callerPhoto)
    : null;

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent>
      <View style={styles.floatingBackdrop} pointerEvents="box-none">
        <View
          style={[
            styles.floatingCard,
            {
              marginTop: scaleHeight(42),
              marginHorizontal: scaleWidth(14),
              borderRadius: scaleWidth(20),
              padding: scaleWidth(16),
            },
          ]}
        >
          {/* Top Brand + Channel Strip */}
          <View style={styles.topStrip}>
            <View style={styles.brandChip}>
              <SunLogo size={scaleFont(16)} color={colors.gold} />
              <Text style={[styles.badgeText, { fontSize: scaleFont(10.5), marginLeft: scaleWidth(6) }]}>
                {strings.sacredCall}
              </Text>
            </View>
            <View style={[styles.typeBadge, { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(4) }]}>
              <Ionicons name={isVideo ? 'videocam' : 'call'} size={scaleFont(12)} color="#4ADE80" />
              <Text style={[styles.typeBadgeText, { fontSize: scaleFont(11) }]}>
                {isVideo ? 'Video' : 'Audio'}
              </Text>
            </View>
          </View>

          {/* Caller Avatar & Details */}
          <View style={[styles.callerRow, { marginVertical: scaleHeight(14) }]}>
            <View style={styles.avatarWrap}>
              <Animated.View
                style={[
                  styles.pulseRing,
                  {
                    width: scaleWidth(72),
                    height: scaleWidth(72),
                    borderRadius: scaleWidth(36),
                    transform: [{ scale: pulseAnim }],
                  },
                ]}
              />
              <View
                style={[
                  styles.avatarCircle,
                  {
                    width: scaleWidth(62),
                    height: scaleWidth(62),
                    borderRadius: scaleWidth(31),
                  },
                ]}
              >
                {resolvedPhoto ? (
                  <Image
                    source={resolvedPhoto}
                    onError={() => setImgError(true)}
                    style={styles.avatarImage}
                    resizeMode="cover"
                  />
                ) : (
                  <Text style={[styles.avatarFallbackText, { fontSize: scaleFont(22) }]}>
                    {(call.callerName || 'D').trim().charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>
            </View>

            <View style={[styles.callerTextCol, { marginLeft: scaleWidth(14) }]}>
              <Text style={[styles.callerName, { fontSize: scaleFont(19) }]} numberOfLines={1}>
                {call.callerName || 'Devotee'}
              </Text>
              <Text style={[styles.callSubtitle, { fontSize: scaleFont(12.5), marginTop: scaleHeight(3) }]} numberOfLines={1}>
                {isVideo ? strings.incomingVideo : strings.incomingAudio}
              </Text>
            </View>
          </View>

          {/* Accept / Decline Pill Actions */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={[
                styles.actionPill,
                styles.declineBtn,
                { height: scaleHeight(46), borderRadius: scaleWidth(13), marginRight: scaleWidth(8) },
              ]}
              onPress={handleDecline}
              disabled={isBusyAction}
              activeOpacity={0.85}
            >
              <Ionicons
                name="call"
                size={scaleFont(17)}
                color="#FFFFFF"
                style={{ transform: [{ rotate: '135deg' }], marginRight: scaleWidth(6) }}
              />
              <Text style={[styles.actionLabel, { fontSize: scaleFont(14) }]}>
                {strings.decline}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[
                styles.actionPill,
                styles.acceptBtn,
                { height: scaleHeight(46), borderRadius: scaleWidth(13), marginLeft: scaleWidth(8) },
              ]}
              onPress={handleAccept}
              disabled={isBusyAction}
              activeOpacity={0.85}
            >
              {isBusyAction ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <>
                  <Ionicons
                    name={isVideo ? 'videocam' : 'call'}
                    size={scaleFont(17)}
                    color="#FFFFFF"
                    style={{ marginRight: scaleWidth(6) }}
                  />
                  <Text style={[styles.actionLabel, { fontSize: scaleFont(14) }]}>
                    {strings.accept}
                  </Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  floatingBackdrop: {
    flex: 1,
    justifyContent: 'flex-start',
    backgroundColor: 'rgba(10, 4, 5, 0.25)',
  },
  floatingCard: {
    backgroundColor: '#250609',
    borderWidth: 1.5,
    borderColor: '#D99426',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.45,
    shadowRadius: 18,
    elevation: 18,
  },
  topStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  badgeText: {
    color: '#F3C669',
    fontFamily: typography.sansBold,
    letterSpacing: 0.8,
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    borderRadius: 999,
    backgroundColor: 'rgba(16, 185, 129, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(16, 185, 129, 0.35)',
  },
  typeBadgeText: {
    color: '#4ADE80',
    fontFamily: typography.sansBold,
  },
  callerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing: {
    position: 'absolute',
    borderWidth: 2,
    borderColor: 'rgba(217, 148, 38, 0.4)',
    backgroundColor: 'rgba(128, 0, 0, 0.25)',
  },
  avatarCircle: {
    backgroundColor: '#4A0D12',
    borderWidth: 2,
    borderColor: '#D99426',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  avatarFallbackText: {
    color: '#F3C669',
    fontFamily: typography.serifBold,
  },
  callerTextCol: {
    flex: 1,
  },
  callerName: {
    color: '#FCFAF7',
    fontFamily: typography.serifBold,
  },
  callSubtitle: {
    color: '#E7D4CC',
    fontFamily: typography.sansRegular,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  declineBtn: {
    backgroundColor: '#DC2626',
  },
  acceptBtn: {
    backgroundColor: '#15803D',
  },
  actionLabel: {
    color: '#FFFFFF',
    fontFamily: typography.sansBold,
  },
});
