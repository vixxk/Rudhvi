import { NativeModules, NativeEventEmitter, Platform } from 'react-native';

const { IncomingCallModule } = NativeModules as {
  IncomingCallModule?: {
    saveCredentials?: (apiUrl: string, token: string) => void;
    stopIncomingCall?: () => void;
    dismissCard?: () => void;
    showIncomingCall?: (payload: Record<string, string>) => void;
    getPendingCallAction?: () => Promise<PendingCallAction | null>;
    hasOverlayPermission?: () => Promise<boolean>;
    requestOverlayPermission?: () => void;
    startCallService?: (callerName: string, callType: string) => void;
    stopCallService?: () => void;
  };
};

export interface PendingCallAction {
  action: 'accept' | 'decline' | 'open';
  callId: string;
  sessionId?: string;
  callerId?: string;
  callerName?: string;
  callerPhoto?: string;
  callType?: 'audio' | 'video';
  ratePerMin?: number;
  agoraAppId?: string;
  agoraToken?: string;
  agoraChannel?: string;
}

const emitter =
  Platform.OS === 'android' && IncomingCallModule
    ? new NativeEventEmitter(IncomingCallModule as any)
    : null;

export const incomingCallNative = {
  isAvailable: Platform.OS === 'android' && Boolean(IncomingCallModule),

  saveCredentials: (apiUrl: string, token: string) => {
    if (Platform.OS !== 'android' || !IncomingCallModule?.saveCredentials) return;
    if (apiUrl) {
      IncomingCallModule.saveCredentials(apiUrl, token || '');
    }
  },

  stopIncomingCall: () => {
    if (Platform.OS !== 'android' || !IncomingCallModule?.stopIncomingCall) return;
    IncomingCallModule.stopIncomingCall();
  },

  dismissCard: () => {
    if (Platform.OS !== 'android' || !IncomingCallModule?.dismissCard) return;
    IncomingCallModule.dismissCard();
  },

  showIncomingCall: (payload: Record<string, any> = {}) => {
    if (Platform.OS !== 'android' || !IncomingCallModule?.showIncomingCall) return;
    const stringified: Record<string, string> = {};
    for (const [k, v] of Object.entries(payload)) {
      if (v !== undefined && v !== null) {
        stringified[k] = typeof v === 'string' ? v : String(v);
      }
    }
    IncomingCallModule.showIncomingCall(stringified);
  },

  getPendingCallAction: async (): Promise<PendingCallAction | null> => {
    if (Platform.OS !== 'android' || !IncomingCallModule?.getPendingCallAction) {
      return null;
    }
    try {
      return await IncomingCallModule.getPendingCallAction();
    } catch {
      return null;
    }
  },

  hasOverlayPermission: async (): Promise<boolean> => {
    if (Platform.OS !== 'android' || !IncomingCallModule?.hasOverlayPermission) {
      return true;
    }
    try {
      return await IncomingCallModule.hasOverlayPermission();
    } catch {
      return true;
    }
  },

  requestOverlayPermission: () => {
    if (Platform.OS !== 'android' || !IncomingCallModule?.requestOverlayPermission) return;
    IncomingCallModule.requestOverlayPermission();
  },

  startCallService: (callerName: string, callType: 'audio' | 'video' = 'audio') => {
    if (Platform.OS !== 'android' || !IncomingCallModule?.startCallService) return;
    try {
      IncomingCallModule.startCallService(callerName || 'Ongoing Call', callType);
    } catch {}
  },

  stopCallService: () => {
    if (Platform.OS !== 'android' || !IncomingCallModule?.stopCallService) return;
    try {
      IncomingCallModule.stopCallService();
    } catch {}
  },

  onIncomingCallAction: (callback: (payload: PendingCallAction) => void) => {
    if (!emitter || typeof callback !== 'function') {
      return () => {};
    }
    const sub = emitter.addListener('IncomingCallAction', callback);
    return () => sub.remove();
  },
};

export default incomingCallNative;

