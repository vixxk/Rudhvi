import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  Animated,
  Easing,
  ViewStyle,
  LayoutChangeEvent,
  Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useResponsive } from '../../../theme/useResponsive';

const FALLBACK_WINDOW_WIDTH = Dimensions.get('window').width || 375;

// Single synchronized shimmer clock so every skeleton bone on screen sweeps in unison at 60fps.
const sharedShimmerProgress = new Animated.Value(0);
let activeShimmerCount = 0;
let activeShimmerLoop: Animated.CompositeAnimation | null = null;

function retainShimmerClock(): () => void {
  activeShimmerCount += 1;
  if (activeShimmerCount === 1) {
    sharedShimmerProgress.setValue(0);
    activeShimmerLoop = Animated.loop(
      Animated.timing(sharedShimmerProgress, {
        toValue: 1,
        duration: 1350,
        easing: Easing.bezier(0.37, 0, 0.63, 1),
        useNativeDriver: true,
      })
    );
    activeShimmerLoop.start();
  }
  return () => {
    activeShimmerCount = Math.max(0, activeShimmerCount - 1);
    if (activeShimmerCount === 0 && activeShimmerLoop) {
      activeShimmerLoop.stop();
      activeShimmerLoop = null;
    }
  };
}

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: ViewStyle | ViewStyle[];
  circle?: boolean;
  baseColor?: string;
  highlightColor?: string;
}

export function Skeleton({
  width = '100%',
  height = 16,
  borderRadius = 6,
  style,
  circle = false,
  baseColor,
  highlightColor,
}: SkeletonProps): React.JSX.Element {
  const computedWidth = circle ? height : width;
  const computedRadius = circle
    ? typeof height === 'number'
      ? height / 2
      : typeof width === 'number'
      ? width / 2
      : 999
    : borderRadius;

  const initialWidth =
    typeof computedWidth === 'number' && computedWidth > 0
      ? computedWidth
      : Math.round(FALLBACK_WINDOW_WIDTH * 0.88);
  const [measuredWidth, setMeasuredWidth] = useState<number>(initialWidth);

  useEffect(() => {
    const release = retainShimmerClock();
    return release;
  }, []);

  const handleLayout = (event: LayoutChangeEvent) => {
    const w = event.nativeEvent.layout.width;
    if (w > 0 && Math.abs(w - measuredWidth) > 1) {
      setMeasuredWidth(w);
    }
  };

  const bandWidth = Math.max(64, Math.min(220, Math.round(measuredWidth * 0.65)));
  const translateX = useMemo(
    () =>
      sharedShimmerProgress.interpolate({
        inputRange: [0, 1],
        outputRange: [-bandWidth - 24, measuredWidth + bandWidth + 24],
      }),
    [bandWidth, measuredWidth]
  );

  const resolvedBase = baseColor || '#EBE3D7';
  const resolvedHighlight = highlightColor || 'rgba(255, 252, 247, 0.82)';

  return (
    <View
      onLayout={handleLayout}
      style={[
        styles.skeletonBase,
        {
          width: computedWidth as any,
          height: height as any,
          borderRadius: computedRadius,
          backgroundColor: resolvedBase,
          overflow: 'hidden',
        },
        style,
      ]}
    >
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0,
          bottom: 0,
          left: 0,
          width: bandWidth,
          transform: [{ translateX }],
        }}
      >
        <LinearGradient
          colors={['rgba(255,255,255,0)', resolvedHighlight, 'rgba(255,255,255,0)']}
          locations={[0, 0.5, 1]}
          start={{ x: 0, y: 0.25 }}
          end={{ x: 1, y: 0.75 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

/**
 * Skeleton for Astrologer Card (Used in Verified & AI Astrologers grid/list)
 */
export function AstrologerCardSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={[styles.astrologerCardSkeleton, { padding: scaleWidth(14), borderRadius: scaleWidth(14), marginBottom: scaleHeight(12) }]}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Skeleton width={scaleWidth(64)} height={scaleWidth(64)} circle />
        <View style={{ marginLeft: scaleWidth(12), flex: 1, gap: 6 }}>
          <Skeleton width="60%" height={scaleHeight(15)} borderRadius={4} />
          <Skeleton width="40%" height={scaleHeight(12)} borderRadius={4} />
          <Skeleton width="75%" height={scaleHeight(11)} borderRadius={4} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: scaleHeight(12), paddingTop: scaleHeight(10), borderTopWidth: 1, borderTopColor: '#F3EFE9' }}>
        <Skeleton width="35%" height={scaleHeight(14)} borderRadius={4} />
        <Skeleton width="30%" height={scaleHeight(28)} borderRadius={scaleWidth(14)} />
      </View>
    </View>
  );
}

/**
 * Skeleton for Puja Cards in Horizontal Carousel
 */
export function PujaCardSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight, pujaCardWidth, pujaImageHeight } = useResponsive();

  return (
    <View style={[styles.pujaCardSkeleton, { width: pujaCardWidth, borderRadius: scaleWidth(14), marginRight: scaleWidth(12) }]}>
      <Skeleton width="100%" height={pujaImageHeight} borderRadius={0} />
      <View style={{ padding: scaleWidth(10), gap: 6 }}>
        <Skeleton width="80%" height={scaleHeight(14)} borderRadius={4} />
        <Skeleton width="55%" height={scaleHeight(11)} borderRadius={4} />
        <Skeleton width="40%" height={scaleHeight(13)} borderRadius={4} />
      </View>
    </View>
  );
}

/**
 * Skeleton for Spiritual Product Cards
 */
export function ProductCardSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight, productCardWidth, productImageHeight } = useResponsive();

  return (
    <View style={[styles.productCardSkeleton, { width: productCardWidth, borderRadius: scaleWidth(14), marginRight: scaleWidth(12) }]}>
      <Skeleton width="100%" height={productImageHeight} borderRadius={0} />
      <View style={{ padding: scaleWidth(10), gap: 6 }}>
        <Skeleton width="85%" height={scaleHeight(13)} borderRadius={4} />
        <Skeleton width="45%" height={scaleHeight(12)} borderRadius={4} />
      </View>
    </View>
  );
}

/**
 * Skeleton for Profile Screen
 */
