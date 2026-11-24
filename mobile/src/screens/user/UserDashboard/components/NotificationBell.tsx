import React from 'react';
import { TouchableOpacity, View, StyleSheet, Alert, ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { useNotifications } from '../../../../context/NotificationContext';

interface NotificationBellProps {
  onPress?: () => void;
  hasUnread?: boolean;
  style?: ViewStyle;
}

export default function NotificationBell({
  onPress,
  hasUnread,
  style,
}: NotificationBellProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();
  const { unreadCount } = useNotifications();
  const showUnreadDot = hasUnread !== undefined ? hasUnread : unreadCount > 0;

  const handlePress = () => {
    if (onPress) {
      onPress();
    } else {
      Alert.alert('Notifications', 'You have no unread notifications at this time.');
    }
  };

  return (
    <TouchableOpacity
      accessibilityRole="button"
      accessibilityLabel="Notifications"
      activeOpacity={0.7}
      onPress={handlePress}
      style={[
        styles.container,
        { width: scaleWidth(36), height: scaleWidth(36) },
        style,
      ]}
      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
    >
      <Ionicons name="notifications-outline" size={scaleFont(22)} color="#1C1C1E" />
      {showUnreadDot && <View style={styles.badgeDot} />}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badgeDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 7.5,
    height: 7.5,
    borderRadius: 3.75,
    backgroundColor: '#EF4444',
  },
});

