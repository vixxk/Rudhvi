import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';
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

  const cards: {
    id: string;
    title: string;
    score: number;
    text: string;
    icon: keyof typeof Ionicons.glyphMap;
  }[] = [
    {
      id: 'overview',
      title: strings?.overview || 'Overview',
      score: prediction.scores.overall,
      text: prediction.overview,
      icon: 'sunny-outline',
    },
    {
      id: 'career_finance',
      title: strings?.careerAndFinance || 'Career & Finance',
      score: prediction.scores.finance,
      text: prediction.careerAndFinance,
      icon: 'trending-up-outline',
    },
    {
      id: 'love_relationship',
      title: strings?.loveAndRelationship || 'Love & Relationship',
      score: prediction.scores.love,
      text: prediction.loveAndRelationship,
      icon: 'heart-outline',
    },
    {
      id: 'health',
      title: strings?.health || 'Health',
      score: prediction.scores.health,
      text: prediction.health,
      icon: 'fitness-outline',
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
              padding: scaleWidth(16),
              borderRadius: scaleWidth(16),
              marginBottom: scaleHeight(12),
            },
          ]}
        >
          {/* Header Row: Icon + Title + Score Pill */}
          <View style={styles.cardHeaderRow}>
            <View style={styles.titleLeftGroup}>
              <View
                style={[
                  styles.iconCircle,
                  {
                    width: scaleWidth(30),
                    height: scaleWidth(30),
                    borderRadius: scaleWidth(15),
                    backgroundColor: sign.theme.lightBg,
                    marginRight: scaleWidth(10),
                  },
                ]}
              >
                <Ionicons name={card.icon} size={scaleFont(16)} color={sign.theme.primary} />
              </View>
              <Text
                numberOfLines={2}
                style={[styles.cardTitle, { fontSize: scaleFont(16), flex: 1 }]}
              >
                {card.title}
              </Text>
            </View>

            <View
              style={[
                styles.scorePill,
                {
                  backgroundColor: sign.theme.lightBg,
                  borderColor: sign.theme.primary + '2E',
                  paddingHorizontal: scaleWidth(10),
                  paddingVertical: scaleHeight(4),
                  borderRadius: scaleWidth(12),
                },
              ]}
            >
              <Text
                style={[
                  styles.cardScore,
                  { fontSize: scaleFont(12.5), color: sign.theme.primary },
                ]}
              >
                {Math.round(Number(card.score) || 0)}%
              </Text>
            </View>
          </View>

          {/* Thin Gradient Accent Underline */}
          <View
            style={[
              styles.accentLineWrapper,
              { width: scaleWidth(88), height: scaleHeight(2.5), marginTop: scaleHeight(8) },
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
                fontSize: scaleFont(13.5),
                lineHeight: scaleFont(21),
                marginTop: scaleHeight(10),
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
    borderColor: '#EFE7DA',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  titleLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1917',
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  scorePill: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardScore: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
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
    fontFamily: typography.sansRegular,
    color: '#44403C',
    fontWeight: '400',
  },
});

