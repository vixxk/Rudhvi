import React, { useEffect, useState, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
  Modal,
  Alert,
  ActivityIndicator,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { PoojaVideoPlayer } from '../../common/VideoPreviewPlayer';
import { useResponsive } from '../../../../theme/useResponsive';
import { useAuth } from '../../../../context/AuthContext';
import { useWallet } from '../../../../context/WalletContext';
import { fetchUserPujaBookings, requestRefundOrCancelApi } from '../../../../api/apiClient';
import { PujaBookingRecord } from '../../../../types/pujaBooking';
import { getS3ImageUrl } from '../../../../utils/s3';
import { useSSE } from '../../../../utils/useSSE';
import { BookingListSkeleton } from '../../common/Skeleton';
import DivineConfirmModal from '../../common/DivineConfirmModal';
import InAppWebViewModal from '../../../common/InAppWebViewModal';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { getPaymentTranslation } from '../../../../i18n/paymentTranslations';

interface MyBookingsViewProps {
  moduleType?: 'puja' | 'chadhava';
  onBack: () => void;
  onExploreMore: () => void;
  onOpenSubscriptions?: () => void;
  currentLanguage?: string;
  focusBookingId?: string;
}

interface ActiveMedia {
  url: string;
  title: string;
  isImage: boolean;
}

const isImageUrl = (url: string): boolean => {
  const clean = url.split('?')[0].toLowerCase();
  return (
    clean.endsWith('.jpg') ||
    clean.endsWith('.jpeg') ||
    clean.endsWith('.png') ||
    clean.endsWith('.webp') ||
    clean.endsWith('.gif') ||
    clean.endsWith('.heic') ||
    clean.startsWith('data:image/')
  );
};

const formatReadableDate = (raw?: string): string => {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  if (/^\d{4}-\d{2}-\d{2}/.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      });
    }
  }
  return trimmed;
};

const getStatusBadgeTheme = (rawStatus: string) => {
  const s = (rawStatus || '').toLowerCase();
  if (s === 'completed') {
    return { bg: '#DCFCE7', text: '#15803D', border: '#BBF7D0' };
  }
  if (s === 'prasad shipped' || s === 'seva performed') {
    return { bg: '#DBEAFE', text: '#1D4ED8', border: '#BFDBFE' };
  }
  if (s === 'sankalp chanted' || s === 'prasad packing') {
    return { bg: '#FEF3C7', text: '#B45309', border: '#FDE68A' };
  }
  return { bg: '#FFEDD5', text: '#9A3412', border: '#FED7AA' };
};

