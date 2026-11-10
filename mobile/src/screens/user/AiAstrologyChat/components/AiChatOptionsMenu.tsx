import React from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  TouchableWithoutFeedback,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface MenuItem {
  id: string;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  isDestructive?: boolean;
}

const MENU_ITEMS: MenuItem[] = [
  { id: 'clear_chat', label: 'Clear Chat', icon: 'trash-outline' },
  { id: 'report', label: 'Report an Issue', icon: 'flag-outline' },
  { id: 'end_session', label: 'End Session', icon: 'log-out-outline', isDestructive: true },
];

interface AiChatOptionsMenuProps {
  visible: boolean;
  onClose: () => void;
  onSelectOption?: (id: string) => void;
}

export default function AiChatOptionsMenu({
  visible,
  onClose,
  onSelectOption,
}: AiChatOptionsMenuProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth } = useResponsive();

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <TouchableWithoutFeedback onPress={onClose}>
        <View style={styles.backdrop}>
          <TouchableWithoutFeedback>
            <View
              style={[
                styles.menuCard,
                {
                  top: insets.top + scaleWidth(52),
                  right: scaleWidth(16),
                  width: scaleWidth(190),
                  borderRadius: scaleWidth(14),
                },
              ]}
            >
              {MENU_ITEMS.map((item, index) => {
                const isLast = index === MENU_ITEMS.length - 1;
                const textColor = item.isDestructive ? '#DC2626' : '#1C1C1E';
                const iconColor = item.isDestructive ? '#DC2626' : '#555555';

                return (
                  <TouchableOpacity
                    key={item.id}
                    activeOpacity={0.7}
                    onPress={() => {
                      if (onSelectOption) onSelectOption(item.id);
                      onClose();
                    }}
                    style={[
                      styles.menuItem,
                      !isLast && styles.itemBorder,
                      { paddingVertical: scaleWidth(11), paddingHorizontal: scaleWidth(14) },
                    ]}
                  >
                    <Ionicons
                      name={item.icon}
                      size={scaleFont(17)}
                      color={iconColor}
                      style={{ marginRight: scaleWidth(10) }}
                    />
                    <Text
                      style={[
                        styles.menuItemText,
                        {
                          fontSize: scaleFont(13),
                          color: textColor,
                          fontFamily: item.isDestructive ? typography.sansBold : typography.sansMedium,
                          fontWeight: item.isDestructive ? '700' : '500',
                        },
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.18)',
  },
  menuCard: {
    position: 'absolute',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#ECE7DF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.14,
    shadowRadius: 10,
    elevation: 8,
    overflow: 'hidden',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: '#F7F4EE',
  },
  menuItemText: {
    letterSpacing: 0.1,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
});

