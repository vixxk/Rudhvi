import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import SunLogo from '../../UserDashboard/components/SunLogo';

interface PujaBookingHeaderProps {
  onBack: () => void;
  rightAction?: 'wishlist_share' | 'bookmark_share' | 'none';
  isWishlisted?: boolean;
  onRightAction?: () => void;
  onToggleWishlist?: () => void;
  onBookmark?: () => void;
  onShare?: () => void;
  style?: ViewStyle;
}

export const PujaBookingHeader: React.FC<PujaBookingHeaderProps> = ({
  onBack,
  rightAction = 'none',
  isWishlisted = false,
  onRightAction,
  onToggleWishlist,
  onBookmark,
  onShare,
  style,
}) => {
  const { scaleWidth, scaleFont, horizontalPadding } = useResponsive();

  const handleWishlistPress = () => {
    if (onToggleWishlist) onToggleWishlist();
    else if (onBookmark) onBookmark();
    else if (onRightAction) onRightAction();
  };

  const handleSharePress = () => {
    if (onShare) onShare();
    else if (onRightAction) onRightAction();
  };

  const showActions = rightAction === 'wishlist_share' || rightAction === 'bookmark_share';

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
        {showActions && (
          <View style={styles.iconRow}>
            <TouchableOpacity
              onPress={handleWishlistPress}
              style={[styles.actionIconButton, { width: scaleWidth(34), height: scaleWidth(34) }]}
              activeOpacity={0.7}
              accessibilityLabel={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            >
              <Ionicons
                name={isWishlisted ? 'heart' : 'heart-outline'}
                size={scaleFont(23)}
                color={isWishlisted ? '#E11D48' : '#8B0D18'}
              />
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
