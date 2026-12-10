import React from 'react';
import { View, Text, StyleProp, ViewStyle } from 'react-native';
import { useResponsive } from '../../../theme/useResponsive';
import { typography } from '../../../theme/typography';
import { colors } from '../../../theme/colors';

interface RichTextRendererProps {
  content?: string;
  baseFontSize?: number;
  color?: string;
  lineHeight?: number;
  style?: StyleProp<ViewStyle>;
}

interface TextSegment {
  text: string;
  bold?: boolean;
  italic?: boolean;
  underline?: boolean;
}

interface ParsedBlock {
  type: 'paragraph' | 'heading' | 'ul_item' | 'ol_item';
  index?: number;
  segments: TextSegment[];
}

function decodeEntities(str: string): string {
  return str
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

export function stripRichText(html?: string): string {
  if (!html) return '';
  return decodeEntities(
    html
      .replace(/<br\s*\/?>/gi, '\n')
      .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
      .replace(/<[^>]*>/g, '')
  )
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function parseInlineSegments(fragment: string): TextSegment[] {
  const clean = fragment.replace(/<br\s*\/?>/gi, '\n');
  const tokens = clean.split(/(<\/?(?:b|strong|i|em|u|span)[^>]*>)/gi);
  const segments: TextSegment[] = [];

  let bold = false;
  let italic = false;
  let underline = false;

  for (const token of tokens) {
    if (!token) continue;
    const lower = token.toLowerCase();
    if (/^<(b|strong)(\s|>)/.test(lower)) {
      bold = true;
    } else if (/^<\/(b|strong)>/.test(lower)) {
      bold = false;
    } else if (/^<(i|em)(\s|>)/.test(lower)) {
      italic = true;
    } else if (/^<\/(i|em)>/.test(lower)) {
      italic = false;
    } else if (/^<u(\s|>)/.test(lower)) {
      underline = true;
    } else if (/^<\/u>/.test(lower)) {
      underline = false;
    } else if (/^<\/?span/.test(lower) || /^<[^>]+>$/.test(lower)) {
      // Ignore unrecognized inline tags safely
    } else {
      const decoded = decodeEntities(token.replace(/<[^>]*>/g, ''));
      if (decoded.length > 0) {
        segments.push({ text: decoded, bold, italic, underline });
      }
    }
  }

  return segments;
}

function parseHtmlBlocks(rawContent: string): ParsedBlock[] {
  const trimmed = rawContent.trim();
  if (!trimmed) return [];

  // Handle plain text (no HTML tags) gracefully including bullet-like lines
  if (!/<[a-z][\s\S]*>/i.test(trimmed)) {
    return trimmed
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line): ParsedBlock => {
        if (/^[•\-*]\s+/.test(line)) {
          return {
            type: 'ul_item',
            segments: [{ text: line.replace(/^[•\-*]\s+/, '') }],
          };
        }
        const numMatch = line.match(/^(\d+)[.)]\s+(.*)$/);
        if (numMatch) {
          return {
            type: 'ol_item',
            index: Number(numMatch[1]),
            segments: [{ text: numMatch[2] }],
          };
        }
        return {
          type: 'paragraph',
          segments: [{ text: line }],
        };
      });
  }

  const normalized = trimmed
    .replace(/<\/?(?:p|div)[^>]*>/gi, (m) => (m.startsWith('</') ? '\n__BLK_END__\n' : '\n__BLK_P__\n'))
    .replace(/<h[1-6][^>]*>/gi, '\n__BLK_H__\n')
    .replace(/<\/h[1-6]>/gi, '\n__BLK_END__\n')
    .replace(/<ul[^>]*>/gi, '\n__UL_START__\n')
    .replace(/<\/ul>/gi, '\n__LIST_END__\n')
    .replace(/<ol[^>]*>/gi, '\n__OL_START__\n')
    .replace(/<\/ol>/gi, '\n__LIST_END__\n')
    .replace(/<li[^>]*>/gi, '\n__LI_START__\n')
    .replace(/<\/li>/gi, '\n__LI_END__\n');

  const lines = normalized.split(/\r?\n/);
  const blocks: ParsedBlock[] = [];
  let listMode: 'none' | 'ul' | 'ol' = 'none';
  let olCounter = 1;
  let currentMode: 'paragraph' | 'heading' | 'li' = 'paragraph';
  let buffer: string[] = [];

  const flush = () => {
    const joined = buffer.join(' ').trim();
    buffer = [];
    if (!joined) return;
    const segments = parseInlineSegments(joined);
    if (segments.length === 0) return;

    if (currentMode === 'heading') {
      blocks.push({ type: 'heading', segments });
    } else if (currentMode === 'li') {
      if (listMode === 'ol') {
        blocks.push({ type: 'ol_item', index: olCounter++, segments });
      } else {
        blocks.push({ type: 'ul_item', segments });
      }
    } else {
      blocks.push({ type: 'paragraph', segments });
    }
  };

  for (const token of lines) {
    const t = token.trim();
    if (!t) continue;
    if (t === '__UL_START__') {
      flush();
      listMode = 'ul';
      currentMode = 'paragraph';
    } else if (t === '__OL_START__') {
      flush();
      listMode = 'ol';
      olCounter = 1;
      currentMode = 'paragraph';
    } else if (t === '__LIST_END__') {
      flush();
      listMode = 'none';
      currentMode = 'paragraph';
    } else if (t === '__LI_START__') {
      flush();
      currentMode = 'li';
    } else if (t === '__LI_END__') {
      flush();
      currentMode = 'paragraph';
    } else if (t === '__BLK_H__') {
      flush();
      currentMode = 'heading';
    } else if (t === '__BLK_P__' || t === '__BLK_END__') {
      flush();
      currentMode = 'paragraph';
    } else {
      buffer.push(token);
    }
  }
  flush();

  return blocks;
}

