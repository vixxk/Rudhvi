import React, { useState, useMemo, useEffect, useCallback } from 'react';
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
import { fetchDailyRashifalBySignApi } from '../../../api/apiClient';

import { RashifalHeader } from './components/RashifalHeader';
import { ZodiacStrip } from './components/ZodiacStrip';
import { DateSelectorTabs } from './components/DateSelectorTabs';
import { SignHeroSection } from './components/SignHeroSection';
import { RashifalScoreMatrix } from './components/RashifalScoreMatrix';
import { TipOfTheDayCard } from './components/TipOfTheDayCard';
import { PredictionDetailCards } from './components/PredictionDetailCards';
import { RashifalSkeleton } from '../common/Skeleton';
import PageExplanationModal from '../common/PageExplanationModal';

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

  // Help / Explanation Modal State
  const [showExplanationModal, setShowExplanationModal] = useState(false);

  // Selected Zodiac Sign (defaults to 'cancer' as shown in reference mockup)
  const [selectedSignId, setSelectedSignId] = useState<string>(initialSignId);

  // Selected Date Tab & Day Offset
  const [selectedTabKey, setSelectedTabKey] = useState<string>('today');
  const [dayOffset, setDayOffset] = useState<number>(0);

  // Current Zodiac Object
  const currentSign: ZodiacSign = useMemo(() => {
    return ZODIAC_SIGNS.find((s) => s.id === selectedSignId) || ZODIAC_SIGNS[5]; // Default Cancer
  }, [selectedSignId]);

  // Dynamic Prediction Data (loaded purely from API - NO hardcoded data)
  const [prediction, setPrediction] = useState<DailyPredictionData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [hasError, setHasError] = useState<boolean>(false);

  // Re-generate / fetch whenever sign or date tab changes
  const loadPrediction = useCallback(async (signId: string, offset: number) => {
    setIsLoading(true);
    setHasError(false);

    try {
      const res = await fetchDailyRashifalBySignApi(signId, offset);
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
  }, []);

  useEffect(() => {
    loadPrediction(selectedSignId, dayOffset);
  }, [selectedSignId, dayOffset, loadPrediction]);

  // Handle Hardware Back Button
  useEffect(() => {
    const handleHardwareBack = () => {
      onBackPress();
      return true;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [onBackPress]);

  const handleSelectSign = (signId: string) => {
    setSelectedSignId(signId);
  };

  const handleSelectTab = (tabKey: string, offset: number) => {
    setSelectedTabKey(tabKey);
    setDayOffset(offset);
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top, backgroundColor: '#FFFFFF' }]}>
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
        {/* Top Zodiac Horizontal Strip */}
        <ZodiacStrip
          selectedSignId={selectedSignId}
          onSelectSign={handleSelectSign}
        />

        {/* Date Selector Tabs (Today, Tomorrow, +2 days, +3 days) */}
        <DateSelectorTabs
          selectedTabKey={selectedTabKey}
          onSelectTab={handleSelectTab}
          strings={{
            today: strings?.today,
            tomorrow: strings?.tomorrow,
          }}
        />

        {/* Sign Hero Section (Cancer ♋ + Date Range + Celestial Avatar Badge) */}
        <SignHeroSection sign={currentSign} />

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
              {currentLanguage?.includes('हिन्दी')
                ? 'राशिफल लोड करने में असमर्थ'
                : 'Unable to Load Prediction'}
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
              {currentLanguage?.includes('हिन्दी')
                ? 'कृपया इंटरनेट कनेक्शन जांचें और पुनः प्रयास करें।'
                : 'Please check your connection and try again.'}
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
                {currentLanguage?.includes('हिन्दी') ? 'पुनः प्रयास करें' : 'Try Again'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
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
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContainer: {
    flexGrow: 1,
    backgroundColor: '#FFFFFF',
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
