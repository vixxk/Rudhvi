import React, { useMemo } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';

export interface HeroBannerProps {
  banner?: {
    headline?: string;
    tag?: string;
    cta?: string;
  };
  currentLanguage?: string;
  onExplorePress?: () => void;
}

export default function HeroBanner({
  banner,
  currentLanguage = 'English',
  onExplorePress,
}: HeroBannerProps): React.JSX.Element {
  const { scaleFont, scaleWidth, contentWidth } = useResponsive();
  const rev = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);
  const bannerHeight = Math.round(contentWidth * (768 / 1376));

  const headline = banner?.headline || rev.heroBannerHeadline;
  const subText = banner?.tag || rev.heroBannerTags;
  const rawCta = banner?.cta || rev.heroExploreNow;
  // Cleanly strip any trailing arrows so exactly one right arrow icon renders
  const cta = rawCta.replace(/[→\->>]+$/, '').trim();

  return (
    <View style={[styles.cardContainer, { height: bannerHeight }]}>
      <Image
        source={require('../../../../../assets/dashboard/shiva_hero_banner.jpg')}
        style={StyleSheet.absoluteFill}
        resizeMode="cover"
      />

      <LinearGradient
        colors={[
          'rgba(255, 248, 240, 0.96)',
          'rgba(255, 245, 235, 0.86)',
          'rgba(255, 240, 225, 0.45)',
          'transparent',
        ]}
        start={{ x: 0, y: 0.5 }}
        end={{ x: 0.95, y: 0.5 }}
        style={styles.gradientOverlay}
      />

      <View style={[styles.contentContainer, { paddingHorizontal: scaleWidth(16) }]}>
        <Text
          style={[
            styles.headingText,
            {
              fontSize: scaleFont(21),
              lineHeight: scaleFont(26),
            },
          ]}
        >
          {headline}
        </Text>

        <Text
          style={[
            styles.subText,
            {
              fontSize: scaleFont(11),
              marginTop: scaleWidth(6),
            },
          ]}
        >
          {subText}
        </Text>

        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onExplorePress}
          style={[
            styles.exploreButton,
            {
              marginTop: scaleWidth(10),
              paddingVertical: scaleWidth(7),
              paddingHorizontal: scaleWidth(16),
            },
          ]}
        >
          <Text
            style={[
              styles.exploreButtonText,
              {
                fontSize: scaleFont(12.5),
                lineHeight: scaleFont(16),
              },
            ]}
          >
            {cta}
          </Text>
          <Ionicons
            name="arrow-forward"
            size={scaleFont(14)}
            color="#FFFFFF"
            style={{ marginLeft: scaleWidth(6) }}
          />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    width: '100%',
    borderRadius: 18,
    overflow: 'hidden',
    position: 'relative',
    backgroundColor: '#FFF4E8',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    borderWidth: 1,
    borderColor: '#F6E5D4',
  },
  gradientOverlay: {
    ...StyleSheet.absoluteFill,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'flex-start',
    zIndex: 2,
    maxWidth: '68%',
  },
  headingText: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: -0.2,
  },
  subText: {
    fontFamily: typography.sansSemiBold,
    color: colors.textDark,
    letterSpacing: 0.2,
  },
  exploreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-start',
    backgroundColor: colors.primary,
    borderRadius: 22,
    elevation: 1,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  exploreButtonText: {
    fontFamily: typography.sansSemiBold,
    color: '#FFFFFF',
    fontWeight: '600',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});
