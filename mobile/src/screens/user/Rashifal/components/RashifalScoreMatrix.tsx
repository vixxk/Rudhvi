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

  const financeScore = prediction.scores.finance;
  const loveScore = prediction.scores.love;
  const healthScore = prediction.scores.health;
  const overallScore = prediction.scores.overall;

  const barHeight = scaleHeight(28);
  const barRadius = scaleWidth(12);
  const verticalBarHeight = scaleHeight(146);
  const verticalBarWidth = scaleWidth(62);

  const cleanColorHex = getLuckyColorHex(prediction.luckyColour);

  return (
    <View style={[styles.container, { paddingHorizontal: horizontalPadding }]}>
      {/* Row 1: Scores (Horizontal Category Bars + Vertical Overall Meter) */}
      <View style={styles.scoresRow}>
        {/* Left: 3 Horizontal Progress Bars */}
        <View style={styles.horizontalBarsColumn}>
          {/* Finance Bar */}
          <View style={styles.barItem}>
            <View
              style={[
                styles.barTrack,
                { height: barHeight, borderRadius: barRadius },
              ]}
            >
              <View style={[styles.barFillContainer, { width: `${financeScore}%` }]}>
                <LinearGradient
                  colors={sign.theme.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.barFillGradient, { borderRadius: barRadius }]}
                >
                  <Text style={[styles.scoreInsideText, { fontSize: scaleFont(12) }]}>
                    {financeScore}%
                  </Text>
                </LinearGradient>
              </View>
            </View>
            <Text style={[styles.barLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(3) }]}>
              {strings?.finance || 'Finance'}
            </Text>
          </View>

          {/* Love Bar */}
          <View style={[styles.barItem, { marginTop: scaleHeight(8) }]}>
            <View
              style={[
                styles.barTrack,
                { height: barHeight, borderRadius: barRadius },
              ]}
            >
              <View style={[styles.barFillContainer, { width: `${loveScore}%` }]}>
                <LinearGradient
                  colors={sign.theme.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.barFillGradient, { borderRadius: barRadius }]}
                >
                  <Text style={[styles.scoreInsideText, { fontSize: scaleFont(12) }]}>
                    {loveScore}%
                  </Text>
                </LinearGradient>
              </View>
            </View>
            <Text style={[styles.barLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(3) }]}>
              {strings?.love || 'Love'}
            </Text>
          </View>

          {/* Health Bar */}
          <View style={[styles.barItem, { marginTop: scaleHeight(8) }]}>
            <View
              style={[
                styles.barTrack,
                { height: barHeight, borderRadius: barRadius },
              ]}
            >
              <View style={[styles.barFillContainer, { width: `${healthScore}%` }]}>
                <LinearGradient
                  colors={sign.theme.gradient}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[styles.barFillGradient, { borderRadius: barRadius }]}
                >
                  <Text style={[styles.scoreInsideText, { fontSize: scaleFont(12) }]}>
                    {healthScore}%
                  </Text>
                </LinearGradient>
              </View>
            </View>
            <Text style={[styles.barLabel, { fontSize: scaleFont(12), marginTop: scaleHeight(3) }]}>
              {strings?.health || 'Health'}
            </Text>
          </View>
        </View>

        {/* Right: Vertical Overall Meter */}
        <View style={[styles.verticalBarColumn, { marginLeft: scaleWidth(12) }]}>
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
                  borderBottomLeftRadius: scaleWidth(14),
                  borderBottomRightRadius: scaleWidth(14),
                  borderTopLeftRadius: overallScore >= 95 ? scaleWidth(14) : 0,
                  borderTopRightRadius: overallScore >= 95 ? scaleWidth(14) : 0,
                },
              ]}
            >
              <LinearGradient
                colors={sign.theme.gradient}
                start={{ x: 0, y: 1 }}
                end={{ x: 0, y: 0 }}
                style={styles.verticalFillGradient}
              >
                <Text
                  style={[
                    styles.scoreInsideText,
                    { fontSize: scaleFont(13), marginTop: scaleHeight(8) },
                  ]}
                >
                  {overallScore}%
                </Text>
              </LinearGradient>
            </View>
          </View>
          <Text
            style={[
              styles.barLabel,
              { fontSize: scaleFont(12), marginTop: scaleHeight(5), textAlign: 'center' },
            ]}
          >
            {strings?.overall || 'Overall'}
          </Text>
        </View>
      </View>

      {/* Row 2: Auspicious Daily Cards (Lucky Number & Lucky Colour with generous space) */}
      <View style={[styles.luckyStatsRow, { marginTop: scaleHeight(12) }]}>
        {/* Lucky Number Card */}
        <View
          style={[
            styles.luckyCard,
            {
              paddingHorizontal: scaleWidth(14),
              paddingVertical: scaleHeight(11),
              borderRadius: scaleWidth(14),
            },
          ]}
        >
          <View style={styles.cardHeaderRow}>
            <View style={[styles.cardIconCircle, { width: scaleWidth(24), height: scaleWidth(24), borderRadius: scaleWidth(12) }]}>
              <Ionicons name="sparkles" size={scaleFont(12)} color="#D99426" />
            </View>
            <Text style={[styles.cardHeaderLabel, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(6) }]}>
              {strings?.luckyNumberLabel?.replace('\n', ' ') || 'Lucky Number'}
            </Text>
          </View>

          <View style={[styles.cardValueRow, { marginTop: scaleHeight(6) }]}>
            <Text
              style={[
                styles.luckyNumberBig,
                {
                  fontSize: scaleFont(26),
                  fontFamily: typography.serifBold || 'serif',
                },
              ]}
            >
              {prediction.luckyNumber}
            </Text>
            <Text style={[styles.subValueTag, { fontSize: scaleFont(10.5), marginLeft: scaleWidth(6) }]}>
              Shubh Ank
            </Text>
          </View>
        </View>

        {/* Lucky Colour Card - Full generous width & clear color presentation */}
        <View
          style={[
            styles.luckyCard,
            {
              paddingHorizontal: scaleWidth(14),
              paddingVertical: scaleHeight(11),
              borderRadius: scaleWidth(14),
            },
          ]}
        >
          <View style={styles.cardHeaderRow}>
            <View style={[styles.cardIconCircle, { width: scaleWidth(24), height: scaleWidth(24), borderRadius: scaleWidth(12) }]}>
              <Ionicons name="color-palette" size={scaleFont(12)} color={colors.primary} />
            </View>
            <Text style={[styles.cardHeaderLabel, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(6) }]}>
              {strings?.luckyColourLabel?.replace('\n', ' ') || 'Lucky Colour'}
            </Text>
          </View>

          <View style={[styles.colorContentRow, { marginTop: scaleHeight(6) }]}>
            <View
              style={[
                styles.colorDot,
                {
                  backgroundColor: cleanColorHex,
                  width: scaleWidth(18),
                  height: scaleWidth(18),
                  borderRadius: scaleWidth(9),
                },
              ]}
            />
            <Text
              style={[
                styles.luckyColorName,
                {
                  fontSize: scaleFont(14.5),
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
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
  },
  scoresRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  horizontalBarsColumn: {
    flex: 1,
  },
  barItem: {
    width: '100%',
  },
  barTrack: {
    width: '100%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  barFillContainer: {
    height: '100%',
  },
  barFillGradient: {
    height: '100%',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreInsideText: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  barLabel: {
    color: '#475569',
    fontFamily: typography.sansMedium,
  },
  verticalBarColumn: {
    alignItems: 'center',
  },
  verticalBarTrack: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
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
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  luckyStatsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'stretch',
  },
  luckyCard: {
    width: '48.5%',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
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
    alignItems: 'baseline',
  },
  luckyNumberBig: {
    color: '#800000',
    fontWeight: '800',
    lineHeight: 30,
  },
  subValueTag: {
    fontFamily: typography.sansRegular,
    color: '#94A3B8',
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
    color: '#0F172A',
    fontWeight: '700',
  },
});
