import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface PalmStepTrackerProps {
  currentStep?: number; // 1, 2, 3
  strings: TranslationDictionary;
}

export default function PalmStepTracker({
  currentStep = 1,
  strings,
}: PalmStepTrackerProps): React.JSX.Element {
  const { scaleFont } = useResponsive();

  return (
    <View style={styles.container}>
      {/* Step line and dots */}
      <View style={styles.trackerRow}>
        <Text style={[styles.stepLabel, { fontSize: scaleFont(11.5) }]}>
          {strings.stepOneOfThree}
        </Text>

        <View style={styles.trackLineContainer}>
          <View style={styles.trackLine} />
          <View style={[styles.activeTrackLine, { width: '33%' }]} />

          {/* Dots */}
          <View style={[styles.dot, styles.activeDot, { left: '10%' }]} />
          <View style={[styles.dot, { left: '50%' }]} />
          <View style={[styles.dot, { left: '90%' }]} />
        </View>
      </View>

      {/* Step Names Row */}
      <View style={styles.stepNamesRow}>
        <Text style={[styles.stepNameActive, { fontSize: scaleFont(12) }]}>
          {strings.stepScan}
        </Text>
        <Text style={styles.bullet}>·</Text>
        <Text style={[styles.stepName, { fontSize: scaleFont(12) }]}>
          {strings.stepInsights}
        </Text>
        <Text style={styles.bullet}>·</Text>
        <Text style={[styles.stepName, { fontSize: scaleFont(12) }]}>
          {strings.stepReading}
        </Text>
      </View>

      {/* Instruction Card */}
      <View style={styles.guideCard}>
        <Ionicons name="hand-left-outline" size={scaleFont(22)} color="#B45309" style={{ marginRight: 10 }} />
        <Text style={[styles.guideText, { fontSize: scaleFont(13.5) }]}>
          {strings.placeLeftPalm}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginVertical: 4,
  },
  trackerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  stepLabel: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  trackLineContainer: {
    flex: 1,
    height: 14,
    marginLeft: 14,
    justifyContent: 'center',
    position: 'relative',
  },
  trackLine: {
    height: 2,
    backgroundColor: '#E0DDD5',
    width: '100%',
  },
  activeTrackLine: {
    position: 'absolute',
    height: 2.5,
    backgroundColor: colors.primary,
  },
  dot: {
    position: 'absolute',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#C7C7CC',
    top: 3,
  },
  activeDot: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  stepNamesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
    marginBottom: 8,
  },
  stepNameActive: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  stepName: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
  },
  bullet: {
    color: '#8E8E93',
    marginHorizontal: 8,
  },
  guideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8EE',
    borderWidth: 1,
    borderColor: '#F5E4CE',
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginTop: 4,
  },
  guideText: {
    fontFamily: typography.serifBold,
    color: '#5C3818',
  },
});
