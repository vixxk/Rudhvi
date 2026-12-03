import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { OptionalSeva, PujaPackage } from '../../../../types/pujaBooking';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { PujaBookingStepper } from './PujaBookingStepper';

interface OptionalSevaViewProps {
  strings: PujaTranslationDictionary;
  selectedPackage: PujaPackage;
  selectedSevas: OptionalSeva[];
  onToggleSeva: (seva: OptionalSeva) => void;
  onBack: () => void;
  onContinue: () => void;
  onChangePackage: () => void;
}

export const OptionalSevaView: React.FC<OptionalSevaViewProps> = ({
  strings,
  selectedPackage,
  selectedSevas,
  onToggleSeva,
  onBack,
  onContinue,
  onChangePackage,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  const availableSevas: OptionalSeva[] = [
    {
      id: 'prasad',
      name: strings.prasadDelivery,
      tag: strings.recommended,
      description: '',
      price: 299,
      image: require('../../../../../assets/puja/prasad_thali.jpg'),
    },
    {
      id: 'anna_daan',
      name: strings.annaDaan,
      tag: strings.popular,
      description: strings.annaDaanDesc,
      price: 199,
      image: require('../../../../../assets/puja/anna_daan.jpg'),
    },
    {
      id: 'deep_daan',
      name: strings.deepDaan,
      tag: strings.popular,
      description: strings.deepDaanDesc,
      price: 101,
      image: require('../../../../../assets/puja/deep_daan.jpg'),
    },
    {
      id: 'chunri',
      name: strings.chunriArpan,
      description: strings.chunriArpanDesc,
      price: 251,
      image: require('../../../../../assets/puja/red_chunri.jpg'),
    },
  ];

  const totalSevaAmount = selectedSevas.reduce((acc, s) => acc + s.price, 0);

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        showsVerticalScrollIndicator={false}
      >
        {/* Title */}
        <View style={{ marginTop: scaleHeight(12), marginBottom: scaleHeight(10) }}>
          <Text style={[styles.sectionOverline, { fontSize: scaleFont(11) }]}>
            {strings.sacredPujaBooking}
          </Text>
          <Text style={[styles.mainHeading, { fontSize: scaleFont(23), marginVertical: scaleHeight(2) }]}>
            {strings.completeYourSankalp}
          </Text>
          <Text style={[styles.subHeading, { fontSize: scaleFont(13) }]}>
            {strings.enhancePujaExperience}
          </Text>
        </View>

        {/* Selected Package Summary Card */}
        <View style={[styles.summaryCard, { borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) }]}>
          <Image
            source={require('../../../../../assets/puja/maa_tara.jpg')}
            style={[styles.summaryImage, { width: scaleWidth(74), height: scaleHeight(54), borderRadius: scaleWidth(8) }]}
            resizeMode="cover"
          />
          <View style={[styles.summaryTextGroup, { marginLeft: scaleWidth(12) }]}>
            <Text style={[styles.summaryPujaTitle, { fontSize: scaleFont(14) }]}>
              Tarapith Maa Tara Puja
            </Text>
            <Text style={[styles.summaryPackageTag, { fontSize: scaleFont(10), marginTop: scaleHeight(2) }]}>
              {strings.selectedPackageLabel}
            </Text>
            <View style={styles.summaryPackageRow}>
              <Text style={[styles.summaryPackageName, { fontSize: scaleFont(12) }]}>
                {selectedPackage.name} • {selectedPackage.devoteeLabel}
              </Text>
              <TouchableOpacity onPress={onChangePackage} activeOpacity={0.7}>
                <Text style={[styles.changeButtonText, { fontSize: scaleFont(12), marginLeft: scaleWidth(8) }]}>
                  {strings.change}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
          <Text style={[styles.summaryPrice, { fontSize: scaleFont(18) }]}>
            ₹{selectedPackage.price.toLocaleString('en-IN')}
          </Text>
        </View>

        {/* Stepper (1 Package — 2 Sankalp — 3 Payment) */}
        <PujaBookingStepper
          currentStep="sankalp"
          strings={strings}
          onStepPress={(step) => {
            if (step === 'package') onChangePackage();
          }}
          style={{ marginBottom: scaleHeight(16) }}
        />

        {/* Step 2 of 3 Heading */}
        <View style={{ marginBottom: scaleHeight(12) }}>
          <Text style={[styles.stepNumberTag, { fontSize: scaleFont(11) }]}>
            {strings.stepTwoOfThree}
          </Text>
          <Text style={[styles.stepHeading, { fontSize: scaleFont(22), marginVertical: scaleHeight(2) }]}>
            {strings.addOptionalSeva}
          </Text>
          <Text style={[styles.stepSubtitle, { fontSize: scaleFont(12) }]}>
            {strings.enhancePujaExperience}
          </Text>
        </View>

        {/* Seva Cards List */}
        {availableSevas.map((seva) => {
          const isSelected = selectedSevas.some((s) => s.id === seva.id);

          return (
            <TouchableOpacity
              key={seva.id}
              style={[
                styles.sevaCard,
                { borderRadius: scaleWidth(14), marginBottom: scaleHeight(12) },
                isSelected && styles.sevaCardSelected,
              ]}
              onPress={() => onToggleSeva(seva)}
              activeOpacity={0.88}
            >
              {/* Optional Badge */}
              {seva.tag && (
                <View style={[styles.sevaBadge, { borderTopLeftRadius: scaleWidth(14), borderBottomRightRadius: scaleWidth(10) }]}>
                  <Text style={[styles.sevaBadgeText, { fontSize: scaleFont(10) }]}>{seva.tag}</Text>
                </View>
              )}

              <View style={[styles.sevaMainRow, { padding: scaleWidth(12) }]}>
                {/* Image */}
                <Image
                  source={seva.image}
                  style={[styles.sevaImage, { width: scaleWidth(106), height: scaleWidth(72), borderRadius: scaleWidth(8) }]}
                  resizeMode="cover"
                />

                {/* Details */}
                <View style={[styles.sevaInfo, { marginLeft: scaleWidth(12) }]}>
                  <Text style={[styles.sevaName, { fontSize: scaleFont(16) }]}>{seva.name}</Text>
                  {Boolean(seva.description) && (
                    <Text style={[styles.sevaDescription, { fontSize: scaleFont(12), marginTop: scaleHeight(2) }]}>
                      {seva.description}
                    </Text>
                  )}
                  <Text style={[styles.sevaPrice, { fontSize: scaleFont(18), marginTop: scaleHeight(4) }]}>
                    ₹{seva.price.toLocaleString('en-IN')}
                  </Text>
                </View>

                {/* Checkbox circle */}
                <View
                  style={[
                    styles.checkboxCircle,
                    { width: scaleWidth(24), height: scaleWidth(24), borderRadius: scaleWidth(12) },
                    isSelected && styles.checkboxCircleSelected,
                  ]}
                >
                  {isSelected && <Text style={[styles.checkText, { fontSize: scaleFont(14) }]}>✓</Text>}
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Sticky Bottom Footer */}
      <View
        style={[
          styles.bottomBar,
          {
            paddingHorizontal: horizontalPadding,
            paddingTop: scaleHeight(10),
            paddingBottom: Math.max(insets.bottom, scaleHeight(12)) + scaleHeight(4),
          },
        ]}
      >
        <TouchableOpacity
          style={[styles.backButton, { height: scaleHeight(40), borderRadius: scaleWidth(8), paddingHorizontal: scaleWidth(14) }]}
          onPress={onBack}
          activeOpacity={0.7}
        >
          <Text style={[styles.backButtonText, { fontSize: scaleFont(13) }]}>← {strings.back}</Text>
        </TouchableOpacity>

        <View style={styles.priceSummaryColumn}>
          <Text style={[styles.priceSummaryLabel, { fontSize: scaleFont(10) }]}>{strings.selectedSeva}</Text>
          <Text style={[styles.priceSummaryValueRed, { fontSize: scaleFont(14) }]}>
            ₹{totalSevaAmount}
          </Text>
        </View>

        <View style={styles.priceSummaryDivider} />

        <View style={styles.priceSummaryColumn}>
          <Text style={[styles.priceSummaryLabel, { fontSize: scaleFont(10) }]}>{strings.package}</Text>
          <Text style={[styles.priceSummaryValueRed, { fontSize: scaleFont(14) }]}>
            ₹{selectedPackage.price.toLocaleString('en-IN')}
          </Text>
        </View>

        <TouchableOpacity
          style={[styles.continueButton, { height: scaleHeight(44), borderRadius: scaleWidth(8), paddingHorizontal: scaleWidth(20) }]}
          onPress={onContinue}
          activeOpacity={0.88}
        >
          <Text style={[styles.continueButtonText, { fontSize: scaleFont(13) }]}>
            {strings.continue}  →
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  scrollContent: {
    paddingBottom: 90,
  },
  sectionOverline: {
    color: '#D48806',
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  mainHeading: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  subHeading: {
    color: '#555E6D',
  },
  summaryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
    padding: 10,
  },
  summaryImage: {
    backgroundColor: '#4A080C',
  },
  summaryTextGroup: {
    flex: 1,
  },
  summaryPujaTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  summaryPackageTag: {
    color: '#8C95A6',
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  summaryPackageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
  },
  summaryPackageName: {
    color: '#1E293B',
    fontWeight: '700',
  },
  changeButtonText: {
    color: '#D48806',
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
  summaryPrice: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#800000',
  },
  stepperContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  stepItem: {
    alignItems: 'center',
  },
  stepCircleDone: {
    backgroundColor: '#E59A1A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTextDone: {
    color: '#FFFFFF',
    fontWeight: '700',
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
    marginHorizontal: 12,
    marginBottom: 16,
  },
  stepLineActive: {
    backgroundColor: '#E59A1A',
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
  stepNumberTag: {
    color: '#D48806',
    fontWeight: '700',
    letterSpacing: 0.8,
  },
  stepHeading: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  stepSubtitle: {
    color: '#555E6D',
  },
  sevaCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#EDE5D5',
    position: 'relative',
    overflow: 'hidden',
  },
  sevaCardSelected: {
    borderColor: '#E29E25',
    backgroundColor: '#FFFCF7',
  },
  sevaBadge: {
    position: 'absolute',
    top: 0,
    left: 0,
    backgroundColor: '#F59E0B',
    paddingHorizontal: 10,
    paddingVertical: 3,
    zIndex: 2,
  },
  sevaBadgeText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  sevaMainRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sevaImage: {
    backgroundColor: '#F0E6D8',
  },
  sevaInfo: {
    flex: 1,
  },
  sevaName: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#1E293B',
  },
  sevaDescription: {
    color: '#64748B',
    lineHeight: 16,
  },
  sevaPrice: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#800000',
  },
  checkboxCircle: {
    borderWidth: 2,
    borderColor: '#CBD5E1',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxCircleSelected: {
    borderColor: '#F59E0B',
    backgroundColor: '#F59E0B',
  },
  checkText: {
    color: '#FFFFFF',
    fontWeight: '800',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#EFE9DE',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: -3 },
  },
  backButton: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  backButtonText: {
    color: '#1E293B',
    fontWeight: '600',
  },
  priceSummaryColumn: {
    alignItems: 'center',
  },
  priceSummaryLabel: {
    color: '#94A3B8',
    fontWeight: '600',
  },
  priceSummaryValueRed: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#8A141A',
  },
  priceSummaryDivider: {
    width: 1,
    height: 24,
    backgroundColor: '#E2E8F0',
  },
  continueButton: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  continueButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
