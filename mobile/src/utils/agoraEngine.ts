import React from 'react';
import { Linking, NativeModules, PermissionsAndroid, Platform, StyleProp, TurboModuleRegistry, View, ViewStyle } from 'react-native';

let Constants: any = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  Constants = require('expo-constants')?.default || require('expo-constants');
} catch {}

const isExpoGo =
  Constants?.appOwnership === 'expo' || Constants?.executionEnvironment === 'storeClient';

let AgoraSdk: any = null;
let ExpoCameraMod: any = null;

try {
  if (!isExpoGo) {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    ExpoCameraMod = require('expo-camera');
  }
} catch {}

function loadAgoraSdk(): any {
  if (AgoraSdk) return AgoraSdk;
  if (isExpoGo || Platform.OS === 'web') return null;

  const hasNativeAgora = Boolean(
    (TurboModuleRegistry?.get && TurboModuleRegistry.get('AgoraRtcNg')) ||
      (NativeModules as any)?.AgoraRtcNg
  );
  if (!hasNativeAgora) return null;

  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const mod = require('react-native-agora');
    if (mod?.createAgoraRtcEngine) {
      AgoraSdk = mod;
      return AgoraSdk;
    }
  } catch (err) {
    console.warn('[AgoraEngine] Failed to load react-native-agora:', err);
  }
  return null;
}

export function isAgoraAvailable(): boolean {
  return Boolean(loadAgoraSdk());
}

export interface CallPermissionResult {
  granted: boolean;
  micGranted: boolean;
  cameraGranted: boolean;
  canAskAgain: boolean;
  message?: string;
}