export function ProfileSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ paddingTop: scaleHeight(8) }}>
      {/* Heading block */}
      <View style={{ gap: scaleHeight(6), marginBottom: scaleHeight(16) }}>
        <Skeleton width="28%" height={scaleHeight(11)} borderRadius={4} />
        <Skeleton width="48%" height={scaleHeight(26)} borderRadius={6} />
        <Skeleton width="82%" height={scaleHeight(12)} borderRadius={4} />
      </View>

      {/* Profile banner card */}
      <View style={[styles.cardSkeleton, { padding: scaleWidth(16), borderRadius: scaleWidth(16), marginBottom: scaleHeight(16) }]}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Skeleton width={scaleWidth(64)} height={scaleWidth(64)} circle />
          <View style={{ marginLeft: scaleWidth(14), flex: 1, gap: scaleHeight(8) }}>
            <Skeleton width="58%" height={scaleHeight(16)} borderRadius={4} />
            <Skeleton width="38%" height={scaleHeight(12)} borderRadius={4} />
          </View>
          <Skeleton width={scaleWidth(64)} height={scaleHeight(28)} borderRadius={scaleWidth(14)} />
        </View>
      </View>

      {/* Form fields card */}
      <View style={[styles.cardSkeleton, { padding: scaleWidth(16), borderRadius: scaleWidth(16), gap: scaleHeight(14) }]}>
        {[0, 1, 2, 3, 4].map((idx) => (
          <View key={idx} style={{ gap: scaleHeight(6) }}>
            <Skeleton width="34%" height={scaleHeight(11)} borderRadius={4} />
            <Skeleton width="100%" height={scaleHeight(44)} borderRadius={scaleWidth(10)} />
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * Skeleton for Consultation Chat Screen
 */
export function ChatSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight, horizontalPadding } = useResponsive();

  const bubbles = [
    { align: 'flex-start' as const, width: '68%', height: scaleHeight(54) },
    { align: 'flex-end' as const, width: '56%', height: scaleHeight(42) },
    { align: 'flex-start' as const, width: '76%', height: scaleHeight(68) },
    { align: 'flex-end' as const, width: '62%', height: scaleHeight(48) },
    { align: 'flex-start' as const, width: '52%', height: scaleHeight(40) },
    { align: 'flex-end' as const, width: '70%', height: scaleHeight(56) },
  ];

  return (
    <View style={{ flex: 1, paddingHorizontal: horizontalPadding, paddingVertical: scaleHeight(18), gap: scaleHeight(14) }}>
      {bubbles.map((b, idx) => (
        <View key={idx} style={{ alignSelf: b.align, width: b.width as any }}>
          <Skeleton
            width="100%"
            height={b.height}
            borderRadius={scaleWidth(16)}
          />
        </View>
      ))}
    </View>
  );
}

/**
 * Skeleton for Notifications List
 */
export function NotificationListSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(10) }}>
      {[0, 1, 2, 3, 4].map((idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            { padding: scaleWidth(14), borderRadius: scaleWidth(14), flexDirection: 'row', alignItems: 'flex-start' },
          ]}
        >
          <Skeleton width={scaleWidth(40)} height={scaleWidth(40)} circle />
          <View style={{ flex: 1, marginLeft: scaleWidth(12), gap: scaleHeight(6) }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Skeleton width="58%" height={scaleHeight(14)} borderRadius={4} />
              <Skeleton width="18%" height={scaleHeight(10)} borderRadius={4} />
            </View>
            <Skeleton width="92%" height={scaleHeight(12)} borderRadius={4} />
            <Skeleton width="68%" height={scaleHeight(12)} borderRadius={4} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Skeleton for Recharge / Wallet Screen
 */
export function RechargeSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight, width } = useResponsive();
  const planCardWidth = (width - scaleWidth(42)) / 2;

  return (
    <View>
      {/* Wallet balance hero skeleton */}
      <View
        style={[
          styles.cardSkeleton,
          { padding: scaleWidth(18), borderRadius: scaleWidth(16), marginBottom: scaleHeight(20), gap: scaleHeight(12) },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Skeleton width={scaleWidth(36)} height={scaleWidth(36)} circle />
          <View style={{ marginLeft: scaleWidth(10), gap: scaleHeight(5), flex: 1 }}>
            <Skeleton width="35%" height={scaleHeight(12)} borderRadius={4} />
            <Skeleton width="28%" height={scaleHeight(10)} borderRadius={4} />
          </View>
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
          <Skeleton width="42%" height={scaleHeight(34)} borderRadius={6} />
          <Skeleton width="28%" height={scaleHeight(22)} borderRadius={scaleWidth(12)} />
        </View>
        <Skeleton width="78%" height={scaleHeight(12)} borderRadius={4} />
      </View>

      {/* Plans section title */}
      <Skeleton width="38%" height={scaleHeight(16)} borderRadius={4} style={{ marginBottom: scaleHeight(12) }} />

      {/* 2-column plans grid */}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', marginBottom: scaleHeight(16) }}>
        {[0, 1, 2, 3].map((idx) => (
          <View
            key={idx}
            style={[
              styles.cardSkeleton,
              { width: planCardWidth, padding: scaleWidth(14), borderRadius: scaleWidth(14), marginBottom: scaleHeight(12), gap: scaleHeight(8) },
            ]}
          >
            <Skeleton width="45%" height={scaleHeight(16)} borderRadius={scaleWidth(6)} />
            <Skeleton width="55%" height={scaleHeight(24)} borderRadius={4} />
            <Skeleton width="65%" height={scaleHeight(14)} borderRadius={4} />
          </View>
        ))}
      </View>

      {/* Recent transactions skeleton */}
      <Skeleton width="44%" height={scaleHeight(16)} borderRadius={4} style={{ marginBottom: scaleHeight(10) }} />
      {[0, 1, 2].map((idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            { padding: scaleWidth(12), borderRadius: scaleWidth(12), marginBottom: scaleHeight(8), flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
          ]}
        >
          <View style={{ gap: scaleHeight(5), flex: 1 }}>
            <Skeleton width="52%" height={scaleHeight(13)} borderRadius={4} />
            <Skeleton width="34%" height={scaleHeight(10)} borderRadius={4} />
          </View>
          <Skeleton width="20%" height={scaleHeight(15)} borderRadius={4} />
        </View>
      ))}
    </View>
  );
}

/**
 * Skeleton for Astrologer Dashboard Overview & Upcoming Consultation
 */
export function AstrologerDashboardSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View>
      {/* 3-card metrics row */}
      <View style={{ flexDirection: 'row', marginVertical: scaleHeight(10) }}>
        {[0, 1, 2].map((idx) => (
          <View
            key={idx}
            style={[
              styles.cardSkeleton,
              {
                flex: 1,
                padding: scaleWidth(12),
                borderRadius: scaleWidth(10),
                marginRight: idx < 2 ? scaleWidth(8) : 0,
                flexDirection: 'row',
                alignItems: 'center',
              },
            ]}
          >
            <Skeleton width={scaleWidth(30)} height={scaleWidth(30)} circle />
            <View style={{ marginLeft: scaleWidth(8), flex: 1, gap: scaleHeight(5) }}>
              <Skeleton width="65%" height={scaleHeight(16)} borderRadius={4} />
              <Skeleton width="80%" height={scaleHeight(10)} borderRadius={4} />
            </View>
          </View>
        ))}
      </View>

      {/* Upcoming consultation header */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: scaleHeight(8), marginBottom: scaleHeight(10) }}>
        <Skeleton width="48%" height={scaleHeight(18)} borderRadius={4} />
        <Skeleton width="26%" height={scaleHeight(13)} borderRadius={4} />
      </View>

      {/* Upcoming consultation card */}
      <View
        style={[
          styles.cardSkeleton,
          { padding: scaleWidth(14), borderRadius: scaleWidth(10), marginBottom: scaleHeight(20), flexDirection: 'row', alignItems: 'center' },
        ]}
      >
        <Skeleton width={scaleWidth(38)} height={scaleWidth(38)} circle />
        <View style={{ marginLeft: scaleWidth(12), flex: 1, gap: scaleHeight(6) }}>
          <Skeleton width="60%" height={scaleHeight(15)} borderRadius={4} />
          <Skeleton width="45%" height={scaleHeight(12)} borderRadius={4} />
        </View>
      </View>
    </View>
  );
}

/**
 * Skeleton for Puja Details Screen (When viewing a specific puja before data finishes loading)
 */
