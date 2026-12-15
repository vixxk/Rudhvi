import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';

export interface GlobalSearchResultItem {
  id: string;
  type: 'puja' | 'astrologer' | 'product' | 'service';
  title: string;
  subtitle: string;
  keywords?: string;
  iconName: keyof typeof Ionicons.glyphMap;
  badgeLabel: string;
  badgeBg: string;
  badgeColor: string;
  onSelect: () => void;
}

interface GlobalSearchResultsCardProps {
  query: string;
  results: GlobalSearchResultItem[];
  currentLanguage?: string;
  onClear: () => void;
  onSuggestionTap: (text: string) => void;
}

export default function GlobalSearchResultsCard({
  query,
  results,
  currentLanguage = 'English',
  onClear,
  onSuggestionTap,
}: GlobalSearchResultsCardProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const rev = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const suggestionChips: Array<{
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
  }> = [
    { label: rev.searchChipPuja, icon: 'flame-outline' },
    { label: rev.searchChipAstrology, icon: 'planet-outline' },
    { label: rev.searchChipStore, icon: 'bag-handle-outline' },
  ];

  return (
    <View
      style={[
        styles.container,
        {
          padding: scaleWidth(14),
          borderRadius: scaleWidth(16),
          marginBottom: scaleHeight(14),
        },
      ]}
    >
      {/* Top Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="search" size={scaleFont(14)} color={colors.primary} />
          <Text
            numberOfLines={1}
            style={[styles.headerTitle, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(6) }]}
          >
            {rev.searchResultsForPrefix} &ldquo;{query}&rdquo; ({results.length})
          </Text>
        </View>

        <TouchableOpacity
          onPress={onClear}
          activeOpacity={0.7}
          style={styles.clearBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={[styles.clearBtnText, { fontSize: scaleFont(11.5) }]}>
            {rev.searchClearBtn}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Results List */}
      {results.length > 0 ? (
        <View style={[styles.resultsList, { marginTop: scaleHeight(8) }]}>
          {results.slice(0, 8).map((item, idx, visibleList) => (
            <TouchableOpacity
              key={`${item.id}_${idx}`}
              activeOpacity={0.8}
              onPress={item.onSelect}
              style={[
                styles.resultRow,
                {
                  paddingVertical: scaleHeight(9),
                  borderBottomWidth: idx < visibleList.length - 1 ? 1 : 0,
                },
              ]}
            >
              <View
                style={[
                  styles.iconBox,
                  {
                    width: scaleWidth(36),
                    height: scaleWidth(36),
                    borderRadius: scaleWidth(18),
                    backgroundColor: item.badgeBg,
                  },
                ]}
              >
                <Ionicons name={item.iconName} size={scaleFont(16.5)} color={item.badgeColor} />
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
        <View style={[styles.emptyBox, { paddingTop: scaleHeight(16), paddingBottom: scaleHeight(6) }]}>
          {/* Custom Layered Sacred No-Match Emblem */}
          <View
            style={[
              styles.emptyOuterHalo,
              {
                width: scaleWidth(68),
                height: scaleWidth(68),
                borderRadius: scaleWidth(34),
              },
            ]}
          >
            <View
              style={[
                styles.emptyInnerMedallion,
                {
                  width: scaleWidth(46),
                  height: scaleWidth(46),
                  borderRadius: scaleWidth(23),
                },
              ]}
            >
              <Ionicons name="search-outline" size={scaleFont(21)} color={colors.primary} />
            </View>
            <View
              style={[
                styles.emptyCornerBadge,
                {
                  width: scaleWidth(20),
                  height: scaleWidth(20),
                  borderRadius: scaleWidth(10),
                  right: scaleWidth(4),
                  bottom: scaleWidth(4),
                },
              ]}
            >
              <Ionicons name="close" size={scaleFont(11.5)} color="#FFFFFF" />
            </View>
          </View>

          <Text
            style={[
              styles.emptyText,
              { fontSize: scaleFont(13.5), marginTop: scaleHeight(10), paddingHorizontal: scaleWidth(10) },
            ]}
          >
            {rev.searchNoMatchesTitle} &ldquo;{query}&rdquo;
          </Text>
          <Text
            style={[
              styles.emptySub,
              {
                fontSize: scaleFont(11.5),
                marginTop: scaleHeight(4),
                paddingHorizontal: scaleWidth(12),
                lineHeight: scaleFont(16),
              },
            ]}
          >
            {rev.searchNoMatchesHint}
          </Text>

          <View style={[styles.emptyDivider, { marginVertical: scaleHeight(12) }]} />

          <Text style={[styles.tryLabel, { fontSize: scaleFont(10.5), marginBottom: scaleHeight(8) }]}>
            {rev.searchTryPopularLabel}
          </Text>

          <View style={[styles.quickChips, { gap: scaleWidth(6) }]}>
            {suggestionChips.map((chip) => (
              <TouchableOpacity
                key={chip.label}
                activeOpacity={0.78}
                onPress={() => onSuggestionTap(chip.label)}
                style={[
                  styles.quickChip,
                  {
                    paddingHorizontal: scaleWidth(10),
                    paddingVertical: scaleHeight(6),
                    borderRadius: scaleWidth(16),
                  },
                ]}
              >
                <Ionicons
                  name={chip.icon}
                  size={scaleFont(12.5)}
                  color={colors.primary}
                  style={{ marginRight: scaleWidth(4.5) }}
                />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.72}
                  style={[styles.quickChipText, { fontSize: scaleFont(11.5), flexShrink: 1 }]}
                >
                  {chip.label}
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
    borderColor: '#ECE4DA',
    shadowColor: '#9E1B22',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 3,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3EFE9',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  headerTitle: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
    flexShrink: 1,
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
  emptyOuterHalo: {
    backgroundColor: '#FFF5F5',
    borderWidth: 1.2,
    borderStyle: 'dashed',
    borderColor: '#E9C4C7',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  emptyInnerMedallion: {
    backgroundColor: '#FFFDF8',
    borderWidth: 1.5,
    borderColor: colors.gold,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#9E1B22',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  emptyCornerBadge: {
    position: 'absolute',
    backgroundColor: colors.primary,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontFamily: typography.serifBold,
    color: colors.textDark,
    textAlign: 'center',
    fontWeight: '700',
  },
  emptySub: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
    textAlign: 'center',
  },
  emptyDivider: {
    width: '86%',
    height: 1,
    backgroundColor: '#F2ECE4',
  },
  tryLabel: {
    fontFamily: typography.sansBold,
    color: colors.textMedium,
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  quickChips: {
    flexDirection: 'row',
    flexWrap: 'nowrap',
    justifyContent: 'center',
    alignItems: 'center',
    width: '100%',
  },
  quickChip: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 1,
    minWidth: 0,
    backgroundColor: '#FFF8E7',
    borderWidth: 1,
    borderColor: '#ECD3A6',
  },
  quickChipText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
});
