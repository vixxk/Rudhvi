import { requireOptionalNativeModule } from 'expo';
import { Linking, PermissionsAndroid, Platform } from 'react-native';

/**
 * Safe Native Speech Recognition Bridge
 *
 * Safely resolves 'ExpoSpeechRecognition' without throwing in Expo Go or Web.
 * Provides clean permission checks, Android recognition service fallback discovery,
 * and state guards so rapid restarts/aborts never lock up SpeechRecognizer.
 */
export const NativeSpeechModule: any = (() => {
  try {
    if (Platform.OS === 'web') return null;
    return requireOptionalNativeModule('ExpoSpeechRecognition');
  } catch {
    return null;
  }
})();

export interface SpeechPermissionResult {
  granted: boolean;
  canAskAgain: boolean;
}

export interface SpeechStartCandidate {
  lang: string;
  androidRecognitionServicePackage?: string;
}

export const isNativeSpeechSupported = (): boolean => {
  return Boolean(NativeSpeechModule && typeof NativeSpeechModule.start === 'function');
};

export const isNativeRecognitionAvailable = (): boolean => {
  if (!isNativeSpeechSupported()) return false;
  if (typeof NativeSpeechModule.isRecognitionAvailable === 'function') {
    try {
      return Boolean(NativeSpeechModule.isRecognitionAvailable());
    } catch {
      return true;
    }
  }
  return true;
};

export async function getNativeSpeechState(): Promise<
  'inactive' | 'starting' | 'recognizing' | 'stopping'
> {
  if (typeof NativeSpeechModule?.getStateAsync === 'function') {
    try {
      const state = await NativeSpeechModule.getStateAsync();
      if (
        state === 'inactive' ||
        state === 'starting' ||
        state === 'recognizing' ||
        state === 'stopping'
      ) {
        return state;
      }
    } catch {}
  }
  return 'inactive';
}

export async function requestSpeechPermissions(): Promise<SpeechPermissionResult> {
  try {
    if (typeof NativeSpeechModule?.getPermissionsAsync === 'function') {
      const existing = await NativeSpeechModule.getPermissionsAsync();
      if (existing?.granted) {
        return { granted: true, canAskAgain: true };
      }
    }

    if (typeof NativeSpeechModule?.requestPermissionsAsync === 'function') {
      const res = await NativeSpeechModule.requestPermissionsAsync();
      if (res?.granted) {
        return { granted: true, canAskAgain: true };
      }

      if (Platform.OS === 'android') {
        const alreadyGranted = await PermissionsAndroid.check(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
        ).catch(() => false);
        if (alreadyGranted) {
          return { granted: true, canAskAgain: true };
        }
        const fallbackStatus = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
        ).catch(() => PermissionsAndroid.RESULTS.DENIED);
        return {
          granted: fallbackStatus === PermissionsAndroid.RESULTS.GRANTED,
          canAskAgain: fallbackStatus !== PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN,
        };
      }

      return {
        granted: false,
        canAskAgain: res?.canAskAgain !== false,
      };
    }

    if (Platform.OS === 'android') {
      const status = await PermissionsAndroid.request(
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO
      );
      return {
        granted: status === PermissionsAndroid.RESULTS.GRANTED,
        canAskAgain: status !== PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN,
      };
    }

    return { granted: true, canAskAgain: true };
  } catch (err) {
    console.warn('Speech permission check failed:', err);
    return { granted: false, canAskAgain: true };
  }
}

export function openSpeechPermissionSettings(): void {
  Linking.openSettings().catch(() => {});
}

