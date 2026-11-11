import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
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
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();

  return (
    <View style={[styles.bannerContainer, { height: scaleHeight(154), borderRadius: scaleWidth(16) }]}>
      {/* Background Image spanning full card */}
      <Image
        source={require('../../../../../assets/shop/shop_hero_banner_exact.jpg')}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
      />

      {/* Left Content Column */}
      <View style={[styles.contentCol, { left: scaleWidth(16), width: '52%' }]}>
        <Text
          style={[
            styles.heading,
            {
              fontSize: scaleFont(21),
              lineHeight: scaleFont(25),
            },
          ]}
        >
          {strings.heroEverythingPuja}
        </Text>

        <Text
          style={[
            styles.subheading,
            {
              fontSize: scaleFont(11.5),
              lineHeight: scaleFont(15),
              marginTop: scaleHeight(3),
              marginBottom: scaleHeight(10),
            },
          ]}
        >
          {strings.heroCuratedEssentials}
        </Text>

        <TouchableOpacity
          activeOpacity={0.88}
          onPress={onShopNowPress}
          style={[
            styles.shopNowBtn,
            {
              borderRadius: scaleWidth(18),
              paddingHorizontal: scaleWidth(14),
              paddingVertical: scaleHeight(6.5),
            },
          ]}
        >
          <Text style={[styles.shopNowText, { fontSize: scaleFont(12) }]}>
            {strings.shopNow}
          </Text>
          <Ionicons
            name="arrow-forward"
            size={scaleFont(12)}
            color="#FFFFFF"
            style={{ marginLeft: scaleWidth(5) }}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    overflow: 'hidden',
    position: 'relative',
    justifyContent: 'center',
    backgroundColor: '#FDFBF7',
    borderWidth: 1,
    borderColor: '#EFE7DB',
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 5,
    elevation: 2,
  },
  contentCol: {
    position: 'absolute',
    zIndex: 2,
  },
  heading: {
    fontFamily: typography.serifBold,
    color: '#7A0E18',
    letterSpacing: -0.3,
    fontWeight: '700',
  },
  subheading: {
    fontFamily: typography.sansRegular,
    color: '#61584F',
  },
  shopNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#8B0D18',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 2,
  },
  shopNowText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
