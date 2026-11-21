import { requireOptionalNativeModule } from 'expo';
import { Platform } from 'react-native';

/**
 * Safe Native Speech Recognition Bridge
 * 
 * Safely resolves 'ExpoSpeechRecognition' without throwing in Expo Go or Web.
 * When built as a standalone APK / iOS IPA or with Expo Dev Client, the native
 * binary contains ExpoSpeechRecognition and this bridge activates full device STT.
 */
export const NativeSpeechModule: any = (() => {
  try {
    if (Platform.OS === 'web') return null;
    return requireOptionalNativeModule('ExpoSpeechRecognition');
  } catch (err) {
    return null;
  }
})();

export const isNativeSpeechSupported = (): boolean => {
  return Boolean(NativeSpeechModule && typeof NativeSpeechModule.start === 'function');
};

export async function requestSpeechPermissions(): Promise<boolean> {
  if (NativeSpeechModule?.requestPermissionsAsync) {
    try {
      const res = await NativeSpeechModule.requestPermissionsAsync();
      return Boolean(res?.granted);
    } catch (err) {
      console.warn('Native speech requestPermissionsAsync error:', err);
      return false;
    }
  }
  return true;
}

export function startNativeSpeech(options: {
  lang: string;
  interimResults?: boolean;
  continuous?: boolean;
}): void {
  if (NativeSpeechModule?.start) {
    try {
      NativeSpeechModule.start({
        lang: options.lang,
        interimResults: options.interimResults ?? true,
        continuous: options.continuous ?? false,
        maxAlternatives: 1,
      });
    } catch (err) {
      console.warn('NativeSpeechModule.start error:', err);
    }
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

export function subscribeSpeechEvents(callbacks: {
  onStart?: () => void;
  onResult?: (result: { transcript: string; isFinal: boolean }) => void;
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

