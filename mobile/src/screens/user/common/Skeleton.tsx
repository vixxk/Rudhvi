import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, ViewStyle } from 'react-native';
import { useResponsive } from '../../../theme/useResponsive';

interface SkeletonProps {
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  style?: ViewStyle | ViewStyle[];
  circle?: boolean;
}

export function Skeleton({
  width = '100%',
  height = 16,
  borderRadius = 6,
  style,
  circle = false,
}: SkeletonProps): React.JSX.Element {
  const opacityAnim = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(opacityAnim, {
          toValue: 0.85,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacityAnim, {
          toValue: 0.35,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [opacityAnim]);

  const computedWidth = circle ? height : width;
  const computedRadius = circle ? (typeof height === 'number' ? height / 2 : 20) : borderRadius;

  return (
    <Animated.View
      style={[
        styles.skeletonBase,
        {
          width: computedWidth as any,
          height: height as any,
          borderRadius: computedRadius,
          opacity: opacityAnim,
        },
        style,
      ]}
    />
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

  const barHeight = scaleHeight(28);
  const barRadius = scaleWidth(12);
  const verticalBarHeight = scaleHeight(146);
  const verticalBarWidth = scaleWidth(62);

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

const styles = StyleSheet.create({
  skeletonBase: {
    backgroundColor: '#E8E2D9',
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

