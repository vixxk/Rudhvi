import React, { useState, useEffect, useCallback } from 'react';
import { View, ActivityIndicator, StyleSheet, Linking, AppState, AppStateStatus } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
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
import { TransactionHistoryScreen } from './src/screens/common/TransactionHistoryScreen';
import { OngoingConsultationOverlay } from './src/screens/common/OngoingConsultationOverlay';
import SavedKundlisScreen from './src/screens/user/Kundli/SavedKundlisScreen';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { WalletProvider } from './src/context/WalletContext';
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
} from './src/utils/callNotifications';
import {
  acceptCallApi,
  rejectCallApi,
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
  const [shopStoreMode, setShopStoreMode] = useState<'puja_samagri' | 'spiritual_store'>('puja_samagri');
  const [incomingCall, setIncomingCall] = useState<IncomingCallPayload | null>(null);
  const [liveAstrologerCall, setLiveAstrologerCall] = useState<AstrologerLiveCallData | null>(null);

  const activeRecipientId = isAstrologerAuthenticated
    ? String(astrologer?._id || astrologer?.email || '')
    : String(user?.userId || '');
  const { latestMessage } = useSSE(activeRecipientId);

  const handlePendingNativeAction = useCallback(
    async (action: PendingCallAction | null) => {
      if (!action || !action.callId) return;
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
              userName: res.data.userName || action.callerName,
              userAvatar: res.data.userAvatar || action.callerPhoto,
              agoraAppId: res.data.agoraAppId,
              agoraChannel: res.data.agoraChannel,
              agoraToken: res.data.agoraToken,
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
      } else if (action.action === 'open') {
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
        });
      }
    },
    [activeRecipientId]
  );

  // Sync native credentials, push token, OneSignal, cold-start pending call, and AppState resume check (Mingo pattern)
  useEffect(() => {
    configureForegroundNotificationHandler();
    if (!activeRecipientId) return;

    const activeRole: 'user' | 'astrologer' = isAstrologerAuthenticated ? 'astrologer' : 'user';
    syncNativeCallCredentials();
    registerPushTokenIfPossible(activeRecipientId, activeRole);
    initializeOneSignal(activeRecipientId, activeRole, {
      onIncomingCallAction: handlePendingNativeAction,
    });

    const checkIncomingState = async () => {
      const pending = await checkPendingNativeCallAction();
      if (pending) {
        await handlePendingNativeAction(pending);
        return;
      }
      if (isAstrologerAuthenticated && !liveAstrologerCall) {
        const activeCall = await checkActiveIncomingCallForAstrologer(activeRecipientId);
        if (activeCall) {
          setIncomingCall(activeCall);
        }
      }
    };

    checkIncomingState();

    const unsubscribeNative = incomingCallNative.onIncomingCallAction(handlePendingNativeAction);
    const appStateSub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      if (nextState === 'active') {
        checkIncomingState();
      }
    });

    return () => {
      unsubscribeNative();
      appStateSub.remove();
    };
  }, [activeRecipientId, isAstrologerAuthenticated, liveAstrologerCall, handlePendingNativeAction]);

  // Handle real-time SSE incoming_call / call_ended / call_rejected for astrologer
  useEffect(() => {
    if (!latestMessage || !isAstrologerAuthenticated) return;
    if (latestMessage.type === 'incoming_call' && latestMessage.sessionId) {
      setIncomingCall(latestMessage as IncomingCallPayload);
    } else if (
      (latestMessage.type === 'call_ended' ||
        latestMessage.type === 'call_rejected' ||
        latestMessage.type === 'call_auto_ended') &&
      incomingCall?.sessionId === latestMessage.sessionId
    ) {
      dismissNativeIncomingCall();
      setIncomingCall(null);
    }
  }, [latestMessage, isAstrologerAuthenticated, incomingCall?.sessionId]);

  const screenName = currentRoute.name;
  const screenParams = currentRoute.params || {};

  const aiAstrologerName = screenParams.astrologerName || 'Rishi Vedant';
  const astrologerPartner =
    astrologer?.displayName || astrologer?.name || screenParams.astrologerPartner || 'Acharya Rajesh Sharma';

  // Route-level protection for devotee screens
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      if (screenName === 'consultation_chat' && isAstrologerAuthenticated) {
        return;
      }
      if (!PUBLIC_DEVOTEE_ROUTES.includes(screenName)) {
        reset('user_login');
      }
    }
  }, [isLoading, isAuthenticated, isAstrologerAuthenticated, screenName, reset]);

  // Route-level protection for astrologer partner: restrict strictly to astrologer routes
  useEffect(() => {
    if (!isLoading && isAstrologerAuthenticated && !isAuthenticated) {
      if (!ASTROLOGER_ALLOWED_ROUTES.includes(screenName)) {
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

  // Deep link handler for shared pujas (rudhvi://puja/:id or https://rudhvi.app/puja/:id)
  useEffect(() => {
    const handleDeepLink = (url: string | null) => {
      if (!url) return;
      try {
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

    Linking.getInitialURL().then(handleDeepLink);
    const sub = Linking.addEventListener('url', (event) => handleDeepLink(event.url));
    return () => sub.remove();
  }, [isAuthenticated, navigate]);

  return (
    <>
      {/* ================= USER ROLE SCREENS ================= */}
      {screenName === 'user_login' && (
        <UserLoginScreen
          onLoginSuccess={async (userData) => {
            await login(userData);
            if (screenParams.redirectPujaId) {
              reset('puja_booking', { pujaId: screenParams.redirectPujaId });
            } else {
              reset('dashboard');
            }
          }}
          onNavigateSignUp={() => navigate('user_signup')}
          onNavigateAstrologerLogin={() => navigate('astrologer_login')}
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
          onNavigateVerifiedAstrologers={() => navigate('verified_astrologers')}
          onNavigateAiAstrologer={() => navigate('ai_astrologers')}
          onNavigateAiChat={() => navigate('ai_chat', { astrologerName: 'Rishi Vedant' })}
          onNavigatePalmReading={() => navigate('palm_reading')}
          onNavigateShop={(mode) => {
            if (mode) setShopStoreMode(mode);
            navigate('shop');
          }}
          onNavigatePujaBooking={(step, pujaId, initialPujaData) =>
            navigate('puja_booking', {
              initialStep: step || (pujaId ? 'details' : 'explore'),
              pujaId: pujaId,
              initialPujaData: initialPujaData,
            })
          }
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
          onNavigateProfile={() => navigate('profile')}
          onNavigateRecharge={() => navigate('recharge')}
          onNavigateNotifications={() => navigate('notifications')}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'ai_astrologers' && (
        <AiAstrologersScreen
          onBackPress={() => goBack()}
          onNavigateHome={() => navigate('dashboard')}
          onNavigateVerifiedAstrologers={() => navigate('verified_astrologers')}
          onNavigateAiChat={(astrologerItem) => {
            navigate('ai_chat', {
              astrologerName: astrologerItem?.name || 'Rishi Vedant',
            });
          }}
          onNavigatePuja={() => navigate('puja_booking')}
          onNavigateShop={() => navigate('shop')}
          onNavigateProfile={() => navigate('profile')}
          onNavigateRecharge={() => navigate('recharge')}
          onNavigateNotifications={() => navigate('notifications')}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'ai_chat' && (
        <AiAstrologyChatScreen
          onBackPress={() => goBack()}
          astrologerName={aiAstrologerName}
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
          onNavigatePuja={() => navigate('puja_booking')}
          onNavigateProfile={() => navigate('profile')}
          onNavigateNotifications={() => navigate('notifications')}
          currentLanguage={selectedLanguage}
          initialStoreMode={shopStoreMode}
          initialView={screenParams.initialView}
        />
      )}

      {screenName === 'puja_booking' && (
        <PujaBookingScreen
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
          onNavigatePuja={() => navigate('puja_booking', { initialStep: 'my_bookings' })}
          onNavigateShop={() => navigate('shop')}
          onNavigateOrders={() => navigate('shop', { initialView: 'my_orders' })}
          onNavigateAstrologers={() => navigate('verified_astrologers')}
          onNavigateRashifal={() => navigate('rashifal')}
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
          onBackPress={() => goBack()}
          onNavigateApply={() => navigate('astrologer_landing')}
          onNavigateDevoteeLogin={() => reset('user_login')}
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
          onNavigateAudioCall={(session) => {
            navigate('astrologer_audio_call', {
              session,
              sessionId: session?.consultationId || session?.id || 'CALL-88492',
              devoteeName: session?.userName || session?.devoteeName || 'Priya Sharma',
            });
          }}
          onNavigateVideoCall={(session) => {
            navigate('astrologer_video_call', {
              session,
              sessionId: session?.consultationId || session?.id || 'VID-91042',
              devoteeName: session?.userName || session?.devoteeName || 'Sunita Verma',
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
          sessionId={screenParams?.sessionId || screenParams?.session?.consultationId || 'CALL-88492'}
          devoteeName={screenParams?.devoteeName || screenParams?.session?.userName || 'Priya Sharma'}
          ratePerMin={Number(screenParams?.session?.ratePerMin || astrologer?.pricing?.callRate) || 35}
          currentLanguage={selectedLanguage}
          astrologerData={astrologer || screenParams?.astrologerData}
        />
      )}

      {screenName === 'astrologer_video_call' && (
        <AstrologerVideoCallScreen
          onBackPress={() => goBack()}
          sessionId={screenParams?.sessionId || screenParams?.session?.consultationId || 'VID-91042'}
          devoteeName={screenParams?.devoteeName || screenParams?.session?.userName || 'Sunita Verma'}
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
          onNavigateProfile={() => navigate('profile')}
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
            userName: acceptedData.userName || originalCall.callerName,
            userAvatar: acceptedData.userAvatar || originalCall.callerPhoto,
            agoraAppId: acceptedData.agoraAppId,
            agoraChannel: acceptedData.agoraChannel,
            agoraToken: acceptedData.agoraToken,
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

function NavigationRoot(): React.JSX.Element {
  const { isAuthenticated, isAstrologerAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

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

  return (
    <NavigationProvider initialRoute={initialRoute}>
      <AppContent />
    </NavigationProvider>
  );
}

export default function App(): React.JSX.Element {
  const [fontsLoaded] = useFonts({
    PlayfairDisplay_400Regular,
    PlayfairDisplay_600SemiBold,
    PlayfairDisplay_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
  });

  if (!fontsLoaded) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  return (
    <SafeAreaProvider>
      <AuthProvider>
        <WalletProvider>
          <NotificationProvider>
            <ConsultationProvider>
              <NavigationRoot />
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