export function PujaDetailsSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight, horizontalPadding } = useResponsive();

  return (
    <View style={{ flex: 1, paddingHorizontal: horizontalPadding, paddingTop: scaleHeight(10) }}>
      {/* Breadcrumb */}
      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(12) }}>
        <Skeleton width={scaleWidth(110)} height={scaleHeight(14)} borderRadius={4} />
      </View>

      {/* Hero Cover Card Skeleton (16:9) */}
      <View
        style={[
          styles.cardSkeleton,
          {
            width: '100%',
            aspectRatio: 16 / 9,
            borderRadius: scaleWidth(16),
            overflow: 'hidden',
            marginBottom: scaleHeight(18),
          },
        ]}
      >
        <Skeleton width="100%" height="100%" borderRadius={scaleWidth(16)} />
      </View>

      {/* Title & Subtitle Skeletons */}
      <Skeleton width="82%" height={scaleHeight(24)} borderRadius={6} style={{ marginBottom: scaleHeight(8) }} />
      <Skeleton width="60%" height={scaleHeight(14)} borderRadius={4} style={{ marginBottom: scaleHeight(16) }} />

      {/* Details Box */}
      <View
        style={[
          styles.cardSkeleton,
          {
            borderRadius: scaleWidth(12),
            padding: scaleWidth(14),
            gap: scaleHeight(10),
            marginBottom: scaleHeight(16),
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(8) }}>
          <Skeleton width={scaleWidth(18)} height={scaleWidth(18)} circle />
          <Skeleton width="65%" height={scaleHeight(13)} borderRadius={4} />
        </View>
        <View style={{ height: 1, backgroundColor: '#EFEBE4' }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(8) }}>
          <Skeleton width={scaleWidth(18)} height={scaleWidth(18)} circle />
          <Skeleton width="50%" height={scaleHeight(13)} borderRadius={4} />
        </View>
        <View style={{ height: 1, backgroundColor: '#EFEBE4' }} />
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(8) }}>
          <Skeleton width={scaleWidth(18)} height={scaleWidth(18)} circle />
          <Skeleton width="58%" height={scaleHeight(13)} borderRadius={4} />
        </View>
      </View>

      {/* Countdown Timer Skeleton */}
      <View
        style={[
          styles.cardSkeleton,
          {
            borderRadius: scaleWidth(14),
            padding: scaleWidth(14),
            alignItems: 'center',
            gap: scaleHeight(10),
            marginBottom: scaleHeight(20),
          },
        ]}
      >
        <Skeleton width="40%" height={scaleHeight(12)} borderRadius={4} />
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: scaleWidth(14) }}>
          {[0, 1, 2, 3].map((i) => (
            <View key={i} style={{ alignItems: 'center', gap: scaleHeight(4) }}>
              <Skeleton width={scaleWidth(44)} height={scaleHeight(34)} borderRadius={6} />
              <Skeleton width={scaleWidth(26)} height={scaleHeight(9)} borderRadius={3} />
            </View>
          ))}
        </View>
      </View>

      {/* Sticky Bottom Bar Skeleton */}
      <View
        style={{
          marginTop: 'auto',
          paddingVertical: scaleHeight(12),
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <View style={{ gap: scaleHeight(4) }}>
          <Skeleton width={scaleWidth(70)} height={scaleHeight(11)} borderRadius={3} />
          <Skeleton width={scaleWidth(90)} height={scaleHeight(22)} borderRadius={4} />
        </View>
        <Skeleton width={scaleWidth(160)} height={scaleHeight(46)} borderRadius={scaleWidth(23)} />
      </View>
    </View>
  );
}

/**
 * Skeleton for Daily Rashifal / Horoscope Screen
 */
export function RashifalSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight, horizontalPadding } = useResponsive();

  const barHeight = scaleHeight(11);
  const barRadius = scaleWidth(6);
  const verticalBarHeight = scaleHeight(102);
  const verticalBarWidth = scaleWidth(50);

  return (
    <View style={{ width: '100%', paddingHorizontal: horizontalPadding }}>
      {/* 1. Score Matrix Card Skeleton */}
      <View
        style={[
          styles.cardSkeleton,
          {
            borderRadius: scaleWidth(16),
            padding: scaleWidth(16),
            marginBottom: scaleHeight(14),
          },
        ]}
      >
        {/* Row 1: Scores (Horizontal Category Bars + Vertical Overall Meter) */}
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between' }}>
          {/* Left: 3 Horizontal Bars */}
          <View style={{ flex: 1, marginRight: scaleWidth(14) }}>
            {/* Finance Bar */}
            <View>
              <Skeleton width="100%" height={barHeight} borderRadius={barRadius} />
              <View style={{ marginTop: scaleHeight(4), width: '40%' }}>
                <Skeleton width="100%" height={scaleHeight(11)} borderRadius={4} />
              </View>
            </View>

            {/* Love Bar */}
            <View style={{ marginTop: scaleHeight(10) }}>
              <Skeleton width="100%" height={barHeight} borderRadius={barRadius} />
              <View style={{ marginTop: scaleHeight(4), width: '35%' }}>
                <Skeleton width="100%" height={scaleHeight(11)} borderRadius={4} />
              </View>
            </View>

            {/* Health Bar */}
            <View style={{ marginTop: scaleHeight(10) }}>
              <Skeleton width="100%" height={barHeight} borderRadius={barRadius} />
              <View style={{ marginTop: scaleHeight(4), width: '38%' }}>
                <Skeleton width="100%" height={scaleHeight(11)} borderRadius={4} />
              </View>
            </View>
          </View>

          {/* Right: Vertical Overall Meter */}
          <View style={{ alignItems: 'center', width: verticalBarWidth }}>
            <Skeleton width={verticalBarWidth} height={verticalBarHeight} borderRadius={scaleWidth(14)} />
            <View style={{ marginTop: scaleHeight(6), width: scaleWidth(50) }}>
              <Skeleton width="100%" height={scaleHeight(11)} borderRadius={4} />
            </View>
          </View>
        </View>

        {/* Row 2: Lucky Stats Cards (Lucky Number & Lucky Colour) */}
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            marginTop: scaleHeight(14),
            paddingTop: scaleHeight(12),
            borderTopWidth: 1,
            borderTopColor: '#F1F5F9',
          }}
        >
          {/* Lucky Number Tile */}
          <View
            style={{
              width: '48%',
              height: scaleHeight(68),
              borderRadius: scaleWidth(12),
              backgroundColor: '#F8FAFC',
              paddingHorizontal: scaleWidth(12),
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Skeleton width={scaleWidth(38)} height={scaleWidth(38)} circle />
            <View style={{ marginLeft: scaleWidth(10), flex: 1, gap: scaleHeight(4) }}>
              <Skeleton width="60%" height={scaleHeight(10)} borderRadius={3} />
              <Skeleton width="40%" height={scaleHeight(16)} borderRadius={4} />
            </View>
          </View>

          {/* Lucky Colour Tile */}
          <View
            style={{
              width: '48%',
              height: scaleHeight(68),
              borderRadius: scaleWidth(12),
              backgroundColor: '#F8FAFC',
              paddingHorizontal: scaleWidth(12),
              flexDirection: 'row',
              alignItems: 'center',
            }}
          >
            <Skeleton width={scaleWidth(38)} height={scaleWidth(38)} circle />
            <View style={{ marginLeft: scaleWidth(10), flex: 1, gap: scaleHeight(4) }}>
              <Skeleton width="60%" height={scaleHeight(10)} borderRadius={3} />
              <Skeleton width="70%" height={scaleHeight(16)} borderRadius={4} />
            </View>
          </View>
        </View>
      </View>

      {/* 2. Tip of the Day Card Skeleton */}
      <View
        style={[
          styles.cardSkeleton,
          {
            borderRadius: scaleWidth(16),
            padding: scaleWidth(16),
            marginBottom: scaleHeight(14),
            backgroundColor: '#FFFDF9',
            borderColor: '#FDE68A',
          },
        ]}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(10), gap: scaleWidth(8) }}>
          <Skeleton width={scaleWidth(18)} height={scaleWidth(18)} circle />
          <Skeleton width="35%" height={scaleHeight(15)} borderRadius={4} />
        </View>
        <View style={{ gap: scaleHeight(6) }}>
          <Skeleton width="100%" height={scaleHeight(13)} borderRadius={4} />
          <Skeleton width="85%" height={scaleHeight(13)} borderRadius={4} />
        </View>
      </View>

      {/* 3. Detailed Category Cards Skeleton (Overview, Career, Love, Health) */}
      {[1, 2, 3, 4].map((idx) => (
        <View
          key={`detail_skeleton_${idx}`}
          style={[
            styles.cardSkeleton,
            {
              borderRadius: scaleWidth(16),
              padding: scaleWidth(18),
              marginBottom: scaleHeight(14),
            },
          ]}
        >
          {/* Card Header Row: Title & Score */}
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Skeleton width="42%" height={scaleHeight(17)} borderRadius={4} />
            <Skeleton width="16%" height={scaleHeight(16)} borderRadius={4} />
          </View>

          {/* Accent Line */}
          <View style={{ width: scaleWidth(110), height: scaleHeight(3), marginTop: scaleHeight(8), marginBottom: scaleHeight(14) }}>
            <Skeleton width="100%" height="100%" borderRadius={2} />
          </View>

          {/* Reading Paragraph Lines */}
          <View style={{ gap: scaleHeight(7) }}>
            <Skeleton width="100%" height={scaleHeight(13)} borderRadius={4} />
            <Skeleton width="96%" height={scaleHeight(13)} borderRadius={4} />
            <Skeleton width="88%" height={scaleHeight(13)} borderRadius={4} />
            <Skeleton width="62%" height={scaleHeight(13)} borderRadius={4} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Skeleton for Astrologer Sessions Tab
 */
export function AstrologerSessionsSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(12), marginTop: scaleHeight(10) }}>
      {/* Filter tab pills */}
      <View style={{ flexDirection: 'row', gap: scaleWidth(8), marginBottom: scaleHeight(8) }}>
        <Skeleton width={scaleWidth(60)} height={scaleHeight(32)} borderRadius={scaleWidth(16)} />
        <Skeleton width={scaleWidth(85)} height={scaleHeight(32)} borderRadius={scaleWidth(16)} />
        <Skeleton width={scaleWidth(95)} height={scaleHeight(32)} borderRadius={scaleWidth(16)} />
      </View>

      {/* Session cards */}
      {[0, 1, 2].map((idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            {
              padding: scaleWidth(14),
              borderRadius: scaleWidth(12),
              gap: scaleHeight(10),
            },
          ]}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(10) }}>
              <Skeleton width={scaleWidth(40)} height={scaleWidth(40)} circle />
              <View style={{ gap: scaleHeight(4) }}>
                <Skeleton width={scaleWidth(120)} height={scaleHeight(15)} borderRadius={4} />
                <Skeleton width={scaleWidth(80)} height={scaleHeight(12)} borderRadius={4} />
              </View>
            </View>
            <Skeleton width={scaleWidth(65)} height={scaleHeight(22)} borderRadius={scaleWidth(11)} />
          </View>
          <Skeleton width="90%" height={scaleHeight(12)} borderRadius={4} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingTop: scaleHeight(6) }}>
            <Skeleton width={scaleWidth(80)} height={scaleHeight(14)} borderRadius={4} />
            <Skeleton width={scaleWidth(90)} height={scaleHeight(30)} borderRadius={scaleWidth(6)} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Skeleton for Astrologer Earnings & Payouts Tab
 */