export const RichTextRenderer: React.FC<RichTextRendererProps> = ({
  content,
  baseFontSize = 13.5,
  color = colors.textMedium,
  lineHeight,
  style,
}) => {
  const { scaleFont, scaleHeight, scaleWidth } = useResponsive();
  if (!content || !stripRichText(content)) {
    return null;
  }

  const blocks = parseHtmlBlocks(content);
  const resolvedFontSize = scaleFont(baseFontSize);
  const resolvedLineHeight = lineHeight ? scaleFont(lineHeight) : Math.round(resolvedFontSize * 1.5);

  const renderSegments = (segments: TextSegment[], isHeading = false) =>
    segments.map((seg, idx) => (
      <Text
        key={idx}
        style={{
          fontFamily:
            seg.bold || isHeading ? typography.sansBold : typography.sansRegular,
          fontWeight: seg.bold || isHeading ? '700' : '400',
          fontStyle: seg.italic ? 'italic' : 'normal',
          textDecorationLine: seg.underline ? 'underline' : 'none',
          fontSize: isHeading ? scaleFont(baseFontSize + 2) : resolvedFontSize,
          lineHeight: isHeading ? Math.round(scaleFont(baseFontSize + 2) * 1.4) : resolvedLineHeight,
          color: isHeading ? colors.textDark : color,
        }}
      >
        {seg.text}
      </Text>
    ));

  return (
    <View style={style}>
      {blocks.map((block, idx) => {
        if (block.type === 'ul_item' || block.type === 'ol_item') {
          return (
            <View
              key={idx}
              style={{
                flexDirection: 'row',
                alignItems: 'flex-start',
                marginBottom: idx < blocks.length - 1 ? scaleHeight(5) : 0,
                paddingLeft: scaleWidth(4),
              }}
            >
              <Text
                style={{
                  fontFamily: typography.sansBold,
                  fontSize: resolvedFontSize,
                  lineHeight: resolvedLineHeight,
                  color: colors.primary,
                  marginRight: scaleWidth(8),
                  minWidth: block.type === 'ol_item' ? scaleWidth(18) : scaleWidth(10),
                }}
              >
                {block.type === 'ol_item' ? `${block.index}.` : '•'}
              </Text>
              <Text style={{ flex: 1, fontSize: resolvedFontSize, lineHeight: resolvedLineHeight, color }}>
                {renderSegments(block.segments)}
              </Text>
            </View>
          );
        }

        return (
          <Text
            key={idx}
            style={{
              marginBottom: idx < blocks.length - 1 ? scaleHeight(8) : 0,
              fontSize: resolvedFontSize,
              lineHeight: resolvedLineHeight,
              color,
            }}
          >
            {renderSegments(block.segments, block.type === 'heading')}
          </Text>
        );
      })}
    </View>
  );
};

export default RichTextRenderer;

