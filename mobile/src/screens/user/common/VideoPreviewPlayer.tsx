import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Modal,
  View,
  Text,
  StatusBar,
  TouchableOpacity,
  Pressable,
  PanResponder,
  ActivityIndicator,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useEventListener } from 'expo';
import { VideoView, useVideoPlayer, VideoPlayerStatus, VideoContentFit, VideoSource } from 'expo-video';
import { File, Paths } from 'expo-file-system';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { API_BASE_URL } from '../../../config/env';
import { useResponsive } from '../../../theme/useResponsive';
import { getRevisionTranslation } from '../../../i18n/revisionTranslations';
import {
  formatVideoTime,
  clampSeekTarget,
  computeSkipTarget,
  computeTimelineRatio,
  hashMediaKey,
  buildSeekableStreamUrl,
} from '../../../utils/videoPlayerUtils';
import {
  getBestPlayableVideoUri,
  getCachedVideoUriSync,
  prefetchVideoToCache,
} from '../../../utils/videoCache';

export function toFastVideoSource(sourceUri: string): VideoSource {
  // Use clean progressive URI string without Media3 SimpleCache lock contention
  // so inline preview and fullscreen players never deadlock on overlapping byte spans.
  return String(sourceUri || '').trim();
}

function ensureAudioConfiguration(
  player: ReturnType<typeof useVideoPlayer>,
  isMuted: boolean
): void {
  try {
    player.volume = 1.0;
    player.muted = Boolean(isMuted);
    player.audioMixingMode = isMuted ? 'mixWithOthers' : 'doNotMix';
    if (!isMuted && !player.audioTrack && Array.isArray(player.availableAudioTracks) && player.availableAudioTracks.length > 0) {
      const preferred =
        player.availableAudioTracks.find((t) => t.isDefault) || player.availableAudioTracks[0];
      if (preferred) {
        player.audioTrack = preferred;
      }
    }
  } catch {
    // Ignore audio property updates on unready/released native player
  }
}

export interface PoojaVideoPlayerProps {
  uri: string;
  style?: StyleProp<ViewStyle>;
  autoPlay?: boolean;
  initialMuted?: boolean;
  initialTime?: number;
  currentLanguage?: string;
}

type FallbackStage = 'direct' | 'stream_proxy' | 'local_file' | 'exhausted';