export function AstrologerEarningsSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(14), marginTop: scaleHeight(10) }}>
      {/* Hero Wallet Card */}
      <View
        style={[
          styles.cardSkeleton,
          {
            padding: scaleWidth(18),
            borderRadius: scaleWidth(14),
            gap: scaleHeight(10),
          },
        ]}
      >
        <Skeleton width="40%" height={scaleHeight(12)} borderRadius={4} />
        <Skeleton width="60%" height={scaleHeight(36)} borderRadius={6} />
        <Skeleton width="50%" height={scaleHeight(12)} borderRadius={4} />
        <Skeleton width="100%" height={scaleHeight(40)} borderRadius={scaleWidth(8)} style={{ marginTop: scaleHeight(8) }} />
      </View>

      {/* Breakdown Card */}
      <View
        style={[
          styles.cardSkeleton,
          {
            padding: scaleWidth(16),
            borderRadius: scaleWidth(12),
            gap: scaleHeight(12),
          },
        ]}
      >
        <Skeleton width="50%" height={scaleHeight(16)} borderRadius={4} />
        {[0, 1, 2].map((idx) => (
          <View
            key={idx}
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: scaleHeight(4) }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(8) }}>
              <Skeleton width={scaleWidth(20)} height={scaleWidth(20)} circle />
              <Skeleton width={scaleWidth(110)} height={scaleHeight(14)} borderRadius={4} />
            </View>
            <Skeleton width={scaleWidth(50)} height={scaleHeight(14)} borderRadius={4} />
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * Skeleton for Astrologer Application Status Screen
 */
export function AstrologerApplicationStatusSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(16), paddingVertical: scaleHeight(12) }}>
      {/* Top Hero Status Banner */}
      <View
        style={[
          styles.cardSkeleton,
          {
            padding: scaleWidth(20),
            borderRadius: scaleWidth(16),
            alignItems: 'center',
            gap: scaleHeight(12),
          },
        ]}
      >
        <Skeleton width={scaleWidth(64)} height={scaleWidth(64)} circle />
        <Skeleton width="60%" height={scaleHeight(22)} borderRadius={6} />
        <Skeleton width="40%" height={scaleHeight(14)} borderRadius={scaleWidth(10)} />
        <Skeleton width="85%" height={scaleHeight(13)} borderRadius={4} />
      </View>

      {/* Profile Overview Card */}
      <View
        style={[
          styles.cardSkeleton,
          {
            padding: scaleWidth(16),
            borderRadius: scaleWidth(12),
            gap: scaleHeight(12),
          },
        ]}
      >
        <Skeleton width="45%" height={scaleHeight(16)} borderRadius={4} />
        {[0, 1, 2, 3].map((idx) => (
          <View
            key={idx}
            style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
          >
            <Skeleton width="35%" height={scaleHeight(13)} borderRadius={4} />
            <Skeleton width="45%" height={scaleHeight(13)} borderRadius={4} />
          </View>
        ))}
      </View>

      {/* Action Buttons */}
      <Skeleton width="100%" height={scaleHeight(46)} borderRadius={scaleWidth(8)} />
    </View>
  );
}

/**
 * Skeleton for Astrologer Registration Form / Portal Landing
 */
export function AstrologerFormSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(16), paddingVertical: scaleHeight(12) }}>
      {/* Stepper Progress Skeleton */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: scaleHeight(10) }}>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((idx) => (
          <Skeleton key={idx} width={scaleWidth(28)} height={scaleWidth(28)} circle />
        ))}
      </View>

      {/* Form Card */}
      <View
        style={[
          styles.cardSkeleton,
          {
            padding: scaleWidth(18),
            borderRadius: scaleWidth(14),
            gap: scaleHeight(14),
          },
        ]}
      >
        <Skeleton width="50%" height={scaleHeight(18)} borderRadius={4} />
        <Skeleton width="80%" height={scaleHeight(12)} borderRadius={4} />

        <View style={{ gap: scaleHeight(6), marginTop: scaleHeight(6) }}>
          <Skeleton width="30%" height={scaleHeight(12)} borderRadius={4} />
          <Skeleton width="100%" height={scaleHeight(44)} borderRadius={scaleWidth(8)} />
        </View>

        <View style={{ gap: scaleHeight(6) }}>
          <Skeleton width="35%" height={scaleHeight(12)} borderRadius={4} />
          <Skeleton width="100%" height={scaleHeight(44)} borderRadius={scaleWidth(8)} />
        </View>

        <View style={{ gap: scaleHeight(6) }}>
          <Skeleton width="25%" height={scaleHeight(12)} borderRadius={4} />
          <Skeleton width="100%" height={scaleHeight(44)} borderRadius={scaleWidth(8)} />
        </View>
      </View>

      <Skeleton width="100%" height={scaleHeight(48)} borderRadius={scaleWidth(8)} />
    </View>
  );
}

/**
 * Skeleton for Astrologer Portal Landing
 */
export function AstrologerLandingSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(16), paddingVertical: scaleHeight(16) }}>
      <Skeleton width="60%" height={scaleHeight(26)} borderRadius={6} />
      <Skeleton width="90%" height={scaleHeight(14)} borderRadius={4} />

      {/* Feature cards */}
      {[0, 1, 2].map((idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            {
              padding: scaleWidth(16),
              borderRadius: scaleWidth(12),
              flexDirection: 'row',
              alignItems: 'center',
              gap: scaleWidth(14),
            },
          ]}
        >
          <Skeleton width={scaleWidth(44)} height={scaleWidth(44)} circle />
          <View style={{ flex: 1, gap: scaleHeight(6) }}>
            <Skeleton width="60%" height={scaleHeight(15)} borderRadius={4} />
            <Skeleton width="88%" height={scaleHeight(12)} borderRadius={4} />
          </View>
        </View>
      ))}

      <View style={{ gap: scaleHeight(10), marginTop: scaleHeight(12) }}>
        <Skeleton width="100%" height={scaleHeight(48)} borderRadius={scaleWidth(8)} />
        <Skeleton width="100%" height={scaleHeight(48)} borderRadius={scaleWidth(8)} />
      </View>
    </View>
  );
}

