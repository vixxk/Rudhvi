import React, { useEffect, useState } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../theme/useResponsive';
import { typography } from '../../../theme/typography';
import { endCallApi, getCallSessionApi } from '../../../api/apiClient';
import incomingCallNative from '../../../utils/incomingCall';

export interface AstrologerLiveCallData {
  sessionId: string;
  callType: 'audio' | 'video';
  ratePerMin: number;
  userName?: string;
  userAvatar?: string;
  agoraAppId?: string;
  agoraChannel?: string;
  agoraToken?: string;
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
  earned: string;
  mute: string;
  unmute: string;
  speaker: string;
  camera: string;
  endCall: string;
  concluded: string;
  duration: string;
  totalEarned: string;
  done: string;
}> = {
  English: {
    liveAudio: 'Live Audio Consultation',
    liveVideo: 'Live Video Consultation',
    earned: 'Earned',
    mute: 'Mute',
    unmute: 'Unmute',
    speaker: 'Speaker',
    camera: 'Camera',
    endCall: 'End Call',
    concluded: 'Consultation Concluded',
    duration: 'Duration',
    totalEarned: 'Total Dakshina',
    done: 'Done',
  },
  Hindi: {
    liveAudio: 'लाइव ऑडियो परामर्श',
    liveVideo: 'लाइव वीडियो परामर्श',
    earned: 'कमाई',
    mute: 'म्यूट',
    unmute: 'अनम्यूट',
    speaker: 'स्पीकर',
    camera: 'कैमरा',
    endCall: 'कॉल समाप्त करें',
    concluded: 'परामर्श समाप्त हुआ',
    duration: 'अवधि',
    totalEarned: 'कुल दक्षिणा',
    done: 'पूर्ण',
  },
};

