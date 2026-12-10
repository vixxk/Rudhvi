import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

export interface AdBannerItem {
  id: string;
  title?: string;
  headline?: string;
  tag?: string;
  cta?: string;
  image?: any;
  linksTo?: string;
  actionRoute?: string;
  enabled?: boolean;
}

export const DEFAULT_PROMOTIONAL_ADS: AdBannerItem[] = [];

interface PromotionalAdsCarouselProps {
  banners?: AdBannerItem[];
  onBannerPress?: (banner: AdBannerItem) => void;
  onExplorePress?: () => void;
}

export default function PromotionalAdsCarousel({
  banners,
  onBannerPress,
  onExplorePress,
}: PromotionalAdsCarouselProps): React.JSX.Element | null {
  const { scaleFont, scaleWidth, contentWidth, heroBannerHeight } = useResponsive();

  // Exactly half the height/length of the hero section as requested
  const promoHeight = Math.round(heroBannerHeight * 0.5);

  const scrollRef = useRef<any>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [measuredSlideWidth, setMeasuredSlideWidth] = useState(0);
  const slideWidth = measuredSlideWidth > 0 ? measuredSlideWidth : contentWidth;

  // Consolidate banner items (from banners array, strictly no dummy fallbacks)
  const items: AdBannerItem[] = React.useMemo(() => {
    if (banners && Array.isArray(banners) && banners.length > 0) {
      const active = banners.filter((b) => b.enabled !== false && Boolean(b.image));
      return active;
    }
    return [];
  }, [banners]);

  // Automatic carousel slide timer (every 5 seconds)
  useEffect(() => {
    if (items.length <= 1 || slideWidth <= 0) return;

    const timer = setInterval(() => {
      setActiveIndex((prevIndex) => {
        const nextIndex = (prevIndex + 1) % items.length;
        scrollRef.current?.scrollTo({
          x: nextIndex * slideWidth,
          animated: true,
        });
        return nextIndex;
      });
    }, 5000);

    return () => clearInterval(timer);
  }, [items.length, slideWidth]);

  const handleScroll = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const scrollOffset = event.nativeEvent.contentOffset.x;
    const index = Math.round(scrollOffset / (slideWidth || 1));
    if (index !== activeIndex && index >= 0 && index < items.length) {
      setActiveIndex(index);
    }
  };

  const resolveBannerImage = (img: any) => {
    if (!img) return require('../../../../../assets/dashboard/shiva_hero_banner.jpg');
    if (typeof img === 'string') {
      if (
        img.startsWith('http://') ||
        img.startsWith('https://') ||
        img.startsWith('data:') ||
        img.startsWith('file://')
      ) {
        return { uri: img };
      }
      if (img.includes('shiva') || img.includes('hero')) {
        return require('../../../../../assets/dashboard/shiva_hero_banner.jpg');
      }
      if (img.includes('kali') || img.includes('puja')) {
        return require('../../../../../assets/dashboard/maa_kali_puja.jpg');
      }
      if (img.includes('samagri') || img.includes('store') || img.includes('shop') || img.includes('lakshmi')) {
        return require('../../../../../assets/dashboard/lakshmi_puja.jpg');
      }
      return { uri: img };
    }
    return img;
  };

  const handlePressItem = (item: AdBannerItem) => {
    if (onBannerPress) {
      onBannerPress(item);
    } else if (onExplorePress) {
      onExplorePress();
    }
  };

  if (!items || items.length === 0) return null;

  return (
    <View style={[styles.outerContainer, { width: contentWidth, height: promoHeight, marginBottom: scaleWidth(10) }]}>
      <View
        style={{ width: '100%', height: '100%' }}
        onLayout={(e) => {
          const w = e.nativeEvent.layout.width;
          if (w > 0 && Math.abs(w - measuredSlideWidth) > 0.5) {
            setMeasuredSlideWidth(w);
          }
        }}
      >
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          snapToInterval={slideWidth}
          snapToAlignment="start"
          disableIntervalMomentum
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleScroll}
          decelerationRate="fast"
          style={[styles.scrollView, { width: slideWidth, height: promoHeight }]}
        >
          {items.map((item, index) => {
            const resolvedImg = resolveBannerImage(item.image);
            if (!resolvedImg) return null;

            return (
              <TouchableOpacity
                key={item.id || `promo-${index}`}
                activeOpacity={0.92}
                onPress={() => handlePressItem(item)}
                style={[styles.slideCard, { width: slideWidth, height: promoHeight }]}
              >
                {/* Only Image - No text, gradient, or overlays */}
                <Image
                  source={resolvedImg}
                  style={styles.bgImage}
                  resizeMode="cover"
                />
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Pagination Dots (bottom center) */}
      {items.length > 1 && (
        <View style={styles.paginationRow}>
          {items.map((_, dotIndex) => (
            <View
              key={dotIndex}
              style={[
                styles.dot,
                {
                  width: activeIndex === dotIndex ? scaleWidth(14) : scaleWidth(4),
                  height: scaleWidth(4),
                  borderRadius: scaleWidth(2),
                  backgroundColor:
                    activeIndex === dotIndex ? '#F59E0B' : 'rgba(255, 255, 255, 0.5)',
                },
              ]}
            />
          ))}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  outerContainer: {
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#1E293B',
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: '#F6E5D4',
  },
  scrollView: {
    flex: 1,
  },
  slideCard: {
    position: 'relative',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  bgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '100%',
    height: '100%',
  },
  gradientOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    width: '90%',
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
    zIndex: 2,
    maxWidth: '72%',
  },
  tagBadge: {
    backgroundColor: 'rgba(245, 158, 11, 0.22)',
    borderRadius: 4,
    borderWidth: 0.8,
    borderColor: '#F59E0B',
    alignSelf: 'flex-start',
  },
  tagText: {
    fontFamily: typography.sansSemiBold,
    color: '#FDE68A',
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  headingText: {
    fontFamily: typography.serifBold,
    color: '#FFFFFF',
    letterSpacing: -0.2,
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    borderRadius: 20,
    elevation: 2,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  exploreButtonText: {
    fontFamily: typography.sansSemiBold,
    color: '#FFFFFF',
    fontWeight: '700',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  paginationRow: {
    position: 'absolute',
    bottom: 8,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
    zIndex: 5,
  },
  dot: {},
});