/**
 * Skeleton for Astrologer Audio & Video Call History Pages
 */
export function AstrologerCallHistorySkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View>
      {/* KPI Metrics Summary Strip */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 8, marginVertical: scaleHeight(12) }}>
        {[0, 1, 2].map((idx) => (
          <View
            key={idx}
            style={[
              styles.cardSkeleton,
              { flex: 1, padding: scaleWidth(10), borderRadius: scaleWidth(10), gap: scaleHeight(6) },
            ]}
          >
            <Skeleton width="70%" height={scaleHeight(9)} borderRadius={3} />
            <Skeleton width="50%" height={scaleHeight(18)} borderRadius={4} />
            <Skeleton width="65%" height={scaleHeight(9)} borderRadius={3} />
          </View>
        ))}
      </View>

      {/* Search Bar Skeleton */}
      <Skeleton
        width="100%"
        height={scaleHeight(40)}
        borderRadius={scaleWidth(8)}
        style={{ marginBottom: scaleHeight(12) }}
      />

      {/* Filter Pills */}
      <View style={{ flexDirection: 'row', gap: 8, marginBottom: scaleHeight(14) }}>
        {[72, 106, 88].map((w, idx) => (
          <Skeleton key={idx} width={scaleWidth(w)} height={scaleHeight(30)} borderRadius={20} />
        ))}
      </View>

      {/* Call Session Cards */}
      {[0, 1, 2, 3].map((idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            { padding: scaleWidth(14), borderRadius: scaleWidth(10), marginBottom: scaleHeight(10) },
          ]}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <Skeleton width={scaleWidth(38)} height={scaleWidth(38)} circle />
              <View style={{ marginLeft: scaleWidth(10), flex: 1, gap: scaleHeight(5) }}>
                <Skeleton width="52%" height={scaleHeight(14)} borderRadius={4} />
                <Skeleton width="72%" height={scaleHeight(11)} borderRadius={4} />
              </View>
            </View>
            <Skeleton width={scaleWidth(64)} height={scaleHeight(22)} borderRadius={6} />
          </View>

          <View
            style={{
              height: 1,
              backgroundColor: '#F1F5F9',
              marginVertical: scaleHeight(10),
            }}
          />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            {[0, 1, 2].map((col) => (
              <View key={col} style={{ flex: 1, gap: scaleHeight(4) }}>
                <Skeleton width="55%" height={scaleHeight(9)} borderRadius={3} />
                <Skeleton width="70%" height={scaleHeight(12)} borderRadius={4} />
              </View>
            ))}
            <Skeleton width={scaleWidth(66)} height={scaleHeight(26)} borderRadius={6} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Skeleton for Astrologer Chat History Screen
 */
export function AstrologerChatHistorySkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ paddingHorizontal: scaleWidth(16), paddingTop: scaleHeight(10), gap: scaleHeight(10) }}>
      {[0, 1, 2, 3, 4].map((idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            {
              padding: scaleWidth(14),
              borderRadius: scaleWidth(14),
              flexDirection: 'row',
              alignItems: 'center',
            },
          ]}
        >
          <Skeleton width={scaleWidth(48)} height={scaleWidth(48)} circle />
          <View style={{ flex: 1, marginLeft: scaleWidth(12), gap: scaleHeight(6) }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Skeleton width="46%" height={scaleHeight(14)} borderRadius={4} />
              <Skeleton width="18%" height={scaleHeight(11)} borderRadius={4} />
            </View>
            <Skeleton width="82%" height={scaleHeight(12)} borderRadius={4} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
              <Skeleton width="32%" height={scaleHeight(10)} borderRadius={4} />
              <Skeleton width={scaleWidth(52)} height={scaleHeight(16)} borderRadius={8} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Compact Skeleton for Devotee Vedic Profile Details inside Call Modals
 */
export function DevoteeVedicDetailsSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View
      style={[
        styles.cardSkeleton,
        {
          padding: scaleWidth(12),
          borderRadius: scaleWidth(10),
          gap: scaleHeight(10),
          marginBottom: scaleHeight(14),
        },
      ]}
    >
      {[0, 1, 2, 3, 4].map((idx) => (
        <View
          key={idx}
          style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}
        >
          <Skeleton width="38%" height={scaleHeight(12)} borderRadius={4} />
          <Skeleton width="44%" height={scaleHeight(12)} borderRadius={4} />
        </View>
      ))}
    </View>
  );
}

/**
 * 2-Column Store Grid Product Card Skeleton (matches ProductCard width: 48.5%)
 */
export function ProductGridCardSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View
      style={[
        styles.productCardSkeleton,
        {
          width: '48.5%',
          borderRadius: scaleWidth(14),
          marginBottom: scaleHeight(12),
        },
      ]}
    >
      <Skeleton width="100%" height={scaleHeight(116)} borderRadius={0} />
      <View style={{ padding: scaleWidth(9), gap: scaleHeight(6) }}>
        <Skeleton width="82%" height={scaleHeight(13)} borderRadius={4} />
        <Skeleton width="64%" height={scaleHeight(10)} borderRadius={4} />
        <Skeleton width="40%" height={scaleHeight(10)} borderRadius={4} />
        <View
          style={{
            flexDirection: 'row',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginTop: scaleHeight(2),
          }}
        >
          <Skeleton width="36%" height={scaleHeight(15)} borderRadius={4} />
          <Skeleton width="42%" height={scaleHeight(26)} borderRadius={scaleWidth(9)} />
        </View>
      </View>
    </View>
  );
}

/**
 * Horizontal Circular Categories Skeleton for Store Screen
 */
export function ShopCategoriesSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ marginVertical: 6 }}>
      <View
        style={{
          flexDirection: 'row',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 10,
          paddingHorizontal: 2,
        }}
      >
        <Skeleton width="42%" height={scaleHeight(18)} borderRadius={4} />
        <Skeleton width="18%" height={scaleHeight(13)} borderRadius={4} />
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        {[0, 1, 2, 3, 4].map((idx) => (
          <View key={idx} style={{ alignItems: 'center', marginRight: 14, width: 66 }}>
            <Skeleton width={scaleWidth(58)} height={scaleWidth(58)} circle />
            <Skeleton
              width={scaleWidth(46)}
              height={scaleHeight(10)}
              borderRadius={4}
              style={{ marginTop: 6 }}
            />
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * Skeleton for async Product Details Sections (Trust, Rich Details, Reviews)
 */
export function ProductDetailsSectionsSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(12), marginBottom: scaleHeight(14) }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: scaleWidth(10) }}>
        <View
          style={[
            styles.cardSkeleton,
            { flex: 1, padding: scaleWidth(12), borderRadius: scaleWidth(12), gap: scaleHeight(6) },
          ]}
        >
          <Skeleton width={scaleWidth(28)} height={scaleWidth(28)} circle />
          <Skeleton width="75%" height={scaleHeight(13)} borderRadius={4} />
          <Skeleton width="90%" height={scaleHeight(10)} borderRadius={4} />
        </View>
        <View
          style={[
            styles.cardSkeleton,
            { flex: 1, padding: scaleWidth(12), borderRadius: scaleWidth(12), gap: scaleHeight(6) },
          ]}
        >
          <Skeleton width={scaleWidth(28)} height={scaleWidth(28)} circle />
          <Skeleton width="75%" height={scaleHeight(13)} borderRadius={4} />
          <Skeleton width="90%" height={scaleHeight(10)} borderRadius={4} />
        </View>
      </View>

      <View
        style={[
          styles.cardSkeleton,
          { padding: scaleWidth(14), borderRadius: scaleWidth(14), gap: scaleHeight(8) },
        ]}
      >
        <Skeleton width="45%" height={scaleHeight(16)} borderRadius={4} />
        <Skeleton width="100%" height={scaleHeight(12)} borderRadius={4} />
        <Skeleton width="92%" height={scaleHeight(12)} borderRadius={4} />
        <Skeleton width="78%" height={scaleHeight(12)} borderRadius={4} />
      </View>
    </View>
  );
}

