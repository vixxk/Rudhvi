import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  AppStateStatus,
  Image,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useEventListener } from 'expo';
import { VideoView, VideoPlayerStatus, useVideoPlayer } from 'expo-video';
import { API_BASE_URL } from '../../../config/env';
import { useResponsive } from '../../../theme/useResponsive';
import { formatVideoTime, buildSeekableStreamUrl } from '../../../utils/videoPlayerUtils';
import {
  getBestPlayableVideoUri,
  normalizeVideoMediaUrl,
  prefetchVideoToCache,
  preloadVideosInBackground,
} from '../../../utils/videoCache';
import { Skeleton } from './Skeleton';
import { VideoPlayerModal, toFastVideoSource } from './VideoPreviewPlayer';

export interface PastExperienceVideoItem {
  id: string;
  title: string;
  videoUrl: string;
  thumbnailUrl?: string;
}

export interface PastExperienceVideoSliderProps {
  title: string;
  videos: PastExperienceVideoItem[];
  currentLanguage?: string;
  variant?: 'puja' | 'chadhava';
}

function applyInlineAudioSettings(
  player: ReturnType<typeof useVideoPlayer>,
  muted: boolean
): void {
  try {
    player.volume = 1.0;
    player.muted = Boolean(muted);
    player.audioMixingMode = muted ? 'mixWithOthers' : 'doNotMix';
    if (
      !muted &&
      !player.audioTrack &&
      Array.isArray(player.availableAudioTracks) &&
      player.availableAudioTracks.length > 0
    ) {
      const preferred =
        player.availableAudioTracks.find((t) => t.isDefault) || player.availableAudioTracks[0];
      if (preferred) {
        player.audioTrack = preferred;
      }
    }
  } catch {
    // Ignore updates when native player is releasing
  }
}

