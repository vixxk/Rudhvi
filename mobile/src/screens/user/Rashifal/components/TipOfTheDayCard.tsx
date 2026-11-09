import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useResponsive } from '../../../../theme/useResponsive';

interface TipOfTheDayCardProps {
  tip: string;
  title?: string;
}

export const TipOfTheDayCard: React.FC<TipOfTheDayCardProps> = ({
  tip,
  title = 'Tip of the Day',
}) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  return (
    <View style={[styles.container, { paddingHorizontal: horizontalPadding, marginVertical: scaleHeight(12) }]}>
      <View
        style={[
          styles.card,
          {
            padding: scaleWidth(16),
            borderRadius: scaleWidth(16),
          },
        ]}
      >
        {/* Header: Sparkle + Title */}
        <View style={styles.headerRow}>
          <Text style={[styles.sparkleIcon, { fontSize: scaleFont(16), marginRight: scaleWidth(6) }]}>
            ✦
          </Text>
          <Text style={[styles.titleText, { fontSize: scaleFont(15.5) }]}>
            {title}
          </Text>
        </View>

        {/* Body Text */}
        <Text
          style={[
            styles.bodyText,
            {
              fontSize: scaleFont(14),
              lineHeight: scaleFont(21),
              marginTop: scaleHeight(8),
            },
          ]}
        >
          {tip}
        </Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  card: {
    backgroundColor: '#FFF9ED',
    borderWidth: 1,
    borderColor: '#FDE68A',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sparkleIcon: {
    color: '#DC2626',
    fontWeight: '800',
  },
  titleText: {
    color: '#0F172A',
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  bodyText: {
    color: '#475569',
    fontWeight: '400',
  },
});

