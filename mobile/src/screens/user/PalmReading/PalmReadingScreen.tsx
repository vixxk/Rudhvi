import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  Alert,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import PalmReadingHeader from './components/PalmReadingHeader';
import PalmStepTracker from './components/PalmStepTracker';
import PalmViewfinder from './components/PalmViewfinder';
import ScanProgressCard from './components/ScanProgressCard';
import BottomNavBar from '../UserDashboard/components/BottomNavBar';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation } from '../../../i18n/translations';

interface PalmReadingScreenProps {
  onBackPress?: () => void;
  onNavigateHome?: () => void;
  onNavigateAstrologers?: () => void;
  onNavigatePuja?: () => void;
  onNavigateShop?: () => void;
  onNavigateProfile?: () => void;
  currentLanguage?: string;
}

export default function PalmReadingScreen({
  onBackPress,
  onNavigateHome,
  onNavigateAstrologers,
  onNavigatePuja,
  onNavigateShop,
  onNavigateProfile,
  currentLanguage = 'English',
}: PalmReadingScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont } = useResponsive();

  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);

  const [scanProgress, setScanProgress] = useState(76);

  const handleHelpPress = () => {
    Alert.alert(
      'Palm Reading Guide',
      'Position your left palm flat within the viewfinder under good lighting. Keep your hand steady until all three lines (Heart, Head, Life) are scanned.',
      [{ text: strings.close }]
    );
  };

  const handleUploadPhoto = () => {
    Alert.alert(
      'Upload Palm Photo',
      'Select a high-resolution photo of your left palm from your gallery.',
      [{ text: strings.close }]
    );
  };

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (onBackPress) {
        onBackPress();
        return true;
      }
      if (onNavigateHome) {
        onNavigateHome();
        return true;
      }
      return false;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [onBackPress, onNavigateHome]);

  const handleTabPress = (tabId: string) => {
    if (tabId === 'home' && onNavigateHome) onNavigateHome();
    else if (tabId === 'astrologer' && onNavigateAstrologers) onNavigateAstrologers();
    else if (tabId === 'puja' && onNavigatePuja) onNavigatePuja();
    else if (tabId === 'shop' && onNavigateShop) onNavigateShop();
    else if (tabId === 'profile' && onNavigateProfile) onNavigateProfile();
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <PalmReadingHeader
        onBackPress={onBackPress || onNavigateHome}
        onHelpPress={handleHelpPress}
      />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: Math.max(insets.bottom, 16) + 65 },
        ]}
      >
        {/* Title & Subtitle */}
        <Text style={[styles.title, { fontSize: scaleFont(23) }]}>
          {strings.palmReadingTitle}
        </Text>
        <Text style={[styles.subtitle, { fontSize: scaleFont(12.5) }]}>
          {strings.palmReadingSubtitle}
        </Text>

        {/* Step Tracker & Guide */}
        <PalmStepTracker currentStep={1} strings={strings} />

        {/* Camera Viewfinder */}
        <PalmViewfinder isDetected strings={strings} />

        {/* Scan Progress & Checklist */}
        <ScanProgressCard
          progress={scanProgress}
          onUploadPhotoPress={handleUploadPhoto}
          strings={strings}
        />
      </ScrollView>

      {/* Bottom Nav Bar */}
      <BottomNavBar
        activeTab="home"
        onTabPress={handleTabPress}
        bottomInset={insets.bottom}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FAFAF7',
  },
  scrollContainer: {
    paddingHorizontal: 16,
    paddingTop: 6,
  },
  title: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: -0.3,
    marginTop: 4,
  },
  subtitle: {
    fontFamily: typography.sansRegular,
    color: '#6E6E73',
    marginTop: 2,
    marginBottom: 6,
  },
});
