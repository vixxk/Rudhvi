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

export interface PujaDetailsData {
  id?: string;
  title?: string;
  subtitle?: string;
  templeLocation?: string;
  pujaDate?: string;
  bookingEndsIn?: string;
  price?: number;
  image?: any;
  category?: string;
  benefits?: string;
  tagline?: string;
}

interface PujaDetailsViewProps {
  strings: PujaTranslationDictionary;
  puja?: PujaDetailsData;
  onSelectPackage: () => void;
}

export const PujaDetailsView: React.FC<PujaDetailsViewProps> = ({
  strings,
  puja,
  onSelectPackage,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  const displayTitle = puja?.title || strings.pujaMaaTaraTitle;
  const displaySubtitle = puja?.subtitle || strings.pujaMaaTaraSubtitle;
  const displayLocation = puja?.templeLocation || 'Tarapith, West Bengal';
  const displayDate = puja?.pujaDate || strings.pujaDateValue;
  const displayPrice = puja?.price || 799;
  const displayImage = puja?.image || require('../../../../../assets/puja/maa_tara.jpg');

  const bottomBarPaddingBottom = Math.max(insets.bottom, scaleHeight(14));
  const bottomBarTotalHeight = scaleHeight(48) + scaleHeight(12) + bottomBarPaddingBottom;

  // Live countdown state
  const [timeLeft, setTimeLeft] = useState({
    days: 22,
    hours: 12,
    minutes: 16,
    seconds: 3,
  });

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev.seconds > 0) {
          return { ...prev, seconds: prev.seconds - 1 };
        }
        if (prev.minutes > 0) {
          return { ...prev, minutes: 59, seconds: 59 };
        }
        if (prev.hours > 0) {
          return { ...prev, hours: prev.hours - 1, minutes: 59, seconds: 59 };
        }
        if (prev.days > 0) {
          return { ...prev, days: prev.days - 1, hours: 23, minutes: 59, seconds: 59 };
        }
        return prev;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, []);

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

        {/* Hero Card Banner */}
        <View style={[styles.heroCard, { borderRadius: scaleWidth(16), marginBottom: scaleHeight(20) }]}>
          {/* Background puja image */}
          <Image
            source={displayImage}
            style={styles.heroBackgroundImage}
            resizeMode="cover"
          />
          {/* Rich Gradient Overlay */}
          <View style={styles.heroOverlay}>
            <View style={[styles.heroInnerBorder, { paddingHorizontal: scaleWidth(14), paddingTop: scaleHeight(14), paddingBottom: scaleHeight(16) }]}>
              {/* Gold Title */}
              <Text style={[styles.heroTitleGold, { fontSize: scaleFont(22), lineHeight: scaleFont(27) }]}>
                {displayTitle.toUpperCase()}
              </Text>
              <Text style={[styles.heroSubtitleGold, { fontSize: scaleFont(16), marginBottom: scaleHeight(6) }]}>
                Sacred Online Vedic Ritual
              </Text>

              {/* Decorative flourish */}
              <View style={styles.flourishRow}>
                <View style={styles.flourishLine} />
                <Text style={styles.flourishSymbol}>❖</Text>
                <View style={styles.flourishLine} />
              </View>

              <Text style={[styles.heroTagline, { fontSize: scaleFont(12), marginVertical: scaleHeight(6) }]}>
                {strings.pujaHeroTagline}
              </Text>

              {/* Tag Pills */}
              <View style={styles.tagPillsContainer}>
                <View style={styles.tagPillRow}>
                  <View style={[styles.tagPill, { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(4) }]}>
                    <Text style={[styles.tagPillText, { fontSize: scaleFont(10) }]}>{strings.pujaTagChants}</Text>
                  </View>
                  <View style={[styles.tagPill, { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(4) }]}>
                    <Text style={[styles.tagPillText, { fontSize: scaleFont(10) }]}>{strings.pujaTagNameGotra}</Text>
                  </View>
                </View>
                <View style={[styles.tagPill, { alignSelf: 'flex-start', marginTop: scaleHeight(6), paddingHorizontal: scaleWidth(12), paddingVertical: scaleHeight(4) }]}>
                  <Text style={[styles.tagPillText, { fontSize: scaleFont(10) }]}>{strings.pujaTagOfferings}</Text>
                </View>
              </View>

              {/* Temple Location Badge */}
              <View style={[styles.locationBadge, { marginTop: scaleHeight(10) }]}>
                <Text style={[styles.templeIcon, { fontSize: scaleFont(12) }]}>🛕</Text>
                <Text style={[styles.locationText, { fontSize: scaleFont(11), marginLeft: scaleWidth(4) }]}>{displayLocation}</Text>
              </View>
            </View>
          </View>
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
              style={[styles.detailValueBold, { fontSize: scaleFont(12), flexShrink: 1 }]}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.8}
            >
              {strings.pujaBookingEndsValue}
            </Text>
          </View>
        </View>

        {/* Booking Ends In Timer Box */}
        <View style={[styles.timerCard, { marginVertical: scaleHeight(18), borderRadius: scaleWidth(14), padding: scaleWidth(14) }]}>
          <Text style={[styles.timerCardTitle, { fontSize: scaleFont(12), marginBottom: scaleHeight(10) }]}>
            {strings.pujaBookingEndsIn}
          </Text>

          <View style={styles.timerColumnsRow}>
            {/* Days */}
            <View style={styles.timerUnit}>
              <Text style={[styles.timerValue, { fontSize: scaleFont(22) }]}>{format2Digits(timeLeft.days)}</Text>
              <Text style={[styles.timerLabel, { fontSize: scaleFont(9) }]}>{strings.days}</Text>
            </View>
            <View style={styles.timerSeparator} />

            {/* Hours */}
            <View style={styles.timerUnit}>
              <Text style={[styles.timerValue, { fontSize: scaleFont(22) }]}>{format2Digits(timeLeft.hours)}</Text>
              <Text style={[styles.timerLabel, { fontSize: scaleFont(9) }]}>{strings.hrs}</Text>
            </View>
            <View style={styles.timerSeparator} />

            {/* Minutes */}
            <View style={styles.timerUnit}>
              <Text style={[styles.timerValue, { fontSize: scaleFont(22) }]}>{format2Digits(timeLeft.minutes)}</Text>
              <Text style={[styles.timerLabel, { fontSize: scaleFont(9) }]}>{strings.min}</Text>
            </View>
            <View style={styles.timerSeparator} />

            {/* Seconds */}
            <View style={styles.timerUnit}>
              <Text style={[styles.timerValue, { fontSize: scaleFont(22) }]}>{format2Digits(timeLeft.seconds)}</Text>
              <Text style={[styles.timerLabel, { fontSize: scaleFont(9) }]}>{strings.sec}</Text>
            </View>
          </View>
        </View>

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
              {strings.pujaDevoteesParticipated}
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
              {strings.pujaSeatsAvailable}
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
            style={[styles.primaryButton, { height: scaleHeight(46), borderRadius: scaleWidth(23), paddingHorizontal: scaleWidth(20) }]}
            onPress={onSelectPackage}
            activeOpacity={0.88}
          >
            <Text style={[styles.primaryButtonText, { fontSize: scaleFont(14) }]}>
              {strings.selectPujaPackage}  →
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
    fontFamily: 'serif',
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
    fontFamily: 'serif',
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
