import React, { useEffect, useRef, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { typography } from '../../../theme/typography';
import { colors } from '../../../theme/colors';
import { connectCallApi, endCallApi, getCallSessionApi, getUserProfile } from '../../../api/apiClient';
import {
  resolveAstrologerAvatar,
  resolveRemoteAvatarUrl,
} from '../../../utils/astrologerImageUtils';
import { useAuth } from '../../../context/AuthContext';
import incomingCallNative from '../../../utils/incomingCall';
import {
  AgoraVideoSurface,
  AgoraSessionController,
  openAppPermissionSettings,
  requestCallPermissions,
  startAgoraSession,
} from '../../../utils/agoraEngine';
import SunLogo from '../../user/UserDashboard/components/SunLogo';
import DevoteeCallDetailsModal, { getDevoteeModalCopy } from './components/DevoteeCallDetailsModal';

const FALLBACK_AGORA_APP_ID = '8834c7bd129d4aba90bc322fdba03b4b';

export interface AstrologerLiveCallData {
  sessionId: string;
  callType: 'audio' | 'video';
  ratePerMin: number;
  userId?: string;
  userName?: string;
  userAvatar?: string;
  topic?: string;
  agoraAppId?: string;
  agoraChannel?: string;
  agoraToken?: string;
  agoraUid?: number;
}

interface AstrologerLiveCallModalProps {
  visible: boolean;
  call: AstrologerLiveCallData | null;
  currentLanguage?: string;
  onClose: () => void;
}

const LABELS: Record<string, {
  liveAudio: string;
  liveVideo: string;
  mute: string;
  unmute: string;
  speaker: string;
  camera: string;
  endCall: string;
  concluded: string;
  duration: string;
  done: string;
  connected: string;
  ringing: string;
}> = {
  English: {
    liveAudio: 'RUDHVI VEDIC VOICE',
    liveVideo: 'RUDHVI VEDIC DARSHAN',
    mute: 'Mute',
    unmute: 'Unmute',
    speaker: 'Speaker',
    camera: 'Camera',
    endCall: 'End Call',
    concluded: 'Consultation Concluded',
    duration: 'Duration',
    done: 'Done',
    connected: 'Connected',
    ringing: 'Connecting...',
  },
  Hindi: {
    liveAudio: 'रुध्वी वैदिक वाणी',
    liveVideo: 'रुध्वी वैदिक दर्शन',
    mute: 'म्यूट',
    unmute: 'अनम्यूट',
    speaker: 'स्पीकर',
    camera: 'कैमरा',
    endCall: 'कॉल समाप्त करें',
    concluded: 'परामर्श समाप्त हुआ',
    duration: 'अवधि',
    done: 'पूर्ण',
    connected: 'जुड़ा',
    ringing: 'जुड़ रहा है...',
  },
  Bengali: {
    liveAudio: 'রুধ্বি বৈদিক ভয়েস',
    liveVideo: 'রুধ্বি বৈদিক দর্শন',
    mute: 'নিঃশব্দ',
    unmute: 'সরব',
    speaker: 'স্পিকার',
    camera: 'ক্যামেরা',
    endCall: 'কল শেষ',
    concluded: 'পরামর্শ সম্পন্ন',
    duration: 'সময়কাল',
    done: 'সম্পন্ন',
    connected: 'সংযুক্ত',
    ringing: 'সংযোগ হচ্ছে...',
  },
  Marathi: {
    liveAudio: 'रुध्वी वैदिक वाणी',
    liveVideo: 'रुध्वी वैदिक दर्शन',
    mute: 'म्यूट',
    unmute: 'अनम्यूट',
    speaker: 'स्पीकर',
    camera: 'कॅमेरा',
    endCall: 'कॉल समाप्त',
    concluded: 'सल्लामसलत समाप्त',
    duration: 'कालावधी',
    done: 'पूर्ण',
    connected: 'कनेक्ट',
    ringing: 'कनेक्ट होत आहे...',
  },
  Gujarati: {
    liveAudio: 'રુધ્વિ વૈદિક વાણી',
    liveVideo: 'રુધ્વિ વૈદિક દર્શન',
    mute: 'મ્યૂટ',
    unmute: 'અનમ્યૂટ',
    speaker: 'સ્પીકર',
    camera: 'કૅમેરા',
    endCall: 'કૉલ સમાપ્ત',
    concluded: 'પરામર્શ સમાપ્ત',
    duration: 'સમયગાળો',
    done: 'પૂર્ણ',
    connected: 'કનેક્ટ',
    ringing: 'કનેક્ટ થઈ રહ્યું છે...',
  },
  Tamil: {
    liveAudio: 'ருத்வி வேத குரல்',
    liveVideo: 'ருத்வி வேத தரிசனம்',
    mute: 'ஒலி நிறுத்து',
    unmute: 'ஒலி ஆரம்பி',
    speaker: 'ஸ்பீக்கர்',
    camera: 'கேமரா',
    endCall: 'அழைப்பு முடி',
    concluded: 'ஆலோசனை நிறைவு',
    duration: 'காலம்',
    done: 'முடிந்தது',
    connected: 'இணைந்தது',
    ringing: 'இணைக்கிறது...',
  },
  Telugu: {
    liveAudio: 'రుధ్వి వేద వాణి',
    liveVideo: 'రుధ్వి వేద దర్శనం',
    mute: 'మ్యూట్',
    unmute: 'అన్‌మ్యూట్',
    speaker: 'స్పీకర్',
    camera: 'కెమెరా',
    endCall: 'కాల్ ముగించు',
    concluded: 'సంప్రదింపు ముగిసింది',
    duration: 'వ్యవధి',
    done: 'పూర్తి',
    connected: 'కనెక్ట్',
    ringing: 'కనెక్ట్ అవుతోంది...',
  },
  Kannada: {
    liveAudio: 'ರುಧ್ವಿ ವೈದಿಕ ಧ್ವನಿ',
    liveVideo: 'ರುಧ್ವಿ ವೈದಿಕ ದರ್ಶನ',
    mute: 'ಮ್ಯೂಟ್',
    unmute: 'ಅನ್‌ಮ್ಯೂಟ್',
    speaker: 'ಸ್ಪೀಕರ್',
    camera: 'ಕ್ಯಾಮೆರಾ',
    endCall: 'ಕರೆ ಮುಗಿಸಿ',
    concluded: 'ಸಮಾಲೋಚನೆ ಮುಗಿಯಿತು',
    duration: 'ಅವಧಿ',
    done: 'ಮುಗಿಯಿತು',
    connected: 'ಸಂಪರ್ಕ',
    ringing: 'ಸಂಪರ್ಕಿಸಲಾಗುತ್ತಿದೆ...',
  },
  Malayalam: {
    liveAudio: 'രുധ്വി വേദ ശബ്ദം',
    liveVideo: 'രുധ്വി വേദ ദർശനം',
    mute: 'മ്യൂട്ട്',
    unmute: 'അൺമ്യൂട്ട്',
    speaker: 'സ്പീക്കർ',
    camera: 'ക്യാമറ',
    endCall: 'കോൾ അവസാനിപ്പിക്കുക',
    concluded: 'കൺസൾട്ടേഷൻ പൂർത്തിയായി',
    duration: 'കാലാവധി',
    done: 'പൂർത്തിയായി',
    connected: 'കണക്റ്റ്',
    ringing: 'കണക്റ്റ് ചെയ്യുന്നു...',
  },
  Punjabi: {
    liveAudio: 'ਰੁਧਵੀ ਵੈਦਿਕ ਆਵਾਜ਼',
    liveVideo: 'ਰੁਧਵੀ ਵੈਦਿਕ ਦਰਸ਼ਨ',
    mute: 'ਮਿਊਟ',
    unmute: 'ਅਨਮਿਊਟ',
    speaker: 'ਸਪੀਕਰ',
    camera: 'ਕੈਮਰਾ',
    endCall: 'ਕਾਲ ਖਤਮ',
    concluded: 'ਸਲਾਹ ਪੂਰੀ',
    duration: 'ਸਮਾਂ',
    done: 'ਪੂਰਾ',
    connected: 'ਕਨੈਕਟ',
    ringing: 'ਜੁੜ ਰਿਹਾ ਹੈ...',
  },
  Odia: {
    liveAudio: 'ରୁଧ୍ୱି ବୈଦିକ ସ୍ୱର',
    liveVideo: 'ରୁଧ୍ୱି ବୈଦିକ ଦର୍ଶନ',
    mute: 'ମ୍ୟୁଟ୍',
    unmute: 'ଅନ୍‌ମ୍ୟୁଟ୍',
    speaker: 'ସ୍ପିକର୍',
    camera: 'କ୍ୟାମେରା',
    endCall: 'କଲ୍ ଶେଷ',
    concluded: 'ପରାମର୍ଶ ସମାପ୍ତ',
    duration: 'ସମୟ',
    done: 'ସମ୍ପନ୍ନ',
    connected: 'ସଂଯୋଗ',
    ringing: 'ସଂଯୋଗ ହେଉଛି...',
  },
};

function resolveLiveCallLabels(lang?: string) {
  if (!lang) return LABELS.English;
  if (LABELS[lang]) return LABELS[lang];
  const lower = lang.toLowerCase();
  const matchedKey = Object.keys(LABELS).find((k) => lower.includes(k.toLowerCase()));
  return matchedKey ? LABELS[matchedKey] : LABELS.English;
}

export default function AstrologerLiveCallModal({
  visible,
  call,
  currentLanguage = 'English',
  onClose,
}: AstrologerLiveCallModalProps): React.JSX.Element | null {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();
  const { astrologer: loggedAstrologer } = useAuth();
  const strings = resolveLiveCallLabels(currentLanguage);
  const devoteeCopy = getDevoteeModalCopy(currentLanguage);

  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(call?.callType === 'video');
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('front');
  const [isChannelJoined, setIsChannelJoined] = useState(false);
  const [isEngineReady, setIsEngineReady] = useState(false);
  const [remoteUid, setRemoteUid] = useState<number | null>(null);
  const [remoteVideoActive, setRemoteVideoActive] = useState(false);
  const [hasPeerConnected, setHasPeerConnected] = useState(false);
  const [userImgError, setUserImgError] = useState(false);
  const [astroImgError, setAstroImgError] = useState(false);
  const [permissionPrompt, setPermissionPrompt] = useState<{
    message: string;
    canAskAgain: boolean;
  } | null>(null);
  const [permRetryKey, setPermRetryKey] = useState(0);
  const [endedSummary, setEndedSummary] = useState<{ mins: number; billed: number } | null>(null);
  const [showDevoteeDetails, setShowDevoteeDetails] = useState(false);
  const [devoteeDetails, setDevoteeDetails] = useState<any>(null);
  const [devoteeKundli, setDevoteeKundli] = useState<any>(null);
  const [sessionTopic, setSessionTopic] = useState<string>(call?.topic || '');
  const [isLoadingDetails, setIsLoadingDetails] = useState(false);

  const secondsRef = useRef(0);
  const hasPeerConnectedRef = useRef(false);
  const agoraCtrlRef = useRef<AgoraSessionController | null>(null);

  const applySessionDetails = (res: any) => {
    const sess = res?.data?.session;
    const details = res?.data?.devoteeDetails || sess?.devoteeDetails || null;
    const kundli = res?.data?.devoteeKundli || sess?.devoteeKundli || null;
    if (details) setDevoteeDetails(details);
    if (kundli) setDevoteeKundli(kundli);
    if (sess?.topic) setSessionTopic(sess.topic);
    return { sess, details };
  };

  const refreshDevoteeDetails = async () => {
    if (!call?.sessionId) return;
    setIsLoadingDetails(true);
    try {
      const res = await getCallSessionApi(call.sessionId);
      const { sess, details } = applySessionDetails(res);
      if (!details) {
        const uid = call.userId || sess?.userId;
        if (uid) {
          const profileRes = await getUserProfile(uid).catch(() => null);
          if (profileRes?.data) {
            setDevoteeDetails(profileRes.data);
          }
        }
      }
    } catch {
      if (call.userId) {
        const profileRes = await getUserProfile(call.userId).catch(() => null);
        if (profileRes?.data) {
          setDevoteeDetails(profileRes.data);
        }
      }
    } finally {
      setIsLoadingDetails(false);
    }
  };

  useEffect(() => {
    if (!visible || !call) {
      setIsEngineReady(false);
      setHasPeerConnected(false);
      hasPeerConnectedRef.current = false;
      agoraCtrlRef.current?.destroy();
      agoraCtrlRef.current = null;
      incomingCallNative.stopCallService();
      return;
    }

    let isMounted = true;
    let poller: any = null;

    setSecondsElapsed(0);
    secondsRef.current = 0;
    setHasPeerConnected(false);
    hasPeerConnectedRef.current = false;
    setIsMuted(false);
    setIsSpeakerOn(call.callType === 'video');
    setIsCameraOff(false);
    setCameraFacing('front');
    setIsChannelJoined(false);
    setIsEngineReady(false);
    setRemoteUid(null);
    setRemoteVideoActive(false);
    setUserImgError(false);
    setAstroImgError(false);
    setPermissionPrompt(null);
    setEndedSummary(null);
    setShowDevoteeDetails(false);
    setDevoteeDetails(null);
    setDevoteeKundli(null);
    setSessionTopic(call.topic || '');

    refreshDevoteeDetails();

    const setupCall = async () => {
      const perm = await requestCallPermissions(call.callType);
      if (!isMounted) return;
      if (!perm.granted) {
        setPermissionPrompt({
          message: perm.message || 'Microphone permission is required for consultations.',
          canAskAgain: perm.canAskAgain,
        });
        return;
      }

      incomingCallNative.startCallService(call.userName || 'Devotee', call.callType);

      agoraCtrlRef.current?.destroy();
      const ctrl = startAgoraSession({
        appId: call.agoraAppId || FALLBACK_AGORA_APP_ID,
        channel: call.agoraChannel || call.sessionId,
        token: call.agoraToken || '',
        uid: Number(call.agoraUid || 102),
        callType: call.callType,
        onJoined: () => {
          if (!isMounted) return;
          setIsChannelJoined(true);
          if (call.callType === 'audio') {
            agoraCtrlRef.current?.ensureAudioActive?.();
          }
        },
        onRemoteJoined: (rUid) => {
          if (!isMounted) return;
          setIsChannelJoined(true);
          setRemoteUid(rUid);
          hasPeerConnectedRef.current = true;
          setHasPeerConnected(true);
          if (call.callType === 'audio') {
            agoraCtrlRef.current?.ensureAudioActive?.();
          }
          connectCallApi({ sessionId: call.sessionId }).catch(() => {});
        },
        onRemoteLeft: () => {
          if (!isMounted) return;
          setRemoteUid(null);
          setRemoteVideoActive(false);
        },
        onRemoteVideoChanged: (rUid, active) => {
          if (!isMounted) return;
          setRemoteUid(rUid);
          setRemoteVideoActive(active);
        },
        onError: (code, msg) => {
          console.warn(`[AstrologerLiveCallModal] Agora error ${code}:`, msg);
        },
      });
      agoraCtrlRef.current = ctrl;
      if (ctrl.isNativeReady) {
        setIsEngineReady(true);
      }

      // Poll session state every 2.5s so if devotee ends call or runs out of balance, astrologer updates cleanly
      poller = setInterval(async () => {
        try {
          const res = await getCallSessionApi(call.sessionId);
          const { sess } = applySessionDetails(res);
          if (sess?.connectedAt && !hasPeerConnectedRef.current) {
            hasPeerConnectedRef.current = true;
            setHasPeerConnected(true);
          }
          if (sess && (sess.status === 'completed' || sess.status === 'cancelled' || sess.status === 'rejected')) {
            clearInterval(poller);
            agoraCtrlRef.current?.destroy();
            agoraCtrlRef.current = null;
            incomingCallNative.stopCallService();
            setShowDevoteeDetails(false);
            const wasConnected = Boolean(
              sess.connectedAt || Number(sess.totalBilled || 0) > 0 || hasPeerConnectedRef.current
            );
            if (!wasConnected || sess.status === 'cancelled' || sess.status === 'rejected') {
              onClose();
            } else {
              setEndedSummary({
                mins: Number(sess.totalMinutes || (secondsRef.current > 0 ? Math.max(1, Math.ceil(secondsRef.current / 60)) : 0)),
                billed: Number(sess.totalBilled || 0),
              });
            }
          }
        } catch {}
      }, 2500);
    };

    setupCall();

    return () => {
      isMounted = false;
      if (poller) clearInterval(poller);
      agoraCtrlRef.current?.destroy();
      agoraCtrlRef.current = null;
    };
  }, [visible, call?.sessionId, permRetryKey]);

  // Duration timer — starts ONLY after both peers are connected in Agora
  useEffect(() => {
    if (!visible || !hasPeerConnected || endedSummary) return;
    const timer = setInterval(() => {
      setSecondsElapsed((s) => {
        const next = s + 1;
        secondsRef.current = next;
        return next;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [visible, hasPeerConnected, endedSummary]);

  if (!visible || !call) return null;

  const isVideo = call.callType === 'video';
  const showRemoteVideo = Boolean(isVideo && remoteUid && remoteVideoActive);

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleEndCall = async () => {
    agoraCtrlRef.current?.destroy();
    agoraCtrlRef.current = null;
    incomingCallNative.stopCallService();
    try {
      const res = await endCallApi({ sessionId: call.sessionId, reason: 'astrologer_ended' });
      const data = res?.data;
      const wasConnected = Boolean(
        hasPeerConnectedRef.current || Number(data?.totalBilled || 0) > 0 || Number(data?.totalMinutes || 0) > 0
      );
      if (!wasConnected || data?.status === 'cancelled') {
        onClose();
        return;
      }
      setEndedSummary({
        mins: Number(data?.totalMinutes ?? (secondsRef.current > 0 ? Math.max(1, Math.ceil(secondsRef.current / 60)) : 0)),
        billed: Number(data?.totalBilled ?? 0),
      });
    } catch {
      if (!hasPeerConnectedRef.current) {
        onClose();
        return;
      }
      setEndedSummary({
        mins: secondsRef.current > 0 ? Math.max(1, Math.ceil(secondsRef.current / 60)) : 0,
        billed: 0,
      });
    }
  };

  const resolvedDevoteeName = devoteeDetails?.fullName || call.userName || 'Devotee';
  const resolvedDevoteeAvatar = call.userAvatar || devoteeDetails?.avatarUrl || '';
  const avatarSource = !userImgError
    ? resolveRemoteAvatarUrl(resolvedDevoteeAvatar)
    : null;
  const astroSelfAvatar = !astroImgError
    ? resolveAstrologerAvatar(
        loggedAstrologer?.profilePhoto || loggedAstrologer?.avatarUrl,
        loggedAstrologer?.displayName || loggedAstrologer?.name
      )
    : null;
  const devoteeInitial = resolvedDevoteeName.trim().charAt(0).toUpperCase() || 'D';

  return (
    <Modal visible={visible} transparent={false} animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={handleEndCall}>
      <View style={styles.overlay}>
        <StatusBar barStyle="light-content" />

        {/* ================= VIDEO MODE BACKGROUND SURFACE ================= */}
        {isVideo && (
          <View style={[StyleSheet.absoluteFill, { zIndex: 1 }]} pointerEvents="none">
            {showRemoteVideo ? (
              <AgoraVideoSurface uid={remoteUid!} style={StyleSheet.absoluteFill} />
            ) : (
              <>
                {avatarSource && (
                  <Image
                    source={avatarSource}
                    onError={() => setUserImgError(true)}
                    style={StyleSheet.absoluteFill}
                    resizeMode="cover"
                    blurRadius={Platform.OS === 'ios' ? 4 : 6}
                  />
                )}
                <View style={styles.videoDarkOverlay} />
              </>
            )}
          </View>
        )}

        {/* ================= LOCAL ASTROLOGER PiP WINDOW ================= */}
        {isVideo && !isCameraOff && (
          <View
            collapsable={false}
            style={[
              styles.localPipCard,
              {
                top: Math.max(insets.top + scaleHeight(56), scaleHeight(104)),
                right: scaleWidth(18),
                width: scaleWidth(104),
                height: scaleHeight(144),
                borderRadius: scaleWidth(14),
                zIndex: 30,
                elevation: 16,
              },
            ]}
          >
            <View collapsable={false} style={styles.pipInnerVideo}>
              {isEngineReady ? (
                <AgoraVideoSurface
                  key="astro-local-pip"
                  uid={0}
                  useTexture={true}
                  zOrderMediaOverlay={true}
                  style={StyleSheet.absoluteFill}
                />
              ) : astroSelfAvatar ? (
                <Image
                  source={astroSelfAvatar}
                  onError={() => setAstroImgError(true)}
                  style={StyleSheet.absoluteFill}
                  resizeMode="cover"
                />
              ) : (
                <>
                  <Ionicons name="person" size={scaleFont(36)} color="#E2E8F0" />
                  <Text style={[styles.pipLabel, { fontSize: scaleFont(9.5) }]}>You</Text>
                </>
              )}
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                setCameraFacing((prev) => (prev === 'front' ? 'back' : 'front'));
                agoraCtrlRef.current?.switchCamera();
              }}
              style={[styles.pipFlipBtn, { elevation: 18, zIndex: 35 }]}
              accessibilityLabel="Flip camera"
            >
              <Ionicons name="camera-reverse" size={scaleFont(14)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}

        {/* ================= TOP HEADER ================= */}
        <View
          style={[
            styles.headerRow,
            {
              paddingTop: Math.max(insets.top + scaleHeight(8), scaleHeight(44)),
              paddingHorizontal: scaleWidth(20),
            },
          ]}
        >
          <View style={[styles.brandRow, { flex: 1, marginRight: scaleWidth(10) }]}>
            <SunLogo size={scaleFont(22)} color={colors.gold} />
            <View style={{ marginLeft: scaleWidth(8), flex: 1 }}>
              <Text
                numberOfLines={1}
                ellipsizeMode="tail"
                style={[styles.brandText, { fontSize: scaleFont(14) }]}
              >
                {resolvedDevoteeName}
              </Text>
              <Text
                style={[
                  styles.subtitleText,
                  {
                    fontSize: scaleFont(12),
                    color: hasPeerConnected ? '#4ADE80' : '#E2E8F0',
                    fontVariant: ['tabular-nums'],
                  },
                ]}
              >
                {hasPeerConnected ? formatTimer(secondsElapsed) : strings.ringing}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              setShowDevoteeDetails(true);
              if (!devoteeDetails && !isLoadingDetails) {
                refreshDevoteeDetails();
              }
            }}
            style={[
              styles.switchModePill,
              {
                paddingHorizontal: scaleWidth(12),
                paddingVertical: scaleHeight(6),
                borderRadius: scaleWidth(18),
                backgroundColor: 'rgba(15, 8, 9, 0.58)',
                borderColor: 'rgba(253, 230, 138, 0.55)',
              },
            ]}
            accessibilityLabel={devoteeCopy.modalTitle}
          >
            <Ionicons
              name="person-circle-outline"
              size={scaleFont(16)}
              color="#FDE68A"
              style={{ marginRight: scaleWidth(5) }}
            />
            <Text style={[styles.switchModeText, { fontSize: scaleFont(11.5) }]} numberOfLines={1}>
              {devoteeCopy.buttonLabel}
            </Text>
          </TouchableOpacity>
        </View>

        <DevoteeCallDetailsModal
          visible={showDevoteeDetails}
          onClose={() => setShowDevoteeDetails(false)}
          currentLanguage={currentLanguage}
          devoteeName={resolvedDevoteeName}
          devoteeAvatar={resolvedDevoteeAvatar}
          callType={call.callType}
          ratePerMin={call.ratePerMin}
          sessionTopic={sessionTopic}
          devoteeDetails={devoteeDetails}
          devoteeKundli={devoteeKundli}
          isLoading={isLoadingDetails}
        />

        {/* ================= PERMISSION REQUIRED OVERLAY ================= */}
        {permissionPrompt && (
          <View style={[StyleSheet.absoluteFill, styles.concludedOverlay, { zIndex: 100, elevation: 30 }]}>
            <View
              style={[
                styles.concludedCard,
                {
                  width: Math.min(width - scaleWidth(36), 400),
                  borderRadius: scaleWidth(20),
                  padding: scaleWidth(24),
                },
              ]}
            >
                <View style={[styles.concludedIconCircle, { backgroundColor: '#FEF3C7' }]}>
                  <Ionicons name={isVideo ? 'videocam-outline' : 'mic-outline'} size={scaleFont(32)} color="#D97706" />
                </View>

                <Text style={[styles.concludedTitle, { fontSize: scaleFont(18) }]}>
                  Permission Required
                </Text>
                <Text style={[styles.concludedSub, { fontSize: scaleFont(13), marginBottom: scaleHeight(18) }]}>
                  {permissionPrompt.message}
                </Text>

                <View style={{ flexDirection: 'row', gap: scaleWidth(10), width: '100%' }}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleEndCall}
                    style={{
                      flex: 1,
                      paddingVertical: scaleHeight(12),
                      borderRadius: scaleWidth(12),
                      backgroundColor: '#F1F5F9',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ fontSize: scaleFont(14), fontWeight: '600', color: '#475569' }}>
                      {strings.endCall}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      if (!permissionPrompt.canAskAgain) {
                        openAppPermissionSettings();
                      } else {
                        setPermissionPrompt(null);
                        setPermRetryKey((k) => k + 1);
                      }
                    }}
                    style={[
                      styles.doneBtn,
                      {
                        flex: 1,
                        paddingVertical: scaleHeight(12),
                        borderRadius: scaleWidth(12),
                      },
                    ]}
                  >
                    <Text style={[styles.doneBtnText, { fontSize: scaleFont(14) }]}>
                      {permissionPrompt.canAskAgain ? 'Grant Access' : 'Open Settings'}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
        )}

        {/* ================= CONCLUDED SUMMARY OVERLAY ================= */}
        {endedSummary ? (
          <View style={[StyleSheet.absoluteFill, styles.concludedOverlay, { zIndex: 100, elevation: 30 }]}>
            <View
              style={[
                styles.concludedCard,
                {
                  width: Math.min(width - scaleWidth(36), 400),
                  borderRadius: scaleWidth(20),
                  padding: scaleWidth(24),
                },
              ]}
            >
                <View style={styles.concludedIconCircle}>
                  <Ionicons name="checkmark-done" size={scaleFont(34)} color="#16A34A" />
                </View>

                <Text style={[styles.concludedTitle, { fontSize: scaleFont(18) }]}>
                  {strings.concluded} 🙏
                </Text>
                <Text style={[styles.concludedSub, { fontSize: scaleFont(13) }]}>
                  Your consultation with {call.userName || 'Devotee'} has concluded.
                </Text>

                <View style={[styles.billSummaryBox, { marginVertical: scaleHeight(16), padding: scaleWidth(14) }]}>
                  <View style={styles.billRow}>
                    <Text style={[styles.billLabel, { fontSize: scaleFont(13) }]}>{strings.duration}:</Text>
                    <Text style={[styles.billValue, { fontSize: scaleFont(14) }]}>
                      {endedSummary.mins} min
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={onClose}
                  style={[styles.doneBtn, { paddingVertical: scaleHeight(12), borderRadius: scaleWidth(12) }]}
                >
                  <Text style={[styles.doneBtnText, { fontSize: scaleFont(14.5) }]}>
                    {strings.done}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
        ) : null}

        {/* ================= CENTER DEVOTEE HERO & SINGLE STATUS ================= */}
        <View style={styles.centerContainer}>
          {(!isVideo || !showRemoteVideo) && (
            <>
              <View style={styles.avatarRingOuter}>
                <View style={styles.avatarRingMiddle}>
                  {avatarSource ? (
                    <Image
                      source={avatarSource}
                      onError={() => setUserImgError(true)}
                      style={[
                        styles.avatar,
                        {
                          width: scaleWidth(isVideo ? 96 : 116),
                          height: scaleWidth(isVideo ? 96 : 116),
                          borderRadius: scaleWidth(isVideo ? 48 : 58),
                        },
                      ]}
                      resizeMode="cover"
                    />
                  ) : (
                    <View
                      style={[
                        styles.avatar,
                        {
                          width: scaleWidth(isVideo ? 96 : 116),
                          height: scaleWidth(isVideo ? 96 : 116),
                          borderRadius: scaleWidth(isVideo ? 48 : 58),
                          alignItems: 'center',
                          justifyContent: 'center',
                        },
                      ]}
                    >
                      <Text
                        style={{
                          fontSize: scaleFont(isVideo ? 36 : 44),
                          fontFamily: typography.serifBold,
                          color: '#F3C669',
                        }}
                      >
                        {devoteeInitial}
                      </Text>
                    </View>
                  )}
                </View>
              </View>

              <Text style={[styles.devoteeName, { fontSize: scaleFont(isVideo ? 20 : 22), marginTop: scaleHeight(14) }]}>
                {resolvedDevoteeName}
              </Text>
            </>
          )}

          {/* Single Connection Status Pill — hidden once connected (name & duration live in header) */}
          {!hasPeerConnected && (
            <View
              style={[
                styles.statusBox,
                {
                  marginTop: showRemoteVideo ? scaleHeight(10) : scaleHeight(16),
                  borderRadius: scaleWidth(20),
                  paddingHorizontal: scaleWidth(18),
                  paddingVertical: scaleHeight(7),
                  backgroundColor: isVideo ? 'rgba(0, 0, 0, 0.65)' : 'rgba(255, 255, 255, 0.10)',
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#FCD34D" style={{ marginRight: 8 }} />
                <Text style={[styles.statusText, { fontSize: scaleFont(13), color: '#FCD34D' }]}>
                  {strings.ringing}
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* ================= BOTTOM CONTROL ACTIONS ================= */}
        <View
          style={[
            styles.controlsContainer,
            {
              paddingBottom: scaleHeight(46),
              paddingHorizontal: scaleWidth(24),
              backgroundColor: 'transparent',
            },
          ]}
        >
          <View style={styles.actionButtonsRow}>
            {/* Audio Mute Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                const next = !isMuted;
                setIsMuted(next);
                agoraCtrlRef.current?.setMuted(next);
              }}
              style={[
                styles.roundActionBtn,
                {
                  width: scaleWidth(56),
                  height: scaleWidth(56),
                  borderRadius: scaleWidth(28),
                  backgroundColor: isMuted
                    ? '#EF4444'
                    : isVideo
                    ? 'rgba(15, 8, 9, 0.48)'
                    : 'rgba(255, 255, 255, 0.18)',
                },
              ]}
              accessibilityLabel={isMuted ? strings.unmute : strings.mute}
            >
              <Ionicons
                name={isMuted ? 'mic-off' : 'mic'}
                size={scaleFont(24)}
                color="#FFFFFF"
              />
            </TouchableOpacity>

            {/* Video Camera Toggle (Only in Video mode) */}
            {isVideo && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => {
                  const nextOff = !isCameraOff;
                  setIsCameraOff(nextOff);
                  agoraCtrlRef.current?.setCameraEnabled(!nextOff);
                }}
                style={[
                  styles.roundActionBtn,
                  {
                    width: scaleWidth(56),
                    height: scaleWidth(56),
                    borderRadius: scaleWidth(28),
                    backgroundColor: isCameraOff ? '#EF4444' : 'rgba(15, 8, 9, 0.48)',
                  },
                ]}
                accessibilityLabel={isCameraOff ? 'Turn on camera' : 'Turn off camera'}
              >
                <Ionicons
                  name={isCameraOff ? 'videocam-off' : 'videocam'}
                  size={scaleFont(24)}
                  color="#FFFFFF"
                />
              </TouchableOpacity>
            )}

            {/* End Call Button (Big Red Button) */}
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleEndCall}
              style={[
                styles.endCallButton,
                {
                  width: scaleWidth(68),
                  height: scaleWidth(68),
                  borderRadius: scaleWidth(34),
                },
              ]}
              accessibilityLabel={strings.endCall}
            >
              <Ionicons
                name="call"
                size={scaleFont(30)}
                color="#FFFFFF"
                style={{ transform: [{ rotate: '135deg' }] }}
              />
            </TouchableOpacity>

            {/* Speakerphone Toggle */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                const next = !isSpeakerOn;
                setIsSpeakerOn(next);
                agoraCtrlRef.current?.setSpeakerphone(next);
              }}
              style={[
                styles.roundActionBtn,
                {
                  width: scaleWidth(56),
                  height: scaleWidth(56),
                  borderRadius: scaleWidth(28),
                  backgroundColor: isSpeakerOn
                    ? '#3B82F6'
                    : isVideo
                    ? 'rgba(15, 8, 9, 0.48)'
                    : 'rgba(255, 255, 255, 0.18)',
                },
              ]}
              accessibilityLabel={isSpeakerOn ? 'Turn off speaker' : 'Turn on speaker'}
            >
              <Ionicons
                name={isSpeakerOn ? 'volume-high' : 'volume-medium-outline'}
                size={scaleFont(24)}
                color="#FFFFFF"
              />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: '#0F0809',
    justifyContent: 'space-between',
  },
  videoDarkOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(15, 8, 9, 0.45)',
  },
  localPipCard: {
    position: 'absolute',
    backgroundColor: '#1E293B',
    borderWidth: 2,
    borderColor: '#D4AF37',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 8,
  },
  pipInnerVideo: {
    flex: 1,
    backgroundColor: '#334155',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pipLabel: {
    fontFamily: typography.sansMedium,
    color: '#CBD5E1',
    marginTop: 4,
  },
  pipFlipBtn: {
    position: 'absolute',
    bottom: 6,
    right: 6,
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    borderRadius: 12,
    padding: 4,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandText: {
    fontFamily: typography.sansBold,
    color: '#FEF3C7',
    letterSpacing: 0.4,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  subtitleText: {
    fontFamily: typography.sansMedium,
    color: '#93C5FD',
    letterSpacing: 0.3,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  switchModePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: 'rgba(253, 230, 138, 0.4)',
  },
  switchModeText: {
    fontFamily: typography.sansBold,
    color: '#FDE68A',
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  avatarRingOuter: {
    padding: 6,
    borderRadius: 9999,
    borderWidth: 1.5,
    borderColor: 'rgba(212, 175, 55, 0.35)',
  },
  avatarRingMiddle: {
    padding: 6,
    borderRadius: 9999,
    borderWidth: 2,
    borderColor: '#D4AF37',
  },
  avatar: {
    backgroundColor: '#2A1810',
  },
  videoDevoteeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 20,
  },
  liveBeaconDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
    marginRight: 8,
  },
  videoDevoteeBadgeText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
  devoteeName: {
    fontFamily: typography.serifBold,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  statusBox: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  statusText: {
    fontFamily: typography.sansMedium,
  },
  greenPulse: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#4ADE80',
  },
  controlsContainer: {
    alignItems: 'center',
    zIndex: 10,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 20,
  },
  roundActionBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.2)',
  },
  endCallButton: {
    backgroundColor: '#DC2626',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#DC2626',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 10,
    elevation: 8,
  },
  concludedOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
  },
  concludedCard: {
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
    elevation: 10,
  },
  concludedIconCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#DCFCE7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  concludedTitle: {
    fontFamily: typography.serifBold,
    color: '#0F172A',
    textAlign: 'center',
  },
  concludedSub: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
    textAlign: 'center',
    marginTop: 4,
  },
  billSummaryBox: {
    width: '100%',
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  billRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  billLabel: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
  },
  billValue: {
    fontFamily: typography.sansBold,
    color: '#1E293B',
  },
  doneBtn: {
    width: '100%',
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
});
