import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Modal,
  TouchableOpacity,
  Alert,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { useAuth } from '../../../context/AuthContext';
import { getAstrologyTranslation } from '../../../i18n/astrologyTranslations';
import { generateKundliApi } from '../../../api/apiClient';

import { KundliHeader } from './components/KundliHeader';
import { KundliHeroBanner } from './components/KundliHeroBanner';
import { KundliBirthForm } from './components/KundliBirthForm';
import PageExplanationModal from '../common/PageExplanationModal';
import DivineConfirmModal from '../common/DivineConfirmModal';
import { isValidDateOfBirth } from '../../../utils/dateValidationUtils';

interface KundliScreenProps {
  onBackPress: () => void;
  onNavigateNotifications?: () => void;
  onNotificationPress?: () => void;
  currentLanguage?: string;
}

export default function KundliScreen({
  onBackPress,
  onNavigateNotifications,
  onNotificationPress,
  currentLanguage = 'English',
}: KundliScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  const strings = useMemo(() => getAstrologyTranslation(currentLanguage), [currentLanguage]);
  const { user } = useAuth();

  // Form State initialized with user profile & birth details
  const [name, setName] = useState(user?.fullName || '');
  const [dob, setDob] = useState(user?.dateOfBirth || '');
  const [birthTime, setBirthTime] = useState(user?.birthTime || '');
  const [birthPeriod, setBirthPeriod] = useState<'AM' | 'PM'>(user?.birthPeriod || 'AM');
  const [city, setCity] = useState(user?.birthPlace?.city || '');
  const [district, setDistrict] = useState(user?.birthPlace?.district || '');
  const [state, setState] = useState(user?.birthPlace?.state || '');
  const [pincode, setPincode] = useState(user?.birthPlace?.pincode || '');
  const [country, setCountry] = useState(user?.birthPlace?.country || 'India');

  // Keep form synced with user profile
  useEffect(() => {
    if (user) {
      if (user.fullName && !name) setName(user.fullName);
      if (user.dateOfBirth && !dob) setDob(user.dateOfBirth);
      if (user.birthTime && !birthTime) setBirthTime(user.birthTime);
      if (user.birthPeriod) setBirthPeriod(user.birthPeriod);
      if (user.birthPlace?.city && !city) setCity(user.birthPlace.city);
      if (user.birthPlace?.district && !district) setDistrict(user.birthPlace.district);
      if (user.birthPlace?.state && !state) setState(user.birthPlace.state);
      if (user.birthPlace?.pincode && !pincode) setPincode(user.birthPlace.pincode);
      if (user.birthPlace?.country) setCountry(user.birthPlace.country);
    }
  }, [user]);

  // Submission & Result Modal
  const [isLoading, setIsLoading] = useState(false);
  const [generatedChart, setGeneratedChart] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [validationModal, setValidationModal] = useState<{ visible: boolean; title: string; message: string }>({
    visible: false,
    title: '',
    message: '',
  });

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (isModalOpen) {
        setIsModalOpen(false);
        return true;
      }
      onBackPress();
      return true;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [isModalOpen, onBackPress]);

  const handleSubmit = async () => {
    if (!name.trim()) {
      setValidationModal({
        visible: true,
        title: 'Full Name Required',
        message: 'Please enter your full name to generate your personalized Vedic Kundli.',
      });
      return;
    }
    const dobVal = isValidDateOfBirth(dob);
    if (!dobVal.isValid) {
      setValidationModal({
        visible: true,
        title: strings.dobLabel || 'Date of Birth Invalid',
        message: dobVal.error || 'Please enter a valid Date of Birth (DD / MM / YYYY).',
      });
      return;
    }

    try {
      setIsLoading(true);
      const payload = {
        name,
        dateOfBirth: dob,
        birthTime: birthTime || '10:30',
        birthPeriod,
        birthPlace: {
          city,
          district,
          state,
          pincode,
          country,
        },
      };

      const res = await generateKundliApi(payload);
      const chartData = res?.data || {
        name,
        lagna: 'Mesha (Aries)',
        rashi: 'Vrishabha (Taurus)',
        nakshatra: 'Rohini',
        houses: [
          { houseNumber: 1, sign: 'Mesha', planets: ['Sun', 'Mercury'] },
          { houseNumber: 4, sign: 'Karka', planets: ['Jupiter'] },
          { houseNumber: 7, sign: 'Tula', planets: ['Venus'] },
          { houseNumber: 9, sign: 'Dhanu', planets: ['Moon'] },
        ],
      };
      setGeneratedChart(chartData);
      setIsModalOpen(true);
    } catch {
      // Offline fallback
      setGeneratedChart({
        name,
        lagna: 'Mesha (Aries)',
        rashi: 'Vrishabha (Taurus)',
        nakshatra: 'Rohini',
        houses: [
          { houseNumber: 1, sign: 'Mesha', planets: ['Sun', 'Mercury'] },
          { houseNumber: 4, sign: 'Karka', planets: ['Jupiter'] },
          { houseNumber: 7, sign: 'Tula', planets: ['Venus'] },
          { houseNumber: 9, sign: 'Dhanu', planets: ['Moon'] },
        ],
      });
      setIsModalOpen(true);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <KundliHeader
        onBack={onBackPress}
        onHelp={() => setShowHelpModal(true)}
        onNotificationPress={onNotificationPress || onNavigateNotifications}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingHorizontal: horizontalPadding, paddingBottom: Math.max(insets.bottom, 20) + 40 },
        ]}
      >
        {/* Hero Banner */}
        <View style={{ marginTop: scaleHeight(12) }}>
          <KundliHeroBanner strings={strings} />
        </View>

        {/* Birth Details Form */}
        <KundliBirthForm
          strings={strings}
          name={name}
          onChangeName={setName}
          dob={dob}
          onChangeDob={setDob}
          birthTime={birthTime}
          onChangeBirthTime={setBirthTime}
          birthPeriod={birthPeriod}
          onChangeBirthPeriod={setBirthPeriod}
          city={city}
          onChangeCity={setCity}
          district={district}
          onChangeDistrict={setDistrict}
          state={state}
          onChangeState={setState}
          pincode={pincode}
          onChangePincode={setPincode}
          country={country}
          onChangeCountry={setCountry}
          onSubmit={handleSubmit}
          isLoading={isLoading}
        />
      </ScrollView>

      {/* Generated Kundli Chart Modal */}
      <Modal
        visible={isModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.chartModalCard, { borderRadius: scaleWidth(18), padding: scaleWidth(20) }]}>
            <Text style={[styles.chartModalTitle, { fontSize: scaleFont(20) }]}>
              {strings.kundliResultTitle}
            </Text>
            <Text style={[styles.chartModalSubtitle, { fontSize: scaleFont(13), marginVertical: scaleHeight(4) }]}>
              {generatedChart?.name} • {dob || '18/11/1998'}
            </Text>

            {/* 3 Main Astrological Badges */}
            <View style={[styles.triBadgeRow, { marginVertical: scaleHeight(12) }]}>
              <View style={[styles.triBadge, { padding: scaleWidth(8), borderRadius: scaleWidth(8) }]}>
                <Text style={[styles.triBadgeLabel, { fontSize: scaleFont(10) }]}>{strings.tagLagna}</Text>
                <Text style={[styles.triBadgeValue, { fontSize: scaleFont(12) }]}>{generatedChart?.lagna}</Text>
              </View>
              <View style={[styles.triBadge, { padding: scaleWidth(8), borderRadius: scaleWidth(8), marginHorizontal: scaleWidth(6) }]}>
                <Text style={[styles.triBadgeLabel, { fontSize: scaleFont(10) }]}>{strings.tagRashi}</Text>
                <Text style={[styles.triBadgeValue, { fontSize: scaleFont(12) }]}>{generatedChart?.rashi}</Text>
              </View>
              <View style={[styles.triBadge, { padding: scaleWidth(8), borderRadius: scaleWidth(8) }]}>
                <Text style={[styles.triBadgeLabel, { fontSize: scaleFont(10) }]}>{strings.tagNakshatra}</Text>
                <Text style={[styles.triBadgeValue, { fontSize: scaleFont(12) }]}>{generatedChart?.nakshatra}</Text>
              </View>
            </View>

            {/* Vedic Kundli Chart Visual Box */}
            <View style={[styles.vedicChartBox, { height: scaleWidth(200), width: scaleWidth(200), borderRadius: scaleWidth(8) }]}>
              <View style={styles.diamondOuter}>
                <View style={styles.centerOm}>
                  <Text style={[styles.omSymbol, { fontSize: scaleFont(24) }]}>ॐ</Text>
                </View>
                <Text style={[styles.houseNumber1, { fontSize: scaleFont(11) }]}>1 (Lagna)</Text>
                <Text style={[styles.houseNumber4, { fontSize: scaleFont(11) }]}>4 (Sukha)</Text>
                <Text style={[styles.houseNumber7, { fontSize: scaleFont(11) }]}>7 (Kama)</Text>
                <Text style={[styles.houseNumber10, { fontSize: scaleFont(11) }]}>10 (Karma)</Text>
              </View>
            </View>

            <TouchableOpacity
              style={[styles.closeModalBtn, { height: scaleHeight(44), borderRadius: scaleWidth(22), marginTop: scaleHeight(18) }]}
              onPress={() => setIsModalOpen(false)}
              activeOpacity={0.88}
            >
              <Text style={[styles.closeModalBtnText, { fontSize: scaleFont(14) }]}>{strings.close}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Kundli Vedic Explanation Modal */}
      <PageExplanationModal
        visible={showHelpModal}
        onClose={() => setShowHelpModal(false)}
        title="Vedic Kundli (Janmapatri)"
        kicker="ANCIENT CELESTIAL BLUEPRINT"
        subtitle="Understanding your cosmic map and planetary influences"
        description="A Kundli is a sacred snapshot of the heavens calculated at your exact moment of birth. It maps the celestial positions of the 9 Grahas across 12 houses and 27 Nakshatras."
        points={[
          {
            icon: 'compass-outline',
            title: 'Lagna (Ascendant) & Rashi',
            description: 'Identifies your rising sign, physical constitution, mindset, and Moon sign emotional core.',
          },
          {
            icon: 'grid-outline',
            title: '12 Sacred Houses (Bhavas)',
            description: 'Encompasses all aspects of life: Wealth, Family, Intellect, Health, Marriage, Career, and Spiritual Liberation.',
          },
          {
            icon: 'time-outline',
            title: 'Vimshottari Dasha Periods',
            description: 'Chronicles planetary timing cycles, revealing peak opportunities and cautionary phases in life.',
          },
          {
            icon: 'shield-checkmark-outline',
            title: 'Doshas & Remedial Guidance',
            description: 'Analyzes planetary yogas and doshas (like Manglik or Kaal Sarp) with time-tested Vedic remedies and mantras.',
          },
        ]}
      />

      {/* Input Validation Feedback Modal */}
      <DivineConfirmModal
        visible={validationModal.visible}
        onClose={() => setValidationModal((prev) => ({ ...prev, visible: false }))}
        onConfirm={() => setValidationModal((prev) => ({ ...prev, visible: false }))}
        title={validationModal.title}
        message={validationModal.message}
        iconName="alert-circle-outline"
        iconColor="#B45309"
        iconBg="#FEF3C7"
        singleButton
        confirmText="Understood"
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  scrollContainer: {
    paddingTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  chartModalCard: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    elevation: 8,
  },
  chartModalTitle: {
    fontFamily: 'serif',
    fontWeight: '800',
    color: '#800000',
    textAlign: 'center',
  },
  chartModalSubtitle: {
    color: '#64748B',
    fontWeight: '600',
  },
  triBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
  },
  triBadge: {
    flex: 1,
    backgroundColor: '#FFF7E6',
    borderWidth: 1,
    borderColor: '#EFE3C3',
    alignItems: 'center',
  },
  triBadgeLabel: {
    color: '#D48806',
    fontWeight: '700',
  },
  triBadgeValue: {
    color: '#800000',
    fontWeight: '700',
    marginTop: 2,
    textAlign: 'center',
  },
  vedicChartBox: {
    backgroundColor: '#FFFBF2',
    borderWidth: 2,
    borderColor: '#D4AF37',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    marginVertical: 10,
  },
  diamondOuter: {
    ...StyleSheet.absoluteFill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerOm: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  omSymbol: {
    color: '#800000',
    fontWeight: '800',
  },
  houseNumber1: {
    position: 'absolute',
    top: 8,
    color: '#800000',
    fontWeight: '700',
  },
  houseNumber4: {
    position: 'absolute',
    left: 8,
    color: '#800000',
    fontWeight: '700',
  },
  houseNumber7: {
    position: 'absolute',
    bottom: 8,
    color: '#800000',
    fontWeight: '700',
  },
  houseNumber10: {
    position: 'absolute',
    right: 8,
    color: '#800000',
    fontWeight: '700',
  },
  closeModalBtn: {
    backgroundColor: '#8B0D18',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeModalBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
