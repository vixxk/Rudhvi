import React from 'react';
import { View, TextInput, TouchableOpacity, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface ChatInputBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onSendPress: () => void;
  isPaused: boolean;
  isSending?: boolean;
  placeholder?: string;
  pausedPlaceholder?: string;
  onLockedInputPress?: () => void;
  strings: TranslationDictionary;
}

export default function ChatInputBar({
  value,
  onChangeText,
  onSendPress,
  isPaused,
  isSending = false,
  placeholder = 'Type your message...',
  pausedPlaceholder,
  onLockedInputPress,
  strings,
}: ChatInputBarProps): React.JSX.Element {
  const { scaleFont } = useResponsive();

  if (isPaused) {
    return (
      <TouchableOpacity
        activeOpacity={0.88}
        onPress={onLockedInputPress}
        style={styles.barContainer}
      >
        <View style={styles.lockedInputBox}>
          <Text
            numberOfLines={1}
            style={[styles.placeholderText, { fontSize: scaleFont(12.5) }]}
          >
            {pausedPlaceholder || strings.chatPausedPlaceholder}
          </Text>
        </View>

        <Ionicons name="send" size={scaleFont(19)} color="#C7C7CC" style={styles.sideIcon} />
      </TouchableOpacity>
    );
  }

  return (
    <View style={styles.barContainer}>
      <View style={styles.inputBox}>
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#A09E9B"
          editable={!isSending}
          onSubmitEditing={onSendPress}
          style={[styles.input, { fontSize: scaleFont(13.5) }]}
        />
      </View>

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={onSendPress}
        disabled={isSending || !value.trim()}
        style={[
          styles.sendBtn,
          { backgroundColor: value.trim() && !isSending ? colors.primary : '#E0E0E0' },
        ]}
      >
        <Ionicons name="send" size={scaleFont(16)} color="#FFFFFF" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  barContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F0ECE4',
  },
  sideIcon: {
    marginLeft: 8,
  },
  lockedInputBox: {
    flex: 1,
    backgroundColor: '#F7F5F0',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 9,
    justifyContent: 'center',
  },
  placeholderText: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
  },
  inputBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F7F5F0',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontFamily: typography.sansRegular,
    color: colors.textDark,
    paddingVertical: 0,
  },
  sendBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
