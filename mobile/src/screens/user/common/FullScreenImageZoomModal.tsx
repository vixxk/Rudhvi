import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Modal,
  View,
  Text,
  Image,
  TouchableOpacity,
  Pressable,
  ScrollView,
  StyleSheet,
  Animated,
  PanResponder,
  ImageSourcePropType,
  useWindowDimensions,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';

interface ZoomableSlideHandle {
  zoomBy: (delta: number) => void;
  reset: () => void;
}

interface ZoomableSlideProps {
  source: ImageSourcePropType;
  width: number;
  height: number;
  isActive: boolean;
  onZoomChange: (scale: number) => void;
  slideHandleRef?: (handle: ZoomableSlideHandle | null) => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 4;

const clamp = (val: number, min: number, max: number) => Math.max(min, Math.min(max, val));

const getTouchDistance = (touches: ReadonlyArray<{ pageX: number; pageY: number }>) => {
  if (touches.length < 2) return 0;
  const dx = touches[0].pageX - touches[1].pageX;
  const dy = touches[0].pageY - touches[1].pageY;
  return Math.sqrt(dx * dx + dy * dy);
};

const ZoomableSlide: React.FC<ZoomableSlideProps> = ({
  source,
  width,
  height,
  isActive,
  onZoomChange,
  slideHandleRef,
}) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;
  const panAnim = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;

  const scaleValRef = useRef(1);
  const panValRef = useRef({ x: 0, y: 0 });
  const isPinchingRef = useRef(false);
  const pinchStartDistRef = useRef(0);
  const pinchStartScaleRef = useRef(1);
  const panStartRef = useRef({ x: 0, y: 0 });
  const lastTapRef = useRef(0);
  const onZoomChangeRef = useRef(onZoomChange);
  onZoomChangeRef.current = onZoomChange;

  const getPanBounds = useCallback(
    (targetScale: number) => ({
      maxX: Math.max(0, ((targetScale - 1) * width) / 2),
      maxY: Math.max(0, ((targetScale - 1) * height) / 2),
    }),
    [width, height]
  );
  const getPanBoundsRef = useRef(getPanBounds);
  getPanBoundsRef.current = getPanBounds;

  const commitZoom = useCallback(
    (nextScale: number, nextX = panValRef.current.x, nextY = panValRef.current.y, animated = true) => {
      const clampedScale = clamp(nextScale, MIN_ZOOM, MAX_ZOOM);
      const { maxX, maxY } = getPanBoundsRef.current(clampedScale);
      const clampedX = clampedScale <= 1.02 ? 0 : clamp(nextX, -maxX, maxX);
      const clampedY = clampedScale <= 1.02 ? 0 : clamp(nextY, -maxY, maxY);

      scaleValRef.current = clampedScale;
      panValRef.current = { x: clampedX, y: clampedY };
      onZoomChangeRef.current(clampedScale);

      if (animated) {
        Animated.parallel([
          Animated.spring(scaleAnim, {
            toValue: clampedScale,
            friction: 7,
            tension: 80,
            useNativeDriver: true,
          }),
          Animated.spring(panAnim, {
            toValue: { x: clampedX, y: clampedY },
            friction: 7,
            tension: 80,
            useNativeDriver: true,
          }),
        ]).start();
      } else {
        scaleAnim.setValue(clampedScale);
        panAnim.setValue({ x: clampedX, y: clampedY });
      }
    },
    [getPanBounds, onZoomChange, panAnim, scaleAnim]
  );

  const commitZoomRef = useRef(commitZoom);
  commitZoomRef.current = commitZoom;

  useEffect(() => {
    if (!isActive && scaleValRef.current > 1.01) {
      commitZoom(1, 0, 0, false);
    }
  }, [isActive, commitZoom]);

  useEffect(() => {
    slideHandleRef?.({
      zoomBy: (delta: number) => commitZoom(scaleValRef.current + delta),
      reset: () => commitZoom(1, 0, 0),
    });
    return () => {
      slideHandleRef?.(null);
    };
  }, [slideHandleRef, commitZoom]);