export const PoojaVideoPlayer: React.FC<PoojaVideoPlayerProps> = ({
  uri,
  style,
  autoPlay = true,
  initialMuted = false,
  initialTime = 0,
  currentLanguage = 'English',
}) => {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const rev = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);
  const initialResolvedUri = useMemo(() => getBestPlayableVideoUri(uri) || uri, [uri]);

  const player = useVideoPlayer(
    toFastVideoSource(initialResolvedUri),
    (p) => {
      p.loop = false;
      p.volume = 1.0;
      p.muted = Boolean(initialMuted);
      p.audioMixingMode = initialMuted ? 'mixWithOthers' : 'doNotMix';
      p.timeUpdateEventInterval = 0.25;
      try {
        p.bufferOptions = {
          minBufferForPlayback: 0.5,
          preferredForwardBufferDuration: 15,
          prioritizeTimeOverSizeThreshold: true,
          waitsToMinimizeStalling: false,
        };
      } catch {
        // Platform default buffer options fallback
      }
      try {
        p.seekTolerance = { toleranceBefore: 0.5, toleranceAfter: 0.5 };
      } catch {
        // Ignore seekTolerance on unsupported platforms
      }
      if (autoPlay) p.play();
    },
    {
      seekBackwardIncrement: 10,
      seekForwardIncrement: 10,
    }
  );

  const [status, setStatus] = useState<VideoPlayerStatus>(player.status || 'loading');
  const [isPlaying, setIsPlaying] = useState<boolean>(Boolean(player.playing));
  const [muted, setMuted] = useState<boolean>(Boolean(initialMuted));
  const [contentFit, setContentFit] = useState<VideoContentFit>('contain');
  const [currentTime, setCurrentTime] = useState<number>(initialTime > 0 ? initialTime : 0);
  const [duration, setDuration] = useState<number>(
    Number.isFinite(player.duration) && player.duration > 0 ? player.duration : 0
  );
  const [bufferedTime, setBufferedTime] = useState<number>(0);
  const [ended, setEnded] = useState<boolean>(false);
  const [scrubRatio, setScrubRatio] = useState<number | null>(null);
  const [isUpgradingSource, setIsUpgradingSource] = useState<boolean>(false);
  const [skipBadge, setSkipBadge] = useState<string | null>(null);

  const latestTimeRef = useRef<number>(initialTime > 0 ? initialTime : 0);
  const mutedRef = useRef<boolean>(Boolean(initialMuted));
  const statusRef = useRef<VideoPlayerStatus>(player.status || 'loading');
  const endedRef = useRef<boolean>(false);
  const userPausedRef = useRef<boolean>(!autoPlay);
  const bufferedTimeRef = useRef<number>(0);
  const durationRef = useRef<number>(
    Number.isFinite(player.duration) && player.duration > 0 ? player.duration : 0
  );
  const isPlayingRef = useRef<boolean>(Boolean(player.playing));
  const isScrubbingRef = useRef<boolean>(false);
  const scrubRatioRef = useRef<number | null>(null);
  const wasPlayingBeforeScrubRef = useRef<boolean>(false);
  const seekGuardUntilRef = useRef<number>(0);
  const lastLiveDragSeekAtRef = useRef<number>(0);

  const timelineContainerRef = useRef<any>(null);
  const trackWidthRef = useRef<number>(0);
  const trackPageXRef = useRef<number>(-1);
  const grantXRef = useRef<number>(0);

  const isMountedRef = useRef<boolean>(true);
  const fallbackStageRef = useRef<FallbackStage>('direct');
  const resumeTimeRef = useRef<number>(initialTime > 0.3 ? initialTime : 0);
  const durationCheckTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const skipBadgeTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    isMountedRef.current = true;
    // Wait briefly before caching full file to disk so initial streaming seeks never starve
    let cacheDelayTimer: ReturnType<typeof setTimeout> | null = null;
    if (uri && (uri.startsWith('http://') || uri.startsWith('https://'))) {
      cacheDelayTimer = setTimeout(() => {
        if (isMountedRef.current) {
          prefetchVideoToCache(uri).catch(() => {});
        }
      }, 1500);
    }
    return () => {
      isMountedRef.current = false;
      if (cacheDelayTimer) clearTimeout(cacheDelayTimer);
      if (durationCheckTimerRef.current) clearTimeout(durationCheckTimerRef.current);
      if (skipBadgeTimerRef.current) clearTimeout(skipBadgeTimerRef.current);
    };
  }, [uri]);

  useEffect(() => {
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    endedRef.current = ended;
  }, [ended]);

  useEffect(() => {
    mutedRef.current = muted;
    ensureAudioConfiguration(player, muted);
  }, [muted, player]);

  const syncDurationFromPlayer = useCallback(() => {
    const raw = Number(player.duration);
    if (Number.isFinite(raw) && raw > 0 && Math.abs(raw - durationRef.current) > 0.05) {
      durationRef.current = raw;
      setDuration(raw);
      return raw;
    }
    return durationRef.current;
  }, [player]);

  const measureTrack = useCallback((layoutEvent?: any) => {
    const layoutW = Number(layoutEvent?.nativeEvent?.layout?.width || 0);
    if (layoutW > 0) {
      trackWidthRef.current = layoutW;
    }
    timelineContainerRef.current?.measureInWindow((x: number, _y: number, width: number) => {
      if (width > 0) {
        trackPageXRef.current = x;
        trackWidthRef.current = width;
      }
    });
  }, []);

  const upgradeToSeekableSource = useCallback(
    async (targetStage: 'stream_proxy' | 'local_file') => {
      if (!isMountedRef.current) return;
      const isRemoteHttp = uri.startsWith('http://') || uri.startsWith('https://');
      if (!isRemoteHttp) {
        fallbackStageRef.current = 'exhausted';
        return;
      }

      fallbackStageRef.current = targetStage;
      resumeTimeRef.current = Math.max(resumeTimeRef.current, latestTimeRef.current);
      setIsUpgradingSource(true);

      try {
        if (targetStage === 'stream_proxy') {
          const proxyUrl = buildSeekableStreamUrl(API_BASE_URL, uri);
          await player.replaceAsync(toFastVideoSource(proxyUrl));
          if (isMountedRef.current) {
            player.timeUpdateEventInterval = 0.25;
            ensureAudioConfiguration(player, mutedRef.current);
            if (autoPlay || isPlayingRef.current) player.play();
          }
          return;
        }

        if (targetStage === 'local_file') {
          const alreadyCached = getCachedVideoUriSync(uri);
          let localUri = alreadyCached;
          if (!localUri) {
            const extMatch = uri.split('?')[0].match(/\.[a-zA-Z0-9]+$/);
            const ext = extMatch ? extMatch[0].toLowerCase() : '.mp4';
            const cacheFile = new File(Paths.cache, `pooja_vid_${hashMediaKey(uri)}${ext}`);
            const downloaded = await File.downloadFileAsync(uri, cacheFile, { idempotent: true });
            localUri = downloaded.uri;
          }
          if (!isMountedRef.current) return;
          await player.replaceAsync(localUri);
          player.timeUpdateEventInterval = 0.25;
          ensureAudioConfiguration(player, mutedRef.current);
          if (!userPausedRef.current && (autoPlay || isPlayingRef.current)) player.play();
        }
      } catch {
        if (!isMountedRef.current) return;
        if (targetStage === 'stream_proxy') {
          upgradeToSeekableSource('local_file');
          return;
        }
        fallbackStageRef.current = 'exhausted';
        setStatus('error');
      } finally {
        if (isMountedRef.current) setIsUpgradingSource(false);
      }
    },
    [autoPlay, player, uri]
  );

  // Recover automatically if playback stays stuck in 'loading' while user expects playback
  useEffect(() => {
    if (status !== 'loading' || userPausedRef.current || ended || isUpgradingSource) {
      return;
    }
    const nudgeTimer = setTimeout(() => {
      if (!isMountedRef.current || userPausedRef.current) return;
      if (statusRef.current === 'loading' && !player.playing) {
        try {
          ensureAudioConfiguration(player, mutedRef.current);
          player.play();
        } catch {
          // Ignore nudge error
        }
      }
    }, 1800);

    const recoverTimer = setTimeout(() => {
      if (!isMountedRef.current || userPausedRef.current) return;
      if (statusRef.current === 'loading' && !player.playing) {
        if (fallbackStageRef.current === 'direct') {
          upgradeToSeekableSource('stream_proxy');
        } else if (fallbackStageRef.current === 'stream_proxy') {
          upgradeToSeekableSource('local_file');
        }
      }
    }, 4200);

    return () => {
      clearTimeout(nudgeTimer);
      clearTimeout(recoverTimer);
    };
  }, [status, ended, isUpgradingSource, player, upgradeToSeekableSource]);

  const scheduleMissingDurationRecovery = useCallback(() => {
    if (durationRef.current > 0) return;
    if (fallbackStageRef.current !== 'direct') return;
    if (!(uri.startsWith('http://') || uri.startsWith('https://'))) return;
    if (durationCheckTimerRef.current) return;

    // Give direct progressive stream sufficient time before invoking backend proxy remux
    durationCheckTimerRef.current = setTimeout(() => {
      durationCheckTimerRef.current = null;
      const d = syncDurationFromPlayer();
      if (d <= 0 && fallbackStageRef.current === 'direct' && isMountedRef.current) {
        upgradeToSeekableSource('stream_proxy');
      }
    }, 2600);
  }, [syncDurationFromPlayer, upgradeToSeekableSource, uri]);

  useEffect(() => {
    player.timeUpdateEventInterval = 0.25;
    syncDurationFromPlayer();
  }, [player, syncDurationFromPlayer]);

  useEventListener(player, 'sourceLoad', (payload) => {
    const raw = Number(payload.duration);
    const live = Number(player.duration);
    const resolved =
      Number.isFinite(raw) && raw > 0 ? raw : Number.isFinite(live) && live > 0 ? live : 0;

    if (resolved > 0) {
      if (durationCheckTimerRef.current) {
        clearTimeout(durationCheckTimerRef.current);
        durationCheckTimerRef.current = null;
      }
      durationRef.current = resolved;
      setDuration(resolved);
      setIsUpgradingSource(false);

      if (resumeTimeRef.current > 0.5 && resumeTimeRef.current < resolved - 0.5) {
        const restoreTarget = resumeTimeRef.current;
        resumeTimeRef.current = 0;
        seekGuardUntilRef.current = Date.now() + 650;
        latestTimeRef.current = restoreTarget;
        setCurrentTime(restoreTarget);
        try {
          player.currentTime = restoreTarget;
        } catch {
          // Ignore restore seek failure
        }
      }
      ensureAudioConfiguration(player, mutedRef.current);
      if (autoPlay && !userPausedRef.current && !endedRef.current) {
        try {
          player.play();
        } catch {
          // Ignore play trigger on load
        }
      }
    } else {
      scheduleMissingDurationRecovery();
    }
    setStatus('readyToPlay');
  });

  useEventListener(player, 'statusChange', (payload) => {
    if (payload.status === 'error') {
      if (fallbackStageRef.current === 'direct') {
        upgradeToSeekableSource('stream_proxy');
        return;
      }
      if (fallbackStageRef.current === 'stream_proxy') {
        upgradeToSeekableSource('local_file');
        return;
      }
    }

    setStatus(payload.status);
    const d = syncDurationFromPlayer();
    if (payload.status === 'readyToPlay') {
      setIsUpgradingSource(false);
      ensureAudioConfiguration(player, mutedRef.current);
      if (autoPlay && !userPausedRef.current && !endedRef.current && !player.playing) {
        try {
          player.play();
        } catch {
          // Ignore resume trigger failure
        }
      }
      if (d <= 0) {
        scheduleMissingDurationRecovery();
      }
    }
  });

  useEventListener(player, 'playingChange', (payload) => {
    isPlayingRef.current = payload.isPlaying;
    setIsPlaying(payload.isPlaying);
    if (payload.isPlaying) {
      setEnded(false);
      setStatus('readyToPlay');
      setIsUpgradingSource(false);
    }
  });

  useEventListener(player, 'mutedChange', (payload) => {
    setMuted(payload.muted);
  });

  useEventListener(player, 'timeUpdate', (payload) => {
    if (player.playing && statusRef.current === 'loading') {
      setStatus('readyToPlay');
      setIsUpgradingSource(false);
    }
    const d = syncDurationFromPlayer();
    if (d <= 0 && Number(payload.currentTime || 0) > 0.4) {
      scheduleMissingDurationRecovery();
    }
    if (typeof payload.bufferedPosition === 'number' && payload.bufferedPosition >= 0) {
      bufferedTimeRef.current = payload.bufferedPosition;
      setBufferedTime(payload.bufferedPosition);
    }
    if (isScrubbingRef.current) return;

    const incomingTime = Math.max(0, Number(payload.currentTime || 0));
    if (Date.now() < seekGuardUntilRef.current) {
      if (Math.abs(incomingTime - latestTimeRef.current) <= 1.25) {
        seekGuardUntilRef.current = 0;
      } else {
        return;
      }
    }

    latestTimeRef.current = incomingTime;
    setCurrentTime(incomingTime);
  });

  useEventListener(player, 'playToEnd', () => {
    const d =
      durationRef.current > 0
        ? durationRef.current
        : Number.isFinite(player.duration) && player.duration > 0
        ? player.duration
        : latestTimeRef.current;
    isPlayingRef.current = false;
    setIsPlaying(false);
    setEnded(true);
    if (d > 0) {
      durationRef.current = d;
      setDuration(d);
      latestTimeRef.current = d;
      setCurrentTime(d);
    }
  });

  const performSeek = useCallback(
    (rawSeconds: number) => {
      const playerDur = Number(player.duration);
      const liveDuration =
        durationRef.current > 0
          ? durationRef.current
          : Number.isFinite(playerDur) && playerDur > 0
          ? playerDur
          : 0;
      if (liveDuration > 0 && durationRef.current <= 0) {
        durationRef.current = liveDuration;
        setDuration(liveDuration);
      }

      const target = clampSeekTarget(rawSeconds, liveDuration);
      seekGuardUntilRef.current = Date.now() + 1400;
      latestTimeRef.current = target;
      setCurrentTime(target);
      if (liveDuration <= 0 || target < liveDuration - 0.3) {
        setEnded(false);
      }

      try {
        player.currentTime = target;
      } catch {
        const currentNative = Number(player.currentTime || 0);
        player.seekBy(target - currentNative);
      }
    },
    [player]
  );

  const performSeekRef = useRef(performSeek);
  performSeekRef.current = performSeek;

  const setScrubbingMode = useCallback(
    (enabled: boolean) => {
      try {
        player.scrubbingModeOptions = { scrubbingModeEnabled: enabled };
      } catch {
        // Ignore on unsupported platforms
      }
    },
    [player]
  );
  const setScrubbingModeRef = useRef(setScrubbingMode);
  setScrubbingModeRef.current = setScrubbingMode;

  const handleTogglePlayPause = useCallback(() => {
    if (ended) {
      userPausedRef.current = false;
      seekGuardUntilRef.current = Date.now() + 650;
      latestTimeRef.current = 0;
      setCurrentTime(0);
      setEnded(false);
      try {
        player.replay();
      } catch {
        player.currentTime = 0;
        player.play();
      }
      return;
    }

    if (isPlaying) {
      userPausedRef.current = true;
      player.pause();
    } else {
      userPausedRef.current = false;
      ensureAudioConfiguration(player, mutedRef.current);
      player.play();
    }
  }, [ended, isPlaying, player]);

  const handleSkip = useCallback(
    (deltaSeconds: number) => {
      const playerDur = Number(player.duration);
      const dur =
        durationRef.current > 0
          ? durationRef.current
          : Number.isFinite(playerDur) && playerDur > 0
          ? playerDur
          : 0;

      let baseTime = latestTimeRef.current;
      if (Date.now() > seekGuardUntilRef.current) {
        try {
          const nativePos = Number(player.currentTime);
          if (Number.isFinite(nativePos) && nativePos >= 0) {
            baseTime = nativePos;
          }
        } catch {
          // Use latestTimeRef fallback
        }
      }

      const target = computeSkipTarget(baseTime, dur, deltaSeconds);
      const wasEnded = ended;
      performSeek(target);

      setSkipBadge(deltaSeconds > 0 ? `+10s (${formatVideoTime(target)})` : `-10s (${formatVideoTime(target)})`);
      if (skipBadgeTimerRef.current) clearTimeout(skipBadgeTimerRef.current);
      skipBadgeTimerRef.current = setTimeout(() => setSkipBadge(null), 850);

      if (wasEnded && deltaSeconds < 0) {
        player.play();
      }
    },
    [ended, performSeek, player]
  );

  const handleToggleMute = useCallback(() => {
    const nextMuted = !muted;
    mutedRef.current = nextMuted;
    ensureAudioConfiguration(player, nextMuted);
    setMuted(nextMuted);
  }, [muted, player]);

  const handleRetry = useCallback(() => {
    fallbackStageRef.current = 'direct';
    durationRef.current = 0;
    setDuration(0);
    setStatus('loading');
    setEnded(false);
    try {
      player.replaceAsync(uri).then(() => player.play()).catch(() => player.play());
    } catch {
      player.play();
    }
  }, [player, uri]);

  const playerRef = useRef(player);
  playerRef.current = player;

  const isTargetLocallySeekable = useCallback(
    (targetSeconds: number) => {
      if (
        uri.startsWith('file://') ||
        uri.startsWith('data:') ||
        fallbackStageRef.current === 'local_file' ||
        Boolean(getCachedVideoUriSync(uri))
      ) {
        return true;
      }
      const liveBuffered = Math.max(
        bufferedTimeRef.current,
        Number(player.bufferedPosition || 0)
      );
      return liveBuffered > 0 && targetSeconds <= liveBuffered + 0.5;
    },
    [player, uri]
  );
  const isTargetLocallySeekableRef = useRef(isTargetLocallySeekable);
  isTargetLocallySeekableRef.current = isTargetLocallySeekable;

  const timelinePanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: (evt) => {
        measureTrack();
        const playerDur = Number(playerRef.current.duration);
        if (durationRef.current <= 0 && Number.isFinite(playerDur) && playerDur > 0) {
          durationRef.current = playerDur;
          setDuration(playerDur);
        }

        wasPlayingBeforeScrubRef.current = isPlayingRef.current || !userPausedRef.current;
        isScrubbingRef.current = true;
        // Wait for touch move/release instead of issuing multiple HTTP seeks on tap-down + lift
        const touchX =
          trackPageXRef.current >= 0
            ? evt.nativeEvent.pageX - trackPageXRef.current
            : evt.nativeEvent.locationX;
        grantXRef.current = touchX;

        const ratio = computeTimelineRatio(touchX, trackWidthRef.current);
        scrubRatioRef.current = ratio;
        setScrubRatio(ratio);
      },
      onPanResponderMove: (_evt, gestureState) => {
        const touchX = grantXRef.current + gestureState.dx;
        const ratio = computeTimelineRatio(touchX, trackWidthRef.current);
        scrubRatioRef.current = ratio;
        setScrubRatio(ratio);

        const dur = durationRef.current;
        if (dur > 0) {
          const previewSec = ratio * dur;
          // Only perform live intermediate seeks when target is already buffered/local;
          // unbuffered remote seeks happen cleanly once on drop so HTTP sockets don't thrash.
          if (
            isTargetLocallySeekableRef.current(previewSec) &&
            Date.now() - lastLiveDragSeekAtRef.current >= 140
          ) {
            setScrubbingModeRef.current(true);
            lastLiveDragSeekAtRef.current = Date.now();
            performSeekRef.current(previewSec);
          }
        }
      },
      onPanResponderRelease: () => {
        const ratio = scrubRatioRef.current;
        isScrubbingRef.current = false;
        scrubRatioRef.current = null;
        setScrubRatio(null);
        setScrubbingModeRef.current(false);

        const dur = durationRef.current;
        if (ratio !== null && dur > 0) {
          const targetSec = ratio * dur;
          if (!isTargetLocallySeekableRef.current(targetSec)) {
            setStatus('loading');
          }
          performSeekRef.current(targetSec);
        }
        if (wasPlayingBeforeScrubRef.current || !userPausedRef.current) {
          userPausedRef.current = false;
          try {
            ensureAudioConfiguration(playerRef.current, mutedRef.current);
            playerRef.current.play();
          } catch {
            // Ignore resume error
          }
        }
      },
      onPanResponderTerminate: () => {
        const ratio = scrubRatioRef.current;
        isScrubbingRef.current = false;
        scrubRatioRef.current = null;
        setScrubRatio(null);
        setScrubbingModeRef.current(false);

        const dur = durationRef.current;
        if (ratio !== null && dur > 0) {
          performSeekRef.current(ratio * dur);
        }
        if (wasPlayingBeforeScrubRef.current || !userPausedRef.current) {
          userPausedRef.current = false;
          try {
            ensureAudioConfiguration(playerRef.current, mutedRef.current);
            playerRef.current.play();
          } catch {
            // Ignore resume error
          }
        }
      },
    })
  ).current;

  const displayTime =
    scrubRatio !== null && duration > 0 ? scrubRatio * duration : currentTime;
  const progressRatio =
    scrubRatio !== null
      ? scrubRatio
      : duration > 0
      ? Math.min(1, Math.max(0, currentTime / duration))
      : 0;
  const bufferedRatio =
    duration > 0 && bufferedTime > 0
      ? Math.min(1, Math.max(progressRatio, bufferedTime / duration))
      : 0;

  return (
    <View style={[styles.playerRoot, style]}>
      {/* Video Viewport */}
      <View style={styles.videoViewport}>
        <VideoView
          player={player}
          style={styles.videoViewFill}
          nativeControls={false}
          requiresLinearPlayback={false}
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture={false}
          contentFit={contentFit}
        />

        {/* Tap overlay to toggle Play / Pause cleanly */}
        <Pressable style={StyleSheet.absoluteFill} onPress={handleTogglePlayPause}>
          {((status === 'loading' && !isPlaying) || isUpgradingSource) && (
            <View style={styles.centerOverlay}>
              <ActivityIndicator size="large" color="#D99426" />
            </View>
          )}

          {skipBadge && status !== 'error' && (
            <View style={styles.skipToastWrap} pointerEvents="none">
              <View style={styles.scrubPreviewPill}>
                <Text style={[styles.scrubPreviewText, { fontSize: scaleFont(12) }]}>
                  {skipBadge}
                </Text>
              </View>
            </View>
          )}

          {status === 'error' && !isUpgradingSource && (
            <View style={styles.centerOverlay}>
              <Ionicons name="alert-circle-outline" size={scaleFont(36)} color="#FBBF24" />
              <Text style={[styles.errorText, { fontSize: scaleFont(13), marginTop: scaleHeight(6) }]}>
                {rev.videoLoadError}
              </Text>
              <TouchableOpacity
                onPress={handleRetry}
                activeOpacity={0.85}
                style={[
                  styles.retryBtn,
                  {
                    marginTop: scaleHeight(10),
                    paddingHorizontal: scaleWidth(16),
                    paddingVertical: scaleHeight(8),
                    borderRadius: scaleWidth(20),
                  },
                ]}
              >
                <Text style={[styles.retryBtnText, { fontSize: scaleFont(13) }]}>
                  {rev.retryBtn}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </Pressable>
      </View>

      {/* Custom Player Control Deck: Interactive Timeline + Play/Pause + -10s / +10s */}
      <View
        style={[
          styles.controlDeck,
          {
            paddingHorizontal: scaleWidth(14),
            paddingTop: scaleHeight(10),
            paddingBottom: scaleHeight(12),
            borderRadius: scaleWidth(14),
          },
        ]}
      >
        {/* Scrub Preview Pill while dragging */}
        {scrubRatio !== null && duration > 0 && (
          <View style={[styles.scrubPreviewWrap, { marginBottom: scaleHeight(4) }]}>
            <View style={styles.scrubPreviewPill}>
              <Text style={[styles.scrubPreviewText, { fontSize: scaleFont(11.5) }]}>
                {formatVideoTime(displayTime)} / {formatVideoTime(duration)}
              </Text>
            </View>
          </View>
        )}

        {/* Interactive Timeline Row */}
        <View style={styles.timelineRow}>
          <Text style={[styles.timeText, { fontSize: scaleFont(11.5), minWidth: scaleWidth(42) }]}>
            {formatVideoTime(displayTime)}
          </Text>

          <View
            ref={timelineContainerRef}
            collapsable={false}
            pointerEvents="box-only"
            onLayout={measureTrack}
            {...timelinePanResponder.panHandlers}
            style={[
              styles.timelineHitArea,
              {
                height: scaleHeight(36),
                marginHorizontal: scaleWidth(8),
              },
            ]}
          >
            <View style={[styles.trackBackground, { height: scaleHeight(5), borderRadius: 3 }]}>
              {bufferedRatio > 0 && (
                <View
                  style={[
                    styles.trackBuffered,
                    { width: `${Math.round(bufferedRatio * 1000) / 10}%` },
                  ]}
                />
              )}
              <View
                style={[
                  styles.trackFill,
                  { width: `${Math.round(progressRatio * 1000) / 10}%` },
                ]}
              />
            </View>

            <View
              style={[
                styles.thumb,
                {
                  width: scrubRatio !== null ? scaleWidth(18) : scaleWidth(14),
                  height: scrubRatio !== null ? scaleWidth(18) : scaleWidth(14),
                  borderRadius: scaleWidth(9),
                  left: `${Math.round(progressRatio * 1000) / 10}%`,
                  marginLeft: scrubRatio !== null ? -scaleWidth(9) : -scaleWidth(7),
                },
              ]}
            />
          </View>

          <Text
            style={[
              styles.timeText,
              { fontSize: scaleFont(11.5), minWidth: scaleWidth(42), textAlign: 'right' },
            ]}
          >
            {formatVideoTime(duration)}
          </Text>
        </View>

        {/* Transport Controls Row: Mute | -10s | Play/Pause | +10s | Fit */}
        <View style={[styles.controlsRow, { marginTop: scaleHeight(6) }]}>
          <TouchableOpacity
            onPress={handleToggleMute}
            activeOpacity={0.75}
            style={[
              styles.sideIconBtn,
              { width: scaleWidth(38), height: scaleWidth(38), borderRadius: scaleWidth(19) },
            ]}
            accessibilityLabel={muted ? 'Unmute video' : 'Mute video'}
          >
            <Ionicons
              name={muted ? 'volume-mute' : 'volume-high'}
              size={scaleFont(19)}
              color="#800000"
            />
          </TouchableOpacity>

          <View style={styles.centerTransportGroup}>
            <TouchableOpacity
              onPress={() => handleSkip(-10)}
              activeOpacity={0.75}
              style={[
                styles.skipBtn,
                { width: scaleWidth(46), height: scaleWidth(46), borderRadius: scaleWidth(23) },
              ]}
              accessibilityLabel="Rewind 10 seconds"
            >
              <MaterialIcons name="replay-10" size={scaleFont(28)} color="#800000" />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleTogglePlayPause}
              activeOpacity={0.85}
              style={[
                styles.playPauseBtn,
                {
                  width: scaleWidth(52),
                  height: scaleWidth(52),
                  borderRadius: scaleWidth(26),
                  marginHorizontal: scaleWidth(18),
                },
              ]}
              accessibilityLabel={ended ? 'Replay video' : isPlaying ? 'Pause video' : 'Play video'}
            >
              <Ionicons
                name={ended ? 'refresh' : isPlaying ? 'pause' : 'play'}
                size={scaleFont(25)}
                color="#FFFFFF"
                style={!isPlaying && !ended ? { marginLeft: 2 } : undefined}
              />
            </TouchableOpacity>

            <TouchableOpacity
              onPress={() => handleSkip(10)}
              activeOpacity={0.75}
              style={[
                styles.skipBtn,
                { width: scaleWidth(46), height: scaleWidth(46), borderRadius: scaleWidth(23) },
              ]}
              accessibilityLabel="Forward 10 seconds"
            >
              <MaterialIcons name="forward-10" size={scaleFont(28)} color="#800000" />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            onPress={() => setContentFit((prev) => (prev === 'contain' ? 'cover' : 'contain'))}
            activeOpacity={0.75}
            style={[
              styles.sideIconBtn,
              { width: scaleWidth(38), height: scaleWidth(38), borderRadius: scaleWidth(19) },
            ]}
            accessibilityLabel={contentFit === 'contain' ? 'Fill screen' : 'Fit video'}
          >
            <Ionicons
              name={contentFit === 'contain' ? 'expand-outline' : 'contract-outline'}
              size={scaleFont(19)}
              color="#800000"
            />
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

interface VideoPlayerModalProps {
  visible: boolean;
  uri: string;
  title?: string;
  currentLanguage?: string;
  initialMuted?: boolean;
  initialTime?: number;
  onClose: () => void;
}

export const VideoPlayerModal: React.FC<VideoPlayerModalProps> = ({
  visible,
  uri,
  title = 'Video Preview',
  currentLanguage = 'English',
  initialMuted = false,
  initialTime = 0,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();

  if (!visible || !uri) return null;

  return (
    <Modal
      visible={visible}
      animationType="fade"
      transparent={false}
      statusBarTranslucent={true}
      navigationBarTranslucent={true}
      onRequestClose={onClose}
    >
      <StatusBar barStyle="dark-content" />
      <View
        style={[
          styles.backdrop,
          {
            paddingTop: insets.top + scaleHeight(10),
            paddingBottom: insets.bottom + scaleHeight(16),
          },
        ]}
      >
        <View style={[styles.headerRow, { paddingHorizontal: scaleWidth(16), paddingBottom: scaleHeight(8) }]}>
          <Text numberOfLines={1} style={[styles.titleText, { fontSize: scaleFont(16) }]}>
            {title}
          </Text>
          <TouchableOpacity
            onPress={onClose}
            style={[
              styles.closeBtn,
              { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) },
            ]}
            activeOpacity={0.8}
          >
            <Ionicons name="close" size={scaleFont(20)} color="#800000" />
          </TouchableOpacity>
        </View>
        <View style={[styles.playerWrap, { paddingHorizontal: scaleWidth(12) }]}>
          <PoojaVideoPlayer
            key={`${uri}_${initialTime > 0 ? Math.floor(initialTime) : 0}`}
            uri={uri}
            initialMuted={initialMuted}
            initialTime={initialTime}
            currentLanguage={currentLanguage}
            style={styles.modalPlayerBox}
          />
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: '#FCFAF7',
    justifyContent: 'space-between',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  titleText: {
    flex: 1,
    color: '#1C1C1E',
    fontWeight: '800',
    marginRight: 12,
  },
  closeBtn: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#F3D8D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerWrap: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalPlayerBox: {
    width: '100%',
    height: '92%',
  },
  playerRoot: {
    width: '100%',
    height: '100%',
    justifyContent: 'space-between',
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: '#EFE3D0',
    borderRadius: 16,
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#7F1319',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  videoViewport: {
    flex: 1,
    backgroundColor: '#180B0C',
    justifyContent: 'center',
    alignItems: 'center',
  },
  videoViewFill: {
    width: '100%',
    height: '100%',
  },
  centerOverlay: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(24, 11, 12, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 20,
  },
  skipToastWrap: {
    position: 'absolute',
    top: 14,
    left: 0,
    right: 0,
    alignItems: 'center',
  },
  errorText: {
    color: '#FFF8E7',
    fontWeight: '600',
    textAlign: 'center',
  },
  retryBtn: {
    backgroundColor: '#8B0D18',
    borderWidth: 1,
    borderColor: '#D99426',
  },
  retryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  controlDeck: {
    backgroundColor: '#FFF9F0',
    borderTopWidth: 1,
    borderTopColor: '#EFE3D0',
  },
  scrubPreviewWrap: {
    alignItems: 'center',
  },
  scrubPreviewPill: {
    backgroundColor: '#FFF8E7',
    borderWidth: 1,
    borderColor: '#D99426',
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 99,
  },
  scrubPreviewText: {
    color: '#7F1319',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  timelineRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    color: '#48484A',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  timelineHitArea: {
    flex: 1,
    justifyContent: 'center',
    position: 'relative',
    backgroundColor: 'transparent',
  },
  trackBackground: {
    width: '100%',
    backgroundColor: '#E6D9C7',
    overflow: 'hidden',
    position: 'relative',
  },
  trackBuffered: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: 'rgba(217, 148, 38, 0.35)',
  },
  trackFill: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#D99426',
  },
  thumb: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#9E1B22',
    elevation: 4,
    shadowColor: '#4A181D',
    shadowOpacity: 0.3,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sideIconBtn: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#F3D8D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerTransportGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  skipBtn: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#F3D8D8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playPauseBtn: {
    backgroundColor: '#9E1B22',
    borderWidth: 1.5,
    borderColor: '#D99426',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

export default VideoPlayerModal;
