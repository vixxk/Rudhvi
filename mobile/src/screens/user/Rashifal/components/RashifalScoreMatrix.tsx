import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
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
  const verticalBarWidth = scaleWidth(56);
  const statCardWidth = scaleWidth(68);
  const statCardHeight = scaleHeight(58);

  return (
    <View style={[styles.matrixContainer, { paddingHorizontal: horizontalPadding }]}>
      {/* Column 1: 3 Horizontal Progress Bars */}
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
          <Text style={[styles.barLabel, { fontSize: scaleFont(12.5), marginTop: scaleHeight(4) }]}>
            {strings?.finance || 'Finance'}
          </Text>
        </View>

        {/* Love Bar */}
        <View style={[styles.barItem, { marginTop: scaleHeight(10) }]}>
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
          <Text style={[styles.barLabel, { fontSize: scaleFont(12.5), marginTop: scaleHeight(4) }]}>
            {strings?.love || 'Love'}
          </Text>
        </View>

        {/* Health Bar */}
        <View style={[styles.barItem, { marginTop: scaleHeight(10) }]}>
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
          <Text style={[styles.barLabel, { fontSize: scaleFont(12.5), marginTop: scaleHeight(4) }]}>
            {strings?.health || 'Health'}
          </Text>
        </View>
      </View>

      {/* Column 2: Vertical Overall Bar */}
      <View style={styles.verticalBarColumn}>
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
            { fontSize: scaleFont(12.5), marginTop: scaleHeight(6), textAlign: 'center' },
          ]}
        >
          {strings?.overall || 'Overall'}
        </Text>
      </View>

      {/* Column 3: Two Stat Boxes (Lucky Number & Lucky Colour) */}
      <View style={styles.statCardsColumn}>
        {/* Lucky Number */}
        <View style={styles.statItem}>
          <View
            style={[
              styles.statCardBox,
              {
                width: statCardWidth,
                height: statCardHeight,
                borderRadius: scaleWidth(12),
              },
            ]}
          >
            <Text
              style={[
                styles.luckyNumberValue,
                {
                  fontSize: scaleFont(24),
                  fontFamily: typography.serifBold || 'serif',
                },
              ]}
            >
              {prediction.luckyNumber}
            </Text>
          </View>
          <Text
            style={[
              styles.statLabel,
              { fontSize: scaleFont(11.5), marginTop: scaleHeight(4) },
            ]}
          >
            {strings?.luckyNumberLabel || 'Lucky\nNumber'}
          </Text>
        </View>

        {/* Lucky Colour */}
        <View style={[styles.statItem, { marginTop: scaleHeight(8) }]}>
          <View
            style={[
              styles.statCardBox,
              {
                width: statCardWidth,
                height: statCardHeight,
                borderRadius: scaleWidth(12),
              },
            ]}
          >
            <Text
              numberOfLines={1}
              style={[
                styles.luckyColorValue,
                { fontSize: scaleFont(14), fontWeight: '700' },
              ]}
            >
              {prediction.luckyColour}
            </Text>
          </View>
          <Text
            style={[
              styles.statLabel,
              { fontSize: scaleFont(11.5), marginTop: scaleHeight(4) },
            ]}
          >
            {strings?.luckyColourLabel || 'Lucky\nColour'}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  matrixContainer: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    marginVertical: 8,
  },
  horizontalBarsColumn: {
    flex: 1.35,
    marginRight: 10,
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
    fontWeight: '500',
  },
  verticalBarColumn: {
    alignItems: 'center',
    marginRight: 10,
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
  statCardsColumn: {
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
  },
  statCardBox: {
    backgroundColor: '#FAFAFA',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  luckyNumberValue: {
    color: '#0F172A',
    fontWeight: '800',
  },
  luckyColorValue: {
    color: '#0F172A',
    textAlign: 'center',
  },
  statLabel: {
    color: '#64748B',
    fontWeight: '500',
    textAlign: 'center',
    lineHeight: 15,
  },
});