export function getRecognitionCandidates(preferredLang: string): SpeechStartCandidate[] {
  const cleanLang = preferredLang || 'en-IN';

  if (Platform.OS !== 'android') {
    const candidates: SpeechStartCandidate[] = [{ lang: cleanLang }];
    if (cleanLang !== 'en-US') {
      candidates.push({ lang: 'en-US' });
    }
    return candidates;
  }

  let defaultPkg = '';
  let services: string[] = [];

  try {
    defaultPkg = String(NativeSpeechModule?.getDefaultRecognitionService?.()?.packageName || '');
  } catch {}

  try {
    const rawServices = NativeSpeechModule?.getSpeechRecognitionServices?.();
    if (Array.isArray(rawServices)) {
      services = rawServices.filter((s): s is string => typeof s === 'string' && s.length > 0);
    }
  } catch {}

  const candidates: SpeechStartCandidate[] = [];
  const pushUnique = (lang: string, pkg?: string) => {
    const keyPkg = pkg || '';
    if (!candidates.some((c) => c.lang === lang && (c.androidRecognitionServicePackage || '') === keyPkg)) {
      candidates.push({
        lang,
        ...(pkg ? { androidRecognitionServicePackage: pkg } : {}),
      });
    }
  };

  const hasGoogleTts = services.includes('com.google.android.tts');
  const hasGoogleApp = services.includes('com.google.android.googlequicksearchbox');
  const isDefaultGoogle =
    defaultPkg.startsWith('com.google.') || defaultPkg.length === 0;

  if (isDefaultGoogle) {
    pushUnique(cleanLang, undefined);
  } else {
    // Non-Google OEM assistants on some Android devices reject 3rd-party SpeechRecognizer calls;
    // prefer Google RecognitionService when available while keeping system default as fallback.
    if (hasGoogleTts) {
      pushUnique(cleanLang, 'com.google.android.tts');
    } else if (hasGoogleApp) {
      pushUnique(cleanLang, 'com.google.android.googlequicksearchbox');
    }
    pushUnique(cleanLang, undefined);
  }

  if (hasGoogleApp) {
    pushUnique(cleanLang, 'com.google.android.googlequicksearchbox');
  }
  if (hasGoogleTts) {
    pushUnique(cleanLang, 'com.google.android.tts');
  }

  if (cleanLang !== 'en-US') {
    pushUnique('en-US', hasGoogleTts ? 'com.google.android.tts' : undefined);
  }

  return candidates.slice(0, 4);
}

export function startNativeSpeech(options: {
  lang: string;
  interimResults?: boolean;
  continuous?: boolean;
  androidRecognitionServicePackage?: string;
}): boolean {
  if (!NativeSpeechModule?.start) return false;
  try {
    NativeSpeechModule.start({
      lang: options.lang,
      interimResults: options.interimResults ?? true,
      continuous: options.continuous ?? false,
      maxAlternatives: 3,
      ...(Platform.OS === 'android' && options.androidRecognitionServicePackage
        ? { androidRecognitionServicePackage: options.androidRecognitionServicePackage }
        : {}),
    });
    return true;
  } catch (err) {
    console.warn('NativeSpeechModule.start error:', err);
    return false;
  }
}

export function stopNativeSpeech(): void {
  if (NativeSpeechModule?.stop) {
    try {
      NativeSpeechModule.stop();
    } catch {}
  }
}

export function abortNativeSpeech(): void {
  if (NativeSpeechModule?.abort) {
    try {
      NativeSpeechModule.abort();
    } catch {}
  }
}

export async function ensureNativeSpeechInactive(): Promise<void> {
  const state = await getNativeSpeechState();
  if (state !== 'inactive') {
    abortNativeSpeech();
    await new Promise<void>((resolve) => setTimeout(resolve, 180));
  }
}

export function subscribeSpeechEvents(callbacks: {
  onStart?: () => void;
  onResult?: (result: { transcript: string; isFinal: boolean }) => void;
  onNoMatch?: () => void;
  onEnd?: () => void;
  onError?: (error: any) => void;
}): () => void {
  if (!NativeSpeechModule || typeof NativeSpeechModule.addListener !== 'function') {
    return () => {};
  }

  const subs: any[] = [];
  try {
    if (callbacks.onStart) {
      subs.push(NativeSpeechModule.addListener('start', callbacks.onStart));
    }
    if (callbacks.onResult) {
      subs.push(
        NativeSpeechModule.addListener('result', (ev: any) => {
          const transcript = ev?.results?.[0]?.transcript || '';
          callbacks.onResult?.({
            transcript,
            isFinal: Boolean(ev?.isFinal),
          });
        })
      );
    }
    if (callbacks.onNoMatch) {
      subs.push(NativeSpeechModule.addListener('nomatch', callbacks.onNoMatch));
    }
    if (callbacks.onEnd) {
      subs.push(NativeSpeechModule.addListener('end', callbacks.onEnd));
    }
    if (callbacks.onError) {
      subs.push(NativeSpeechModule.addListener('error', callbacks.onError));
    }
  } catch (err) {
    console.warn('Error subscribing to native speech events:', err);
  }

  return () => {
    subs.forEach((sub) => {
      try {
        sub?.remove?.();
      } catch {}
    });
  };
}