/**
 * Full Product Details Page Skeleton
 */
export function ProductDetailsSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ paddingHorizontal: scaleWidth(16), gap: scaleHeight(12), paddingTop: scaleHeight(10) }}>
      <Skeleton width="58%" height={scaleHeight(12)} borderRadius={4} />
      <Skeleton width="88%" height={scaleHeight(24)} borderRadius={6} />
      <Skeleton width="72%" height={scaleHeight(14)} borderRadius={4} />
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(10) }}>
        <Skeleton width="26%" height={scaleHeight(26)} borderRadius={6} />
        <Skeleton width="20%" height={scaleHeight(16)} borderRadius={4} />
        <Skeleton width="22%" height={scaleHeight(20)} borderRadius={8} />
      </View>
      <View
        style={[
          styles.cardSkeleton,
          { padding: scaleWidth(12), borderRadius: scaleWidth(14), gap: scaleHeight(8) },
        ]}
      >
        <Skeleton width="48%" height={scaleHeight(13)} borderRadius={4} />
        <View style={{ flexDirection: 'row', gap: scaleWidth(8), alignItems: 'center' }}>
          <Skeleton width="72%" height={scaleHeight(40)} borderRadius={scaleWidth(10)} />
          <Skeleton width="25%" height={scaleHeight(40)} borderRadius={scaleWidth(10)} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: scaleWidth(10), alignItems: 'center' }}>
        <Skeleton width="32%" height={scaleHeight(42)} borderRadius={scaleWidth(10)} />
        <Skeleton width="65%" height={scaleHeight(42)} borderRadius={scaleWidth(10)} />
      </View>
      <Skeleton width="100%" height={scaleHeight(46)} borderRadius={scaleWidth(12)} />
      <Skeleton width="100%" height={scaleHeight(220)} borderRadius={scaleWidth(16)} />
      <ProductDetailsSectionsSkeleton />
    </View>
  );
}

/**
 * Skeleton for Cart View while initial cart items load
 */
export function CartListSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(12), paddingTop: scaleHeight(8) }}>
      <Skeleton width="100%" height={scaleHeight(44)} borderRadius={scaleWidth(12)} />
      <View
        style={[
          styles.cardSkeleton,
          { padding: scaleWidth(12), borderRadius: scaleWidth(14), gap: scaleHeight(12) },
        ]}
      >
        {[0, 1].map((idx) => (
          <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(12) }}>
            <Skeleton width={scaleWidth(74)} height={scaleWidth(74)} borderRadius={scaleWidth(10)} />
            <View style={{ flex: 1, gap: scaleHeight(6) }}>
              <Skeleton width="78%" height={scaleHeight(14)} borderRadius={4} />
              <Skeleton width="56%" height={scaleHeight(11)} borderRadius={4} />
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 }}>
                <Skeleton width="24%" height={scaleHeight(16)} borderRadius={4} />
                <Skeleton width="28%" height={scaleHeight(26)} borderRadius={scaleWidth(12)} />
              </View>
            </View>
          </View>
        ))}
      </View>
      <View
        style={[
          styles.cardSkeleton,
          { padding: scaleWidth(14), borderRadius: scaleWidth(14), gap: scaleHeight(8) },
        ]}
      >
        <Skeleton width="40%" height={scaleHeight(15)} borderRadius={4} />
        <Skeleton width="100%" height={scaleHeight(12)} borderRadius={4} />
        <Skeleton width="100%" height={scaleHeight(12)} borderRadius={4} />
      </View>
    </View>
  );
}

/**
 * Shape-matched List Skeleton for Verified Astrologers (Avatar + Online pill, Meta rows, Chat & Call buttons)
 */
export function VerifiedAstrologerListSkeleton({ count = 4 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ paddingTop: scaleHeight(6) }}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.astrologerCardSkeleton,
            {
              flexDirection: 'row',
              padding: scaleWidth(14),
              borderRadius: scaleWidth(16),
              marginBottom: scaleHeight(12),
            },
          ]}
        >
          <View style={{ alignItems: 'center', marginRight: scaleWidth(12) }}>
            <Skeleton width={scaleWidth(76)} height={scaleWidth(76)} circle />
            <Skeleton
              width={scaleWidth(56)}
              height={scaleHeight(18)}
              borderRadius={scaleWidth(10)}
              style={{ marginTop: scaleHeight(8) }}
            />
          </View>

          <View style={{ flex: 1, justifyContent: 'space-between', gap: scaleHeight(6) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(6) }}>
              <Skeleton width="58%" height={scaleHeight(16)} borderRadius={4} />
              <Skeleton width={scaleWidth(54)} height={scaleHeight(16)} borderRadius={8} />
            </View>
            <Skeleton width="76%" height={scaleHeight(12)} borderRadius={4} />
            <View style={{ flexDirection: 'row', gap: scaleWidth(12) }}>
              <Skeleton width="44%" height={scaleHeight(11)} borderRadius={4} />
              <Skeleton width="28%" height={scaleHeight(11)} borderRadius={4} />
            </View>
            <Skeleton width="32%" height={scaleHeight(12)} borderRadius={4} />
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: scaleHeight(4),
              }}
            >
              <Skeleton width="28%" height={scaleHeight(16)} borderRadius={4} />
              <View style={{ flexDirection: 'row', gap: scaleWidth(8) }}>
                <Skeleton width={scaleWidth(62)} height={scaleHeight(30)} borderRadius={scaleWidth(15)} />
                <Skeleton width={scaleWidth(62)} height={scaleHeight(30)} borderRadius={scaleWidth(15)} />
              </View>
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Shape-matched List Skeleton for AI Astrologers (Rounded-square avatar, rating, 1 Chat pill button)
 */
export function AiAstrologerListSkeleton({ count = 4 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ paddingTop: scaleHeight(6) }}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.astrologerCardSkeleton,
            {
              flexDirection: 'row',
              padding: scaleWidth(14),
              borderRadius: scaleWidth(16),
              marginBottom: scaleHeight(12),
            },
          ]}
        >
          <Skeleton
            width={scaleWidth(78)}
            height={scaleWidth(78)}
            borderRadius={scaleWidth(14)}
            style={{ marginRight: scaleWidth(12) }}
          />

          <View style={{ flex: 1, justifyContent: 'space-between', gap: scaleHeight(5) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Skeleton width="56%" height={scaleHeight(16)} borderRadius={4} />
              <Skeleton width={scaleWidth(64)} height={scaleHeight(16)} borderRadius={8} />
            </View>
            <Skeleton width="34%" height={scaleHeight(12)} borderRadius={4} />
            <Skeleton width="82%" height={scaleHeight(12)} borderRadius={4} />
            <Skeleton width="54%" height={scaleHeight(11)} borderRadius={4} />
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                alignItems: 'center',
                marginTop: scaleHeight(4),
              }}
            >
              <Skeleton width="30%" height={scaleHeight(16)} borderRadius={4} />
              <Skeleton width={scaleWidth(76)} height={scaleHeight(30)} borderRadius={scaleWidth(15)} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Horizontal Category Pills Shimmer Skeleton (used on Online Puja & Chadhava explore screens)
 */
export function HorizontalPillsSkeleton({
  count = 4,
  pillHeight = 34,
}: {
  count?: number;
  pillHeight?: number;
}): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();
  const widths = [64, 98, 114, 86, 94];

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(8) }}>
      {Array.from({ length: count }).map((_, idx) => (
        <Skeleton
          key={idx}
          width={scaleWidth(widths[idx % widths.length])}
          height={scaleHeight(pillHeight)}
          borderRadius={scaleWidth(18)}
        />
      ))}
    </View>
  );
}

