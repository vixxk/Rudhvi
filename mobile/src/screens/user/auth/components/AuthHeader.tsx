import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import SunLogo from '../../UserDashboard/components/SunLogo';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface AuthHeaderProps {
  currentLanguage?: string;
  onLanguageChange?: (lang: string) => void;
}

export default function AuthHeader({}: AuthHeaderProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  return (
    <View style={[styles.container, { paddingHorizontal: scaleWidth(16) }]}>
      {/* Center: Brand Logo */}
      <View style={styles.centerContainer}>
        <SunLogo size={scaleFont(26)} color={colors.gold} />
        <Text
          style={[
            styles.logoText,
            {
              fontSize: scaleFont(22),
              marginLeft: scaleWidth(6),
            },
          ]}
        >
          Rudhvi
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  centerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: 0.5,
  },
});
