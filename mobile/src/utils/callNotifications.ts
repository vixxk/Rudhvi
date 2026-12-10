import { AppState, NativeModules, Platform, TurboModuleRegistry } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import incomingCallNative, { PendingCallAction } from './incomingCall';
import {
  getActiveIncomingCallApi,
  IncomingCallPayload,
  registerCallPushTokenApi,
} from '../api/apiClient';
import { API_BASE_URL, EAS_PROJECT_ID, ONESIGNAL_APP_ID } from '../config/env';

let Constants: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Constants = require('expo-constants')?.default || require('expo-constants');
} catch {}

const isExpoGo =
  Constants?.appOwnership === 'expo' || Constants?.executionEnvironment === 'storeClient';

// --- 1. OneSignal Configuration & Safe Dynamic Loader (Mingo pattern) ---
let OneSignal: any = null;
let LogLevel: any = null;
let isClickListenerRegistered = false;
let isForegroundListenerRegistered = false;
let isOneSignalInitialized = false;

export interface ActiveChatSessionInfo {
  sessionId: string;
  partnerId?: string;
  role?: 'user' | 'astrologer';
}

let currentActiveChatSession: ActiveChatSessionInfo | null = null;

export function setActiveChatSession(info: ActiveChatSessionInfo | null) {
  if (!info || !info.sessionId) {
    currentActiveChatSession = null;
    return;
  }
  currentActiveChatSession = {
    sessionId: String(info.sessionId).trim(),
    partnerId: info.partnerId ? String(info.partnerId).trim() : undefined,
    role: info.role,
  };
}

export function isSpecificChatCurrentlyOpen(sessionId?: unknown, senderId?: unknown): boolean {
  if (AppState.currentState !== 'active' || !currentActiveChatSession) return false;
  const targetSession = sessionId ? String(sessionId).trim() : '';
  if (targetSession && currentActiveChatSession.sessionId === targetSession) {
    return true;
  }
  const targetSender = senderId ? String(senderId).trim().toLowerCase() : '';
  const openPartner = currentActiveChatSession.partnerId
    ? String(currentActiveChatSession.partnerId).trim().toLowerCase()
    : '';
  return Boolean(targetSender && openPartner && targetSender === openPartner);
}

const hasOneSignalNativeModule =
  !isExpoGo &&
  Boolean(
    (TurboModuleRegistry?.get && TurboModuleRegistry.get('OneSignal')) ||
      (NativeModules as any)?.OneSignal ||
      (NativeModules as any)?.RNOneSignal
  );

if (hasOneSignalNativeModule) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const OneSignalModule = require('react-native-onesignal');
    if (OneSignalModule) {
      OneSignal = OneSignalModule.OneSignal;
      LogLevel = OneSignalModule.LogLevel;
    }
  } catch (err: any) {
    console.log('[OneSignal] Native module unavailable, bypassing:', err?.message);
  }
}

// --- 2. Expo Notifications Safe Dynamic Loader (Mingo pattern) ---
let Notifications: any = {
  setNotificationHandler: () => {},
  AndroidImportance: { MAX: 4 },
  setNotificationChannelAsync: async () => {},
  getPermissionsAsync: async () => ({ status: 'granted', granted: true }),
  requestPermissionsAsync: async () => ({ status: 'granted', granted: true }),
  getExpoPushTokenAsync: async () => ({ data: null }),
  getLastNotificationResponseAsync: async () => null,
  addNotificationReceivedListener: () => ({ remove: () => {} }),
  addNotificationResponseReceivedListener: () => ({ remove: () => {} }),
};

if (!isExpoGo) {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const RealNotifications = require('expo-notifications');
    if (RealNotifications) {
      Notifications = RealNotifications;
    }
  } catch {}
}

let handlerConfigured = false;
export function configureForegroundNotificationHandler() {
  if (handlerConfigured) return;
  handlerConfigured = true;

  try {
    Notifications.setNotificationHandler({
      handleNotification: async (notification: any) => {
        const data = notification?.request?.content?.data || {};
        const isIncomingCallPush = data?.type === 'incoming_call';
        const isCancelledPush = data?.type === 'call_cancelled' && data?.isMissed !== 'true';
        const isCallPush = isIncomingCallPush || isCancelledPush;
        const appActive = AppState.currentState === 'active';
        const isChatMsgForOpenScreen =
          (data?.type === 'new_message' || data?.type === 'chat_message') &&
          isSpecificChatCurrentlyOpen(data?.sessionId || data?.consultationId, data?.senderId);

        // Suppress plain Expo banner when in foreground or handled by native full-screen card or already inside that specific chat
        const nativeHandlesCall = isCallPush && !appActive && incomingCallNative.isAvailable;
        const suppress = isChatMsgForOpenScreen || (isCallPush && (!appActive ? nativeHandlesCall : true));

        return {
          shouldShowAlert: !suppress,
          shouldShowBanner: !suppress,
          shouldShowList: !suppress,
          shouldPlaySound: !suppress,
          shouldSetBadge: !isCallPush && !isChatMsgForOpenScreen,
        };
      },
    });
  } catch {}
}

