import React, { useState, useEffect } from 'react';
import { View, ActivityIndicator, StyleSheet, Linking } from 'react-native';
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
} from './src/screens/astrologer';

import ConsultationChatScreen from './src/screens/common/ConsultationChatScreen';

import { AuthProvider, useAuth } from './src/context/AuthContext';
import { WalletProvider } from './src/context/WalletContext';
import { NotificationProvider } from './src/context/NotificationContext';
import { colors } from './src/theme/colors';

export type ScreenType = RouteName;

const PUBLIC_DEVOTEE_ROUTES: RouteName[] = [
  'user_login',
  'user_signup',
  'astrologer_landing',
  'astrologer_login',
  'astrologer_registration',
  'astrologer_dashboard',
  'consultation_chat',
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

  const screenName = currentRoute.name;
  const screenParams = currentRoute.params || {};

  const aiAstrologerName = screenParams.astrologerName || 'Rishi Vedant';
  const astrologerPartner =
    astrologer?.name || screenParams.astrologerPartner || 'Acharya Rajesh Sharma';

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

  // Route-level protection for astrologer dashboard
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
          onNavigateAstrologerLogin={() => navigate('astrologer_landing')}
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
          onNavigateAstrologerLogin={() => navigate('astrologer_landing')}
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
          onNavigatePujaBooking={() => navigate('puja_booking')}
          onNavigateKundli={() => navigate('kundli')}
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
        />
      )}

      {screenName === 'kundli' && (
        <KundliScreen
          onBackPress={() => goBack()}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'rashifal' && (
        <RashifalScreen
          onBackPress={() => goBack()}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'recharge' && (
        <RechargeScreen
          onBackPress={() => goBack()}
          onNavigateHome={() => navigate('dashboard')}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'notifications' && (
        <NotificationsScreen
          onBackPress={() => goBack()}
          currentLanguage={selectedLanguage}
          onNavigateRecharge={() => navigate('recharge')}
          onNavigatePuja={() => navigate('puja_booking')}
          onNavigateShop={() => navigate('shop')}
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
          onBackPress={() => {
            if (isAuthenticated) {
              navigate('dashboard');
            } else {
              navigate('user_login');
            }
          }}
          onNavigateApply={() => navigate('astrologer_registration')}
          onLoginSuccess={async (astroData) => {
            await loginAstrologerSession(astroData);
            reset('astrologer_dashboard', {
              astrologerPartner: astroData?.name || 'Acharya Rajesh Sharma',
            });
          }}
          currentLanguage={selectedLanguage}
          onLanguageChange={setSelectedLanguage}
        />
      )}

      {screenName === 'astrologer_registration' && (
        <AstrologerRegistrationScreen
          onBackPress={() => goBack()}
          onSubmitSuccess={async (astroData) => {
            if (astroData) {
              await loginAstrologerSession(astroData);
            }
            reset('astrologer_dashboard', {
              astrologerPartner: astroData?.name || 'Acharya Rajesh Sharma',
            });
          }}
          currentLanguage={selectedLanguage}
        />
      )}

      {screenName === 'astrologer_dashboard' && (
        <AstrologerDashboardScreen
          onBackPress={() => goBack()}
          astrologerName={astrologerPartner}
          onNavigateConsultationChat={(sessionId, devoteeName) => {
            navigate('consultation_chat', {
              role: 'astrologer',
              initialSessionId: sessionId,
              currentUserName: devoteeName || 'Priya S.',
            });
          }}
          onNavigateHomeUser={() => {
            if (isAuthenticated) {
              reset('dashboard');
            } else {
              reset('user_login');
            }
          }}
          onLogout={async () => {
            await logoutAstrologer();
            reset('astrologer_login');
          }}
          currentLanguage={selectedLanguage}
        />
      )}

      {/* ================= SHARED / CONSULTATION SCREENS ================= */}
      {screenName === 'consultation_chat' && (
        <ConsultationChatScreen
          onBackPress={() => goBack()}
          role={screenParams.role || 'user'}
          currentUserId={user?.userId || (screenParams.role === 'astrologer' ? (astrologer?._id || 'astro_partner_id') : 'user_devotee_1')}
          currentUserName={screenParams.role === 'astrologer' ? astrologerPartner : (user?.fullName || 'Devotee')}
          targetAstrologerId={screenParams.targetAstrologerId || 'astro_acharya_somesh'}
          targetAstrologerName={screenParams.targetAstrologerName || astrologerPartner}
          ratePerMin={screenParams.ratePerMin || 25}
          initialSessionId={screenParams.initialSessionId}
          currentLanguage={selectedLanguage}
        />
      )}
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
            <NavigationRoot />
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
