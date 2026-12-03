import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
import { colors } from '../../../../theme/colors';

interface RashifalHeaderProps {
  onBack: () => void;
  onNotificationPress?: () => void;
  onHelp?: () => void;
  title?: string;
}

export const RashifalHeader: React.FC<RashifalHeaderProps> = ({
  onBack,
  onNotificationPress,
  onHelp,
  title,
}) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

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
      <TouchableOpacity
        onPress={onBack}
        style={[styles.iconButton, { width: scaleWidth(36), height: scaleWidth(36) }]}
        activeOpacity={0.7}
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        accessibilityLabel="Back"
      >
        <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
      </TouchableOpacity>

      <View style={styles.brandRow}>
        <SunLogo size={scaleFont(24)} color="#D99426" />
        <Text
          numberOfLines={1}
          style={[styles.brandText, { fontSize: scaleFont(21), marginLeft: scaleWidth(6) }]}
        >
          {title || 'Rashifal'}
        </Text>
      </View>

      <View style={styles.rightActionsRow}>
        <NotificationBell onPress={onNotificationPress} />
        <TouchableOpacity
          onPress={onHelp}
          style={[
            styles.helpCircle,
            {
              width: scaleWidth(26),
              height: scaleWidth(26),
              borderRadius: scaleWidth(13),
              marginLeft: scaleWidth(8),
            },
          ]}
          activeOpacity={0.7}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="About Rashifal"
        >
          <Text style={[styles.helpText, { fontSize: scaleFont(13) }]}>?</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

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
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontFamily: typography.serifBold,
    fontWeight: '700',
    color: colors.primary,
    letterSpacing: 0.3,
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
