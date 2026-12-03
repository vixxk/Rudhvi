import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
import { AstrologyTranslationDictionary } from '../../../../i18n/astrologyTranslations';

interface KundliHeroBannerProps {
  strings: AstrologyTranslationDictionary;
}

export const KundliHeroBanner: React.FC<KundliHeroBannerProps> = ({ strings }) => {
  const { scaleWidth, scaleHeight, scaleFont, contentWidth } = useResponsive();
  const bannerHeight = Math.round(contentWidth * 0.46);

  return (
    <View style={[styles.cardContainer, { borderRadius: scaleWidth(16), height: bannerHeight }]}>
      <Image
        source={require('../../../../../assets/dashboard/kundli.jpg')}
        style={[
          styles.squareImage,
          {
            width: bannerHeight,
            height: bannerHeight,
          },
        ]}
        resizeMode="cover"
      />
      <LinearGradient
        colors={[
          '#FFF9EE',
          '#FFF9EE',
          'rgba(255, 249, 238, 0.82)',
          'rgba(255, 249, 238, 0)',
        ]}
        locations={[0, 0.46, 0.62, 0.84]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 1, y: 0.5 }}
        style={[styles.gradientOverlay, { paddingHorizontal: scaleWidth(16) }]}
      >
        <View style={styles.textContainer}>
          <Text style={[styles.heroTag, { fontSize: scaleFont(11) }]}>
            {strings.kundliHeroTag}
          </Text>
          <Text style={[styles.heroTitle, { fontSize: scaleFont(24), lineHeight: scaleFont(28) }]}>
            {strings.kundliTitle}
          </Text>
          <Text
            style={[
              styles.heroSubtitle,
              { fontSize: scaleFont(12), lineHeight: scaleFont(17), marginTop: scaleHeight(4) },
            ]}
          >
            {strings.kundliSubtitle}
          </Text>
        </View>
      </LinearGradient>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    overflow: 'hidden',
    backgroundColor: '#FFF9EE',
    borderWidth: 1,
    borderColor: '#F3E5C8',
    position: 'relative',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  squareImage: {
    position: 'absolute',
    right: 0,
    top: 0,
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFill,
    flexDirection: 'row',
    alignItems: 'center',
  },
  textContainer: {
    width: '60%',
  },
  heroTag: {
    fontFamily: typography.sansBold,
    color: '#D48806',
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontFamily: typography.serifBold,
    fontWeight: '700',
    color: '#800000',
    marginTop: 4,
  },
  heroSubtitle: {
    fontFamily: typography.sansMedium,
    color: '#4B6B94',
    fontWeight: '500',
  },
});
