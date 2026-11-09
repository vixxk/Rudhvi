import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Svg, { Circle, Path, G } from 'react-native-svg';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
import { ZodiacSign } from '../rashifalData';
import { ZodiacVectorIcon } from './ZodiacVectorIcon';

interface SignHeroSectionProps {
  sign: ZodiacSign;
}

export const SignHeroSection: React.FC<SignHeroSectionProps> = ({ sign }) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const avatarSize = scaleWidth(78);

  return (
    <View
      style={[
        styles.heroContainer,
        {
          paddingHorizontal: horizontalPadding,
          marginTop: scaleHeight(12),
          marginBottom: scaleHeight(16),
        },
      ]}
    >
      {/* Left Info: Title + Date Range */}
      <View style={styles.leftInfo}>
        <View style={styles.titleRow}>
          <Text
            style={[
              styles.signTitle,
              {
                fontSize: scaleFont(32),
                fontFamily: typography.serifBold || 'serif',
              },
            ]}
          >
            {sign.name}
          </Text>
          <Text
            style={[
              styles.signSymbol,
              {
                fontSize: scaleFont(26),
                marginLeft: scaleWidth(8),
              },
            ]}
          >
            {sign.symbol}
          </Text>
        </View>

        <Text
          style={[
            styles.dateRangeText,
            {
              fontSize: scaleFont(14),
              marginTop: scaleHeight(4),
            },
          ]}
        >
          {sign.dateRange}
        </Text>
      </View>

      {/* Right: Circular Celestial Avatar with Mandala Watermark */}
      <View style={styles.avatarWrapper}>
        {/* Background Mandala Petals Watermark */}
        <View style={styles.mandalaWatermark}>
          <Svg width={scaleWidth(110)} height={scaleWidth(110)} viewBox="0 0 100 100">
            <G stroke="#E2D4B7" strokeWidth="0.8" fill="none" opacity="0.5">
              <Circle cx="50" cy="50" r="48" />
              <Circle cx="50" cy="50" r="40" />
              <Circle cx="50" cy="50" r="32" />
              <Path d="M 50 2 C 55 25 55 75 50 98" />
              <Path d="M 50 2 C 45 25 45 75 50 98" />
              <Path d="M 2 50 C 25 55 75 55 98 50" />
              <Path d="M 2 50 C 25 45 75 45 98 50" />
              <Path d="M 16 16 C 35 35 65 65 84 84" />
              <Path d="M 84 16 C 65 35 35 65 16 84" />
            </G>
          </Svg>
        </View>

        {/* Outer Halo Ring */}
        <View
          style={[
            styles.avatarGlowRing,
            {
              width: avatarSize + scaleWidth(10),
              height: avatarSize + scaleWidth(10),
              borderRadius: (avatarSize + scaleWidth(10)) / 2,
              borderColor: sign.theme.primary + '33',
            },
          ]}
        >
          {/* Celestial Circle Avatar */}
          <LinearGradient
            colors={sign.theme.gradient}
            start={{ x: 0.1, y: 0.1 }}
            end={{ x: 0.9, y: 0.9 }}
            style={[
              styles.avatarGradient,
              {
                width: avatarSize,
                height: avatarSize,
                borderRadius: avatarSize / 2,
              },
            ]}
          >
            <ZodiacVectorIcon id={sign.id} size={scaleWidth(46)} color="#FFFFFF" />
          </LinearGradient>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  heroContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'relative',
  },
  leftInfo: {
    flex: 1,
    justifyContent: 'center',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  signTitle: {
    color: '#0F172A',
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  signSymbol: {
    color: '#0F172A',
  },
  dateRangeText: {
    color: '#64748B',
    fontWeight: '500',
  },
  avatarWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    width: 100,
    height: 100,
  },
  mandalaWatermark: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  avatarGlowRing: {
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 2,
  },
  avatarGradient: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.22,
    shadowRadius: 6,
    elevation: 5,
  },
});

