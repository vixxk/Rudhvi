import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  StyleProp,
  ImageStyle,
  ScrollView,
  Image,
  TouchableOpacity,
  RefreshControl,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { resolveServerMediaUrl } from '../../../../utils/productImageUtils';
import { PujaModuleGlobalSettings } from '../../../../types/pujaBooking';
import { PujaDetailsSkeleton } from '../../common/Skeleton';
import { DevoteeTestimonialsSection } from '../../common/DevoteeTestimonialsSection';
import RichTextRenderer, { stripRichText } from '../../common/RichTextRenderer';
import { PastExperienceVideoSlider } from '../../common/PastExperienceVideoSlider';
import { preloadVideosInBackground } from '../../../../utils/videoCache';
import { calculateCountdown, PujaCountdown } from '../../../../utils/pujaDateUtils';
import { typography } from '../../../../theme/typography';
import { colors } from '../../../../theme/colors';

export interface PujaDetailsData {
  id?: string;
  pujaId?: string;
  moduleType?: 'puja' | 'chadhava';
  title?: string;
  shortDescription?: string;
  subtitle?: string;
  description?: string;
  inclusions?: string;
  supportWhatsApp?: string;
  templeDeity?: string;
  templeName?: string;
  location?: string;
  templeLocation?: string;
  templeImage?: string;
  aboutTemple?: string;
  pujaDate?: string;
  bookingDeadline?: string;
  bookingEndsIn?: string;
  durationMinutes?: number;
  benefits?: string[] | string;
  price?: number;
  startsFrom?: number;
  image?: any;
  cover?: string;
  images?: string[];
  category?: string;
  isBookingClosed?: boolean;
  globalSettings?: PujaModuleGlobalSettings;
}

interface PujaDetailsViewProps {
  strings: PujaTranslationDictionary;
  currentLanguage?: string;
  puja?: PujaDetailsData;
  globalSettings?: PujaModuleGlobalSettings | null;
  isLoading?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  onSelectPackage: () => void;
}

export const resolvePujaImageSource = (img: any) => {
  if (!img) return null;
  if (typeof img === 'number') return img;
  if (typeof img === 'string') {
    const trimmed = img.trim();
    if (!trimmed) return null;
    const resolvedRemote = resolveServerMediaUrl(trimmed);
    if (
      resolvedRemote.startsWith('http://') ||
      resolvedRemote.startsWith('https://') ||
      resolvedRemote.startsWith('data:') ||
      resolvedRemote.startsWith('file://') ||
      resolvedRemote.startsWith('blob:')
    ) {
      return { uri: resolvedRemote };
    }
    if (trimmed.includes('kali')) return require('../../../../../assets/dashboard/maa_kali_puja.jpg');
    if (trimmed.includes('mrityunjaya') || trimmed.includes('archana')) {
      return require('../../../../../assets/dashboard/mahamrityunjaya_puja.jpg');
    }
    if (trimmed.includes('lakshmi')) return require('../../../../../assets/dashboard/lakshmi_puja.jpg');
    if (trimmed.includes('shiva_hero')) return require('../../../../../assets/dashboard/shiva_hero_banner.jpg');
    if (trimmed.includes('online_puja_hero')) return require('../../../../../assets/dashboard/online_puja_hero.jpg');
    if (trimmed.includes('online_puja')) return require('../../../../../assets/dashboard/online_puja.jpg');
    if (trimmed.includes('chadhava')) return require('../../../../../assets/dashboard/chadhava.jpg');
    if (trimmed.includes('single_pkg')) return require('../../../../../assets/puja/single_pkg.jpg');
    if (trimmed.includes('couple_pkg')) return require('../../../../../assets/puja/couple_pkg.jpg');
    if (trimmed.includes('family_pkg')) return require('../../../../../assets/puja/family_pkg.jpg');
    if (trimmed.includes('vip_pkg')) return require('../../../../../assets/puja/vip_pkg.jpg');
    if (trimmed.includes('anna_daan')) return require('../../../../../assets/puja/anna_daan.jpg');
    if (trimmed.includes('deep_daan')) return require('../../../../../assets/puja/deep_daan.jpg');
    if (trimmed.includes('prasad')) return require('../../../../../assets/puja/prasad_thali.jpg');
    if (trimmed.includes('chunri')) return require('../../../../../assets/puja/red_chunri.jpg');
    if (trimmed.includes('maa_tara')) return require('../../../../../assets/puja/maa_tara.jpg');
    return null;
  }
  if (img.uri) return img;
  return null;
};