export async function requestCallPermissions(
  callType: 'audio' | 'video'
): Promise<CallPermissionResult> {
  if (Platform.OS === 'web') {
    return { granted: true, micGranted: true, cameraGranted: callType === 'video', canAskAgain: true };
  }

  try {
    if (Platform.OS === 'android') {
      const needed: any[] = [PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
      if (callType === 'video') {
        needed.push(PermissionsAndroid.PERMISSIONS.CAMERA);
      }

      const results = await PermissionsAndroid.requestMultiple(needed);
      const micStatus = results[PermissionsAndroid.PERMISSIONS.RECORD_AUDIO];
      const camStatus =
        callType === 'video' ? results[PermissionsAndroid.PERMISSIONS.CAMERA] : PermissionsAndroid.RESULTS.GRANTED;

      const micGranted = micStatus === PermissionsAndroid.RESULTS.GRANTED;
      const cameraGranted =
        callType !== 'video' || camStatus === PermissionsAndroid.RESULTS.GRANTED;
      const neverAskAgain =
        micStatus === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN ||
        (callType === 'video' && camStatus === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN);

      if (!micGranted || !cameraGranted) {
        const missing = !micGranted && !cameraGranted
          ? 'Microphone & Camera'
          : !micGranted
          ? 'Microphone'
          : 'Camera';
        return {
          granted: false,
          micGranted,
          cameraGranted,
          canAskAgain: !neverAskAgain,
          message: `${missing} permission is required for your ${callType} consultation.`,
        };
      }
      return { granted: true, micGranted: true, cameraGranted: true, canAskAgain: true };
    }

    // iOS / Expo native permission API
    let micGranted = false;
    let cameraGranted = callType !== 'video';
    let canAskAgain = true;

    if (ExpoCameraMod?.Camera?.requestMicrophonePermissionsAsync) {
      const micRes = await ExpoCameraMod.Camera.requestMicrophonePermissionsAsync();
      micGranted = Boolean(micRes?.granted);
      if (micRes?.canAskAgain === false) canAskAgain = false;
    } else if (ExpoCameraMod?.requestMicrophonePermissionsAsync) {
      const micRes = await ExpoCameraMod.requestMicrophonePermissionsAsync();
      micGranted = Boolean(micRes?.granted);
      if (micRes?.canAskAgain === false) canAskAgain = false;
    } else {
      micGranted = true;
    }

    if (callType === 'video') {
      if (ExpoCameraMod?.Camera?.requestCameraPermissionsAsync) {
        const camRes = await ExpoCameraMod.Camera.requestCameraPermissionsAsync();
        cameraGranted = Boolean(camRes?.granted);
        if (camRes?.canAskAgain === false) canAskAgain = false;
      } else if (ExpoCameraMod?.requestCameraPermissionsAsync) {
        const camRes = await ExpoCameraMod.requestCameraPermissionsAsync();
        cameraGranted = Boolean(camRes?.granted);
        if (camRes?.canAskAgain === false) canAskAgain = false;
      } else {
        cameraGranted = true;
      }
    }

    if (!micGranted || !cameraGranted) {
      const missing = !micGranted && !cameraGranted
        ? 'Microphone & Camera'
        : !micGranted
        ? 'Microphone'
        : 'Camera';
      return {
        granted: false,
        micGranted,
        cameraGranted,
        canAskAgain,
        message: `${missing} permission is required for your ${callType} consultation.`,
      };
    }

    return { granted: true, micGranted: true, cameraGranted: true, canAskAgain: true };
  } catch (err: any) {
    return {
      granted: false,
      micGranted: false,
      cameraGranted: false,
      canAskAgain: true,
      message: err?.message || 'Unable to verify microphone/camera permissions.',
    };
  }
}

export function openAppPermissionSettings() {
  Linking.openSettings().catch(() => {});
}

export interface AgoraSessionConfig {
  appId: string;
  channel: string;
  token: string;
  uid: number;
  callType: 'audio' | 'video';
  onJoined?: (localUid: number) => void;
  onRemoteJoined?: (remoteUid: number) => void;
  onRemoteLeft?: (remoteUid: number) => void;
  onRemoteVideoChanged?: (remoteUid: number, active: boolean) => void;
  onError?: (code: number, message: string) => void;
}

export interface AgoraSessionController {
  isNativeReady: boolean;
  setMuted: (muted: boolean) => void;
  setCameraEnabled: (enabled: boolean) => void;
  switchCamera: () => void;
  setSpeakerphone: (enabled: boolean) => void;
  ensureAudioActive?: () => void;
  destroy: () => void;
}

export function startAgoraSession(config: AgoraSessionConfig): AgoraSessionController {
  const sdk = loadAgoraSdk();
  if (!sdk || !config.appId || !config.channel) {
    return {
      isNativeReady: false,
      setMuted: () => {},
      setCameraEnabled: () => {},
      switchCamera: () => {},
      setSpeakerphone: () => {},
      ensureAudioActive: () => {},
      destroy: () => {},
    };
  }

  let engine: any = null;
  let handler: any = null;
  let destroyed = false;
  const isVideoCall = config.callType === 'video';
  let desiredMuted = false;
  let desiredSpeakerOn = isVideoCall;
  let localAudioActive = false;
  let audioSyncTimer: ReturnType<typeof setTimeout> | null = null;

  const clientRole =
    sdk.ClientRoleType?.ClientRoleBroadcaster ?? 1;
  const channelProfile =
    sdk.ChannelProfileType?.ChannelProfileCommunication ?? 0;

  // Audio-only calls require explicit post-join capture, publish, subscribe & routing enforcement.
  // Avoid calling enableAudio() inside a channel because Agora v4 warns it resets local/remote streams.
  // Video call behavior is kept strictly untouched.
  const syncAudioCallSession = () => {
    if (destroyed || !engine || isVideoCall) return;
    try {
      if (!localAudioActive && !desiredMuted) {
        engine.enableLocalAudio?.(true);
      }
      engine.muteLocalAudioStream?.(desiredMuted);
      engine.muteAllRemoteAudioStreams?.(false);
      engine.adjustRecordingSignalVolume?.(100);
      engine.adjustPlaybackSignalVolume?.(100);
      engine.updateChannelMediaOptions?.({
        clientRoleType: clientRole,
        publishMicrophoneTrack: !desiredMuted,
        publishCameraTrack: false,
        autoSubscribeAudio: true,
        autoSubscribeVideo: false,
        enableAudioRecordingOrPlayout: true,
      });
      engine.setDefaultAudioRouteToSpeakerphone?.(desiredSpeakerOn);
      engine.setEnableSpeakerphone?.(desiredSpeakerOn);
    } catch {}
  };

  try {
    engine = sdk.createAgoraRtcEngine();

    engine.initialize({
      appId: config.appId,
      channelProfile,
      ...(!isVideoCall && sdk.AudioScenarioType
        ? { audioScenario: sdk.AudioScenarioType.AudioScenarioDefault ?? 0 }
        : {}),
    });

    handler = {
      onJoinChannelSuccess: (connection: any) => {
        if (destroyed) return;
        if (!isVideoCall) {
          syncAudioCallSession();
          // Re-confirm after OS AudioManager transitions out of incoming-call ringtone focus
          if (audioSyncTimer) clearTimeout(audioSyncTimer);
          audioSyncTimer = setTimeout(() => {
            syncAudioCallSession();
          }, 300);
        }
        config.onJoined?.(Number(connection?.localUid || config.uid || 0));
      },
      onUserJoined: (_connection: any, remoteUid: number) => {
        if (destroyed) return;
        if (!isVideoCall) {
          try {
            engine?.muteRemoteAudioStream?.(remoteUid, false);
          } catch {}
          syncAudioCallSession();
        }
        config.onRemoteJoined?.(remoteUid);
      },
      onUserOffline: (_connection: any, remoteUid: number) => {
        if (destroyed) return;
        config.onRemoteLeft?.(remoteUid);
      },
      onRemoteVideoStateChanged: (
        _connection: any,
        remoteUid: number,
        state: number
      ) => {
        if (destroyed) return;
        // RemoteVideoStateStopped = 0, Starting = 1, Decoding = 2
        config.onRemoteVideoChanged?.(remoteUid, state === 1 || state === 2);
      },
      onRemoteAudioStateChanged: (
        _connection: any,
        remoteUid: number,
        state: number
      ) => {
        if (destroyed || isVideoCall) return;
        if (state === 1 || state === 2) {
          try {
            engine?.muteRemoteAudioStream?.(remoteUid, false);
            engine?.setEnableSpeakerphone?.(desiredSpeakerOn);
          } catch {}
        }
      },
      onLocalAudioStateChanged: (
        _connection: any,
        state: number
      ) => {
        if (destroyed || isVideoCall) return;
        // Recording = 1, Encoding = 2, Failed = 3
        localAudioActive = state === 1 || state === 2;
        if (state === 3 && !desiredMuted) {
          try {
            engine?.enableLocalAudio?.(true);
            engine?.muteLocalAudioStream?.(false);
          } catch {}
        }
      },
      onError: (err: number, msg: string) => {
        if (destroyed) return;
        config.onError?.(err, msg);
      },
    };

    engine.registerEventHandler(handler);

    if (isVideoCall) {
      engine.enableAudio();
      engine.setDefaultAudioRouteToSpeakerphone?.(true);
      engine.setEnableSpeakerphone?.(true);
      engine.enableVideo();
      engine.enableLocalVideo(true);
      engine.startPreview();

      engine.joinChannel(config.token || '', config.channel, config.uid || 0, {
        clientRoleType: clientRole,
        publishMicrophoneTrack: true,
        publishCameraTrack: true,
        autoSubscribeAudio: true,
        autoSubscribeVideo: true,
      });
    } else {
      // Do NOT call disableVideo() here — it resets the entire engine in Agora v4.x
      // right before joinChannel(), which breaks audio capture/routing. Video is off by default.
      engine.setChannelProfile?.(channelProfile);
      engine.setClientRole?.(clientRole);
      engine.enableAudio();
      engine.setAudioProfile?.(
        sdk.AudioProfileType?.AudioProfileSpeechStandard ?? 1,
        sdk.AudioScenarioType?.AudioScenarioDefault ?? 0
      );
      engine.setAudioScenario?.(sdk.AudioScenarioType?.AudioScenarioDefault ?? 0);
      engine.enableLocalAudio?.(true);
      engine.muteLocalAudioStream?.(false);
      engine.muteAllRemoteAudioStreams?.(false);
      engine.adjustRecordingSignalVolume?.(100);
      engine.adjustPlaybackSignalVolume?.(100);
      engine.enableAudioVolumeIndication?.(300, 3, true);
      engine.setDefaultAudioRouteToSpeakerphone?.(desiredSpeakerOn);

      engine.joinChannel(config.token || '', config.channel, config.uid || 0, {
        channelProfile,
        clientRoleType: clientRole,
        publishMicrophoneTrack: true,
        publishCameraTrack: false,
        autoSubscribeAudio: true,
        autoSubscribeVideo: false,
        enableAudioRecordingOrPlayout: true,
      });
    }
  } catch (err: any) {
    console.warn('[AgoraEngine] Engine start failed:', err?.message);
    return {
      isNativeReady: false,
      setMuted: () => {},
      setCameraEnabled: () => {},
      switchCamera: () => {},
      setSpeakerphone: () => {},
      ensureAudioActive: () => {},
      destroy: () => {},
    };
  }

  return {
    isNativeReady: true,
    setMuted: (muted: boolean) => {
      desiredMuted = muted;
      if (destroyed || !engine) return;
      try {
        if (!isVideoCall) {
          if (!muted) {
            engine.enableLocalAudio?.(true);
          }
          engine.muteLocalAudioStream?.(muted);
          engine.updateChannelMediaOptions?.({
            publishMicrophoneTrack: !muted,
          });
        } else {
          engine.muteLocalAudioStream(muted);
        }
      } catch {}
    },
    setCameraEnabled: (enabled: boolean) => {
      if (destroyed || !engine) return;
      try {
        engine.enableLocalVideo(enabled);
        engine.muteLocalVideoStream(!enabled);
        if (enabled) {
          engine.startPreview();
        } else {
          engine.stopPreview();
        }
      } catch {}
    },
    switchCamera: () => {
      if (destroyed || !engine) return;
      try {
        engine.switchCamera();
      } catch {}
    },
    setSpeakerphone: (enabled: boolean) => {
      desiredSpeakerOn = enabled;
      if (destroyed || !engine) return;
      try {
        if (!isVideoCall) {
          engine.setDefaultAudioRouteToSpeakerphone?.(enabled);
        }
        engine.setEnableSpeakerphone(enabled);
      } catch {}
    },
    ensureAudioActive: () => {
      syncAudioCallSession();
    },
    destroy: () => {
      if (destroyed) return;
      destroyed = true;
      if (audioSyncTimer) {
        clearTimeout(audioSyncTimer);
        audioSyncTimer = null;
      }
      try {
        if (engine) {
          if (handler && engine.unregisterEventHandler) {
            engine.unregisterEventHandler(handler);
          }
          if (isVideoCall) {
            engine.stopPreview?.();
          }
          engine.leaveChannel?.();
          engine.release?.();
        }
      } catch {}
      engine = null;
      handler = null;
    },
  };
}

export const AgoraVideoSurface = React.memo(
  function AgoraVideoSurface({
    uid,
    style,
    zOrderMediaOverlay = false,
    zOrderOnTop = false,
    useTexture = false,
  }: {
    uid: number;
    style?: StyleProp<ViewStyle>;
    zOrderMediaOverlay?: boolean;
    zOrderOnTop?: boolean;
    useTexture?: boolean;
  }) {
    const sdk = loadAgoraSdk();
    const renderMode = sdk?.RenderModeType?.RenderModeHidden ?? 1;

    // On Android, RtcTextureView draws inside the React View layer above any background
    // RtcSurfaceView hole-punch, preventing PiP self-camera views from vanishing when remote video appears.
    if (Platform.OS === 'android' && useTexture && sdk?.RtcTextureView) {
      return React.createElement(sdk.RtcTextureView, {
        canvas: { uid, renderMode },
        style,
      });
    }

    const RtcSurfaceView = sdk?.RtcSurfaceView;
    if (!RtcSurfaceView) {
      return React.createElement(View, { style });
    }
    return React.createElement(RtcSurfaceView, {
      canvas: { uid, renderMode },
      zOrderMediaOverlay,
      zOrderOnTop,
      style,
    });
  },
  (prev, next) =>
    prev.uid === next.uid &&
    prev.useTexture === next.useTexture &&
    prev.zOrderMediaOverlay === next.zOrderMediaOverlay &&
    prev.zOrderOnTop === next.zOrderOnTop &&
    prev.style === next.style
);
