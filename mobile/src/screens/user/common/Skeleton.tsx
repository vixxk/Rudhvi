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
});