/**
 * Full-width Horizontal Row Puja Card Skeleton (matches OnlinePujaExploreView & SavedPujasView)
 */
export function OnlinePujaRowSkeleton({ count = 3 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.pujaCardSkeleton,
            {
              flexDirection: 'row',
              borderRadius: scaleWidth(14),
              marginBottom: scaleHeight(14),
            },
          ]}
        >
          <Skeleton width={scaleWidth(110)} height={scaleHeight(112)} borderRadius={0} />
          <View
            style={{
              flex: 1,
              padding: scaleWidth(10),
              justifyContent: 'space-between',
              gap: scaleHeight(6),
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <Skeleton width="66%" height={scaleHeight(15)} borderRadius={4} />
              <Skeleton width={scaleWidth(48)} height={scaleHeight(16)} borderRadius={8} />
            </View>
            <View style={{ gap: scaleHeight(4) }}>
              <Skeleton width="92%" height={scaleHeight(11)} borderRadius={4} />
              <Skeleton width="68%" height={scaleHeight(11)} borderRadius={4} />
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: 2 }}>
              <Skeleton width="32%" height={scaleHeight(14)} borderRadius={4} />
              <Skeleton width={scaleWidth(88)} height={scaleHeight(28)} borderRadius={scaleWidth(8)} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Full-width Tall Catalog Card Skeleton (matches AllPujasView)
 */
export function CatalogPujaCardSkeleton({ count = 3 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.pujaCardSkeleton,
            {
              borderRadius: scaleWidth(16),
              marginBottom: scaleHeight(16),
            },
          ]}
        >
          <Skeleton width="100%" height={140} borderRadius={0} />
          <View style={{ padding: scaleWidth(14), gap: scaleHeight(8) }}>
            <Skeleton width="76%" height={scaleHeight(18)} borderRadius={5} />
            <Skeleton width="96%" height={scaleHeight(12)} borderRadius={4} />
            <Skeleton width="68%" height={scaleHeight(12)} borderRadius={4} />
            <View style={{ flexDirection: 'row', gap: scaleWidth(12), marginTop: scaleHeight(2) }}>
              <Skeleton width="42%" height={scaleHeight(12)} borderRadius={4} />
              <Skeleton width="34%" height={scaleHeight(12)} borderRadius={4} />
            </View>
            <Skeleton width="58%" height={scaleHeight(22)} borderRadius={6} />
            <View style={{ height: 1, backgroundColor: '#F3EFE6', marginVertical: scaleHeight(4) }} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <View style={{ gap: scaleHeight(4) }}>
                <Skeleton width={scaleWidth(44)} height={scaleHeight(10)} borderRadius={3} />
                <Skeleton width={scaleWidth(72)} height={scaleHeight(18)} borderRadius={4} />
              </View>
              <Skeleton width={scaleWidth(112)} height={scaleHeight(36)} borderRadius={scaleWidth(18)} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Editorial Full-width Chadhava Card Skeleton (matches ChadhavaExploreView)
 */
export function ChadhavaEditorialCardSkeleton({ count = 2 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight, contentWidth } = useResponsive();
  const coverHeight = Math.round(Math.min(scaleHeight(196), contentWidth * 0.52));

  return (
    <View>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.pujaCardSkeleton,
            {
              borderRadius: scaleWidth(16),
              marginBottom: scaleHeight(16),
            },
          ]}
        >
          <Skeleton width="100%" height={coverHeight} borderRadius={0} />
          <View style={{ padding: scaleWidth(14), gap: scaleHeight(8) }}>
            <Skeleton width="58%" height={scaleHeight(12)} borderRadius={4} />
            <Skeleton width="82%" height={scaleHeight(18)} borderRadius={5} />
            <Skeleton width="94%" height={scaleHeight(12)} borderRadius={4} />
            <Skeleton width="100%" height={scaleHeight(40)} borderRadius={scaleWidth(10)} />
            <Skeleton width="100%" height={scaleHeight(40)} borderRadius={scaleWidth(10)} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Full-width Horizontal Row Chadhava Catalog Card Skeleton (matches ChadhavaCatalogView)
 */
export function ChadhavaCatalogRowSkeleton({ count = 3 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            {
              flexDirection: 'row',
              borderRadius: scaleWidth(14),
              padding: scaleWidth(10),
              marginBottom: scaleHeight(12),
            },
          ]}
        >
          <Skeleton
            width={scaleWidth(94)}
            height={scaleHeight(98)}
            borderRadius={scaleWidth(10)}
          />
          <View style={{ flex: 1, marginLeft: scaleWidth(12), justifyContent: 'space-between', gap: scaleHeight(5) }}>
            <Skeleton width={scaleWidth(72)} height={scaleHeight(16)} borderRadius={6} />
            <Skeleton width="88%" height={scaleHeight(15)} borderRadius={4} />
            <Skeleton width="66%" height={scaleHeight(11)} borderRadius={4} />
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 2 }}>
              <Skeleton width="34%" height={scaleHeight(14)} borderRadius={4} />
              <Skeleton width={scaleWidth(104)} height={scaleHeight(28)} borderRadius={scaleWidth(14)} />
            </View>
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Full Chadhava Details Page Skeleton (matches ChadhavaDetailsView carousel, badges, schedule & highlights)
 */
export function ChadhavaDetailsSkeleton(): React.JSX.Element {
  const { scaleWidth, scaleHeight, horizontalPadding, contentWidth } = useResponsive();
  const slideHeight = Math.round(Math.min(scaleHeight(240), contentWidth * 0.62));

  return (
    <View style={{ flex: 1, backgroundColor: '#FAF7F2', paddingHorizontal: horizontalPadding, paddingTop: scaleHeight(10), gap: scaleHeight(12) }}>
      <Skeleton width="100%" height={slideHeight} borderRadius={scaleWidth(18)} />
      <Skeleton width="84%" height={scaleHeight(24)} borderRadius={6} />
      <Skeleton width="92%" height={scaleHeight(14)} borderRadius={4} />
      <Skeleton width="54%" height={scaleHeight(26)} borderRadius={scaleWidth(13)} />
      <View
        style={[
          styles.cardSkeleton,
          { padding: scaleWidth(12), borderRadius: scaleWidth(14), gap: scaleHeight(8) },
        ]}
      >
        <Skeleton width="76%" height={scaleHeight(13)} borderRadius={4} />
        <Skeleton width="68%" height={scaleHeight(13)} borderRadius={4} />
      </View>
      <Skeleton width="100%" height={scaleHeight(84)} borderRadius={scaleWidth(14)} />
      <View
        style={[
          styles.cardSkeleton,
          { padding: scaleWidth(14), borderRadius: scaleWidth(14), gap: scaleHeight(8) },
        ]}
      >
        <Skeleton width="42%" height={scaleHeight(16)} borderRadius={4} />
        <Skeleton width="100%" height={scaleHeight(12)} borderRadius={4} />
        <Skeleton width="90%" height={scaleHeight(12)} borderRadius={4} />
      </View>
    </View>
  );
}

/**
 * Shape-matched List Skeleton for My Puja Bookings & My Chadhava Offerings
 */
export function BookingListSkeleton({ count = 3 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(14) }}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            { padding: scaleWidth(16), borderRadius: scaleWidth(16), gap: scaleHeight(8) },
          ]}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' }}>
            <View style={{ flex: 1, marginRight: scaleWidth(10), gap: scaleHeight(5) }}>
              <Skeleton width="46%" height={scaleHeight(11)} borderRadius={4} />
              <Skeleton width="78%" height={scaleHeight(16)} borderRadius={4} />
              <Skeleton width="58%" height={scaleHeight(12)} borderRadius={4} />
            </View>
            <Skeleton width={scaleWidth(78)} height={scaleHeight(24)} borderRadius={scaleWidth(12)} />
          </View>
          <View style={{ height: 1, backgroundColor: '#F3EFE6', marginVertical: scaleHeight(4) }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Skeleton width="52%" height={scaleHeight(13)} borderRadius={4} />
            <Skeleton width="22%" height={scaleHeight(16)} borderRadius={4} />
          </View>
          <Skeleton width="66%" height={scaleHeight(12)} borderRadius={4} />
          <Skeleton width="100%" height={scaleHeight(44)} borderRadius={scaleWidth(10)} style={{ marginTop: scaleHeight(4) }} />
        </View>
      ))}
    </View>
  );
}

