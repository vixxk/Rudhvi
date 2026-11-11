import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { useResponsive } from '../../../theme/useResponsive';

interface StepperIndicatorProps {
  currentStep: number;
  totalSteps?: number;
}

export const StepperIndicator: React.FC<StepperIndicatorProps> = ({ currentStep, totalSteps = 8 }) => {
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  const steps = Array.from({ length: totalSteps }, (_, i) => i + 1);

  return (
    <View style={[styles.container, { paddingHorizontal: horizontalPadding, marginVertical: scaleHeight(12) }]}>
      <View style={styles.dotsRow}>
        {/* Connector Line behind dots */}
        <View style={styles.trackLine} />

        {steps.map((step) => {
          const isCompleted = step < currentStep;
          const isActive = step === currentStep;

          return (
            <View key={step} style={styles.dotContainer}>
              {isActive ? (
                <View style={[styles.activeRing, { width: scaleWidth(18), height: scaleWidth(18) }]}>
                  <View style={[styles.activeDot, { width: scaleWidth(12), height: scaleWidth(12) }]} />
                </View>
              ) : isCompleted ? (
                <View style={[styles.completedDot, { width: scaleWidth(10), height: scaleWidth(10) }]} />
              ) : (
                <View style={[styles.hollowDot, { width: scaleWidth(10), height: scaleWidth(10) }]} />
              )}
            </View>
          );
        })}
      </View>

      <Text style={[styles.stepText, { fontSize: scaleFont(11), marginTop: scaleHeight(8) }]}>
        STEP {currentStep} OF {totalSteps}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '90%',
    position: 'relative',
    height: 24,
  },
  trackLine: {
    position: 'absolute',
    left: '5%',
    right: '5%',
    top: 11,
    height: 1.5,
    backgroundColor: '#E2E8F0',
    zIndex: 1,
  },
  dotContainer: {
    zIndex: 2,
    alignItems: 'center',
    justifyContent: 'center',
    width: 24,
    height: 24,
  },
  completedDot: {
    borderRadius: 6,
    backgroundColor: '#E65100',
  },
  activeRing: {
    borderRadius: 10,
    backgroundColor: '#FFF7ED',
    borderWidth: 1.5,
    borderColor: '#E65100',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDot: {
    borderRadius: 6,
    backgroundColor: '#E65100',
  },
  hollowDot: {
    borderRadius: 6,
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#94A3B8',
  },
  stepText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#B45309',
    letterSpacing: 1.2,
  },
});

export default StepperIndicator;
