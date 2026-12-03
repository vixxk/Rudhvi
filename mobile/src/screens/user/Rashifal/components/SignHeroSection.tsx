import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import Svg, { Circle, Path, G } from 'react-native-svg';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
import { ZodiacSign } from '../rashifalData';
import { ZodiacVectorIcon } from './ZodiacVectorIcon';

interface SignHeroSectionProps {
  sign: ZodiacSign;
  isUserMoonSign?: boolean;
  moonSignLabel?: string;
}

export const SignHeroSection: React.FC<SignHeroSectionProps> = ({
  sign,
  isUserMoonSign = false,
  moonSignLabel,
}) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const avatarSize = scaleWidth(72);
  const avatarWrapSize = scaleWidth(94);

  return (
    <View
      style={[
        styles.outerWrapper,
        {
          paddingHorizontal: horizontalPadding,
          marginTop: scaleHeight(4),
          marginBottom: scaleHeight(10),
        },
      ]}
    >
      <View
        style={[
          styles.heroCard,
          {
            borderRadius: scaleWidth(18),
            paddingHorizontal: scaleWidth(16),
            paddingVertical: scaleHeight(14),
            borderColor: '#EFE7DA',
          },
        ]}
      >
        {/* Subtle Accent Top-Left Tint */}
        <LinearGradient
          colors={[sign.theme.lightBg, '#FFFFFF']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />

        {/* Left Info: Moon Badge + Title + Vedic Subline + Date Range */}
        <View style={[styles.leftInfo, { paddingRight: scaleWidth(10) }]}>
          {isUserMoonSign && !!moonSignLabel && (
            <View
              style={[
                styles.moonTagPill,
                {
                  paddingHorizontal: scaleWidth(8),
                  paddingVertical: scaleHeight(3),
                  borderRadius: scaleWidth(10),
                  marginBottom: scaleHeight(6),
                },
              ]}
            >
              <Ionicons name="moon" size={scaleFont(10.5)} color="#7A0E18" />
              <Text
                numberOfLines={1}
                style={[styles.moonTagText, { fontSize: scaleFont(10) }]}
              >
                {moonSignLabel}
              </Text>
            </View>
          )}

          <View style={styles.titleRow}>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.85}
              style={[
                styles.signTitle,
                {
                  fontSize: scaleFont(28),
                  fontFamily: typography.serifBold,
                },
              ]}
            >
              {sign.name}
            </Text>
            <Text
              style={[
                styles.signSymbol,
                {
                  fontSize: scaleFont(22),
                  color: sign.theme.primary,
                  marginLeft: scaleWidth(6),
                },
              ]}
            >
              {sign.symbol}
            </Text>
          </View>

          <Text
            numberOfLines={1}
            style={[
              styles.vedicMetaText,
              {
                fontSize: scaleFont(12.5),
                color: sign.theme.primary,
                marginTop: scaleHeight(2),
              },
            ]}
          >
            {sign.sanskritName} • {sign.ruler}
          </Text>

          <View style={[styles.datePill, { marginTop: scaleHeight(6), paddingHorizontal: scaleWidth(8), paddingVertical: scaleHeight(3), borderRadius: scaleWidth(8) }]}>
            <Ionicons name="calendar-outline" size={scaleFont(11.5)} color="#64748B" />
            <Text
              style={[
                styles.dateRangeText,
                {
                  fontSize: scaleFont(11.5),
                  marginLeft: scaleWidth(5),
                },
              ]}
            >
              {sign.dateRange}
            </Text>
          </View>
        </View>

        {/* Right: Circular Celestial Avatar with Mandala Watermark */}
        <View
          style={[
            styles.avatarWrapper,
            {
              width: avatarWrapSize,
              height: avatarWrapSize,
            },
          ]}
        >
          {/* Background Mandala Petals Watermark */}
          <View style={styles.mandalaWatermark}>
            <Svg width={avatarWrapSize + scaleWidth(10)} height={avatarWrapSize + scaleWidth(10)} viewBox="0 0 100 100">
              <G stroke="#D9C5A0" strokeWidth="0.8" fill="none" opacity="0.55">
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
                borderColor: sign.theme.primary + '38',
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
              <ZodiacVectorIcon id={sign.id} size={scaleWidth(42)} color="#FFFFFF" />
            </LinearGradient>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerWrapper: {
    width: '100%',
  },
  heroCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  leftInfo: {
    flex: 1,
    justifyContent: 'center',
    zIndex: 2,
  },
  moonTagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 4,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  moonTagText: {
    fontFamily: typography.sansBold,
    color: '#7A0E18',
    fontWeight: '700',
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  signTitle: {
    color: '#1C1917',
    fontWeight: '700',
    letterSpacing: -0.3,
  },
  signSymbol: {
    fontWeight: '700',
  },
  vedicMetaText: {
    fontFamily: typography.sansSemiBold,
    fontWeight: '600',
  },
  datePill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    backgroundColor: '#F8F5EE',
    borderWidth: 1,
    borderColor: '#EFE7DA',
  },
  dateRangeText: {
    fontFamily: typography.sansMedium,
    fontVariant: ['tabular-nums'],
    color: '#57534E',
    fontWeight: '500',
  },
  avatarWrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    zIndex: 2,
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

