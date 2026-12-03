import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface AiChatHeaderProps {
  astrologerName?: string;
  avatarSource?: any;
  badgeText?: string;
  liveStatusText?: string;
  isPaidActive?: boolean;
  isTimerPaused?: boolean;
  endLabel?: string;
  onBackPress?: () => void;
  onEndPress?: () => void;
  onMenuPress?: () => void;
}

export default function AiChatHeader({
  astrologerName = 'Rishi Vedant',
  avatarSource,
  badgeText = 'AI Astrologer · Chat only',
  liveStatusText,
  isPaidActive = false,
  isTimerPaused = false,
  endLabel = 'End',
  onBackPress,
  onEndPress,
  onMenuPress,
}: AiChatHeaderProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();

  const avatar =
    avatarSource || require('../../../../../assets/astrologers/verified_acharya.jpg');

  return (
    <View style={styles.headerContainer}>
      <View style={styles.leftGroup}>
        {/* Back Button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBackPress}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={scaleFont(22)} color={colors.primary} />
        </TouchableOpacity>

        {/* Astrologer Avatar */}
        <Image
          source={avatar}
          style={[styles.avatar, { width: scaleWidth(40), height: scaleWidth(40) }]}
          resizeMode="cover"
        />

        {/* Astrologer Name & Tag / Live Cost Timer */}
        <View style={styles.nameBlock}>
          <Text style={[styles.nameText, { fontSize: scaleFont(16) }]} numberOfLines={1}>
            {astrologerName}
          </Text>

          <View style={styles.subRow}>
            {liveStatusText && (isPaidActive || isTimerPaused) ? (
              <View style={styles.liveStatusPill}>
                <View
                  style={[
                    styles.liveDot,
                    isTimerPaused && { backgroundColor: '#F59E0B' },
                  ]}
                />
                <Text
                  style={[
                    styles.liveStatusText,
                    { fontSize: scaleFont(10.5) },
                    isTimerPaused && { color: '#B45309' },
                  ]}
                  numberOfLines={1}
                >
                  {liveStatusText}
                </Text>
              </View>
            ) : (
              <View style={styles.pillBadge}>
                <Text style={[styles.pillText, { fontSize: scaleFont(9.5) }]}>
                  {badgeText}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      {/* Right actions: End session pill + 3 dots menu (Info button removed) */}
      <View style={styles.rightGroup}>
        {onEndPress && (
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={onEndPress}
            style={[
              styles.endBtn,
              {
                paddingHorizontal: scaleWidth(10),
                paddingVertical: scaleHeight(5),
                borderRadius: scaleWidth(14),
                marginRight: scaleWidth(6),
              },
            ]}
          >
            <Text style={[styles.endBtnText, { fontSize: scaleFont(11.5) }]}>
              {endLabel}
            </Text>
          </TouchableOpacity>
        )}

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onMenuPress}
          style={styles.iconBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="ellipsis-vertical" size={scaleFont(20)} color="#1C1C1E" />
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  headerContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F7F4EF',
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  backBtn: {
    padding: 4,
    marginRight: 6,
  },
  avatar: {
    borderRadius: 20,
    backgroundColor: '#F3EDE4',
    borderWidth: 1.5,
    borderColor: '#D4AF37',
  },
  nameBlock: {
    marginLeft: 10,
    justifyContent: 'center',
  },
  nameText: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: -0.2,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  pillBadge: {
    backgroundColor: '#FCE4EC',
    borderRadius: 6,
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    marginRight: 6,
  },
  pillText: {
    fontFamily: typography.sansBold,
    color: '#C2185B',
    fontWeight: '700',
  },
  liveStatusPill: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  liveDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#16A34A',
    marginRight: 5,
  },
  liveStatusText: {
    fontFamily: typography.sansBold,
    color: '#15803D',
    fontWeight: '700',
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  endBtn: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FECDD3',
  },
  endBtnText: {
    fontFamily: typography.sansBold,
    color: '#C62828',
    fontWeight: '700',
  },
  iconBtn: {
    padding: 2,
  },
});