  const handleTap = useCallback(() => {
    if (isPinchingRef.current) return;
    const now = Date.now();
    if (now - lastTapRef.current < 280) {
      lastTapRef.current = 0;
      if (scaleValRef.current > 1.1) {
        commitZoom(1, 0, 0, true);
      } else {
        commitZoom(2.5, 0, 0, true);
      }
    } else {
      lastTapRef.current = now;
    }
  }, [commitZoom]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: (evt) =>
        evt.nativeEvent.touches.length >= 2 || scaleValRef.current > 1.03,
      onStartShouldSetPanResponderCapture: (evt) => evt.nativeEvent.touches.length >= 2,
      onMoveShouldSetPanResponder: (evt, gs) =>
        evt.nativeEvent.touches.length >= 2 ||
        (scaleValRef.current > 1.03 && (Math.abs(gs.dx) > 3 || Math.abs(gs.dy) > 3)),
      onPanResponderTerminationRequest: () =>
        !isPinchingRef.current && scaleValRef.current <= 1.03,
      onPanResponderGrant: (evt) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          isPinchingRef.current = true;
          pinchStartDistRef.current = Math.max(1, getTouchDistance(touches));
          pinchStartScaleRef.current = scaleValRef.current;
          panStartRef.current = { ...panValRef.current };
        } else {
          isPinchingRef.current = false;
          panStartRef.current = { ...panValRef.current };
        }
      },
      onPanResponderMove: (evt, gs) => {
        const touches = evt.nativeEvent.touches;
        if (touches.length >= 2) {
          if (!isPinchingRef.current || pinchStartDistRef.current <= 0) {
            isPinchingRef.current = true;
            pinchStartDistRef.current = Math.max(1, getTouchDistance(touches));
            pinchStartScaleRef.current = scaleValRef.current;
          }
          const curDist = getTouchDistance(touches);
          const nextScale = clamp(
            pinchStartScaleRef.current * (curDist / Math.max(1, pinchStartDistRef.current)),
            MIN_ZOOM,
            MAX_ZOOM
          );
          const { maxX, maxY } = getPanBoundsRef.current(nextScale);
          const clampedX = clamp(panValRef.current.x, -maxX, maxX);
          const clampedY = clamp(panValRef.current.y, -maxY, maxY);

          scaleValRef.current = nextScale;
          panValRef.current = { x: clampedX, y: clampedY };
          scaleAnim.setValue(nextScale);
          panAnim.setValue({ x: clampedX, y: clampedY });
          onZoomChangeRef.current(nextScale);
        } else if (!isPinchingRef.current && scaleValRef.current > 1.03) {
          const { maxX, maxY } = getPanBoundsRef.current(scaleValRef.current);
          const nextX = clamp(panStartRef.current.x + gs.dx, -maxX, maxX);
          const nextY = clamp(panStartRef.current.y + gs.dy, -maxY, maxY);
          panValRef.current = { x: nextX, y: nextY };
          panAnim.setValue({ x: nextX, y: nextY });
        }
      },
      onPanResponderRelease: () => {
        if (isPinchingRef.current) {
          isPinchingRef.current = false;
          pinchStartDistRef.current = 0;
        }
        if (scaleValRef.current < 1.06) {
          commitZoomRef.current(1, 0, 0, true);
        } else {
          commitZoomRef.current(
            scaleValRef.current,
            panValRef.current.x,
            panValRef.current.y,
            true
          );
        }
      },
      onPanResponderTerminate: () => {
        isPinchingRef.current = false;
        pinchStartDistRef.current = 0;
      },
    })
  ).current;

  return (
    <View style={{ width, height, overflow: 'hidden', alignItems: 'center', justifyContent: 'center' }}>
      <Animated.View
        {...panResponder.panHandlers}
        style={{
          width,
          height,
          alignItems: 'center',
          justifyContent: 'center',
          transform: [
            { translateX: panAnim.x },
            { translateY: panAnim.y },
            { scale: scaleAnim },
          ],
        }}
      >
        <Pressable onPress={handleTap} style={{ width, height, alignItems: 'center', justifyContent: 'center' }}>
          <Image
            source={source}
            style={{ width, height }}
            resizeMode="contain"
          />
        </Pressable>
      </Animated.View>
    </View>
  );
};

