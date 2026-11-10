import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

export interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  time: string;
}

interface ChatMessageBubbleProps {
  message: ChatMessage;
  aiAvatarSource?: any;
}

export default function ChatMessageBubble({
  message,
  aiAvatarSource,
}: ChatMessageBubbleProps): React.JSX.Element {
  const { scaleFont, scaleWidth } = useResponsive();
  const isUser = message.sender === 'user';

  const avatar =
    aiAvatarSource || require('../../../../../assets/astrologers/verified_acharya.jpg');

  if (isUser) {
    return (
      <View style={styles.userRow}>
        <View style={styles.userBubble}>
          <Text style={[styles.messageText, { fontSize: scaleFont(13.5) }]}>
            {message.text}
          </Text>

          <View style={styles.userMeta}>
            <Text style={[styles.timeText, { fontSize: scaleFont(10) }]}>
              {message.time}
            </Text>
            <Ionicons name="checkmark-done" size={scaleFont(13)} color="#E53935" style={{ marginLeft: 3 }} />
          </View>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.aiRow}>
      <Image
        source={avatar}
        style={[styles.aiAvatar, { width: scaleWidth(32), height: scaleWidth(32) }]}
        resizeMode="cover"
      />

      <View style={styles.aiBubble}>
        <Text style={[styles.messageText, { fontSize: scaleFont(13.5) }]}>
          {message.text}
        </Text>

        <Text style={[styles.timeText, { fontSize: scaleFont(10), marginTop: 4 }]}>
          {message.time}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  userRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: 12,
    paddingLeft: 40,
  },
  userBubble: {
    backgroundColor: '#FDEEEB',
    borderRadius: 16,
    borderTopRightRadius: 4,
    paddingHorizontal: 13,
    paddingVertical: 9,
    maxWidth: '82%',
    borderWidth: 1,
    borderColor: '#FADAD3',
  },
  userMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    marginTop: 3,
  },
  aiRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    paddingRight: 40,
  },
  aiAvatar: {
    borderRadius: 16,
    marginRight: 8,
    marginTop: 2,
    borderWidth: 1,
    borderColor: '#EFE7DB',
  },
  aiBubble: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderTopLeftRadius: 4,
    paddingHorizontal: 13,
    paddingVertical: 9,
    maxWidth: '82%',
    borderWidth: 1,
    borderColor: '#F0ECE4',
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  messageText: {
    fontFamily: typography.sansRegular,
    color: '#2C2C2E',
    lineHeight: 19,
  },
  timeText: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
  },
});
