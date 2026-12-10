import React, { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  StatusBar,
  BackHandler,
  TouchableOpacity,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../theme/useResponsive';
import { typography } from '../../../theme/typography';
import { getAstrologyTranslation } from '../../../i18n/astrologyTranslations';
import { getAiFeatureTranslation } from '../../../i18n/aiFeatureTranslations';
import { useAuth } from '../../../context/AuthContext';
import { fetchDailyRashifalBySignApi, generateRashifalApi } from '../../../api/apiClient';
import { isValidDateOfBirth } from '../../../utils/dateValidationUtils';

import { RashifalHeader } from './components/RashifalHeader';
import { ZodiacStrip } from './components/ZodiacStrip';
import { DateSelectorTabs } from './components/DateSelectorTabs';
import { SignHeroSection } from './components/SignHeroSection';
import { RashifalScoreMatrix } from './components/RashifalScoreMatrix';
import { TipOfTheDayCard } from './components/TipOfTheDayCard';
import { PredictionDetailCards } from './components/PredictionDetailCards';
import { RashifalBirthForm } from './components/RashifalBirthForm';
import { RashifalSkeleton } from '../common/Skeleton';
import PageExplanationModal from '../common/PageExplanationModal';
import KeyboardAwareModal from '../common/KeyboardAwareModalContainer';

import {
  ZODIAC_SIGNS,
  ZodiacSign,
  DailyPredictionData,
  mapApiPredictionToData,
} from './rashifalData';

interface RashifalScreenProps {
  onBackPress: () => void;
  onNotificationPress?: () => void;
  onNavigateNotifications?: () => void;
  currentLanguage?: string;
  initialSignId?: string;
}

export default function RashifalScreen({
  onBackPress,
  onNotificationPress,
  onNavigateNotifications,
  currentLanguage = 'English',
  initialSignId = 'cancer',
}: RashifalScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  const strings = useMemo(() => getAstrologyTranslation(currentLanguage), [currentLanguage]);
  const aiStrings = useMemo(() => getAiFeatureTranslation(currentLanguage), [currentLanguage]);
  const { user, updateUser } = useAuth();

  // Help / Explanation Modal State
  const [showExplanationModal, setShowExplanationModal] = useState(false);

  const resolveSignIdFromRashi = useCallback((rashiStr?: string): string | null => {
    if (!rashiStr) return null;
    const lower = rashiStr.toLowerCase();
    const match = ZODIAC_SIGNS.find(
      (s) =>
        lower.includes(s.id) ||
        lower.includes(s.name.toLowerCase()) ||
        lower.includes(s.sanskritName.toLowerCase())
    );
    return match ? match.id : null;
  }, []);

  // Selected Zodiac Sign (defaults to user's saved Rashi or 'cancer')
  const [selectedSignId, setSelectedSignId] = useState<string>(
    resolveSignIdFromRashi(user?.rashi) || initialSignId
  );
  const appliedProfileSignRef = useRef<boolean>(false);

  useEffect(() => {
    if (!appliedProfileSignRef.current && user?.rashi) {
      const resolved = resolveSignIdFromRashi(user.rashi);
      if (resolved) {
        setSelectedSignId(resolved);
        appliedProfileSignRef.current = true;
      }
    }
  }, [user?.rashi, resolveSignIdFromRashi]);

  // Selected Date Tab & Day Offset
  const [selectedTabKey, setSelectedTabKey] = useState<string>('today');
  const [dayOffset, setDayOffset] = useState<number>(0);

  const formatDobForForm = (raw?: string): string => {
    if (!raw) return '';
    const trimmed = raw.trim();
    const iso = trimmed.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (iso) return `${iso[3]}/${iso[2]}/${iso[1]}`;
    return trimmed;
  };

  // Personalize by Birth Modal & State
  const [showBirthModal, setShowBirthModal] = useState(false);
  const [isGeneratingPersonal, setIsGeneratingPersonal] = useState(false);
  const [birthFormError, setBirthFormError] = useState('');
  const [personalRashifal, setPersonalRashifal] = useState<any>(null);

  const [formName, setFormName] = useState(user?.fullName || '');
  const [formDob, setFormDob] = useState(formatDobForForm(user?.dateOfBirth));
  const [formBirthTime, setFormBirthTime] = useState(user?.birthTime || '10:30');
  const [formBirthPeriod, setFormBirthPeriod] = useState<'AM' | 'PM'>(
    (user?.birthPeriod as 'AM' | 'PM') || 'AM'
  );
  const [formCity, setFormCity] = useState(user?.birthPlace?.city || '');
  const [formDistrict, setFormDistrict] = useState(user?.birthPlace?.district || '');
  const [formState, setFormState] = useState(user?.birthPlace?.state || 'Uttar Pradesh');
  const [formPincode, setFormPincode] = useState(user?.birthPlace?.pincode || '');
  const [formCountry, setFormCountry] = useState(user?.birthPlace?.country || 'India');

  // Keep form pre-filled if user profile updates asynchronously
  useEffect(() => {
    if (user?.fullName && !formName) setFormName(user.fullName);
    if (user?.dateOfBirth && !formDob) setFormDob(formatDobForForm(user.dateOfBirth));
    if (user?.birthTime && formBirthTime === '10:30') setFormBirthTime(user.birthTime);
    if (user?.birthPeriod) setFormBirthPeriod(user.birthPeriod as 'AM' | 'PM');
    if (user?.birthPlace?.city && !formCity) setFormCity(user.birthPlace.city);
    if (user?.birthPlace?.district && !formDistrict) setFormDistrict(user.birthPlace.district);
    if (user?.birthPlace?.state && formState === 'Uttar Pradesh') setFormState(user.birthPlace.state);
    if (user?.birthPlace?.pincode && !formPincode) setFormPincode(user.birthPlace.pincode);
    if (user?.birthPlace?.country) setFormCountry(user.birthPlace.country);
  }, [user]);

  const activeMoonRashi = personalRashifal?.rashi || user?.rashi || '';
  const userMoonSignId = useMemo(
    () => resolveSignIdFromRashi(activeMoonRashi),
    [activeMoonRashi, resolveSignIdFromRashi]
  );

  // Current Zodiac Object
  const currentSign: ZodiacSign = useMemo(() => {
    return (
      ZODIAC_SIGNS.find((s) => s.id === selectedSignId) ||
      ZODIAC_SIGNS.find((s) => s.id === 'cancer') ||
      ZODIAC_SIGNS[0]
    );
  }, [selectedSignId]);

  // Dynamic Prediction Data (loaded purely from API - NO hardcoded data)
  const [prediction, setPrediction] = useState<DailyPredictionData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);

  // Re-generate / fetch whenever sign, date tab, or language changes
  const loadPrediction = useCallback(
    async (signId: string, offset: number) => {
      setIsLoading(true);
      setHasError(false);

      try {
        const res = await fetchDailyRashifalBySignApi(signId, offset, undefined, currentLanguage);
        if (res?.data) {
          const sign = ZODIAC_SIGNS.find((s) => s.id === signId);
          const mapped = mapApiPredictionToData(res.data, signId, offset, sign?.dateRange);
          setPrediction(mapped);
        } else {
          setHasError(true);
        }
      } catch (err) {
        console.warn('⚠️ [RashifalScreen] Error fetching daily rashifal from API:', err);
        setHasError(true);
      } finally {
        setIsLoading(false);
      }
    },
    [currentLanguage]
  );

  useEffect(() => {
    loadPrediction(selectedSignId, dayOffset);
  }, [selectedSignId, dayOffset, loadPrediction]);

  const handleGeneratePersonalRashifal = async () => {
    const dobCheck = isValidDateOfBirth(formDob);
    if (!formName.trim() || !dobCheck.isValid) {
      setBirthFormError(
        !formName.trim()
          ? strings.rashifalFormSubtitle || 'Please enter your Name and Date of Birth.'
          : dobCheck.error || 'Please enter a valid Date of Birth (DD/MM/YYYY).'
      );
      return;
    }
    setBirthFormError('');
    setIsGeneratingPersonal(true);
    try {
      const birthPlace = {
        city: formCity.trim() || 'Varanasi',
        district: formDistrict.trim() || formCity.trim() || 'Varanasi',
        state: formState || 'Uttar Pradesh',
        pincode: formPincode.trim() || '221001',
        country: formCountry || 'India',
      };
      const res = await generateRashifalApi({
        userId: user?.userId || 'default_user',
        userPhone: user?.mobileNumber || '',
        name: formName.trim(),
        dateOfBirth: formDob.trim(),
        birthTime: formBirthTime.trim() || '10:30',
        birthPeriod: formBirthPeriod,
        birthPlace,
        language: currentLanguage,
      });

      const data = res?.data;
      if (data) {
        setPersonalRashifal(data);
        const resolvedSign = resolveSignIdFromRashi(data.rashi);
        if (resolvedSign) {
          setSelectedSignId(resolvedSign);
        }
        if (user?.userId && data.rashi) {
          updateUser({
            rashi: data.rashi,
            dateOfBirth: formDob.trim(),
            birthTime: formBirthTime.trim() || '10:30',
            birthPeriod: formBirthPeriod,
            birthPlace,
          }).catch(() => null);
        }
        setShowBirthModal(false);
      } else {
        setBirthFormError('Unable to calculate chart. Please verify birth date format (DD/MM/YYYY).');
      }
    } catch (err: any) {
      setBirthFormError(err?.message || 'Unable to generate Personal Rashifal.');
    } finally {
      setIsGeneratingPersonal(false);
    }
  };

  // Handle Hardware Back Button
  useEffect(() => {
    const handleHardwareBack = () => {
      if (showBirthModal) {
        setShowBirthModal(false);
        return true;
      }
      if (showExplanationModal) {
        setShowExplanationModal(false);
        return true;
      }
      onBackPress();
      return true;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [showBirthModal, showExplanationModal, onBackPress]);

  const handleSelectSign = (signId: string) => {
    setSelectedSignId(signId);
  };

  const handleSelectTab = (tabKey: string, offset: number) => {
    setSelectedTabKey(tabKey);
    setDayOffset(offset);
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top, backgroundColor: '#FAFAF7' }]}>
      <StatusBar barStyle="dark-content" />

      {/* Header */}
      <RashifalHeader
        onBack={onBackPress}
        title={strings?.rashifalHeading || 'Rashifal'}
        onNotificationPress={onNotificationPress}
        onHelp={() => setShowExplanationModal(true)}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContainer,
          {
            paddingBottom: Math.max(insets.bottom, 24) + 36,
          },
        ]}
      >
        {/* 12 Rashi Horizontal Strip (Vedic Zodiac Cycle) */}
        <ZodiacStrip
          selectedSignId={selectedSignId}
          onSelectSign={handleSelectSign}
          userMoonSignId={userMoonSignId}
          sectionLabel={aiStrings.selectYourRashi}
        />

        {/* Personalize by Birth Card */}
        <View
          style={[
            styles.personalizeCardWrap,
            {
              paddingHorizontal: horizontalPadding,
              marginTop: scaleHeight(2),
              marginBottom: scaleHeight(10),
            },
          ]}
        >
          <View
            style={[
              styles.personalizeBanner,
              {
                paddingHorizontal: scaleWidth(14),
                paddingVertical: scaleHeight(12),
                borderRadius: scaleWidth(16),
              },
            ]}
          >
            <View style={styles.personalizeTopRow}>
              <View
                style={[
                  styles.personalizeIconCircle,
                  {
                    width: scaleWidth(36),
                    height: scaleWidth(36),
                    borderRadius: scaleWidth(18),
                    marginRight: scaleWidth(10),
                  },
                ]}
              >
                <Ionicons
                  name={userMoonSignId ? 'moon' : 'sparkles'}
                  size={scaleFont(17)}
                  color="#7A0E18"
                />
              </View>
              <View style={{ flex: 1 }}>
                <Text
                  numberOfLines={1}
                  style={[styles.personalizeBannerTitle, { fontSize: scaleFont(14) }]}
                >
                  {activeMoonRashi
                    ? `${aiStrings.yourMoonSign}: ${activeMoonRashi}`
                    : aiStrings.personalGuidanceTitle}
                </Text>
                <Text
                  numberOfLines={2}
                  style={[
                    styles.personalizeBannerSub,
                    { fontSize: scaleFont(12), lineHeight: scaleFont(17), marginTop: scaleHeight(2) },
                  ]}
                >
                  {personalRashifal?.name && personalRashifal?.birthPlace?.city
                    ? `${personalRashifal.name} • ${personalRashifal.birthPlace.city}`
                    : aiStrings.personalizeBannerSub}
                </Text>
              </View>
            </View>

            <TouchableOpacity
              activeOpacity={0.86}
              onPress={() => {
                setBirthFormError('');
                setShowBirthModal(true);
              }}
              style={[
                userMoonSignId ? styles.personalizeBtnSecondary : styles.personalizeBtn,
                {
                  marginTop: scaleHeight(10),
                  height: scaleHeight(38),
                  paddingHorizontal: scaleWidth(14),
                  borderRadius: scaleWidth(10),
                },
              ]}
            >
              <Ionicons
                name={userMoonSignId ? 'create-outline' : 'sparkles-outline'}
                size={scaleFont(15)}
                color={userMoonSignId ? '#8B0D18' : '#FFFFFF'}
              />
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.85}
                style={[
                  userMoonSignId ? styles.personalizeBtnSecondaryText : styles.personalizeBtnText,
                  { fontSize: scaleFont(13) },
                ]}
              >
                {userMoonSignId ? aiStrings.updateBirthDetailsBtn : aiStrings.personalizeByBirth}
              </Text>
              <Ionicons
                name="arrow-forward"
                size={scaleFont(14)}
                color={userMoonSignId ? '#8B0D18' : '#FFFFFF'}
              />
            </TouchableOpacity>
          </View>
        </View>

        {/* Selected Rashi Celestial Hero Card */}
        <SignHeroSection
          sign={currentSign}
          isUserMoonSign={currentSign.id === userMoonSignId}
          moonSignLabel={aiStrings.yourMoonSign}
        />

        {/* Date Selector Tabs (controls daily predictions directly below) */}
        <DateSelectorTabs
          selectedTabKey={selectedTabKey}
          onSelectTab={handleSelectTab}
          strings={{
            yesterday: aiStrings.yesterday,
            today: strings?.today,
            tomorrow: strings?.tomorrow,
          }}
        />

        {/* Dynamic Prediction Area: Skeleton Loader / Error State / Real API Prediction */}
        {isLoading ? (
          <RashifalSkeleton />
        ) : hasError || !prediction ? (
          <View
            style={[
              styles.errorCard,
              {
                marginHorizontal: horizontalPadding,
                padding: scaleWidth(20),
                borderRadius: scaleWidth(16),
                marginVertical: scaleHeight(16),
              },
            ]}
          >
            <Ionicons
              name="cloud-offline-outline"
              size={scaleFont(38)}
              color="#94A3B8"
              style={{ alignSelf: 'center', marginBottom: scaleHeight(10) }}
            />
            <Text style={[styles.errorTitle, { fontSize: scaleFont(16), textAlign: 'center' }]}>
              {strings?.rashifalHeading || 'Rashifal'}
            </Text>
            <Text
              style={[
                styles.errorSubtitle,
                {
                  fontSize: scaleFont(13),
                  textAlign: 'center',
                  marginTop: scaleHeight(6),
                  marginBottom: scaleHeight(16),
                },
              ]}
            >
              {strings?.rashifalSubtitle || 'Please check your connection and try again.'}
            </Text>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => loadPrediction(selectedSignId, dayOffset)}
              style={[
                styles.retryButton,
                {
                  paddingVertical: scaleHeight(10),
                  paddingHorizontal: scaleWidth(24),
                  borderRadius: scaleWidth(20),
                },
              ]}
            >
              <Text style={[styles.retryButtonText, { fontSize: scaleFont(13.5) }]}>
                {aiStrings.tryAgain}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            {/* Personal Birth Guidance Banner when computed via Birth Details */}
            {personalRashifal && (
              <View
                style={[
                  styles.personalCard,
                  {
                    marginHorizontal: horizontalPadding,
                    marginBottom: scaleHeight(12),
                    padding: scaleWidth(16),
                    borderRadius: scaleWidth(16),
                  },
                ]}
              >
                <View style={styles.personalCardHeader}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(8), flex: 1 }}>
                    <View
                      style={{
                        width: scaleWidth(28),
                        height: scaleWidth(28),
                        borderRadius: scaleWidth(14),
                        backgroundColor: '#FEF3C7',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Ionicons name="star" size={scaleFont(14)} color="#B45309" />
                    </View>
                    <Text style={[styles.personalCardTitle, { fontSize: scaleFont(15.5), flex: 1 }]}>
                      {aiStrings.personalGuidanceTitle} ({personalRashifal.rashi})
                    </Text>
                  </View>
                  <TouchableOpacity onPress={() => setPersonalRashifal(null)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close-circle-outline" size={scaleFont(19)} color="#92400E" />
                  </TouchableOpacity>
                </View>
                <Text
                  style={[
                    styles.personalCardSub,
                    {
                      fontSize: scaleFont(11.5),
                      fontVariant: ['tabular-nums'],
                      marginTop: scaleHeight(6),
                    },
                  ]}
                >
                  {personalRashifal.name} • {personalRashifal.dateOfBirth} • {personalRashifal.birthPlace?.city}
                </Text>
                {!!personalRashifal.guidance?.overview && (
                  <Text
                    style={[
                      styles.personalCardBody,
                      {
                        fontSize: scaleFont(13.5),
                        lineHeight: scaleFont(20),
                        marginTop: scaleHeight(8),
                      },
                    ]}
                  >
                    {personalRashifal.guidance.overview}
                  </Text>
                )}
              </View>
            )}

            {/* Score & Stat Matrix (3 Horizontal Bars, 1 Vertical Overall Bar, 2 Lucky Stat Cards) */}
            <RashifalScoreMatrix
              prediction={prediction}
              sign={currentSign}
              strings={{
                finance: strings?.finance,
                love: strings?.love,
                health: strings?.health,
                overall: strings?.overall,
                luckyNumberLabel: strings?.luckyNumberLabel,
                luckyColourLabel: strings?.luckyColourLabel,
              }}
            />

            {/* Tip of the Day Card */}
            <TipOfTheDayCard
              tip={prediction.tipOfTheDay}
              title={strings?.tipOfTheDay || 'Tip of the Day'}
            />

            {/* Sacred Mantra & Vedic Remedy Card */}
            {(!!prediction.mantra || !!prediction.remedy) && (
              <View
                style={[
                  styles.remedyCard,
                  {
                    marginHorizontal: horizontalPadding,
                    marginBottom: scaleHeight(12),
                    padding: scaleWidth(16),
                    borderRadius: scaleWidth(16),
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(8), marginBottom: scaleHeight(8) }}>
                  <View
                    style={{
                      width: scaleWidth(28),
                      height: scaleWidth(28),
                      borderRadius: scaleWidth(14),
                      backgroundColor: '#FFE4E6',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="flame-outline" size={scaleFont(15)} color="#7A0E18" />
                  </View>
                  <Text style={[styles.remedyTitle, { fontSize: scaleFont(15.5), flex: 1 }]}>
                    {aiStrings.sacredMantraRemedy}
                  </Text>
                </View>
                {!!prediction.mantra && (
                  <Text style={[styles.mantraText, { fontSize: scaleFont(13.5), lineHeight: scaleFont(20) }]}>
                    {prediction.mantra}
                  </Text>
                )}
                {!!prediction.remedy && (
                  <Text style={[styles.remedyBody, { fontSize: scaleFont(13.5), lineHeight: scaleFont(20), marginTop: scaleHeight(5) }]}>
                    {prediction.remedy}
                  </Text>
                )}
              </View>
            )}

            {/* Detailed Category Prediction Cards (Overview, Career & Finance, Love & Relationship, Health) */}
            <PredictionDetailCards
              prediction={prediction}
              sign={currentSign}
              strings={{
                overview: strings?.overview,
                careerAndFinance: strings?.careerAndFinance,
                loveAndRelationship: strings?.loveAndRelationship,
                health: strings?.health,
              }}
            />
          </>
        )}

        <View style={{ height: scaleHeight(20) }} />
      </ScrollView>

      {/* Rashifal Vedic Explanation Modal */}
      <PageExplanationModal
        visible={showExplanationModal}
        onClose={() => setShowExplanationModal(false)}
        title="Daily Vedic Rashifal"
        kicker="VEDIC HOROSCOPE & TRANSITS"
        subtitle="Cosmic energies and astrological guidance for your Rashi"
        description="Daily Rashifal is computed through traditional Vedic Jyotish principles, tracking current Moon transits (Chandra Gochara) and planetary aspects to provide timely spiritual and practical direction."
        points={[
          {
            icon: 'planet-outline',
            title: 'Planetary Transits (Gochara)',
            description: 'Reflects real-time movements of planets relative to your natal Moon sign (Janma Rashi).',
          },
          {
            icon: 'sparkles',
            title: 'Shubh Ank & Shubh Rang',
            description: 'Daily auspicious numbers and colors that harmonize your aura and invite positive vibrations.',
          },
          {
            icon: 'heart-outline',
            title: 'Core Life Dimensions',
            description: 'Strategic daily ratings and actionable advice for Finance, Career, Relationships, and Health.',
          },
          {
            icon: 'sunny-outline',
            title: 'Tip of the Day',
            description: 'Vedic remedial insights, mantras, and behavioral wisdom to overcome daily obstacles.',
          },
        ]}
      />

      {/* Personalize by Birth Modal */}
      <KeyboardAwareModal
        visible={showBirthModal}
        variant="sheet"
        animationType="slide"
        backdropColor="rgba(18, 12, 8, 0.55)"
        onRequestClose={() => setShowBirthModal(false)}
      >
        {({ isKeyboardVisible, maxCardHeight }) => (
          <View
            style={[
              styles.birthModalCard,
              {
                maxHeight: maxCardHeight,
                borderTopLeftRadius: scaleWidth(22),
                borderTopRightRadius: scaleWidth(22),
                paddingTop: scaleHeight(10),
                paddingBottom: isKeyboardVisible
                  ? scaleHeight(8)
                  : Math.max(insets.bottom, scaleHeight(16)),
              },
            ]}
          >
            <View style={[styles.modalDragHandle, { width: scaleWidth(38), height: scaleHeight(4), marginBottom: scaleHeight(10) }]} />
            <View
              style={[
                styles.birthModalHeader,
                { paddingHorizontal: horizontalPadding, paddingBottom: scaleHeight(12) },
              ]}
            >
              <Text style={[styles.birthModalTitle, { fontSize: scaleFont(18) }]}>
                {aiStrings.personalizeByBirth}
              </Text>
              <TouchableOpacity
                onPress={() => setShowBirthModal(false)}
                style={[styles.modalCloseCircle, { width: scaleWidth(32), height: scaleWidth(32), borderRadius: scaleWidth(16) }]}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={scaleFont(19)} color="#7A0E18" />
              </TouchableOpacity>
            </View>

            {!!birthFormError && (
              <View
                style={[
                  styles.formErrorBox,
                  {
                    marginHorizontal: horizontalPadding,
                    marginTop: scaleHeight(8),
                    marginBottom: scaleHeight(4),
                    padding: scaleWidth(10),
                    borderRadius: scaleWidth(10),
                  },
                ]}
              >
                <Text style={[styles.formErrorText, { fontSize: scaleFont(12) }]}>
                  {birthFormError}
                </Text>
              </View>
            )}

            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={{ paddingHorizontal: horizontalPadding }}
            >
              <RashifalBirthForm
                strings={strings}
                name={formName}
                onChangeName={setFormName}
                dob={formDob}
                onChangeDob={setFormDob}
                birthTime={formBirthTime}
                onChangeBirthTime={setFormBirthTime}
                birthPeriod={formBirthPeriod}
                onChangeBirthPeriod={setFormBirthPeriod}
                city={formCity}
                onChangeCity={setFormCity}
                district={formDistrict}
                onChangeDistrict={setFormDistrict}
                state={formState}
                onChangeState={setFormState}
                pincode={formPincode}
                onChangePincode={setFormPincode}
                country={formCountry}
                onChangeCountry={setFormCountry}
                onSubmit={handleGeneratePersonalRashifal}
                isLoading={isGeneratingPersonal}
              />
            </ScrollView>
          </View>
        )}
      </KeyboardAwareModal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: '#FAFAF7',
  },
  personalizeCardWrap: {
    width: '100%',
  },
  personalizeBanner: {
    backgroundColor: '#FFFBF2',
    borderWidth: 1,
    borderColor: '#EFE3C3',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  personalizeTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  personalizeIconCircle: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  personalizeBannerTitle: {
    fontFamily: typography.serifBold,
    color: '#7A0E18',
    fontWeight: '700',
  },
  personalizeBannerSub: {
    fontFamily: typography.sansRegular,
    color: '#57534E',
  },
  personalizeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#8B0D18',
    shadowColor: '#7A0E18',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.16,
    shadowRadius: 4,
    elevation: 2,
  },
  personalizeBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
    textAlign: 'center',
  },
  personalizeBtnSecondary: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#E8C5C7',
  },
  personalizeBtnSecondaryText: {
    fontFamily: typography.sansBold,
    color: '#8B0D18',
    fontWeight: '700',
    textAlign: 'center',
  },
  personalCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  personalCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  personalCardTitle: {
    fontFamily: typography.serifBold,
    color: '#78350F',
    fontWeight: '700',
  },
  personalCardSub: {
    fontFamily: typography.sansRegular,
    color: '#92400E',
  },
  personalCardBody: {
    fontFamily: typography.sansRegular,
    color: '#1E293B',
    lineHeight: 19,
  },
  remedyCard: {
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  remedyTitle: {
    fontFamily: typography.serifBold,
    color: '#7A0E18',
    fontWeight: '700',
  },
  mantraText: {
    fontFamily: typography.serifBold,
    color: '#92400E',
    fontStyle: 'italic',
  },
  remedyBody: {
    fontFamily: typography.sansRegular,
    color: '#334155',
    lineHeight: 18,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.55)',
    justifyContent: 'flex-end',
  },
  birthModalCard: {
    backgroundColor: '#FAFAF7',
    width: '100%',
  },
  modalDragHandle: {
    alignSelf: 'center',
    borderRadius: 99,
    backgroundColor: '#D6D3D1',
  },
  birthModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: '#EDE7DC',
  },
  birthModalTitle: {
    fontFamily: typography.serifBold,
    color: '#7A0E18',
    fontWeight: '700',
  },
  modalCloseCircle: {
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  formErrorBox: {
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  formErrorText: {
    fontFamily: typography.sansRegular,
    color: '#991B1B',
  },
  errorCard: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorTitle: {
    fontFamily: typography.sansBold,
    color: '#334155',
  },
  errorSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
  },
  retryButton: {
    backgroundColor: '#7A0E18',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#7A0E18',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  retryButtonText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
