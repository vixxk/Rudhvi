import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, ActivityIndicator, StyleSheet, Linking, AppState, AppStateStatus, DeviceEventEmitter } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as SplashScreen from 'expo-splash-screen';
import { useFonts } from 'expo-font';
import {
  PlayfairDisplay_400Regular,
  PlayfairDisplay_600SemiBold,
  PlayfairDisplay_700Bold,
} from '@expo-google-fonts/playfair-display';
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
} from '@expo-google-fonts/plus-jakarta-sans';

import {
  NavigationProvider,
  useAppNavigation,
  RouteName,
} from './src/navigation';

// Role-based screen imports
import {
  UserDashboardScreen,
  ProfileScreen,
  SettingsScreen,
  VerifiedAstrologersScreen,
  AiAstrologersScreen,
  AiAstrologyChatScreen,
  PalmReadingScreen,
  ShopScreen,
  PujaBookingScreen,
  ChadhavaScreen,
  KundliScreen,
  RashifalScreen,
  RechargeScreen,
  NotificationsScreen,
  UserLoginScreen,
  UserSignUpScreen,
} from './src/screens/user';

import {
  AstrologerLoginScreen,
  AstrologerPortalLandingScreen,
  AstrologerRegistrationScreen,
  AstrologerDashboardScreen,
  AstrologerApplicationStatusScreen,
  AstrologerNotificationsScreen,
  AstrologerAudioCallScreen,
  AstrologerVideoCallScreen,
  AstrologerSupportDeskScreen,
  AstrologerChatHistoryScreen,
  AstrologerSettingsScreen,
} from './src/screens/astrologer';

import ConsultationChatScreen from './src/screens/common/ConsultationChatScreen';
import AnimatedSplashScreen from './src/screens/common/AnimatedSplashScreen';
import { TransactionHistoryScreen } from './src/screens/common/TransactionHistoryScreen';
import { OngoingConsultationOverlay } from './src/screens/common/OngoingConsultationOverlay';
import SavedKundlisScreen from './src/screens/user/Kundli/SavedKundlisScreen';
import SubscriptionsScreen from './src/screens/user/Profile/SubscriptionsScreen';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { WalletProvider, useWallet } from './src/context/WalletContext';
import { NotificationProvider } from './src/context/NotificationContext';
import { ConsultationProvider } from './src/context/ConsultationContext';
import { colors } from './src/theme/colors';
import { useSSE } from './src/utils/useSSE';
import incomingCallNative, { PendingCallAction } from './src/utils/incomingCall';
import {
  syncNativeCallCredentials,
  registerPushTokenIfPossible,
  checkPendingNativeCallAction,
  checkActiveIncomingCallForAstrologer,
  dismissNativeIncomingCall,
  configureForegroundNotificationHandler,
  initializeOneSignal,
  logoutOneSignal,
  subscribeToPushNotificationClicks,
} from './src/utils/callNotifications';
import {
  acceptCallApi,
  rejectCallApi,
  getCallSessionApi,
  IncomingCallPayload,
} from './src/api/apiClient';
import IncomingCallOverlay from './src/screens/common/IncomingCallOverlay';
import AstrologerLiveCallModal, {
  AstrologerLiveCallData,
} from './src/screens/astrologer/call/AstrologerLiveCallModal';

export type ScreenType = RouteName;

const PUBLIC_DEVOTEE_ROUTES: RouteName[] = [
  'user_login',
  'user_signup',
  'astrologer_landing',
  'astrologer_login',
  'astrologer_registration',
  'astrologer_application_status',
  'astrologer_dashboard',
  'astrologer_chat_history',
  'astrologer_settings',
  'astrologer_notifications',
  'astrologer_audio_call',
  'astrologer_video_call',
  'astrologer_support',
  'consultation_chat',
  'transaction_history',
];

const ASTROLOGER_ALLOWED_ROUTES: RouteName[] = [
  'astrologer_dashboard',
  'astrologer_chat_history',
  'astrologer_settings',
  'astrologer_notifications',
  'astrologer_audio_call',
  'astrologer_video_call',
  'astrologer_support',
  'consultation_chat',
  'transaction_history',
  'astrologer_application_status',
  'astrologer_login',
  'astrologer_landing',
  'astrologer_registration',
];

