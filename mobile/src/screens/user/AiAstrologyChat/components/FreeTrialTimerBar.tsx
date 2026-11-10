import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface FreeTrialTimerBarProps {
  remainingSeconds: number; // 0 to 120
  isPaused: boolean;
  strings: TranslationDictionary;
}

export default function FreeTrialTimerBar({
  remainingSeconds = 0,
  isPaused = true,
  strings,
}: FreeTrialTimerBarProps): React.JSX.Element {
  const { scaleFont } = useResponsive();

  const minutes = Math.floor(remainingSeconds / 60);
  const seconds = remainingSeconds % 60;
  const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;

  // Countdown filler: starts full (100%) on open and shrinks down to empty (0%) as seconds tick to 0
  const progressPercent = Math.min(100, Math.max(0, (remainingSeconds / 120) * 100));

  return (
    <View style={styles.container}>
      {/* Top Timer Row */}
      <View style={styles.topRow}>
        <View style={styles.labelGroup}>
          <View style={styles.clockCircle}>
            <Ionicons name="time-outline" size={scaleFont(16)} color={colors.primary} />
          </View>
          <Text style={[styles.freeTimeLabel, { fontSize: scaleFont(12.5) }]}>
            {strings.freeTime}
          </Text>
        </View>

        <View style={styles.timeGroup}>
          <Text style={[styles.timeText, { fontSize: scaleFont(22) }]}>
            {timeFormatted}
          </Text>

          {isPaused && (
            <View style={styles.pausedBadge}>
              <Text style={[styles.pausedText, { fontSize: scaleFont(10) }]}>
                {strings.paused}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* Progress Track */}
      <View style={styles.progressTrack}>
        <View style={[styles.progressBar, { width: `${progressPercent}%` }]} />
      </View>

      {/* Sub Info Row */}
      <View style={styles.subRow}>
        <Text style={[styles.trialUsedText, { fontSize: scaleFont(11) }]}>
          {remainingSeconds > 0 ? `${timeFormatted} remaining` : strings.freeTrialUsed}
        </Text>

        <View style={styles.savedGroup}>
          <Ionicons name="shield-checkmark-outline" size={scaleFont(12)} color="#777777" />
          <Text style={[styles.chatSavedText, { fontSize: scaleFont(11) }]}>
            {strings.chatSaved}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFDF9',
    borderBottomWidth: 1,
    borderBottomColor: '#F3E8DA',
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labelGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  clockCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFF1F1',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 6,
  },
  freeTimeLabel: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '800',
    letterSpacing: 0.4,
  },
  timeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  timeText: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: -0.5,
  },
  pausedBadge: {
    backgroundColor: '#FFF3E0',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 6,
  },
  pausedText: {
    fontFamily: typography.sansBold,
    color: '#D97706',
    fontWeight: '700',
  },
  progressTrack: {
    height: 3,
    backgroundColor: '#F0ECE4',
    borderRadius: 1.5,
    marginVertical: 6,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  subRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  trialUsedText: {
    fontFamily: typography.sansRegular,
    color: '#777777',
  },
  savedGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  chatSavedText: {
    fontFamily: typography.sansRegular,
    color: '#777777',
    marginLeft: 4,
  },
});
