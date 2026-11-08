import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SunLogo from '../../UserDashboard/components/SunLogo';
import DropdownModal from '../../Profile/components/DropdownModal';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

const INDIAN_LANGUAGES = [
  'English',
  'हिन्दी (Hindi)',
  'বাংলা (Bengali)',
  'తెలుగు (Telugu)',
  'मराठी (Marathi)',
  'தமிழ் (Tamil)',
  'ગુજરાતી (Gujarati)',
  'ಕನ್ನಡ (Kannada)',
  'മലയാളം (Malayalam)',
  'ਪੰਜਾਬੀ (Punjabi)',
  'ଓଡ଼ିଆ (Odia)',
];

interface AuthHeaderProps {
  currentLanguage?: string;
  onLanguageChange?: (lang: string) => void;
}

export default function AuthHeader({
  currentLanguage = 'English',
  onLanguageChange,
}: AuthHeaderProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const [langModalVisible, setLangModalVisible] = useState(false);

  const displayLangShort = currentLanguage.split(' ')[0] || currentLanguage;

  return (
    <>
      <View style={[styles.container, { paddingHorizontal: scaleWidth(16) }]}>
        {/* Left balance spacer (symmetrical to right container so center logo is centered) */}
        <View style={[styles.sideSpacer, { minWidth: scaleWidth(84) }]} />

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

        {/* Right: Language Selector Pill */}
        <View style={[styles.rightContainer, { minWidth: scaleWidth(84) }]}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={() => setLangModalVisible(true)}
            style={[
              styles.langPill,
              {
                height: scaleHeight(32),
                paddingHorizontal: scaleWidth(10),
                borderRadius: scaleHeight(16),
              },
            ]}
          >
            <View style={styles.iconCenter}>
              <Ionicons name="globe-outline" size={scaleFont(14)} color={colors.primary} />
            </View>

            <Text
              numberOfLines={1}
              style={[
                styles.langPillText,
                {
                  fontSize: scaleFont(12),
                  marginHorizontal: scaleWidth(5),
                },
              ]}
            >
              {displayLangShort}
            </Text>

            <View style={styles.iconCenter}>
              <Ionicons name="chevron-down" size={scaleFont(12)} color={colors.primary} />
            </View>
          </TouchableOpacity>
        </View>
      </View>

      {/* Language Picker Dropdown Modal */}
      <DropdownModal
        visible={langModalVisible}
        title="Select Language / भाषा चुनें"
        options={INDIAN_LANGUAGES}
        selectedValue={currentLanguage}
        onSelect={(val) => {
          if (onLanguageChange) onLanguageChange(val);
          setLangModalVisible(false);
        }}
        onClose={() => setLangModalVisible(false)}
      />
    </>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
  },
  sideSpacer: {
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  centerContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rightContainer: {
    alignItems: 'flex-end',
    justifyContent: 'center',
  },
  logoText: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: 0.5,
  },
  langPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primarySoft,
    borderWidth: 1,
    borderColor: '#FAD2D4',
  },
  iconCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  langPillText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary,
    includeFontPadding: false,
    textAlignVertical: 'center',
    lineHeight: Platform.OS === 'ios' ? 16 : undefined,
  },
});
