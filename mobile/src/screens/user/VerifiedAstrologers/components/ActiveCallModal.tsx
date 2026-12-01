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
  connectCallApi,
  endCallApi,
  getCallSessionApi,
  rechargeWalletApi,
} from '../../../../api/apiClient';
import incomingCallNative from '../../../../utils/incomingCall';
import {
  AgoraVideoSurface,
  AgoraSessionController,
  openAppPermissionSettings,
  requestCallPermissions,
  startAgoraSession,
} from '../../../../utils/agoraEngine';
import { useWallet } from '../../../../context/WalletContext';
import { useAuth } from '../../../../context/AuthContext';
import {
  resolveAstrologerAvatar,
  resolveRemoteAvatarUrl,
} from '../../../../utils/astrologerImageUtils';

const FALLBACK_AGORA_APP_ID = '8834c7bd129d4aba90bc322fdba03b4b';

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
  const [isSpeakerOn, setIsSpeakerOn] = useState(initialCallType === 'video');
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [cameraFacing, setCameraFacing] = useState<'front' | 'back'>('front');
  const [liveBalance, setLiveBalance] = useState<number>(effectiveBalance);
  const [remoteUid, setRemoteUid] = useState<number | null>(null);
  const [remoteVideoActive, setRemoteVideoActive] = useState<boolean>(false);
  const [hasPeerConnected, setHasPeerConnected] = useState<boolean>(false);
  const [isEngineReady, setIsEngineReady] = useState<boolean>(false);
  const [astroImgError, setAstroImgError] = useState<boolean>(false);
  const [devoteeImgError, setDevoteeImgError] = useState<boolean>(false);
  const [permissionPrompt, setPermissionPrompt] = useState<{
    message: string;
    canAskAgain: boolean;
  } | null>(null);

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
  const hasPeerConnectedRef = useRef<boolean>(false);
  const agoraCtrlRef = useRef<AgoraSessionController | null>(null);

  useEffect(() => {
    setLiveBalance(effectiveBalance);
  }, [effectiveBalance]);

  // Synchronize initial call type when modal becomes visible
  useEffect(() => {
    if (visible) {
      setCallType(initialCallType || 'audio');
      setCallState('connecting');
      setStatusReason('');
      setSecondsElapsed(0);
      setIsMuted(false);
      setIsSpeakerOn((initialCallType || 'audio') === 'video');
      setIsVideoMuted(false);
      setCameraFacing('front');
      setRemoteUid(null);
      setRemoteVideoActive(false);
      setHasPeerConnected(false);
      setIsEngineReady(false);
      setAstroImgError(false);
      setDevoteeImgError(false);
      setPermissionPrompt(null);
      setConcludedData(null);
      setCallOutcome(null);
      setAgoraSession(null);
      activeSessionIdRef.current = '';
      wasConnectedRef.current = false;
      hasPeerConnectedRef.current = false;
    } else {
      setIsEngineReady(false);
      agoraCtrlRef.current?.destroy();
      agoraCtrlRef.current = null;
      incomingCallNative.stopCallService();
    }
  }, [visible, initialCallType]);

  // Request camera/mic permissions first, then initiate call & join Agora RTC channel
  useEffect(() => {
    if (!visible || !astrologer) return;

    let isMounted = true;
    let pollTimer: any = null;
    let ringTimeout: any = null;
    let activeSessionId = '';
    const chosenCallType = initialCallType || 'audio';

    const initCall = async () => {
      try {
        setCallState('connecting');
        setStatusReason('');
        setCallOutcome(null);
        setConcludedData(null);
        setPermissionPrompt(null);
        setRemoteUid(null);
        setRemoteVideoActive(false);
        setIsEngineReady(false);
        wasConnectedRef.current = false;
        activeSessionIdRef.current = '';

        // 1. Ask for required microphone (+ camera for video) permissions BEFORE starting call
        const perm = await requestCallPermissions(chosenCallType);
        if (!isMounted) return;
        if (!perm.granted) {
          setPermissionPrompt({
            message: perm.message || 'Microphone permission is required for calling.',
            canAskAgain: perm.canAskAgain,
          });
          setCallState('ended');
          return;
        }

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
        if (typeof data.userWalletBalance === 'number') {
          setLiveBalance(data.userWalletBalance);
        }

        const sessionMeta = {
          appId: data.agoraAppId || FALLBACK_AGORA_APP_ID,
          channelName: data.agoraChannel || data.sessionId,
          token: data.agoraToken || '',
          uid: Number(data.agoraUid || 101),
        };
        setAgoraSession(sessionMeta);
        setCallState('ringing');

        // Start real Agora RTC session & local media/preview while ringing
        agoraCtrlRef.current?.destroy();
        const ctrl = startAgoraSession({
          appId: sessionMeta.appId,
          channel: sessionMeta.channelName,
          token: sessionMeta.token,
          uid: sessionMeta.uid,
          callType: chosenCallType,
          onJoined: () => {
            if (!isMounted) return;
            if (chosenCallType === 'audio') {
              agoraCtrlRef.current?.ensureAudioActive?.();
            }
          },
          onRemoteJoined: (rUid) => {
            if (!isMounted) return;
            setRemoteUid(rUid);
            hasPeerConnectedRef.current = true;
            setHasPeerConnected(true);
            wasConnectedRef.current = true;
            clearTimeout(ringTimeout);
            setCallState((prev) => {
              if (prev !== 'connected') {
                incomingCallNative.startCallService(astrologer.name, chosenCallType);
                return 'connected';
              }
              return prev;
            });
            if (chosenCallType === 'audio') {
              agoraCtrlRef.current?.ensureAudioActive?.();
            }
            if (activeSessionIdRef.current) {
              connectCallApi({ sessionId: activeSessionIdRef.current }).catch(() => {});
            }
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
            console.warn(`[ActiveCallModal] Agora error ${code}:`, msg);
          },
        });
        agoraCtrlRef.current = ctrl;
        if (ctrl.isNativeReady) {
          setIsEngineReady(true);
        }

        // 45s unanswered ring timeout
        ringTimeout = setTimeout(async () => {
          if (!isMounted) return;
          if (pollTimer) clearInterval(pollTimer);
          agoraCtrlRef.current?.destroy();
          agoraCtrlRef.current = null;
          try {
            await endCallApi({ sessionId: activeSessionId, reason: 'missed_timeout' });
          } catch {}
          if (isMounted) {
            setStatusReason(`${astrologer.name} did not answer. No amount was deducted.`);
            setCallState('ended');
            setCallOutcome('not_connected');
          }
        }, 45_000);

        // Poll session status every 2s for accept / reject / auto-end / live balance
        pollTimer = setInterval(async () => {
          if (!isMounted || !activeSessionId) return;
          try {
            const sessRes = await getCallSessionApi(activeSessionId);
            const sess = sessRes?.data?.session;
            if (!sess || !isMounted) return;

            if (typeof sess.userWalletBalance === 'number') {
              setLiveBalance(sess.userWalletBalance);
            }

            if (sess.status === 'active' && sess.isAccepted) {
              clearTimeout(ringTimeout);
              if (sess.connectedAt || hasPeerConnectedRef.current) {
                hasPeerConnectedRef.current = true;
                setHasPeerConnected(true);
                wasConnectedRef.current = true;
                setCallState((prev) => {
                  if (prev !== 'connected') {
                    incomingCallNative.startCallService(astrologer.name, chosenCallType);
                    if (chosenCallType === 'audio') {
                      agoraCtrlRef.current?.ensureAudioActive?.();
                    }
                    return 'connected';
                  }
                  return prev;
                });
              } else {
                setCallState((prev) => (prev === 'ringing' ? 'connecting' : prev));
              }
            } else if (sess.status === 'rejected') {
              clearTimeout(ringTimeout);
              clearInterval(pollTimer);
              agoraCtrlRef.current?.destroy();
              agoraCtrlRef.current = null;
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
              agoraCtrlRef.current?.destroy();
              agoraCtrlRef.current = null;
              incomingCallNative.stopCallService();
              if (sess.status === 'cancelled' || (!wasConnectedRef.current && !sess.connectedAt && Number(sess.totalBilled || 0) === 0)) {
                setStatusReason(
                  sess.callEndedReason === 'missed_timeout'
                    ? `${astrologer.name} did not answer. No amount was deducted.`
                    : 'Call did not connect. No amount was deducted.'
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
        agoraCtrlRef.current?.destroy();
        agoraCtrlRef.current = null;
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
      agoraCtrlRef.current?.destroy();
      agoraCtrlRef.current = null;
    };
  }, [visible, astrologer?.id, initialCallType, retryKey]);

  // Active call duration timer — starts ONLY after both peers connect in Agora
  useEffect(() => {
    let interval: any = null;
    if (visible && callState === 'connected' && hasPeerConnected) {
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
  }, [visible, callState, hasPeerConnected]);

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

  const baseChatRate = Number(astrologer.pricing?.chatRate || astrologer.pricePerMin || 25);
  const ratePerMin =
    callType === 'video'
      ? Number(astrologer.pricing?.videoRate || Math.max(baseChatRate, 50))
      : Number(astrologer.pricing?.callRate || Math.max(baseChatRate, 35));
  const displayedBalance = liveBalance;

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins < 10 ? '0' : ''}${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleEndCall = async () => {
    const sid = activeSessionIdRef.current || agoraSession?.channelName;
    const wasConnected = wasConnectedRef.current;

    agoraCtrlRef.current?.destroy();
    agoraCtrlRef.current = null;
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

  const avatarSource = astroImgError
    ? resolveAstrologerAvatar(undefined, astrologer.name)
    : resolveAstrologerAvatar(astrologer.rawAvatarUrl || astrologer.avatarUrl, astrologer.name);
  const devoteeSelfAvatar = !devoteeImgError
    ? resolveRemoteAvatarUrl(user?.avatarUrl)
    : null;

  const isVideo = callType === 'video';
  const showRemoteVideo = Boolean(isVideo && remoteUid && remoteVideoActive);

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      onRequestClose={handleEndCall}
      statusBarTranslucent
      navigationBarTranslucent
    >
      <View style={styles.overlay}>
        <StatusBar barStyle="light-content" />

        {/* ================= VIDEO MODE BACKGROUND SURFACE ================= */}
        {isVideo && (
          <View style={[StyleSheet.absoluteFill, { zIndex: 1 }]} pointerEvents="none">
            {showRemoteVideo ? (
              <AgoraVideoSurface
                uid={remoteUid!}
                style={StyleSheet.absoluteFill}
              />
            ) : (
              <>
                <Image
                  source={avatarSource}
                  onError={() => setAstroImgError(true)}
                  style={StyleSheet.absoluteFill}
                  resizeMode="cover"
                  blurRadius={Platform.OS === 'ios' ? 4 : 6}
                />
                <View style={styles.videoDarkOverlay} />
              </>
            )}
          </View>
        )}

        {/* ================= LOCAL DEVOTEE PICTURE-IN-PICTURE (PiP) WINDOW ================= */}
        {isVideo && !isVideoMuted && (
          <View
            collapsable={false}
            style={[
              styles.localPipCard,
              {
                top: scaleHeight(104),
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
              {isEngineReady && agoraSession ? (
                <AgoraVideoSurface
                  key="devotee-local-pip"
                  uid={0}
                  useTexture={true}
                  zOrderMediaOverlay={true}
                  style={StyleSheet.absoluteFill}
                />
              ) : devoteeSelfAvatar ? (
                <Image
                  source={devoteeSelfAvatar}
                  onError={() => setDevoteeImgError(true)}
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
            {/* Flip camera shortcut */}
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
              paddingTop: scaleHeight(48),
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
                {astrologer.name}
              </Text>
              <Text
                style={[
                  styles.agoraBadge,
                  {
                    fontSize: scaleFont(12),
                    color: callState === 'connected' && hasPeerConnected ? '#4ADE80' : '#E2E8F0',
                    fontVariant: ['tabular-nums'],
                  },
                ]}
              >
                {callState === 'connected' && hasPeerConnected
                  ? formatTimer(secondsElapsed)
                  : callState === 'ringing'
                  ? 'Ringing...'
                  : 'Connecting...'}
              </Text>
            </View>
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            {/* Live Wallet Balance Badge (Top Right) */}
            <View
              style={[
                styles.rateBadge,
                {
                  paddingHorizontal: scaleWidth(10),
                  paddingVertical: scaleHeight(5),
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                  backgroundColor: isVideo ? 'rgba(15, 8, 9, 0.52)' : 'rgba(217, 148, 38, 0.25)',
                },
              ]}
            >
              <Ionicons name="wallet-outline" size={scaleFont(13)} color="#FDE68A" />
              <Text style={[styles.rateBadgeText, { fontSize: scaleFont(11.5) }]}>
                ₹{displayedBalance}
              </Text>
            </View>
          </View>
        </View>

        {/* Ringing indicator — shown directly under the header, no background pill */}
        {callState === 'ringing' && (
          <Text
            style={[
              styles.statusText,
              {
                fontSize: scaleFont(13),
                color: '#93C5FD',
                textAlign: 'center',
                marginTop: scaleHeight(6),
                paddingHorizontal: scaleWidth(20),
              },
            ]}
          >
            Ringing...
          </Text>
        )}

        {/* Low Balance In-Call Warning Banner with Recharge without ending call */}
        {callState === 'connected' && displayedBalance < ratePerMin * 2 && (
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
              Low wallet balance (₹{displayedBalance}) • Recharge to continue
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

        {/* In-Call Quick Recharge Overlay */}
        {showQuickRechargeModal && (
          <View style={[StyleSheet.absoluteFill, { backgroundColor: 'rgba(0,0,0,0.65)', justifyContent: 'center', alignItems: 'center', padding: scaleWidth(20), zIndex: 100, elevation: 30 }]}>
            <View style={{ backgroundColor: '#FFFFFF', borderRadius: scaleWidth(16), padding: scaleWidth(20), width: '100%', maxWidth: 360 }}>
              <Text style={{ fontSize: scaleFont(16), fontWeight: '700', color: '#1E293B', marginBottom: scaleHeight(4) }}>
                Quick Call Top-up
              </Text>
              <Text style={{ fontSize: scaleFont(12), color: '#64748B', marginBottom: scaleHeight(14) }}>
                Add credits without ending your call. Current balance: ₹{displayedBalance}.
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
        )}

        {/* ================= CENTER ASTROLOGER HERO & SINGLE STATUS ================= */}
        <View style={styles.centerContainer}>
          {(!isVideo || !showRemoteVideo) && (
            <>
              <View style={styles.avatarRingOuter}>
                <View style={styles.avatarRingMiddle}>
                  <Image
                    source={avatarSource}
                    onError={() => setAstroImgError(true)}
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
                </View>
              </View>

              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: scaleHeight(14) }}>
                <Text style={[styles.astrologerName, { fontSize: scaleFont(isVideo ? 20 : 22) }]}>
                  {astrologer.name}
                </Text>
                {astrologer.isVerified && (
                  <MaterialCommunityIcons
                    name="check-decagram"
                    size={scaleFont(19)}
                    color="#38BDF8"
                    style={{ marginLeft: 6 }}
                  />
                )}
              </View>

              {!isVideo && (
                <Text style={[styles.experienceText, { fontSize: scaleFont(13), marginTop: scaleHeight(4) }]}>
                  {astrologer.experienceYears || 10}+ Years Experience • Vedic Astrologer
                </Text>
              )}
            </>
          )}

          {/* Single Connection State Pill — hidden during ringing (above) & connected (in header) */}
          {(callState === 'connecting' || callState === 'securing_agora') && (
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
                Connecting...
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
                onPress={() => {
                  const nextOff = !isVideoMuted;
                  setIsVideoMuted(nextOff);
                  agoraCtrlRef.current?.setCameraEnabled(!nextOff);
                }}
                style={[
                  styles.roundActionBtn,
                  {
                    width: scaleWidth(56),
                    height: scaleWidth(56),
                    borderRadius: scaleWidth(28),
                    backgroundColor: isVideoMuted ? '#EF4444' : 'rgba(15, 8, 9, 0.48)',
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
                      Cancel
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      if (!permissionPrompt.canAskAgain) {
                        openAppPermissionSettings();
                      } else {
                        setPermissionPrompt(null);
                        setRetryKey((k) => k + 1);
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

        {/* ================= CALL DECLINED / NOT CONNECTED OVERLAY ================= */}
        {(callOutcome === 'rejected' || callOutcome === 'not_connected') && (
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
        )}

        {/* ================= CONSULTATION CONCLUDED OVERLAY ================= */}
        {callOutcome === 'connected_ended' && concludedData && (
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
    letterSpacing: 0.4,
    textShadowColor: 'rgba(0, 0, 0, 0.75)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 3,
  },
  agoraBadge: {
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
