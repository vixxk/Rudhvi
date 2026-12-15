import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  FlatList,
  ScrollView,
  KeyboardAvoidingView,
  Keyboard,
  Platform,
  StyleSheet,
  StatusBar,
  BackHandler,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import AiChatHeader from './components/AiChatHeader';
import AiChatOptionsMenu from './components/AiChatOptionsMenu';
import FreeTrialTimerBar from './components/FreeTrialTimerBar';
import ChatMessageBubble, { ChatMessage } from './components/ChatMessageBubble';
import ChatInputBar from './components/ChatInputBar';
import FreeTrialExpiredModal from './components/FreeTrialExpiredModal';
import DivineConfirmModal from '../common/DivineConfirmModal';
import KeyboardAwareModal from '../common/KeyboardAwareModalContainer';
import ProfileIncompleteModal, { getMissingProfileStatus } from '../common/ProfileIncompleteModal';
import { ChatSkeleton } from '../common/Skeleton';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation } from '../../../i18n/translations';
import { getAiFeatureTranslation } from '../../../i18n/aiFeatureTranslations';
import { useAuth } from '../../../context/AuthContext';
import { useWallet } from '../../../context/WalletContext';
import { initiatePaymentApi } from '../../../api/apiClient';
import CashfreeCheckoutModal from '../../common/CashfreeCheckoutModal';
import { formatLocalTime } from '../../../utils/timeUtils';
import { formatDateInput } from '../../../utils/dateValidationUtils';
import {
  fetchAiChatSession,
  syncAiChatTrialApi,
  startPaidAiChatSessionApi,
  deductAiChatMinuteApi,
  endAiChatSessionApi,
  sendAiChatMessageApi,
  clearAiChatSessionApi,
} from '../../../api/apiClient';

function getAiTrialStorageKey(userId: string, astroName: string): string {
  const safeAstro = astroName.trim().toLowerCase().replace(/[^a-z0-9]/g, '_');
  return `@rudhvi_ai_free_used_${userId}_${safeAstro}`;
}

interface AiAstrologyChatScreenProps {
  onBackPress?: () => void;
  onNavigateRecharge?: () => void;
  onNavigateProfile?: (initialTab?: 'personal' | 'birth') => void;
  currentLanguage?: string;
  astrologerName?: string;
  astrologerSpecialty?: string;
  avatarSource?: any;
  ratePerMin?: number;
}

