import React, { useMemo } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';

interface AiAstrologerPromoProps {
  currentLanguage?: string;
  startingPrice?: number;
  onChatPress?: () => void;
}

export default function AiAstrologerPromo({
  currentLanguage = 'English',
  startingPrice,
  onChatPress,
}: AiAstrologerPromoProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();
  const rev = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);
  const avatarSize = scaleWidth(58);

  return (
    <View style={[styles.bannerContainer, { marginVertical: scaleWidth(12), padding: scaleWidth(10) }]}>
      <View
        style={[
          styles.avatarWrapper,
          {
            width: avatarSize,
            height: avatarSize,
            borderRadius: avatarSize / 2,
          },
        ]}
      >
        <Image
          source={require('../../../../../assets/dashboard/ai_astrologer.jpg')}
          style={styles.avatarImage}
          resizeMode="cover"
        />
      </View>

      <View style={[styles.textContainer, { marginLeft: scaleWidth(10) }]}>
        <Text
          style={[
            styles.titleText,
            { fontSize: scaleFont(14), lineHeight: scaleFont(18) },
          ]}
        >
          {rev.aiPromoTitle}
        </Text>

        <Text
          style={[
            styles.freeText,
            {
              fontSize: scaleFont(12.5),
              lineHeight: scaleFont(16),
              marginTop: scaleWidth(2),
            },
          ]}
        >
          {rev.aiPromoSubtitle}
        </Text>

        <Text
          style={[
            styles.subDetailText,
            {
              fontSize: scaleFont(11),
              lineHeight: scaleFont(14),
              marginTop: scaleWidth(2),
            },
          ]}
        >
          {startingPrice && startingPrice > 0
            ? `${rev.aiPromoDetailPrefix} • ₹${startingPrice}/min`
            : rev.aiPromoDetailPrefix}
        </Text>
      </View>

      <TouchableOpacity
        activeOpacity={0.85}
        onPress={onChatPress}
        style={[
          styles.chatButton,
          {
            paddingVertical: scaleWidth(7),
            paddingHorizontal: scaleWidth(13),
          },
        ]}
      >
        <Text
          style={[
            styles.chatButtonText,
            {
              fontSize: scaleFont(12),
              lineHeight: scaleFont(16),
            },
          ]}
        >
          {rev.aiPromoChatNow}
        </Text>
        <Ionicons
          name="arrow-forward"
          size={scaleFont(13)}
          color="#FFFFFF"
          style={{ marginLeft: scaleWidth(4) }}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  bannerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3EDFA',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#E8DCF5',
    elevation: 1,
    shadowColor: '#5C2D91',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
  },
  avatarWrapper: {
    overflow: 'hidden',
    borderWidth: 1.5,
    borderColor: '#DBC7F0',
    backgroundColor: '#EBE2F5',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  textContainer: {
    flex: 1,
    justifyContent: 'center',
  },
  titleText: {
    fontFamily: typography.serifBold,
    color: '#841B23',
    letterSpacing: -0.2,
    includeFontPadding: false,
  },
  freeText: {
    fontFamily: typography.sansBold,
    color: '#D32F2F',
    fontWeight: '700',
    includeFontPadding: false,
  },
  subDetailText: {
    fontFamily: typography.sansRegular,
    color: '#666666',
    includeFontPadding: false,
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 20,
    elevation: 1,
  },
  chatButtonText: {
    fontFamily: typography.sansSemiBold,
    color: '#FFFFFF',
    fontWeight: '600',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});
