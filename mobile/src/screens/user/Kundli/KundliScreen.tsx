import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  Modal,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { useAuth } from '../../../context/AuthContext';
import { getAstrologyTranslation } from '../../../i18n/astrologyTranslations';
import { getAiFeatureTranslation } from '../../../i18n/aiFeatureTranslations';
import { generateKundliApi, matchKundliApi } from '../../../api/apiClient';

import { KundliHeader } from './components/KundliHeader';
import { KundliHeroBanner } from './components/KundliHeroBanner';
import { KundliBirthForm } from './components/KundliBirthForm';
import { KundliResultModal } from './components/KundliResultModal';
import PageExplanationModal from '../common/PageExplanationModal';
import DivineConfirmModal from '../common/DivineConfirmModal';
import { isValidDateOfBirth, formatDateInput } from '../../../utils/dateValidationUtils';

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
  const aiStrings = useMemo(() => getAiFeatureTranslation(currentLanguage), [currentLanguage]);
  const { user } = useAuth();

  const [mode, setMode] = useState<'kundli' | 'matching'>('kundli');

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

  // Kundli Matching State
  const [maleName, setMaleName] = useState('');
  const [maleDob, setMaleDob] = useState('');
  const [maleTime, setMaleTime] = useState('10:30');
  const [malePeriod, setMalePeriod] = useState<'AM' | 'PM'>('AM');
  const [maleCity, setMaleCity] = useState('Delhi');

  const [femaleName, setFemaleName] = useState('');
  const [femaleDob, setFemaleDob] = useState('');
  const [femaleTime, setFemaleTime] = useState('10:30');
  const [femalePeriod, setFemalePeriod] = useState<'AM' | 'PM'>('AM');
  const [femaleCity, setFemaleCity] = useState('Mumbai');

  const [matchResult, setMatchResult] = useState<any | null>(null);
  const [isMatchModalOpen, setIsMatchModalOpen] = useState(false);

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

  const [isLoading, setIsLoading] = useState(false);
  const [generatedChart, setGeneratedChart] = useState<any | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [validationModal, setValidationModal] = useState<{ visible: boolean; title: string; message: string }>({
    visible: false,
    title: '',
    message: '',
  });

  useEffect(() => {
    const handleHardwareBack = () => {
      if (isModalOpen) {
        setIsModalOpen(false);
        return true;
      }
      if (isMatchModalOpen) {
        setIsMatchModalOpen(false);
        return true;
      }
      onBackPress();
      return true;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [isModalOpen, isMatchModalOpen, onBackPress]);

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
      const res = await generateKundliApi({
        userId: user?.userId || 'default_user',
        userPhone: user?.mobileNumber || '',
        language: currentLanguage,
        name: name.trim(),
        dateOfBirth: dob,
        birthTime: birthTime || '10:30',
        birthPeriod,
        birthPlace: { city, district, state, pincode, country },
      });

      if (res?.data) {
        setGeneratedChart(res.data);
        setIsModalOpen(true);
      } else {
        setValidationModal({
          visible: true,
          title: 'Generation Failed',
          message: 'Unable to calculate Kundli right now. Please try again.',
        });
      }
    } catch (err: any) {
      setValidationModal({
        visible: true,
        title: 'Connection Error',
        message: err?.message || 'Unable to connect to Astrology API service. Please try again.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMatchSubmit = async () => {
    const mDobVal = isValidDateOfBirth(maleDob);
    const fDobVal = isValidDateOfBirth(femaleDob);
    if (!maleName.trim() || !femaleName.trim() || !mDobVal.isValid || !fDobVal.isValid) {
      setValidationModal({
        visible: true,
        title: 'Complete Both Profiles',
        message: 'Please enter valid names and Dates of Birth (DD / MM / YYYY) for both partners.',
      });
      return;
    }

    try {
      setIsLoading(true);
      const res = await matchKundliApi(
        {
          name: maleName.trim(),
          dateOfBirth: maleDob,
          birthTime: maleTime || '10:30',
          birthPeriod: malePeriod,
          birthPlace: { city: maleCity || 'Delhi', country: 'India' },
        },
        {
          name: femaleName.trim(),
          dateOfBirth: femaleDob,
          birthTime: femaleTime || '10:30',
          birthPeriod: femalePeriod,
          birthPlace: { city: femaleCity || 'Mumbai', country: 'India' },
        },
        {
          userId: user?.userId || 'default_user',
          userName: user?.fullName || 'Devotee',
          language: currentLanguage,
        }
      );

      if (res?.data) {
        setMatchResult(res.data);
        setIsMatchModalOpen(true);
      }
    } catch (err: any) {
      setValidationModal({
        visible: true,
        title: 'Matching Failed',
        message: err?.message || 'Unable to compute Ashtakoot matching right now.',
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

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
        <View style={{ marginTop: scaleHeight(12) }}>
          <KundliHeroBanner strings={strings} />
        </View>

        {/* Mode Switcher: Janam Kundli vs Kundli Milan */}
        <View style={[styles.modeSwitchRow, { marginTop: scaleHeight(14), borderRadius: scaleWidth(12), padding: 4 }]}>
          <TouchableOpacity
            onPress={() => setMode('kundli')}
            style={[styles.modeBtn, mode === 'kundli' && styles.modeBtnActive, { borderRadius: scaleWidth(9), paddingVertical: scaleHeight(9) }]}
          >
            <Text style={[styles.modeText, mode === 'kundli' && styles.modeTextActive, { fontSize: scaleFont(13) }]}>
              {aiStrings.generateKundliTab}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setMode('matching')}
            style={[styles.modeBtn, mode === 'matching' && styles.modeBtnActive, { borderRadius: scaleWidth(9), paddingVertical: scaleHeight(9) }]}
          >
            <Text style={[styles.modeText, mode === 'matching' && styles.modeTextActive, { fontSize: scaleFont(13) }]}>
              {aiStrings.kundliMatchingTab}
            </Text>
          </TouchableOpacity>
        </View>

        {mode === 'kundli' ? (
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
        ) : (
          <View style={{ marginTop: scaleHeight(16) }}>
            {/* Groom Card */}
            <View style={[styles.matchCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginBottom: scaleHeight(14) }]}>
              <Text style={[styles.matchSectionTitle, { fontSize: scaleFont(15.5) }]}>{aiStrings.groomDetails}</Text>
              <TextInput
                style={[styles.matchInput, { fontSize: scaleFont(13), height: scaleHeight(42) }]}
                placeholder={strings.namePlaceholder}
                placeholderTextColor="#A0AAB8"
                value={maleName}
                onChangeText={setMaleName}
              />
              <TextInput
                style={[styles.matchInput, { fontSize: scaleFont(13), height: scaleHeight(42) }]}
                placeholder={strings.dobPlaceholder}
                placeholderTextColor="#A0AAB8"
                keyboardType="number-pad"
                maxLength={10}
                value={maleDob}
                onChangeText={(t) => setMaleDob(formatDateInput(t))}
              />
              <View style={{ flexDirection: 'row', gap: scaleWidth(8) }}>
                <TextInput
                  style={[styles.matchInput, { flex: 1, fontSize: scaleFont(13), height: scaleHeight(42) }]}
                  placeholder="HH:MM"
                  placeholderTextColor="#A0AAB8"
                  value={maleTime}
                  onChangeText={setMaleTime}
                />
                <TouchableOpacity
                  onPress={() => setMalePeriod((p) => (p === 'AM' ? 'PM' : 'AM'))}
                  style={[styles.periodPill, { height: scaleHeight(42), paddingHorizontal: scaleWidth(16) }]}
                >
                  <Text style={{ color: '#800000', fontWeight: '700', fontSize: scaleFont(13) }}>{malePeriod}</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={[styles.matchInput, { fontSize: scaleFont(13), height: scaleHeight(42), marginBottom: 0 }]}
                placeholder={strings.cityPlaceholder}
                placeholderTextColor="#A0AAB8"
                value={maleCity}
                onChangeText={setMaleCity}
              />
            </View>

            {/* Bride Card */}
            <View style={[styles.matchCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginBottom: scaleHeight(16) }]}>
              <Text style={[styles.matchSectionTitle, { fontSize: scaleFont(15.5) }]}>{aiStrings.brideDetails}</Text>
              <TextInput
                style={[styles.matchInput, { fontSize: scaleFont(13), height: scaleHeight(42) }]}
                placeholder={strings.namePlaceholder}
                placeholderTextColor="#A0AAB8"
                value={femaleName}
                onChangeText={setFemaleName}
              />
              <TextInput
                style={[styles.matchInput, { fontSize: scaleFont(13), height: scaleHeight(42) }]}
                placeholder={strings.dobPlaceholder}
                placeholderTextColor="#A0AAB8"
                keyboardType="number-pad"
                maxLength={10}
                value={femaleDob}
                onChangeText={(t) => setFemaleDob(formatDateInput(t))}
              />
              <View style={{ flexDirection: 'row', gap: scaleWidth(8) }}>
                <TextInput
                  style={[styles.matchInput, { flex: 1, fontSize: scaleFont(13), height: scaleHeight(42) }]}
                  placeholder="HH:MM"
                  placeholderTextColor="#A0AAB8"
                  value={femaleTime}
                  onChangeText={setFemaleTime}
                />
                <TouchableOpacity
                  onPress={() => setFemalePeriod((p) => (p === 'AM' ? 'PM' : 'AM'))}
                  style={[styles.periodPill, { height: scaleHeight(42), paddingHorizontal: scaleWidth(16) }]}
                >
                  <Text style={{ color: '#800000', fontWeight: '700', fontSize: scaleFont(13) }}>{femalePeriod}</Text>
                </TouchableOpacity>
              </View>
              <TextInput
                style={[styles.matchInput, { fontSize: scaleFont(13), height: scaleHeight(42), marginBottom: 0 }]}
                placeholder={strings.cityPlaceholder}
                placeholderTextColor="#A0AAB8"
                value={femaleCity}
                onChangeText={setFemaleCity}
              />
            </View>

            <TouchableOpacity
              onPress={handleMatchSubmit}
              disabled={isLoading}
              style={[styles.matchSubmitBtn, { height: scaleHeight(48), borderRadius: scaleWidth(12) }]}
            >
              {isLoading ? (
                <ActivityIndicator color="#FFFFFF" size="small" />
              ) : (
                <Text style={[styles.matchSubmitText, { fontSize: scaleFont(15) }]}>
                  {aiStrings.checkCompatibilityBtn} →
                </Text>
              )}
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* Full Tabbed Kundli Result Modal */}
      <KundliResultModal
        visible={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        chart={generatedChart}
        strings={strings}
        currentLanguage={currentLanguage}
      />

      {/* Kundli Matching Result Modal */}
      <Modal
        visible={isMatchModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsMatchModalOpen(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.matchResultCard, { borderRadius: scaleWidth(18), padding: scaleWidth(18), maxHeight: '85%' }]}>
            <Text style={[styles.matchResultTitle, { fontSize: scaleFont(19) }]}>
              {aiStrings.ashtakootScore}
            </Text>
            <Text style={[styles.matchScoreHero, { fontSize: scaleFont(32) }]}>
              {matchResult?.totalPoints ?? 0} / {matchResult?.maxPoints ?? 36}
            </Text>
            <View
              style={[
                styles.compatPill,
                { backgroundColor: matchResult?.isCompatible ? '#DCFCE7' : '#FEF3C7' },
              ]}
            >
              <Text
                style={{
                  fontWeight: '700',
                  fontSize: scaleFont(12),
                  color: matchResult?.isCompatible ? '#166534' : '#B45309',
                }}
              >
                {matchResult?.isCompatible ? aiStrings.compatibleLabel : aiStrings.cautionLabel}
              </Text>
            </View>
            {matchResult?.report ? (
              <Text style={[styles.matchReportText, { fontSize: scaleFont(13), marginVertical: scaleHeight(10) }]}>
                {matchResult.report}
              </Text>
            ) : null}

            <ScrollView showsVerticalScrollIndicator={false} style={{ width: '100%', marginVertical: scaleHeight(6) }}>
              {matchResult?.gunas &&
                Object.entries(matchResult.gunas).map(([koot, val]: [string, any]) => (
                  <View key={koot} style={styles.kootRow}>
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontWeight: '700', color: '#800000', fontSize: scaleFont(13), textTransform: 'capitalize' }}>
                        {koot}
                      </Text>
                      <Text style={{ color: '#64748B', fontSize: scaleFont(11) }}>
                        {val.description}
                      </Text>
                    </View>
                    <Text style={{ fontWeight: '800', color: '#1C1917', fontSize: scaleFont(13.5) }}>
                      {val.obtained} / {val.max}
                    </Text>
                  </View>
                ))}
            </ScrollView>

            <TouchableOpacity
              onPress={() => setIsMatchModalOpen(false)}
              style={[styles.matchSubmitBtn, { width: '100%', height: scaleHeight(44), borderRadius: scaleWidth(22), marginTop: scaleHeight(10) }]}
            >
              <Text style={[styles.matchSubmitText, { fontSize: scaleFont(14) }]}>{strings.close}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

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
  modeSwitchRow: {
    flexDirection: 'row',
    backgroundColor: '#F3EDE2',
    borderWidth: 1,
    borderColor: '#E8DFC8',
  },
  modeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeBtnActive: {
    backgroundColor: '#8B0D18',
  },
  modeText: {
    fontWeight: '700',
    color: '#6E5A4F',
  },
  modeTextActive: {
    color: '#FFFFFF',
  },
  matchCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#EFE7DA',
  },
  matchSectionTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
    marginBottom: 10,
  },
  matchInput: {
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    backgroundColor: '#FFFFFF',
    color: '#1E293B',
    marginBottom: 10,
  },
  periodPill: {
    borderRadius: 8,
    backgroundColor: '#FFF7E6',
    borderWidth: 1,
    borderColor: '#E8DFC8',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  matchSubmitBtn: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  matchSubmitText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 18,
  },
  matchResultCard: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: '#D4AF37',
  },
  matchResultTitle: {
    fontFamily: 'serif',
    fontWeight: '800',
    color: '#800000',
  },
  matchScoreHero: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#1C1917',
    marginVertical: 4,
  },
  compatPill: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  matchReportText: {
    color: '#475569',
    textAlign: 'center',
    lineHeight: 19,
  },
  kootRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3EFE9',
  },
});
