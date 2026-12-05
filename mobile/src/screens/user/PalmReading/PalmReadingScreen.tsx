import React, { useState, useMemo, useEffect, useRef, ComponentRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  StatusBar,
  BackHandler,
  TouchableOpacity,
  Image,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import { Ionicons } from '@expo/vector-icons';
import PalmReadingHeader from './components/PalmReadingHeader';
import PalmStepTracker from './components/PalmStepTracker';
import PalmViewfinder from './components/PalmViewfinder';
import ScanProgressCard from './components/ScanProgressCard';
import BottomNavBar from '../UserDashboard/components/BottomNavBar';
import PageExplanationModal from '../common/PageExplanationModal';
import DivineConfirmModal from '../common/DivineConfirmModal';
import { Skeleton } from '../common/Skeleton';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation } from '../../../i18n/translations';
import { getAiFeatureTranslation } from '../../../i18n/aiFeatureTranslations';
import { useAuth } from '../../../context/AuthContext';
import {
  analyzePalmReadingApi,
  fetchPalmReadingHistoryApi,
} from '../../../api/apiClient';

interface PalmReadingScreenProps {
  onBackPress?: () => void;
  onNavigateHome?: () => void;
  onNavigateAstrologers?: () => void;
  onNavigatePuja?: () => void;
  onNavigateShop?: () => void;
  onNavigateProfile?: () => void;
  onNavigateNotifications?: () => void;
  currentLanguage?: string;
}

