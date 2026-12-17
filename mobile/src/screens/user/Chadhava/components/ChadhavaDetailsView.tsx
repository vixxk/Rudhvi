import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Linking,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { PujaModuleGlobalSettings } from '../../../../types/pujaBooking';
import {
  ChadhavaDetailData,
  ChadhavaItemCartHandler,
  ChadhavaSelectedCartItem,
} from '../types';
import {
  resolvePujaImageSource,
  RitualImage,
  useAutoSlideCarousel,
} from '../../PujaBooking/components/PujaDetailsView';
import RichTextRenderer, { stripRichText } from '../../common/RichTextRenderer';
import { PastExperienceVideoSlider } from '../../common/PastExperienceVideoSlider';
import { preloadVideosInBackground } from '../../../../utils/videoCache';
import { ChadhavaDetailsSkeleton } from '../../common/Skeleton';
import { DevoteeTestimonialsSection } from '../../common/DevoteeTestimonialsSection';
import { calculateCountdown, PujaCountdown } from '../../../../utils/pujaDateUtils';
import { typography } from '../../../../theme/typography';
import { colors } from '../../../../theme/colors';
import { ChadhavaOfferingSelectorSection } from './ChadhavaOfferingsView';

type DetailSectionKey =
  | 'overview'
  | 'offerings'
  | 'process'
  | 'videos'
  | 'benefits'
  | 'temple'
  | 'reviews'
  | 'faq';

interface ChadhavaDetailsViewProps {
  strings: PujaTranslationDictionary;
  currentLanguage?: string;
  chadhava: ChadhavaDetailData | null;
  globalSettings?: PujaModuleGlobalSettings | null;
  selectedItems: ChadhavaSelectedCartItem[];
  onUpdateOfferingItem: ChadhavaItemCartHandler;
  onContinueToSankalp: () => void;
  scrollToOfferingsSignal?: number;
  isLoading?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
}