export const MyBookingsView: React.FC<MyBookingsViewProps> = ({
  moduleType,
  onBack,
  onExploreMore,
  onOpenSubscriptions,
  currentLanguage = 'English',
  focusBookingId,
}) => {
  const isChadhava = moduleType === 'chadhava';
  const revStrings = getRevisionTranslation(currentLanguage);
  const pt = getPaymentTranslation(currentLanguage);
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { refreshBalance } = useWallet();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const userId = user?.userId || 'default_user';
  const { latestMessage } = useSSE(userId);

  const [bookings, setBookings] = useState<PujaBookingRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [activeMedia, setActiveMedia] = useState<ActiveMedia | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [highlightedBookingId, setHighlightedBookingId] = useState<string>('');
  const [refundTargetBooking, setRefundTargetBooking] = useState<PujaBookingRecord | null>(null);
  const [isRefunding, setIsRefunding] = useState(false);
  const [refundFeedback, setRefundFeedback] = useState<{ title: string; message: string; isError?: boolean } | null>(null);
  const [trackingWebModal, setTrackingWebModal] = useState<{ visible: boolean; url: string; title: string }>({
    visible: false,
    url: '',
    title: '',
  });
  const scrollViewRef = useRef<React.ElementRef<typeof ScrollView> | null>(null);
  const cardOffsetsRef = useRef<Record<string, number>>({});
  const appliedFocusRef = useRef<string>('');

  const translateFulfilmentStatus = (rawStatus?: string): string => {
    switch (rawStatus) {
      case 'Sankalp Chanted':
        return revStrings.statusSankalpChanted;
      case 'Seva Performed':
        return revStrings.statusSevaPerformed;
      case 'Prasad Packing':
        return revStrings.statusPrasadPacking;
      case 'Prasad Shipped':
        return revStrings.statusPrasadShipped;
      case 'Completed':
        return revStrings.statusCompleted;
      default:
        return revStrings.statusConfirmed;
    }
  };

  const loadBookings = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setIsLoading(true);

      const res = await fetchUserPujaBookings(userId, user?.mobileNumber);
      const list = res?.data?.bookings || res?.data || [];
      const arr = Array.isArray(list) ? list : [];
      const scoped =
        moduleType === 'chadhava'
          ? arr.filter((b: any) => String(b.moduleType || '').toLowerCase() === 'chadhava')
          : moduleType === 'puja'
          ? arr.filter((b: any) => String(b.moduleType || '').toLowerCase() !== 'chadhava')
          : arr;
      setBookings(scoped);
    } catch {
      setBookings([]);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, [userId]);

  const handleConfirmRefundBooking = async () => {
    if (!refundTargetBooking || isRefunding) return;
    setIsRefunding(true);
    try {
      const refId = String(refundTargetBooking._id || '');
      const res = await requestRefundOrCancelApi({
        userId,
        referenceType: 'PujaBooking',
        referenceId: refId,
        reason: 'Cancelled by devotee from My Bookings',
      });
      setRefundTargetBooking(null);
      if (res?.success) {
        await Promise.all([loadBookings(true), refreshBalance()]).catch(() => {});
        setRefundFeedback({
          title: pt.refundSuccessTitle,
          message: res?.message || 'Booking cancelled and refund initiated.',
        });
      } else {
        setRefundFeedback({
          title: pt.cfFailedTitle,
          message: res?.message || 'Unable to process cancellation right now.',
          isError: true,
        });
      }
    } catch (err: any) {
      setRefundTargetBooking(null);
      setRefundFeedback({
        title: pt.cfFailedTitle,
        message: err?.message || 'Unable to process cancellation right now.',
        isError: true,
      });
    } finally {
      setIsRefunding(false);
    }
  };

  useEffect(() => {
    if (
      latestMessage?.type === 'chadhava_status_update' ||
      latestMessage?.type === 'puja_status_update'
    ) {
      loadBookings(true);
    }
  }, [latestMessage]);

  useEffect(() => {
    if (!focusBookingId || isLoading || bookings.length === 0) return;
    const cleanTarget = String(focusBookingId).replace(/^#?(CHD|RPU|PUJ)-?/i, '').toLowerCase();
    if (!cleanTarget || appliedFocusRef.current === cleanTarget) return;

    const matched = bookings.find((b) => {
      const idStr = String(b._id || '').toLowerCase();
      return (
        idStr === cleanTarget ||
        (cleanTarget.length >= 4 && idStr.endsWith(cleanTarget))
      );
    });
    if (!matched) return;
    const matchedId = String(matched._id || '');
    appliedFocusRef.current = cleanTarget;
    setHighlightedBookingId(matchedId);

    const scrollTimer = setTimeout(() => {
      const y = cardOffsetsRef.current[matchedId];
      if (typeof y === 'number') {
        scrollViewRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
      }
    }, 180);
    const clearTimer = setTimeout(() => setHighlightedBookingId(''), 3600);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [focusBookingId, isLoading, bookings]);

  const handleOpenMedia = (mediaUrl: string, title: string, isImage: boolean) => {
    const resolved = getS3ImageUrl(mediaUrl);
    if (!resolved) return;
    setActiveMedia({ url: resolved, title, isImage });
  };

  const handleDownloadMedia = async (mediaUrl: string, bookingId: string, isImage: boolean) => {
    const resolved = getS3ImageUrl(mediaUrl);
    if (!resolved) return;
    try {
      setDownloadingId(bookingId);
      const cleanPath = resolved.split('?')[0];
      const extMatch = cleanPath.match(/\.([a-zA-Z0-9]+)$/);
      const ext = extMatch ? extMatch[1].toLowerCase() : isImage ? 'jpg' : 'mp4';
      const targetFile = new File(Paths.cache, `pooja_media_${Date.now()}.${ext}`);
      const downloaded = await File.downloadFileAsync(resolved, targetFile);
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(downloaded.uri, {
          dialogTitle: isImage ? 'Save Pooja Photo' : 'Save Pooja Video',
        });
      } else {
        Alert.alert('Downloaded', 'Pooja media saved to device cache.');
      }
    } catch {
      Alert.alert('Download Failed', 'Could not download the pooja video right now. Please try again.');
    } finally {
      setDownloadingId(null);
    }
  };

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View
        style={[
          styles.header,
          { paddingHorizontal: horizontalPadding, height: scaleHeight(54) },
        ]}
      >
        <TouchableOpacity
          onPress={onBack}
          style={[styles.backBtn, { width: scaleWidth(36), height: scaleWidth(36) }]}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color="#800000" />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { fontSize: scaleFont(18) }]}>
          {isChadhava ? revStrings.myOfferingsTitle : 'My Puja Bookings'}
        </Text>
        <View style={{ width: scaleWidth(36) }} />
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: scaleHeight(12),
          paddingBottom: Math.max(insets.bottom, scaleHeight(24)),
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadBookings(true)}
            colors={['#800000']}
            tintColor="#800000"
          />
        }
      >
        {isChadhava && onOpenSubscriptions && (
          <TouchableOpacity
            onPress={onOpenSubscriptions}
            activeOpacity={0.85}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              backgroundColor: '#FAF5EA',
              borderWidth: 1,
              borderColor: '#E8DCB8',
              borderRadius: scaleWidth(12),
              paddingHorizontal: scaleWidth(14),
              paddingVertical: scaleHeight(10),
              marginBottom: scaleHeight(12),
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(8), flex: 1 }}>
              <Ionicons name="repeat-outline" size={scaleFont(17)} color="#800000" />
              <Text style={{ fontSize: scaleFont(13), fontWeight: '700', color: '#800000' }}>
                {revStrings.subscriptionsShortcut}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={scaleFont(16)} color="#800000" />
          </TouchableOpacity>
        )}

        {isLoading ? (
          <BookingListSkeleton />
        ) : bookings.length === 0 ? (
          <View style={[styles.emptyCard, { padding: scaleWidth(24), borderRadius: scaleWidth(16) }]}>
            <Ionicons name="flower-outline" size={scaleFont(42)} color="#D97706" />
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(17), marginTop: scaleHeight(10) }]}>
              {isChadhava ? revStrings.noOfferingsYet : 'No Puja Bookings Yet'}
            </Text>
            <Text style={[styles.emptySubtitle, { fontSize: scaleFont(13), marginTop: scaleHeight(6) }]}>
              {isChadhava
                ? 'Offer your first temple Chadhava or start a recurring seva subscription to track ritual proof here.'
                : 'Book your first sacred temple puja to receive Sankalp blessings and pooja video updates here.'}
            </Text>
            <TouchableOpacity
              style={[
                styles.exploreBtn,
                {
                  marginTop: scaleHeight(16),
                  paddingHorizontal: scaleWidth(20),
                  paddingVertical: scaleHeight(10),
                  borderRadius: scaleWidth(10),
                },
              ]}
              onPress={onExploreMore}
              activeOpacity={0.85}
            >
              <Text style={[styles.exploreBtnText, { fontSize: scaleFont(13.5) }]}>
                {isChadhava ? revStrings.offerChadhavaNow : 'Explore Pujas'}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          bookings.map((booking) => {
            const shortId = `#${isChadhava ? 'CHD' : 'PUJ'}-${String(booking._id || '').slice(-6).toUpperCase()}`;
            const rawFulfilment =
              booking.fulfilmentStatus ||
              (booking.status === 'completed'
                ? 'Completed'
                : booking.status === 'pending'
                ? 'Pending'
                : 'Confirmed');
            const statusText = isChadhava
              ? translateFulfilmentStatus(rawFulfilment)
              : booking.status === 'completed'
              ? revStrings.statusCompleted
              : booking.status === 'pending'
              ? 'Pending'
              : revStrings.statusConfirmed;
            const statusTheme = getStatusBadgeTheme(rawFulfilment);

            // Resolve both proof photo & proof video cleanly (plus backward compatibility if photo URL was stored in proofVideoUrl)
            const rawProofImg = booking.proofImageUrl ? getS3ImageUrl(booking.proofImageUrl) : '';
            const rawProofVid = booking.proofVideoUrl ? getS3ImageUrl(booking.proofVideoUrl) : '';
            const vidSlotIsImage = Boolean(rawProofVid && isImageUrl(rawProofVid));
            const resolvedPhotoUrl = rawProofImg || (vidSlotIsImage ? rawProofVid : '');
            const resolvedVideoUrl = vidSlotIsImage ? '' : rawProofVid;
            const isDownloadingPhoto = downloadingId === `${booking._id}_img`;
            const isDownloadingVideo = downloadingId === `${booking._id}_vid`;

            const chadhavaSteps =
              booking.requiresShipping || booking.courierPartner || booking.awbTracking
                ? ['Confirmed', 'Sankalp Chanted', 'Seva Performed', 'Prasad Packing', 'Prasad Shipped', 'Completed']
                : ['Confirmed', 'Sankalp Chanted', 'Seva Performed', 'Completed'];
            const currentStepIdx = Math.max(0, chadhavaSteps.indexOf(rawFulfilment));
            const formattedDate = formatReadableDate(booking.pujaDate);
            const offeringLines = Array.isArray(booking.selectedPackages) ? booking.selectedPackages : [];
            const bookingKey = String(booking._id || '');
            const isHighlighted = Boolean(highlightedBookingId && highlightedBookingId === bookingKey);

            return (
              <View
                key={bookingKey}
                onLayout={(e) => {
                  cardOffsetsRef.current[bookingKey] = e.nativeEvent.layout.y;
                }}
                style={[
                  styles.bookingCard,
                  {
                    padding: scaleWidth(16),
                    borderRadius: scaleWidth(16),
                    marginBottom: scaleHeight(14),
                    borderColor: isHighlighted ? '#D97706' : '#EFEBE4',
                    borderWidth: isHighlighted ? 2 : 1,
                    backgroundColor: isHighlighted ? '#FFFDF7' : '#FFFFFF',
                  },
                ]}
              >
                <View style={styles.cardTopRow}>
                  <View style={{ flex: 1, marginRight: scaleWidth(8) }}>
                    <Text style={[styles.bookingIdText, { fontSize: scaleFont(11) }]}>
                      {shortId}{formattedDate ? ` • ${formattedDate}` : ''}
                    </Text>
                    <Text style={[styles.pujaTitle, { fontSize: scaleFont(16), marginTop: scaleHeight(2) }]}>
                      {booking.pujaTitle}
                    </Text>
                    <Text style={[styles.templeText, { fontSize: scaleFont(12), marginTop: scaleHeight(2) }]}>
                      {booking.templeLocation}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: statusTheme.bg,
                        borderWidth: 1,
                        borderColor: statusTheme.border,
                        paddingHorizontal: scaleWidth(10),
                        paddingVertical: scaleHeight(4),
                        borderRadius: scaleWidth(12),
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { fontSize: scaleFont(11), color: statusTheme.text },
                      ]}
                    >
                      {statusText}
                    </Text>
                  </View>
                </View>

                {/* Chadhava Live Status Progress Timeline */}
                {isChadhava && (
                  <View
                    style={{
                      marginTop: scaleHeight(10),
                      paddingVertical: scaleHeight(8),
                      paddingHorizontal: scaleWidth(10),
                      backgroundColor: '#FAF5EA',
                      borderRadius: scaleWidth(10),
                      borderWidth: 1,
                      borderColor: '#E8DCB8',
                    }}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                      {chadhavaSteps.map((stepKey, idx) => {
                        const done = rawFulfilment === 'Completed' || idx <= currentStepIdx;
                        const isLast = idx === chadhavaSteps.length - 1;
                        return (
                          <React.Fragment key={stepKey}>
                            <View style={{ alignItems: 'center', width: `${100 / (chadhavaSteps.length * 1.4)}%` as any }}>
                              <View
                                style={{
                                  width: scaleWidth(18),
                                  height: scaleWidth(18),
                                  borderRadius: scaleWidth(9),
                                  backgroundColor: done ? '#800000' : '#E7E5E4',
                                  alignItems: 'center',
                                  justifyContent: 'center',
                                }}
                              >
                                {done ? (
                                  <Ionicons name="checkmark" size={scaleFont(11)} color="#FFFFFF" />
                                ) : (
                                  <View
                                    style={{
                                      width: scaleWidth(5),
                                      height: scaleWidth(5),
                                      borderRadius: scaleWidth(2.5),
                                      backgroundColor: '#A8A29E',
                                    }}
                                  />
                                )}
                              </View>
                              <Text
                                numberOfLines={2}
                                style={{
                                  fontSize: scaleFont(8.5),
                                  textAlign: 'center',
                                  marginTop: scaleHeight(3),
                                  color: done ? '#800000' : '#78716C',
                                  fontWeight: done ? '700' : '500',
                                }}
                              >
                                {translateFulfilmentStatus(stepKey)}
                              </Text>
                            </View>
                            {!isLast && (
                              <View
                                style={{
                                  flex: 1,
                                  height: 2,
                                  backgroundColor: idx < currentStepIdx || rawFulfilment === 'Completed' ? '#800000' : '#E7E5E4',
                                  marginBottom: scaleHeight(14),
                                }}
                              />
                            )}
                          </React.Fragment>
                        );
                      })}
                    </View>
                  </View>
                )}

                <View style={[styles.divider, { marginVertical: scaleHeight(10) }]} />

                {isChadhava && offeringLines.length > 0 ? (
                  <View style={{ gap: scaleHeight(4) }}>
                    <View style={styles.metaRow}>
                      <Text style={[styles.metaLabel, { fontSize: scaleFont(12), fontWeight: '700', color: '#1C1917' }]}>
                        {revStrings.chadhavaOfferingsSummaryLabel}:
                      </Text>
                      <Text style={[styles.amountText, { fontSize: scaleFont(14) }]}>
                        ₹{booking.totalAmount}
                      </Text>
                    </View>
                    {offeringLines.map((line, lIdx) => (
                      <View key={`${line.id}-${lIdx}`} style={styles.metaRow}>
                        <Text style={[styles.metaLabel, { fontSize: scaleFont(12), flex: 1 }]} numberOfLines={1}>
                          • {line.name} × {line.quantity || 1}
                          {line.purchaseType === 'subscription' ? ` (${line.billingCycle || 'Monthly'})` : ''}
                        </Text>
                        <Text style={[styles.metaValue, { fontSize: scaleFont(12) }]}>
                          ₹{Number(line.price || 0) * Number(line.quantity || 1)}
                        </Text>
                      </View>
                    ))}
                  </View>
                ) : (
                  <View style={styles.metaRow}>
                    <Text style={[styles.metaLabel, { fontSize: scaleFont(12) }]}>
                      {isChadhava ? `${revStrings.chadhavaOfferingsSummaryLabel}: ` : 'Package: '}
                      <Text style={styles.metaValue}>{booking.selectedPackage?.name || 'Standard'}</Text>
                    </Text>
                    <Text style={[styles.amountText, { fontSize: scaleFont(14) }]}>
                      ₹{booking.totalAmount}
                    </Text>
                  </View>
                )}

                {Array.isArray(booking.devotees) && booking.devotees.length > 0 && (
                  <Text style={[styles.devoteesText, { fontSize: scaleFont(12), marginTop: scaleHeight(4) }]}>
                    Devotees: {booking.devotees.map((d) => d.name).filter(Boolean).join(', ')}
                  </Text>
                )}

                {/* Optional Prasad Courier Tracking Strip */}
                {(booking.courierPartner || booking.awbTracking || booking.trackingLink) && (
                  <View
                    style={{
                      marginTop: scaleHeight(8),
                      padding: scaleWidth(10),
                      borderRadius: scaleWidth(10),
                      backgroundColor: '#EFF6FF',
                      borderWidth: 1,
                      borderColor: '#BFDBFE',
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: scaleWidth(8),
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: scaleFont(11.5), fontWeight: '700', color: '#1E3A8A' }}>
                        {booking.courierPartner || 'Prasad Courier'}
                        {booking.awbTracking ? ` • ${booking.awbTracking}` : ''}
                      </Text>
                    </View>
                    {booking.trackingLink ? (
                      <TouchableOpacity
                        onPress={() => {
                          const raw = String(booking.trackingLink || '').trim();
                          const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
                          setTrackingWebModal({
                            visible: true,
                            url,
                            title: booking.courierPartner || 'Prasad Tracking',
                          });
                        }}
                        style={{
                          paddingHorizontal: scaleWidth(10),
                          paddingVertical: scaleHeight(5),
                          borderRadius: scaleWidth(8),
                          backgroundColor: '#1D4ED8',
                        }}
                      >
                        <Text style={{ fontSize: scaleFont(11), fontWeight: '700', color: '#FFFFFF' }}>
                          Track →
                        </Text>
                      </TouchableOpacity>
                    ) : null}
                  </View>
                )}

                {/* Proof Photo & Proof Video Section */}
                {resolvedPhotoUrl || resolvedVideoUrl ? (
                  <View style={{ gap: scaleHeight(10), marginTop: scaleHeight(12) }}>
                    {resolvedPhotoUrl ? (
                      <View
                        style={[
                          styles.mediaBox,
                          { padding: scaleWidth(12), borderRadius: scaleWidth(12) },
                        ]}
                      >
                        <View style={styles.mediaHeaderRow}>
                          <Ionicons name="image" size={scaleFont(18)} color="#800000" />
                          <Text style={[styles.mediaTitle, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(6) }]}>
                            {isChadhava ? revStrings.chadhavaProofPhotoLabel : 'Pooja Photo'}
                          </Text>
                        </View>
                        <Image
                          source={{ uri: resolvedPhotoUrl }}
                          style={{
                            width: '100%',
                            height: scaleHeight(160),
                            borderRadius: scaleWidth(8),
                            marginTop: scaleHeight(8),
                          }}
                          resizeMode="stretch"
                        />
                        <View style={[styles.mediaActionsRow, { marginTop: scaleHeight(10), gap: scaleWidth(8) }]}>
                          <TouchableOpacity
                            style={[
                              styles.watchBtn,
                              { flex: 1, paddingVertical: scaleHeight(10), borderRadius: scaleWidth(10) },
                            ]}
                            onPress={() => handleOpenMedia(resolvedPhotoUrl, booking.pujaTitle, true)}
                            activeOpacity={0.85}
                          >
                            <Ionicons name="expand-outline" size={scaleFont(18)} color="#FFFFFF" />
                            <Text style={[styles.watchBtnText, { fontSize: scaleFont(13), marginLeft: scaleWidth(6) }]}>
                              {revStrings.chadhavaViewPhotoBtn}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[
                              styles.downloadBtn,
                              { paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(10), borderRadius: scaleWidth(10) },
                            ]}
                            onPress={() => handleDownloadMedia(resolvedPhotoUrl, `${booking._id}_img`, true)}
                            disabled={isDownloadingPhoto}
                            activeOpacity={0.85}
                          >
                            {isDownloadingPhoto ? (
                              <ActivityIndicator size="small" color="#800000" />
                            ) : (
                              <>
                                <Ionicons name="download-outline" size={scaleFont(17)} color="#800000" />
                                <Text style={[styles.downloadBtnText, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(4) }]}>
                                  {revStrings.chadhavaDownloadBtn}
                                </Text>
                              </>
                            )}
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : null}

                    {resolvedVideoUrl ? (
                      <View
                        style={[
                          styles.mediaBox,
                          { padding: scaleWidth(12), borderRadius: scaleWidth(12) },
                        ]}
                      >
                        <View style={styles.mediaHeaderRow}>
                          <Ionicons name="videocam" size={scaleFont(18)} color="#800000" />
                          <Text style={[styles.mediaTitle, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(6) }]}>
                            {isChadhava ? revStrings.chadhavaProofVideoLabel : 'Pooja Video'}
                          </Text>
                        </View>
                        <View style={[styles.mediaActionsRow, { marginTop: scaleHeight(10), gap: scaleWidth(8) }]}>
                          <TouchableOpacity
                            style={[
                              styles.watchBtn,
                              { flex: 1, paddingVertical: scaleHeight(10), borderRadius: scaleWidth(10) },
                            ]}
                            onPress={() => handleOpenMedia(resolvedVideoUrl, booking.pujaTitle, false)}
                            activeOpacity={0.85}
                          >
                            <Ionicons name="play-circle" size={scaleFont(18)} color="#FFFFFF" />
                            <Text style={[styles.watchBtnText, { fontSize: scaleFont(13), marginLeft: scaleWidth(6) }]}>
                              {isChadhava ? revStrings.chadhavaWatchVideoBtn : 'Watch Pooja Video'}
                            </Text>
                          </TouchableOpacity>
                          <TouchableOpacity
                            style={[
                              styles.downloadBtn,
                              { paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(10), borderRadius: scaleWidth(10) },
                            ]}
                            onPress={() => handleDownloadMedia(resolvedVideoUrl, `${booking._id}_vid`, false)}
                            disabled={isDownloadingVideo}
                            activeOpacity={0.85}
                          >
                            {isDownloadingVideo ? (
                              <ActivityIndicator size="small" color="#800000" />
                            ) : (
                              <>
                                <Ionicons name="download-outline" size={scaleFont(17)} color="#800000" />
                                <Text style={[styles.downloadBtnText, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(4) }]}>
                                  {revStrings.chadhavaDownloadBtn}
                                </Text>
                              </>
                            )}
                          </TouchableOpacity>
                        </View>
                      </View>
                    ) : null}
                  </View>
                ) : !isChadhava ? (
                  <View
                    style={[
                      styles.pendingMediaBox,
                      {
                        marginTop: scaleHeight(12),
                        padding: scaleWidth(10),
                        borderRadius: scaleWidth(10),
                      },
                    ]}
                  >
                    <Ionicons name="time-outline" size={scaleFont(16)} color="#92400E" />
                    <Text style={[styles.pendingMediaText, { fontSize: scaleFont(11.5), marginLeft: scaleWidth(6) }]}>
                      Pooja video will appear here once uploaded by the temple.
                    </Text>
                  </View>
                ) : null}

                {/* Payment Metadata & Refund/Cancel Action */}
                <View
                  style={{
                    marginTop: scaleHeight(10),
                    paddingTop: scaleHeight(8),
                    borderTopWidth: 1,
                    borderTopColor: '#F3EEE7',
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: scaleWidth(6),
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: scaleFont(11), color: '#57534E', fontWeight: '600' }}>
                      {(booking.paymentStatus || (booking.status === 'cancelled' ? 'Cancelled' : 'Paid'))} • {booking.paymentMethod || 'Online'}
                      {Number(booking.refundedAmount || 0) > 0 ? ` • Refunded ₹${booking.refundedAmount}` : ''}
                    </Text>
                    {(booking.cfPaymentId || booking.gatewayRef || booking.paymentOrderId) ? (
                      <Text style={{ fontSize: scaleFont(10), color: '#78716C', marginTop: 2 }} numberOfLines={1}>
                        Ref: {booking.cfPaymentId || booking.gatewayRef || booking.paymentOrderId}
                      </Text>
                    ) : null}
                  </View>

                  {(rawFulfilment === 'Pending' || rawFulfilment === 'Confirmed') &&
                    booking.status !== 'completed' &&
                    booking.status !== 'cancelled' &&
                    booking.paymentStatus !== 'Refunded' && (
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setRefundTargetBooking(booking)}
                        style={{
                          paddingHorizontal: scaleWidth(10),
                          paddingVertical: scaleHeight(6),
                          borderRadius: scaleWidth(8),
                          borderWidth: 1,
                          borderColor: '#DC2626',
                          backgroundColor: '#FEF2F2',
                        }}
                      >
                        <Text style={{ fontSize: scaleFont(11), fontWeight: '700', color: '#B91C1C' }}>
                          {pt.cancelAndRefundBtn}
                        </Text>
                      </TouchableOpacity>
                    )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <DivineConfirmModal
        visible={Boolean(refundTargetBooking)}
        onClose={() => (isRefunding ? undefined : setRefundTargetBooking(null))}
        onConfirm={handleConfirmRefundBooking}
        title={pt.confirmCancelRefundTitle}
        message={pt.confirmCancelRefundMsg}
        confirmText={pt.confirmCancelYes}
        cancelText={pt.confirmCancelNo}
        iconName="refresh-circle-outline"
        iconColor="#DC2626"
        iconBg="#FEF2F2"
        isDestructive
      />

      <DivineConfirmModal
        visible={Boolean(refundFeedback)}
        onClose={() => setRefundFeedback(null)}
        onConfirm={() => setRefundFeedback(null)}
        title={refundFeedback?.title || pt.refundSuccessTitle}
        message={refundFeedback?.message || ''}
        iconName={refundFeedback?.isError ? 'alert-circle-outline' : 'checkmark-circle-outline'}
        iconColor={refundFeedback?.isError ? '#C62828' : '#2E7D32'}
        iconBg={refundFeedback?.isError ? '#FFEBEE' : '#E8F5E9'}
        confirmText={pt.cfDoneContinue}
        singleButton
      />

      {/* In-App Video / Photo Player Modal */}
      <Modal
        visible={Boolean(activeMedia)}
        transparent
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        animationType="fade"
        onRequestClose={() => setActiveMedia(null)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalContent,
              {
                paddingTop: Math.max(insets.top, scaleHeight(16)),
                paddingBottom: Math.max(insets.bottom, scaleHeight(20)),
                paddingHorizontal: scaleWidth(16),
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, marginRight: scaleWidth(12) }}>
                <Text style={[styles.modalTitle, { fontSize: scaleFont(16) }]} numberOfLines={1}>
                  {activeMedia?.title || (activeMedia?.isImage ? 'Pooja Photo' : 'Pooja Video')}
                </Text>
                <Text style={[styles.modalSubtitle, { fontSize: scaleFont(12) }]}>
                  {isChadhava
                    ? activeMedia?.isImage
                      ? revStrings.chadhavaProofPhotoLabel
                      : revStrings.chadhavaProofVideoLabel
                    : activeMedia?.isImage
                    ? 'Pooja Photo'
                    : 'Pooja Video'}
                </Text>
              </View>
              <TouchableOpacity
                onPress={() => setActiveMedia(null)}
                style={styles.modalCloseBtn}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={scaleFont(24)} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={styles.playerWrapper}>
              {activeMedia &&
                (activeMedia.isImage ? (
                  <Image
                    source={{ uri: activeMedia.url }}
                    style={styles.fullImage}
                    resizeMode="contain"
                  />
                ) : (
                  <PoojaVideoPlayer
                    key={activeMedia.url}
                    uri={activeMedia.url}
                    currentLanguage={currentLanguage}
                    style={styles.videoPlayer}
                  />
                ))}
            </View>

            {activeMedia && (
              <TouchableOpacity
                style={[
                  styles.modalDownloadBtn,
                  {
                    marginTop: scaleHeight(16),
                    paddingVertical: scaleHeight(12),
                    borderRadius: scaleWidth(12),
                  },
                ]}
                onPress={() =>
                  handleDownloadMedia(
                    activeMedia.url,
                    `modal_${activeMedia.title}`,
                    activeMedia.isImage
                  )
                }
                disabled={Boolean(downloadingId)}
                activeOpacity={0.85}
              >
                {downloadingId ? (
                  <ActivityIndicator size="small" color="#800000" />
                ) : (
                  <>
                    <Ionicons name="download-outline" size={scaleFont(19)} color="#800000" />
                    <Text style={[styles.modalDownloadText, { fontSize: scaleFont(14), marginLeft: scaleWidth(8) }]}>
                      {revStrings.chadhavaDownloadBtn} {isChadhava
                        ? activeMedia.isImage
                          ? revStrings.chadhavaProofPhotoLabel
                          : revStrings.chadhavaProofVideoLabel
                        : activeMedia.isImage
                        ? 'Pooja Photo'
                        : 'Pooja Video'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>

      <InAppWebViewModal
        visible={trackingWebModal.visible}
        url={trackingWebModal.url}
        title={trackingWebModal.title}
        onClose={() => setTrackingWebModal({ visible: false, url: '', title: '' })}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF7F2',
    borderBottomWidth: 1,
    borderBottomColor: '#EFEBE4',
  },
  backBtn: {
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE4',
    alignItems: 'center',
    marginTop: 24,
  },
  emptyTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1C1917',
  },
  emptySubtitle: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#57534E',
    textAlign: 'center',
    lineHeight: 19,
  },
  exploreBtn: {
    backgroundColor: '#800000',
  },
  exploreBtnText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  bookingCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE4',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  bookingIdText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#A16207',
  },
  pujaTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1C1917',
  },
  templeText: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#57534E',
  },
  statusBadge: {
    alignSelf: 'flex-start',
  },
  statusCompleted: {
    backgroundColor: '#DCFCE7',
  },
  statusConfirmed: {
    backgroundColor: '#FFEDD5',
  },
  statusText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3EFE9',
  },
  metaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaLabel: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#57534E',
  },
  metaValue: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#1C1917',
  },
  amountText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  devoteesText: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#44403C',
  },
  mediaBox: {
    backgroundColor: '#FFFBEB',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  mediaHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  mediaTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  mediaActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  watchBtn: {
    backgroundColor: '#800000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  watchBtnText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  downloadBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#800000',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadBtnText: {
    color: '#800000',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  pendingMediaBox: {
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#EFEBE4',
    flexDirection: 'row',
    alignItems: 'center',
  },
  pendingMediaText: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#78716C',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.94)',
  },
  modalContent: {
    flex: 1,
    justifyContent: 'space-between',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    color: '#FFFFFF',
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
  },
  modalSubtitle: {
    color: '#D6D3D1',
    fontFamily: 'PlusJakartaSans_400Regular',
    marginTop: 2,
  },
  modalCloseBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playerWrapper: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    marginVertical: 16,
  },
  videoPlayer: {
    width: '100%',
    height: '100%',
  },
  fullImage: {
    width: '100%',
    height: '100%',
  },
  modalDownloadBtn: {
    backgroundColor: '#FFFBEB',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalDownloadText: {
    color: '#800000',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
});
