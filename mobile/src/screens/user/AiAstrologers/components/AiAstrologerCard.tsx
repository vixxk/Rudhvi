import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Astrologer } from '../../../../types/astrologer';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';
import { resolveAstrologerAvatar } from '../../../../utils/astrologerImageUtils';

interface AiAstrologerCardProps {
  astrologer: Astrologer;
  isFocused?: boolean;
  onChatPress: (astrologer: Astrologer) => void;
  onCardPress?: (astrologer: Astrologer) => void;
  strings: TranslationDictionary;
}

export default function AiAstrologerCard({
  astrologer,
  isFocused = false,
  onChatPress,
  onCardPress,
  strings,
}: AiAstrologerCardProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

  const avatarSource = resolveAstrologerAvatar(astrologer.avatarUrl, astrologer.name);

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => onCardPress && onCardPress(astrologer)}
      style={[styles.cardContainer, isFocused && styles.focusedCardContainer]}
    >
      {/* Left Column: Avatar + Online Badge */}
      <View style={[styles.avatarWrapper, { width: scaleWidth(78) }]}>
        <Image
          source={avatarSource}
          style={[
            styles.avatar,
            { width: scaleWidth(78), height: scaleWidth(78), borderRadius: scaleWidth(14) },
          ]}
          resizeMode="cover"
        />

        {astrologer.isOnline && (
          <View
            style={[
              styles.onlinePill,
              {
                bottom: scaleWidth(4),
                borderRadius: scaleWidth(10),
                paddingHorizontal: scaleWidth(8),
                paddingVertical: scaleWidth(2),
              },
            ]}
          >
            <View
              style={[
                styles.onlineDot,
                {
                  width: scaleWidth(5.5),
                  height: scaleWidth(5.5),
                  borderRadius: scaleWidth(2.75),
                  marginRight: scaleWidth(4),
                },
              ]}
            />
            <Text
              style={[
                styles.onlineText,
                {
                  fontSize: scaleFont(9.5),
                  lineHeight: scaleFont(12),
                },
              ]}
            >
              {strings.online}
            </Text>
          </View>
        )}
      </View>

      {/* Right Column: AI Astrologer Details */}
      <View style={styles.infoCol}>
        {/* Row 1: Name (Serif Bold) + Top Rated Badge */}
        <View style={styles.nameRow}>
          <Text
            numberOfLines={1}
            style={[styles.nameText, { fontSize: scaleFont(16) }]}
          >
            {astrologer.name}
          </Text>

          {astrologer.isTopRated && (
            <View style={styles.topRatedBadge}>
              <Text style={[styles.topRatedText, { fontSize: scaleFont(9.5) }]}>
                ✦ {strings.topRatedBadge}
              </Text>
            </View>
          )}
        </View>

        {/* Row 2: Rating */}
        <View style={styles.ratingRow}>
          <Ionicons name="star" size={scaleFont(13)} color="#F59E0B" />
          <Text style={[styles.ratingValue, { fontSize: scaleFont(12) }]}>
            {astrologer.rating.toFixed(1)}
          </Text>
          <Text style={[styles.reviewCount, { fontSize: scaleFont(11.5) }]}>
            ({astrologer.reviewCount.toLocaleString()})
          </Text>
        </View>

        {/* Row 3: Speciality Skills */}
        <Text
          numberOfLines={1}
          style={[styles.skillsText, { fontSize: scaleFont(12) }]}
        >
          {astrologer.skills.join(', ')}
        </Text>

        {/* Row 4: Languages */}
        <Text
          numberOfLines={1}
          style={[styles.languageText, { fontSize: scaleFont(11.5) }]}
        >
          {astrologer.languages.join(', ')}
        </Text>

        {/* Row 5: Price and Chat Button */}
        <View style={styles.bottomRow}>
          <View style={styles.priceContainer}>
            {astrologer.isFree || astrologer.pricePerMin === 0 ? (
              <Text style={[styles.freePriceText, { fontSize: scaleFont(14.5) }]}>
                {strings.freePrice}
              </Text>
            ) : (
              <Text style={[styles.paidPriceText, { fontSize: scaleFont(14.5) }]}>
                ₹ {astrologer.pricePerMin}
                <Text style={styles.perMinText}>{strings.perMin}</Text>
              </Text>
            )}
          </View>

          {/* Chat Button (Soft Blush Pink Pill with Dark Crimson Text & Outline Icon) */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => onChatPress(astrologer)}
            style={styles.chatButton}
          >
            <Ionicons
              name="chatbubble-outline"
              size={scaleFont(13.5)}
              color={colors.primary}
              style={{ marginRight: 5 }}
            />
            <Text style={[styles.chatBtnText, { fontSize: scaleFont(12) }]}>
              {strings.chat}
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  cardContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#F0ECE4',
    padding: 11,
    marginBottom: 11,
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  focusedCardContainer: {
    borderWidth: 2,
    borderColor: colors.gold,
    backgroundColor: '#FFFDF5',
    shadowColor: colors.primary,
    shadowOpacity: 0.16,
    shadowRadius: 8,
    elevation: 6,
  },
  avatarWrapper: {
    position: 'relative',
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    backgroundColor: '#F3EDE4',
  },
  onlinePill: {
    position: 'absolute',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E7E34',
    borderWidth: 1,
    borderColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.15,
    shadowRadius: 1.5,
    elevation: 2,
  },
  onlineDot: {
    backgroundColor: '#4ADE80',
    alignSelf: 'center',
  },
  onlineText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  infoCol: {
    flex: 1,
    marginLeft: 12,
    justifyContent: 'center',
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  nameText: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
    fontWeight: '700',
    flex: 1,
    marginRight: 4,
  },
  topRatedBadge: {
    backgroundColor: '#FFF8E1',
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderWidth: 0.5,
    borderColor: '#FDE68A',
  },
  topRatedText: {
    fontFamily: typography.sansBold,
    color: '#D97706',
    fontWeight: '700',
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  ratingValue: {
    fontFamily: typography.sansBold,
    color: '#2C2C2E',
    fontWeight: '700',
    marginLeft: 4,
  },
  reviewCount: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
    marginLeft: 3,
  },
  skillsText: {
    fontFamily: typography.sansRegular,
    color: '#555555',
    marginTop: 2.5,
  },
  languageText: {
    fontFamily: typography.sansRegular,
    color: '#777777',
    marginTop: 2,
  },
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 5,
  },
  priceContainer: {},
  freePriceText: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  paidPriceText: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  perMinText: {
    fontFamily: typography.sansRegular,
    color: '#666666',
    fontWeight: 'normal',
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: '#FCE7E7',
    backgroundColor: '#FFF1F2',
    borderRadius: 18,
    paddingHorizontal: 16,
    paddingVertical: 6,
  },
  chatBtnText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
});