/**
 * Shape-matched List Skeleton for My Store Orders (matches MyOrdersView cards with item thumbs & total footer)
 */
export function OrderListSkeleton({ count = 3 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(14) }}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            { padding: scaleWidth(16), borderRadius: scaleWidth(16), gap: scaleHeight(10) },
          ]}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <View style={{ flex: 1, gap: scaleHeight(4) }}>
              <Skeleton width="56%" height={scaleHeight(12)} borderRadius={4} />
              <Skeleton width="28%" height={scaleHeight(14)} borderRadius={4} />
            </View>
            <Skeleton width={scaleWidth(80)} height={scaleHeight(24)} borderRadius={scaleWidth(12)} />
          </View>
          <View style={{ height: 1, backgroundColor: '#F3EFE6' }} />
          {[0, 1].map((itemIdx) => (
            <View key={itemIdx} style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(10) }}>
              <Skeleton width={scaleWidth(42)} height={scaleWidth(42)} borderRadius={scaleWidth(8)} />
              <Skeleton width="54%" height={scaleHeight(13)} borderRadius={4} />
              <Skeleton width="18%" height={scaleHeight(14)} borderRadius={4} style={{ marginLeft: 'auto' }} />
            </View>
          ))}
          <View style={{ height: 1, backgroundColor: '#F3EFE6' }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Skeleton width="30%" height={scaleHeight(12)} borderRadius={4} />
            <Skeleton width="24%" height={scaleHeight(16)} borderRadius={4} />
          </View>
        </View>
      ))}
    </View>
  );
}

/**
 * Shape-matched List Skeleton for My Chadhava Subscriptions (matches SubscriptionsScreen cards)
 */
export function SubscriptionListSkeleton({ count = 3 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(12) }}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            { padding: scaleWidth(14), borderRadius: scaleWidth(14), gap: scaleHeight(12) },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
            <Skeleton width={scaleWidth(56)} height={scaleWidth(56)} borderRadius={scaleWidth(10)} />
            <View style={{ flex: 1, marginLeft: scaleWidth(12), gap: scaleHeight(6) }}>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                <Skeleton width="62%" height={scaleHeight(15)} borderRadius={4} />
                <Skeleton width={scaleWidth(54)} height={scaleHeight(18)} borderRadius={scaleWidth(8)} />
              </View>
              <Skeleton width="50%" height={scaleHeight(13)} borderRadius={4} />
              <Skeleton width="44%" height={scaleHeight(14)} borderRadius={4} />
              <Skeleton width="56%" height={scaleHeight(11)} borderRadius={4} />
            </View>
          </View>
          <Skeleton width="100%" height={scaleHeight(38)} borderRadius={scaleWidth(10)} />
        </View>
      ))}
    </View>
  );
}

/**
 * Shape-matched List Skeleton for Saved Kundlis (matches SavedKundlisScreen cards with 3 pill tiles)
 */
export function SavedKundlisSkeleton({ count = 3 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(14) }}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            { padding: scaleWidth(16), borderRadius: scaleWidth(16), gap: scaleHeight(10) },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Skeleton width={scaleWidth(42)} height={scaleWidth(42)} borderRadius={scaleWidth(12)} />
            <View style={{ flex: 1, marginLeft: scaleWidth(12), gap: scaleHeight(5) }}>
              <Skeleton width="52%" height={scaleHeight(16)} borderRadius={4} />
              <Skeleton width="66%" height={scaleHeight(12)} borderRadius={4} />
              <Skeleton width="44%" height={scaleHeight(12)} borderRadius={4} />
            </View>
            <Skeleton width={scaleWidth(24)} height={scaleWidth(24)} circle />
          </View>
          <View style={{ height: 1, backgroundColor: '#F3EFE6' }} />
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: scaleWidth(8) }}>
            {[0, 1, 2].map((col) => (
              <View
                key={col}
                style={{
                  flex: 1,
                  backgroundColor: '#FAF7F2',
                  borderRadius: scaleWidth(10),
                  padding: scaleWidth(8),
                  gap: scaleHeight(4),
                }}
              >
                <Skeleton width="55%" height={scaleHeight(10)} borderRadius={3} />
                <Skeleton width="82%" height={scaleHeight(13)} borderRadius={4} />
              </View>
            ))}
          </View>
          <Skeleton width="38%" height={scaleHeight(13)} borderRadius={4} />
        </View>
      ))}
    </View>
  );
}

/**
 * Shape-matched Coupon Cards Skeleton (matches CouponCodeBox Available Coupons Modal)
 */
export function CouponListSkeleton({ count = 3 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ paddingHorizontal: scaleWidth(16), paddingBottom: scaleHeight(22), gap: scaleHeight(10) }}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            { padding: scaleWidth(12), borderRadius: scaleWidth(12), gap: scaleHeight(8) },
          ]}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Skeleton width={scaleWidth(92)} height={scaleHeight(26)} borderRadius={scaleWidth(8)} />
            <Skeleton width={scaleWidth(72)} height={scaleHeight(28)} borderRadius={scaleWidth(14)} />
          </View>
          <Skeleton width="64%" height={scaleHeight(15)} borderRadius={4} />
          <Skeleton width="80%" height={scaleHeight(12)} borderRadius={4} />
        </View>
      ))}
    </View>
  );
}

/**
 * Shape-matched History Skeleton for Past Palm Readings (matches PalmReadingScreen historyCard)
 */
export function PalmHistorySkeleton({ count = 2 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ marginTop: scaleHeight(22) }}>
      <Skeleton width="54%" height={scaleHeight(16)} borderRadius={4} style={{ marginBottom: scaleHeight(10) }} />
      <View style={{ gap: scaleHeight(8) }}>
        {Array.from({ length: count }).map((_, idx) => (
          <View
            key={idx}
            style={[
              styles.cardSkeleton,
              {
                flexDirection: 'row',
                alignItems: 'center',
                padding: scaleWidth(12),
                borderRadius: scaleWidth(12),
              },
            ]}
          >
            <Skeleton width={scaleWidth(44)} height={scaleWidth(44)} borderRadius={scaleWidth(10)} />
            <View style={{ flex: 1, marginLeft: scaleWidth(10), gap: scaleHeight(5) }}>
              <Skeleton width="62%" height={scaleHeight(14)} borderRadius={4} />
              <Skeleton width="44%" height={scaleHeight(11)} borderRadius={4} />
            </View>
            <Skeleton width={scaleWidth(16)} height={scaleWidth(16)} circle />
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * Shape-matched Wallet Transaction History Skeleton (matches SettingsScreen txCard)
 */
export function TransactionListSkeleton({ count = 4 }: { count?: number }): React.JSX.Element {
  const { scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={{ gap: scaleHeight(10) }}>
      {Array.from({ length: count }).map((_, idx) => (
        <View
          key={idx}
          style={[
            styles.cardSkeleton,
            { padding: scaleWidth(12), borderRadius: scaleWidth(12), gap: scaleHeight(8) },
          ]}
        >
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Skeleton width="58%" height={scaleHeight(14)} borderRadius={4} />
            <Skeleton width="22%" height={scaleHeight(15)} borderRadius={4} />
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Skeleton width="40%" height={scaleHeight(11)} borderRadius={4} />
            <Skeleton width={scaleWidth(62)} height={scaleHeight(18)} borderRadius={scaleWidth(6)} />
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  skeletonBase: {
    backgroundColor: '#EBE3D7',
  },
  astrologerCardSkeleton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE4',
  },
  pujaCardSkeleton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE4',
    overflow: 'hidden',
  },
  productCardSkeleton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE4',
    overflow: 'hidden',
  },
  cardSkeleton: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE4',
  },
});

