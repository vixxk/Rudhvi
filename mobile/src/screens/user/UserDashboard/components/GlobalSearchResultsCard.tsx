import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

export interface GlobalSearchResultItem {
  id: string;
  type: 'puja' | 'astrologer' | 'product' | 'service';
  title: string;
  subtitle: string;
  iconName: keyof typeof Ionicons.glyphMap;
  badgeLabel: string;
  badgeBg: string;
  badgeColor: string;
  onSelect: () => void;
}

interface GlobalSearchResultsCardProps {
  query: string;
  results: GlobalSearchResultItem[];
  onClear: () => void;
  onSuggestionTap: (text: string) => void;
}

export default function GlobalSearchResultsCard({
  query,
  results,
  onClear,
  onSuggestionTap,
}: GlobalSearchResultsCardProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();

  return (
    <View
      style={[
        styles.container,
        {
          padding: scaleWidth(14),
          borderRadius: scaleWidth(14),
          marginBottom: scaleHeight(14),
        },
      ]}
    >
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="search" size={scaleFont(14)} color={colors.primary} />
          <Text style={[styles.headerTitle, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(6) }]}>
            Results for "{query}" ({results.length})
          </Text>
        </View>

        <TouchableOpacity
          onPress={onClear}
          activeOpacity={0.7}
          style={styles.clearBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={[styles.clearBtnText, { fontSize: scaleFont(11.5) }]}>
            Clear
          </Text>
        </TouchableOpacity>
      </View>

      {/* Results List */}
      {results.length > 0 ? (
        <View style={[styles.resultsList, { marginTop: scaleHeight(8) }]}>
          {results.slice(0, 7).map((item, idx) => (
            <TouchableOpacity
              key={`${item.id}_${idx}`}
              activeOpacity={0.8}
              onPress={item.onSelect}
              style={[
                styles.resultRow,
                {
                  paddingVertical: scaleHeight(9),
                  borderBottomWidth: idx < results.length - 1 ? 1 : 0,
                },
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  {
                    width: scaleWidth(34),
                    height: scaleWidth(34),
                    borderRadius: scaleWidth(17),
                    backgroundColor: item.badgeBg,
                  },
                ]}
              >
                <Ionicons name={item.iconName} size={scaleFont(16)} color={item.badgeColor} />
              </View>

              <View style={[styles.textBlock, { marginLeft: scaleWidth(10) }]}>
                <View style={styles.titleWithBadge}>
                  <Text
                    style={[styles.itemTitle, { fontSize: scaleFont(13) }]}
                    numberOfLines={1}
                  >
                    {item.title}
                  </Text>
                  <View
                    style={[
                      styles.typeBadge,
                      {
                        backgroundColor: item.badgeBg,
                        paddingHorizontal: scaleWidth(6),
                        paddingVertical: scaleHeight(1.5),
                        borderRadius: scaleWidth(6),
                        marginLeft: scaleWidth(6),
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.typeBadgeText,
                        { fontSize: scaleFont(9), color: item.badgeColor },
                      ]}
                    >
                      {item.badgeLabel}
                    </Text>
                  </View>
                </View>

                <Text
                  style={[styles.itemSubtitle, { fontSize: scaleFont(11), marginTop: scaleHeight(1.5) }]}
                  numberOfLines={1}
                >
                  {item.subtitle}
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={scaleFont(15)} color="#C7C7CC" />
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <View style={[styles.emptyBox, { paddingVertical: scaleHeight(14) }]}>
          <Ionicons name="sparkles-outline" size={scaleFont(24)} color="#BDBDBD" />
          <Text style={[styles.emptyText, { fontSize: scaleFont(12.5), marginTop: scaleHeight(6) }]}>
            No direct matches for "{query}".
          </Text>
          <Text style={[styles.emptySub, { fontSize: scaleFont(11), marginTop: scaleHeight(2) }]}>
            Try searching:
          </Text>

          <View style={[styles.quickChips, { marginTop: scaleHeight(8) }]}>
            {['Maa Tara', 'Astrology', 'Rudraksha', 'Kundli'].map((sug) => (
              <TouchableOpacity
                key={sug}
                activeOpacity={0.75}
                onPress={() => onSuggestionTap(sug)}
                style={[
                  styles.quickChip,
                  {
                    paddingHorizontal: scaleWidth(10),
                    paddingVertical: scaleHeight(4),
                    borderRadius: scaleWidth(12),
                  },
                ]}
              >
                <Text style={[styles.quickChipText, { fontSize: scaleFont(11) }]}>
                  {sug}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#ECE7E1',
    shadowColor: '#9E1B22',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 6,
    elevation: 3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#F3EFE9',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  headerTitle: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
  },
  clearBtn: {
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  clearBtnText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary,
  },
  resultsList: {},
  resultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomColor: '#F7F5F2',
  },
  iconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  textBlock: {
    flex: 1,
  },
  titleWithBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  itemTitle: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
    flexShrink: 1,
  },
  typeBadge: {
    alignSelf: 'center',
  },
  typeBadgeText: {
    fontFamily: typography.sansBold,
    letterSpacing: 0.3,
  },
  itemSubtitle: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
  },
  emptyBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: typography.serifBold,
    color: colors.textDark,
    textAlign: 'center',
  },
  emptySub: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
    textAlign: 'center',
  },
  quickChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: 6,
  },
  quickChip: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FED7D7',
  },
  quickChipText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
});

