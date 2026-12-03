import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface PalmReadingHeaderProps {
  onBackPress?: () => void;
  onHelpPress?: () => void;
  onNotificationPress?: () => void;
}

export default function PalmReadingHeader({
  onBackPress,
  onHelpPress,
  onNotificationPress,
}: PalmReadingHeaderProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight, horizontalPadding } = useResponsive();

  return (
    <View
      style={[
        styles.headerContainer,
        {
          minHeight: scaleHeight(52),
          paddingVertical: scaleHeight(8),
          paddingHorizontal: horizontalPadding,
        },
      ]}
    >
      {/* Back button */}
      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onBackPress}
        style={[styles.iconBtn, { width: scaleWidth(36), height: scaleWidth(36) }]}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
      </TouchableOpacity>

      {/* Brand Logo & Name */}
      <View style={styles.brandRow}>
        <SunLogo size={scaleFont(26)} color="#D99426" />
        <Text style={[styles.brandText, { fontSize: scaleFont(21), marginLeft: scaleWidth(6) }]}>
          Rudhvi
        </Text>
      </View>

      {/* Right Actions: Notification Bell & Help */}
      <View style={styles.rightActionsRow}>
        <NotificationBell onPress={onNotificationPress} />
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onHelpPress}
          style={[
            styles.helpCircle,
            {
              width: scaleWidth(26),
              height: scaleWidth(26),
              borderRadius: scaleWidth(13),
              marginLeft: scaleWidth(8),
            },
          ]}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="About Palm Reading"
        >
          <Text style={[styles.helpText, { fontSize: scaleFont(13) }]}>?</Text>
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
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F2EFEB',
  },
  rightActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandText: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: -0.3,
  },
  helpCircle: {
    borderWidth: 1.5,
    borderColor: colors.primary,
    backgroundColor: '#FFF9F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
});
