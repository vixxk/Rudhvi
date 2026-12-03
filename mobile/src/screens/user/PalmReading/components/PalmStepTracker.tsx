import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

interface PalmStepTrackerProps {
  currentStep?: number; // 1, 2, 3
  handSide?: 'left' | 'right';
  placeRightPalmText?: string;
  strings: TranslationDictionary;
}

export default function PalmStepTracker({
  currentStep = 1,
  handSide = 'left',
  placeRightPalmText,
  strings,
}: PalmStepTrackerProps): React.JSX.Element {
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();

  const progressWidth = currentStep >= 3 ? '100%' : currentStep === 2 ? '66%' : '33%';
  const stepText =
    currentStep >= 3
      ? '3 / 3'
      : currentStep === 2
      ? '2 / 3'
      : strings.stepOneOfThree;

  const dotSize = scaleWidth(8);
  const dotRadius = scaleWidth(4);
  const guideMessage =
    handSide === 'right'
      ? placeRightPalmText || 'Place your RIGHT palm inside the guide'
      : strings.placeLeftPalm;

  return (
    <View style={[styles.container, { marginVertical: scaleHeight(4) }]}>
      <View style={[styles.trackerRow, { paddingHorizontal: scaleWidth(4) }]}>
        <Text style={[styles.stepLabel, { fontSize: scaleFont(11.5) }]}>
          {stepText}
        </Text>

        <View
          style={[
            styles.trackLineContainer,
            { marginLeft: scaleWidth(14), height: scaleHeight(14) },
          ]}
        >
          <View style={styles.trackLine} />
          <View style={[styles.activeTrackLine, { width: progressWidth }]} />

          <View
            style={[
              styles.dot,
              styles.activeDot,
              {
                left: '10%',
                width: dotSize,
                height: dotSize,
                borderRadius: dotRadius,
                top: scaleHeight(3),
              },
            ]}
          />
          <View
            style={[
              styles.dot,
              currentStep >= 2 && styles.activeDot,
              {
                left: '50%',
                width: dotSize,
                height: dotSize,
                borderRadius: dotRadius,
                top: scaleHeight(3),
              },
            ]}
          />
          <View
            style={[
              styles.dot,
              currentStep >= 3 && styles.activeDot,
              {
                left: '90%',
                width: dotSize,
                height: dotSize,
                borderRadius: dotRadius,
                top: scaleHeight(3),
              },
            ]}
          />
        </View>
      </View>

      <View style={[styles.stepNamesRow, { marginTop: scaleHeight(5), marginBottom: scaleHeight(8) }]}>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={[
            currentStep === 1 ? styles.stepNameActive : styles.stepNameDone,
            { fontSize: scaleFont(12), flexShrink: 1 },
          ]}
        >
          {strings.stepScan}
        </Text>
        <Text style={[styles.bullet, { marginHorizontal: scaleWidth(8) }]}>·</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={[
            currentStep === 2
              ? styles.stepNameActive
              : currentStep > 2
              ? styles.stepNameDone
              : styles.stepName,
            { fontSize: scaleFont(12), flexShrink: 1 },
          ]}
        >
          {strings.stepInsights}
        </Text>
        <Text style={[styles.bullet, { marginHorizontal: scaleWidth(8) }]}>·</Text>
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          style={[
            currentStep >= 3 ? styles.stepNameActive : styles.stepName,
            { fontSize: scaleFont(12), flexShrink: 1 },
          ]}
        >
          {strings.stepReading}
        </Text>
      </View>

      {currentStep === 1 && (
        <View
          style={[
            styles.guideCard,
            {
              borderRadius: scaleWidth(14),
              paddingHorizontal: scaleWidth(14),
              paddingVertical: scaleHeight(10),
              marginTop: scaleHeight(4),
            },
          ]}
        >
          <Ionicons
            name={handSide === 'right' ? 'hand-right-outline' : 'hand-left-outline'}
            size={scaleFont(21)}
            color="#B45309"
            style={{ marginRight: scaleWidth(10) }}
          />
          <Text style={[styles.guideText, { fontSize: scaleFont(12.5), lineHeight: scaleFont(18) }]}>
            {guideMessage}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
  },
  trackerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepLabel: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.primary,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
  trackLineContainer: {
    flex: 1,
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
    backgroundColor: '#FFFFFF',
    borderWidth: 2,
    borderColor: '#C7C7CC',
  },
  activeDot: {
    borderColor: colors.primary,
    backgroundColor: colors.primary,
  },
  stepNamesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNameActive: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  stepNameDone: {
    fontFamily: typography.sansMedium,
    color: '#2E7D32',
    fontWeight: '600',
  },
  stepName: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
  },
  bullet: {
    color: '#8E8E93',
  },
  guideCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8EE',
    borderWidth: 1,
    borderColor: '#F5E4CE',
  },
  guideText: {
    flex: 1,
    fontFamily: typography.serifBold,
    color: '#5C3818',
  },
});