function formatDateTimeHuman(raw?: string): string {
  if (!raw || !String(raw).trim()) return '';
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return String(raw).trim();
  return d.toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export const ChadhavaDetailsView: React.FC<ChadhavaDetailsViewProps> = ({
  strings,
  currentLanguage = 'English',
  chadhava,
  globalSettings: propSettings,
  selectedItems,
  onUpdateOfferingItem,
  onContinueToSankalp,
  scrollToOfferingsSignal = 0,
  isLoading = false,
  refreshing = false,
  onRefresh,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding, contentWidth } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const bodyOffsetYRef = useRef<number>(0);
  const sectionOffsetsRef = useRef<Partial<Record<DetailSectionKey, number>>>({});
  const pendingScrollKeyRef = useRef<DetailSectionKey | null>(null);

  const [expandedFaqIds, setExpandedFaqIds] = useState<Record<string, boolean>>({});
  const [measuredSlideWidth, setMeasuredSlideWidth] = useState<number>(0);
  const [activeTab, setActiveTab] = useState<DetailSectionKey>('overview');

  const carouselImages = useMemo(
    () =>
      chadhava
        ? Array.isArray(chadhava.images) && chadhava.images.length > 0
          ? chadhava.images.filter((i: any) => Boolean(resolvePujaImageSource(i)))
          : chadhava.cover && resolvePujaImageSource(chadhava.cover)
          ? [chadhava.cover]
          : chadhava.image && resolvePujaImageSource(chadhava.image)
          ? [chadhava.image]
          : []
        : [],
    [chadhava]
  );

  const slideWidth = measuredSlideWidth > 0 ? measuredSlideWidth : contentWidth;
  const {
    carouselRef,
    carouselIndex,
    handleScrollBeginDrag,
    handleMomentumScrollEnd,
  } = useAutoSlideCarousel(
    carouselImages.length,
    slideWidth,
    3000,
    String(chadhava?.pujaId || chadhava?.id || '')
  );

  const rawDeadline = chadhava?.bookingDeadline?.trim() || '';
  const deadlineDate = useMemo(() => {
    if (!rawDeadline) return null;
    const parsed = new Date(rawDeadline);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, [rawDeadline]);

  const [countdown, setCountdown] = useState<PujaCountdown>(() =>
    deadlineDate
      ? calculateCountdown(deadlineDate)
      : { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: Boolean(chadhava?.isBookingClosed) }
  );

  useEffect(() => {
    if (!deadlineDate) {
      setCountdown({
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        isExpired: Boolean(chadhava?.isBookingClosed),
      });
      return;
    }
    const tick = () =>
      setCountdown((prev) => {
        const next = calculateCountdown(deadlineDate);
        if (
          prev.days === next.days &&
          prev.hours === next.hours &&
          prev.minutes === next.minutes &&
          prev.isExpired === next.isExpired
        ) {
          return prev;
        }
        return next;
      });
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [deadlineDate, chadhava?.isBookingClosed]);

  const settings = chadhava?.globalSettings || propSettings;
  const pastVideos = useMemo(
    () => settings?.detailsPage?.pastVideos || [],
    [settings?.detailsPage?.pastVideos]
  );

  useEffect(() => {
    if (pastVideos.length > 0) {
      preloadVideosInBackground(
        pastVideos.map((v) => v.videoUrl),
        2
      );
    }
  }, [pastVideos]);

  const pendingScrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const programmaticScrollRef = useRef<{ targetY: number; until: number } | null>(null);
  const lastHandledScrollSignalRef = useRef<number>(0);

  const clearPendingScrollTimer = useCallback(() => {
    if (pendingScrollTimerRef.current) {
      clearTimeout(pendingScrollTimerRef.current);
      pendingScrollTimerRef.current = null;
    }
  }, []);

  const handleUserScrollStart = useCallback(() => {
    pendingScrollKeyRef.current = null;
    clearPendingScrollTimer();
    programmaticScrollRef.current = null;
  }, [clearPendingScrollTimer]);

  useEffect(() => {
    return () => {
      clearPendingScrollTimer();
    };
  }, [clearPendingScrollTimer]);

  const scrollToSection = useCallback(
    (key: DetailSectionKey) => {
      clearPendingScrollTimer();
      setActiveTab(key);
      const relY = sectionOffsetsRef.current[key];
      if (typeof relY === 'number' && scrollViewRef.current) {
        const targetY = Math.max(0, bodyOffsetYRef.current + relY - scaleHeight(8));
        pendingScrollKeyRef.current = null;
        programmaticScrollRef.current = { targetY, until: Date.now() + 750 };
        scrollViewRef.current.scrollTo({ y: targetY, animated: true });
      } else {
        pendingScrollKeyRef.current = key;
      }
    },
    [clearPendingScrollTimer, scaleHeight]
  );

  const flushPendingScroll = useCallback(() => {
    const pending = pendingScrollKeyRef.current;
    if (!pending) return;
    const relY = sectionOffsetsRef.current[pending];
    if (typeof relY !== 'number' || bodyOffsetYRef.current <= 0 || !scrollViewRef.current) {
      return;
    }
    clearPendingScrollTimer();
    pendingScrollTimerRef.current = setTimeout(() => {
      pendingScrollTimerRef.current = null;
      const activeKey = pendingScrollKeyRef.current;
      if (!activeKey || !scrollViewRef.current || bodyOffsetYRef.current <= 0) return;
      const settledRelY = sectionOffsetsRef.current[activeKey];
      if (typeof settledRelY !== 'number') return;
      const targetY = Math.max(0, bodyOffsetYRef.current + settledRelY - scaleHeight(8));
      pendingScrollKeyRef.current = null;
      programmaticScrollRef.current = { targetY, until: Date.now() + 750 };
      requestAnimationFrame(() => {
        scrollViewRef.current?.scrollTo({ y: targetY, animated: true });
      });
    }, 80);
  }, [clearPendingScrollTimer, scaleHeight]);

  useEffect(() => {
    if (scrollToOfferingsSignal > 0 && scrollToOfferingsSignal !== lastHandledScrollSignalRef.current) {
      lastHandledScrollSignalRef.current = scrollToOfferingsSignal;
      setActiveTab('offerings');
      pendingScrollKeyRef.current = 'offerings';
      flushPendingScroll();
    } else if (scrollToOfferingsSignal === 0) {
      lastHandledScrollSignalRef.current = 0;
      pendingScrollKeyRef.current = null;
      clearPendingScrollTimer();
    }
  }, [clearPendingScrollTimer, flushPendingScroll, scrollToOfferingsSignal]);

  const recordSectionOffset = (key: DetailSectionKey, y: number) => {
    sectionOffsetsRef.current[key] = y;
    flushPendingScroll();
  };

  if (isLoading || !chadhava || !chadhava.title) {
    return <ChadhavaDetailsSkeleton />;
  }

  const isClosed = Boolean(chadhava.isBookingClosed || (deadlineDate && countdown.isExpired));
  const hasSubscriptionPkg = Boolean(chadhava.subscriptionEnabled);
  const lowestSubPrice =
    chadhava.subscriptionEnabled && Number(chadhava.subscriptionPrice) > 0
      ? Number(chadhava.subscriptionPrice)
      : null;

  const totalSelectedCount = selectedItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalSelectedAmount = selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const slideHeight = Math.round(Math.min(scaleHeight(240), contentWidth * 0.62));
  const combinedTempleLoc = [chadhava.templeName?.trim(), chadhava.location?.trim()]
    .filter(Boolean)
    .join(' • ');
  const offeringDateDisplay = formatDateTimeHuman(chadhava.pujaDate);
  const bookingEndsDisplay = formatDateTimeHuman(rawDeadline);

  const aboutHtml = chadhava.description || chadhava.subtitle || '';
  const inclusionsHtml = (chadhava.inclusions || '').trim();
  const promiseSteps = settings?.detailsPage?.promiseSteps || [];
  const processSteps = Array.isArray(settings?.listPage?.steps) ? settings.listPage.steps : [];
  const testimonials = settings?.detailsPage?.testimonials || [];
  const faqs = settings?.detailsPage?.faqs || [];
  const benefitsList = Array.isArray(chadhava.benefits) ? chadhava.benefits.filter(Boolean) : [];
  const hasOverviewContent = Boolean(
    stripRichText(aboutHtml) || stripRichText(inclusionsHtml) || promiseSteps.length > 0
  );
  const hasTempleDetails = Boolean(
    chadhava.templeDeity?.trim() ||
      chadhava.templeName?.trim() ||
      chadhava.location?.trim() ||
      chadhava.templeImage?.trim() ||
      stripRichText(chadhava.aboutTemple)
  );
  const whatsappNumber = (chadhava.supportWhatsApp || settings?.defaultSupportWhatsApp || '').trim();

  const sectionTabs: Array<{ key: DetailSectionKey; label: string }> = [
    ...(hasOverviewContent ? [{ key: 'overview' as const, label: revStrings.tabOverviewLabel }] : []),
    { key: 'offerings', label: revStrings.tabChooseChadhavaLabel },
    ...(processSteps.length > 0 ? [{ key: 'process' as const, label: revStrings.tabProcessLabel }] : []),
    ...(pastVideos.length > 0 ? [{ key: 'videos' as const, label: revStrings.tabVideosLabel }] : []),
    ...(benefitsList.length > 0 ? [{ key: 'benefits' as const, label: revStrings.tabBenefitsLabel }] : []),
    ...(hasTempleDetails ? [{ key: 'temple' as const, label: revStrings.tabTempleLabel }] : []),
    ...(testimonials.length > 0 ? [{ key: 'reviews' as const, label: revStrings.tabReviewsLabel }] : []),
    ...(faqs.length > 0 ? [{ key: 'faq' as const, label: revStrings.tabFaqLabel }] : []),
  ];

  const handleMainScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const currentOffsetY = e.nativeEvent.contentOffset.y;
    const prog = programmaticScrollRef.current;
    if (prog) {
      if (Date.now() < prog.until) {
        if (Math.abs(currentOffsetY - prog.targetY) <= scaleHeight(12)) {
          programmaticScrollRef.current = null;
        }
        return;
      }
      programmaticScrollRef.current = null;
    }

    const scrollY = currentOffsetY + scaleHeight(100);
    let matched: DetailSectionKey = sectionTabs[0]?.key || 'offerings';
    for (const tab of sectionTabs) {
      const relY = sectionOffsetsRef.current[tab.key];
      if (typeof relY === 'number' && bodyOffsetYRef.current + relY <= scrollY) {
        matched = tab.key;
      }
    }
    if (matched !== activeTab) {
      setActiveTab(matched);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        ref={scrollViewRef}
        onScroll={handleMainScroll}
        onScrollBeginDrag={handleUserScrollStart}
        scrollEventThrottle={80}
        contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) + scaleHeight(92) }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          ) : undefined
        }
      >
        {/* 1. Image Carousel (Auto-sliding & Swipeable) */}
        <View style={{ paddingHorizontal: horizontalPadding, paddingTop: scaleHeight(10) }}>
          <View style={[styles.carouselShell, { borderRadius: scaleWidth(18), height: slideHeight }]}>
            <View
              style={{ width: '100%', height: '100%' }}
              onLayout={(e) => {
                const w = e.nativeEvent.layout.width;
                if (w > 0 && Math.abs(w - measuredSlideWidth) > 0.5) {
                  setMeasuredSlideWidth(w);
                }
              }}
            >
              {carouselImages.length === 0 ? (
                <View style={{ width: slideWidth, height: slideHeight, backgroundColor: '#F3EFE6', alignItems: 'center', justifyContent: 'center' }}>
                  <Ionicons name="image-outline" size={scaleFont(40)} color="#B8A99A" />
                </View>
              ) : (
                <ScrollView
                  ref={carouselRef}
                  horizontal
                  pagingEnabled
                  decelerationRate="fast"
                  snapToInterval={slideWidth}
                  snapToAlignment="start"
                  disableIntervalMomentum
                  showsHorizontalScrollIndicator={false}
                  onScrollBeginDrag={handleScrollBeginDrag}
                  onMomentumScrollEnd={handleMomentumScrollEnd}
                  style={{ width: slideWidth, height: slideHeight }}
                >
                  {carouselImages.map((imgItem, idx) => (
                    <View
                      key={idx}
                      style={{
                        width: slideWidth,
                        height: slideHeight,
                        overflow: 'hidden',
                      }}
                    >
                      <RitualImage
                        source={imgItem}
                        style={{ width: '100%', height: '100%' }}
                        resizeMode="stretch"
                      />
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>

            {chadhava.category ? (
              <View style={styles.deityTopTag}>
                <Ionicons name="sparkles" size={scaleFont(11)} color="#FEF3C7" />
                <Text style={[styles.deityTopTagText, { fontSize: scaleFont(10.5) }]}>
                  {chadhava.category}
                </Text>
              </View>
            ) : null}

            {carouselImages.length > 1 && (
              <View style={styles.dotsOverlay}>
                {carouselImages.map((_, idx) => (
                  <View
                    key={idx}
                    style={[
                      styles.dot,
                      carouselIndex === idx ? styles.dotActive : styles.dotInactive,
                    ]}
                  />
                ))}
              </View>
            )}
          </View>
        </View>

        <View style={{ paddingHorizontal: horizontalPadding, paddingTop: scaleHeight(14) }}>
          {/* Hero Summary Card Inspired by Rudhvi Chadhava Page */}
          <View
            style={[
              styles.heroSummaryCard,
              { borderRadius: scaleWidth(16), padding: scaleWidth(14) },
            ]}
          >
            <Text style={[styles.title, { fontSize: scaleFont(22), lineHeight: scaleFont(28) }]}>
              {chadhava.title}
            </Text>
            {!!chadhava.shortDescription?.trim() && (
              <Text style={[styles.shortDesc, { fontSize: scaleFont(13), marginTop: scaleHeight(4) }]}>
                {chadhava.shortDescription}
              </Text>
            )}

            {(chadhava.templeName?.trim() || chadhava.location?.trim()) && (
              <View style={[styles.templePillRow, { marginTop: scaleHeight(9) }]}>
                <Ionicons name="location" size={scaleFont(13)} color="#800000" />
                <Text style={[styles.templePillText, { fontSize: scaleFont(11.5) }]}>
                  {combinedTempleLoc}
                </Text>
              </View>
            )}

            {(offeringDateDisplay || bookingEndsDisplay) && (
              <View style={[styles.scheduleCard, { borderRadius: scaleWidth(12), padding: scaleWidth(10), marginTop: scaleHeight(10) }]}>
                {!!offeringDateDisplay && (
                  <View style={styles.scheduleItem}>
                    <Ionicons name="calendar-outline" size={scaleFont(14)} color="#800000" />
                    <Text style={[styles.scheduleText, { fontSize: scaleFont(11.5) }]}>
                      {offeringDateDisplay}
                    </Text>
                  </View>
                )}
                {!!bookingEndsDisplay && (
                  <View style={[styles.scheduleItem, offeringDateDisplay ? { marginTop: scaleHeight(5) } : undefined]}>
                    <Ionicons name="time-outline" size={scaleFont(14)} color={isClosed ? '#DC2626' : '#B45309'} />
                    <Text style={[styles.scheduleText, { fontSize: scaleFont(11.5) }]}>
                      {isClosed
                        ? revStrings.bookingClosed
                        : `Closes in ${countdown.days}d ${countdown.hours}h ${countdown.minutes}m (${bookingEndsDisplay})`}
                    </Text>
                  </View>
                )}
              </View>
            )}

            {hasSubscriptionPkg && (
              <View style={[styles.highlightsBox, { borderRadius: scaleWidth(12), padding: scaleWidth(10), marginTop: scaleHeight(10) }]}>
                <View style={styles.highlightRow}>
                  <Ionicons name="repeat-outline" size={scaleFont(15)} color="#800000" />
                  <Text style={[styles.highlightText, { fontSize: scaleFont(11.8), color: '#800000' }]}>
                    {lowestSubPrice
                      ? `${revStrings.firstChadhavaPrefix} ₹${lowestSubPrice} • ${revStrings.cancelAnytime}`
                      : revStrings.cancelAnytime}
                  </Text>
                </View>
              </View>
            )}

            <TouchableOpacity
              activeOpacity={0.88}
              disabled={isClosed}
              onPress={() => scrollToSection('offerings')}
              style={[
                styles.heroOfferBtn,
                isClosed && { backgroundColor: '#9CA3AF' },
                { height: scaleHeight(42), borderRadius: scaleWidth(12), marginTop: scaleHeight(12) },
              ]}
            >
              <Text style={[styles.heroOfferBtnText, { fontSize: scaleFont(14) }]}>
                {isClosed ? revStrings.bookingClosed : `${revStrings.offerNowBtn} →`}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Horizontal Section Jump Tabs Inspired by Rudhvi Deep Daan Page */}
        {sectionTabs.length > 0 && (
          <View style={[styles.jumpTabsWrap, { marginTop: scaleHeight(14) }]}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{
                paddingHorizontal: horizontalPadding,
                gap: scaleWidth(14),
              }}
            >
              {sectionTabs.map((tab) => {
                const isSelected = activeTab === tab.key;
                return (
                  <TouchableOpacity
                    key={tab.key}
                    onPress={() => scrollToSection(tab.key)}
                    activeOpacity={0.75}
                    style={[
                      styles.jumpTabBtn,
                      isSelected && styles.jumpTabBtnActive,
                      { paddingVertical: scaleHeight(9) },
                    ]}
                  >
                    <Text
                      style={[
                        styles.jumpTabText,
                        isSelected && styles.jumpTabTextActive,
                        { fontSize: scaleFont(12.5) },
                      ]}
                    >
                      {tab.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* Body Sections (Anchored for Jump Tabs & Direct Scrolling) */}
        <View
          onLayout={(e) => {
            bodyOffsetYRef.current = e.nativeEvent.layout.y;
            flushPendingScroll();
          }}
          style={{ paddingHorizontal: horizontalPadding }}
        >
          {/* 1. Overview Section */}
          {hasOverviewContent && (
            <View
              onLayout={(e) => recordSectionOffset('overview', e.nativeEvent.layout.y)}
              style={{ paddingTop: scaleHeight(14) }}
            >
              {!!stripRichText(aboutHtml) && (
                <View style={[styles.sectionCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14) }]}>
                  <Text style={[styles.sectionEyebrow, { fontSize: scaleFont(10), marginBottom: scaleHeight(2) }]}>
                    {revStrings.aboutThisChadhavaOverline}
                  </Text>
                  <Text style={[styles.sectionHeading, { fontSize: scaleFont(17), marginBottom: scaleHeight(6) }]}>
                    {revStrings.overviewHeading}
                  </Text>
                  <RichTextRenderer content={aboutHtml} baseFontSize={scaleFont(13)} />
                </View>
              )}

              {!!stripRichText(inclusionsHtml) && (
                <View style={[styles.sectionCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginTop: scaleHeight(12) }]}>
                  <Text style={[styles.sectionHeading, { fontSize: scaleFont(16), marginBottom: scaleHeight(6) }]}>
                    {revStrings.inclusionsTitle}
                  </Text>
                  <RichTextRenderer content={inclusionsHtml} baseFontSize={scaleFont(13)} />
                </View>
              )}

              {promiseSteps.length > 0 && (
                <View style={[styles.sectionCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginTop: scaleHeight(12), backgroundColor: '#FAF5EA', borderColor: '#E8DCB8' }]}>
                  <Text style={[styles.sectionHeading, { fontSize: scaleFont(16), marginBottom: scaleHeight(8) }]}>
                    {revStrings.promiseTitle}
                  </Text>
                  {promiseSteps.map((step, idx) => (
                    <View key={step.id || idx} style={[styles.promiseItem, idx > 0 && { marginTop: scaleHeight(8) }]}>
                      <Ionicons name={(step.icon as any) || 'shield-checkmark-outline'} size={scaleFont(17)} color="#8B0D18" />
                      <View style={{ flex: 1, marginLeft: scaleWidth(8) }}>
                        <Text style={{ fontWeight: '700', color: '#1F2937', fontSize: scaleFont(12.5) }}>{step.title}</Text>
                        {!!step.description && (
                          <Text style={{ color: '#5A4A3A', fontSize: scaleFont(11.5), marginTop: 1 }}>{step.description}</Text>
                        )}
                      </View>
                    </View>
                  ))}
                </View>
              )}
            </View>
          )}

          {/* 2. Choose Your Chadhava Offering + Summary (Unified Directly Inside Details Page) */}
          <View onLayout={(e) => recordSectionOffset('offerings', e.nativeEvent.layout.y)}>
            <ChadhavaOfferingSelectorSection
              currentLanguage={currentLanguage}
              chadhava={{ ...chadhava, isBookingClosed: isClosed }}
              descriptionHtml={chadhava.shortDescription || chadhava.subtitle}
              selectedItems={selectedItems}
              onUpdateItem={onUpdateOfferingItem}
            />
          </View>

          {/* 3. How Your Chadhava Works (Global Admin-Configured Journey Steps) */}
          {processSteps.length > 0 && (
            <View
              onLayout={(e) => recordSectionOffset('process', e.nativeEvent.layout.y)}
              style={{ marginTop: scaleHeight(22) }}
            >
              <View style={{ alignItems: 'center', marginBottom: scaleHeight(12) }}>
                <Text style={[styles.sectionEyebrow, { fontSize: scaleFont(10) }]}>
                  {revStrings.yourChadhavaJourneyOverline}
                </Text>
                <Text style={[styles.sectionHeading, { fontSize: scaleFont(18), textAlign: 'center', marginTop: scaleHeight(2) }]}>
                  {revStrings.howYourChadhavaWorksTitle}
                </Text>
              </View>
              <View style={[styles.sectionCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14), gap: scaleHeight(10) }]}>
                {processSteps.map((step, idx) => (
                  <View key={step.id || idx} style={styles.processRow}>
                    <View
                      style={[
                        styles.processIconCircle,
                        { width: scaleWidth(34), height: scaleWidth(34), borderRadius: scaleWidth(17) },
                      ]}
                    >
                      <Ionicons name={(step.icon as any) || 'sparkles-outline'} size={scaleFont(16)} color="#800000" />
                    </View>
                    <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
                      <Text style={{ fontWeight: '700', color: '#1F2937', fontSize: scaleFont(13) }}>
                        {step.title}
                      </Text>
                      {!!step.description && (
                        <Text style={{ color: '#5A4A3A', fontSize: scaleFont(11.8), marginTop: scaleHeight(2), lineHeight: scaleFont(16.5) }}>
                          {step.description}
                        </Text>
                      )}
                    </View>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* 4. Past Experience Videos */}
          {pastVideos.length > 0 && (
            <View onLayout={(e) => recordSectionOffset('videos', e.nativeEvent.layout.y)}>
              <PastExperienceVideoSlider
                title={revStrings.pastExperienceTitle}
                videos={pastVideos}
                currentLanguage={currentLanguage}
                variant="chadhava"
              />
            </View>
          )}

          {/* 5. Key Blessings / Benefits */}
          {benefitsList.length > 0 && (
            <View
              onLayout={(e) => recordSectionOffset('benefits', e.nativeEvent.layout.y)}
              style={[styles.sectionCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginTop: scaleHeight(14) }]}
            >
              <Text style={[styles.sectionHeading, { fontSize: scaleFont(16), marginBottom: scaleHeight(8) }]}>
                {revStrings.benefitsTitle}
              </Text>
              {benefitsList.map((benefit, idx) => (
                <View key={idx} style={styles.benefitRow}>
                  <Ionicons name="checkmark-circle" size={scaleFont(16)} color="#16A34A" />
                  <Text style={[styles.benefitText, { fontSize: scaleFont(12.5) }]}>{benefit}</Text>
                </View>
              ))}
            </View>
          )}

          {/* 6. Temple Details */}
          {hasTempleDetails && (
            <View
              onLayout={(e) => recordSectionOffset('temple', e.nativeEvent.layout.y)}
              style={[styles.sectionCard, { borderRadius: scaleWidth(14), padding: scaleWidth(14), marginTop: scaleHeight(14) }]}
            >
              <Text style={[styles.sectionHeading, { fontSize: scaleFont(16), marginBottom: scaleHeight(8) }]}>
                {revStrings.templeDetailsTitle}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(8) }}>
                {Boolean(chadhava.templeImage && resolvePujaImageSource(chadhava.templeImage)) && (
                  <RitualImage
                    source={chadhava.templeImage}
                    style={{ width: scaleWidth(62), height: scaleWidth(62), borderRadius: scaleWidth(10), marginRight: scaleWidth(10) }}
                    resizeMode="stretch"
                  />
                )}
                <View style={{ flex: 1 }}>
                  {!!chadhava.templeDeity?.trim() && (
                    <Text style={{ fontWeight: '600', color: '#800000', fontSize: scaleFont(12), marginBottom: 2 }}>
                      {revStrings.templeDeityLabel}: {chadhava.templeDeity}
                    </Text>
                  )}
                  {!!chadhava.templeName?.trim() && (
                    <Text style={{ fontWeight: '700', color: '#1F2937', fontSize: scaleFont(13.5) }}>
                      {chadhava.templeName}
                    </Text>
                  )}
                  {!!chadhava.location?.trim() && (
                    <Text style={{ color: '#6B7280', fontSize: scaleFont(11.5), marginTop: 2 }}>
                      {chadhava.location}
                    </Text>
                  )}
                </View>
              </View>
              {!!stripRichText(chadhava.aboutTemple) && (
                <RichTextRenderer content={chadhava.aboutTemple} baseFontSize={scaleFont(12.5)} />
              )}
            </View>
          )}

          {/* 7. Testimonials */}
          {testimonials.length > 0 && (
            <View onLayout={(e) => recordSectionOffset('reviews', e.nativeEvent.layout.y)}>
              <DevoteeTestimonialsSection
                title={revStrings.testimonialsTitle}
                testimonials={testimonials}
                marginTop={scaleHeight(14)}
                titleFontSize={scaleFont(16)}
              />
            </View>
          )}

          {/* 8. FAQs */}
          {faqs.length > 0 && (
            <View
              onLayout={(e) => recordSectionOffset('faq', e.nativeEvent.layout.y)}
              style={{ marginTop: scaleHeight(14) }}
            >
              <Text style={[styles.sectionHeading, { fontSize: scaleFont(16), marginBottom: scaleHeight(8) }]}>
                {revStrings.faqsTitle}
              </Text>
              {faqs.map((faq, idx) => {
                const fId = faq.id || `faq_${idx}`;
                const isOpen = Boolean(expandedFaqIds[fId]);
                return (
                  <TouchableOpacity
                    key={fId}
                    activeOpacity={0.8}
                    onPress={() => setExpandedFaqIds((prev) => ({ ...prev, [fId]: !isOpen }))}
                    style={[styles.faqCard, { borderRadius: scaleWidth(12), padding: scaleWidth(12), marginBottom: scaleHeight(8) }]}
                  >
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Text style={{ fontWeight: '700', color: '#1F2937', fontSize: scaleFont(12.5), flex: 1, paddingRight: 8 }}>
                        {faq.question}
                      </Text>
                      <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={scaleFont(16)} color="#800000" />
                    </View>
                    {isOpen && (
                      <Text style={{ fontSize: scaleFont(12), color: '#4B5563', marginTop: scaleHeight(6), lineHeight: 17 }}>
                        {faq.answer}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          )}

          {/* Support WhatsApp */}
          {!!whatsappNumber && (
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => Linking.openURL(`https://wa.me/${whatsappNumber.replace(/[^\d]/g, '')}`).catch(() => {})}
              style={[styles.whatsappCard, { borderRadius: scaleWidth(14), padding: scaleWidth(12), marginTop: scaleHeight(12) }]}
            >
              <Ionicons name="logo-whatsapp" size={scaleFont(22)} color="#16A34A" />
              <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
                <Text style={{ fontWeight: '700', color: '#065F46', fontSize: scaleFont(12.5) }}>
                  {revStrings.supportWhatsappLabel}
                </Text>
                <Text style={{ color: '#047857', fontSize: scaleFont(11.5) }}>{whatsappNumber}</Text>
              </View>
              <Ionicons name="open-outline" size={scaleFont(16)} color="#047857" />
            </TouchableOpacity>
          )}
        </View>
      </ScrollView>

      {/* Sticky Contextual Footer (Scroll to Offerings or Proceed Directly to Sankalp) */}
      <View
        style={[
          styles.stickyFooter,
          { paddingHorizontal: horizontalPadding, paddingBottom: Math.max(insets.bottom, 12), paddingTop: scaleHeight(10) },
        ]}
      >
        <View style={{ flex: 1, marginRight: scaleWidth(10) }}>
          <Text style={{ fontSize: scaleFont(10.5), color: '#6B7280', fontWeight: '600' }} numberOfLines={1}>
            {totalSelectedCount > 0
              ? `${totalSelectedCount} ${revStrings.selectedOfferingsSummary}`
              : strings.fromPrice}
          </Text>
          <Text style={{ fontSize: scaleFont(19), fontWeight: '800', color: '#800000' }}>
            ₹
            {(totalSelectedCount > 0
              ? totalSelectedAmount
              : Number(chadhava.startsFrom ?? chadhava.price ?? 0)
            ).toLocaleString('en-IN')}
          </Text>
        </View>

        <TouchableOpacity
          activeOpacity={0.88}
          disabled={isClosed}
          onPress={() => {
            if (totalSelectedCount > 0) onContinueToSankalp();
            else scrollToSection('offerings');
          }}
          style={[
            styles.chooseBtn,
            isClosed && { backgroundColor: '#9CA3AF' },
            { height: scaleHeight(44), paddingHorizontal: scaleWidth(20), borderRadius: scaleWidth(22) },
          ]}
        >
          <Text style={[styles.chooseBtnText, { fontSize: scaleFont(13.5) }]}>
            {isClosed
              ? revStrings.bookingClosed
              : totalSelectedCount > 0
              ? `${revStrings.continueToSankalpBtn} →`
              : `${revStrings.offerNowBtn} →`}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FCFAF7' },
  heroSummaryCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8DCB8',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  heroOfferBtn: {
    backgroundColor: '#D97706',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroOfferBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
  jumpTabsWrap: {
    borderBottomWidth: 1,
    borderBottomColor: '#EAE0D0',
    backgroundColor: '#FCFAF7',
  },
  jumpTabBtn: {
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  jumpTabBtnActive: {
    borderBottomColor: '#800000',
  },
  jumpTabText: {
    fontFamily: typography.sansMedium,
    color: '#64748B',
  },
  jumpTabTextActive: {
    fontFamily: typography.sansBold,
    color: '#800000',
  },
  sectionEyebrow: {
    fontFamily: typography.sansBold,
    color: '#D97706',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
  },
  processRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  processIconCircle: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#E8DCB8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  carouselShell: {
    overflow: 'hidden',
    backgroundColor: '#F3EFE6',
    borderWidth: 1,
    borderColor: '#E8DCB8',
    position: 'relative',
  },
  deityTopTag: {
    position: 'absolute',
    top: 12,
    left: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(128, 0, 0, 0.88)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  deityTopTagText: { color: '#FFFFFF', fontWeight: '700' },
  dotsOverlay: {
    position: 'absolute',
    bottom: 10,
    alignSelf: 'center',
    flexDirection: 'row',
    gap: 6,
    backgroundColor: 'rgba(0,0,0,0.35)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  dot: { width: 7, height: 7, borderRadius: 4 },
  dotActive: { backgroundColor: '#FDE68A', width: 16 },
  dotInactive: { backgroundColor: 'rgba(255,255,255,0.6)' },
  templePillRow: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  templePillText: { color: '#800000', fontWeight: '700' },
  title: { fontFamily: typography.serifBold, color: '#1F2937' },
  shortDesc: { color: '#5A4A3A', lineHeight: 19 },
  highlightsBox: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#E8DCB8',
  },
  highlightRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  highlightText: { fontWeight: '700', color: '#800000', flex: 1 },
  scheduleCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
  },
  scheduleItem: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  scheduleText: { color: '#4B5563', flex: 1 },
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
  },
  sectionHeading: { fontFamily: typography.serifBold, color: '#800000' },
  benefitRow: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, marginBottom: 6 },
  benefitText: { color: '#374151', flex: 1, lineHeight: 18 },
  promiseItem: { flexDirection: 'row', alignItems: 'flex-start' },
  videoCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC' },
  videoThumbPlaceholder: { backgroundColor: '#1E293B', alignItems: 'center', justifyContent: 'center' },
  faqCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC' },
  whatsappCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  stickyFooter: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EAE5DC',
    elevation: 10,
  },
  chooseBtn: { backgroundColor: '#8B0D18', alignItems: 'center', justifyContent: 'center' },
  chooseBtnText: { color: '#FFFFFF', fontWeight: '800' },
});

export default ChadhavaDetailsView;