export interface OneSignalCallbacks {
  onIncomingCallAction?: (action: PendingCallAction) => void;
  onNavigateNotification?: (data: Record<string, any>) => void;
}

let latestOneSignalCallbacks: OneSignalCallbacks = {};
const handledPushResponseIds = new Set<string>();

export async function initializeOneSignal(
  userId: string,
  role: 'user' | 'astrologer',
  callbacks?: OneSignalCallbacks
) {
  latestOneSignalCallbacks = callbacks || {};
  if (!OneSignal) return;
  if (!ONESIGNAL_APP_ID || ONESIGNAL_APP_ID.startsWith('placeholder')) return;
  if (!userId) return;

  try {
    if (LogLevel) {
      OneSignal.Debug.setLogLevel(LogLevel.Verbose);
    }
    OneSignal.initialize(ONESIGNAL_APP_ID);
    isOneSignalInitialized = true;

    await OneSignal.Notifications.requestPermission(true);
    OneSignal.login(String(userId));
    OneSignal.User.addTag('role', role.toUpperCase());

    if (!isForegroundListenerRegistered) {
      OneSignal.Notifications.addEventListener('foregroundWillDisplay', (event: any) => {
        try {
          const data = event?.notification?.additionalData || {};
          if (
            (data?.type === 'new_message' || data?.type === 'chat_message') &&
            isSpecificChatCurrentlyOpen(data?.sessionId || data?.consultationId, data?.senderId)
          ) {
            event?.preventDefault?.();
            return;
          }
          if (data?.type === 'incoming_call' && latestOneSignalCallbacks?.onIncomingCallAction) {
            event?.preventDefault?.();
            latestOneSignalCallbacks.onIncomingCallAction({
              action: 'show',
              callId: String(data.callId || data.sessionId || ''),
              sessionId: String(data.sessionId || data.callId || ''),
              callerId: data.callerId ? String(data.callerId) : undefined,
              callerName: data.callerName ? String(data.callerName) : undefined,
              callerPhoto: data.callerPhoto ? String(data.callerPhoto) : undefined,
              callType: data.callType === 'video' ? 'video' : 'audio',
              ratePerMin: data.ratePerMin ? Number(data.ratePerMin) : undefined,
              agoraAppId: data.agoraAppId ? String(data.agoraAppId) : undefined,
              agoraChannel: data.agoraChannel ? String(data.agoraChannel) : undefined,
              agoraToken: data.agoraToken ? String(data.agoraToken) : undefined,
              agoraUid: data.agoraUid ? Number(data.agoraUid) : undefined,
            });
          } else if (
            (data?.type === 'call_cancelled' || data?.type === 'call_ended') &&
            latestOneSignalCallbacks?.onIncomingCallAction
          ) {
            event?.preventDefault?.();
            latestOneSignalCallbacks.onIncomingCallAction({
              action: 'cancel',
              callId: String(data.callId || data.sessionId || ''),
              sessionId: String(data.sessionId || data.callId || ''),
            });
          }
        } catch {}
      });
      isForegroundListenerRegistered = true;
    }

    if (!isClickListenerRegistered) {
      OneSignal.Notifications.addEventListener('click', (event: any) => {
        try {
          const data = event?.notification?.additionalData || {};
          const actionId = event?.result?.actionId || event?.action?.actionId;

          if (data?.type === 'incoming_call' && latestOneSignalCallbacks?.onIncomingCallAction) {
            const mappedAction: 'accept' | 'decline' | 'open' =
              actionId === 'accept' ? 'accept' : actionId === 'decline' ? 'decline' : 'open';

            latestOneSignalCallbacks.onIncomingCallAction({
              action: mappedAction,
              callId: String(data.callId || data.sessionId || ''),
              sessionId: String(data.sessionId || data.callId || ''),
              callerId: data.callerId ? String(data.callerId) : undefined,
              callerName: data.callerName ? String(data.callerName) : undefined,
              callerPhoto: data.callerPhoto ? String(data.callerPhoto) : undefined,
              callType: data.callType === 'video' ? 'video' : 'audio',
              ratePerMin: data.ratePerMin ? Number(data.ratePerMin) : undefined,
              agoraAppId: data.agoraAppId ? String(data.agoraAppId) : undefined,
              agoraChannel: data.agoraChannel ? String(data.agoraChannel) : undefined,
              agoraToken: data.agoraToken ? String(data.agoraToken) : undefined,
              agoraUid: data.agoraUid ? Number(data.agoraUid) : undefined,
            });
          } else if (latestOneSignalCallbacks?.onNavigateNotification) {
            latestOneSignalCallbacks.onNavigateNotification(data);
          }
        } catch {}
      });
      isClickListenerRegistered = true;
    }
  } catch (err: any) {
    console.warn('[OneSignal] Initialization failed:', err?.message);
  }
}