export const RitualImage: React.FC<{
  source: any;
  style: StyleProp<ImageStyle>;
  resizeMode?: 'cover' | 'contain' | 'stretch' | 'center';
  iconSize?: number;
}> = ({ source, style, resizeMode = 'stretch', iconSize = 24 }) => {
  const resolved = resolvePujaImageSource(source);
  if (!resolved) {
    return (
      <View
        style={[
          style as any,
          { backgroundColor: '#F3EFE6', alignItems: 'center', justifyContent: 'center' },
        ]}
      >
        <Ionicons name="image-outline" size={iconSize} color="#B8A99A" />
      </View>
    );
  }
  return <Image source={resolved} style={style} resizeMode={resizeMode} />;
};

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

export function useAutoSlideCarousel(
  itemCount: number,
  slideWidth: number,
  intervalMs = 3000,
  resetKey?: string
) {
  const carouselRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const [carouselIndex, setCarouselIndex] = useState(0);
  const indexRef = useRef(0);
  const pausedUntilRef = useRef(0);

  useEffect(() => {
    indexRef.current = 0;
    setCarouselIndex(0);
    pausedUntilRef.current = 0;
    carouselRef.current?.scrollTo({ x: 0, animated: false });
  }, [resetKey, itemCount]);

  useEffect(() => {
    if (slideWidth > 0) {
      carouselRef.current?.scrollTo({
        x: indexRef.current * slideWidth,
        animated: false,
      });
    }
  }, [slideWidth]);

  useEffect(() => {
    if (itemCount <= 1 || slideWidth <= 0) return;
    const timer = setInterval(() => {
      if (Date.now() < pausedUntilRef.current) return;
      const nextIdx = (indexRef.current + 1) % itemCount;
      indexRef.current = nextIdx;
      setCarouselIndex(nextIdx);
      carouselRef.current?.scrollTo({ x: nextIdx * slideWidth, animated: true });
    }, intervalMs);
    return () => clearInterval(timer);
  }, [itemCount, slideWidth, intervalMs]);

  const handleScrollBeginDrag = useCallback(() => {
    pausedUntilRef.current = Date.now() + 5000;
  }, []);

  const handleMomentumScrollEnd = useCallback(
    (e: { nativeEvent: { contentOffset: { x: number } } }) => {
      const offsetX = e.nativeEvent.contentOffset.x;
      const rawIdx = Math.round(offsetX / Math.max(slideWidth, 1));
      const idx = Math.max(0, Math.min(Math.max(0, itemCount - 1), rawIdx));
      indexRef.current = idx;
      setCarouselIndex(idx);
      pausedUntilRef.current = Date.now() + 4000;
    },
    [itemCount, slideWidth]
  );

  return {
    carouselRef,
    carouselIndex,
    handleScrollBeginDrag,
    handleMomentumScrollEnd,
  };
}

