import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../../theme/useResponsive';
import { typography } from '../../../../theme/typography';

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
    <View style={[styles.container, { paddingHorizontal: horizontalPadding, marginBottom: scaleHeight(12) }]}>
      <View
        style={[
          styles.card,
          {
            padding: scaleWidth(16),
            borderRadius: scaleWidth(16),
          },
        ]}
      >
        {/* Header: Sparkle Icon Badge + Title */}
        <View style={styles.headerRow}>
          <View
            style={[
              styles.iconCircle,
              {
                width: scaleWidth(28),
                height: scaleWidth(28),
                borderRadius: scaleWidth(14),
                marginRight: scaleWidth(8),
              },
            ]}
          >
            <Ionicons name="sparkles" size={scaleFont(14)} color="#B45309" />
          </View>
          <Text style={[styles.titleText, { fontSize: scaleFont(15.5) }]}>
            {title}
          </Text>
        </View>

        {/* Body Text */}
        <Text
          style={[
            styles.bodyText,
            {
              fontSize: scaleFont(13.5),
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
    shadowColor: '#D99426',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06,
    shadowRadius: 4,
    elevation: 1,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconCircle: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    fontFamily: typography.serifBold,
    color: '#7A0E18',
    fontWeight: '700',
    letterSpacing: -0.2,
    flex: 1,
  },
  bodyText: {
    fontFamily: typography.sansRegular,
    color: '#334155',
    fontWeight: '400',
  },
});