const PastExperienceVideoSliderContent: React.FC<{
  title: string;
  videos: PastExperienceVideoItem[];
  currentLanguage: string;
  variant: 'puja' | 'chadhava';
}> = ({ title, videos, currentLanguage, variant }) => {
  const { contentWidth, scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const scrollRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);

  const [containerWidth, setContainerWidth] = useState<number>(contentWidth);
  const [activeIndex, setActiveIndex] = useState<number>(0);
  const [isInlineMuted, setIsInlineMuted] = useState<boolean>(true);
  const [status, setStatus] = useState<VideoPlayerStatus>('loading');
  const [hasFirstFrame, setHasFirstFrame] = useState<boolean>(false);
  const [currentTime, setCurrentTime] = useState<number>(0);
  const [duration, setDuration] = useState<number>(0);
  const [fullscreenTarget, setFullscreenTarget] = useState<{
    uri: string;
    title: string;
    startTime: number;
  } | null>(null);

  const isInlineMutedRef = useRef<boolean>(true);
  const activeIndexRef = useRef<number>(0);
  const fullscreenRef = useRef<boolean>(false);
  const appActiveRef = useRef<boolean>(AppState.currentState === 'active');
  const loadedUrlRef = useRef<string>(videos[0]?.videoUrl || '');
  const fallbackAttemptedRef = useRef<Record<string, boolean>>({});
  const isMountedRef = useRef<boolean>(true);

  const safeIndex = Math.min(activeIndex, videos.length - 1);
  const activeVideo = videos[safeIndex] || videos[0];

  const isSingleVideo = videos.length === 1;
  const effectiveContainerW = containerWidth > 0 ? containerWidth : contentWidth;
  const cardWidth = isSingleVideo
    ? effectiveContainerW
    : Math.round(Math.min(scaleWidth(248), effectiveContainerW * 0.76));
  const cardGap = scaleWidth(11);
  const snapStep = cardWidth + cardGap;
  const viewportHeight = Math.round(
    isSingleVideo ? Math.max(scaleHeight(175), cardWidth * 0.54) : Math.max(scaleHeight(138), cardWidth * 0.56)
  );

  // Capture initial source once for player creation; subsequent switches use replaceAsync
  const initialSource = useMemo(() => {
    const raw = videos[0]?.videoUrl || '';
    const best = getBestPlayableVideoUri(raw) || raw;
    return toFastVideoSource(best);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const player = useVideoPlayer(
    initialSource,
    (p) => {
      p.loop = isSingleVideo;
      p.volume = 1.0;
      p.muted = true;
      p.audioMixingMode = 'mixWithOthers';
      p.timeUpdateEventInterval = 0.25;
      try {
        p.bufferOptions = {
          minBufferForPlayback: 0.4,
          preferredForwardBufferDuration: 15,
          prioritizeTimeOverSizeThreshold: true,
          waitsToMinimizeStalling: false,
        };
      } catch {
        // Fallback to platform defaults
      }
      if (!fullscreenRef.current && appActiveRef.current) {
        p.play();
      }
    }
  );

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  // Warm background cache for all experience videos gently without starving initial stream
  useEffect(() => {
    preloadVideosInBackground(
      videos.map((v) => v.videoUrl),
      1,
      1000
    );
  }, [videos]);

  useEffect(() => {
    isInlineMutedRef.current = isInlineMuted;
    applyInlineAudioSettings(player, fullscreenRef.current ? true : isInlineMuted);
    try {
      player.loop = isSingleVideo || !isInlineMuted;
    } catch {
      // Ignore loop update on released instance
    }
  }, [isInlineMuted, isSingleVideo, player]);

  useEffect(() => {
    activeIndexRef.current = safeIndex;
  }, [safeIndex]);

  useEffect(() => {
    fullscreenRef.current = Boolean(fullscreenTarget);
  }, [fullscreenTarget]);

  // Pause inline playback cleanly when app enters background
  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState: AppStateStatus) => {
      const active = nextState === 'active';
      appActiveRef.current = active;
      try {
        if (!active) {
          player.pause();
        } else if (!fullscreenRef.current) {
          applyInlineAudioSettings(player, isInlineMutedRef.current);
          player.play();
        }
      } catch {
        // Ignore AppState transition errors
      }
    });
    return () => sub.remove();
  }, [player]);

  // Switch active player source when swiping or selecting another slide
  useEffect(() => {
    const targetRawUrl = activeVideo?.videoUrl || '';
    if (!targetRawUrl) return;
    if (loadedUrlRef.current === targetRawUrl) {
      // Ensure active slide keeps playing when returning without URL change
      if (!fullscreenRef.current && appActiveRef.current) {
        try {
          applyInlineAudioSettings(player, isInlineMutedRef.current);
          if (!player.playing) player.play();
        } catch {
          // Ignore resume errors
        }
      }
      return;
    }

    let cancelled = false;
    loadedUrlRef.current = targetRawUrl;
    setStatus('loading');
    setHasFirstFrame(false);
    setCurrentTime(0);
    setDuration(0);

    const bestUri = getBestPlayableVideoUri(targetRawUrl) || targetRawUrl;
    if (bestUri.startsWith('http://') || bestUri.startsWith('https://')) {
      prefetchVideoToCache(targetRawUrl).catch(() => {});
    }

    (async () => {
      try {
        await player.replaceAsync(toFastVideoSource(bestUri));
        if (cancelled || !isMountedRef.current) return;
        player.timeUpdateEventInterval = 0.25;
        player.loop = isSingleVideo || !isInlineMutedRef.current;
        applyInlineAudioSettings(player, fullscreenRef.current ? true : isInlineMutedRef.current);
        if (!fullscreenRef.current && appActiveRef.current) {
          player.play();
        }
      } catch {
        if (!cancelled && isMountedRef.current) {
          setStatus('error');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [activeVideo?.videoUrl, isSingleVideo, player]);

  useEventListener(player, 'sourceLoad', (payload) => {
    const rawDur = Number(payload.duration || player.duration || 0);
    if (Number.isFinite(rawDur) && rawDur > 0) {
      setDuration(rawDur);
    }
    applyInlineAudioSettings(player, fullscreenRef.current ? true : isInlineMutedRef.current);
    setStatus('readyToPlay');
  });

  useEventListener(player, 'statusChange', (payload) => {
    setStatus(payload.status);
    if (payload.status === 'readyToPlay') {
      const liveDur = Number(player.duration);
      if (Number.isFinite(liveDur) && liveDur > 0) {
        setDuration(liveDur);
      }
      applyInlineAudioSettings(player, fullscreenRef.current ? true : isInlineMutedRef.current);
      if (!fullscreenRef.current && appActiveRef.current && !player.playing) {
        try {
          player.play();
        } catch {
          // Ignore autoplay retry errors
        }
      }
    } else if (payload.status === 'error') {
      const currentRaw = loadedUrlRef.current;
      const normalized = normalizeVideoMediaUrl(currentRaw);
      if (
        normalized &&
        (normalized.startsWith('http://') || normalized.startsWith('https://')) &&
        !fallbackAttemptedRef.current[currentRaw]
      ) {
        fallbackAttemptedRef.current[currentRaw] = true;
        const streamProxyUrl = buildSeekableStreamUrl(API_BASE_URL, normalized);
        player
          .replaceAsync(toFastVideoSource(streamProxyUrl))
          .then(() => {
            if (!isMountedRef.current) return;
            applyInlineAudioSettings(player, fullscreenRef.current ? true : isInlineMutedRef.current);
            if (!fullscreenRef.current && appActiveRef.current) {
              player.play();
            }
          })
          .catch(() => {});
      }
    }
  });

  useEventListener(player, 'playingChange', (payload) => {
    if (payload.isPlaying) {
      setHasFirstFrame(true);
    }
  });

  useEventListener(player, 'timeUpdate', (payload) => {
    const pos = Math.max(0, Number(payload.currentTime || 0));
    setCurrentTime(pos);
    if (pos > 0.05) {
      setHasFirstFrame(true);
    }
    const d = Number(player.duration);
    if (Number.isFinite(d) && d > 0 && Math.abs(d - duration) > 0.1) {
      setDuration(d);
    }
  });

  useEventListener(player, 'playToEnd', () => {
    if (!isInlineMutedRef.current || isSingleVideo || fullscreenRef.current) return;
    const nextIdx = (activeIndexRef.current + 1) % videos.length;
    setActiveIndex(nextIdx);
    scrollRef.current?.scrollTo({ x: nextIdx * snapStep, animated: true });
  });

  const handleContainerLayout = useCallback(
    (e: any) => {
      const w = Math.round(e?.nativeEvent?.layout?.width || 0);
      if (w > 120 && Math.abs(w - containerWidth) > 2) {
        setContainerWidth(w);
      }
    },
    [containerWidth]
  );

  const handleScrollSettled = useCallback(
    (e: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (isSingleVideo || snapStep <= 0) return;
      const offsetX = Math.max(0, Number(e.nativeEvent.contentOffset.x || 0));
      const nearest = Math.max(0, Math.min(videos.length - 1, Math.round(offsetX / snapStep)));
      if (nearest !== activeIndexRef.current) {
        setActiveIndex(nearest);
      }
    },
    [isSingleVideo, snapStep, videos.length]
  );

  const handleToggleMuteForIndex = useCallback(
    (idx: number) => {
      if (idx !== activeIndexRef.current) {
        setIsInlineMuted(false);
        isInlineMutedRef.current = false;
        setActiveIndex(idx);
        scrollRef.current?.scrollTo({ x: idx * snapStep, animated: true });
        return;
      }
      const nextMuted = !isInlineMutedRef.current;
      isInlineMutedRef.current = nextMuted;
      setIsInlineMuted(nextMuted);
      applyInlineAudioSettings(player, nextMuted);
      try {
        player.loop = isSingleVideo || !nextMuted;
        if (!player.playing) {
          player.play();
        }
      } catch {
        // Ignore toggle errors
      }
    },
    [isSingleVideo, player, snapStep]
  );

  const handleOpenFullscreen = useCallback(
    (item: PastExperienceVideoItem, idx: number) => {
      let resumeTime = 0;
      if (idx === activeIndexRef.current) {
        try {
          resumeTime = Math.max(0, Number(player.currentTime || currentTime || 0));
        } catch {
          resumeTime = Math.max(0, currentTime);
        }
      } else {
        setActiveIndex(idx);
        scrollRef.current?.scrollTo({ x: idx * snapStep, animated: true });
      }

      fullscreenRef.current = true;
      try {
        player.pause();
        applyInlineAudioSettings(player, true);
      } catch {
        // Ignore pause errors before modal open
      }

      setFullscreenTarget({
        uri: item.videoUrl,
        title: item.title,
        startTime: resumeTime,
      });
    },
    [currentTime, player, snapStep]
  );

  const handleCloseFullscreen = useCallback(() => {
    fullscreenRef.current = false;
    setFullscreenTarget(null);
    if (appActiveRef.current) {
      try {
        applyInlineAudioSettings(player, isInlineMutedRef.current);
        player.play();
      } catch {
        // Ignore resume errors after modal close
      }
    }
  }, [player]);

  const progressRatio =
    duration > 0 ? Math.min(1, Math.max(0, currentTime / duration)) : 0;

  return (
    <View
      onLayout={handleContainerLayout}
      style={[
        styles.wrapper,
        variant === 'puja' ? { marginTop: scaleHeight(18) } : { marginTop: scaleHeight(14) },
      ]}
    >
      <Text
        style={[
          styles.sectionHeading,
          {
            fontSize: scaleFont(variant === 'puja' ? 17 : 16),
            marginBottom: scaleHeight(variant === 'puja' ? 10 : 8),
          },
        ]}
      >
        {title}
      </Text>

      <ScrollView
        ref={scrollRef}
        horizontal={!isSingleVideo}
        scrollEnabled={!isSingleVideo}
        showsHorizontalScrollIndicator={false}
        decelerationRate="fast"
        snapToInterval={!isSingleVideo ? snapStep : undefined}
        snapToAlignment="start"
        onMomentumScrollEnd={handleScrollSettled}
        onScrollEndDrag={handleScrollSettled}
        contentContainerStyle={!isSingleVideo ? { gap: cardGap } : undefined}
      >
        {videos.map((vid, idx) => {
          const isActive = idx === safeIndex;
          const showLivePlayer = isActive;
          const showLoadingBackdrop = showLivePlayer && !hasFirstFrame && status !== 'error';

          return (
            <View
              key={vid.id || `${vid.videoUrl}-${idx}`}
              style={[
                styles.card,
                {
                  width: cardWidth,
                  borderRadius: scaleWidth(14),
                },
                isActive && !isSingleVideo ? styles.activeCardBorder : null,
              ]}
            >
              <View style={[styles.viewport, { height: viewportHeight }]}>
                {/* Main press opens Fullscreen VideoPlayerModal UNMUTED */}
                <Pressable
                  onPress={() => handleOpenFullscreen(vid, idx)}
                  style={StyleSheet.absoluteFill}
                >
                  {showLivePlayer ? (
                    <VideoView
                      player={player}
                      style={StyleSheet.absoluteFill}
                      nativeControls={false}
                      requiresLinearPlayback={false}
                      fullscreenOptions={{ enable: false }}
                      allowsPictureInPicture={false}
                      contentFit="cover"
                      surfaceType="textureView"
                      useExoShutter={false}
                      onFirstFrameRender={() => setHasFirstFrame(true)}
                    />
                  ) : null}

                  {/* Poster / Shimmer placeholder before first frame or on inactive cards */}
                  {(!showLivePlayer || showLoadingBackdrop) && (
                    <View style={StyleSheet.absoluteFill} pointerEvents="none">
                      {vid.thumbnailUrl ? (
                        <Image
                          source={{ uri: vid.thumbnailUrl }}
                          style={StyleSheet.absoluteFill}
                          resizeMode="cover"
                        />
                      ) : (
                        <Skeleton
                          width="100%"
                          height="100%"
                          borderRadius={0}
                          baseColor="#2A1215"
                          highlightColor="#431E23"
                        />
                      )}
                    </View>
                  )}

                  {/* Bottom legibility gradient + inline progress bar */}
                  <LinearGradient
                    colors={['transparent', 'rgba(28, 10, 12, 0.84)']}
                    style={styles.bottomGradient}
                    pointerEvents="none"
                  >
                    <View style={styles.bottomMetaRow}>
                      {isActive && duration > 0 ? (
                        <View style={styles.timeBadge}>
                          <Text style={[styles.timeText, { fontSize: scaleFont(10.5) }]}>
                            {formatVideoTime(currentTime)} / {formatVideoTime(duration)}
                          </Text>
                        </View>
                      ) : (
                        <View />
                      )}
                      <View style={styles.expandPill}>
                        <Ionicons name="expand-outline" size={scaleFont(13)} color="#FFFFFF" />
                      </View>
                    </View>

                    {isActive && (
                      <View style={styles.inlineTrackBg}>
                        <View
                          style={[
                            styles.inlineTrackFill,
                            { width: `${Math.round(progressRatio * 1000) / 10}%` },
                          ]}
                        />
                      </View>
                    )}
                  </LinearGradient>

                  {/* Center play indicator for inactive slides */}
                  {!isActive && (
                    <View style={styles.centerPlayWrap} pointerEvents="none">
                      <View
                        style={[
                          styles.centerPlayBadge,
                          {
                            width: scaleWidth(42),
                            height: scaleWidth(42),
                            borderRadius: scaleWidth(21),
                          },
                        ]}
                      >
                        <Ionicons
                          name="play"
                          size={scaleFont(19)}
                          color="#FFFFFF"
                          style={{ marginLeft: 2 }}
                        />
                      </View>
                    </View>
                  )}
                </Pressable>

                {/* Sibling Mute/Unmute button avoids Android nested-press propagation */}
                <TouchableOpacity
                  activeOpacity={0.82}
                  onPress={() => handleToggleMuteForIndex(idx)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  style={[
                    styles.muteButton,
                    {
                      top: scaleWidth(8),
                      right: scaleWidth(8),
                      width: scaleWidth(32),
                      height: scaleWidth(32),
                      borderRadius: scaleWidth(16),
                    },
                  ]}
                  accessibilityLabel={
                    isActive && !isInlineMuted ? 'Mute preview' : 'Unmute preview'
                  }
                >
                  <Ionicons
                    name={isActive && !isInlineMuted ? 'volume-high' : 'volume-mute'}
                    size={scaleFont(16)}
                    color="#FFFFFF"
                  />
                </TouchableOpacity>
              </View>

              <Pressable
                onPress={() => handleOpenFullscreen(vid, idx)}
                style={[styles.titleBar, { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(8) }]}
              >
                <Text numberOfLines={2} style={[styles.videoTitle, { fontSize: scaleFont(12.5) }]}>
                  {vid.title}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>

      {!isSingleVideo && (
        <View style={[styles.dotsRow, { marginTop: scaleHeight(8) }]}>
          {videos.map((v, idx) => {
            const selected = idx === safeIndex;
            return (
              <TouchableOpacity
                key={v.id || idx}
                onPress={() => {
                  setActiveIndex(idx);
                  scrollRef.current?.scrollTo({ x: idx * snapStep, animated: true });
                }}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                style={[
                  styles.dot,
                  {
                    width: selected ? scaleWidth(18) : scaleWidth(7),
                    height: scaleWidth(7),
                    borderRadius: scaleWidth(4),
                    backgroundColor: selected ? '#9E1B22' : '#E2D5CE',
                  },
                ]}
              />
            );
          })}
        </View>
      )}

      {fullscreenTarget && (
        <VideoPlayerModal
          visible={Boolean(fullscreenTarget)}
          uri={fullscreenTarget.uri}
          title={fullscreenTarget.title}
          currentLanguage={currentLanguage}
          initialMuted={false}
          initialTime={fullscreenTarget.startTime}
          onClose={handleCloseFullscreen}
        />
      )}
    </View>
  );
};

export const PastExperienceVideoSlider: React.FC<PastExperienceVideoSliderProps> = ({
  title,
  videos,
  currentLanguage = 'English',
  variant = 'puja',
}) => {
  const validVideos = useMemo(
    () => (videos || []).filter((v) => Boolean(String(v?.videoUrl || '').trim())),
    [videos]
  );

  if (validVideos.length === 0) {
    return null;
  }

  const sliderKey = validVideos.map((v) => v.videoUrl).join('|');

  return (
    <PastExperienceVideoSliderContent
      key={sliderKey}
      title={title}
      videos={validVideos}
      currentLanguage={currentLanguage}
      variant={variant}
    />
  );
};

const styles = StyleSheet.create({
  wrapper: {
    width: '100%',
  },
  sectionHeading: {
    fontWeight: '800',
    color: '#1F2937',
  },
  card: {
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: '#EFE3D0',
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#4A181D',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  activeCardBorder: {
    borderColor: '#D99426',
  },
  viewport: {
    width: '100%',
    backgroundColor: '#180B0C',
    position: 'relative',
    overflow: 'hidden',
  },
  bottomGradient: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: 22,
    paddingBottom: 6,
    paddingHorizontal: 8,
  },
  bottomMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 5,
  },
  timeBadge: {
    backgroundColor: 'rgba(28, 10, 12, 0.78)',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  timeText: {
    color: '#FFF8E7',
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  expandPill: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: 'rgba(28, 10, 12, 0.78)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineTrackBg: {
    width: '100%',
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255, 248, 231, 0.25)',
    overflow: 'hidden',
  },
  inlineTrackFill: {
    height: '100%',
    backgroundColor: '#D99426',
    borderRadius: 2,
  },
  centerPlayWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(28, 10, 12, 0.24)',
  },
  centerPlayBadge: {
    backgroundColor: 'rgba(158, 27, 34, 0.92)',
    borderWidth: 1.5,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  muteButton: {
    position: 'absolute',
    zIndex: 6,
    backgroundColor: 'rgba(28, 10, 12, 0.78)',
    borderWidth: 1,
    borderColor: 'rgba(255, 248, 231, 0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBar: {
    backgroundColor: '#FFFDF9',
  },
  videoTitle: {
    fontWeight: '700',
    color: '#1F2937',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {
    borderRadius: 99,
  },
});

export default PastExperienceVideoSlider;
