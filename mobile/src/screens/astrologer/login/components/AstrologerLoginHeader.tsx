import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  Image,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { AstrologerPortalTranslationDictionary } from '../../../../i18n/astrologerPortalTranslations';

interface AstrologerLoginHeaderProps {
  strings: AstrologerPortalTranslationDictionary;
  onBack?: () => void;
  currentLanguage?: string;
  onLanguageChange?: (lang: string) => void;
}

export const AstrologerLoginHeader: React.FC<AstrologerLoginHeaderProps> = ({
  strings,
  onBack,
}) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  return (
    <View style={styles.container}>
      {/* Top Bar: Back | Brand | Balancer */}
      <View style={[styles.brandHeader, { paddingHorizontal: horizontalPadding }]}>
        {onBack ? (
          <TouchableOpacity
            onPress={onBack}
            style={[styles.backButton, { width: scaleWidth(36), height: scaleWidth(36) }]}
            activeOpacity={0.7}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="arrow-back" size={scaleFont(20)} color={colors.primary} />
          </TouchableOpacity>
        ) : (
          <View style={{ width: scaleWidth(36) }} />
        )}

        <View style={styles.brandRow}>
          <Text style={[styles.sunIcon, { fontSize: scaleFont(22), marginRight: scaleWidth(6) }]}>🔆</Text>
          <Text style={[styles.brandText, { fontSize: scaleFont(22) }]}>Rudhvi</Text>
        </View>

        {/* Right Balancer to keep Brand centered */}
        <View style={{ width: scaleWidth(36) }} />
      </View>

      {/* Hero Overline, Title & Subtitle */}
      <View style={[styles.textContainer, { paddingHorizontal: horizontalPadding, marginTop: scaleHeight(8) }]}>
        <View style={styles.overlineRow}>
          <View style={styles.ornamentLine} />
          <Text style={[styles.overlineText, { fontSize: scaleFont(11), marginHorizontal: scaleWidth(8) }]}>
            {strings.astrologerPartnerPortal}
          </Text>
          <View style={styles.ornamentLine} />
        </View>

        <Text style={[styles.welcomeTitle, { fontSize: scaleFont(28), marginVertical: scaleHeight(4) }]}>
          {strings.welcomeBack}
        </Text>

        <Text style={[styles.subtitleText, { fontSize: scaleFont(13.5), marginBottom: scaleHeight(12) }]}>
          {strings.signInSubtitle}
        </Text>
      </View>

      {/* Hero Sacred Imagery */}
      <View style={[styles.heroImageWrapper, { height: scaleHeight(160) }]}>
        <Image
          source={require('../../../../../assets/astrologers/portal_hero.jpg')}
          style={styles.heroImage}
          resizeMode="cover"
        />
        <View style={styles.bottomShadowGradient} />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
  },
  brandHeader: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
  },
  backButton: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 18,
    backgroundColor: 'rgba(158, 27, 34, 0.06)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sunIcon: {
    color: '#E07A00',
  },
  brandText: {
    fontFamily: typography.serifBold,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.5,
    includeFontPadding: false,
  },
  textContainer: {
    alignItems: 'center',
  },
  overlineRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: '100%',
    justifyContent: 'center',
  },
  ornamentLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#D4AF37',
    maxWidth: 40,
  },
  overlineText: {
    fontFamily: typography.sansMedium,
    color: '#D48806',
    fontWeight: '800',
    letterSpacing: 1.2,
    includeFontPadding: false,
  },
  welcomeTitle: {
    fontFamily: typography.serifBold,
    fontWeight: '800',
    color: colors.primary,
    textAlign: 'center',
    includeFontPadding: false,
  },
  subtitleText: {
    fontFamily: typography.sansRegular,
    color: '#4B5563',
    textAlign: 'center',
    fontWeight: '500',
    includeFontPadding: false,
  },
  heroImageWrapper: {
    width: '100%',
    position: 'relative',
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
  },
  bottomShadowGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 30,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
  },
});
