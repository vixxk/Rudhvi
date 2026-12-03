import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
import { colors } from '../../../../theme/colors';
import { DailyPredictionData, ZodiacSign } from '../rashifalData';

interface RashifalScoreMatrixProps {
  prediction: DailyPredictionData;
  sign: ZodiacSign;
  strings?: {
    finance?: string;
    love?: string;
    health?: string;
    overall?: string;
    luckyNumberLabel?: string;
    luckyColourLabel?: string;
  };
}

const getLuckyColorHex = (colour: string): string => {
  const c = (colour || '').toLowerCase().trim();
  if (c.includes('gold') || c.includes('yellow')) return '#F59E0B';
  if (c.includes('crimson') || c.includes('red')) return '#EF4444';
  if (c.includes('saffron') || c.includes('orange')) return '#F97316';
  if (c.includes('emerald') || c.includes('green')) return '#10B981';
  if (c.includes('blue')) return '#3B82F6';
  if (c.includes('milky') || c.includes('pearl') || c.includes('white')) return '#E2E8F0';
  if (c.includes('pink') || c.includes('rose')) return '#EC4899';
  if (c.includes('amethyst') || c.includes('purple')) return '#8B5CF6';
  if (c.includes('coral')) return '#FB7185';
  return '#D99426';
};

