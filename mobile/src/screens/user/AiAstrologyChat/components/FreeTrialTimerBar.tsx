import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';
import { AiFeatureTranslation } from '../../../../i18n/aiFeatureTranslations';

interface FreeTrialTimerBarProps {
  remainingSeconds: number; // 0 to 120
  paidSeconds?: number; // >= 0 once free 2 mins end
  ratePerMin?: number;
  isPaused: boolean;
  strings: TranslationDictionary;
  aiStrings?: AiFeatureTranslation;
}

export default function FreeTrialTimerBar({
  remainingSeconds = 0,
  paidSeconds = 0,
  ratePerMin = 15,
  isPaused = false,
  strings,
  aiStrings,
}: FreeTrialTimerBarProps): React.JSX.Element {
  const { scaleFont } = useResponsive();
  const isPaidPhase = remainingSeconds <= 0;

  if (!isPaidPhase) {
    const minutes = Math.floor(remainingSeconds / 60);
    const seconds = remainingSeconds % 60;
    const timeFormatted = `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
    const progressPercent = Math.min(100, Math.max(0, (remainingSeconds / 120) * 100));

    return (
      <View style={styles.container}>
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

        <View style={styles.progressTrack}>
          <View style={[styles.progressBar, { width: `${progressPercent}%` }]} />
        </View>

        <View style={styles.subRow}>
          <Text style={[styles.trialUsedText, { fontSize: scaleFont(11) }]}>
            {`${timeFormatted} remaining`}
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

  // Post-Trial Live Paid Session Timer (visible to devotee like normal chat)
  const mins = Math.floor(paidSeconds / 60);
  const secs = paidSeconds % 60;
  const paidTimeFormatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  const currentMinuteCount = paidSeconds > 0 ? Math.ceil(paidSeconds / 60) : 0;
  const runningCost = ratePerMin > 0 ? currentMinuteCount * ratePerMin : 0;
  const minuteProgress = paidSeconds > 0 ? ((paidSeconds % 60 || 60) / 60) * 100 : 0;
  const perMinSuffix = aiStrings?.perMinShort || '/min';
  const costLabel = aiStrings?.billedCostLabel || 'Cost';

  return (
    <View style={[styles.container, styles.paidContainer]}>
      <View style={styles.topRow}>
        <View style={styles.labelGroup}>
          <View style={[styles.clockCircle, styles.paidClockCircle]}>
            <Ionicons name="timer-outline" size={scaleFont(16)} color="#B45309" />
          </View>
          <Text style={[styles.freeTimeLabel, { fontSize: scaleFont(12), color: '#92400E' }]}>
            {aiStrings?.sessionTimerLabel || 'SESSION TIMER'}
          </Text>
          <View style={styles.rateBadge}>
            <Text style={[styles.rateBadgeText, { fontSize: scaleFont(10) }]}>
              {ratePerMin > 0 ? `₹${ratePerMin}${perMinSuffix}` : 'FREE'}
            </Text>
          </View>
        </View>

        <View style={styles.timeGroup}>
          <Text style={[styles.timeText, { fontSize: scaleFont(21), color: '#7A0E18' }]}>
            {paidTimeFormatted}
          </Text>

          {isPaused ? (
            <View style={styles.pausedBadge}>
              <Text style={[styles.pausedText, { fontSize: scaleFont(10) }]}>
                {strings.paused}
              </Text>
            </View>
          ) : (
            <View style={styles.costPill}>
              <Text style={[styles.costPillText, { fontSize: scaleFont(11) }]}>
                ₹{runningCost}
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={[styles.progressTrack, { backgroundColor: '#FDE68A' }]}>
        <View style={[styles.progressBar, { width: `${minuteProgress}%`, backgroundColor: '#D97706' }]} />
      </View>

      <View style={styles.subRow}>
        <Text style={[styles.trialUsedText, { fontSize: scaleFont(11), color: '#78350F', fontWeight: '600' }]}>
          {`${costLabel}: ₹${runningCost} • ${paidTimeFormatted}`}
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
  paidContainer: {
    backgroundColor: '#FFFBEB',
    borderBottomColor: '#FDE68A',
  },
  paidClockCircle: {
    backgroundColor: '#FEF3C7',
  },
  rateBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    borderRadius: 8,
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    marginLeft: 6,
  },
  rateBadgeText: {
    fontFamily: typography.sansBold,
    color: '#92400E',
    fontWeight: '700',
  },
  costPill: {
    backgroundColor: '#DCFCE7',
    borderRadius: 8,
    paddingHorizontal: 7,
    paddingVertical: 2,
    marginLeft: 7,
  },
  costPillText: {
    fontFamily: typography.sansBold,
    color: '#15803D',
    fontWeight: '700',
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
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.primary,
    letterSpacing: -0.3,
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
