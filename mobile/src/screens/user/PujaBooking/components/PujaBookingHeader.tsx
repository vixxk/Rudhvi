import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import SunLogo from '../../UserDashboard/components/SunLogo';

interface PujaBookingHeaderProps {
  onBack: () => void;
  rightAction?: 'bookmark_share' | 'none';
  onRightAction?: () => void;
  onBookmark?: () => void;
  onShare?: () => void;
  style?: ViewStyle;
}

export const PujaBookingHeader: React.FC<PujaBookingHeaderProps> = ({
  onBack,
  rightAction = 'none',
  onRightAction,
  onBookmark,
  onShare,
  style,
}) => {
  const { scaleWidth, scaleFont, horizontalPadding } = useResponsive();

  const handleBookmarkPress = () => {
    if (onBookmark) onBookmark();
    else if (onRightAction) onRightAction();
  };

  const handleSharePress = () => {
    if (onShare) onShare();
    else if (onRightAction) onRightAction();
  };

  return (
    <View style={[styles.headerContainer, { paddingHorizontal: horizontalPadding }, style]}>
      {/* Back button */}
      <TouchableOpacity
        onPress={onBack}
        style={[styles.iconButton, { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) }]}
        activeOpacity={0.7}
        accessibilityLabel="Go back"
      >
        <Ionicons name="chevron-back" size={scaleFont(24)} color="#800000" />
      </TouchableOpacity>

      {/* Rudhvi Brand Logo & Text */}
      <View style={styles.brandContainer}>
        <SunLogo size={scaleFont(26)} color="#D99426" />
        <Text style={[styles.brandText, { fontSize: scaleFont(23), marginLeft: scaleWidth(6) }]}>Rudhvi</Text>
      </View>

      {/* Right Action Buttons */}
      <View style={styles.rightActionsContainer}>
        {rightAction === 'bookmark_share' && (
          <View style={styles.iconRow}>
            <TouchableOpacity
              onPress={handleBookmarkPress}
              style={[styles.actionIconButton, { width: scaleWidth(34), height: scaleWidth(34) }]}
              activeOpacity={0.7}
              accessibilityLabel="Bookmark"
            >
              <Ionicons name="bookmark-outline" size={scaleFont(22)} color="#8B0D18" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleSharePress}
              style={[styles.actionIconButton, { width: scaleWidth(34), height: scaleWidth(34), marginLeft: scaleWidth(10) }]}
              activeOpacity={0.7}
              accessibilityLabel="Share"
            >
              <Ionicons name="share-social-outline" size={scaleFont(22)} color="#8B0D18" />
            </TouchableOpacity>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  headerContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F2EFEB',
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionIconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#7B1113',
    letterSpacing: 0.5,
  },
  rightActionsContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    minWidth: 44,
    justifyContent: 'flex-end',
  },
  iconRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
});
