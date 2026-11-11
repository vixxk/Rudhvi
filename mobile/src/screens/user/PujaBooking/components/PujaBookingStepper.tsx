import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useResponsive } from '../../../../theme/useResponsive';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';

export interface PujaBookingStepperProps {
  currentStep: 'package' | 'sankalp' | 'payment';
  strings: PujaTranslationDictionary;
  onStepPress?: (step: 'package' | 'sankalp' | 'payment') => void;
  style?: any;
}

export const PujaBookingStepper: React.FC<PujaBookingStepperProps> = ({
  currentStep,
  strings,
  onStepPress,
  style,
}) => {
  const { scaleWidth, scaleFont } = useResponsive();

  const isPackageActive = currentStep === 'package';
  const isSankalpActive = currentStep === 'sankalp';
  const isPaymentActive = currentStep === 'payment';

  return (
    <View style={[styles.stepperContainer, style]}>
      {/* Step 1: Package */}
      <TouchableOpacity
        activeOpacity={0.7}
        disabled={!onStepPress}
        onPress={() => onStepPress?.('package')}
        style={styles.stepItem}
      >
        <View
          style={[
            isPackageActive ? styles.stepCircleActive : styles.stepCircleInactive,
            { width: scaleWidth(26), height: scaleWidth(26), borderRadius: scaleWidth(13) },
          ]}
        >
          <Text
            style={[
              isPackageActive ? styles.stepTextActive : styles.stepTextInactive,
              { fontSize: scaleFont(12) },
            ]}
          >
            1
          </Text>
        </View>
        <Text
          style={[
            isPackageActive ? styles.stepLabelActive : styles.stepLabelInactive,
            { fontSize: scaleFont(12), marginLeft: scaleWidth(6) },
          ]}
        >
          {strings.stepPackage}
        </Text>
      </TouchableOpacity>

      <View style={styles.stepLine} />

      {/* Step 2: Sankalp */}
      <TouchableOpacity
        activeOpacity={0.7}
        disabled={!onStepPress}
        onPress={() => onStepPress?.('sankalp')}
        style={styles.stepItem}
      >
        <View
          style={[
            isSankalpActive ? styles.stepCircleActive : styles.stepCircleInactive,
            { width: scaleWidth(26), height: scaleWidth(26), borderRadius: scaleWidth(13) },
          ]}
        >
          <Text
            style={[
              isSankalpActive ? styles.stepTextActive : styles.stepTextInactive,
              { fontSize: scaleFont(12) },
            ]}
          >
            2
          </Text>
        </View>
        <Text
          style={[
            isSankalpActive ? styles.stepLabelActive : styles.stepLabelInactive,
            { fontSize: scaleFont(12), marginLeft: scaleWidth(6) },
          ]}
        >
          {strings.stepSankalp}
        </Text>
      </TouchableOpacity>

      <View style={styles.stepLine} />

      {/* Step 3: Payment */}
      <TouchableOpacity
        activeOpacity={0.7}
        disabled={!onStepPress}
        onPress={() => onStepPress?.('payment')}
        style={styles.stepItem}
      >
        <View
          style={[
            isPaymentActive ? styles.stepCircleActive : styles.stepCircleInactive,
            { width: scaleWidth(26), height: scaleWidth(26), borderRadius: scaleWidth(13) },
          ]}
        >
          <Text
            style={[
              isPaymentActive ? styles.stepTextActive : styles.stepTextInactive,
              { fontSize: scaleFont(12) },
            ]}
          >
            3
          </Text>
        </View>
        <Text
          style={[
            isPaymentActive ? styles.stepLabelActive : styles.stepLabelInactive,
            { fontSize: scaleFont(12), marginLeft: scaleWidth(6) },
          ]}
        >
          {strings.stepPayment}
        </Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  stepItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  stepCircleActive: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  stepLabelActive: {
    color: '#8B0D18',
    fontWeight: '700',
  },
  stepLine: {
    flex: 1,
    height: 1.5,
    backgroundColor: '#E0D6C3',
    marginHorizontal: 8,
  },
  stepCircleInactive: {
    backgroundColor: '#FFF6E9',
    borderWidth: 1,
    borderColor: '#D4C7A5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTextInactive: {
    color: '#7C818C',
    fontWeight: '600',
  },
  stepLabelInactive: {
    color: '#7C818C',
    fontWeight: '500',
  },
});

