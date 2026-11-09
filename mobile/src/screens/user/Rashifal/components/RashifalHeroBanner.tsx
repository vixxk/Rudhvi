import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';
import { useResponsive } from '../../../../theme/useResponsive';
import { AstrologyTranslationDictionary } from '../../../../i18n/astrologyTranslations';

interface RashifalHeroBannerProps {
  strings: AstrologyTranslationDictionary;
}

export const RashifalHeroBanner: React.FC<RashifalHeroBannerProps> = ({ strings }) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();

  return (
    <View style={[styles.cardContainer, { borderRadius: scaleWidth(16), height: scaleHeight(170) }]}>
      <Image
        source={require('../../../../../assets/dashboard/rashifal.jpg')}
        style={styles.backgroundImage}
        resizeMode="cover"
      />
      <View style={styles.gradientOverlay}>
        <View style={styles.textContainer}>
          <Text style={[styles.heroTag, { fontSize: scaleFont(11) }]}>
            {strings.rashifalHeroTag}
          </Text>
          <Text style={[styles.heroTitle, { fontSize: scaleFont(26), lineHeight: scaleFont(30) }]}>
            {strings.rashifalTitle}
          </Text>
          <Text style={[styles.heroSubtitle, { fontSize: scaleFont(12.5), marginTop: scaleHeight(4) }]}>
            {strings.rashifalSubtitle}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  cardContainer: {
    overflow: 'hidden',
    backgroundColor: '#FFF7E6',
    borderWidth: 1,
    borderColor: '#F3E5C8',
    position: 'relative',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 3 },
  },
  backgroundImage: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: '56%',
    height: '100%',
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(255, 252, 245, 0.88)',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
  },
  textContainer: {
    width: '64%',
  },
  heroTag: {
    color: '#D48806',
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  heroTitle: {
    fontFamily: 'serif',
    fontWeight: '800',
    color: '#800000',
    marginTop: 4,
  },
  heroSubtitle: {
    color: '#4B6B94',
    fontWeight: '500',
    lineHeight: 18,
  },
});