export default function PalmReadingScreen({
  onBackPress,
  onNavigateHome,
  onNavigateAstrologers,
  onNavigatePuja,
  onNavigateShop,
  onNavigateProfile,
  onNavigateNotifications,
  currentLanguage = 'English',
}: PalmReadingScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, horizontalPadding } = useResponsive();
  const { user } = useAuth();
  const userId = user?.userId || 'default_user';

  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);
  const aiStrings = useMemo(() => getAiFeatureTranslation(currentLanguage), [currentLanguage]);

  const [handSide, setHandSide] = useState<'left' | 'right'>('left');
  const [selectedImageUri, setSelectedImageUri] = useState<string | null>(null);
  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [readingResult, setReadingResult] = useState<any | null>(null);
  const [pastReadings, setPastReadings] = useState<any[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(true);
  const [showHelpModal, setShowHelpModal] = useState(false);
  const [feedbackModal, setFeedbackModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
  }>({ visible: false, title: '', message: '' });

  const progressTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollViewRef = useRef<ComponentRef<typeof ScrollView>>(null);

  const loadHistory = async () => {
    try {
      const res = await fetchPalmReadingHistoryApi(userId);
      if (Array.isArray(res?.data)) {
        setPastReadings(res.data);
      }
    } catch {
      // keep empty list cleanly
    } finally {
      setIsLoadingHistory(false);
    }
  };

  useEffect(() => {
    loadHistory();
    return () => {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    };
  }, [userId]);

  useEffect(() => {
    const handleHardwareBack = () => {
      if (feedbackModal.visible) {
        setFeedbackModal((p) => ({ ...p, visible: false }));
        return true;
      }
      if (showHelpModal) {
        setShowHelpModal(false);
        return true;
      }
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
  }, [feedbackModal.visible, showHelpModal, onBackPress, onNavigateHome]);

  const startPalmAnalysis = async (asset: ImagePicker.ImagePickerAsset) => {
    const previewUri = asset.uri;
    setSelectedImageUri(previewUri);
    setReadingResult(null);
    setIsScanning(true);
    setScanProgress(18);

    if (progressTimerRef.current) clearInterval(progressTimerRef.current);
    progressTimerRef.current = setInterval(() => {
      setScanProgress((prev) => (prev < 88 ? prev + 10 : prev));
    }, 550);

    try {
      let base64Str = asset.base64 || '';
      if (!base64Str && asset.uri) {
        try {
          base64Str = await FileSystem.readAsStringAsync(asset.uri, {
            encoding: 'base64' as any,
          });
        } catch {}
      }

      if (!base64Str || base64Str.trim().length < 100) {
        if (progressTimerRef.current) clearInterval(progressTimerRef.current);
        setScanProgress(0);
        setSelectedImageUri(null);
        setFeedbackModal({
          visible: true,
          title: aiStrings.noPalmTitle,
          message:
            'Unable to read the selected image file. Please capture or choose a clear palm photo.',
        });
        return;
      }

      const res = await analyzePalmReadingApi({
        userId,
        userName: user?.fullName || 'Devotee',
        userPhone: user?.mobileNumber || '',
        handSide,
        imageBase64: base64Str,
        mimeType: asset.mimeType || 'image/jpeg',
        language: currentLanguage,
      });

      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      if (res?.success && res?.data) {
        setScanProgress(100);
        setReadingResult(res.data);
        loadHistory();
        setTimeout(() => scrollViewRef.current?.scrollTo({ y: 0, animated: true }), 120);
      } else {
        setScanProgress(0);
        setSelectedImageUri(null);
        setFeedbackModal({
          visible: true,
          title: aiStrings.noPalmTitle,
          message:
            res?.message ||
            'Please take a clear, well-lit photo of a single open palm with all five fingers visible.',
        });
      }
    } catch (err: any) {
      if (progressTimerRef.current) clearInterval(progressTimerRef.current);
      setScanProgress(0);
      setSelectedImageUri(null);
      const errMsg = String(err?.message || '');
      const isNetworkOrServerError =
        !err?.status ||
        err.status >= 500 ||
        /fetch failed|network request failed|cleartext|timeout|econn|unknownservice/i.test(errMsg);
      setFeedbackModal({
        visible: true,
        title: isNetworkOrServerError ? aiStrings.connectionErrorTitle : aiStrings.noPalmTitle,
        message:
          errMsg ||
          'Please capture a clear, well-lit photo of a single open palm with all five fingers visible.',
      });
    } finally {
      setIsScanning(false);
    }
  };

  const handleCaptureCamera = async () => {
    try {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        setFeedbackModal({
          visible: true,
          title: 'Camera Permission Needed',
          message: 'Please allow camera access to scan your palm.',
        });
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        cameraType: ImagePicker.CameraType.back,
        quality: 0.65,
        base64: true,
      });
      if (!res.canceled && res.assets?.[0]) {
        await startPalmAnalysis(res.assets[0]);
      }
    } catch (err: any) {
      setFeedbackModal({
        visible: true,
        title: 'Camera Unavailable',
        message: err?.message || 'Could not launch camera. Try choosing an image from your gallery.',
      });
    }
  };

  const handleUploadPhoto = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setFeedbackModal({
          visible: true,
          title: 'Gallery Permission Needed',
          message: 'Please allow photo library access to upload your palm image.',
        });
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsEditing: false,
        quality: 0.65,
        base64: true,
      });
      if (!res.canceled && res.assets?.[0]) {
        await startPalmAnalysis(res.assets[0]);
      }
    } catch (err: any) {
      setFeedbackModal({
        visible: true,
        title: 'Upload Failed',
        message: err?.message || 'Unable to select image from gallery.',
      });
    }
  };

  const handleTabPress = (tabId: string) => {
    if (tabId === 'home' && onNavigateHome) onNavigateHome();
    else if (tabId === 'astrologer' && onNavigateAstrologers) onNavigateAstrologers();
    else if (tabId === 'puja' && onNavigatePuja) onNavigatePuja();
    else if (tabId === 'shop' && onNavigateShop) onNavigateShop();
    else if (tabId === 'profile' && onNavigateProfile) onNavigateProfile();
  };

  const currentStep = readingResult ? 3 : isScanning ? 2 : 1;

  const formatLineMeta = (lineVal: any): string => {
    if (lineVal === null || lineVal === undefined) return '';
    if (typeof lineVal === 'string' || typeof lineVal === 'number' || typeof lineVal === 'boolean') {
      return String(lineVal).trim();
    }
    if (Array.isArray(lineVal)) {
      return lineVal.map((item) => formatLineMeta(item)).filter(Boolean).join(', ');
    }
    if (typeof lineVal === 'object') {
      const preferred =
        lineVal.interpretation ||
        lineVal.meaning ||
        lineVal.description ||
        lineVal.summary ||
        lineVal.notes;
      if (typeof preferred === 'string' && preferred.trim()) {
        return preferred.trim();
      }
      const parts = Object.entries(lineVal)
        .filter(([, val]) => val !== undefined && val !== null && val !== '')
        .map(([k, val]) => {
          const rendered = formatLineMeta(val);
          if (!rendered) return '';
          const cleanKey = k.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim();
          return `${cleanKey.charAt(0).toUpperCase()}${cleanKey.slice(1)}: ${rendered}`;
        })
        .filter(Boolean);
      return parts.join(' • ');
    }
    return '';
  };

  const categoryItems = readingResult?.summary?.categories
    ? [
        { key: 'personality', label: aiStrings.personality, icon: 'person-outline', text: readingResult.summary.categories.personality },
        { key: 'career', label: aiStrings.career, icon: 'briefcase-outline', text: readingResult.summary.categories.career },
        { key: 'money', label: aiStrings.money, icon: 'cash-outline', text: readingResult.summary.categories.money },
        { key: 'love', label: aiStrings.love, icon: 'heart-outline', text: readingResult.summary.categories.love },
        { key: 'marriage', label: aiStrings.marriage, icon: 'infinite-outline', text: readingResult.summary.categories.marriage },
        { key: 'health', label: aiStrings.health, icon: 'fitness-outline', text: readingResult.summary.categories.health },
        { key: 'luck', label: aiStrings.luck, icon: 'sparkles-outline', text: readingResult.summary.categories.luck },
        { key: 'challenges', label: aiStrings.challenges, icon: 'shield-outline', text: readingResult.summary.categories.challenges },
      ].filter((c) => Boolean(c.text))
    : [];

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      <PalmReadingHeader
        onBackPress={onBackPress || onNavigateHome}
        onHelpPress={() => setShowHelpModal(true)}
        onNotificationPress={onNavigateNotifications}
      />

      <ScrollView
        ref={scrollViewRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContainer,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: Math.max(insets.bottom, 16) + scaleHeight(75),
          },
        ]}
      >
        <Text style={[styles.title, { fontSize: scaleFont(23) }]}>
          {strings.palmReadingTitle}
        </Text>
        <Text style={[styles.subtitle, { fontSize: scaleFont(12.5) }]}>
          {strings.palmReadingSubtitle}
        </Text>

        <PalmStepTracker
          currentStep={currentStep}
          handSide={handSide}
          placeRightPalmText={aiStrings.placeRightPalm}
          strings={strings}
        />

        {/* Left / Right Palm Toggle */}
        {!readingResult && (
          <View style={[styles.handToggleRow, { marginVertical: scaleHeight(8), gap: scaleWidth(10) }]}>
            {(['left', 'right'] as const).map((side) => {
              const active = handSide === side;
              return (
                <TouchableOpacity
                  key={side}
                  activeOpacity={0.85}
                  disabled={isScanning}
                  onPress={() => setHandSide(side)}
                  style={[
                    styles.handToggleBtn,
                    active && styles.handToggleBtnActive,
                    { paddingVertical: scaleHeight(8), borderRadius: scaleWidth(10) },
                  ]}
                >
                  <Ionicons
                    name={side === 'left' ? 'hand-left-outline' : 'hand-right-outline'}
                    size={scaleFont(16)}
                    color={active ? '#FFFFFF' : colors.primary}
                  />
                  <Text
                    numberOfLines={1}
                    style={[
                      styles.handToggleText,
                      active && styles.handToggleTextActive,
                      { fontSize: scaleFont(12.5), marginLeft: scaleWidth(6) },
                    ]}
                  >
                    {side === 'left' ? aiStrings.leftPalm : aiStrings.rightPalm}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* Viewfinder & Scan Controls (when scanning or preparing scan) */}
        {!readingResult && (
          <>
            <PalmViewfinder
              imageUri={selectedImageUri}
              isScanning={isScanning}
              isComplete={scanProgress === 100}
              statusBadge={
                isScanning
                  ? aiStrings.analyzingPalm
                  : scanProgress === 100
                  ? aiStrings.analysisComplete
                  : aiStrings.readyToScan
              }
              onPressCapture={handleCaptureCamera}
              strings={strings}
            />

            <ScanProgressCard
              progress={scanProgress}
              isScanning={isScanning}
              hasResult={Boolean(readingResult)}
              onCaptureCameraPress={handleCaptureCamera}
              onUploadPhotoPress={handleUploadPhoto}
              strings={strings}
              aiStrings={aiStrings}
            />
          </>
        )}

        {/* Full Hastarekha Report View (Step 3) */}
        {readingResult && (
          <View style={{ marginTop: scaleHeight(10) }}>
            {/* Header Summary Banner with Thumbnail */}
            <View style={[styles.resultHeroCard, { padding: scaleWidth(14), borderRadius: scaleWidth(16) }]}>
              <View style={styles.resultHeroRow}>
                {(selectedImageUri || readingResult.imageUrl) ? (
                  <Image
                    source={{ uri: readingResult.imageUrl || selectedImageUri! }}
                    style={[
                      styles.resultThumb,
                      { width: scaleWidth(74), height: scaleWidth(86), borderRadius: scaleWidth(12) },
                    ]}
                    resizeMode="cover"
                  />
                ) : null}
                <View style={{ flex: 1, marginLeft: selectedImageUri || readingResult.imageUrl ? scaleWidth(12) : 0 }}>
                  <View
                    style={[
                      styles.badgePill,
                      {
                        borderRadius: scaleWidth(12),
                        paddingHorizontal: scaleWidth(10),
                        paddingVertical: scaleHeight(3),
                      },
                    ]}
                  >
                    <Text style={[styles.badgePillText, { fontSize: scaleFont(10) }]}>
                      {readingResult.handSide === 'right' ? aiStrings.rightPalm : aiStrings.leftPalm}
                      {readingResult.handType?.element ? ` • ${readingResult.handType.element}` : ''}
                    </Text>
                  </View>
                  <Text style={[styles.resultTitle, { fontSize: scaleFont(17), marginTop: scaleHeight(4) }]}>
                    {aiStrings.overallReading}
                  </Text>
                  {(readingResult.handType?.shape || readingResult.handType?.element) ? (
                    <Text style={[styles.handMetaText, { fontSize: scaleFont(12), marginTop: scaleHeight(2) }]}>
                      {aiStrings.handTypeElement}: {[readingResult.handType?.shape, readingResult.handType?.element].filter(Boolean).join(' • ')}
                    </Text>
                  ) : null}
                  {(readingResult.fingers?.generalLength || readingResult.fingers?.spacing) ? (
                    <Text style={[styles.handMetaText, { fontSize: scaleFont(11.5), marginTop: scaleHeight(2) }]}>
                      {aiStrings.fingersHeading}: {[readingResult.fingers?.generalLength, readingResult.fingers?.spacing].filter(Boolean).join(' • ')}
                    </Text>
                  ) : null}
                </View>
              </View>

              {!!readingResult.summary?.overall && (
                <Text style={[styles.overallBody, { fontSize: scaleFont(13.5), lineHeight: scaleFont(20), marginTop: scaleHeight(12) }]}>
                  {readingResult.summary.overall}
                </Text>
              )}
            </View>

            {/* Major Lines */}
            {(() => {
              const lineEntries = [
                { label: strings.heartLine, icon: 'heart', text: formatLineMeta(readingResult.majorLines?.heartLine) },
                { label: strings.headLine, icon: 'bulb', text: formatLineMeta(readingResult.majorLines?.headLine) },
                { label: strings.lifeLine, icon: 'leaf', text: formatLineMeta(readingResult.majorLines?.lifeLine) },
                { label: aiStrings.fateLine, icon: 'compass', text: formatLineMeta(readingResult.majorLines?.fateLine) },
              ].filter((item) => Boolean(item.text));

              if (lineEntries.length === 0) return null;

              return (
                <>
                  <Text style={[styles.sectionHeader, { fontSize: scaleFont(16), marginTop: scaleHeight(16), marginBottom: scaleHeight(8) }]}>
                    {aiStrings.majorLinesHeading}
                  </Text>
                  <View style={[styles.linesGrid, { gap: scaleHeight(10) }]}>
                    {lineEntries.map((item) => (
                      <View key={item.label} style={[styles.lineCard, { borderRadius: scaleWidth(12), padding: scaleWidth(12) }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(4) }}>
                          <Ionicons name={item.icon as any} size={scaleFont(16)} color={colors.primary} />
                          <Text style={[styles.lineCardTitle, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(6) }]}>
                            {item.label}
                          </Text>
                        </View>
                        <Text style={[styles.lineCardBody, { fontSize: scaleFont(12.5), lineHeight: scaleFont(18) }]}>
                          {item.text}
                        </Text>
                      </View>
                    ))}
                  </View>
                </>
              );
            })()}

            {/* Planetary Mounts */}
            {readingResult.mounts && Object.keys(readingResult.mounts).length > 0 && (
              <>
                <Text style={[styles.sectionHeader, { fontSize: scaleFont(16), marginTop: scaleHeight(16), marginBottom: scaleHeight(8) }]}>
                  {aiStrings.planetaryMounts}
                </Text>
                <View style={[styles.mountsWrap, { rowGap: scaleHeight(8) }]}>
                  {Object.entries(readingResult.mounts)
                    .filter(([k]) => !['status', 'msg', 'message', 'palm_id'].includes(k))
                    .map(([mountName, mountVal]: [string, any]) => {
                    const detail =
                      typeof mountVal === 'string'
                        ? mountVal
                        : mountVal?.prominence || mountVal?.status || formatLineMeta(mountVal) || '—';
                    return (
                      <View
                        key={mountName}
                        style={[styles.mountChip, { borderRadius: scaleWidth(12), padding: scaleWidth(10) }]}
                      >
                        <Text style={[styles.mountName, { fontSize: scaleFont(12) }]}>
                          {mountName.toUpperCase()}
                        </Text>
                        <Text numberOfLines={3} style={[styles.mountStatus, { fontSize: scaleFont(11.5), marginTop: scaleHeight(3) }]}>
                          {detail}
                        </Text>
                      </View>
                    );
                  })}
                </View>
              </>
            )}

            {/* Minor Lines */}
            {readingResult.minorLines &&
              Object.entries(readingResult.minorLines).some(([, v]) => Boolean(formatLineMeta(v))) && (
                <>
                  <Text style={[styles.sectionHeader, { fontSize: scaleFont(16), marginTop: scaleHeight(16), marginBottom: scaleHeight(8) }]}>
                    {aiStrings.minorLinesHeading}
                  </Text>
                  <View style={[styles.linesGrid, { gap: scaleHeight(8) }]}>
                    {Object.entries(readingResult.minorLines)
                      .filter(([k]) => !['status', 'msg', 'message', 'palm_id'].includes(k))
                      .map(([minorKey, minorVal]) => {
                      const minorText = formatLineMeta(minorVal);
                      if (!minorText) return null;
                      return (
                        <View key={minorKey} style={[styles.lineCard, { borderRadius: scaleWidth(12), padding: scaleWidth(12) }]}>
                          <Text style={[styles.lineCardTitle, { fontSize: scaleFont(13), textTransform: 'capitalize' }]}>
                            {minorKey.replace(/_/g, ' ').replace(/([A-Z])/g, ' $1').trim()}
                          </Text>
                          <Text style={[styles.lineCardBody, { fontSize: scaleFont(12), marginTop: scaleHeight(3) }]}>
                            {minorText}
                          </Text>
                        </View>
                      );
                    })}
                  </View>
                </>
              )}

            {/* Category Life Insights */}
            {categoryItems.length > 0 && (
              <>
                <Text style={[styles.sectionHeader, { fontSize: scaleFont(16), marginTop: scaleHeight(16), marginBottom: scaleHeight(8) }]}>
                  {aiStrings.lifeInsights}
                </Text>
                {categoryItems.map((cat) => (
                  <View key={cat.key} style={[styles.insightCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginBottom: scaleHeight(10) }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(6) }}>
                      <View
                        style={[
                          styles.insightIconCircle,
                          {
                            width: scaleWidth(28),
                            height: scaleWidth(28),
                            borderRadius: scaleWidth(14),
                          },
                        ]}
                      >
                        <Ionicons name={cat.icon as any} size={scaleFont(15)} color={colors.primary} />
                      </View>
                      <Text style={[styles.insightTitle, { fontSize: scaleFont(14.5), marginLeft: scaleWidth(8), flex: 1 }]}>
                        {cat.label}
                      </Text>
                    </View>
                    <Text style={[styles.insightBody, { fontSize: scaleFont(13), lineHeight: scaleFont(19.5) }]}>
                      {cat.text}
                    </Text>
                  </View>
                ))}
              </>
            )}

            {/* Scan Another Palm Button */}
            <TouchableOpacity
              activeOpacity={0.88}
              onPress={() => {
                setReadingResult(null);
                setSelectedImageUri(null);
                setScanProgress(0);
                setTimeout(() => scrollViewRef.current?.scrollTo({ y: 0, animated: true }), 80);
              }}
              style={[styles.rescanBtn, { height: scaleHeight(46), borderRadius: scaleWidth(23), marginTop: scaleHeight(10) }]}
            >
              <Ionicons name="refresh" size={scaleFont(17)} color="#FFFFFF" style={{ marginRight: scaleWidth(8) }} />
              <Text style={[styles.rescanBtnText, { fontSize: scaleFont(14) }]}>
                {aiStrings.scanAnotherPalm}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Past Palm Readings History */}
        {isLoadingHistory ? (
          <View style={{ marginTop: scaleHeight(22) }}>
            <Skeleton width="52%" height={scaleHeight(16)} borderRadius={4} />
            <View style={{ marginTop: scaleHeight(10), gap: scaleHeight(8) }}>
              <Skeleton width="100%" height={scaleHeight(64)} borderRadius={scaleWidth(12)} />
              <Skeleton width="100%" height={scaleHeight(64)} borderRadius={scaleWidth(12)} />
            </View>
          </View>
        ) : pastReadings.length > 0 ? (
          <View style={{ marginTop: scaleHeight(22) }}>
            <Text style={[styles.sectionHeader, styles.historyHeaderText, { fontSize: scaleFont(15.5), marginBottom: scaleHeight(8) }]}>
              {aiStrings.pastPalmReadings} ({pastReadings.length})
            </Text>
            {pastReadings.slice(0, 5).map((item) => (
              <TouchableOpacity
                key={item._id}
                activeOpacity={0.82}
                onPress={() => {
                  setHandSide(item.handSide === 'right' ? 'right' : 'left');
                  setReadingResult(item);
                  setSelectedImageUri(item.imageUrl || null);
                  setScanProgress(100);
                  setTimeout(() => scrollViewRef.current?.scrollTo({ y: 0, animated: true }), 100);
                }}
                style={[styles.historyCard, { borderRadius: scaleWidth(12), padding: scaleWidth(12), marginBottom: scaleHeight(8) }]}
              >
                <View
                  style={[
                    styles.historyIconBox,
                    {
                      width: scaleWidth(44),
                      height: scaleWidth(44),
                      borderRadius: scaleWidth(10),
                    },
                  ]}
                >
                  {item.imageUrl ? (
                    <Image source={{ uri: item.imageUrl }} style={styles.historyThumb} />
                  ) : (
                    <Ionicons name="hand-left" size={scaleFont(18)} color={colors.primary} />
                  )}
                </View>
                <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
                  <Text style={[styles.historyTitle, { fontSize: scaleFont(13.5) }]}>
                    {item.handSide === 'right' ? aiStrings.rightPalm : aiStrings.leftPalm}
                    {item.handType?.element ? ` • ${item.handType.element}` : ''}
                  </Text>
                  <Text numberOfLines={1} style={[styles.historySub, { fontSize: scaleFont(11.5) }]}>
                    {item.summary?.overall || aiStrings.viewFullReport}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={scaleFont(18)} color="#94A3B8" />
              </TouchableOpacity>
            ))}
          </View>
        ) : null}
      </ScrollView>

      <BottomNavBar
        activeTab="home"
        onTabPress={handleTabPress}
        bottomInset={insets.bottom}
      />

      {/* Branded Error / Permission Modal */}
      <DivineConfirmModal
        visible={feedbackModal.visible}
        onClose={() => setFeedbackModal((p) => ({ ...p, visible: false }))}
        onConfirm={() => setFeedbackModal((p) => ({ ...p, visible: false }))}
        title={feedbackModal.title}
        message={feedbackModal.message}
        singleButton
        confirmText={aiStrings.tryAgain}
        iconName="hand-left-outline"
        iconColor="#B45309"
        iconBg="#FEF3C7"
        badgeText="HASTAREKHA VISION"
      />

      {/* Vedic Palm Reading Explanation Modal */}
      <PageExplanationModal
        visible={showHelpModal}
        onClose={() => setShowHelpModal(false)}
        kicker="HASTAREKHA SHASTRA"
        title="About Vedic Palmistry"
        subtitle="Ancient Indian palm wisdom decoded by AI"
        description="Hastarekha Shastra examines the lines, mounts, and signs on your palm to decode natural strengths, emotional tendencies, vitality, and life patterns."
        points={[
          {
            icon: 'heart-outline',
            title: 'Heart Line (Hriday Rekha)',
            description: 'Reflects emotional equilibrium, relationships, empathy, and your emotional heart.',
          },
          {
            icon: 'bulb-outline',
            title: 'Head Line (Mastishk Rekha)',
            description: 'Indicates wisdom, intellectual appetite, decision making, and clarity of mind.',
          },
          {
            icon: 'shield-checkmark-outline',
            title: 'Life Line (Jeevan Rekha)',
            description: 'Represents vitality, core energy reserves, overall health, and stability.',
          },
          {
            icon: 'camera-outline',
            title: 'Scanning Best Practices',
            description: 'Ensure well-lit environment, keep your open palm flat with all five fingers clearly visible.',
          },
        ]}
        buttonText="Understand & Continue"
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
  handToggleRow: {
    flexDirection: 'row',
    gap: 10,
  },
  handToggleBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DDD0',
  },
  handToggleBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  handToggleText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
  handToggleTextActive: {
    color: '#FFFFFF',
  },
  resultHeroCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.2,
    borderColor: '#E8DEC9',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  resultHeroRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  resultThumb: {
    borderWidth: 1.5,
    borderColor: '#D99426',
    backgroundColor: '#1C1917',
  },
  badgePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF7E6',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  badgePillText: {
    fontFamily: typography.sansBold,
    color: '#B45309',
    fontWeight: '700',
  },
  resultTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
  },
  handMetaText: {
    fontFamily: typography.sansMedium,
    color: '#57534E',
    textTransform: 'capitalize',
  },
  overallBody: {
    fontFamily: typography.sansRegular,
    color: '#292524',
  },
  sectionHeader: {
    fontFamily: typography.serifBold,
    color: colors.primary,
  },
  historyHeaderText: {
    fontVariant: ['tabular-nums'],
  },
  linesGrid: {},
  lineCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDE4D3',
  },
  lineCardTitle: {
    fontFamily: typography.sansBold,
    color: '#1C1917',
    fontWeight: '700',
  },
  lineCardBody: {
    fontFamily: typography.sansRegular,
    color: '#57534E',
  },
  mountsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  mountChip: {
    width: '48.5%',
    backgroundColor: '#FFFBF2',
    borderWidth: 1,
    borderColor: '#EFE3C3',
    alignItems: 'center',
  },
  mountName: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
  mountStatus: {
    fontFamily: typography.sansMedium,
    color: '#57534E',
    textAlign: 'center',
    textTransform: 'capitalize',
  },
  insightCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
  },
  insightIconCircle: {
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  insightTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1917',
  },
  insightBody: {
    fontFamily: typography.sansRegular,
    color: '#44403C',
  },
  rescanBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  rescanBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  historyCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE7DA',
  },
  historyIconBox: {
    backgroundColor: '#FFF8ED',
    borderWidth: 1,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  historyThumb: {
    width: '100%',
    height: '100%',
  },
  historyTitle: {
    fontFamily: typography.sansBold,
    color: '#1C1917',
    fontWeight: '700',
  },
  historySub: {
    fontFamily: typography.sansRegular,
    color: '#78716C',
    marginTop: 2,
  },
});