export const PujaDetailsView: React.FC<PujaDetailsViewProps> = ({
  strings,
  currentLanguage = 'English',
  puja,
  globalSettings: propSettings,
  isLoading = false,
  refreshing = false,
  onRefresh,
  onSelectPackage,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding, contentWidth } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const [expandedFaqIds, setExpandedFaqIds] = useState<Record<string, boolean>>({});
  const [measuredSlideWidth, setMeasuredSlideWidth] = useState<number>(0);
  const effectiveSlideWidth = measuredSlideWidth > 0 ? measuredSlideWidth : contentWidth;
  const slideHeight = Math.round(effectiveSlideWidth * (9 / 16));

  const carouselImages = useMemo(
    () =>
      puja
        ? Array.isArray(puja.images) && puja.images.length > 0
          ? puja.images.filter((i: any) => Boolean(resolvePujaImageSource(i)))
          : puja.cover && resolvePujaImageSource(puja.cover)
          ? [puja.cover]
          : puja.image && resolvePujaImageSource(puja.image)
          ? [puja.image]
          : []
        : [],
    [puja]
  );

  const {
    carouselRef,
    carouselIndex,
    handleScrollBeginDrag,
    handleMomentumScrollEnd,
  } = useAutoSlideCarousel(
    carouselImages.length,
    effectiveSlideWidth,
    3000,
    String(puja?.pujaId || puja?.id || '')
  );

  const rawDeadline = puja?.bookingDeadline?.trim() || '';
  const deadlineDate = useMemo(() => {
    if (!rawDeadline) return null;
    const parsed = new Date(rawDeadline);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }, [rawDeadline]);

  const [countdown, setCountdown] = useState<PujaCountdown>(() =>
    deadlineDate
      ? calculateCountdown(deadlineDate)
      : { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: Boolean(puja?.isBookingClosed) }
  );

  useEffect(() => {
    if (!deadlineDate) {
      setCountdown({
        days: 0,
        hours: 0,
        minutes: 0,
        seconds: 0,
        isExpired: Boolean(puja?.isBookingClosed),
      });
      return;
    }
    const tick = () => setCountdown(calculateCountdown(deadlineDate));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [deadlineDate, puja?.isBookingClosed]);

  if (isLoading || !puja || !puja.title) {
    return <PujaDetailsSkeleton />;
  }

  const settings = puja.globalSettings || propSettings;
  const isClosed = Boolean(puja.isBookingClosed || (deadlineDate && countdown.isExpired));

  // Section 3: Short description (hide if empty)
  const shortDescText = (puja.shortDescription || '').trim();

  // Section 4: Temple name / location (hide if BOTH empty)
  const templeNameText = (puja.templeName || '').trim();
  const locationText = (puja.location || '').trim();
  const combinedTempleLoc = [templeNameText, locationText].filter(Boolean).join(' • ');

  // Section 5: Puja date (hide if empty)
  const pujaDateDisplay = formatDateTimeHuman(puja.pujaDate);

  // Section 6: Booking ends (hide if empty)
  const bookingEndsDisplay = formatDateTimeHuman(rawDeadline);

  // Section 7: About (full rich text description)
  const aboutHtml = puja.description || puja.subtitle || '';
  const inclusionsHtml = (puja.inclusions || '').trim();

  // Section 8: Promise steps (global)
  const promiseSteps = settings?.detailsPage?.promiseSteps || [];

  // Section 9: Past puja experience videos (global)
  const pastVideos = settings?.detailsPage?.pastVideos || [];

  // Background-preload experience videos immediately when the Puja details view opens
  useEffect(() => {
    if (pastVideos.length > 0) {
      preloadVideosInBackground(
        pastVideos.map((v) => v.videoUrl),
        2
      );
    }
  }, [pastVideos]);

  // Section 10: Benefits (per puja - hide if empty)
  const benefitsList: string[] = Array.isArray(puja.benefits)
    ? puja.benefits.map((b) => String(b).trim()).filter(Boolean)
    : typeof puja.benefits === 'string' && puja.benefits.trim()
    ? puja.benefits
        .split(/[•\n]/)
        .map((b) => b.trim())
        .filter(Boolean)
    : [];

  // Section 11: Temple details (hide if ALL 5 empty)
  const templeDeityText = (puja.templeDeity || '').trim();
  const templeImgUrl = (puja.templeImage || '').trim();
  const aboutTempleHtml = (puja.aboutTemple || '').trim();
  const hasTempleDetails = Boolean(
    templeDeityText ||
      templeNameText ||
      locationText ||
      templeImgUrl ||
      stripRichText(aboutTempleHtml)
  );

  // Section 12 & 13: Global Testimonials & FAQs
  const testimonials = settings?.detailsPage?.testimonials || [];
  const faqs = settings?.detailsPage?.faqs || [];

  const displayPrice = Number(puja.startsFrom ?? puja.price ?? 0);
  const bottomBarPaddingBottom = Math.max(insets.bottom, scaleHeight(14));
  const bottomBarTotalHeight = scaleHeight(54) + scaleHeight(12) + bottomBarPaddingBottom;
  const format2 = (n: number) => String(n).padStart(2, '0');

  const handleOpenWhatsApp = () => {
    const rawPhone = (puja.supportWhatsApp || settings?.defaultSupportWhatsApp || '').replace(/[^\d+]/g, '');
    if (!rawPhone) return;
    const digits = rawPhone.replace(/\+/g, '');
    const url = `https://wa.me/${digits}?text=${encodeURIComponent(`Namaste, I have a question about ${puja.title}`)}`;
    Linking.openURL(url).catch(() => null);
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: bottomBarTotalHeight + scaleHeight(24),
          },
        ]}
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
        <View
          style={[
            styles.carouselContainer,
            { borderRadius: scaleWidth(16), marginTop: scaleHeight(10), marginBottom: scaleHeight(14) },
          ]}
        >
          <View
            style={{ width: '100%' }}
            onLayout={(e) => {
              const w = e.nativeEvent.layout.width;
              if (w > 0 && Math.abs(w - measuredSlideWidth) > 0.5) {
                setMeasuredSlideWidth(w);
              }
            }}
          >
            {carouselImages.length === 0 ? (
              <View
                style={{
                  width: effectiveSlideWidth,
                  height: slideHeight,
                  backgroundColor: '#F3EFE6',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Ionicons name="image-outline" size={scaleFont(40)} color="#B8A99A" />
              </View>
            ) : (
              <ScrollView
                ref={carouselRef}
                horizontal
                pagingEnabled
                decelerationRate="fast"
                snapToInterval={effectiveSlideWidth}
                snapToAlignment="start"
                disableIntervalMomentum
                showsHorizontalScrollIndicator={false}
                onScrollBeginDrag={handleScrollBeginDrag}
                onMomentumScrollEnd={handleMomentumScrollEnd}
                style={{ width: effectiveSlideWidth, height: slideHeight }}
              >
                {carouselImages.map((imgItem, idx) => (
                  <View
                    key={idx}
                    style={{
                      width: effectiveSlideWidth,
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
          {carouselImages.length > 1 && (
            <View style={[styles.dotsRow, { bottom: scaleHeight(10) }]}>
              {carouselImages.map((_, i) => (
                <View
                  key={i}
                  style={[
                    styles.dot,
                    {
                      width: i === carouselIndex ? scaleWidth(16) : scaleWidth(6),
                      height: scaleWidth(6),
                      borderRadius: scaleWidth(3),
                      backgroundColor: i === carouselIndex ? '#F4D068' : 'rgba(255,255,255,0.55)',
                    },
                  ]}
                />
              ))}
            </View>
          )}
        </View>

        {/* 2. Title */}
        <Text style={[styles.titleText, { fontSize: scaleFont(23), lineHeight: scaleFont(30) }]}>
          {puja.title}
        </Text>

        {/* 3. Short Description (Hide if empty) */}
        {Boolean(shortDescText) && (
          <Text style={[styles.subtitleText, { fontSize: scaleFont(14), lineHeight: scaleFont(20), marginTop: scaleHeight(4) }]}>
            {shortDescText}
          </Text>
        )}

        {/* 4, 5, 6: Meta Card (Hide completely if all 3 empty; hide each empty row) */}
        {(Boolean(combinedTempleLoc) || Boolean(pujaDateDisplay) || Boolean(bookingEndsDisplay) || Boolean(puja.durationMinutes)) && (
          <View style={[styles.detailsGroup, { marginTop: scaleHeight(14), borderRadius: scaleWidth(12), paddingHorizontal: scaleWidth(12) }]}>
            {/* 4. Temple name / location */}
            {Boolean(combinedTempleLoc) && (
              <View style={[styles.detailItemRow, { paddingVertical: scaleHeight(9) }]}>
                <Ionicons name="location-outline" size={scaleFont(16)} color={colors.primary} style={{ marginRight: scaleWidth(8) }} />
                <Text style={[styles.detailValueBold, { fontSize: scaleFont(12.5), flex: 1 }]}>
                  {combinedTempleLoc}
                </Text>
              </View>
            )}

            {/* 5. Puja Date */}
            {Boolean(pujaDateDisplay) && (
              <>
                {Boolean(combinedTempleLoc) && <View style={styles.detailDivider} />}
                <View style={[styles.detailItemRow, { paddingVertical: scaleHeight(9) }]}>
                  <Ionicons name="calendar-outline" size={scaleFont(16)} color={colors.primary} style={{ marginRight: scaleWidth(8) }} />
                  <Text style={[styles.detailLabel, { fontSize: scaleFont(12) }]}>
                    {strings.pujaDateLabel}{' '}
                  </Text>
                  <Text style={[styles.detailValueBold, { fontSize: scaleFont(12.5), flex: 1 }]}>
                    {pujaDateDisplay}
                  </Text>
                </View>
              </>
            )}

            {/* Optional Duration */}
            {Boolean(puja.durationMinutes) && (
              <>
                {(Boolean(combinedTempleLoc) || Boolean(pujaDateDisplay)) && <View style={styles.detailDivider} />}
                <View style={[styles.detailItemRow, { paddingVertical: scaleHeight(9) }]}>
                  <Ionicons name="hourglass-outline" size={scaleFont(16)} color={colors.primary} style={{ marginRight: scaleWidth(8) }} />
                  <Text style={[styles.detailLabel, { fontSize: scaleFont(12) }]}>
                    {revStrings.durationLabel}:{' '}
                  </Text>
                  <Text style={[styles.detailValueBold, { fontSize: scaleFont(12.5) }]}>
                    {puja.durationMinutes} {revStrings.minutesUnit}
                  </Text>
                </View>
              </>
            )}

            {/* 6. Booking Ends */}
            {Boolean(bookingEndsDisplay) && (
              <>
                {(Boolean(combinedTempleLoc) || Boolean(pujaDateDisplay) || Boolean(puja.durationMinutes)) && (
                  <View style={styles.detailDivider} />
                )}
                <View style={[styles.detailItemRow, { paddingVertical: scaleHeight(9) }]}>
                  <Ionicons
                    name="time-outline"
                    size={scaleFont(16)}
                    color={isClosed ? '#DC2626' : colors.primary}
                    style={{ marginRight: scaleWidth(8) }}
                  />
                  <Text style={[styles.detailLabel, { fontSize: scaleFont(12) }]}>
                    {strings.pujaBookingEndsLabel}{' '}
                  </Text>
                  <Text
                    style={[
                      styles.detailValueBold,
                      { fontSize: scaleFont(12.5), flex: 1, color: isClosed ? '#DC2626' : '#1F2937' },
                    ]}
                  >
                    {isClosed ? revStrings.bookingClosed : bookingEndsDisplay}
                  </Text>
                </View>
              </>
            )}
          </View>
        )}

        {/* Live Booking Ends Countdown / Closed Banner (only shown when Booking Deadline exists) */}
        {Boolean(deadlineDate) && (
          isClosed ? (
            <View
              style={[
                styles.timerCard,
                {
                  marginTop: scaleHeight(14),
                  borderRadius: scaleWidth(12),
                  padding: scaleWidth(14),
                  backgroundColor: '#FEF2F2',
                  borderColor: '#FECACA',
                },
              ]}
            >
              <Text style={{ fontSize: scaleFont(13), fontWeight: '700', color: '#DC2626', textAlign: 'center' }}>
                {revStrings.bookingClosed}
              </Text>
            </View>
          ) : (
            <View style={[styles.timerCard, { marginTop: scaleHeight(14), borderRadius: scaleWidth(14), padding: scaleWidth(12) }]}>
              <Text style={[styles.timerCardTitle, { fontSize: scaleFont(11.5), marginBottom: scaleHeight(8) }]}>
                {strings.pujaBookingEndsIn}
              </Text>
              <View style={styles.timerColumnsRow}>
                {[
                  { val: format2(countdown.days), label: strings.days },
                  { val: format2(countdown.hours), label: strings.hrs },
                  { val: format2(countdown.minutes), label: strings.min },
                  { val: format2(countdown.seconds), label: strings.sec },
                ].map((unit, idx) => (
                  <React.Fragment key={unit.label}>
                    {idx > 0 && <View style={styles.timerSeparator} />}
                    <View style={styles.timerUnit}>
                      <Text style={[styles.timerValue, { fontSize: scaleFont(20) }]}>{unit.val}</Text>
                      <Text style={[styles.timerLabel, { fontSize: scaleFont(9) }]}>{unit.label}</Text>
                    </View>
                  </React.Fragment>
                ))}
              </View>
            </View>
          )
        )}

        {/* 7. About (Per puja - Description) */}
        {Boolean(stripRichText(aboutHtml)) && (
          <View style={[styles.sectionCard, { marginTop: scaleHeight(16), borderRadius: scaleWidth(14), padding: scaleWidth(14) }]}>
            <Text style={[styles.sectionHeading, { fontSize: scaleFont(17), marginBottom: scaleHeight(8) }]}>
              {revStrings.aboutLabel}
            </Text>
            <RichTextRenderer content={aboutHtml} baseFontSize={13.5} color="#374151" />
          </View>
        )}

        {/* Optional Inclusions (Hide if empty) */}
        {Boolean(stripRichText(inclusionsHtml)) && (
          <View style={[styles.inclusionsCard, { marginTop: scaleHeight(12), borderRadius: scaleWidth(12), padding: scaleWidth(14) }]}>
            <Text style={[styles.inclusionsHeading, { fontSize: scaleFont(14), marginBottom: scaleHeight(6) }]}>
              {revStrings.inclusionsTitle}
            </Text>
            <RichTextRenderer content={inclusionsHtml} baseFontSize={12.5} color="#78350F" />
          </View>
        )}

        {/* 8. Promise Steps (Global) */}
        {promiseSteps.length > 0 && (
          <View style={[styles.sectionWrapper, { marginTop: scaleHeight(18) }]}>
            <Text style={[styles.sectionHeading, { fontSize: scaleFont(17), marginBottom: scaleHeight(10) }]}>
              {revStrings.promiseTitle}
            </Text>
            <View style={{ gap: scaleHeight(8) }}>
              {promiseSteps.map((step) => (
                <View
                  key={step.id}
                  style={[styles.promiseRow, { borderRadius: scaleWidth(12), padding: scaleWidth(12) }]}
                >
                  <View style={[styles.promiseIconCircle, { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) }]}>
                    <Ionicons name={(step.icon as any) || 'shield-checkmark-outline'} size={scaleFont(18)} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
                    <Text style={[styles.promiseTitle, { fontSize: scaleFont(13.5) }]}>{step.title}</Text>
                    {Boolean(step.description) && (
                      <Text style={[styles.promiseDesc, { fontSize: scaleFont(11.5), marginTop: scaleHeight(2) }]}>
                        {step.description}
                      </Text>
                    )}
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* 9. Past Puja Experience Videos (Slider, Global) */}
        {pastVideos.length > 0 && (
          <View style={styles.sectionWrapper}>
            <PastExperienceVideoSlider
              title={revStrings.pastExperienceTitle}
              videos={pastVideos}
              currentLanguage={currentLanguage}
              variant="puja"
            />
          </View>
        )}

        {/* 10. Benefits (Per puja — hide if empty) */}
        {benefitsList.length > 0 && (
          <View style={[styles.sectionCard, { marginTop: scaleHeight(18), borderRadius: scaleWidth(14), padding: scaleWidth(14) }]}>
            <Text style={[styles.sectionHeading, { fontSize: scaleFont(17), marginBottom: scaleHeight(10) }]}>
              {revStrings.benefitsTitle}
            </Text>
            <View style={{ gap: scaleHeight(8) }}>
              {benefitsList.map((benefit, idx) => (
                <View key={idx} style={styles.benefitRow}>
                  <Ionicons name="checkmark-circle" size={scaleFont(16)} color="#16A34A" style={{ marginRight: scaleWidth(8), marginTop: 2 }} />
                  <Text style={[styles.benefitText, { fontSize: scaleFont(13), lineHeight: scaleFont(19) }]}>
                    {benefit}
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* 11. Temple Details (Hide if all empty) */}
        {hasTempleDetails && (
          <View style={[styles.sectionCard, { marginTop: scaleHeight(18), borderRadius: scaleWidth(14), padding: scaleWidth(14) }]}>
            <Text style={[styles.sectionHeading, { fontSize: scaleFont(17), marginBottom: scaleHeight(10) }]}>
              {revStrings.templeDetailsTitle}
            </Text>
            {Boolean(templeImgUrl && resolvePujaImageSource(templeImgUrl)) && (
              <RitualImage
                source={templeImgUrl}
                style={{ width: '100%', height: scaleHeight(150), borderRadius: scaleWidth(10), marginBottom: scaleHeight(10) }}
                resizeMode="stretch"
              />
            )}
            {Boolean(templeDeityText) && (
              <Text style={[styles.templeMetaLine, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(4) }]}>
                <Text style={styles.templeMetaLabel}>{revStrings.templeDeityLabel}: </Text>
                {templeDeityText}
              </Text>
            )}
            {Boolean(templeNameText) && (
              <Text style={[styles.templeMetaLine, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(4) }]}>
                <Text style={styles.templeMetaLabel}>{revStrings.templeNameLabel}: </Text>
                {templeNameText}
              </Text>
            )}
            {Boolean(locationText) && (
              <Text style={[styles.templeMetaLine, { fontSize: scaleFont(12.5), marginBottom: scaleHeight(6) }]}>
                <Text style={styles.templeMetaLabel}>{revStrings.templeLocationLabel}: </Text>
                {locationText}
              </Text>
            )}
            {Boolean(stripRichText(aboutTempleHtml)) && (
              <View style={{ marginTop: scaleHeight(4) }}>
                <RichTextRenderer content={aboutTempleHtml} baseFontSize={13} color="#4B5563" />
              </View>
            )}
          </View>
        )}

        {/* 12. Testimonials (Global) */}
        <DevoteeTestimonialsSection
          title={revStrings.testimonialsTitle}
          testimonials={testimonials}
          marginTop={scaleHeight(18)}
          titleFontSize={scaleFont(17)}
        />

        {/* 13. FAQs (Global) */}
        {faqs.length > 0 && (
          <View style={[styles.sectionWrapper, { marginTop: scaleHeight(18) }]}>
            <Text style={[styles.sectionHeading, { fontSize: scaleFont(17), marginBottom: scaleHeight(10) }]}>
              {revStrings.faqsTitle}
            </Text>
            <View style={{ gap: scaleHeight(8) }}>
              {faqs.map((faq) => {
                const isOpen = Boolean(expandedFaqIds[faq.id]);
                return (
                  <TouchableOpacity
                    key={faq.id}
                    activeOpacity={0.85}
                    onPress={() =>
                      setExpandedFaqIds((prev) => ({ ...prev, [faq.id]: !prev[faq.id] }))
                    }
                    style={[styles.faqCard, { borderRadius: scaleWidth(12), padding: scaleWidth(12) }]}
                  >
                    <View style={styles.faqHeaderRow}>
                      <Text style={[styles.faqQuestion, { fontSize: scaleFont(13), flex: 1 }]}>
                        {faq.question}
                      </Text>
                      <Ionicons
                        name={isOpen ? 'chevron-up' : 'chevron-down'}
                        size={scaleFont(16)}
                        color={colors.primary}
                      />
                    </View>
                    {isOpen && (
                      <Text style={[styles.faqAnswer, { fontSize: scaleFont(12), lineHeight: scaleFont(18), marginTop: scaleHeight(6) }]}>
                        {faq.answer}
                      </Text>
                    )}
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>
        )}

        {/* 14. Customer Support WhatsApp Card (Item override or global default) */}
        {Boolean((puja.supportWhatsApp || settings?.defaultSupportWhatsApp || '').trim()) && (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={handleOpenWhatsApp}
            style={[
              styles.whatsappSupportCard,
              { borderRadius: scaleWidth(14), padding: scaleWidth(12), marginTop: scaleHeight(14) },
            ]}
            accessibilityLabel={revStrings.supportWhatsappLabel}
          >
            <Ionicons name="logo-whatsapp" size={scaleFont(22)} color="#16A34A" />
            <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
              <Text style={[styles.whatsappSupportTitle, { fontSize: scaleFont(12.5) }]}>
                {revStrings.supportWhatsappLabel}
              </Text>
              <Text style={[styles.whatsappSupportNumber, { fontSize: scaleFont(11.5) }]}>
                {(puja.supportWhatsApp || settings?.defaultSupportWhatsApp || '').trim()}
              </Text>
            </View>
            <Ionicons name="open-outline" size={scaleFont(16)} color="#047857" />
          </TouchableOpacity>
        )}
      </ScrollView>

      {/* Sticky Bottom Bar — "Book Now" */}
      <View
        style={[
          styles.bottomBar,
          {
            paddingHorizontal: horizontalPadding,
            paddingTop: scaleHeight(10),
            paddingBottom: bottomBarPaddingBottom,
          },
        ]}
      >
        <View style={styles.bottomBarRow}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(10) }}>
            {Boolean(puja.supportWhatsApp || settings?.defaultSupportWhatsApp) && (
              <TouchableOpacity
                onPress={handleOpenWhatsApp}
                activeOpacity={0.8}
                style={[
                  styles.whatsappBtn,
                  { width: scaleWidth(40), height: scaleWidth(40), borderRadius: scaleWidth(20) },
                ]}
                accessibilityLabel={revStrings.supportWhatsappLabel}
              >
                <Ionicons name="logo-whatsapp" size={scaleFont(20)} color="#16A34A" />
              </TouchableOpacity>
            )}
            <View>
              <Text style={[styles.bottomBarPriceLabel, { fontSize: scaleFont(11) }]}>
                {strings.fromPrice || 'Starting from'}
              </Text>
              <Text style={[styles.bottomBarPriceValue, { fontSize: scaleFont(18) }]}>
                ₹{displayPrice.toLocaleString('en-IN')}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            disabled={isClosed}
            style={[
              styles.primaryButton,
              isClosed && { backgroundColor: '#9CA3AF', elevation: 0 },
              { height: scaleHeight(46), borderRadius: scaleWidth(23), paddingHorizontal: scaleWidth(24) },
            ]}
            onPress={isClosed ? undefined : onSelectPackage}
            activeOpacity={isClosed ? 1 : 0.88}
          >
            <Text style={[styles.primaryButtonText, { fontSize: scaleFont(14.5) }]}>
              {isClosed ? revStrings.bookingClosed : `${strings.bookNow || 'Book Now'}  →`}
            </Text>
          </TouchableOpacity>
        </View>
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
    paddingTop: 4,
  },
  carouselContainer: {
    width: '100%',
    overflow: 'hidden',
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    position: 'relative',
  },
  dotsRow: {
    position: 'absolute',
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 5,
  },
  dot: {},
  titleText: {
    fontFamily: typography.serifBold,
    fontWeight: '700',
    color: '#800000',
  },
  subtitleText: {
    fontFamily: typography.sansMedium,
    color: '#4B5563',
    fontWeight: '500',
  },
  detailsGroup: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F0EBE1',
  },
  detailItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailLabel: {
    color: '#6B7280',
    fontWeight: '500',
  },
  detailValueBold: {
    color: '#1F2937',
    fontWeight: '700',
  },
  detailDivider: {
    height: 1,
    backgroundColor: '#F3EFE6',
  },
  timerCard: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#E8DCB8',
  },
  timerCardTitle: {
    textAlign: 'center',
    color: '#2A303C',
    fontWeight: '700',
  },
  timerColumnsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  timerUnit: {
    alignItems: 'center',
    flex: 1,
  },
  timerValue: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    fontWeight: '800',
    color: '#8A141A',
  },
  timerLabel: {
    fontWeight: '700',
    color: '#7A808C',
    marginTop: 2,
    letterSpacing: 0.5,
  },
  timerSeparator: {
    width: 1,
    height: 24,
    backgroundColor: '#DDD2B5',
  },
  sectionWrapper: {},
  sectionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F0EBE1',
  },
  sectionHeading: {
    fontFamily: typography.serifBold,
    color: '#800000',
    fontWeight: '700',
  },
  inclusionsCard: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  inclusionsHeading: {
    fontFamily: typography.sansBold,
    color: '#92400E',
    fontWeight: '700',
  },
  promiseRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F0EBE1',
  },
  promiseIconCircle: {
    backgroundColor: '#FFF1F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  promiseTitle: {
    fontFamily: typography.sansBold,
    color: '#1F2937',
  },
  promiseDesc: {
    fontFamily: typography.sansRegular,
    color: '#6B7280',
  },
  videoCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE6D2',
    overflow: 'hidden',
  },
  videoThumbBox: {
    width: '100%',
    backgroundColor: '#2A0406',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBadge: {
    backgroundColor: 'rgba(139, 13, 24, 0.88)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoTitle: {
    fontFamily: typography.sansSemiBold,
    color: '#1F2937',
  },
  benefitRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  benefitText: {
    flex: 1,
    fontFamily: typography.sansMedium,
    color: '#374151',
  },
  templeMetaLine: {
    fontFamily: typography.sansRegular,
    color: '#374151',
  },
  templeMetaLabel: {
    fontFamily: typography.sansBold,
    color: '#1F2937',
  },
  faqCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE6D2',
  },
  faqHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  faqQuestion: {
    fontFamily: typography.sansBold,
    color: '#1F2937',
  },
  faqAnswer: {
    fontFamily: typography.sansRegular,
    color: '#4B5563',
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#EFE9DE',
    elevation: 8,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: -3 },
  },
  bottomBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  whatsappBtn: {
    backgroundColor: '#F0FDF4',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  whatsappSupportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  whatsappSupportTitle: {
    fontFamily: typography.sansBold,
    fontWeight: '700',
    color: '#065F46',
  },
  whatsappSupportNumber: {
    fontFamily: typography.sansMedium,
    color: '#047857',
    marginTop: 1,
  },
  bottomBarPriceLabel: {
    color: '#64748B',
    fontWeight: '500',
  },
  bottomBarPriceValue: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
    color: '#800000',
  },
  primaryButton: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  primaryButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
});