export const RashifalScoreMatrix: React.FC<RashifalScoreMatrixProps> = ({
  prediction,
  sign,
  strings,
}) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  const clampScore = (val: number) => Math.max(0, Math.min(100, Math.round(Number(val) || 0)));
  const financeScore = clampScore(prediction.scores.finance);
  const loveScore = clampScore(prediction.scores.love);
  const healthScore = clampScore(prediction.scores.health);
  const overallScore = clampScore(prediction.scores.overall);

  const barHeight = scaleHeight(11);
  const barRadius = scaleWidth(6);
  const verticalBarHeight = scaleHeight(102);
  const verticalBarWidth = scaleWidth(50);

  const cleanColorHex = getLuckyColorHex(prediction.luckyColour);

  const categories = [
    { key: 'finance', label: strings?.finance || 'Finance', score: financeScore },
    { key: 'love', label: strings?.love || 'Love', score: loveScore },
    { key: 'health', label: strings?.health || 'Health', score: healthScore },
  ];

  return (
    <View style={[styles.outerContainer, { paddingHorizontal: horizontalPadding, marginBottom: scaleHeight(12) }]}>
      <View
        style={[
          styles.matrixCard,
          {
            padding: scaleWidth(16),
            borderRadius: scaleWidth(16),
          },
        ]}
      >
        {/* Row 1: Category Progress Bars + Vertical Overall Meter */}
        <View style={styles.scoresRow}>
          {/* Left: 3 Horizontal Progress Bars with crisp aligned percentages */}
          <View style={styles.horizontalBarsColumn}>
            {categories.map((cat, idx) => (
              <View
                key={cat.key}
                style={[styles.barItem, idx > 0 && { marginTop: scaleHeight(12) }]}
              >
                <View style={[styles.barHeaderRow, { marginBottom: scaleHeight(5) }]}>
                  <Text numberOfLines={1} style={[styles.barLabel, { fontSize: scaleFont(12.5) }]}>
                    {cat.label}
                  </Text>
                  <Text
                    style={[
                      styles.barScorePercent,
                      {
                        fontSize: scaleFont(12.5),
                        color: sign.theme.primary,
                      },
                    ]}
                  >
                    {cat.score}%
                  </Text>
                </View>
                <View
                  style={[
                    styles.barTrack,
                    { height: barHeight, borderRadius: barRadius },
                  ]}
                >
                  <View style={[styles.barFillContainer, { width: `${cat.score}%` }]}>
                    <LinearGradient
                      colors={sign.theme.gradient}
                      start={{ x: 0, y: 0 }}
                      end={{ x: 1, y: 0 }}
                      style={[styles.barFillGradient, { borderRadius: barRadius }]}
                    />
                  </View>
                </View>
              </View>
            ))}
          </View>

          {/* Right: Vertical Overall Pillar */}
          <View style={[styles.verticalBarColumn, { marginLeft: scaleWidth(16) }]}>
            <View
              style={[
                styles.verticalBarTrack,
                {
                  width: verticalBarWidth,
                  height: verticalBarHeight,
                  borderRadius: scaleWidth(14),
                },
              ]}
            >
              <View
                style={[
                  styles.verticalBarFillContainer,
                  {
                    height: `${overallScore}%`,
                    borderBottomLeftRadius: scaleWidth(13),
                    borderBottomRightRadius: scaleWidth(13),
                    borderTopLeftRadius: overallScore >= 94 ? scaleWidth(13) : scaleWidth(4),
                    borderTopRightRadius: overallScore >= 94 ? scaleWidth(13) : scaleWidth(4),
                  },
                ]}
              >
                <LinearGradient
                  colors={sign.theme.gradient}
                  start={{ x: 0, y: 1 }}
                  end={{ x: 0, y: 0 }}
                  style={styles.verticalFillGradient}
                />
              </View>
            </View>
            <Text
              style={[
                styles.overallPercentValue,
                {
                  fontSize: scaleFont(13),
                  color: sign.theme.primary,
                  marginTop: scaleHeight(6),
                },
              ]}
            >
              {overallScore}%
            </Text>
            <Text
              numberOfLines={1}
              style={[
                styles.overallLabel,
                { fontSize: scaleFont(11), marginTop: scaleHeight(1) },
              ]}
            >
              {strings?.overall || 'Overall'}
            </Text>
          </View>
        </View>

        {/* Divider */}
        <View style={[styles.sectionDivider, { marginVertical: scaleHeight(14) }]} />

        {/* Row 2: Lucky Number & Lucky Colour */}
        <View style={styles.luckyStatsRow}>
          {/* Lucky Number Card */}
          <View
            style={[
              styles.luckyCard,
              {
                paddingHorizontal: scaleWidth(12),
                paddingVertical: scaleHeight(10),
                borderRadius: scaleWidth(12),
              },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <View
                style={[
                  styles.cardIconCircle,
                  {
                    width: scaleWidth(24),
                    height: scaleWidth(24),
                    borderRadius: scaleWidth(12),
                  },
                ]}
              >
                <Ionicons name="sparkles" size={scaleFont(12)} color="#D99426" />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.cardHeaderLabel,
                  { fontSize: scaleFont(11.5), marginLeft: scaleWidth(6), flex: 1 },
                ]}
              >
                {strings?.luckyNumberLabel?.replace('\n', ' ') || 'Lucky Number'}
              </Text>
            </View>

            <View style={[styles.cardValueRow, { marginTop: scaleHeight(6) }]}>
              <Text
                style={[
                  styles.luckyNumberBig,
                  {
                    fontSize: scaleFont(24),
                    lineHeight: scaleFont(28),
                  },
                ]}
              >
                {prediction.luckyNumber}
              </Text>
            </View>
          </View>

          {/* Lucky Colour Card */}
          <View
            style={[
              styles.luckyCard,
              {
                paddingHorizontal: scaleWidth(12),
                paddingVertical: scaleHeight(10),
                borderRadius: scaleWidth(12),
              },
            ]}
          >
            <View style={styles.cardHeaderRow}>
              <View
                style={[
                  styles.cardIconCircle,
                  {
                    width: scaleWidth(24),
                    height: scaleWidth(24),
                    borderRadius: scaleWidth(12),
                  },
                ]}
              >
                <Ionicons name="color-palette" size={scaleFont(12)} color={colors.primary} />
              </View>
              <Text
                numberOfLines={1}
                style={[
                  styles.cardHeaderLabel,
                  { fontSize: scaleFont(11.5), marginLeft: scaleWidth(6), flex: 1 },
                ]}
              >
                {strings?.luckyColourLabel?.replace('\n', ' ') || 'Lucky Colour'}
              </Text>
            </View>

            <View style={[styles.colorContentRow, { marginTop: scaleHeight(8) }]}>
              <View
                style={[
                  styles.colorDot,
                  {
                    backgroundColor: cleanColorHex,
                    width: scaleWidth(17),
                    height: scaleWidth(17),
                    borderRadius: scaleWidth(8.5),
                  },
                ]}
              />
              <Text
                style={[
                  styles.luckyColorName,
                  {
                    fontSize: scaleFont(14),
                    marginLeft: scaleWidth(8),
                  },
                ]}
                numberOfLines={2}
              >
                {prediction.luckyColour}
              </Text>
            </View>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  outerContainer: {
    width: '100%',
  },
  matrixCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 6,
    elevation: 2,
  },
  scoresRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  horizontalBarsColumn: {
    flex: 1,
  },
  barItem: {
    width: '100%',
  },
  barHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  barLabel: {
    color: '#334155',
    fontFamily: typography.sansSemiBold,
    fontWeight: '600',
    flex: 1,
    paddingRight: 8,
  },
  barScorePercent: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
  },
  barTrack: {
    width: '100%',
    backgroundColor: '#F3EFE6',
    overflow: 'hidden',
  },
  barFillContainer: {
    height: '100%',
  },
  barFillGradient: {
    height: '100%',
    width: '100%',
  },
  verticalBarColumn: {
    alignItems: 'center',
  },
  verticalBarTrack: {
    backgroundColor: '#F3EFE6',
    borderWidth: 1,
    borderColor: '#E8DFCE',
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  verticalBarFillContainer: {
    width: '100%',
    overflow: 'hidden',
  },
  verticalFillGradient: {
    width: '100%',
    height: '100%',
  },
  overallPercentValue: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
    textAlign: 'center',
  },
  overallLabel: {
    fontFamily: typography.sansMedium,
    color: '#64748B',
    textAlign: 'center',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: '#F3EFE9',
  },
  luckyStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'stretch',
  },
  luckyCard: {
    width: '48.5%',
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    justifyContent: 'center',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cardIconCircle: {
    backgroundColor: '#FFF7E8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardHeaderLabel: {
    fontFamily: typography.sansMedium,
    color: '#64748B',
  },
  cardValueRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  luckyNumberBig: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: '#800000',
    fontWeight: '700',
  },
  colorContentRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  colorDot: {
    borderWidth: 1.5,
    borderColor: '#CBD5E1',
  },
  luckyColorName: {
    flex: 1,
    fontFamily: typography.sansBold,
    color: '#1C1917',
    fontWeight: '700',
  },
});