export default function AiAstrologyChatScreen({
  onBackPress,
  onNavigateRecharge,
  onNavigateProfile,
  currentLanguage = 'English',
  astrologerName = 'Rishi Vedant',
  astrologerSpecialty = 'Vedic Astrology & Kundli AI',
  avatarSource,
  ratePerMin,
}: AiAstrologyChatScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const flatListRef = useRef<FlatList>(null);

  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);
  const aiStrings = useMemo(() => getAiFeatureTranslation(currentLanguage), [currentLanguage]);
  const { user, updateUser } = useAuth();
  const { balance, refreshBalance } = useWallet();
  const [cfSession, setCfSession] = useState<{
    visible: boolean;
    paymentOrderId: string | null;
    checkoutUrl?: string | null;
    environment?: 'sandbox' | 'production';
    gatewayAmount: number;
  }>({ visible: false, paymentOrderId: null, gatewayAmount: 0 });

  const handleQuickCashfreeTopup = async (amountRs: number) => {
    setIsLowBalanceModalVisible(false);
    setIsPaidConfirmModalVisible(false);
    try {
      const res = await initiatePaymentApi({
        purpose: 'ai_chat_unlock',
        userId,
        amount: amountRs,
        astrologerName,
        paymentMode: 'cashfree_gateway',
        customerName: birthName || user?.fullName || 'Devotee',
        customerPhone: user?.mobileNumber || '9999999999',
        customerEmail: user?.email || undefined,
      });
      if (res?.success && res?.data?.paymentOrderId) {
        setCfSession({
          visible: true,
          paymentOrderId: res.data.paymentOrderId,
          checkoutUrl: res.data.checkoutUrl,
          environment: res.data.environment || 'sandbox',
          gatewayAmount: res.data.gatewayAmount || amountRs,
        });
      }
    } catch {}
  };

  const userId = user?.userId || 'default_user';

  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      sender: 'ai',
      text: `Namaste 🙏\nI am ${astrologerName}, your consecrated Vedic AI guide. How may I illuminate your life path today?`,
      time: formatLocalTime(new Date()),
    },
  ]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);

  // Birth context used for personalized AstrologyAPI responses
  const [birthName, setBirthName] = useState(user?.fullName || '');
  const [birthDob, setBirthDob] = useState(user?.dateOfBirth || '');
  const [birthTime, setBirthTime] = useState(user?.birthTime || '');
  const [birthPeriod, setBirthPeriod] = useState<'AM' | 'PM'>(user?.birthPeriod || 'AM');
  const [birthCity, setBirthCity] = useState(user?.birthPlace?.city || '');
  const [isBirthModalVisible, setIsBirthModalVisible] = useState(false);

  // First 2 minutes FREE (120s countdown), then live per-minute session cost timer
  const [effectiveRatePerMin, setEffectiveRatePerMin] = useState<number>(
    typeof ratePerMin === 'number' ? ratePerMin : 15
  );
  const [isSessionLoaded, setIsSessionLoaded] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(120);
  const [paidSeconds, setPaidSeconds] = useState(0);
  const [hasConfirmedPaidSession, setHasConfirmedPaidSession] = useState(false);
  const [isPaidConfirmModalVisible, setIsPaidConfirmModalVisible] = useState(false);
  const [isLowBalancePaused, setIsLowBalancePaused] = useState(false);
  const [isMenuVisible, setIsMenuVisible] = useState(false);

  const [isExitModalVisible, setIsExitModalVisible] = useState(false);
  const [isClearModalVisible, setIsClearModalVisible] = useState(false);
  const [isReportModalVisible, setIsReportModalVisible] = useState(false);
  const [isLowBalanceModalVisible, setIsLowBalanceModalVisible] = useState(false);
  const [profileIncompleteModal, setProfileIncompleteModal] = useState(false);
  const [missingProfileTab, setMissingProfileTab] = useState<'personal' | 'birth'>('birth');
  const [concludedModalData, setConcludedModalData] = useState<{
    visible: boolean;
    paidMins: number;
    billed: number;
  } | null>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  const balanceRef = useRef<number>(balance);
  balanceRef.current = balance;
  const remainingRef = useRef<number>(remainingSeconds);
  remainingRef.current = remainingSeconds;
  const paidSecondsRef = useRef<number>(paidSeconds);
  paidSecondsRef.current = paidSeconds;
  const hasConfirmedRef = useRef<boolean>(hasConfirmedPaidSession);
  hasConfirmedRef.current = hasConfirmedPaidSession;
  const rateRef = useRef<number>(effectiveRatePerMin);
  rateRef.current = effectiveRatePerMin;
  const paidNoticeAddedRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof ratePerMin === 'number') {
      setEffectiveRatePerMin(ratePerMin);
    }
  }, [ratePerMin]);

  useEffect(() => {
    if (user) {
      if (user.fullName && !birthName) setBirthName(user.fullName);
      if (user.dateOfBirth && !birthDob) setBirthDob(user.dateOfBirth);
      if (user.birthTime) setBirthTime(user.birthTime);
      if (user.birthPeriod) setBirthPeriod(user.birthPeriod);
      if (user.birthPlace?.city && !birthCity) setBirthCity(user.birthPlace.city);

      // Dismiss ProfileIncompleteModal automatically once devotee returns after saving profile
      const status = getMissingProfileStatus(user);
      if (profileIncompleteModal && status.isComplete) {
        setProfileIncompleteModal(false);
        if (remainingRef.current <= 0 && !hasConfirmedRef.current && !isLowBalancePaused && !concludedModalData) {
          setIsPaidConfirmModalVisible(true);
        }
      }
    }
  }, [user, profileIncompleteModal, isLowBalancePaused, concludedModalData]);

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
      () => setKeyboardHeight(0)
    );
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  const isPaidActive =
    !profileIncompleteModal &&
    remainingSeconds <= 0 &&
    hasConfirmedPaidSession &&
    !isLowBalancePaused &&
    !concludedModalData;
  const isPaused =
    profileIncompleteModal ||
    (remainingSeconds <= 0 && (!hasConfirmedPaidSession || isLowBalancePaused));

  const formatTimer = (totalSec: number) => {
    const mins = Math.floor(Math.max(0, totalSec) / 60);
    const secs = Math.max(0, totalSec) % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Recover seamlessly if devotee recharges while paused on low balance
  useEffect(() => {
    if (isLowBalancePaused && (effectiveRatePerMin <= 0 || balance >= effectiveRatePerMin)) {
      setIsLowBalancePaused(false);
    }
  }, [balance, effectiveRatePerMin, isLowBalancePaused]);

  const handleConfirmStartPaidTimer = async () => {
    setIsPaidConfirmModalVisible(false);
    const currentRate = rateRef.current;

    if (currentRate > 0 && balanceRef.current < currentRate) {
      setIsLowBalancePaused(true);
      setIsLowBalanceModalVisible(true);
      return;
    }

    try {
      await startPaidAiChatSessionApi(
        userId,
        astrologerName,
        currentRate,
        currentLanguage,
        astrologerSpecialty
      );
    } catch (err: any) {
      if (err?.status === 402 || err?.data?.insufficientCredits) {
        setIsLowBalancePaused(true);
        setIsLowBalanceModalVisible(true);
        refreshBalance().catch(() => {});
        return;
      }
    }

    AsyncStorage.setItem(getAiTrialStorageKey(userId, astrologerName), '1').catch(() => {});
    hasConfirmedRef.current = true;
    setHasConfirmedPaidSession(true);

    if (!paidNoticeAddedRef.current) {
      paidNoticeAddedRef.current = true;
      const rateNote =
        currentRate > 0 ? ` (₹${currentRate}${aiStrings.perMinShort})` : ' (Free)';
      setMessages((prev) => [
        ...prev,
        {
          id: `m_paid_start_${Date.now()}`,
          sender: 'ai',
          text: `⏱️ **${aiStrings.sessionStartedPaidMsg}${rateNote}**`,
          time: formatLocalTime(new Date()),
        },
      ]);
    }
  };

  // Phase 1: 2-Minute Free Countdown -> Confirmation Popup -> Phase 2: Per-Minute Session Cost Timer
  useEffect(() => {
    if (!isSessionLoaded || concludedModalData || isLowBalancePaused || profileIncompleteModal) return;

    const interval = setInterval(() => {
      if (remainingRef.current > 0) {
        const nextRem = remainingRef.current - 1;
        remainingRef.current = nextRem;
        setRemainingSeconds(nextRem);

        const elapsedFree = Math.max(0, 120 - nextRem);
        if (nextRem === 0 || elapsedFree % 10 === 0) {
          syncAiChatTrialApi(
            userId,
            astrologerName,
            elapsedFree,
            rateRef.current,
            currentLanguage,
            astrologerSpecialty
          ).catch(() => {});
        }

        if (nextRem === 0) {
          AsyncStorage.setItem(getAiTrialStorageKey(userId, astrologerName), '1').catch(() => {});
          // Wait for explicit devotee confirmation before starting the paid session timer
          setIsPaidConfirmModalVisible(true);
        }
        return;
      }

      // Free 2 mins are over -> wait until devotee confirms
      if (!hasConfirmedRef.current) {
        return;
      }

      const currentRate = rateRef.current;
      if (currentRate > 0 && balanceRef.current < currentRate) {
        setIsLowBalancePaused(true);
        setIsLowBalanceModalVisible(true);
        return;
      }

      const nextPaid = paidSecondsRef.current + 1;
      paidSecondsRef.current = nextPaid;
      setPaidSeconds(nextPaid);

      if (nextPaid > 0 && nextPaid % 60 === 0) {
        deductAiChatMinuteApi(userId, astrologerName, nextPaid, currentRate)
          .then(() => {
            refreshBalance().catch(() => {});
          })
          .catch((err) => {
            if (err?.status === 402 || err?.data?.insufficientCredits) {
              setIsLowBalancePaused(true);
              setIsLowBalanceModalVisible(true);
              refreshBalance().catch(() => {});
            }
          });
      }
    }, 1000);

    return () => clearInterval(interval);
  }, [
    isSessionLoaded,
    concludedModalData,
    isLowBalancePaused,
    profileIncompleteModal,
    hasConfirmedPaidSession,
    userId,
    astrologerName,
    currentLanguage,
    astrologerSpecialty,
  ]);

  // Hardware Back button handling
  useEffect(() => {
    const handleHardwareBack = () => {
      if (profileIncompleteModal) {
        setProfileIncompleteModal(false);
        if (onBackPress) onBackPress();
        return true;
      }
      if (isBirthModalVisible) {
        setIsBirthModalVisible(false);
        return true;
      }
      if (isMenuVisible) {
        setIsMenuVisible(false);
        return true;
      }
      if (isPaidConfirmModalVisible) {
        setIsPaidConfirmModalVisible(false);
        return true;
      }
      if (isLowBalanceModalVisible) {
        setIsLowBalanceModalVisible(false);
        return true;
      }
      if (isExitModalVisible) {
        setIsExitModalVisible(false);
        return true;
      }
      handleConfirmExit();
      return true;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [
    profileIncompleteModal,
    isBirthModalVisible,
    isPaidConfirmModalVisible,
    isLowBalanceModalVisible,
    isMenuVisible,
    isExitModalVisible,
    messages.length,
    paidSeconds,
    onBackPress,
  ]);

  const flushTrialProgress = () => {
    const usedFree = Math.max(0, 120 - remainingRef.current);
    if (usedFree <= 0) return;
    if (usedFree >= 120) {
      AsyncStorage.setItem(getAiTrialStorageKey(userId, astrologerName), '1').catch(() => {});
    }
    syncAiChatTrialApi(
      userId,
      astrologerName,
      usedFree,
      rateRef.current,
      currentLanguage,
      astrologerSpecialty
    ).catch(() => {});
  };

  useEffect(() => {
    return () => {
      flushTrialProgress();
    };
  }, [userId, astrologerName]);

  const handleConfirmExit = () => {
    flushTrialProgress();
    if (messages.length > 1 || paidSeconds > 0 || remainingRef.current <= 0) {
      setIsExitModalVisible(true);
    } else if (onBackPress) {
      onBackPress();
    }
  };

  const handleSelectOption = (id: string) => {
    if (id === 'clear_chat') {
      setIsClearModalVisible(true);
    } else if (id === 'end_session') {
      setIsExitModalVisible(true);
    } else if (id === 'report') {
      setIsReportModalVisible(true);
    }
  };

  // Load persisted session from backend (and enforce consumed trial permanently)
  useEffect(() => {
    let isMounted = true;
    const trialKey = getAiTrialStorageKey(userId, astrologerName);

    const loadSession = async () => {
      let localUsed = false;
      try {
        const cachedFlag = await AsyncStorage.getItem(trialKey);
        localUsed = cachedFlag === '1';
      } catch {}

      try {
        const res = await fetchAiChatSession(
          userId,
          astrologerName,
          currentLanguage,
          typeof ratePerMin === 'number' ? ratePerMin : undefined
        );
        if (!isMounted || !res?.data) {
          if (isMounted) {
            const localStatus = getMissingProfileStatus(user);
            if (!localStatus.isComplete) {
              setMissingProfileTab(localStatus.targetTab);
              setProfileIncompleteModal(true);
            } else if (localUsed) {
              setRemainingSeconds(0);
              remainingRef.current = 0;
              hasConfirmedRef.current = false;
              setHasConfirmedPaidSession(false);
              setIsPaidConfirmModalVisible(true);
            }
            setIsSessionLoaded(true);
          }
          return;
        }

        const resolvedRate =
          typeof res.data.ratePerMin === 'number'
            ? res.data.ratePerMin
            : typeof ratePerMin === 'number'
            ? ratePerMin
            : 15;
        setEffectiveRatePerMin(resolvedRate);

        const serverTrialUsed =
          Boolean(res.data.freeTrialConsumed) ||
          (typeof res.data.remainingSeconds === 'number' && res.data.remainingSeconds <= 0);
        const isTrialOver = localUsed || serverTrialUsed;

        const rem = isTrialOver
          ? 0
          : typeof res.data.remainingSeconds === 'number'
          ? Math.max(0, res.data.remainingSeconds)
          : 120;
        setRemainingSeconds(rem);
        remainingRef.current = rem;

        // Always start a newly re-opened session at 00:00 for this visit when prior session ended
        const isEndedVisit = res.data.billingStatus === 'ended';
        const visitPaidSecs = isEndedVisit ? 0 : Number(res.data.paidSecondsUsed) || 0;
        setPaidSeconds(visitPaidSecs);
        paidSecondsRef.current = visitPaidSecs;

        const serverMissing = res.data.profileIncomplete === true;

        if (serverMissing) {
          const m = res.data.missingProfile;
          const targetTab: 'personal' | 'birth' =
            m?.fullName || m?.gender ? 'personal' : 'birth';
          setMissingProfileTab(targetTab);
          setProfileIncompleteModal(true);
        }

        if (rem <= 0) {
          AsyncStorage.setItem(trialKey, '1').catch(() => {});
          // Keep backend synced even if only local device recorded 120s previously
          if (!serverTrialUsed) {
            syncAiChatTrialApi(userId, astrologerName, 120, resolvedRate, currentLanguage, astrologerSpecialty).catch(() => {});
          }
          paidNoticeAddedRef.current = false;
          hasConfirmedRef.current = false;
          setHasConfirmedPaidSession(false);
          if (!serverMissing) {
            setIsPaidConfirmModalVisible(true);
          }
        }

        if (Array.isArray(res.data.messages) && res.data.messages.length > 0) {
          const hydrated: ChatMessage[] = res.data.messages.map((m: any, idx: number) => ({
            id: String(m.id || `m_${idx}`),
            sender: m.sender === 'user' ? 'user' : 'ai',
            text: m.text,
            time: formatLocalTime(m.timestamp, m.time || formatLocalTime(new Date())),
          }));
          setMessages(hydrated);
        }
      } catch {
        // Offline resilient: check profile completeness & consumed trial fallback
        if (isMounted) {
          const offlineStatus = getMissingProfileStatus(user);
          if (!offlineStatus.isComplete) {
            setMissingProfileTab(offlineStatus.targetTab);
            setProfileIncompleteModal(true);
          } else if (localUsed) {
            setRemainingSeconds(0);
            remainingRef.current = 0;
            hasConfirmedRef.current = false;
            setHasConfirmedPaidSession(false);
            setIsPaidConfirmModalVisible(true);
          }
        }
      } finally {
        if (isMounted) setIsSessionLoaded(true);
      }
    };
    loadSession();
    return () => {
      isMounted = false;
    };
  }, [userId, astrologerName, currentLanguage]);

  const handleSend = async () => {
    if (!inputText.trim() || isPaused || isSending) return;

    const userText = inputText.trim();
    const newMsg: ChatMessage = {
      id: String(Date.now()),
      sender: 'user',
      text: userText,
      time: formatLocalTime(new Date()),
    };

    setMessages((prev) => [...prev, newMsg]);
    setInputText('');
    setIsSending(true);
    setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 80);

    try {
      const elapsedSeconds = Math.max(0, 120 - remainingSeconds);
      const res = await sendAiChatMessageApi(userText, userId, {
        astrologerName,
        astrologerSpecialty,
        language: currentLanguage,
        userName: birthName || user?.fullName || '',
        elapsedSeconds,
        paidSeconds,
        paidSessionConfirmed: hasConfirmedRef.current,
        ratePerMin: effectiveRatePerMin,
        birthDetails: {
          name: birthName || user?.fullName || '',
          dateOfBirth: birthDob || user?.dateOfBirth || '',
          birthTime: birthTime || user?.birthTime || '',
          birthPeriod: birthPeriod || user?.birthPeriod || 'AM',
          city: birthCity || user?.birthPlace?.city || '',
          state: user?.birthPlace?.state || '',
          country: user?.birthPlace?.country || 'India',
          gender: user?.gender || '',
        },
      });

      if (res?.data?.requiresPaidSession) {
        AsyncStorage.setItem(getAiTrialStorageKey(userId, astrologerName), '1').catch(() => {});
        setRemainingSeconds(0);
        remainingRef.current = 0;
        hasConfirmedRef.current = false;
        setHasConfirmedPaidSession(false);
        setIsPaidConfirmModalVisible(true);
      } else if (res?.data?.insufficientCredits) {
        AsyncStorage.setItem(getAiTrialStorageKey(userId, astrologerName), '1').catch(() => {});
        setRemainingSeconds(0);
        remainingRef.current = 0;
        setIsLowBalancePaused(true);
        setIsLowBalanceModalVisible(true);
      }

      if (res?.data?.reply) {
        const aiReply: ChatMessage = {
          id: String(res.data.reply.id || Date.now() + 1),
          sender: 'ai',
          text: res.data.reply.text,
          time: formatLocalTime(
            res.data.reply.timestamp,
            res.data.reply.time || formatLocalTime(new Date())
          ),
        };
        setMessages((prev) => [...prev, aiReply]);
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 80);
      }
    } catch (err: any) {
      const isProfileIncomplete =
        err?.status === 422 ||
        err?.message?.includes('complete your profile') ||
        err?.code === 'PROFILE_INCOMPLETE' ||
        err?.data?.code === 'PROFILE_INCOMPLETE';
      if (isProfileIncomplete) {
        const m = err?.data?.missing;
        const targetTab: 'personal' | 'birth' =
          m?.fullName || m?.gender ? 'personal' : 'birth';
        setMessages((prev) => prev.filter((item) => item.id !== newMsg.id));
        setInputText(userText);
        setMissingProfileTab(targetTab);
        setIsPaidConfirmModalVisible(false);
        setProfileIncompleteModal(true);
        return;
      }
      const errReply: ChatMessage = {
        id: String(Date.now() + 2),
        sender: 'ai',
        text: err?.message || 'Unable to reach the astrology guide right now. Please check your connection and retry.',
        time: formatLocalTime(new Date()),
      };
      setMessages((prev) => [...prev, errReply]);
    } finally {
      setIsSending(false);
    }
  };

  const handleConfirmEndSession = async () => {
    setIsExitModalVisible(false);
    const freeUsed = Math.max(0, 120 - remainingRef.current);
    const currentPaidSecs = paidSecondsRef.current;
    const rate = rateRef.current;

    let billedMins = currentPaidSecs > 0 ? Math.ceil(currentPaidSecs / 60) : 0;
    let totalCost = billedMins * rate;

    try {
      const res = await endAiChatSessionApi(userId, astrologerName, freeUsed, currentPaidSecs, rate);
      const summary = res?.data?.billingSummary;
      if (summary) {
        billedMins = Number(summary.sessionMinutes ?? summary.billedMinutes ?? billedMins);
        totalCost = Number(summary.sessionBilled ?? summary.totalBilled ?? totalCost);
      }
      if (freeUsed >= 120 || currentPaidSecs > 0) {
        AsyncStorage.setItem(getAiTrialStorageKey(userId, astrologerName), '1').catch(() => {});
      }
      await refreshBalance().catch(() => {});
    } catch {}

    if (currentPaidSecs > 0) {
      setConcludedModalData({ visible: true, paidMins: billedMins, billed: totalCost });
    } else if (onBackPress) {
      onBackPress();
    }
  };

  const handleSaveBirthContext = async () => {
    setIsBirthModalVisible(false);
    if (user) {
      await updateUser({
        fullName: birthName || user.fullName,
        dateOfBirth: birthDob || user.dateOfBirth,
        birthTime: birthTime || user.birthTime,
        birthPeriod,
        birthPlace: {
          ...(user.birthPlace || { state: '', country: 'India' }),
          city: birthCity || user.birthPlace?.city || '',
        },
      }).catch(() => {});
    }
  };

  const handleClearChat = async () => {
    setIsClearModalVisible(false);
    try {
      const res = await clearAiChatSessionApi(userId, astrologerName, currentLanguage);
      if (Array.isArray(res?.data?.session?.messages)) {
        setMessages(
          res.data.session.messages.map((m: any, i: number) => ({
            id: String(m.id || `m_${i}`),
            sender: m.sender === 'user' ? 'user' : 'ai',
            text: m.text,
            time: formatLocalTime(m.timestamp, m.time || formatLocalTime(new Date())),
          }))
        );
        return;
      }
    } catch {}
    setMessages([
      {
        id: 'm_reset_1',
        sender: 'ai',
        text: `Namaste 🙏\nI am ${astrologerName}. Let us begin a fresh Vedic consultation.`,
        time: formatLocalTime(new Date()),
      },
    ]);
  };

  const chartContextSummary = [
    birthName || user?.fullName || 'Not set',
    birthDob || user?.dateOfBirth || 'Add DOB',
    birthCity || user?.birthPlace?.city || 'Add Place',
  ].join(' • ');

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <AiChatHeader
        astrologerName={astrologerName}
        avatarSource={avatarSource}
        badgeText={aiStrings.aiChatBadge}
        isPaidActive={isPaidActive}
        isTimerPaused={isPaused}
        liveStatusText={
          remainingSeconds <= 0
            ? `${formatTimer(paidSeconds)} • ${effectiveRatePerMin > 0 ? `₹${effectiveRatePerMin}${aiStrings.perMinShort}` : 'FREE'}${isPaused ? ` (${strings.paused})` : ''}`
            : undefined
        }
        endLabel={aiStrings.endBtnLabel}
        onBackPress={handleConfirmExit}
        onEndPress={() => setIsExitModalVisible(true)}
        onMenuPress={() => setIsMenuVisible(true)}
      />

      {/* Kebab Options Dropdown Menu UI */}
      <AiChatOptionsMenu
        visible={isMenuVisible}
        onClose={() => setIsMenuVisible(false)}
        onSelectOption={handleSelectOption}
      />

      {/* Free Trial Countdown Bar (visible only during first 2 free minutes; post-trial timer runs cleanly in header) */}
      {remainingSeconds > 0 && (
        <FreeTrialTimerBar
          remainingSeconds={remainingSeconds}
          isPaused={isPaused}
          strings={strings}
        />
      )}

      {/* Birth Context Quick Strip for Personalized AstrologyAPI Readings */}
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => setIsBirthModalVisible(true)}
        style={[
          styles.birthContextBar,
          { paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(7) },
        ]}
      >
        <View style={styles.birthContextLeft}>
          <Ionicons name="planet-outline" size={scaleFont(14)} color={colors.primary} />
          <Text
            numberOfLines={1}
            style={[styles.birthContextText, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(6) }]}
          >
            {aiStrings.birthContextLabel}: {chartContextSummary}
          </Text>
        </View>
        <Ionicons name="create-outline" size={scaleFont(15)} color={colors.primary} />
      </TouchableOpacity>

      {/* Chat Messages */}
      <KeyboardAvoidingView
        style={[styles.chatArea, { paddingBottom: Platform.OS === 'android' ? keyboardHeight : 0 }]}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {!isSessionLoaded ? (
          <View style={{ flex: 1, paddingHorizontal: scaleWidth(14), paddingTop: scaleHeight(14) }}>
            <ChatSkeleton />
          </View>
        ) : (
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.messagesList}
          ListHeaderComponent={
            <View style={styles.dateBadgeWrapper}>
              <View style={styles.dateBadge}>
                <Text style={[styles.dateText, { fontSize: scaleFont(11.5) }]}>
                  {aiStrings.divineConsultationToday}
                </Text>
              </View>
            </View>
          }
          ListFooterComponent={
            isSending ? (
              <View style={styles.typingIndicatorRow}>
                <ActivityIndicator size="small" color={colors.primary} />
                <Text style={[styles.typingText, { fontSize: scaleFont(12), marginLeft: scaleWidth(8) }]}>
                  {aiStrings.consultingStars}
                </Text>
              </View>
            ) : null
          }
          renderItem={({ item }) => (
            <ChatMessageBubble message={item} aiAvatarSource={avatarSource} />
          )}
        />
        )}

        {/* Low Balance Warning Banner during paid session */}
        {remainingSeconds <= 0 &&
          !isLowBalancePaused &&
          effectiveRatePerMin > 0 &&
          balance < effectiveRatePerMin * 2 && (
            <View
              style={{
                backgroundColor: '#FEF2F2',
                borderTopWidth: 1,
                borderBottomWidth: 1,
                borderColor: '#FCA5A5',
                paddingHorizontal: scaleWidth(14),
                paddingVertical: scaleHeight(7),
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <Text
                numberOfLines={1}
                style={{
                  flex: 1,
                  fontFamily: typography.sansBold,
                  fontSize: scaleFont(11.5),
                  color: '#991B1B',
                  marginRight: scaleWidth(8),
                }}
              >
                ⚠️ {aiStrings.lowBalanceWarningMsg} (₹{balance})
              </Text>
              {onNavigateRecharge && (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={onNavigateRecharge}
                  style={{
                    backgroundColor: '#DC2626',
                    paddingHorizontal: scaleWidth(10),
                    paddingVertical: scaleHeight(4),
                    borderRadius: scaleWidth(12),
                  }}
                >
                  <Text
                    style={{
                      fontFamily: typography.sansBold,
                      fontSize: scaleFont(11),
                      color: '#FFFFFF',
                      fontWeight: '700',
                    }}
                  >
                    {aiStrings.rechargeWalletBtn}
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          )}

        {/* Input Bar */}
        <ChatInputBar
          value={inputText}
          onChangeText={setInputText}
          onSendPress={handleSend}
          isPaused={isPaused}
          isSending={isSending}
          placeholder={aiStrings.typeMessagePlaceholder}
          pausedPlaceholder={
            !hasConfirmedPaidSession ? aiStrings.confirmContinuePausedPlaceholder : undefined
          }
          onLockedInputPress={() =>
            !hasConfirmedPaidSession
              ? setIsPaidConfirmModalVisible(true)
              : setIsLowBalanceModalVisible(true)
          }
          strings={strings}
        />
      </KeyboardAvoidingView>

      {/* Confirmation Popup when 2 Free Mins End (before starting Paid Session Timer) */}
      <FreeTrialExpiredModal
        visible={isPaidConfirmModalVisible}
        ratePerMin={effectiveRatePerMin}
        walletBalance={balance}
        onPayAndContinue={handleConfirmStartPaidTimer}
        onEndChat={() => {
          setIsPaidConfirmModalVisible(false);
          handleConfirmEndSession();
        }}
        onClose={() => setIsPaidConfirmModalVisible(false)}
        strings={strings}
        aiStrings={aiStrings}
      />

      {/* Personalize Birth Details Modal */}
      <KeyboardAwareModal
        visible={isBirthModalVisible}
        variant="center"
        animationType="fade"
        backdropColor="rgba(0,0,0,0.5)"
        contentContainerStyle={{ maxWidth: 420, paddingHorizontal: scaleWidth(20) }}
        onRequestClose={() => setIsBirthModalVisible(false)}
      >
        {({ maxCardHeight }) => (
          <View
            style={[
              styles.birthModalCard,
              {
                maxHeight: maxCardHeight,
                borderRadius: scaleWidth(16),
                padding: scaleWidth(18),
              },
            ]}
          >
            <View style={styles.birthModalHeader}>
              <Text style={[styles.birthModalTitle, { fontSize: scaleFont(17) }]}>
                {aiStrings.editBirthDetails}
              </Text>
              <TouchableOpacity onPress={() => setIsBirthModalVisible(false)}>
                <Ionicons name="close" size={scaleFont(22)} color="#6E6E73" />
              </TouchableOpacity>
            </View>

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              bounces={false}
            >
              <TextInput
                value={birthName}
                onChangeText={setBirthName}
                placeholder="Full Name"
                placeholderTextColor="#9CA3AF"
                style={[styles.birthInput, { fontSize: scaleFont(13.5), height: scaleHeight(42) }]}
              />
              <TextInput
                value={birthDob}
                onChangeText={(t) => setBirthDob(formatDateInput(t))}
                placeholder="DD / MM / YYYY"
                placeholderTextColor="#9CA3AF"
                keyboardType="number-pad"
                maxLength={10}
                style={[styles.birthInput, { fontSize: scaleFont(13.5), height: scaleHeight(42) }]}
              />
              <View style={{ flexDirection: 'row', gap: scaleWidth(8) }}>
                <TextInput
                  value={birthTime}
                  onChangeText={setBirthTime}
                  placeholder="HH:MM"
                  placeholderTextColor="#9CA3AF"
                  style={[styles.birthInput, { flex: 1, fontSize: scaleFont(13.5), height: scaleHeight(42) }]}
                />
                <TouchableOpacity
                  onPress={() => setBirthPeriod((p) => (p === 'AM' ? 'PM' : 'AM'))}
                  style={[styles.periodBtn, { height: scaleHeight(42), paddingHorizontal: scaleWidth(16) }]}
                >
                  <Text style={[styles.periodBtnText, { fontSize: scaleFont(13) }]}>
                    {birthPeriod}
                  </Text>
                </TouchableOpacity>
              </View>
              <TextInput
                value={birthCity}
                onChangeText={setBirthCity}
                placeholder="Birth City (e.g. Varanasi, Mumbai)"
                placeholderTextColor="#9CA3AF"
                style={[styles.birthInput, { fontSize: scaleFont(13.5), height: scaleHeight(42) }]}
              />

              <TouchableOpacity
                activeOpacity={0.88}
                onPress={handleSaveBirthContext}
                style={[styles.saveBirthBtn, { height: scaleHeight(44), borderRadius: scaleWidth(22) }]}
              >
                <Text style={[styles.saveBirthBtnText, { fontSize: scaleFont(14) }]}>
                  {aiStrings.applyBirthDetails}
                </Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        )}
      </KeyboardAwareModal>

      {/* Low Wallet Balance Modal */}
      <DivineConfirmModal
        visible={isLowBalanceModalVisible}
        onClose={() => setIsLowBalanceModalVisible(false)}
        onConfirm={() => {
          setIsLowBalanceModalVisible(false);
          if (onNavigateRecharge) onNavigateRecharge();
        }}
        title={aiStrings.insufficientBalanceTitle}
        message={aiStrings.insufficientPaidBalanceMsg}
        confirmText={aiStrings.rechargeWalletBtn}
        cancelText={strings.close}
        iconName="wallet-outline"
        iconColor={colors.primary}
        iconBg="#FFF1F2"
        badgeText={`WALLET: ₹${balance}`}
        extraContent={
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => handleQuickCashfreeTopup(Math.max(50, effectiveRatePerMin * 5))}
            style={{
              marginTop: scaleHeight(10),
              width: '100%',
              backgroundColor: '#FFF5EB',
              borderWidth: 1,
              borderColor: '#D99426',
              borderRadius: scaleWidth(10),
              paddingVertical: scaleHeight(10),
              alignItems: 'center',
            }}
          >
            <Text style={{ fontSize: scaleFont(12.5), fontWeight: '700', color: '#8B5A00' }}>
              Instant Cashfree Top-up • ₹{Math.max(50, effectiveRatePerMin * 5)}
            </Text>
          </TouchableOpacity>
        }
      />

      {/* Exit Session Popup Modal */}
      <DivineConfirmModal
        visible={isExitModalVisible}
        onClose={() => setIsExitModalVisible(false)}
        onConfirm={handleConfirmEndSession}
        title="End Divine Session?"
        message={`Are you sure you want to conclude your AI consultation with ${astrologerName}? Your conversation history remains saved.`}
        confirmText={aiStrings.endBtnLabel}
        cancelText="Stay in Chat"
        iconName="chatbubble-ellipses-outline"
        iconColor={colors.primary}
        iconBg="#FFF1F2"
        badgeText="AI CONSULTATION"
      />

      {/* Clear Chat History Confirmation Modal */}
      <DivineConfirmModal
        visible={isClearModalVisible}
        onClose={() => setIsClearModalVisible(false)}
        onConfirm={handleClearChat}
        title="Clear Conversation History?"
        message="Are you sure you want to remove all messages from this session? This action cannot be reversed."
        confirmText="Clear History"
        cancelText="Cancel"
        isDestructive={true}
        iconName="trash-outline"
        iconColor="#C62828"
        iconBg="#FFEBEE"
        badgeText="CHAT HISTORY"
      />

      {/* Report Issue Modal */}
      <DivineConfirmModal
        visible={isReportModalVisible}
        onClose={() => setIsReportModalVisible(false)}
        title="Report Consultation Issue"
        message="Thank you for bringing this to our attention. Our support team monitors AI consultation logs to keep guidance accurate and respectful."
        singleButton={true}
        confirmText="Understood"
        iconName="flag-outline"
        iconColor={colors.primary}
        iconBg="#FFF1F2"
        badgeText="SUPPORT"
      />

      {/* Concluded Paid Session Billing Receipt Modal */}
      <DivineConfirmModal
        visible={!!concludedModalData}
        onClose={() => {
          setConcludedModalData(null);
          if (onBackPress) onBackPress();
        }}
        title="Consultation Concluded"
        message={`Paid Duration: ${concludedModalData?.paidMins ?? 0} minute(s)\nTotal Session Cost: ₹${concludedModalData?.billed ?? 0}\n\nThank you for consulting ${astrologerName} on Rudhvi.`}
        singleButton={true}
        confirmText="Done"
        iconName="checkmark-circle-outline"
        iconColor="#2E7D32"
        iconBg="#E8F5E9"
        badgeText="SESSION SUMMARY"
      />
      {/* Devotee Profile Incomplete Modal */}
      <ProfileIncompleteModal
        visible={profileIncompleteModal}
        currentLanguage={currentLanguage}
        onCompleteProfile={() => {
          setProfileIncompleteModal(false);
          if (onNavigateProfile) onNavigateProfile(missingProfileTab);
          else if (onBackPress) onBackPress();
        }}
        onGoBack={() => {
          setProfileIncompleteModal(false);
          if (onBackPress) onBackPress();
        }}
      />

      <CashfreeCheckoutModal
        visible={cfSession.visible}
        paymentOrderId={cfSession.paymentOrderId}
        checkoutUrl={cfSession.checkoutUrl}
        environment={cfSession.environment}
        totalAmount={cfSession.gatewayAmount}
        gatewayAmount={cfSession.gatewayAmount}
        currentLanguage={currentLanguage}
        onSuccess={async () => {
          setCfSession((prev) => ({ ...prev, visible: false }));
          await refreshBalance().catch(() => {});
          setIsLowBalancePaused(false);
          setIsLowBalanceModalVisible(false);
          hasConfirmedRef.current = true;
          setHasConfirmedPaidSession(true);
        }}
        onCancelOrClose={() => setCfSession((prev) => ({ ...prev, visible: false }))}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FAFAF7',
  },
  birthContextBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF7ED',
    borderBottomWidth: 1,
    borderBottomColor: '#F3E3D0',
  },
  birthContextLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    paddingRight: 8,
  },
  birthContextText: {
    fontFamily: typography.sansMedium,
    color: '#6B3410',
    flex: 1,
  },
  chatArea: {
    flex: 1,
  },
  messagesList: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 16,
  },
  dateBadgeWrapper: {
    alignItems: 'center',
    marginVertical: 10,
  },
  dateBadge: {
    backgroundColor: '#EBE7DF',
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 3.5,
  },
  dateText: {
    fontFamily: typography.sansMedium,
    color: '#6E6E73',
  },
  typingIndicatorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-start',
    borderRadius: 14,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderWidth: 1,
    borderColor: '#F0ECE4',
    marginBottom: 10,
  },
  typingText: {
    fontFamily: typography.sansMedium,
    color: '#6B4E38',
  },
  birthModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  birthModalCard: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EADBC8',
  },
  birthModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  birthModalTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
  },
  birthInput: {
    borderWidth: 1,
    borderColor: '#E2DDD5',
    borderRadius: 10,
    paddingHorizontal: 12,
    backgroundColor: '#FAFAF7',
    color: colors.textDark,
    fontFamily: typography.sansRegular,
    marginBottom: 10,
  },
  periodBtn: {
    borderRadius: 10,
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#F8D4D8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  periodBtnText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
  saveBirthBtn: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 6,
  },
  saveBirthBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
