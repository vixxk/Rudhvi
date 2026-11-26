import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface ShopHeroBannerProps {
  onShopNowPress?: () => void;
  strings: TranslationDictionary;
}

export default function ShopHeroBanner({
  onShopNowPress,
  strings,
}: ShopHeroBannerProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, contentWidth } = useResponsive();
  const bannerHeight = Math.round(contentWidth * (585 / 1376));

  return (
    <TouchableOpacity
      activeOpacity={0.92}
      onPress={onShopNowPress}
      style={[
        styles.bannerContainer,
        {
          height: bannerHeight,
          borderRadius: scaleWidth(16),
        },
      ]}
      accessibilityRole="button"
      accessibilityLabel={strings.heroEverythingPuja}
    >
      {/* Background Image: Wide panoramic framing, perfectly proportioned without excessive zoom */}
      <Image
        source={require('../../../../../assets/shop/shop_hero_banner_exact.jpg')}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
      />

      {/* Soft left gradient wash for crystal-clear text readability without a hard vertical edge */}
      <LinearGradient
        colors={[
          'rgba(255, 250, 242, 0.94)',
          'rgba(255, 250, 242, 0.82)',
          'rgba(255, 250, 242, 0.35)',
          'transparent',
        ]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 0.92, y: 0.5 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Left Content Column */}
      <View style={[styles.contentCol, { left: scaleWidth(16), width: '52%' }]}>
        <Text
          style={[
            styles.heading,
            {
              fontSize: scaleFont(20),
              lineHeight: scaleFont(24),
            },
          ]}
          numberOfLines={2}
        >
          {strings.heroEverythingPuja}
        </Text>

        <Text
          style={[
            styles.subheading,
            {
              fontSize: scaleFont(11.5),
              lineHeight: scaleFont(15),
              marginTop: scaleHeight(4),
            },
          ]}
          numberOfLines={2}
        >
          {strings.heroCuratedEssentials}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    backgroundColor: '#FAF5EE',
    borderWidth: 1,
    borderColor: '#EFE7DB',
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 3,
  },
  contentCol: {
    position: 'absolute',
    zIndex: 2,
    justifyContent: 'center',
  },
  heading: {
    fontFamily: typography.serifBold,
    color: '#7A0E18',
    letterSpacing: -0.3,
    fontWeight: '700',
  },
  subheading: {
    fontFamily: typography.sansRegular,
    color: '#5C4A3A',
  },
});
