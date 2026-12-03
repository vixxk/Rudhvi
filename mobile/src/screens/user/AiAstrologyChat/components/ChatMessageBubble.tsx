import React from 'react';
import { View, Text, Image, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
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

function renderInlineFormattedText(
  text: string,
  baseFontSize: number,
  baseColor = '#2C2C2E'
): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|__[^_]+__|\*[^*\n]+\*|`[^`]+`)/g);
  return tokens
    .filter((part) => part.length > 0)
    .map((part, idx) => {
      if (
        (part.startsWith('**') && part.endsWith('**') && part.length > 4) ||
        (part.startsWith('__') && part.endsWith('__') && part.length > 4)
      ) {
        return (
          <Text
            key={idx}
            style={{
              fontFamily: typography.sansBold,
              fontWeight: '700',
              color: '#1C1317',
            }}
          >
            {part.slice(2, -2)}
          </Text>
        );
      }

      if (part.startsWith('*') && part.endsWith('*') && part.length > 2) {
        return (
          <Text key={idx} style={{ fontStyle: 'italic', color: baseColor }}>
            {part.slice(1, -1)}
          </Text>
        );
      }

      if (part.startsWith('`') && part.endsWith('`') && part.length > 2) {
        return (
          <Text
            key={idx}
            style={{
              fontFamily: typography.sansBold,
              backgroundColor: '#FAF3E7',
              color: colors.primary,
            }}
          >
            {part.slice(1, -1)}
          </Text>
        );
      }

      return (
        <Text key={idx} style={{ fontSize: baseFontSize, color: baseColor }}>
          {part}
        </Text>
      );
    });
}

function FormattedAiText({
  text,
  scaleFont,
}: {
  text: string;
  scaleFont: (size: number) => number;
}): React.JSX.Element {
  const normalized = (text || '').replace(/\r\n/g, '\n').trim();
  const lines = normalized.split('\n');
  const fontSize = scaleFont(13.5);
  const lineHeight = scaleFont(20);

  return (
    <View>
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();

        if (!line) {
          return <View key={`sp-${index}`} style={{ height: 6 }} />;
        }

        if (/^[-*_]{3,}$/.test(line)) {
          return <View key={`hr-${index}`} style={styles.divider} />;
        }

        const headingMatch = line.match(/^#{1,4}\s+(.+)$/);
        if (headingMatch) {
          return (
            <Text
              key={`hd-${index}`}
              style={[
                styles.headingText,
                {
                  fontSize: scaleFont(14.5),
                  lineHeight: scaleFont(21),
                  marginTop: index === 0 ? 0 : 6,
                },
              ]}
            >
              {renderInlineFormattedText(headingMatch[1], scaleFont(14.5), colors.primary)}
            </Text>
          );
        }

        const bulletMatch = line.match(/^[-*•]\s+(.+)$/);
        if (bulletMatch) {
          return (
            <View key={`bl-${index}`} style={styles.listRow}>
              <Text style={[styles.bulletMarker, { fontSize, lineHeight }]}>•</Text>
              <Text style={[styles.messageText, { flex: 1, fontSize, lineHeight }]}>
                {renderInlineFormattedText(bulletMatch[1], fontSize)}
              </Text>
            </View>
          );
        }

        const numberedMatch = line.match(/^(\d+[.)])\s+(.+)$/);
        if (numberedMatch) {
          return (
            <View key={`nm-${index}`} style={styles.listRow}>
              <Text style={[styles.numberMarker, { fontSize, lineHeight }]}>
                {numberedMatch[1]}
              </Text>
              <Text style={[styles.messageText, { flex: 1, fontSize, lineHeight }]}>
                {renderInlineFormattedText(numberedMatch[2], fontSize)}
              </Text>
            </View>
          );
        }

        return (
          <Text
            key={`ln-${index}`}
            style={[
              styles.messageText,
              { fontSize, lineHeight, marginBottom: index < lines.length - 1 ? 2 : 0 },
            ]}
          >
            {renderInlineFormattedText(line, fontSize)}
          </Text>
        );
      })}
    </View>
  );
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
        <FormattedAiText text={message.text} scaleFont={scaleFont} />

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
  headingText: {
    fontFamily: typography.sansBold,
    fontWeight: '700',
    color: colors.primary,
    marginBottom: 4,
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 4,
    paddingLeft: 2,
  },
  bulletMarker: {
    fontFamily: typography.sansBold,
    color: '#B45309',
    marginRight: 7,
    fontWeight: '700',
  },
  numberMarker: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    marginRight: 6,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#EFE7DB',
    marginVertical: 6,
  },
  timeText: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
  },
});
