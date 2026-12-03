import React, { useState, useEffect } from 'react';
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
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { PujaDetailsSkeleton } from '../../common/Skeleton';
import {
  parsePujaDateTime,
  calculateCountdown,
  formatBookingEndsDisplay,
  PujaCountdown,
} from '../../../../utils/pujaDateUtils';

export interface PujaDetailsData {
  id?: string;
  title?: string;
  subtitle?: string;
  templeLocation?: string;
  pujaDate?: string;
  bookingEndsIn?: string;
  price?: number;
  image?: any;
  cover?: string;
  images?: string[];
  category?: string;
  benefits?: string;
  tagline?: string;
}

interface PujaDetailsViewProps {
  strings: PujaTranslationDictionary;
  puja?: PujaDetailsData;
  isLoading?: boolean;
  onSelectPackage: () => void;
}

export const PujaDetailsView: React.FC<PujaDetailsViewProps> = ({
  strings,
  puja,
  isLoading = false,
  onSelectPackage,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  if (isLoading || !puja || !puja.title) {
    return <PujaDetailsSkeleton />;
  }

  const displayTitle = puja.title;
  const displaySubtitle = puja.subtitle || 'Sacred online Vedic ritual';
  const resolveImageSource = (img: any) => {
    if (!img) return require('../../../../../assets/puja/maa_tara.jpg');
    if (typeof img === 'number') return img;
    if (typeof img === 'string') {
      if (
        img.startsWith('http://') ||
        img.startsWith('https://') ||
        img.startsWith('data:') ||
        img.startsWith('file://') ||
        img.startsWith('blob:')
      ) {
        return { uri: img };
      }
      if (img.includes('kali')) return require('../../../../../assets/dashboard/maa_kali_puja.jpg');
      if (img.includes('mrityunjaya')) return require('../../../../../assets/dashboard/mahamrityunjaya_puja.jpg');
      if (img.includes('lakshmi')) return require('../../../../../assets/dashboard/lakshmi_puja.jpg');
      return require('../../../../../assets/puja/maa_tara.jpg');
    }
    if (img.uri) return img;
    return require('../../../../../assets/puja/maa_tara.jpg');
  };

  const displayLocation = puja.templeLocation || 'Vedic Sacred Temple';
  const displayDate = puja.pujaDate || 'Upcoming Auspicious Date';
  const displayPrice = puja.price || 499;
  const rawImage = puja.cover || puja.image || require('../../../../../assets/puja/maa_tara.jpg');
  const displayImage = resolveImageSource(rawImage);

  const bottomBarPaddingBottom = Math.max(insets.bottom, scaleHeight(14));
  const bottomBarTotalHeight = scaleHeight(48) + scaleHeight(12) + bottomBarPaddingBottom;

  // Real-time booking ends calculation based on puja date and timing
  const bookingDeadline = React.useMemo(() => {
    return parsePujaDateTime(displayDate, puja?.bookingEndsIn || (puja as any)?.pujaSlot);
  }, [displayDate, puja?.bookingEndsIn, (puja as any)?.pujaSlot]);

  const bookingEndsFormatted = React.useMemo(() => {
    return formatBookingEndsDisplay(displayDate, puja?.bookingEndsIn || (puja as any)?.pujaSlot);
  }, [displayDate, puja?.bookingEndsIn, (puja as any)?.pujaSlot]);

  // Live countdown state computed from actual booking deadline
  const [countdown, setCountdown] = useState<PujaCountdown>(() =>
    calculateCountdown(bookingDeadline)
  );

  useEffect(() => {
    const updateCountdown = () => {
      setCountdown(calculateCountdown(bookingDeadline));
    };
    updateCountdown();
    const timer = setInterval(updateCountdown, 1000);
    return () => clearInterval(timer);
  }, [bookingDeadline]);

  const format2Digits = (num: number) => num.toString().padStart(2, '0');

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: bottomBarTotalHeight + scaleHeight(32),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Breadcrumb */}
        <View style={[styles.breadcrumbRow, { marginTop: scaleHeight(10), marginBottom: scaleHeight(12) }]}>
          <Text style={[styles.breadcrumbItem, { fontSize: scaleFont(12) }]}>{strings.pujaHome}</Text>
          <Text style={[styles.breadcrumbDivider, { fontSize: scaleFont(12) }]}> › </Text>
          <Text style={[styles.breadcrumbActive, { fontSize: scaleFont(12) }]}>{strings.pujaFeatured}</Text>
        </View>

        {/* Hero Cover Card - Clean Image Uploaded by Admin */}
        <View style={[styles.heroCoverCard, { borderRadius: scaleWidth(16), marginBottom: scaleHeight(18) }]}>
          <Image
            source={displayImage}
            style={styles.heroCoverImage}
            resizeMode="cover"
          />
        </View>

        {/* Title & Subtitle */}
        <Text style={[styles.titleText, { fontSize: scaleFont(24), lineHeight: scaleFont(30) }]}>
          {displayTitle}
        </Text>
        <Text style={[styles.subtitleText, { fontSize: scaleFont(15), marginBottom: scaleHeight(14) }]}>
          {displaySubtitle}
        </Text>

        {/* Details Rows */}
        <View style={styles.detailsGroup}>
          <View style={[styles.detailItemRow, { paddingVertical: scaleHeight(7) }]}>
            <Text style={[styles.detailIcon, { fontSize: scaleFont(14) }]}>📍</Text>
            <Text style={[styles.detailValueBold, { fontSize: scaleFont(12) }]}>{displayLocation}</Text>
          </View>
          <View style={styles.detailDivider} />

          <View style={[styles.detailItemRow, { paddingVertical: scaleHeight(7) }]}>
            <Text style={[styles.detailIcon, { fontSize: scaleFont(14) }]}>📅</Text>
            <Text style={[styles.detailLabel, { fontSize: scaleFont(12) }]}>{strings.pujaDateLabel} </Text>
            <Text style={[styles.detailValueBold, { fontSize: scaleFont(12) }]}>{displayDate}</Text>
          </View>
          <View style={styles.detailDivider} />

          <View style={[styles.detailItemRow, { paddingVertical: scaleHeight(7) }]}>
            <Text style={[styles.detailIcon, { fontSize: scaleFont(14) }]}>🕒</Text>
            <Text style={[styles.detailLabel, { fontSize: scaleFont(12) }]}>{strings.pujaBookingEndsLabel} </Text>
            <Text
              style={[
                styles.detailValueBold,
                {
                  fontSize: scaleFont(12),
                  flexShrink: 1,
                  color: countdown.isExpired ? '#DC2626' : undefined,
                },
              ]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {countdown.isExpired ? 'Booking Closed' : bookingEndsFormatted}
            </Text>
          </View>
        </View>

        {/* Package Inclusions Card if set by admin */}
        {(puja as any)?.inclusions ? (
          <View
            style={{
              backgroundColor: '#FFFBEB',
              borderWidth: 1,
              borderColor: '#FDE68A',
              borderRadius: scaleWidth(12),
              padding: scaleWidth(14),
              marginTop: scaleHeight(12),
              marginBottom: scaleHeight(6),
            }}
          >
            <Text
              style={{
                fontSize: scaleFont(12),
                fontWeight: '700',
                color: '#92400E',
                marginBottom: scaleHeight(4),
              }}
            >
              🛕 Package Inclusions
            </Text>
            <Text
              style={{
                fontSize: scaleFont(11),
                color: '#78350F',
                lineHeight: scaleFont(16),
              }}
            >
              {(puja as any).inclusions}
            </Text>
          </View>
        ) : null}

        {/* Booking Ends In Timer Box */}
        {countdown.isExpired ? (
          <View
            style={[
              styles.timerCard,
              {
                marginVertical: scaleHeight(18),
                borderRadius: scaleWidth(14),
                padding: scaleWidth(14),
                backgroundColor: '#FEF2F2',
                borderColor: '#FECACA',
              },
            ]}
          >
            <Text
              style={[
                styles.timerCardTitle,
                { fontSize: scaleFont(12), color: '#DC2626', marginBottom: scaleHeight(4), fontWeight: '700' },
              ]}
            >
              ⚠️ Bookings Closed for this Ritual Date
            </Text>
            <Text style={{ fontSize: scaleFont(11), color: '#991B1B', textAlign: 'center', lineHeight: scaleFont(16) }}>
              The ritual date or booking window has passed. Devotees can view past recordings or choose an upcoming puja.
            </Text>
          </View>
        ) : (
          <View style={[styles.timerCard, { marginVertical: scaleHeight(18), borderRadius: scaleWidth(14), padding: scaleWidth(14) }]}>
            <Text style={[styles.timerCardTitle, { fontSize: scaleFont(12), marginBottom: scaleHeight(10) }]}>
              {strings.pujaBookingEndsIn}
            </Text>

            <View style={styles.timerColumnsRow}>
              {/* Days */}
              <View style={styles.timerUnit}>
                <Text style={[styles.timerValue, { fontSize: scaleFont(22) }]}>{format2Digits(countdown.days)}</Text>
                <Text style={[styles.timerLabel, { fontSize: scaleFont(9) }]}>{strings.days}</Text>
              </View>
              <View style={styles.timerSeparator} />

              {/* Hours */}
              <View style={styles.timerUnit}>
                <Text style={[styles.timerValue, { fontSize: scaleFont(22) }]}>{format2Digits(countdown.hours)}</Text>
                <Text style={[styles.timerLabel, { fontSize: scaleFont(9) }]}>{strings.hrs}</Text>
              </View>
              <View style={styles.timerSeparator} />

              {/* Minutes */}
              <View style={styles.timerUnit}>
                <Text style={[styles.timerValue, { fontSize: scaleFont(22) }]}>{format2Digits(countdown.minutes)}</Text>
                <Text style={[styles.timerLabel, { fontSize: scaleFont(9) }]}>{strings.min}</Text>
              </View>
              <View style={styles.timerSeparator} />

              {/* Seconds */}
              <View style={styles.timerUnit}>
                <Text style={[styles.timerValue, { fontSize: scaleFont(22) }]}>{format2Digits(countdown.seconds)}</Text>
                <Text style={[styles.timerLabel, { fontSize: scaleFont(9) }]}>{strings.sec}</Text>
              </View>
            </View>
          </View>
        )}

        {/* Social Proof Strip */}
        <View style={[styles.socialProofStrip, { marginBottom: scaleHeight(28), paddingHorizontal: scaleWidth(8) }]}>
          <View style={styles.socialProofItem}>
            <Text style={[styles.socialIcon, { fontSize: scaleFont(12) }]}>👥</Text>
            <Text
              style={[styles.socialProofText, { fontSize: scaleFont(10) }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {(puja as any)?.bookings !== undefined && (puja as any).bookings > 0
                ? `${(puja as any).bookings}+ devotees participated`
                : strings.pujaDevoteesParticipated}
            </Text>
          </View>
          <View style={styles.socialProofDivider} />
          <View style={styles.socialProofItem}>
            <Text style={[styles.socialIcon, { fontSize: scaleFont(12) }]}>🔥</Text>
            <Text
              style={[styles.socialProofTextBold, { fontSize: scaleFont(10) }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {(puja as any)?.availableSeats || strings.pujaSeatsAvailable}
            </Text>
          </View>
        </View>
      </ScrollView>

      {/* Sticky Bottom Button */}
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
          <View>
            <Text style={[styles.bottomBarPriceLabel, { fontSize: scaleFont(11) }]}>
              {strings.fromPrice || 'Starting from'}
            </Text>
            <Text style={[styles.bottomBarPriceValue, { fontSize: scaleFont(18) }]}>
              ₹{displayPrice.toLocaleString('en-IN')}
            </Text>
          </View>

          <TouchableOpacity
            disabled={countdown.isExpired}
            style={[
              styles.primaryButton,
              countdown.isExpired && { backgroundColor: '#9CA3AF', shadowOpacity: 0, elevation: 0 },
              { height: scaleHeight(46), borderRadius: scaleWidth(23), paddingHorizontal: scaleWidth(20) },
            ]}
            onPress={countdown.isExpired ? undefined : onSelectPackage}
            activeOpacity={countdown.isExpired ? 1 : 0.88}
          >
            <Text style={[styles.primaryButtonText, { fontSize: scaleFont(14) }]}>
              {countdown.isExpired ? 'Booking Closed' : `${strings.selectPujaPackage}  →`}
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
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbItem: {
    color: '#7A7A7A',
  },
  breadcrumbDivider: {
    color: '#ABABAB',
  },
  breadcrumbActive: {
    color: '#4A4A4A',
    fontWeight: '600',
  },
  heroCoverCard: {
    width: '100%',
    aspectRatio: 16 / 9,
    overflow: 'hidden',
    backgroundColor: '#1E293B',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  heroCoverImage: {
    width: '100%',
    height: '100%',
  },
  heroCard: {
    overflow: 'hidden',
    backgroundColor: '#2A0406',
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  heroBackgroundImage: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: '65%',
    height: '100%',
    opacity: 0.35,
  },
  heroOverlay: {
    backgroundColor: 'rgba(42, 4, 6, 0.72)',
    padding: 12,
  },
  heroInnerBorder: {
    borderWidth: 1.2,
    borderColor: '#D4AF37',
    borderRadius: 12,
  },
  heroTitleGold: {
    fontFamily: 'serif',
    fontWeight: '800',
    color: '#F4D068',
    letterSpacing: 1,
  },
  heroSubtitleGold: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#FFF2C6',
  },
  flourishRow: {
    flexDirection: 'row',
    alignItems: 'center',
    width: 140,
    marginVertical: 2,
  },
  flourishLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#D4AF37',
  },
  flourishSymbol: {
    color: '#F4D068',
    fontSize: 10,
    marginHorizontal: 4,
  },
  heroTagline: {
    color: '#FFE2AA',
    fontWeight: '500',
    fontStyle: 'italic',
  },
  tagPillsContainer: {
    marginTop: 4,
  },
  tagPillRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  tagPill: {
    backgroundColor: '#610C11',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#D4AF37',
  },
  tagPillText: {
    color: '#FFF4D6',
    fontWeight: '600',
  },
  locationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  templeIcon: {
    marginRight: 6,
  },
  locationText: {
    color: '#F4D068',
    fontWeight: '600',
  },
  titleText: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  subtitleText: {
    fontFamily: 'serif',
    color: '#4B5563',
    fontWeight: '500',
  },
  detailsGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#F0EBE1',
  },
  detailItemRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  detailIcon: {
    marginRight: 8,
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
    fontFamily: 'PlusJakartaSans_700Bold',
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
  socialProofStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 9,
    backgroundColor: '#F9F5EC',
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#EFE6D2',
  },
  socialProofItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingHorizontal: 2,
  },
  socialIcon: {
    marginRight: 4,
  },
  socialProofText: {
    color: '#4B5563',
    fontWeight: '500',
    flexShrink: 1,
  },
  socialProofTextBold: {
    color: '#A21C22',
    fontWeight: '700',
    flexShrink: 1,
  },
  socialProofDivider: {
    width: 1,
    height: 16,
    backgroundColor: '#D4C7A5',
    marginHorizontal: 3,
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
  bottomBarPriceLabel: {
    color: '#64748B',
    fontWeight: '500',
  },
  bottomBarPriceValue: {
    fontFamily: 'PlusJakartaSans_700Bold',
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