function AppContent(): React.JSX.Element {
  const { currentRoute, navigate, goBack, reset } = useAppNavigation();
  const {
    user,
    isAuthenticated,
    login,
    logout,
    astrologer,
    isAstrologerAuthenticated,
    loginAstrologerSession,
    logoutAstrologer,
    isLoading,
  } = useAuth();

  const [selectedLanguage, setSelectedLanguage] = useState<string>(
    user?.preferredLanguage || 'English'
  );
  const [shopStoreMode, setShopStoreMode] = useState<'all' | 'puja_samagri' | 'spiritual_store'>('all');
  const [incomingCall, setIncomingCall] = useState<IncomingCallPayload | null>(null);
  const [liveAstrologerCall, setLiveAstrologerCall] = useState<AstrologerLiveCallData | null>(null);

  const { refreshBalance } = useWallet();
  const activeRecipientId = isAstrologerAuthenticated
    ? String(astrologer?._id || astrologer?.email || '')
    : String(user?.userId || '');
  const astrologerDisplayName = astrologer?.displayName || astrologer?.name || '';
  const { latestMessage } = useSSE(activeRecipientId);

  const handlePendingNativeAction = useCallback(
    async (action: PendingCallAction | null) => {
      if (!action) return;
      if (action.action === 'cancel') {
        dismissNativeIncomingCall();
        setIncomingCall((prev) => {
          if (!prev) return null;
          if (!action.callId || prev.callId === action.callId || prev.sessionId === action.sessionId) {
            return null;
          }
          return prev;
        });
        return;
      }
      if (!action.callId) return;
      if (action.action === 'accept') {
        dismissNativeIncomingCall();
        try {
          const res = await acceptCallApi({
            sessionId: action.sessionId || action.callId,
            astrologerId: activeRecipientId,
          });
          if (res?.success && res?.data) {
            incomingCallNative.startCallService(
              action.callerName || 'Devotee',
              action.callType || 'audio'
            );
            setIncomingCall(null);
            setLiveAstrologerCall({
              sessionId: res.data.sessionId,
              callType: res.data.callType || action.callType || 'audio',
              ratePerMin: Number(res.data.ratePerMin || action.ratePerMin || 35),
              userId: res.data.userId || action.callerId,
              userName: res.data.userName || action.callerName,
              userAvatar: res.data.userAvatar || action.callerPhoto,
              topic: res.data.topic,
              agoraAppId: res.data.agoraAppId,
              agoraChannel: res.data.agoraChannel,
              agoraToken: res.data.agoraToken,
              agoraUid: Number(res.data.agoraUid || action.agoraUid || 102),
            });
          }
        } catch {}
      } else if (action.action === 'decline') {
        dismissNativeIncomingCall();
        setIncomingCall(null);
        rejectCallApi({
          sessionId: action.sessionId || action.callId,
          reason: 'Declined by astrologer',
        }).catch(() => {});
      } else if (action.action === 'open' || action.action === 'show') {
        setIncomingCall({
          callId: action.callId,
          sessionId: action.sessionId || action.callId,
          callerId: action.callerId || '',
          callerName: action.callerName || 'Devotee',
          callerPhoto: action.callerPhoto || '',
          callType: action.callType || 'audio',
          ratePerMin: Number(action.ratePerMin || 35),
          agoraAppId: action.agoraAppId || '',
          agoraChannel: action.agoraChannel || action.callId,
          agoraToken: action.agoraToken || '',
          agoraUid: action.agoraUid,
        });
      }
    },
    [activeRecipientId]
  );

  const handlePushNotificationNavigation = useCallback(
    (data: Record<string, any>) => {
      if (!data || typeof data !== 'object') return;
      const route = String(data.actionRoute || '');
      const type = String(data.type || '');

      if (
        route === 'my_offerings' ||
        route === 'chadhava' ||
        data.moduleType === 'chadhava' ||
        type === 'chadhava_booking_confirmed' ||
        type === 'chadhava_status_update' ||
        type === 'chadhava_proof'
      ) {
        navigate('chadhava', {
          initialStep: 'my_bookings',
          focusBookingId: data.bookingId,
        });
      } else if (
        route === 'puja_booking' ||
        route === 'my_puja_bookings' ||
        type === 'puja_booking_confirmed' ||
        type === 'puja_status_update' ||
        type === 'puja_proof'
      ) {
        navigate('puja_booking', {
          initialStep: 'my_bookings',
          focusBookingId: data.bookingId,
        });
      } else if (
        route === 'my_orders' ||
        route === 'orders' ||
        type === 'order_created' ||
        type === 'order_status_update'
      ) {
        navigate('shop', {
          initialView: 'my_orders',
          focusOrderId: data.orderId || data.rawOrderId,
        });
      } else if (route === 'cart' || route === 'shop_cart' || type === 'abandoned_cart') {
        navigate('shop', { initialView: 'cart' });
      } else if (route === 'subscriptions' || type === 'chadhava_subscription_cancelled') {
        navigate('subscriptions', {
          focusSubscriptionId: data.subscriptionId || data.chadhavaId,
        });
      } else if (
        route === 'recharge' ||
        type === 'payment_success' ||
        type === 'zero_balance' ||
        type === 'balance_updated'
      ) {
        if (!isAstrologerAuthenticated) navigate('recharge');
      } else if (
        route === 'consultation_chat' ||
        type === 'consultation_accepted' ||
        (type === 'schedule_reminder_30m' && data.role !== 'astrologer')
      ) {
        navigate('consultation_chat', {
          role: 'user',
          initialSessionId: data.sessionId || data.consultationId,
          targetAstrologerId: data.astrologerId,
          targetAstrologerName: data.astrologerName,
        });
      } else if (route === 'sessions' || (type === 'schedule_reminder_30m' && data.role === 'astrologer')) {
        navigate('astrologer_dashboard', { initialTab: 'sessions' });
      } else if (route === 'verified_astrologers' || type === 'consultation_rejected') {
        navigate('verified_astrologers', {
          focusedAstrologer:
            data.astrologerId || data.astrologerName
              ? { id: data.astrologerId, name: data.astrologerName }
              : undefined,
        });
      } else if (route === 'rashifal') {
        navigate('rashifal');
      } else if (route === 'shop') {
        navigate('shop');
      } else if (route === 'profile' || type === 'astrologer_approved' || type === 'astrologer_rejected') {
        if (isAstrologerAuthenticated) navigate('astrologer_dashboard');
        else navigate('profile');
      }
    },
    [navigate, isAstrologerAuthenticated]
  );

  // Sync native credentials, push token, OneSignal, cold-start pending call, and global foreground polling
  useEffect(() => {
    configureForegroundNotificationHandler();
    const unsubscribePushClicks = subscribeToPushNotificationClicks(
      handlePushNotificationNavigation,
      handlePendingNativeAction
    );
    if (!activeRecipientId) {
      return () => {
        unsubscribePushClicks();
      };
    }

    const activeRole: 'user' | 'astrologer' = isAstrologerAuthenticated ? 'astrologer' : 'user';
    syncNativeCallCredentials();
    registerPushTokenIfPossible(activeRecipientId, activeRole);
    initializeOneSignal(activeRecipientId, activeRole, {
      onIncomingCallAction: handlePendingNativeAction,
      onNavigateNotification: handlePushNotificationNavigation,
    });

    const checkIncomingState = async () => {
      const pending = await checkPendingNativeCallAction();
      if (pending) {
        await handlePendingNativeAction(pending);
        return;
      }
      if (isAstrologerAuthenticated && !liveAstrologerCall) {
        const activeCall = await checkActiveIncomingCallForAstrologer(
          activeRecipientId,
          astrologerDisplayName
        );
        if (activeCall) {
          setIncomingCall((prev) =>
            prev?.sessionId === activeCall.sessionId ? prev : activeCall
          );
        }
      }
    };

    checkIncomingState();

    // Foreground safety net so floating incoming call overlay appears on ANY screen even if SSE hiccups
    const foregroundPoller =
      isAstrologerAuthenticated && !liveAstrologerCall
        ? setInterval(() => {
            if (AppState.currentState === 'active') {
              checkIncomingState();
            }
          }, 2500)
        : null;

    const unsubscribeNative = incomingCallNative.onIncomingCallAction(handlePendingNativeAction);
    const appStateSub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        checkIncomingState();
      }
    });

    return () => {
      if (foregroundPoller) clearInterval(foregroundPoller);
      unsubscribePushClicks();
      unsubscribeNative();
      appStateSub.remove();
    };
  }, [
    activeRecipientId,
    astrologerDisplayName,
    isAstrologerAuthenticated,
    liveAstrologerCall,
    handlePendingNativeAction,
    handlePushNotificationNavigation,
  ]);

  // Handle real-time SSE events (incoming calls for astrologer, wallet updates for devotee)
  useEffect(() => {
    if (!latestMessage) return;

    if (!isAstrologerAuthenticated && isAuthenticated) {
      if (
        latestMessage.type === 'balance_updated' ||
        latestMessage.type === 'payment_status_update' ||
        latestMessage.type === 'call_ended' ||
        latestMessage.type === 'call_auto_ended'
      ) {
        refreshBalance().catch(() => {});
        if (latestMessage.type === 'payment_status_update') {
          DeviceEventEmitter.emit('RUDHVI_PAYMENT_CALLBACK', latestMessage);
        }
      }
      return;
    }

    if (!isAstrologerAuthenticated) return;
    const msgCallId = latestMessage.sessionId || latestMessage.callId;
    if (latestMessage.type === 'incoming_call' && msgCallId && !liveAstrologerCall) {
      setIncomingCall({
        ...(latestMessage as IncomingCallPayload),
        callId: String(latestMessage.callId || msgCallId),
        sessionId: String(msgCallId),
      });
    } else if (
      (latestMessage.type === 'call_ended' ||
        latestMessage.type === 'call_rejected' ||
        latestMessage.type === 'call_auto_ended' ||
        latestMessage.type === 'call_cancelled') &&
      incomingCall &&
      (!msgCallId || incomingCall.sessionId === msgCallId || incomingCall.callId === msgCallId)
    ) {
      dismissNativeIncomingCall();
      setIncomingCall(null);
    }
  }, [
    latestMessage,
    isAstrologerAuthenticated,
    isAuthenticated,
    liveAstrologerCall,
    incomingCall?.sessionId,
    refreshBalance,
  ]);

  const screenName = currentRoute.name;
  const screenParams = currentRoute.params || {};

  const aiAstrologerName = screenParams.astrologerName || 'Rishi Vedant';
  const astrologerPartner =
    astrologer?.displayName || astrologer?.name || screenParams.astrologerPartner || 'Acharya Rajesh Sharma';

  // Route-level protection for devotee screens
  useEffect(() => {
    if (isLoading) return;

    if (isAuthenticated && (screenName === 'user_login' || screenName === 'user_signup')) {
      if (screenParams?.redirectPujaId) {
        reset('puja_booking', { pujaId: screenParams.redirectPujaId });
      } else {
        reset('dashboard');
      }
      return;
    }

    if (!isAuthenticated) {
      if (screenName === 'consultation_chat' && isAstrologerAuthenticated) {
        return;
      }
      if (!PUBLIC_DEVOTEE_ROUTES.includes(screenName)) {
        reset('user_login');
      }
    }
  }, [isLoading, isAuthenticated, isAstrologerAuthenticated, screenName, screenParams?.redirectPujaId, reset]);

  // Route-level protection for astrologer partner: restrict strictly to astrologer routes
  useEffect(() => {
    if (!isLoading && isAstrologerAuthenticated && !isAuthenticated) {
      if (screenName === 'astrologer_login' || screenName === 'user_login' || !ASTROLOGER_ALLOWED_ROUTES.includes(screenName)) {
        reset('astrologer_dashboard');
      }
    }
  }, [isLoading, isAstrologerAuthenticated, isAuthenticated, screenName, reset]);

  // Route-level protection for astrologer dashboard when not signed in
  useEffect(() => {
    if (!isLoading && !isAstrologerAuthenticated && screenName === 'astrologer_dashboard') {
      reset('astrologer_login');
    }
  }, [isLoading, isAstrologerAuthenticated, screenName, reset]);

  // Sync devotee preferred language
  useEffect(() => {
    if (user?.preferredLanguage) {
      setSelectedLanguage(user.preferredLanguage);
    }
  }, [user?.preferredLanguage]);

  // Deep link handler for shared pujas & Cashfree payment callbacks
  const handledInitialUrlRef = useRef<string | null>(null);
  useEffect(() => {
    const handleDeepLink = (url: string | null) => {
      if (!url) return;
      try {
        if (url.includes('payment/callback')) {
          const orderMatch = url.match(/[?&]order_id=([^&]+)/);
          const statusMatch = url.match(/[?&]status=([^&]+)/);
          const orderId = orderMatch?.[1] ? decodeURIComponent(orderMatch[1]) : undefined;
          const status = statusMatch?.[1] ? decodeURIComponent(statusMatch[1]) : undefined;
          refreshBalance().catch(() => {});
          DeviceEventEmitter.emit('RUDHVI_PAYMENT_CALLBACK', {
            paymentOrderId: orderId,
            status,
            source: 'deep_link',
          });
          return;
        }
        const match = url.match(/puja\/([a-zA-Z0-9_\-]+)/);
        if (match && match[1]) {
          const pujaId = match[1];
          if (isAuthenticated) {
            navigate('puja_booking', { pujaId });
          } else {
            navigate('user_login', { redirectPujaId: pujaId });
          }
        }
      } catch (e) {
        console.warn('Deep link parse error:', e);
      }
    };

    Linking.getInitialURL().then((initialUrl) => {
      if (initialUrl && handledInitialUrlRef.current !== initialUrl) {
        handledInitialUrlRef.current = initialUrl;
        handleDeepLink(initialUrl);
      }
    });
    const sub = Linking.addEventListener('url', (event) => handleDeepLink(event.url));
    return () => sub.remove();
  }, [isAuthenticated, navigate, refreshBalance]);

  return (
    <>
      {/* ================= USER ROLE SCREENS ================= */}
      {screenName === 'user_login' && (
        <UserLoginScreen
          initialPhone={screenParams.prefillPhone}
          onLoginSuccess={async (userData) => {
            await login(userData);
            if (screenParams.redirectPujaId) {
              reset('puja_booking', { pujaId: screenParams.redirectPujaId });
            } else {
              reset('dashboard');
            }
          }}
          onNavigateSignUp={() => navigate('user_signup')}
          onNavigateAstrologerLogin={(prefillPhone) =>
            navigate('astrologer_login', prefillPhone ? { prefillPhone } : undefined)
          }
          currentLanguage={selectedLanguage}
          onLanguageChange={setSelectedLanguage}
        />
      )}

      {screenName === 'user_signup' && (
        <UserSignUpScreen
          onSignUpSuccess={async (userData) => {
            await login(userData);
            if (screenParams.redirectPujaId) {
              reset('puja_booking', { pujaId: screenParams.redirectPujaId });
            } else {
              reset('dashboard');
            }
          }}
          onNavigateLogin={() => navigate('user_login')}
          onNavigateAstrologerLogin={() => navigate('astrologer_login')}
          currentLanguage={selectedLanguage}
          onLanguageChange={setSelectedLanguage}
        />
      )}

      {screenName === 'dashboard' && (
        <UserDashboardScreen
          onNavigateProfile={() => navigate('profile')}
          onNavigateVerifiedAstrologers={(focusedAstrologer) =>
            navigate('verified_astrologers', focusedAstrologer ? { focusedAstrologer } : undefined)
          }
          onNavigateAiAstrologer={(focusedAstrologer) =>
            navigate('ai_astrologers', focusedAstrologer ? { focusedAstrologer } : undefined)
          }
          onNavigateAiChat={() => navigate('ai_chat', { astrologerName: 'Rishi Vedant' })}
          onNavigatePalmReading={() => navigate('palm_reading')}
          onNavigateShop={(mode, initialProduct) => {
            setShopStoreMode(mode || 'all');
            navigate('shop', initialProduct ? { initialProduct } : undefined);
          }}
          onNavigatePujaBooking={(step, pujaId, initialPujaData) =>
            navigate('puja_booking', {
              initialStep: step || (pujaId ? 'details' : 'explore'),
              pujaId: pujaId,
              initialPujaData: initialPujaData,
            })
          }
          onNavigateChadhava={(step, chadhavaId, initialData) =>
            navigate('chadhava', {
              initialStep: step || (chadhavaId ? 'details' : 'explore'),
              pujaId: chadhavaId,
              initialPujaData: initialData,
            })
          }
          onNavigateSubscriptions={() => navigate('subscriptions')}
          onNavigateKundli={() => navigate('kundli')}
          onNavigateOldOrders={() => navigate('shop', { initialView: 'my_orders' })}
          onNavigateSavedItems={() => navigate('shop', { initialView: 'favourites' })}
          onNavigateSavedKundlis={() => navigate('saved_kundlis')}
          onNavigateTransactions={() => navigate('transaction_history', { role: 'user' })}
          onNavigateRashifal={() => navigate('rashifal')}
          onNavigateRecharge={() => navigate('recharge')}
          onNavigateNotifications={() => navigate('notifications')}
          onNavigateSettings={() => navigate('settings')}
          onNavigateAstrologerLogin={() => navigate('astrologer_landing')}
          onNavigateLogin={() => navigate('user_login')}
          onNavigateSignUp={() => navigate('user_signup')}
          onSignOut={async () => {
            await logout();
            reset('user_login');
          }}
          currentUser={user}
          currentLanguage={selectedLanguage}
          onLanguageChange={setSelectedLanguage}
        />
      )}

      {screenName === 'profile' && (
        <ProfileScreen
          onBackPress={() => goBack()}
          onNavigateHome={() => navigate('dashboard')}
          onNavigateVerifiedAstrologers={() => navigate('verified_astrologers')}
          onNavigateAiAstrologer={() => navigate('ai_astrologers')}
          onNavigatePuja={() => navigate('puja_booking')}
          onNavigateShop={() => navigate('shop')}
          onNavigateRecharge={() => navigate('recharge')}
          onNavigateNotifications={() => navigate('notifications')}
          onLanguageChange={setSelectedLanguage}
          currentLanguage={selectedLanguage}
          onNavigateAstrologerLogin={() => navigate('astrologer_landing')}
          onNavigateLogin={() => navigate('user_login')}
          onSignOut={async () => {
            await logout();
            reset('user_login');
          }}
          currentUser={user}
          onNavigateSettings={() => navigate('settings')}
          onNavigateSubscriptions={() => navigate('subscriptions')}
          initialTab={screenParams?.initialTab}
        />
      )}

      {screenName === 'subscriptions' && (
        <SubscriptionsScreen
          onBackPress={() => goBack()}
          onExploreChadhava={() => navigate('chadhava')}
          currentLanguage={selectedLanguage}
          focusSubscriptionId={screenParams.focusSubscriptionId}
        />
      )}

      {screenName === 'settings' && (
        <SettingsScreen
          onBackPress={() => goBack()}
          currentLanguage={selectedLanguage}
          onNavigateProfile={() => navigate('profile')}
          onNavigateTransactions={() => navigate('transaction_history', { role: 'user' })}
        />
      )}

      {screenName === 'verified_astrologers' && (
        <VerifiedAstrologersScreen
          onBackPress={() => goBack()}
          onNavigateHome={() => navigate('dashboard')}
          onNavigateAiAstrologer={() => navigate('ai_astrologers')}
          onNavigateChat={(astrologerItem) => {
            navigate('consultation_chat', {
              role: 'user',
              targetAstrologerId: astrologerItem?.id || 'astro_acharya_somesh',
              targetAstrologerName: astrologerItem?.name || 'Acharya Somesh',
              ratePerMin: astrologerItem?.pricePerMin ?? 25,
            });
          }}
          onNavigatePuja={() => navigate('puja_booking')}
          onNavigateShop={() => navigate('shop')}
          onNavigateProfile={(initialTab) => navigate('profile', initialTab ? { initialTab } : undefined)}
          onNavigateRecharge={() => navigate('recharge')}
          onNavigateNotifications={() => navigate('notifications')}
          currentLanguage={selectedLanguage}
          initialFocusedAstrologer={screenParams?.focusedAstrologer}
        />
      )}

      {screenName === 'ai_astrologers' && (
        <AiAstrologersScreen
          onBackPress={() => goBack()}
          onNavigateHome={() => navigate('dashboard')}
          onNavigateVerifiedAstrologers={() => navigate('verified_astrologers')}
          onNavigateAiChat={(astrologerItem) => {
            const avatar =
              typeof astrologerItem?.avatarUrl === 'number'
                ? astrologerItem.avatarUrl
                : typeof astrologerItem?.avatarUrl === 'string' && astrologerItem.avatarUrl.startsWith('http')
                ? { uri: astrologerItem.avatarUrl }
                : require('./assets/astrologers/ai_guru.jpg');
            navigate('ai_chat', {
              astrologerName: astrologerItem?.name || 'Rishi Vedant',
              astrologerSpecialty: astrologerItem?.skills?.[0] || 'Vedic Astrology & Kundli AI',
              astrologerAvatar: avatar,
              pricePerMin: astrologerItem?.isFree ? 0 : astrologerItem?.pricePerMin,
            });
          }}
          onNavigatePuja={() => navigate('puja_booking')}
          onNavigateShop={() => navigate('shop')}
          onNavigateProfile={() => navigate('profile')}
          onNavigateRecharge={() => navigate('recharge')}
          onNavigateNotifications={() => navigate('notifications')}
          currentLanguage={selectedLanguage}
          initialFocusedAstrologer={screenParams?.focusedAstrologer}
        />
      )}

      {screenName === 'ai_chat' && (
        <AiAstrologyChatScreen
          onBackPress={() => goBack()}
          onNavigateRecharge={() => navigate('recharge')}
          onNavigateProfile={(initialTab) =>
            navigate('profile', initialTab ? { initialTab } : undefined)
          }
          astrologerName={aiAstrologerName}
          astrologerSpecialty={screenParams.astrologerSpecialty}
          avatarSource={screenParams.astrologerAvatar}
          ratePerMin={screenParams.pricePerMin}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'palm_reading' && (
        <PalmReadingScreen
          onBackPress={() => goBack()}
          onNavigateHome={() => navigate('dashboard')}
          onNavigateAstrologers={() => navigate('verified_astrologers')}
          onNavigatePuja={() => navigate('puja_booking')}
          onNavigateShop={() => navigate('shop')}
          onNavigateProfile={() => navigate('profile')}
          onNavigateNotifications={() => navigate('notifications')}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'shop' && (
        <ShopScreen
          onBackPress={() => goBack()}
          onNavigateHome={() => navigate('dashboard')}
          onNavigateAstrologers={() => navigate('verified_astrologers')}
          onNavigatePuja={(pujaId) =>
            navigate('puja_booking', pujaId ? { initialStep: 'details', pujaId } : undefined)
          }
          onNavigateChadhava={(chadhavaId) =>
            navigate('chadhava', chadhavaId ? { initialStep: 'details', pujaId: chadhavaId } : undefined)
          }
          onNavigateProfile={() => navigate('profile')}
          onNavigateNotifications={() => navigate('notifications')}
          currentLanguage={selectedLanguage}
          initialStoreMode={shopStoreMode}
          initialView={screenParams.initialView}
          initialProduct={screenParams.initialProduct}
          initialFocusOrderId={screenParams.focusOrderId}
        />
      )}

      {screenName === 'puja_booking' && (
        <PujaBookingScreen
          moduleType="puja"
          onBackPress={() => goBack()}
          onNavigateHome={() => navigate('dashboard')}
          onNavigateAstrologers={() => navigate('verified_astrologers')}
          onNavigateShop={() => navigate('shop')}
          onNavigateProfile={() => navigate('profile')}
          onNavigateNotifications={() => navigate('notifications')}
          currentLanguage={selectedLanguage}
          initialPujaId={screenParams.pujaId}
          initialStep={screenParams.initialStep}
          initialPujaData={screenParams.initialPujaData}
          initialFocusBookingId={screenParams.focusBookingId}
        />
      )}

      {screenName === 'chadhava' && (
        <ChadhavaScreen
          onBackPress={() => goBack()}
          onNavigateHome={() => navigate('dashboard')}
          onNavigateAstrologers={() => navigate('verified_astrologers')}
          onNavigatePuja={() => navigate('puja_booking')}
          onNavigateShop={() => navigate('shop')}
          onNavigateProfile={() => navigate('profile')}
          onNavigateNotifications={() => navigate('notifications')}
          onNavigateSubscriptions={() => navigate('subscriptions')}
          currentLanguage={selectedLanguage}
          initialChadhavaId={screenParams.pujaId}
          initialStep={screenParams.initialStep}
          initialChadhavaData={screenParams.initialPujaData}
          initialFocusBookingId={screenParams.focusBookingId}
        />
      )}

      {screenName === 'kundli' && (
        <KundliScreen
          onBackPress={() => goBack()}
          onNavigateNotifications={() => navigate('notifications')}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'saved_kundlis' && (
        <SavedKundlisScreen
          onBackPress={() => goBack()}
          onCreateNew={() => navigate('kundli')}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'rashifal' && (
        <RashifalScreen
          onBackPress={() => goBack()}
          onNotificationPress={() => navigate('notifications')}
          onNavigateNotifications={() => navigate('notifications')}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'recharge' && (
        <RechargeScreen
          onBackPress={() => goBack()}
          onNavigateHome={() => navigate('dashboard')}
          currentLanguage={selectedLanguage}
          onNavigateTransactions={() => navigate('transaction_history', { role: 'user' })}
        />
      )}

      {screenName === 'notifications' && (
        <NotificationsScreen
          onBackPress={() => goBack()}
          currentLanguage={selectedLanguage}
          onNavigateRecharge={() => navigate('recharge')}
          onNavigatePuja={(params) =>
            navigate('puja_booking', {
              initialStep: params?.pujaId ? 'details' : 'my_bookings',
              pujaId: params?.pujaId,
              focusBookingId: params?.bookingId,
            })
          }
          onNavigateChadhava={(params) =>
            navigate('chadhava', {
              initialStep: params?.chadhavaId && !params?.bookingId ? 'details' : 'my_bookings',
              pujaId: params?.chadhavaId,
              focusBookingId: params?.bookingId,
            })
          }
          onNavigateShop={() => navigate('shop')}
          onNavigateCart={() => navigate('shop', { initialView: 'cart' })}
          onNavigateOrders={(params) =>
            navigate('shop', {
              initialView: 'my_orders',
              focusOrderId: params?.orderId || params?.rawOrderId,
            })
          }
          onNavigateSubscriptions={(params) =>
            navigate('subscriptions', {
              focusSubscriptionId: params?.subscriptionId || params?.chadhavaId,
            })
          }
          onNavigateAstrologers={(params) =>
            navigate(
              'verified_astrologers',
              params?.astrologerId || params?.astrologerName
                ? { focusedAstrologer: { id: params.astrologerId, name: params.astrologerName } }
                : undefined
            )
          }
          onNavigateConsultationChat={(params) =>
            navigate('consultation_chat', {
              role: 'user',
              initialSessionId: params?.sessionId || params?.consultationId,
              targetAstrologerId: params?.astrologerId,
              targetAstrologerName: params?.astrologerName,
            })
          }
          onNavigateRashifal={() => navigate('rashifal')}
          onNavigateProfile={() => navigate('profile')}
        />
      )}

      {/* ================= ASTROLOGER ROLE SCREENS ================= */}
      {screenName === 'astrologer_landing' && (
        <AstrologerPortalLandingScreen
          onBackPress={() => goBack()}
          onNavigateApply={() => navigate('astrologer_registration')}
          onNavigateLogin={() => navigate('astrologer_login')}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'astrologer_login' && (
        <AstrologerLoginScreen
          initialPhone={screenParams.prefillPhone}
          onBackPress={() => goBack()}
          onNavigateApply={() => navigate('astrologer_landing')}
          onNavigateDevoteeLogin={(prefillPhone) =>
            reset('user_login', prefillPhone ? { prefillPhone } : undefined)
          }
          onLoginSuccess={async (astroData) => {
            const isRejected =
              astroData?.status === 'rejected' ||
              astroData?.status === 'suspended' ||
              astroData?.rawStatus === 'rejected' ||
              astroData?.rawStatus === 'suspended' ||
              astroData?.kycStatus === 'Rejected';

            const isApproved =
              !isRejected &&
              (astroData?.status === 'approved' ||
                astroData?.isVerified === true ||
                astroData?.rawStatus === 'approved');

            if (isApproved) {
              await loginAstrologerSession(astroData);
              reset('astrologer_dashboard', {
                astrologerPartner: astroData?.displayName || astroData?.name || 'Acharya Rajesh Sharma',
                astrologerData: astroData,
              });
            } else {
              navigate('astrologer_application_status', {
                astrologerData: {
                  ...astroData,
                  status: isRejected ? 'rejected' : 'pending',
                },
              });
            }
          }}
          currentLanguage={selectedLanguage}
          onLanguageChange={setSelectedLanguage}
        />
      )}

      {screenName === 'astrologer_registration' && (
        <AstrologerRegistrationScreen
          onBackPress={() => goBack()}
          onSubmitSuccess={async (astroData) => {
            navigate('astrologer_application_status', {
              astrologerData: {
                ...astroData,
                status: 'pending',
                rawStatus: 'submitted',
              },
            });
          }}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'astrologer_application_status' && (
        <AstrologerApplicationStatusScreen
          onBackPress={() => navigate('astrologer_login')}
          onNavigateDashboard={async (updatedAstroData?: any) => {
            const astroData = updatedAstroData || screenParams?.astrologerData;
            if (astroData) {
              await loginAstrologerSession(astroData);
            }
            reset('astrologer_dashboard', {
              astrologerPartner: astroData?.displayName || astroData?.name || 'Acharya Rajesh Sharma',
              astrologerData: astroData,
            });
          }}
          onNavigateApplyNew={() => {
            navigate('astrologer_registration');
          }}
          astrologerData={screenParams?.astrologerData}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'astrologer_dashboard' && (
        <AstrologerDashboardScreen
          onBackPress={() => goBack()}
          onNavigateNotifications={() => navigate('astrologer_notifications')}
          onNavigateApplyNew={() => navigate('astrologer_registration')}
          astrologerName={astrologer?.name || astrologerPartner}
          astrologerData={astrologer || screenParams?.astrologerData}
          initialTab={screenParams?.initialTab}
          onNavigateTransactions={() => navigate('transaction_history', { role: 'astrologer' })}
          onNavigateChatHistory={() => navigate('astrologer_chat_history')}
          onNavigateSettings={() => navigate('astrologer_settings')}
          onNavigateConsultationChat={(sessionId, devoteeName, status) => {
            navigate('consultation_chat', {
              role: 'astrologer',
              initialSessionId: sessionId,
              currentUserName: devoteeName || 'Devotee',
              targetAstrologerName: astrologer?.displayName || astrologer?.name || astrologerPartner,
              targetAstrologerId: astrologer?._id || 'astro_partner_default',
              initialStatus: status,
            });
          }}
          onJoinLiveCall={async (session) => {
            const sid = session?.consultationId || session?.sessionId || session?.id;
            if (!sid) return;
            try {
              let data: any = null;
              if (session.status === 'pending' || !session.isAccepted) {
                const accRes = await acceptCallApi({
                  sessionId: sid,
                  astrologerId: activeRecipientId,
                });
                if (accRes?.success && accRes?.data) {
                  data = accRes.data;
                }
              } else {
                const sessRes = await getCallSessionApi(sid);
                if (sessRes?.success && sessRes?.data?.session) {
                  data = sessRes.data.session;
                }
              }
              const callMeta = data || session;
              dismissNativeIncomingCall();
              setIncomingCall(null);
              setLiveAstrologerCall({
                sessionId: callMeta.sessionId || callMeta.consultationId || sid,
                callType: (callMeta.callType || session.channel) === 'video' ? 'video' : 'audio',
                ratePerMin: Number(callMeta.ratePerMin || session.ratePerMin || 35),
                userId: callMeta.userId || session.userId,
                userName: callMeta.userName || session.userName || 'Devotee',
                userAvatar: callMeta.userAvatar || session.userAvatar || session.callerPhoto || '',
                topic: callMeta.topic || session.topic,
                agoraAppId: callMeta.agoraAppId || session.agoraAppId,
                agoraChannel: callMeta.agoraChannel || session.agoraChannel || sid,
                agoraToken: callMeta.agoraToken || session.agoraToken,
                agoraUid: Number(callMeta.agoraUid || session.agoraUid || 102),
              });
            } catch {}
          }}
          onNavigateAudioCall={(session) => {
            navigate('astrologer_audio_call', {
              session,
              sessionId: session?.consultationId || session?.id,
              devoteeName: session?.userName || session?.devoteeName,
            });
          }}
          onNavigateVideoCall={(session) => {
            navigate('astrologer_video_call', {
              session,
              sessionId: session?.consultationId || session?.id,
              devoteeName: session?.userName || session?.devoteeName,
            });
          }}
          onNavigateSupport={() => {
            navigate('astrologer_support');
          }}
          onLogout={async () => {
            logoutOneSignal();
            await logoutAstrologer();
            reset('user_login');
          }}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'astrologer_audio_call' && (
        <AstrologerAudioCallScreen
          onBackPress={() => goBack()}
          sessionId={screenParams?.sessionId || screenParams?.session?.consultationId}
          devoteeName={screenParams?.devoteeName || screenParams?.session?.userName}
          ratePerMin={Number(screenParams?.session?.ratePerMin || astrologer?.pricing?.callRate) || 35}
          currentLanguage={selectedLanguage}
          astrologerData={astrologer || screenParams?.astrologerData}
        />
      )}

      {screenName === 'astrologer_video_call' && (
        <AstrologerVideoCallScreen
          onBackPress={() => goBack()}
          sessionId={screenParams?.sessionId || screenParams?.session?.consultationId}
          devoteeName={screenParams?.devoteeName || screenParams?.session?.userName}
          ratePerMin={Number(screenParams?.session?.ratePerMin || astrologer?.pricing?.videoRate) || 50}
          currentLanguage={selectedLanguage}
          astrologerData={astrologer || screenParams?.astrologerData}
        />
      )}

      {screenName === 'astrologer_support' && (
        <AstrologerSupportDeskScreen
          onBackPress={() => goBack()}
          astrologerName={astrologer?.displayName || astrologer?.name || astrologerPartner}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'astrologer_chat_history' && (
        <AstrologerChatHistoryScreen
          onBackPress={() => goBack()}
          onNavigateChat={(sessionId, devoteeName, status, userAvatar) => {
            navigate('consultation_chat', {
              role: 'astrologer',
              initialSessionId: sessionId,
              currentUserName: devoteeName || 'Devotee',
              targetAstrologerName: astrologer?.displayName || astrologer?.name || astrologerPartner,
              targetAstrologerId: astrologer?._id || 'astro_partner_default',
              initialStatus: status,
              devoteeAvatar: userAvatar,
            });
          }}
          astrologerName={astrologer?.displayName || astrologer?.name || astrologerPartner}
          astrologerId={astrologer?._id || 'astro_partner_default'}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'astrologer_settings' && (
        <AstrologerSettingsScreen
          onBackPress={() => goBack()}
          currentLanguage={selectedLanguage}
          astrologerData={astrologer || screenParams?.astrologerData}
          onOpenPartnerProfile={() => navigate('astrologer_dashboard', { initialTab: 'profile' })}
          onSignOut={async () => {
            await logoutAstrologer();
            reset('user_login');
          }}
          onNavigateTransactions={() => navigate('transaction_history', { role: 'astrologer' })}
        />
      )}

      {screenName === 'astrologer_notifications' && (
        <AstrologerNotificationsScreen
          onBackPress={() => goBack()}
          onNavigateConsultationChat={(sessionId, devoteeName) => {
            navigate('consultation_chat', {
              role: 'astrologer',
              initialSessionId: sessionId,
              currentUserName: devoteeName || 'Devotee',
            });
          }}
          onNavigateSessions={() => navigate('astrologer_dashboard')}
          onNavigateEarnings={() => navigate('astrologer_dashboard')}
          onNavigateProfile={() => navigate('astrologer_dashboard')}
          astrologerId={astrologer?._id || 'astro_partner_id'}
          currentLanguage={selectedLanguage}
        />
      )}

      {/* ================= SHARED / CONSULTATION SCREENS ================= */}
      {screenName === 'consultation_chat' && (
        <ConsultationChatScreen
          onBackPress={() => goBack()}
          onNavigateProfile={(initialTab) => navigate('profile', initialTab ? { initialTab } : undefined)}
          role={screenParams.role || (isAstrologerAuthenticated ? 'astrologer' : 'user')}
          currentUserId={
            screenParams.role === 'astrologer'
              ? (astrologer?._id || 'astro_partner_id')
              : (user?.userId || 'user_devotee_1')
          }
          currentUserName={
            screenParams.role === 'astrologer'
              ? (astrologer?.displayName || astrologer?.name || astrologerPartner)
              : (user?.fullName || 'Devotee')
          }
          targetAstrologerId={
            screenParams.targetAstrologerId ||
            (screenParams.role === 'astrologer' ? (astrologer?._id || 'astro_partner_id') : 'astro_acharya_somesh')
          }
          targetAstrologerName={
            screenParams.targetAstrologerName ||
            (screenParams.role === 'astrologer' ? (astrologer?.displayName || astrologer?.name || astrologerPartner) : 'Acharya Somesh')
          }
          devoteeName={
            screenParams.devoteeName ||
            (screenParams.role === 'astrologer' ? (screenParams.currentUserName || 'Devotee') : (user?.fullName || 'Devotee'))
          }
          ratePerMin={screenParams.ratePerMin || 25}
          initialSessionId={screenParams.initialSessionId}
          initialStatus={screenParams.initialStatus}
          devoteeAvatar={screenParams.devoteeAvatar}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'transaction_history' && (
        <TransactionHistoryScreen
          onBackPress={() => goBack()}
          role={screenParams?.role || (isAstrologerAuthenticated ? 'astrologer' : 'user')}
          userId={
            screenParams?.role === 'astrologer' || isAstrologerAuthenticated
              ? (astrologer?._id || astrologerPartner)
              : (user?.userId || 'default_user')
          }
          userName={
            screenParams?.role === 'astrologer' || isAstrologerAuthenticated
              ? astrologerPartner
              : (user?.fullName || 'Devotee')
          }
          currentLanguage={selectedLanguage as any}
          onNavigateRecharge={() => navigate('recharge')}
        />
      )}

      {/* Global Floating Ongoing Consultation Overlay */}
      <OngoingConsultationOverlay
        currentScreenName={screenName}
        onResume={(session) => {
          navigate('consultation_chat', {
            role: session?.role || (isAstrologerAuthenticated ? 'astrologer' : 'user'),
            initialSessionId: session?.sessionId,
            targetAstrologerId: session?.partnerId,
            targetAstrologerName: session?.partnerName,
            ratePerMin: session?.ratePerMin,
            devoteeAvatar: session?.partnerAvatar,
          });
        }}
      />

      <IncomingCallOverlay
        visible={Boolean(incomingCall && isAstrologerAuthenticated && !liveAstrologerCall)}
        call={incomingCall}
        astrologerId={activeRecipientId}
        currentLanguage={selectedLanguage}
        onAccepted={(acceptedData, originalCall) => {
          setIncomingCall(null);
          setLiveAstrologerCall({
            sessionId: acceptedData.sessionId,
            callType: acceptedData.callType || originalCall.callType,
            ratePerMin: Number(acceptedData.ratePerMin || originalCall.ratePerMin || 35),
            userId: acceptedData.userId || originalCall.callerId,
            userName: acceptedData.userName || originalCall.callerName,
            userAvatar: acceptedData.userAvatar || originalCall.callerPhoto,
            topic: acceptedData.topic || originalCall.topic,
            agoraAppId: acceptedData.agoraAppId,
            agoraChannel: acceptedData.agoraChannel,
            agoraToken: acceptedData.agoraToken,
            agoraUid: Number(acceptedData.agoraUid || originalCall.agoraUid || 102),
          });
        }}
        onDismissed={() => setIncomingCall(null)}
      />

      <AstrologerLiveCallModal
        visible={Boolean(liveAstrologerCall)}
        call={liveAstrologerCall}
        currentLanguage={selectedLanguage}
        onClose={() => setLiveAstrologerCall(null)}
      />
    </>
  );
}

function NavigationRoot({
  fontsLoaded,
  splashDone,
  onSplashFinish,
}: {
  fontsLoaded: boolean;
  splashDone: boolean;
  onSplashFinish: () => void;
}): React.JSX.Element {
  const { isAuthenticated, isAstrologerAuthenticated, isLoading } = useAuth();

  // Determine initial route:
  // If devotee is logged in -> dashboard
  // Else if astrologer is logged in -> astrologer_dashboard
  // Else -> user_login
  let initialRoute: RouteName = 'user_login';
  if (isAuthenticated) {
    initialRoute = 'dashboard';
  } else if (isAstrologerAuthenticated) {
    initialRoute = 'astrologer_dashboard';
  }

  const [forceBootReady, setForceBootReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setForceBootReady(true), 2500);
    return () => clearTimeout(t);
  }, []);

  // Always wait for AsyncStorage session restoration before mounting NavigationProvider
  const appReady = !isLoading && (fontsLoaded || forceBootReady);

  return (
    <View style={{ flex: 1 }}>
      {appReady ? (
        <NavigationProvider initialRoute={initialRoute}>
          <AppContent />
        </NavigationProvider>
      ) : null}

      {!splashDone && (
        <AnimatedSplashScreen
          isReady={appReady}
          fontsLoaded={fontsLoaded}
          onFinish={onSplashFinish}
        />
      )}
    </View>
  );
}

export default function App(): React.JSX.Element {
  const [splashDone, setSplashDone] = useState(false);
  const [fontsLoaded, fontError] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  const fontsReady = fontsLoaded || Boolean(fontError);

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <WalletProvider>
          <NotificationProvider>
            <ConsultationProvider>
              <NavigationRoot
                fontsLoaded={fontsReady}
                splashDone={splashDone}
                onSplashFinish={() => setSplashDone(true)}
              />
            </ConsultationProvider>
          </NotificationProvider>
        </WalletProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loadingContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
