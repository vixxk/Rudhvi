import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { useResponsive } from '../../../../theme/useResponsive';
import { DailyPredictionData, ZodiacSign } from '../rashifalData';

interface PredictionDetailCardsProps {
  prediction: DailyPredictionData;
  sign: ZodiacSign;
  strings?: {
    overview?: string;
    careerAndFinance?: string;
    loveAndRelationship?: string;
    health?: string;
  };
}

export const PredictionDetailCards: React.FC<PredictionDetailCardsProps> = ({
  prediction,
  sign,
  strings,
}) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  const cards = [
    {
      id: 'overview',
      title: strings?.overview || 'Overview',
      score: prediction.scores.overall,
      text: prediction.overview,
    },
    {
      id: 'career_finance',
      title: strings?.careerAndFinance || 'Career & Finance',
      score: prediction.scores.finance,
      text: prediction.careerAndFinance,
    },
    {
      id: 'love_relationship',
      title: strings?.loveAndRelationship || 'Love & Relationship',
      score: prediction.scores.love,
      text: prediction.loveAndRelationship,
    },
    {
      id: 'health',
      title: strings?.health || 'Health',
      score: prediction.scores.health,
      text: prediction.health,
    },
  ];

  return (
    <View style={[styles.container, { paddingHorizontal: horizontalPadding }]}>
      {cards.map((card) => (
        <View
          key={card.id}
          style={[
            styles.card,
            {
              padding: scaleWidth(18),
              borderRadius: scaleWidth(16),
              marginBottom: scaleHeight(14),
            },
          ]}
        >
          {/* Header Row: Title & Score */}
          <View style={styles.cardHeaderRow}>
            <Text style={[styles.cardTitle, { fontSize: scaleFont(16.5) }]}>
              {card.title}
            </Text>
            <Text style={[styles.cardScore, { fontSize: scaleFont(15.5) }]}>
              {card.score}%
            </Text>
          </View>

          {/* Thin Gradient Accent Underline */}
          <View
            style={[
              styles.accentLineWrapper,
              { width: scaleWidth(120), height: scaleHeight(2.5), marginTop: scaleHeight(6) },
            ]}
          >
            <LinearGradient
              colors={[sign.theme.cardAccent, '#F59E0B']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.accentGradient}
            />
          </View>

          {/* Reading Paragraph */}
          <Text
            style={[
              styles.cardReadingText,
              {
                fontSize: scaleFont(14),
                lineHeight: scaleFont(22),
                marginTop: scaleHeight(12),
              },
            ]}
          >
            {card.text}
          </Text>
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardTitle: {
    color: '#0F172A',
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  cardScore: {
    color: '#0F172A',
    fontWeight: '600',
  },
  accentLineWrapper: {
    borderRadius: 2,
    overflow: 'hidden',
  },
  accentGradient: {
    width: '100%',
    height: '100%',
  },
  cardReadingText: {
    color: '#475569',
    fontWeight: '400',
  },
});