export default function AstrologerLiveCallModal({
  visible,
  call,
  currentLanguage = 'English',
  onClose,
}: AstrologerLiveCallModalProps): React.JSX.Element | null {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const strings = LABELS[currentLanguage] || LABELS.English;

  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isCameraOff, setIsCameraOff] = useState(false);
  const [endedSummary, setEndedSummary] = useState<{ mins: number; billed: number } | null>(null);

  useEffect(() => {
    if (!visible || !call) return;
    setSecondsElapsed(0);
    setIsMuted(false);
    setIsSpeakerOn(true);
    setIsCameraOff(false);
    setEndedSummary(null);

    const timer = setInterval(() => {
      setSecondsElapsed((s) => s + 1);
    }, 1000);

    // Poll session state every 3s so if devotee ends call or runs out of balance, astrologer updates cleanly
    const poller = setInterval(async () => {
      try {
        const res = await getCallSessionApi(call.sessionId);
        const sess = res?.data?.session;
        if (sess && (sess.status === 'completed' || sess.status === 'cancelled')) {
          clearInterval(timer);
          clearInterval(poller);
          incomingCallNative.stopCallService();
          setEndedSummary({
            mins: Number(sess.totalMinutes || Math.max(1, Math.ceil(secondsElapsed / 60))),
            billed: Number(sess.totalBilled || 0),
          });
        }
      } catch {}
    }, 3000);

    return () => {
      clearInterval(timer);
      clearInterval(poller);
    };
  }, [visible, call?.sessionId]);

  if (!visible || !call) return null;

  const ratePerMin = Number(call.ratePerMin || 35);
  const currentMins = secondsElapsed > 0 ? Math.max(1, Math.ceil(secondsElapsed / 60)) : 0;
  const currentEarned = currentMins * ratePerMin;
  const isVideo = call.callType === 'video';

  const formatTimer = (sec: number) => {
    const m = Math.floor(sec / 60);
    const s = sec % 60;
    return `${m < 10 ? '0' : ''}${m}:${s < 10 ? '0' : ''}${s}`;
  };

  const handleEndCall = async () => {
    incomingCallNative.stopCallService();
    try {
      const res = await endCallApi({ sessionId: call.sessionId, reason: 'astrologer_ended' });
      const data = res?.data;
      setEndedSummary({
        mins: Number(data?.totalMinutes ?? currentMins),
        billed: Number(data?.totalBilled ?? currentEarned),
      });
    } catch {
      setEndedSummary({ mins: currentMins, billed: currentEarned });
    }
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.container}>
        <StatusBar barStyle="light-content" />

        {endedSummary ? (
          <View style={[styles.summaryCard, { padding: scaleWidth(24), width: '86%' }]}>
            <Ionicons name="checkmark-circle" size={scaleFont(48)} color="#2E7D32" />
            <Text style={[styles.summaryTitle, { fontSize: scaleFont(20), marginTop: scaleHeight(12) }]}>
              {strings.concluded}
            </Text>
            <View style={[styles.summaryRow, { marginTop: scaleHeight(18) }]}>
              <Text style={[styles.summaryLabel, { fontSize: scaleFont(14) }]}>{strings.duration}</Text>
              <Text style={[styles.summaryVal, { fontSize: scaleFont(15) }]}>{endedSummary.mins} min</Text>
            </View>
            <View style={[styles.summaryRow, { marginTop: scaleHeight(10) }]}>
              <Text style={[styles.summaryLabel, { fontSize: scaleFont(14) }]}>{strings.totalEarned}</Text>
              <Text style={[styles.summaryVal, { fontSize: scaleFont(17), color: '#2E7D32' }]}>
                +₹{endedSummary.billed}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.doneBtn, { marginTop: scaleHeight(22), paddingVertical: scaleHeight(12) }]}
              onPress={onClose}
            >
              <Text style={[styles.doneBtnText, { fontSize: scaleFont(15) }]}>{strings.done}</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={{ alignItems: 'center', marginTop: scaleHeight(54) }}>
              <Text style={[styles.headerSubtitle, { fontSize: scaleFont(12) }]}>
                {isVideo ? strings.liveVideo : strings.liveAudio}
              </Text>
              <Text style={[styles.timerText, { fontSize: scaleFont(30), marginTop: scaleHeight(8) }]}>
                {formatTimer(secondsElapsed)}
              </Text>
              <View style={[styles.earnedBadge, { marginTop: scaleHeight(10), paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(5) }]}>
                <Text style={[styles.earnedText, { fontSize: scaleFont(13) }]}>
                  {strings.earned}: ₹{currentEarned} (₹{ratePerMin}/min)
                </Text>
              </View>
            </View>

            <View style={{ alignItems: 'center' }}>
              <View
                style={[
                  styles.avatarBox,
                  { width: scaleWidth(124), height: scaleWidth(124), borderRadius: scaleWidth(62) },
                ]}
              >
                {call.userAvatar ? (
                  <Image source={{ uri: call.userAvatar }} style={styles.avatarImg} />
                ) : (
                  <Ionicons name="person" size={scaleFont(52)} color="#D99426" />
                )}
              </View>
              <Text style={[styles.devoteeName, { fontSize: scaleFont(24), marginTop: scaleHeight(18) }]}>
                {call.userName || 'Devotee'}
              </Text>
            </View>

            <View style={[styles.controlsRow, { paddingBottom: scaleHeight(48), paddingHorizontal: scaleWidth(28) }]}>
              <TouchableOpacity
                style={[styles.ctrlBtn, isMuted && styles.ctrlBtnActive]}
                onPress={() => setIsMuted(!isMuted)}
              >
                <Ionicons name={isMuted ? 'mic-off' : 'mic'} size={scaleFont(22)} color="#FCFAF7" />
                <Text style={[styles.ctrlLabel, { fontSize: scaleFont(11) }]}>
                  {isMuted ? strings.unmute : strings.mute}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.ctrlBtn, isSpeakerOn && styles.ctrlBtnActive]}
                onPress={() => setIsSpeakerOn(!isSpeakerOn)}
              >
                <Ionicons name={isSpeakerOn ? 'volume-high' : 'volume-mute'} size={scaleFont(22)} color="#FCFAF7" />
                <Text style={[styles.ctrlLabel, { fontSize: scaleFont(11) }]}>{strings.speaker}</Text>
              </TouchableOpacity>

              {isVideo && (
                <TouchableOpacity
                  style={[styles.ctrlBtn, isCameraOff && styles.ctrlBtnActive]}
                  onPress={() => setIsCameraOff(!isCameraOff)}
                >
                  <Ionicons name={isCameraOff ? 'videocam-off' : 'videocam'} size={scaleFont(22)} color="#FCFAF7" />
                  <Text style={[styles.ctrlLabel, { fontSize: scaleFont(11) }]}>{strings.camera}</Text>
                </TouchableOpacity>
              )}

              <TouchableOpacity style={styles.endBtn} onPress={handleEndCall}>
                <Ionicons name="call" size={scaleFont(24)} color="#FFFFFF" style={{ transform: [{ rotate: '135deg' }] }} />
              </TouchableOpacity>
            </View>
          </>
        )}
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
  headerSubtitle: {
    color: '#D99426',
    fontFamily: typography.sansBold,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  timerText: {
    color: '#FCFAF7',
    fontFamily: typography.serifBold,
  },
  earnedBadge: {
    backgroundColor: 'rgba(217, 148, 38, 0.16)',
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(217, 148, 38, 0.4)',
  },
  earnedText: {
    color: '#F5C45E',
    fontFamily: typography.sansSemiBold,
  },
  avatarBox: {
    backgroundColor: '#430A0A',
    borderWidth: 3,
    borderColor: '#D99426',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
  },
  devoteeName: {
    color: '#FCFAF7',
    fontFamily: typography.serifBold,
  },
  controlsRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  ctrlBtn: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctrlBtnActive: {
    backgroundColor: '#800000',
    borderWidth: 1,
    borderColor: '#D99426',
  },
  ctrlLabel: {
    color: '#F3DEC0',
    fontFamily: typography.sansRegular,
    marginTop: 4,
  },
  endBtn: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#C62828',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    marginVertical: 'auto',
    backgroundColor: '#FCFAF7',
    borderRadius: 20,
    alignItems: 'center',
  },
  summaryTitle: {
    color: '#2A0505',
    fontFamily: typography.serifBold,
  },
  summaryRow: {
    width: '100%',
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#ECE4D8',
    paddingBottom: 8,
  },
  summaryLabel: {
    color: '#6E6259',
    fontFamily: typography.sansRegular,
  },
  summaryVal: {
    color: '#2A0505',
    fontFamily: typography.sansBold,
  },
  doneBtn: {
    width: '100%',
    backgroundColor: '#800000',
    borderRadius: 12,
    alignItems: 'center',
  },
  doneBtnText: {
    color: '#FFFFFF',
    fontFamily: typography.sansBold,
  },
});