export function subscribeToPushNotificationClicks(
  onNavigateNotification: (data: Record<string, any>) => void,
  onIncomingCallAction?: (action: PendingCallAction) => void
): () => void {
  const handleResponse = (response: any) => {
    try {
      const reqId = String(response?.notification?.request?.identifier || '');
      if (reqId && handledPushResponseIds.has(reqId)) return;
      if (reqId) handledPushResponseIds.add(reqId);

      const data = response?.notification?.request?.content?.data || {};
      if (data?.type === 'incoming_call' && onIncomingCallAction) {
        onIncomingCallAction({
          action: 'open',
          callId: String(data.callId || data.sessionId || ''),
          sessionId: String(data.sessionId || data.callId || ''),
          callerId: data.callerId ? String(data.callerId) : undefined,
          callerName: data.callerName ? String(data.callerName) : undefined,
          callerPhoto: data.callerPhoto ? String(data.callerPhoto) : undefined,
          callType: data.callType === 'video' ? 'video' : 'audio',
          ratePerMin: data.ratePerMin ? Number(data.ratePerMin) : undefined,
          agoraAppId: data.agoraAppId ? String(data.agoraAppId) : undefined,
          agoraChannel: data.agoraChannel ? String(data.agoraChannel) : undefined,
          agoraToken: data.agoraToken ? String(data.agoraToken) : undefined,
          agoraUid: data.agoraUid ? Number(data.agoraUid) : undefined,
        });
        return;
      }
      if (data && Object.keys(data).length > 0) {
        onNavigateNotification(data);
      }
    } catch {}
  };

  try {
    Notifications.getLastNotificationResponseAsync?.()
      .then((res: any) => {
        if (res) handleResponse(res);
      })
      .catch(() => {});
  } catch {}

  let sub: { remove?: () => void } = {};
  try {
    sub = Notifications.addNotificationResponseReceivedListener(handleResponse);
  } catch {}

  return () => {
    try {
      sub?.remove?.();
    } catch {}
  };
}

export function logoutOneSignal() {
  if (!OneSignal || !isOneSignalInitialized) return;
  try {
    OneSignal.logout();
    isOneSignalInitialized = false;
  } catch {}
}

export async function registerForPushNotificationsAsync(): Promise<string | null> {
  if (Platform.OS === 'web') return null;

  if (Platform.OS === 'android') {
    try {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#800000',
      });
      await Notifications.setNotificationChannelAsync('incoming_calls', {
        name: 'Incoming Consultations',
        importance: Notifications.AndroidImportance.MAX,
        vibrationPattern: [0, 500, 300, 500],
        lightColor: '#D99426',
      });
    } catch {}
  }

  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') return null;

    const projectId =
      EAS_PROJECT_ID || (Constants?.expoConfig as any)?.extra?.eas?.projectId || undefined;

    const tokenRes = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined
    );
    const token: string | null = tokenRes?.data || null;

    if (!token || token === 'expo-go-mock-token' || (!token.startsWith('ExponentPushToken') && token.length < 20)) {
      return null;
    }

    await AsyncStorage.setItem('rudhvi_expo_push_token', token);
    return token;
  } catch {
    return null;
  }
}

export async function syncNativeCallCredentials(authToken?: string | null) {
  try {
    const token = authToken || (await AsyncStorage.getItem('userToken')) || '';
    const baseRoot = API_BASE_URL.replace(/\/+$/, '');
    incomingCallNative.saveCredentials(baseRoot, token);
  } catch {}
}

export async function registerPushTokenIfPossible(
  recipientId: string,
  role: 'user' | 'astrologer'
) {
  if (!recipientId || Platform.OS === 'web') return;
  try {
    const freshToken = await registerForPushNotificationsAsync();
    const storedToken = freshToken || (await AsyncStorage.getItem('rudhvi_expo_push_token'));
    if (storedToken) {
      await registerCallPushTokenApi({
        recipientId,
        role,
        pushToken: storedToken,
      });
    }
  } catch {}
}

export async function checkPendingNativeCallAction(): Promise<PendingCallAction | null> {
  try {
    return await incomingCallNative.getPendingCallAction();
  } catch {
    return null;
  }
}

export async function checkActiveIncomingCallForAstrologer(
  astrologerId: string,
  astrologerName?: string
): Promise<IncomingCallPayload | null> {
  if (!astrologerId && !astrologerName) return null;
  try {
    const res = await getActiveIncomingCallApi(astrologerId, astrologerName);
    if (res?.success && res?.data?.call) {
      return res.data.call;
    }
  } catch {}
  return null;
}

export function dismissNativeIncomingCall() {
  incomingCallNative.stopIncomingCall();
  incomingCallNative.dismissCard();
}
