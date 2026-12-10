import React, { useEffect, useState } from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { Astrologer } from '../../../../types/astrologer';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';
import { resolveAstrologerAvatar } from '../../../../utils/astrologerImageUtils';

interface AstrologerCardProps {
  astrologer: Astrologer;
  isFocused?: boolean;
  onChatPress: (astrologer: Astrologer) => void;
  onCallPress: (astrologer: Astrologer) => void;
  onCardPress?: (astrologer: Astrologer) => void;
  strings: TranslationDictionary;
}

export default function AstrologerCard({
  astrologer,
  isFocused = false,
  onChatPress,
  onCallPress,
  onCardPress,
  strings,
}: AstrologerCardProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();
  const [imageError, setImageError] = useState(false);

  const rawOrResolved = astrologer.rawAvatarUrl || astrologer.avatarUrl;

  useEffect(() => {
    setImageError(false);
  }, [astrologer.id, astrologer.rawAvatarUrl, astrologer.avatarUrl]);

  const avatarSource = imageError
    ? resolveAstrologerAvatar(undefined, astrologer.name)
    : resolveAstrologerAvatar(rawOrResolved, astrologer.name);

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={() => onCardPress && onCardPress(astrologer)}
      style={[styles.cardContainer, isFocused && styles.focusedCardContainer]}
    >
      {/* Left Column: Avatar + Online Badge */}
      <View style={styles.avatarWrapper}>
        <Image
          source={avatarSource}
          onError={() => setImageError(true)}
          style={[styles.avatar, { width: scaleWidth(76), height: scaleWidth(76) }]}
          resizeMode="cover"
        />

        {astrologer.isOnline ? (
          <View style={styles.onlinePill}>
            <View style={styles.onlineDot} />
            <Text style={[styles.onlineText, { fontSize: scaleFont(9.5) }]}>
              {strings.online || 'Online'}
            </Text>
          </View>
        ) : (
          <View style={[styles.onlinePill, { backgroundColor: '#F3F4F6', borderColor: '#E5E7EB' }]}>
            <View style={[styles.onlineDot, { backgroundColor: '#9CA3AF' }]} />
            <Text style={[styles.onlineText, { fontSize: scaleFont(9.5), color: '#6B7280' }]}>
              {strings.offline || 'Offline'}
            </Text>
          </View>
        )}
      </View>

      {/* Right Column: Astrologer Information */}
      <View style={styles.infoCol}>
        {/* Row 1: Name + Blue Verified Check + Verified Pill */}
        <View style={styles.nameRow}>
          <Text
            numberOfLines={1}
            style={[styles.nameText, { fontSize: scaleFont(15.5) }]}
          >
            {astrologer.name}
          </Text>

          {astrologer.isVerified && (
            <MaterialCommunityIcons
              name="check-decagram"
              size={scaleFont(16)}
              color="#1D9BF0"
              style={{ marginLeft: 4 }}
            />
          )}

          {astrologer.isVerified && (
            <View style={styles.verifiedBadge}>
              <Text style={[styles.verifiedBadgeText, { fontSize: scaleFont(9.5) }]}>
                {strings.verifiedBadge}
              </Text>
            </View>
          )}
        </View>

        {/* Row 2: Skills */}
        <Text
          numberOfLines={1}
          style={[styles.skillsText, { fontSize: scaleFont(12) }]}
        >
          {astrologer.skills.join(' · ')}
        </Text>

        {/* Row 3: Languages & Experience */}
        <View style={styles.metaRow}>
          <View style={styles.metaItem}>
            <Ionicons name="chatbubbles-outline" size={scaleFont(12)} color="#777777" />
            <Text
              numberOfLines={1}
              style={[styles.metaText, { fontSize: scaleFont(11), maxWidth: 110 }]}
            >
              {astrologer.languages.join(', ')}
            </Text>
          </View>

          <View style={[styles.metaItem, { marginLeft: 10 }]}>
            <Ionicons name="briefcase-outline" size={scaleFont(12)} color="#777777" />
            <Text style={[styles.metaText, { fontSize: scaleFont(11) }]}>
              {astrologer.experienceYears} {strings.yrsExp}
            </Text>
          </View>
        </View>

        {/* Row 4: Rating */}
        <View style={styles.ratingRow}>
          <Ionicons name="star" size={scaleFont(13)} color="#F59E0B" />
          <Text style={[styles.ratingValue, { fontSize: scaleFont(12) }]}>
            {astrologer.rating.toFixed(1)}
          </Text>
          <Text style={[styles.reviewCount, { fontSize: scaleFont(11.5) }]}>
            ({astrologer.reviewCount.toLocaleString()})
          </Text>
        </View>

        {/* Row 5: Price and Action Buttons (Chat & Call) */}
        <View style={styles.bottomRow}>
          <View style={styles.priceContainer}>
            <Text style={[styles.priceText, { fontSize: scaleFont(14.5) }]}>
              ₹ {astrologer.pricePerMin}
              <Text style={styles.perMinText}>{strings.perMin}</Text>
            </Text>
          </View>

          <View style={styles.actionButtonsRow}>
            {/* Chat Button (Outline) */}
            {astrologer.chatEnabled && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => onChatPress(astrologer)}
                style={styles.chatButton}
              >
                <Ionicons
                  name="chatbubble-outline"
                  size={scaleFont(13)}
                  color={colors.primary}
                  style={{ marginRight: 4 }}
                />
                <Text style={[styles.chatBtnText, { fontSize: scaleFont(11.5) }]}>
                  {strings.chat}
                </Text>
              </TouchableOpacity>
            )}

            {/* Call Button (Solid Maroon) */}
            {astrologer.callEnabled && (
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => onCallPress(astrologer)}
                style={styles.callButton}
              >
                <Ionicons
                  name="call"
                  size={scaleFont(13)}
                  color="#FFFFFF"
                  style={{ marginRight: 4 }}
                />
                <Text style={[styles.callBtnText, { fontSize: scaleFont(11.5) }]}>
                  {strings.call}
                </Text>
              </TouchableOpacity>
            )}
          </View>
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
    marginBottom: 12,
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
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
  },
  avatar: {
    borderRadius: 12,
    backgroundColor: '#F3EDE4',
  },
  onlinePill: {
    position: 'absolute',
    bottom: -4,
    left: '50%',
    transform: [{ translateX: -30 }],
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#1E6F3A',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderWidth: 1,
    borderColor: '#FFFFFF',
    minWidth: 60,
  },
  onlineDot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: '#4ADE80',
    marginRight: 4,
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
  },
  nameText: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  verifiedBadge: {
    backgroundColor: '#E3F2FD',
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    marginLeft: 6,
  },
  verifiedBadgeText: {
    fontFamily: typography.sansBold,
    color: '#1E88E5',
    fontWeight: '700',
  },
  skillsText: {
    fontFamily: typography.sansRegular,
    color: '#666666',
    marginTop: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    fontFamily: typography.sansRegular,
    color: '#666666',
    marginLeft: 3,
  },
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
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
  bottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  priceContainer: {},
  priceText: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  perMinText: {
    fontFamily: typography.sansRegular,
    color: '#666666',
    fontWeight: 'normal',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.2,
    borderColor: colors.primary,
    backgroundColor: '#FFFFFF',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginRight: 8,
  },
  chatBtnText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
  callButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
    borderRadius: 18,
    paddingHorizontal: 14,
    paddingVertical: 6.5,
  },
  callBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
