import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  StyleSheet,
  ScrollView,
  StatusBar,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { getAstrologyTranslation } from '../../../i18n/astrologyTranslations';
import { fetchDailyRashifalBySignApi } from '../../../api/apiClient';

import { RashifalHeader } from './components/RashifalHeader';
import { ZodiacStrip } from './components/ZodiacStrip';
import { DateSelectorTabs } from './components/DateSelectorTabs';
import { SignHeroSection } from './components/SignHeroSection';
import { RashifalScoreMatrix } from './components/RashifalScoreMatrix';
import { TipOfTheDayCard } from './components/TipOfTheDayCard';
import { PredictionDetailCards } from './components/PredictionDetailCards';

import {
  ZODIAC_SIGNS,
  ZodiacSign,
  DailyPredictionData,
  getDailyHoroscopeData,
  getDynamicDateTabs,
} from './rashifalData';

interface RashifalScreenProps {
  onBackPress: () => void;
  currentLanguage?: string;
  initialSignId?: string;
}

export default function RashifalScreen({
  onBackPress,
  currentLanguage = 'English',
  initialSignId = 'cancer',
}: RashifalScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleHeight } = useResponsive();

  const strings = useMemo(() => getAstrologyTranslation(currentLanguage), [currentLanguage]);

  // Selected Zodiac Sign (defaults to 'cancer' as shown in reference mockup)
  const [selectedSignId, setSelectedSignId] = useState<string>(initialSignId);

  // Selected Date Tab & Day Offset
  const [selectedTabKey, setSelectedTabKey] = useState<string>('today');
  const [dayOffset, setDayOffset] = useState<number>(0);

  // Current Zodiac Object
  const currentSign: ZodiacSign = useMemo(() => {
    return ZODIAC_SIGNS.find((s) => s.id === selectedSignId) || ZODIAC_SIGNS[5]; // Default Cancer
  }, [selectedSignId]);

  // Current Prediction Data (Deterministic baseline from Vedic transit engine)
  const [prediction, setPrediction] = useState<DailyPredictionData>(() =>
    getDailyHoroscopeData(selectedSignId, dayOffset)
  );

  // Re-generate / fetch whenever sign or date tab changes
  const loadPrediction = useCallback(async (signId: string, offset: number) => {
    // 1. Instantly set deterministic baseline so UI updates smoothly with 0 lag
    const localData = getDailyHoroscopeData(signId, offset);
    setPrediction(localData);

    // 2. Fetch from backend API if available
    try {
      const res = await fetchDailyRashifalBySignApi(signId);
      if (res?.data) {
        const apiData = res.data;
        setPrediction((prev) => ({
          ...prev,
          scores: {
            finance: apiData.scores?.finance || prev.scores.finance,
            love: apiData.scores?.love || prev.scores.love,
            health: apiData.scores?.health || prev.scores.health,
            overall: apiData.scores?.overall || prev.scores.overall,
          },
          luckyNumber: apiData.luckyNumber || prev.luckyNumber,
          luckyColour: apiData.luckyColor || prev.luckyColour,
          tipOfTheDay: apiData.tipOfTheDay || prev.tipOfTheDay,
          overview: apiData.overview || prev.overview,
          careerAndFinance: apiData.career || prev.careerAndFinance,
          loveAndRelationship: apiData.love || prev.loveAndRelationship,
          health: apiData.health || prev.health,
        }));
      }
    } catch {
      // Offline fallback: localData is already applied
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
      <RashifalHeader onBack={onBackPress} title={strings?.rashifalHeading || 'Rashifal'} />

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

        <View style={{ height: scaleHeight(20) }} />
      </ScrollView>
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
});
