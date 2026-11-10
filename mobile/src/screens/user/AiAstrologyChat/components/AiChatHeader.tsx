import React from 'react';
import { View, Text, Image, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface AiChatHeaderProps {
  astrologerName?: string;
  avatarSource?: any;
  onBackPress?: () => void;
  onInfoPress?: () => void;
  onMenuPress?: () => void;
}

export default function AiChatHeader({
  astrologerName = 'Rishi Vedant',
  avatarSource,
  onBackPress,
  onInfoPress,
  onMenuPress,
}: AiChatHeaderProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();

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

        {/* Astrologer Name & Tag */}
        <View style={styles.nameBlock}>
          <Text style={[styles.nameText, { fontSize: scaleFont(16) }]}>
            {astrologerName}
          </Text>

          <View style={styles.subRow}>
            <View style={styles.pillBadge}>
              <Text style={[styles.pillText, { fontSize: scaleFont(9.5) }]}>
                AI Astrologer · Chat only
              </Text>
            </View>

            <View style={styles.onlineStatus}>
              <View style={styles.greenDot} />
              <Text style={[styles.statusText, { fontSize: scaleFont(10) }]}>
                Available
              </Text>
            </View>
          </View>
        </View>
      </View>

      {/* Right icons: (i) & 3 dots */}
      <View style={styles.rightGroup}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onInfoPress}
          style={styles.iconBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Ionicons name="information-circle-outline" size={scaleFont(22)} color="#1C1C1E" />
        </TouchableOpacity>

        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onMenuPress}
          style={[styles.iconBtn, { marginLeft: 8 }]}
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
  onlineStatus: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  greenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#2E7D32',
    marginRight: 4,
  },
  statusText: {
    fontFamily: typography.sansRegular,
    color: '#2E7D32',
  },
  rightGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    padding: 2,
  },
});
