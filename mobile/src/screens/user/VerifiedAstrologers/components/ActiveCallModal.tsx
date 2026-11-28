import React, { useState, useEffect, useRef } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Astrologer } from '../../../../types/astrologer';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import SunLogo from '../../UserDashboard/components/SunLogo';
import {
  startCallApi,
  endCallApi,
  getCallSessionApi,
  rechargeWalletApi,
} from '../../../../api/apiClient';
import incomingCallNative from '../../../../utils/incomingCall';
import { useWallet } from '../../../../context/WalletContext';
import { useAuth } from '../../../../context/AuthContext';
import { resolveAstrologerAvatar } from '../../../../utils/astrologerImageUtils';

export interface ActiveCallModalProps {
  visible: boolean;
  onClose: () => void;
  astrologer: Astrologer | null;
  initialCallType?: 'audio' | 'video';
  userBalance?: number;
  onCallCompleted?: (data: { mins: number; billed: number; astrologerName: string }) => void;
}

export default function ActiveCallModal({
  visible,
  onClose,
  astrologer,
  initialCallType = 'audio',
  userBalance,
  onCallCompleted,
}: ActiveCallModalProps): React.JSX.Element | null {
  const { scaleFont, scaleWidth, scaleHeight, width, height } = useResponsive();
  const { balance: walletBalance, refreshBalance } = useWallet();
  const { user } = useAuth();
  const effectiveBalance = userBalance ?? walletBalance;

  const [showQuickRechargeModal, setShowQuickRechargeModal] = useState<boolean>(false);
  const [isRecharging, setIsRecharging] = useState<boolean>(false);

  const [callType, setCallType] = useState<'audio' | 'video'>(initialCallType);
  const [callState, setCallState] = useState<
    'connecting' | 'securing_agora' | 'ringing' | 'connected' | 'ended'
  >('connecting');
  const [statusReason, setStatusReason] = useState<string>('');
  const [secondsElapsed, setSecondsElapsed] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [isSpeakerOn, setIsSpeakerOn] = useState(true);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('front');

  // Agora connection metadata
  const [agoraSession, setAgoraSession] = useState<{
    appId: string;
    channelName: string;
    token: string;
    uid: number;
  } | null>(null);

  // Concluded / outcome modal
  const [concludedData, setConcludedData] = useState<{
    mins: number;
    billed: number;
  } | null>(null);
  const [callOutcome, setCallOutcome] = useState<
    'connected_ended' | 'rejected' | 'not_connected' | null
  >(null);
  const [retryKey, setRetryKey] = useState(0);

  const activeSessionIdRef = useRef<string>('');
  const wasConnectedRef = useRef<boolean>(false);

  // Synchronize initial call type when modal becomes visible
  useEffect(() => {
    if (visible) {
      setCallType(initialCallType || 'audio');
      setCallState('connecting');
      setStatusReason('');
      setSecondsElapsed(0);
      setIsMuted(false);
      setIsSpeakerOn(true);
      setIsVideoMuted(false);
      setConcludedData(null);
      setCallOutcome(null);
      setAgoraSession(null);
      activeSessionIdRef.current = '';
      wasConnectedRef.current = false;
    } else {
      incomingCallNative.stopCallService();
    }
  }, [visible, initialCallType]);

  // Initiate Mingo-style call via /api/calls/start and wait for astrologer acceptance
  useEffect(() => {
    if (!visible || !astrologer) return;

    let isMounted = true;
    let pollTimer: any = null;
    let ringTimeout: any = null;
    let activeSessionId = '';
    const chosenCallType = initialCallType || 'audio';

    const initCall = async () => {
      try {
        setCallState('securing_agora');
        setStatusReason('');
        setCallOutcome(null);
        setConcludedData(null);
        wasConnectedRef.current = false;
        activeSessionIdRef.current = '';

        const res = await startCallApi({
          userId: user?.userId || 'default_user',
          astrologerId: String(astrologer.id || astrologer.name),
          callType: chosenCallType,
          userName: user?.fullName || 'Devotee',
          userAvatar: user?.avatarUrl || '',
        });

        if (!isMounted) return;

        if (!res?.success || !res?.data?.sessionId) {
          setStatusReason(res?.message || 'Unable to connect call. Please try again.');
          setCallState('ended');
          setCallOutcome('not_connected');
          return;
        }

        const data = res.data;
        activeSessionId = data.sessionId;
        activeSessionIdRef.current = activeSessionId;
        setAgoraSession({
          appId: data.agoraAppId,
          channelName: data.agoraChannel || data.sessionId,
          token: data.agoraToken,
          uid: data.agoraUid || 0,
        });
        setCallState('ringing');

        // 45s unanswered ring timeout (Mingo pattern)
        ringTimeout = setTimeout(async () => {
          if (!isMounted) return;
          if (pollTimer) clearInterval(pollTimer);
          try {
            await endCallApi({ sessionId: activeSessionId, reason: 'missed_timeout' });
          } catch {}
          if (isMounted) {
            setStatusReason(`${astrologer.name} did not answer. No amount was deducted.`);
            setCallState('ended');
            setCallOutcome('not_connected');
          }
        }, 45_000);

        // Poll session status every 2s for accept / reject / auto-end
        pollTimer = setInterval(async () => {
          if (!isMounted || !activeSessionId) return;
          try {
            const sessRes = await getCallSessionApi(activeSessionId);
            const sess = sessRes?.data?.session;
            if (!sess || !isMounted) return;

            if (sess.status === 'active' && sess.isAccepted) {
              clearTimeout(ringTimeout);
              wasConnectedRef.current = true;
              setCallState((prev) => {
                if (prev !== 'connected') {
                  incomingCallNative.startCallService(astrologer.name, chosenCallType);
                  return 'connected';
                }
                return prev;
              });
            } else if (sess.status === 'rejected') {
              clearTimeout(ringTimeout);
              clearInterval(pollTimer);
              incomingCallNative.stopCallService();
              const isMissed =
                sess.rejectionReason === 'missed_timeout' ||
                sess.callEndedReason === 'missed_timeout';
              setStatusReason(
                isMissed
                  ? `${astrologer.name} did not answer. No amount was deducted.`
                  : sess.rejectionReason || `${astrologer.name} declined the call. No amount was deducted.`
              );
              setCallState('ended');
              setCallOutcome(isMissed ? 'not_connected' : 'rejected');
            } else if (sess.status === 'completed' || sess.status === 'cancelled') {
              clearTimeout(ringTimeout);
              clearInterval(pollTimer);
              incomingCallNative.stopCallService();
              if (!wasConnectedRef.current && sess.status === 'cancelled') {
                setStatusReason(
                  sess.callEndedReason === 'missed_timeout'
                    ? `${astrologer.name} did not answer. No amount was deducted.`
                    : 'Call was cancelled before connecting.'
                );
                setCallState('ended');
                setCallOutcome('not_connected');
              } else {
                setStatusReason(
                  sess.callEndedReason === 'insufficient_balance'
                    ? 'Wallet balance depleted'
                    : ''
                );
                setCallState('ended');
                setCallOutcome('connected_ended');
                setConcludedData({
                  mins: Number(sess.totalMinutes || 0),
                  billed: Number(sess.totalBilled || 0),
                });
                refreshBalance().catch(() => {});
              }
            }
          } catch {}
        }, 2000);
      } catch (err: any) {
        if (!isMounted) return;
        setStatusReason(err?.message || 'Unable to connect call. Please try again.');
        setCallState('ended');
        setCallOutcome('not_connected');
      }
    };

    initCall();

    return () => {
      isMounted = false;
      if (pollTimer) clearInterval(pollTimer);
      if (ringTimeout) clearTimeout(ringTimeout);
    };
  }, [visible, astrologer?.id, initialCallType, retryKey]);

  // Active call duration timer (backend 60s billing timer handles authoritative deductions)
  useEffect(() => {
    let interval: any = null;
    if (visible && callState === 'connected') {
      interval = setInterval(() => {
        setSecondsElapsed((prev) => {
          const next = prev + 1;
          if (next > 0 && next % 60 === 0) {
            refreshBalance().catch(() => {});
          }
          return next;
        });
      }, 1000);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [visible, callState]);

  const handleQuickRecharge = async (amount: number) => {
    try {
      setIsRecharging(true);
      await rechargeWalletApi({
        userId: user?.userId || 'default_user',
        amount,
        paymentMethod: 'UPI',
        planTitle: 'Quick Call Top-up',
      });
      await refreshBalance();
      setShowQuickRechargeModal(false);
    } catch {}
    finally {
      setIsRecharging(false);
    }
  };

  if (!astrologer) return null;

  const ratePerMin = astrologer.pricePerMin || 21;
  const currentMinutes = Math.max(1, Math.ceil(secondsElapsed / 60));
  const currentTotalBilled = secondsElapsed > 0 ? currentMinutes * ratePerMin : 0;

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleEndCall = async () => {
    const sid = activeSessionIdRef.current || agoraSession?.channelName;
    const wasConnected = wasConnectedRef.current;

    incomingCallNative.stopCallService();
    setCallState('ended');

    if (!wasConnected) {
      if (sid) {
        endCallApi({ sessionId: sid, reason: 'caller_cancelled' }).catch(() => null);
      }
      onClose();
      return;
    }

    let elapsedMinutes = secondsElapsed > 0 ? Math.max(1, Math.ceil(secondsElapsed / 60)) : 0;
    let totalBilled = elapsedMinutes * ratePerMin;

    try {
      if (sid) {
        const res = await endCallApi({ sessionId: sid, reason: 'user_ended' }).catch(() => null);
        const data = res?.data;
        if (data) {
          elapsedMinutes = Number(data.totalMinutes ?? elapsedMinutes);
          totalBilled = Number(data.totalBilled ?? totalBilled);
        }
      }
      refreshBalance();
    } catch {}

    setCallOutcome('connected_ended');
    setConcludedData({
      mins: elapsedMinutes,
      billed: totalBilled,
    });

    if (onCallCompleted) {
      onCallCompleted({
        mins: elapsedMinutes,
        billed: totalBilled,
        astrologerName: astrologer.name,
      });
    }
  };

  const avatarSource = resolveAstrologerAvatar(astrologer.avatarUrl, astrologer.name);

  const isVideo = callType === 'video';

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleEndCall}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        <StatusBar barStyle="light-content" />

        {/* ================= VIDEO MODE BACKGROUND SURFACE ================= */}
        {isVideo && (
          <View style={StyleSheet.absoluteFill}>
            {/* Simulated Live Remote Video Stream of Astrologer Sanctuary */}
            <Image
              source={avatarSource}
              style={StyleSheet.absoluteFill}
              resizeMode="cover"
              blurRadius={Platform.OS === 'ios' ? 1 : 2}
            />
            {/* Sacred dark gradient overlay for crystal clear contrast */}
            <View style={styles.videoDarkOverlay} />

            {/* Local Devotee Picture-in-Picture (PiP) Window */}
            {!isVideoMuted && (
              <View
                style={[
                  styles.localPipCard,
                  {
                    top: scaleHeight(100),
                    right: scaleWidth(18),
                    width: scaleWidth(100),
                    height: scaleHeight(140),
                    borderRadius: scaleWidth(14),
                  },
                ]}
              >
                <View style={styles.pipInnerVideo}>
                  <Ionicons name="person" size={scaleFont(36)} color="#E2E8F0" />
                  <Text style={[styles.pipLabel, { fontSize: scaleFont(9.5) }]}>You (Live)</Text>
                </View>
                {/* Flip camera shortcut */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => setCameraFacing(cameraFacing === 'front' ? 'back' : 'front')}
                  style={styles.pipFlipBtn}
                  accessibilityLabel="Flip camera"
                >
                  <Ionicons name="camera-reverse" size={scaleFont(14)} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* ================= TOP HEADER ================= */}
        <View
          style={[
            styles.headerRow,
            {
              paddingTop: scaleHeight(48),
              paddingHorizontal: scaleWidth(20),
            },
          ]}
        >
          <View style={styles.brandRow}>
            <SunLogo size={scaleFont(22)} color={colors.gold} />
            <View style={{ marginLeft: scaleWidth(8) }}>
              <Text style={[styles.brandText, { fontSize: scaleFont(12.5) }]}>
                {isVideo ? 'RUDHVI VEDIC DARSHAN' : 'RUDHVI VEDIC VOICE'}
              </Text>
              <Text style={[styles.agoraBadge, { fontSize: scaleFont(9.5) }]}>
                AGORA RTC HD ENCRYPTED
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            {/* Audio / Video Switcher Pill */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setCallType(isVideo ? 'audio' : 'video')}
              style={[styles.switchModePill, { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(5) }]}
            >
              <Ionicons
                name={isVideo ? 'mic-outline' : 'videocam-outline'}
                size={scaleFont(14)}
                color="#FDE68A"
                style={{ marginRight: 4 }}
              />
              <Text style={[styles.switchModeText, { fontSize: scaleFont(11) }]}>
                {isVideo ? 'Audio' : 'Video'}
              </Text>
            </TouchableOpacity>

            {/* Rate Badge */}
            <View style={[styles.rateBadge, { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(5) }]}>
              <Text style={[styles.rateBadgeText, { fontSize: scaleFont(11.5) }]}>
                ₹{ratePerMin}/min
              </Text>
            </View>
          </View>
        </View>

        {/* Low Balance In-Call Warning Banner with Recharge without ending call */}
        {callState === 'connected' && effectiveBalance < ratePerMin * 2 && (
          <View
            style={{
              marginHorizontal: scaleWidth(16),
              marginBottom: scaleHeight(8),
              backgroundColor: 'rgba(220, 38, 38, 0.92)',
              borderRadius: scaleWidth(10),
              paddingHorizontal: scaleWidth(12),
              paddingVertical: scaleHeight(8),
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <Text style={{ color: '#FFFFFF', fontSize: scaleFont(11.5), fontWeight: '600', flex: 1, marginRight: scaleWidth(8) }}>
              Low Balance: ₹{effectiveBalance} (~1 min left at ₹{ratePerMin}/min)
            </Text>
            <TouchableOpacity
              onPress={() => setShowQuickRechargeModal(true)}
              style={{
                backgroundColor: '#FFFFFF',
                paddingHorizontal: scaleWidth(10),
                paddingVertical: scaleHeight(5),
                borderRadius: scaleWidth(6),
              }}
            >
              <Text style={{ color: '#DC2626', fontSize: scaleFont(11), fontWeight: '700' }}>Recharge</Text>
            </TouchableOpacity>
          </View>
        )}

        {/* In-Call Quick Recharge Modal */}
        <Modal
          visible={showQuickRechargeModal}
          transparent
          statusBarTranslucent={true}
          navigationBarTranslucent={true}
          animationType="fade"
          onRequestClose={() => setShowQuickRechargeModal(false)}
        >
          <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'center', alignItems: 'center', padding: scaleWidth(20) }}>
            <View style={{ backgroundColor: '#FFFFFF', borderRadius: scaleWidth(16), padding: scaleWidth(20), width: '100%', maxWidth: 360 }}>
              <Text style={{ fontSize: scaleFont(16), fontWeight: '700', color: '#1E293B', marginBottom: scaleHeight(4) }}>
                Quick Call Top-up
              </Text>
              <Text style={{ fontSize: scaleFont(12), color: '#64748B', marginBottom: scaleHeight(14) }}>
                Add credits without ending your call. Current balance: ₹{effectiveBalance}.
              </Text>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: scaleWidth(8), marginBottom: scaleHeight(14) }}>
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
                    <Text style={{ fontSize: scaleFont(15), fontWeight: '700', color: '#C2410C' }}>+₹{amt}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity
                onPress={() => setShowQuickRechargeModal(false)}
                disabled={isRecharging}
                style={{ alignItems: 'center', paddingVertical: scaleHeight(8) }}
              >
                <Text style={{ color: '#64748B', fontSize: scaleFont(13), fontWeight: '600' }}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>

        {/* ================= CENTER ASTROLOGER HERO & STATUS ================= */}
        <View style={styles.centerContainer}>
          {!isVideo ? (
            <View style={styles.avatarRingOuter}>
              <View style={styles.avatarRingMiddle}>
                <Image
                  source={avatarSource}
                  style={[
                    styles.avatar,
                    {
                      width: scaleWidth(116),
                      height: scaleWidth(116),
                      borderRadius: scaleWidth(58),
                    },
                  ]}
                  resizeMode="cover"
                />
              </View>
            </View>
          ) : (
            <View style={styles.videoAstrologerBadge}>
              <View style={styles.liveBeaconDot} />
              <Text style={[styles.videoAstrologerBadgeText, { fontSize: scaleFont(12) }]}>
                Live with {astrologer.name}
              </Text>
            </View>
          )}

          {!isVideo && (
            <>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: scaleHeight(16) }}>
                <Text style={[styles.astrologerName, { fontSize: scaleFont(22) }]}>
                  {astrologer.name}
                </Text>
                {astrologer.isVerified && (
                  <MaterialCommunityIcons
                    name="check-decagram"
                    size={scaleFont(20)}
                    color="#38BDF8"
                    style={{ marginLeft: 6 }}
                  />
                )}
              </View>

              <Text style={[styles.experienceText, { fontSize: scaleFont(13), marginTop: scaleHeight(4) }]}>
                {astrologer.experienceYears || 10}+ Years Experience • Vedic Astrologer
              </Text>
            </>
          )}

          {/* Connection State & Timer Box */}
          <View
            style={[
              styles.statusBox,
              {
                marginTop: isVideo ? scaleHeight(8) : scaleHeight(18),
                borderRadius: scaleWidth(20),
                paddingHorizontal: scaleWidth(18),
                paddingVertical: scaleHeight(7),
                backgroundColor: isVideo ? 'rgba(0, 0, 0, 0.65)' : 'rgba(255, 255, 255, 0.10)',
              },
            ]}
          >
            {callState === 'connecting' && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#FCD34D" style={{ marginRight: 8 }} />
                <Text style={[styles.statusText, { fontSize: scaleFont(13), color: '#FCD34D' }]}>
                  Initializing Agora RTC Line...
                </Text>
              </View>
            )}

            {callState === 'securing_agora' && (
              <Text style={[styles.statusText, { fontSize: scaleFont(13), color: '#93C5FD' }]}>
                Connecting 256-bit sacred channel...
              </Text>
            )}

            {callState === 'ringing' && (
              <Text style={[styles.statusText, { fontSize: scaleFont(13), color: '#93C5FD' }]}>
                Ringing {astrologer.name}'s sanctum...
              </Text>
            )}

            {callState === 'connected' && (
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <View style={styles.greenPulse} />
                <Text style={[styles.statusText, { fontSize: scaleFont(14), color: '#4ADE80', marginLeft: 8 }]}>
                  Connected • {formatTimer(secondsElapsed)}
                </Text>
                {secondsElapsed > 0 && (
                  <Text style={[styles.liveBillingText, { fontSize: scaleFont(12.5), marginLeft: 10 }]}>
                    • ₹{currentTotalBilled}
                  </Text>
                )}
              </View>
            )}
          </View>
        </View>

        {/* ================= BOTTOM CONTROL ACTIONS ================= */}
        <View
          style={[
            styles.controlsContainer,
            {
              paddingBottom: scaleHeight(46),
              paddingHorizontal: scaleWidth(24),
              backgroundColor: isVideo ? 'rgba(15, 8, 9, 0.75)' : 'transparent',
            },
          ]}
        >
          <View style={styles.actionButtonsRow}>
            {/* Audio Mute Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => setIsMuted(!isMuted)}
              style={[
                styles.roundActionBtn,
                {
                  width: scaleWidth(56),
                  height: scaleWidth(56),
                  borderRadius: scaleWidth(28),
                  backgroundColor: isMuted ? '#EF4444' : 'rgba(255, 255, 255, 0.18)',
                },
              ]}
              accessibilityLabel={isMuted ? 'Unmute microphone' : 'Mute microphone'}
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
                onPress={() => setIsVideoMuted(!isVideoMuted)}
                style={[
                  styles.roundActionBtn,
                  {
                    width: scaleWidth(56),
                    height: scaleWidth(56),
                    borderRadius: scaleWidth(28),
                    backgroundColor: isVideoMuted ? '#EF4444' : 'rgba(255, 255, 255, 0.18)',
                  },
                ]}
                accessibilityLabel={isVideoMuted ? 'Turn on camera' : 'Turn off camera'}
              >
                <Ionicons
                  name={isVideoMuted ? 'videocam-off' : 'videocam'}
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
              accessibilityLabel="End live consultation"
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
              onPress={() => setIsSpeakerOn(!isSpeakerOn)}
              style={[
                styles.roundActionBtn,
                {
                  width: scaleWidth(56),
                  height: scaleWidth(56),
                  borderRadius: scaleWidth(28),
                  backgroundColor: isSpeakerOn ? '#3B82F6' : 'rgba(255, 255, 255, 0.18)',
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

          <Text style={[styles.endCallNotice, { fontSize: scaleFont(11.5), marginTop: scaleHeight(14) }]}>
            Agora RTC channel active • Tap red button to conclude session
          </Text>
        </View>

        {/* ================= CALL DECLINED / NOT CONNECTED MODAL ================= */}
        {(callOutcome === 'rejected' || callOutcome === 'not_connected') && (
          <Modal visible transparent animationType="fade">
            <View style={styles.concludedOverlay}>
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
                <View
                  style={[
                    styles.concludedIconCircle,
                    { backgroundColor: callOutcome === 'rejected' ? '#FEE2E2' : '#FEF3C7' },
                  ]}
                >
                  <Ionicons
                    name={callOutcome === 'rejected' ? 'close-circle' : 'call-outline'}
                    size={scaleFont(34)}
                    color={callOutcome === 'rejected' ? '#DC2626' : '#D97706'}
                  />
                </View>

                <Text style={[styles.concludedTitle, { fontSize: scaleFont(18) }]}>
                  {callOutcome === 'rejected' ? 'Call Declined' : 'Call Not Connected'}
                </Text>
                <Text style={[styles.concludedSub, { fontSize: scaleFont(13), marginBottom: scaleHeight(18) }]}>
                  {statusReason || `${astrologer.name} is unavailable right now. No amount was deducted.`}
                </Text>

                <View style={{ flexDirection: 'row', gap: scaleWidth(10), width: '100%' }}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={onClose}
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
                      Close
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => setRetryKey((k) => k + 1)}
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
                      Try Again
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Modal>
        )}

        {/* ================= CONSULTATION CONCLUDED MODAL ================= */}
        {callOutcome === 'connected_ended' && concludedData && (
          <Modal visible transparent animationType="fade">
            <View style={styles.concludedOverlay}>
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
                  Consultation Concluded 🙏
                </Text>
                <Text style={[styles.concludedSub, { fontSize: scaleFont(13) }]}>
                  Your sacred consultation with {astrologer.name} has concluded.
                </Text>

                <View style={[styles.billSummaryBox, { marginVertical: scaleHeight(16), padding: scaleWidth(14) }]}>
                  <View style={styles.billRow}>
                    <Text style={[styles.billLabel, { fontSize: scaleFont(13) }]}>Total Duration:</Text>
                    <Text style={[styles.billValue, { fontSize: scaleFont(14) }]}>
                      {concludedData.mins} minute{concludedData.mins > 1 ? 's' : ''}
                    </Text>
                  </View>
                  <View style={[styles.billRow, { marginTop: 8 }]}>
                    <Text style={[styles.billLabel, { fontSize: scaleFont(13) }]}>Rate per minute:</Text>
                    <Text style={[styles.billValue, { fontSize: scaleFont(14) }]}>₹{ratePerMin}</Text>
                  </View>
                  <View style={[styles.divider, { marginVertical: 10 }]} />
                  <View style={styles.billRow}>
                    <Text style={[styles.billLabelBold, { fontSize: scaleFont(14) }]}>Amount Debited:</Text>
                    <Text style={[styles.billValueBold, { fontSize: scaleFont(18), color: colors.primary }]}>
                      ₹{concludedData.billed}
                    </Text>
                  </View>
                </View>

                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={onClose}
                  style={[styles.doneBtn, { paddingVertical: scaleHeight(12), borderRadius: scaleWidth(12) }]}
                >
                  <Text style={[styles.doneBtnText, { fontSize: scaleFont(14.5) }]}>
                    Done & Return
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </Modal>
        )}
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
    letterSpacing: 0.8,
  },
  agoraBadge: {
    fontFamily: typography.sansMedium,
    color: '#93C5FD',
    letterSpacing: 0.5,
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
  rateBadge: {
    backgroundColor: 'rgba(217, 148, 38, 0.25)',
    borderWidth: 1,
    borderColor: '#D99426',
    borderRadius: 14,
  },
  rateBadgeText: {
    fontFamily: typography.sansBold,
    color: '#FDE68A',
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  videoAstrologerBadge: {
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
  videoAstrologerBadgeText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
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
  astrologerName: {
    fontFamily: typography.serifBold,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  experienceText: {
    fontFamily: typography.sansRegular,
    color: '#D1D5DB',
  },
  statusBox: {
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.15)',
  },
  statusText: {
    fontFamily: typography.sansMedium,
  },
  liveBillingText: {
    fontFamily: typography.sansBold,
    color: '#FCD34D',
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
  endCallNotice: {
    fontFamily: typography.sansRegular,
    color: '#9CA3AF',
    textAlign: 'center',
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
  divider: {
    height: 1,
    backgroundColor: '#E2E8F0',
    width: '100%',
  },
  billLabelBold: {
    fontFamily: typography.sansBold,
    color: '#0F172A',
  },
  billValueBold: {
    fontFamily: typography.sansBold,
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
