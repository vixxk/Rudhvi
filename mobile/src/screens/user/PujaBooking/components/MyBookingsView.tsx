import React, { useEffect, useState } from 'react';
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
import { VideoView, useVideoPlayer } from 'expo-video';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useResponsive } from '../../../../theme/useResponsive';
import { useAuth } from '../../../../context/AuthContext';
import { fetchUserPujaBookings } from '../../../../api/apiClient';
import { PujaBookingRecord } from '../../../../types/pujaBooking';
import { getS3ImageUrl } from '../../../../utils/s3';
import { NotificationListSkeleton } from '../../common/Skeleton';

interface MyBookingsViewProps {
  onBack: () => void;
  onExploreMore: () => void;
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
    clean.endsWith('.gif')
  );
};

const InAppVideoPlayer: React.FC<{ uri: string }> = ({ uri }) => {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.play();
  });

  return (
    <VideoView
      player={player}
      style={styles.videoPlayer}
      nativeControls
      allowsPictureInPicture
      contentFit="contain"
    />
  );
};

export const MyBookingsView: React.FC<MyBookingsViewProps> = ({
  onBack,
  onExploreMore,
}) => {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const userId = user?.userId || 'default_user';

  const [bookings, setBookings] = useState<PujaBookingRecord[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [activeMedia, setActiveMedia] = useState<ActiveMedia | null>(null);
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  const loadBookings = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setIsLoading(true);

      const res = await fetchUserPujaBookings(userId, user?.mobileNumber);
      const list = res?.data?.bookings || res?.data || [];
      setBookings(Array.isArray(list) ? list : []);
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
          My Puja Bookings
        </Text>
        <View style={{ width: scaleWidth(36) }} />
      </View>

      <ScrollView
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
        {isLoading ? (
          <NotificationListSkeleton />
        ) : bookings.length === 0 ? (
          <View style={[styles.emptyCard, { padding: scaleWidth(24), borderRadius: scaleWidth(16) }]}>
            <Ionicons name="flame-outline" size={scaleFont(42)} color="#D97706" />
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(17), marginTop: scaleHeight(10) }]}>
              No Puja Bookings Yet
            </Text>
            <Text style={[styles.emptySubtitle, { fontSize: scaleFont(13), marginTop: scaleHeight(6) }]}>
              Book your first sacred temple puja to receive Sankalp blessings and pooja video updates here.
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
                Explore Pujas
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          bookings.map((booking) => {
            const shortId = `#PUJ-${String(booking._id || '').slice(-6).toUpperCase()}`;
            const statusText =
              booking.status === 'completed'
                ? 'Completed'
                : booking.status === 'pending'
                ? 'Pending'
                : 'Confirmed';
            const isCompleted = booking.status === 'completed';
            const mediaUrl = booking.proofVideoUrl ? getS3ImageUrl(booking.proofVideoUrl) : '';
            const mediaIsImage = mediaUrl ? isImageUrl(mediaUrl) : false;
            const isDownloading = downloadingId === String(booking._id);

            return (
              <View
                key={booking._id}
                style={[
                  styles.bookingCard,
                  {
                    padding: scaleWidth(16),
                    borderRadius: scaleWidth(16),
                    marginBottom: scaleHeight(14),
                  },
                ]}
              >
                <View style={styles.cardTopRow}>
                  <View style={{ flex: 1, marginRight: scaleWidth(8) }}>
                    <Text style={[styles.bookingIdText, { fontSize: scaleFont(11) }]}>
                      {shortId} • {booking.pujaDate}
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
                      isCompleted ? styles.statusCompleted : styles.statusConfirmed,
                      { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(4), borderRadius: scaleWidth(12) },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { fontSize: scaleFont(11), color: isCompleted ? '#15803D' : '#9A3412' },
                      ]}
                    >
                      {statusText}
                    </Text>
                  </View>
                </View>

                <View style={[styles.divider, { marginVertical: scaleHeight(10) }]} />

                <View style={styles.metaRow}>
                  <Text style={[styles.metaLabel, { fontSize: scaleFont(12) }]}>
                    Package: <Text style={styles.metaValue}>{booking.selectedPackage?.name || 'Single'}</Text>
                  </Text>
                  <Text style={[styles.amountText, { fontSize: scaleFont(14) }]}>
                    ₹{booking.totalAmount}
                  </Text>
                </View>

                {Array.isArray(booking.devotees) && booking.devotees.length > 0 && (
                  <Text style={[styles.devoteesText, { fontSize: scaleFont(12), marginTop: scaleHeight(4) }]}>
                    Devotees: {booking.devotees.map((d) => d.name).filter(Boolean).join(', ')}
                  </Text>
                )}

                {/* Pooja Video / Photo Section */}
                {mediaUrl ? (
                  <View
                    style={[
                      styles.mediaBox,
                      {
                        marginTop: scaleHeight(12),
                        padding: scaleWidth(12),
                        borderRadius: scaleWidth(12),
                      },
                    ]}
                  >
                    <View style={styles.mediaHeaderRow}>
                      <Ionicons
                        name={mediaIsImage ? 'image' : 'videocam'}
                        size={scaleFont(18)}
                        color="#800000"
                      />
                      <Text style={[styles.mediaTitle, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(6) }]}>
                        {mediaIsImage ? 'Pooja Photo' : 'Pooja Video'}
                      </Text>
                    </View>

                    {mediaIsImage && (
                      <Image
                        source={{ uri: mediaUrl }}
                        style={{
                          width: '100%',
                          height: scaleHeight(160),
                          borderRadius: scaleWidth(8),
                          marginTop: scaleHeight(8),
                        }}
                        resizeMode="cover"
                      />
                    )}

                    <View style={[styles.mediaActionsRow, { marginTop: scaleHeight(10), gap: scaleWidth(8) }]}>
                      <TouchableOpacity
                        style={[
                          styles.watchBtn,
                          {
                            flex: 1,
                            paddingVertical: scaleHeight(10),
                            borderRadius: scaleWidth(10),
                          },
                        ]}
                        onPress={() => handleOpenMedia(mediaUrl, booking.pujaTitle, mediaIsImage)}
                        activeOpacity={0.85}
                      >
                        <Ionicons
                          name={mediaIsImage ? 'expand-outline' : 'play-circle'}
                          size={scaleFont(18)}
                          color="#FFFFFF"
                        />
                        <Text style={[styles.watchBtnText, { fontSize: scaleFont(13), marginLeft: scaleWidth(6) }]}>
                          {mediaIsImage ? 'View Photo' : 'Watch Pooja Video'}
                        </Text>
                      </TouchableOpacity>

                      <TouchableOpacity
                        style={[
                          styles.downloadBtn,
                          {
                            paddingHorizontal: scaleWidth(14),
                            paddingVertical: scaleHeight(10),
                            borderRadius: scaleWidth(10),
                          },
                        ]}
                        onPress={() => handleDownloadMedia(mediaUrl, String(booking._id), mediaIsImage)}
                        disabled={isDownloading}
                        activeOpacity={0.85}
                      >
                        {isDownloading ? (
                          <ActivityIndicator size="small" color="#800000" />
                        ) : (
                          <>
                            <Ionicons name="download-outline" size={scaleFont(17)} color="#800000" />
                            <Text style={[styles.downloadBtnText, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(4) }]}>
                              Download
                            </Text>
                          </>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                ) : (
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
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* In-App Video / Photo Player Modal */}
      <Modal
        visible={Boolean(activeMedia)}
        transparent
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
                  {activeMedia?.isImage ? 'Pooja Photo' : 'Pooja Video'}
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
                  <InAppVideoPlayer uri={activeMedia.url} />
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
                      Download {activeMedia.isImage ? 'Pooja Photo' : 'Pooja Video'}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </View>
        </View>
      </Modal>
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