export interface FullScreenImageZoomModalProps {
  visible: boolean;
  images: ImageSourcePropType[];
  initialIndex?: number;
  title?: string;
  subtitle?: string;
  hintText?: string;
  onClose: () => void;
  footer?: React.ReactNode;
}

export const FullScreenImageZoomModal: React.FC<FullScreenImageZoomModalProps> = ({
  visible,
  images,
  initialIndex = 0,
  title,
  subtitle,
  hintText = 'Double-tap or pinch to zoom',
  onClose,
  footer,
}) => {
  const { width, height } = useWindowDimensions();
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const insets = useSafeAreaInsets();

  const pagerRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const activeSlideHandleRef = useRef<ZoomableSlideHandle | null>(null);

  const safeImages = images && images.length > 0 ? images : [];
  const [activeIndex, setActiveIndex] = useState(0);
  const [currentZoom, setCurrentZoom] = useState(1);

  const stageHeight = Math.max(260, height * (footer ? 0.54 : 0.62));

  useEffect(() => {
    if (!visible) return;
    const bounded = clamp(initialIndex, 0, Math.max(0, safeImages.length - 1));
    setActiveIndex(bounded);
    setCurrentZoom(1);
    const t = setTimeout(() => {
      (pagerRef.current as any)?.scrollTo?.({ x: bounded * width, animated: false });
    }, 30);
    return () => clearTimeout(t);
  }, [visible, initialIndex, safeImages.length, width]);

  const handlePagerScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / Math.max(width, 1));
    const bounded = clamp(idx, 0, Math.max(0, safeImages.length - 1));
    setActiveIndex(bounded);
    setCurrentZoom(1);
  };

  const goToSlide = (idx: number) => {
    const bounded = clamp(idx, 0, Math.max(0, safeImages.length - 1));
    setActiveIndex(bounded);
    setCurrentZoom(1);
    (pagerRef.current as any)?.scrollTo?.({ x: bounded * width, animated: true });
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.overlay}>
        {/* Top Safe Header */}
        <View
          style={[
            styles.header,
            {
              paddingTop: Math.max(insets.top, scaleHeight(14)) + scaleHeight(4),
              paddingHorizontal: scaleWidth(16),
              paddingBottom: scaleHeight(10),
            },
          ]}
        >
          <View style={{ flex: 1, marginRight: scaleWidth(12) }}>
            {title ? (
              <Text numberOfLines={1} style={[styles.title, { fontSize: scaleFont(15.5) }]}>
                {title}
              </Text>
            ) : null}
            {subtitle ? (
              <Text numberOfLines={1} style={[styles.subtitle, { fontSize: scaleFont(11.5), marginTop: 2 }]}>
                {subtitle}
              </Text>
            ) : null}
          </View>

          {safeImages.length > 1 && (
            <View
              style={[
                styles.counterPill,
                {
                  paddingHorizontal: scaleWidth(10),
                  paddingVertical: scaleHeight(4),
                  borderRadius: scaleWidth(12),
                  marginRight: scaleWidth(10),
                },
              ]}
            >
              <Text style={[styles.counterText, { fontSize: scaleFont(12) }]}>
                {activeIndex + 1} / {safeImages.length}
              </Text>
            </View>
          )}

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onClose}
            style={[
              styles.closeBtn,
              {
                width: scaleWidth(36),
                height: scaleWidth(36),
                borderRadius: scaleWidth(18),
              },
            ]}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            accessibilityLabel="Close full screen image"
          >
            <Ionicons name="close" size={scaleFont(22)} color="#FFFFFF" />
          </TouchableOpacity>
        </View>

        {/* Zoomable Image Pager */}
        <View style={styles.stageContainer}>
          <ScrollView
            ref={pagerRef}
            horizontal
            pagingEnabled
            scrollEnabled={currentZoom <= 1.03 && safeImages.length > 1}
            showsHorizontalScrollIndicator={false}
            onMomentumScrollEnd={handlePagerScrollEnd}
            style={{ width, height: stageHeight }}
            contentContainerStyle={{ alignItems: 'center' }}
          >
            {safeImages.map((src, idx) => (
              <ZoomableSlide
                key={`zoom_slide_${idx}`}
                source={src}
                width={width}
                height={stageHeight}
                isActive={idx === activeIndex}
                onZoomChange={(s) => {
                  if (idx === activeIndex) setCurrentZoom(s);
                }}
                slideHandleRef={(handle) => {
                  if (idx === activeIndex) {
                    activeSlideHandleRef.current = handle;
                  }
                }}
              />
            ))}
          </ScrollView>
        </View>

        {/* Zoom Controls + Thumbnails + Hint + Optional Footer */}
        <View
          style={{
            paddingBottom: footer ? 0 : Math.max(insets.bottom, scaleHeight(14)) + scaleHeight(6),
          }}
        >
          <View style={styles.controlsRow}>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => activeSlideHandleRef.current?.zoomBy(-0.5)}
              disabled={currentZoom <= 1.02}
              style={[styles.zoomBtn, currentZoom <= 1.02 && { opacity: 0.45 }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="remove" size={scaleFont(18)} color="#FFFFFF" />
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => activeSlideHandleRef.current?.reset()}
              style={styles.zoomBadge}
            >
              <Text style={[styles.zoomBadgeText, { fontSize: scaleFont(12) }]}>
                {currentZoom.toFixed(1)}x
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => activeSlideHandleRef.current?.zoomBy(0.5)}
              disabled={currentZoom >= MAX_ZOOM}
              style={[styles.zoomBtn, currentZoom >= MAX_ZOOM && { opacity: 0.45 }]}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="add" size={scaleFont(18)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {safeImages.length > 1 && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={[
                styles.thumbStrip,
                { paddingHorizontal: scaleWidth(16), marginTop: scaleHeight(10) },
              ]}
            >
              {safeImages.map((thumb, idx) => {
                const selected = idx === activeIndex;
                return (
                  <TouchableOpacity
                    key={`zoom_thumb_${idx}`}
                    activeOpacity={0.85}
                    onPress={() => goToSlide(idx)}
                    style={[
                      styles.thumbBox,
                      {
                        width: scaleWidth(50),
                        height: scaleWidth(50),
                        borderRadius: scaleWidth(8),
                        marginHorizontal: scaleWidth(4),
                        borderColor: selected ? colors.gold : 'rgba(255,255,255,0.28)',
                        borderWidth: selected ? 2 : 1,
                      },
                    ]}
                  >
                    <Image source={thumb} style={{ width: '100%', height: '100%' }} resizeMode="stretch" />
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          )}

          {hintText ? (
            <Text style={[styles.hintText, { fontSize: scaleFont(11), marginTop: scaleHeight(8) }]}>
              {hintText}
            </Text>
          ) : null}

          {footer}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(12, 10, 9, 0.96)',
    justifyContent: 'space-between',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  title: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  subtitle: {
    fontFamily: typography.sansRegular,
    color: 'rgba(255,255,255,0.7)',
  },
  counterPill: {
    backgroundColor: 'rgba(255,255,255,0.16)',
  },
  counterText: {
    fontFamily: typography.sansSemiBold,
    color: '#FFFFFF',
  },
  closeBtn: {
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stageContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  controlsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  zoomBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  zoomBadge: {
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
  },
  zoomBadgeText: {
    color: '#FFFFFF',
    fontFamily: typography.sansBold,
  },
  thumbStrip: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  thumbBox: {
    overflow: 'hidden',
    backgroundColor: '#1E1A18',
  },
  hintText: {
    textAlign: 'center',
    color: 'rgba(255,255,255,0.6)',
    fontFamily: typography.sansRegular,
  },
});

export default FullScreenImageZoomModal;
