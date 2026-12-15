import React, { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  Switch,
  BackHandler,
  Modal,
  TextInput,
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../theme/useResponsive';
import { useAuth } from '../../../context/AuthContext';
import { getAstrologerPortalTranslation } from '../../../i18n/astrologerPortalTranslations';
import { getPaymentTranslation } from '../../../i18n/paymentTranslations';
import AstrologerSignOutModal from '../common/AstrologerSignOutModal';
import VedicPopupModal from '../../common/VedicPopupModal';
import AstrologerSettingsScreen from '../settings/AstrologerSettingsScreen';
import {
  AstrologerDashboardSkeleton,
  AstrologerSessionsSkeleton,
  AstrologerEarningsSkeleton,
  ProfileSkeleton,
} from '../../user/common/Skeleton';
import {
  updateAstrologerAvailabilityApi,
  fetchAstrologerConsultationsApi,
  fetchAstrologerMeApi,
  respondToConsultationApi,
  acceptCallApi,
  rejectCallApi,
  updateAstrologerProfileApi,
  uploadMediaFile,
  fetchAstrologerApplicationStatusApi,
  fetchNotificationsApi,
  fetchAstrologerPayoutsApi,
  requestAstrologerPayoutApi,
} from '../../../api/apiClient';
import { getScheduleWindow, formatScheduledDisplay } from '../../../utils/timeUtils';
import { isPortableImageUri } from '../../../utils/astrologerImageUtils';

import { useSSE } from '../../../utils/useSSE';

interface AstrologerDashboardScreenProps {
  onBackPress?: () => void;
  onNavigateNotifications?: () => void;
  onNavigateConsultationChat?: (sessionId?: string, devoteeName?: string, status?: string) => void;
  onNavigateChatHistory?: () => void;
  onNavigateSettings?: () => void;
  onNavigateAudioCall?: (session?: any) => void;
  onNavigateVideoCall?: (session?: any) => void;
  onJoinLiveCall?: (session: any) => void;
  onNavigateSupport?: () => void;
  onNavigateApplyNew?: () => void;
  onLogout?: () => void;
  onNavigateTransactions?: () => void;
  currentLanguage?: string;
  astrologerName?: string;
  astrologerData?: any;
  initialTab?: 'home' | 'sessions' | 'earnings' | 'profile';
}

export const AstrologerDashboardScreen: React.FC<AstrologerDashboardScreenProps> = ({
  onBackPress,
  onNavigateNotifications,
  onNavigateConsultationChat,
  onNavigateChatHistory,
  onNavigateSettings,
  onNavigateAudioCall,
  onNavigateVideoCall,
  onJoinLiveCall,
  onNavigateSupport,
  onNavigateApplyNew,
  onLogout,
  onNavigateTransactions,
  currentLanguage = 'English',
  astrologerName = 'Acharya Arjun',
  astrologerData,
  initialTab,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const strings = getAstrologerPortalTranslation(currentLanguage);
  const pt = useMemo(() => getPaymentTranslation(currentLanguage), [currentLanguage]);

  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [activeTab, setActiveTab] = useState<'home' | 'sessions' | 'earnings' | 'profile'>(initialTab || 'home');

  useEffect(() => {
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [initialTab]);
  const [showSignOutModal, setShowSignOutModal] = useState<boolean>(false);
  const [showSettingsModal, setShowSettingsModal] = useState<boolean>(false);
  const [availabilityModalVisible, setAvailabilityModalVisible] = useState<boolean>(false);
  const [targetStatus, setTargetStatus] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [sessionFilter, setSessionFilter] = useState<'all' | 'upcoming' | 'completed'>('all');
  const [sessions, setSessions] = useState<any[]>([]);
  const [incomingRequest, setIncomingRequest] = useState<any | null>(null);

  // Real-time SSE hook for live incoming messages & unread chat badges
  const sseUserId = astrologerData?._id || astrologerData?.id || astrologerData?.userId || astrologerName || 'astro_partner_default';
  const { unreadCount: sseChatUnreadCount, latestMessage: sseLatestMessage } = useSSE(sseUserId);

  const sseRedPulseAnim = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(sseRedPulseAnim, {
          toValue: 0.3,
          duration: 700,
          useNativeDriver: true,
        }),
        Animated.timing(sseRedPulseAnim, {
          toValue: 1,
          duration: 700,
          useNativeDriver: true,
        }),
      ])
    );
    pulse.start();
    return () => pulse.stop();
  }, [sseRedPulseAnim]);

  const [overviewMetrics, setOverviewMetrics] = useState({
    requests: 0,
    completed: 0,
    earnings: 0,
    withdrawableBalance: 0,
  });

  const [payoutHistory, setPayoutHistory] = useState<any[]>([]);
  const [payoutModalVisible, setPayoutModalVisible] = useState(false);
  const [payoutSubmitting, setPayoutSubmitting] = useState(false);
  const [payoutAmountInput, setPayoutAmountInput] = useState('');
  const [payoutMode, setPayoutMode] = useState<'UPI' | 'BANK'>('UPI');
  const [payoutUpiInput, setPayoutUpiInput] = useState(astrologerData?.payoutUpiId || '');
  const [bankAccountInput, setBankAccountInput] = useState(astrologerData?.bankAccountNumber || '');
  const [bankIfscInput, setBankIfscInput] = useState(astrologerData?.bankIfscCode || '');

  const loadPayoutHistory = useCallback(async () => {
    try {
      const res = await fetchAstrologerPayoutsApi({
        astrologerId: astrologerData?._id ? String(astrologerData._id) : undefined,
        astrologerName: astrologerData?.displayName || astrologerData?.name || astrologerName,
      });
      if (res?.success && Array.isArray(res.data)) {
        setPayoutHistory(res.data);
      }
    } catch {}
  }, [astrologerData?._id, astrologerData?.displayName, astrologerData?.name, astrologerName]);

  useEffect(() => {
    if (activeTab === 'earnings') {
      loadPayoutHistory();
    }
  }, [activeTab, loadPayoutHistory]);

  const now = new Date();
  const todayWeekday = now.toLocaleDateString('en-US', { weekday: 'long' });
  const todayDateStr = now.toLocaleDateString('en-US', { day: 'numeric', month: 'short' });

  const { updateAstrologer } = useAuth();

  const [customAvatar, setCustomAvatar] = useState<string | null>(null);
  const [imageLoadError, setImageLoadError] = useState<boolean>(false);
  const [hasUnreadNotifs, setHasUnreadNotifs] = useState<boolean>(false);

  // Profile data state
  const [profileData, setProfileData] = useState({
    displayName: astrologerData?.displayName || astrologerData?.name || astrologerName,
    phone: astrologerData?.phone || '',
    payoutUpiId: astrologerData?.payoutUpiId || '',
    experience: String(astrologerData?.experience ?? 5),
    primarySpecialization: astrologerData?.primarySpecialization || 'Vedic Astrology',
    chatRate: String(astrologerData?.pricing?.chatRate ?? 25),
    callRate: String(astrologerData?.pricing?.callRate ?? 35),
    videoRate: String(astrologerData?.pricing?.videoRate ?? 50),
    bio: astrologerData?.bio || '',
  });

  // Edit Profile Modal State
  const [isEditProfileVisible, setIsEditProfileVisible] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [showPhotoOptionsModal, setShowPhotoOptionsModal] = useState(false);
  const [editForm, setEditForm] = useState({
    displayName: '',
    phone: '',
    payoutUpiId: '',
    experience: '5',
    primarySpecialization: 'Vedic Astrology',
    chatRate: '25',
    callRate: '35',
    videoRate: '50',
    bio: '',
    photoUri: null as string | null,
  });

  const isValidImageUri = (uri: any): boolean => {
    if (!uri || typeof uri !== 'string') return false;
    const trimmed = uri.trim();
    if (
      !trimmed ||
      trimmed === 'sample_avatar' ||
      trimmed === 'null' ||
      trimmed === 'undefined' ||
      trimmed.includes('mentor_hero') ||
      trimmed.includes('unsplash.com') ||
      trimmed.includes('verified_acharya') ||
      trimmed.includes('ai_guru')
    ) {
      return false;
    }
    return (
      trimmed.startsWith('http://') ||
      trimmed.startsWith('https://') ||
      trimmed.startsWith('file://') ||
      trimmed.startsWith('content://') ||
      trimmed.startsWith('data:image') ||
      trimmed.startsWith('/') ||
      trimmed.length > 8
    );
  };

  // Sync profile data when astrologerData changes
  useEffect(() => {
    if (astrologerData) {
      setProfileData({
        displayName: astrologerData.displayName || astrologerData.name || astrologerName,
        phone: astrologerData.phone || '',
        payoutUpiId: astrologerData.payoutUpiId || '',
        experience: String(astrologerData.experience ?? 5),
        primarySpecialization: astrologerData.primarySpecialization || 'Vedic Astrology',
        chatRate: String(astrologerData.pricing?.chatRate ?? 25),
        callRate: String(astrologerData.pricing?.callRate ?? 35),
        videoRate: String(astrologerData.pricing?.videoRate ?? 50),
        bio: astrologerData.bio || '',
      });
      setImageLoadError(false);
    }
  }, [astrologerData, astrologerName]);

  // Load avatar from AsyncStorage if available and sync to backend/S3 if not uploaded yet
  useEffect(() => {
    let isMounted = true;
    const loadStoredAvatar = async () => {
      try {
        const stored = await AsyncStorage.getItem('@rudhvi_astrologer_avatar');
        if (stored && isMounted && isValidImageUri(stored)) {
          setCustomAvatar(stored);

          // If stored avatar is local or data: URI, upload to S3 and sync to backend Astrologer model
          const isRemoteS3 = stored.startsWith('http://') || stored.startsWith('https://');
          let s3Url = stored;
          if (!isRemoteS3) {
            try {
              const uploadRes = await uploadMediaFile(
                stored,
                'image/jpeg',
                `astrologer_${Date.now()}.jpg`,
                'astrologers'
              );
              s3Url = uploadRes?.data?.url || uploadRes?.url || stored;
              if (s3Url && (s3Url.startsWith('http://') || s3Url.startsWith('https://'))) {
                await AsyncStorage.setItem('@rudhvi_astrologer_avatar', s3Url);
                if (isMounted) setCustomAvatar(s3Url);
              }
            } catch (err) {
              console.warn('Auto upload of stored avatar warning:', err);
            }
          }

          if (s3Url && isPortableImageUri(s3Url)) {
            const currentAstroName = profileData.displayName || astrologerData?.displayName || astrologerData?.name || astrologerName;
            updateAstrologerProfileApi({
              astrologerId: (astrologerData as any)?._id || (astrologerData as any)?.id || undefined,
              displayName: currentAstroName,
              name: currentAstroName,
              profilePhoto: s3Url,
              avatarUrl: s3Url,
            }).catch(() => {});
          }
        }
      } catch (e) {
        console.warn('Failed loading stored astrologer avatar:', e);
      }
    };
    loadStoredAvatar();
    return () => {
      isMounted = false;
    };
  }, [astrologerData?.displayName, astrologerData?.name, astrologerName]);

  // Check if access has been revoked / rejected by administration
  const [isAccessRejected, setIsAccessRejected] = useState<boolean>(() => {
    const raw = (astrologerData?.status || astrologerData?.rawStatus || '').toLowerCase();
    const kyc = (astrologerData?.kycStatus || '').toLowerCase();
    return raw === 'rejected' || raw === 'suspended' || kyc === 'rejected';
  });

  useEffect(() => {
    let isMounted = true;
    const checkLiveApplicationStatus = async () => {
      const identifier = astrologerData?.phone || astrologerData?.mobile || astrologerData?.email;
      if (!identifier) return;
      try {
        const res = await fetchAstrologerApplicationStatusApi(identifier);
        if (!isMounted) return;
        if (res && res.success && res.data) {
          const cat = (res.data.status || '').toLowerCase();
          const raw = (res.data.rawStatus || '').toLowerCase();
          if (
            cat === 'rejected' ||
            raw === 'rejected' ||
            raw === 'suspended' ||
            (res.data.isVerified === false && (cat === 'rejected' || raw === 'rejected'))
          ) {
            setIsAccessRejected(true);
            setIsOnline(false);
          } else if (cat === 'approved') {
            setIsAccessRejected(false);
          }
        }
      } catch (err) {
        // silent fallback if offline
      }
    };

    checkLiveApplicationStatus();
    const interval = setInterval(checkLiveApplicationStatus, 15000);
    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [astrologerData?.phone, astrologerData?.mobile, astrologerData?.email]);

  // Check unread notifications for bell badge
  const checkUnreadNotifications = useCallback(async () => {
    try {
      const id = astrologerData?._id || astrologerName;
      const [scopedNotifs, globalNotifs, remoteRes] = await Promise.all([
        AsyncStorage.getItem(`@rudhvi_astrologer_notifications_${id}`),
        AsyncStorage.getItem('@rudhvi_astrologer_notifications'),
        fetchNotificationsApi(id).catch(() => null),
      ]);
      const hasRemoteUnread =
        Array.isArray(remoteRes?.data?.notifications) &&
        remoteRes.data.notifications.some((n: any) => !n.isRead);
      if (hasRemoteUnread) {
        setHasUnreadNotifs(true);
        return;
      }
      const raw = scopedNotifs || globalNotifs;
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          const hasUnread = list.some((n: any) => !n.isRead);
          setHasUnreadNotifs(hasUnread);
          return;
        }
      }
      setHasUnreadNotifs(false);
    } catch {
      setHasUnreadNotifs(false);
    }
  }, [astrologerData?._id, astrologerName]);

  useEffect(() => {
    checkUnreadNotifications();
  }, [activeTab, checkUnreadNotifications]);

  // Resolve display name & avatar cleanly
  const resolvedName = profileData.displayName || astrologerData?.displayName || astrologerData?.name || astrologerName;
  const avatarUri =
    customAvatar ||
    astrologerData?.profilePhoto ||
    astrologerData?.avatarUrl ||
    astrologerData?.profilePhotoUri ||
    (astrologerData as any)?.photo ||
    null;

  const hasCustomAvatar = Boolean(avatarUri && isValidImageUri(avatarUri) && !imageLoadError);

  const pickImageFromGallery = async () => {
    try {
      setShowPhotoOptionsModal(false);
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        showDashboardPopup({
          title: 'Permission Required',
          message: 'Please allow photo gallery access to upload your profile photo.',
          type: 'info',
        });
        return;
      }
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
        base64: true,
      });
      if (!res.canceled && res.assets && res.assets[0]?.uri) {
        const asset = res.assets[0];
        const uri = asset.base64
          ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
          : asset.uri;
        setEditForm((p) => ({ ...p, photoUri: uri }));
      }
    } catch (err) {
      console.warn('Gallery pick error:', err);
    }
  };

  const captureImageWithCamera = async () => {
    try {
      setShowPhotoOptionsModal(false);
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) {
        showDashboardPopup({
          title: 'Permission Required',
          message: 'Please allow camera access to take your profile photo.',
          type: 'info',
        });
        return;
      }
      const res = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.85,
        base64: true,
      });
      if (!res.canceled && res.assets && res.assets[0]?.uri) {
        const asset = res.assets[0];
        const uri = asset.base64
          ? `data:${asset.mimeType || 'image/jpeg'};base64,${asset.base64}`
          : asset.uri;
        setEditForm((p) => ({ ...p, photoUri: uri }));
      }
    } catch (err) {
      console.warn('Camera capture error:', err);
    }
  };

  const handleSaveProfile = async () => {
    if (!editForm.displayName.trim()) {
      showDashboardPopup({
        title: 'Name Required',
        message: 'Please enter a valid display name for your profile.',
        type: 'info',
      });
      return;
    }

    setIsSavingProfile(true);
    try {
      let finalAvatar = editForm.photoUri;
      if (
        finalAvatar &&
        (finalAvatar.startsWith('file://') ||
          finalAvatar.startsWith('content://') ||
          finalAvatar.startsWith('/data') ||
          finalAvatar.startsWith('data:'))
      ) {
        try {
          const uploadRes = await uploadMediaFile(
            finalAvatar,
            'image/jpeg',
            `astrologer_${Date.now()}.jpg`,
            'astrologers'
          );
          const uploadedUrl = uploadRes?.data?.url || uploadRes?.url;
          if (uploadedUrl) {
            finalAvatar = uploadedUrl;
          }
        } catch (uploadErr) {
          console.warn('Profile photo upload fallback to local URI:', uploadErr);
        }
      }

      if (finalAvatar) {
        await AsyncStorage.setItem('@rudhvi_astrologer_avatar', finalAvatar);
        setCustomAvatar(finalAvatar);
        setImageLoadError(false);
      }

      const updatedPayload = {
        name: editForm.displayName.trim(),
        displayName: editForm.displayName.trim(),
        phone: editForm.phone.trim(),
        payoutUpiId: editForm.payoutUpiId.trim(),
        experience: Number(editForm.experience) || 5,
        primarySpecialization: editForm.primarySpecialization.trim() || 'Vedic Astrology',
        pricing: {
          chatRate: Number(editForm.chatRate) || 25,
          callRate: Number(editForm.callRate) || 35,
          videoRate: Number(editForm.videoRate) || 50,
        },
        bio: editForm.bio.trim(),
        profilePhoto: isPortableImageUri(finalAvatar) ? finalAvatar : undefined,
        avatarUrl: isPortableImageUri(finalAvatar) ? finalAvatar : undefined,
      };

      await updateAstrologerProfileApi(updatedPayload).catch((apiErr) => {
        console.warn('Backend update profile API warning:', apiErr);
      });

      await updateAstrologer(updatedPayload);

      setProfileData({
        displayName: editForm.displayName.trim(),
        phone: editForm.phone.trim(),
        payoutUpiId: editForm.payoutUpiId.trim(),
        experience: editForm.experience.trim() || '5',
        primarySpecialization: editForm.primarySpecialization.trim() || 'Vedic Astrology',
        chatRate: editForm.chatRate.trim() || '25',
        callRate: editForm.callRate.trim() || '35',
        videoRate: editForm.videoRate.trim() || '50',
        bio: editForm.bio.trim(),
      });

      setIsEditProfileVisible(false);

      showDashboardPopup({
        title: 'Profile Updated',
        message: strings.profileUpdatedSuccess || 'Your partner profile information has been saved successfully.',
        type: 'success',
        badgeText: 'PARTNER PROFILE',
        subBadgeText: 'Changes Active',
      });
    } catch (err: any) {
      console.warn('Failed saving astrologer profile:', err);
      showDashboardPopup({
        title: 'Update Error',
        message: err.message || 'Could not save profile changes. Please try again.',
        type: 'info',
      });
    } finally {
      setIsSavingProfile(false);
    }
  };

function getScheduledTimestampMs(item: any): number {
  const { startMs } = getScheduleWindow(item);
  if (startMs > 0) return startMs;
  const fallback = new Date(item?.createdAt || 0).getTime();
  return Number.isNaN(fallback) ? 0 : fallback;
}

function sortAstrologerSessions(list: any[]): any[] {
  const nowMs = Date.now();
  const isUpcoming = (s: any) =>
    s?.status === 'pending' ||
    s?.status === 'active' ||
    (s?.status === 'scheduled' && getScheduleWindow(s, nowMs).state !== 'expired');

  return [...list].sort((a, b) => {
    const aUp = isUpcoming(a);
    const bUp = isUpcoming(b);

    // Upcoming schedules/sessions always remain at the top
    if (aUp !== bUp) return aUp ? -1 : 1;

    if (aUp && bUp) {
      // Live active/pending requests first (newest first), then scheduled (soonest first)
      const aSched = a?.status === 'scheduled';
      const bSched = b?.status === 'scheduled';
      if (aSched !== bSched) return aSched ? 1 : -1;

      if (aSched && bSched) {
        return getScheduledTimestampMs(a) - getScheduledTimestampMs(b);
      }
      return new Date(b?.createdAt || 0).getTime() - new Date(a?.createdAt || 0).getTime();
    }

    // Past/completed/expired sessions ordered by date (newest first)
    const aTime = new Date(a?.endedAt || a?.updatedAt || a?.createdAt || 0).getTime();
    const bTime = new Date(b?.endedAt || b?.updatedAt || b?.createdAt || 0).getTime();
    return bTime - aTime;
  });
}

  const loadSessions = async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const lookupId =
        astrologerData?._id ||
        astrologerData?.displayName ||
        astrologerData?.name ||
        astrologerName;
      const profileId =
        astrologerData?._id ||
        astrologerData?.email ||
        astrologerData?.phone ||
        astrologerName;

      const [res, meRes] = await Promise.all([
        fetchAstrologerConsultationsApi(lookupId),
        fetchAstrologerMeApi(profileId).catch(() => null),
      ]);

      const list = Array.isArray(res?.data) ? res.data : [];
      setSessions(sortAstrologerSessions(list));

      const liveAstro = meRes?.data?.astrologer;
      const liveOverview = meRes?.data?.overview;

      const sessionCompleted = list.filter((s: any) => s.status === 'completed').length;
      const sessionEarn = list.reduce(
        (sum: number, s: any) => sum + (Number(s.totalBilled) || 0),
        0
      );

      const overallRequests = Math.max(list.length, Number(liveOverview?.totalRequests || 0));
      const overallCompleted = Math.max(
        sessionCompleted,
        Number(liveOverview?.completedConsultations || 0),
        Number(liveAstro?.completedConsultations || 0),
        list.length === 0 ? Number(astrologerData?.completedConsultations || 0) : 0
      );
      const overallEarnings = Math.max(
        sessionEarn,
        Number(liveOverview?.totalEarnings || 0),
        Number(liveAstro?.totalEarnings || 0),
        list.length === 0 ? Number(astrologerData?.totalEarnings || astrologerData?.walletBalance || 0) : 0
      );

      setOverviewMetrics({
        requests: overallRequests,
        completed: overallCompleted,
        earnings: overallEarnings,
        withdrawableBalance:
          liveOverview?.walletBalance !== undefined && liveOverview?.walletBalance !== null
            ? Number(liveOverview.walletBalance)
            : overallEarnings,
      });
      loadPayoutHistory();

      if (
        liveAstro &&
        (liveAstro.totalEarnings !== astrologerData?.totalEarnings ||
          liveAstro.walletBalance !== astrologerData?.walletBalance ||
          liveAstro.completedConsultations !== astrologerData?.completedConsultations)
      ) {
        updateAstrologer({
          walletBalance: liveAstro.walletBalance,
          totalEarnings: liveAstro.totalEarnings,
          completedConsultations: liveAstro.completedConsultations,
        } as any).catch(() => {});
      }

      // Detect incoming pending chat request (audio/video live calls are handled via floating IncomingCallOverlay)
      const pending = list.find((s: any) => s.status === 'pending' && s.channel === 'chat');
      if (pending) {
        setIncomingRequest(pending);
      } else {
        setIncomingRequest(null);
      }
    } catch (err) {
      console.warn('Astrologer sessions fetch fallback:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadSessions();
  }, [astrologerName]);

  // Live refresh when new SSE message / request arrives
  useEffect(() => {
    if (sseLatestMessage) {
      loadSessions(true);
    }
  }, [sseLatestMessage]);

  const sessionChatUnreadCount = useMemo(() => {
    return sessions.reduce((acc: number, s: any) => {
      if (s.channel !== 'chat') return acc;
      if (s.status !== 'active' && s.status !== 'pending' && s.status !== 'scheduled') return acc;
      const msgs = Array.isArray(s.messages) ? s.messages : [];
      return acc + msgs.filter((m: any) => m.senderRole === 'user' && m.isRead !== true).length;
    }, 0);
  }, [sessions]);

  const liveChatUnreadCount = Math.max(sseChatUnreadCount, sessionChatUnreadCount);

  const [nowTick, setNowTick] = useState<number>(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNowTick(Date.now()), 30000);
    return () => clearInterval(t);
  }, []);

  // Exclude live chats from Upcoming Consultation, and skip expired scheduled slots
  const upcomingSession =
    sessions.find(
      (s: any) =>
        (s.status === 'scheduled' && getScheduleWindow(s, nowTick).state !== 'expired') ||
        ((s.status === 'pending' || s.status === 'active') && s.channel !== 'chat')
    ) || null;

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      if (onBackPress) {
        onBackPress();
        return true;
      }
      return false;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [activeTab, onBackPress]);

  // Vedic Popup Modal State (No Native Alerts)
  const [dashboardModal, setDashboardModal] = useState<{
    visible: boolean;
    title: string;
    type?: 'info' | 'success' | 'confirm';
    badgeText?: string;
    subBadgeText?: string;
    message: string;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
  });

  const showDashboardPopup = (config: Partial<typeof dashboardModal>) => {
    setDashboardModal({
      visible: true,
      title: config.title || 'Information',
      type: config.type || 'info',
      badgeText: config.badgeText,
      subBadgeText: config.subBadgeText,
      message: config.message || '',
      confirmText: config.confirmText || 'OK',
      cancelText: config.cancelText,
      onConfirm: config.onConfirm || (() => setDashboardModal((p) => ({ ...p, visible: false }))),
      onCancel: config.onCancel || (() => setDashboardModal((p) => ({ ...p, visible: false }))),
    });
  };

  const handleJoinScheduledOrLiveSession = (sessionItem: any) => {
    if (!sessionItem) return;

    if (sessionItem.status === 'scheduled') {
      const win = getScheduleWindow(sessionItem, nowTick);
      if (win.state === 'expired') {
        showDashboardPopup({
          title: 'Consultation Time Expired',
          badgeText: 'Time Expired',
          message: `The scheduled consultation period (${win.formattedWindow}) has ended. Calling and chatting are no longer available for this slot.`,
          type: 'info',
        });
        return;
      }
      if (win.state === 'upcoming') {
        showDashboardPopup({
          title: 'Scheduled Time Not Started',
          badgeText: 'Upcoming Slot',
          message: `This consultation is scheduled for ${win.formattedWindow}. You can join the call or chat only during the scheduled time period.`,
          type: 'info',
        });
        return;
      }
    }

    if ((sessionItem.channel === 'video' || sessionItem.channel === 'audio') && onJoinLiveCall) {
      onJoinLiveCall(sessionItem);
    } else if (sessionItem.channel === 'video' && onNavigateVideoCall) {
      onNavigateVideoCall(sessionItem);
    } else if (sessionItem.channel === 'audio' && onNavigateAudioCall) {
      onNavigateAudioCall(sessionItem);
    } else if (onNavigateConsultationChat) {
      onNavigateConsultationChat(sessionItem.consultationId, sessionItem.userName);
    }
  };

  const handleActionClick = (actionName: string) => {
    if (actionName === 'Audio Call') {
      const targetSess = sessions.find((s) => s.channel === 'audio' && (s.status === 'active' || s.status === 'pending'));
      if (onNavigateAudioCall) {
        onNavigateAudioCall(targetSess);
        return;
      }
      setActiveTab('sessions');
      return;
    }
    if (actionName === 'Video Call') {
      const targetSess = sessions.find((s) => s.channel === 'video' && (s.status === 'active' || s.status === 'pending'));
      if (onNavigateVideoCall) {
        onNavigateVideoCall(targetSess);
        return;
      }
      setActiveTab('sessions');
      return;
    }
    if (actionName === 'Chat') {
      if (onNavigateChatHistory) {
        onNavigateChatHistory();
        return;
      }
      const targetSess = sessions.find((s) => s.channel === 'chat' && (s.status === 'active' || s.status === 'pending')) || sessions[0] || {
        consultationId: 'CHAT-77102',
        userName: 'Aarav Patel',
        channel: 'chat',
      };
      if (onNavigateConsultationChat) {
        onNavigateConsultationChat(targetSess.consultationId, targetSess.userName);
        return;
      }
      setActiveTab('sessions');
      return;
    }
    if (actionName === 'Wallet') {
      if (onNavigateTransactions) {
        onNavigateTransactions();
        return;
      }
      setActiveTab('earnings');
      return;
    }
    if (actionName === 'Settings') {
      if (onNavigateSettings) {
        onNavigateSettings();
        return;
      }
      setShowSettingsModal(true);
      return;
    }
    if (actionName === 'Support') {
      if (onNavigateSupport) {
        onNavigateSupport();
        return;
      }
      showDashboardPopup({
        type: 'info',
        title: 'Acharya Support Desk',
        badgeText: '24/7 Council Help',
        subBadgeText: 'Partner Helpline',
        message: 'Need help with payout settlement, calendar slots, or devotee consultations? Reach our partner coordinator:\n\nEmail: partner@rudhvi.in\nDirect Helpline: +91 1800-RUDHVI-ASTRO',
      });
      return;
    }
    showDashboardPopup({
      type: 'info',
      title: actionName,
      badgeText: 'Partner Console',
      subBadgeText: resolvedName,
      message: `Accessing ${actionName} tools and settings for ${resolvedName}.`,
    });
  };

  const handleToggleAvailability = (newStatus: boolean) => {
    setTargetStatus(newStatus);
    setAvailabilityModalVisible(true);
  };

  if (isAccessRejected) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Top Header Bar */}
        <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
          <View style={styles.brandRow}>
            <Ionicons name="sunny" size={scaleFont(22)} color="#D4AF37" style={{ marginRight: scaleWidth(6) }} />
            <Text style={[styles.brandTitle, { fontSize: scaleFont(22) }]}>Rudhvi</Text>
          </View>
          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={() => setShowSignOutModal(true)}
            activeOpacity={0.7}
          >
            <Ionicons name="log-out-outline" size={scaleFont(22)} color="#DC2626" />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: scaleHeight(28),
            paddingBottom: scaleHeight(40),
            alignItems: 'center',
          }}
          showsVerticalScrollIndicator={false}
        >
          {/* Rejection Badge Icon */}
          <View
            style={{
              width: scaleWidth(88),
              height: scaleWidth(88),
              borderRadius: scaleWidth(44),
              backgroundColor: '#FEF2F2',
              borderWidth: 2,
              borderColor: '#FECACA',
              justifyContent: 'center',
              alignItems: 'center',
              marginBottom: scaleHeight(16),
            }}
          >
            <Ionicons name="close-circle-outline" size={scaleFont(48)} color="#DC2626" />
          </View>

          {/* Badge */}
          <View
            style={{
              backgroundColor: '#FEE2E2',
              borderColor: '#FCA5A5',
              borderWidth: 1,
              borderRadius: 20,
              paddingVertical: scaleHeight(4),
              paddingHorizontal: scaleWidth(14),
              marginBottom: scaleHeight(12),
            }}
          >
            <Text
              style={{
                color: '#991B1B',
                fontSize: scaleFont(12),
                fontWeight: '700',
                letterSpacing: 0.5,
                textTransform: 'uppercase',
              }}
            >
              {strings.accessRejectedBadge || 'Declined by Administration'}
            </Text>
          </View>

          {/* Main Title */}
          <Text
            style={{
              fontSize: scaleFont(22),
              fontWeight: '800',
              color: '#1E293B',
              textAlign: 'center',
              marginBottom: scaleHeight(10),
            }}
          >
            {strings.accessRejectedTitle || 'Partner Access Rejected'}
          </Text>

          {/* Description */}
          <Text
            style={{
              fontSize: scaleFont(14),
              color: '#64748B',
              textAlign: 'center',
              lineHeight: scaleFont(22),
              marginBottom: scaleHeight(28),
              paddingHorizontal: scaleWidth(8),
            }}
          >
            {strings.accessRejectedDesc ||
              'Your astrologer partner profile was reviewed and declined by the Rudhvi Vedic Council. Access to live consultations and the partner dashboard is suspended.'}
          </Text>

          {/* Applicant Summary Card */}
          <View
            style={{
              width: '100%',
              backgroundColor: '#FFFFFF',
              borderRadius: 16,
              borderWidth: 1,
              borderColor: '#E2E8F0',
              padding: scaleWidth(18),
              marginBottom: scaleHeight(28),
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 2 },
              shadowOpacity: 0.05,
              shadowRadius: 8,
              elevation: 2,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: scaleHeight(10),
                borderBottomWidth: 1,
                borderBottomColor: '#F1F5F9',
              }}
            >
              <Text style={{ fontSize: scaleFont(13), color: '#64748B', fontWeight: '500' }}>
                Astrologer Name
              </Text>
              <Text style={{ fontSize: scaleFont(13), color: '#1E293B', fontWeight: '700' }}>
                {profileData.displayName || resolvedName}
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: scaleHeight(10),
                borderBottomWidth: 1,
                borderBottomColor: '#F1F5F9',
              }}
            >
              <Text style={{ fontSize: scaleFont(13), color: '#64748B', fontWeight: '500' }}>
                Registered Mobile
              </Text>
              <Text style={{ fontSize: scaleFont(13), color: '#1E293B', fontWeight: '600' }}>
                {profileData.phone || astrologerData?.phone || astrologerData?.mobile || 'Registered Phone'}
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: scaleHeight(10),
                borderBottomWidth: 1,
                borderBottomColor: '#F1F5F9',
              }}
            >
              <Text style={{ fontSize: scaleFont(13), color: '#64748B', fontWeight: '500' }}>
                Portal Status
              </Text>
              <Text style={{ fontSize: scaleFont(13), color: '#DC2626', fontWeight: '700' }}>
                Access Revoked / Suspended
              </Text>
            </View>

            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'space-between',
                paddingVertical: scaleHeight(10),
              }}
            >
              <Text style={{ fontSize: scaleFont(13), color: '#64748B', fontWeight: '500' }}>
                Council Review
              </Text>
              <Text style={{ fontSize: scaleFont(13), color: '#991B1B', fontWeight: '700' }}>
                Decision Final
              </Text>
            </View>
          </View>

          {/* Action Buttons */}
          <TouchableOpacity
            style={{
              width: '100%',
              backgroundColor: '#800000',
              paddingVertical: scaleHeight(14),
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              marginBottom: scaleHeight(12),
              flexDirection: 'row',
            }}
            onPress={() => {
              if (onNavigateApplyNew) {
                onNavigateApplyNew();
              } else if (onLogout) {
                onLogout();
              }
            }}
            activeOpacity={0.85}
          >
            <Ionicons name="create-outline" size={scaleFont(18)} color="#FFFFFF" style={{ marginRight: scaleWidth(8) }} />
            <Text style={{ color: '#FFFFFF', fontSize: scaleFont(15), fontWeight: '700' }}>
              {strings.accessRejectedActionApply || 'Submit New Partner Application'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={{
              width: '100%',
              backgroundColor: '#FFFFFF',
              borderWidth: 1.5,
              borderColor: '#CBD5E1',
              paddingVertical: scaleHeight(14),
              borderRadius: 12,
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'row',
            }}
            onPress={() => setShowSignOutModal(true)}
            activeOpacity={0.8}
          >
            <Ionicons name="log-out-outline" size={scaleFont(18)} color="#64748B" style={{ marginRight: scaleWidth(8) }} />
            <Text style={{ color: '#475569', fontSize: scaleFont(15), fontWeight: '700' }}>
              {strings.accessRejectedActionSignOut || 'Sign Out & Return'}
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Vedic Sign Out Modal */}
        <AstrologerSignOutModal
          visible={showSignOutModal}
          currentLanguage={currentLanguage}
          onConfirm={async () => {
            setShowSignOutModal(false);
            if (onLogout) await onLogout();
          }}
          onCancel={() => setShowSignOutModal(false)}
        />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Top Header Bar */}
      <View style={[styles.topBar, { paddingHorizontal: horizontalPadding }]}>
        <View style={styles.brandRow}>
          <Ionicons name="sunny" size={scaleFont(22)} color="#D4AF37" style={{ marginRight: scaleWidth(6) }} />
          <Text style={[styles.brandTitle, { fontSize: scaleFont(22) }]}>Rudhvi</Text>
        </View>

        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <TouchableOpacity
            style={[styles.notificationBtn, { marginRight: scaleWidth(8) }]}
            onPress={() => {
              if (onNavigateSettings) {
                onNavigateSettings();
              }
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            accessibilityLabel="Astrologer Settings"
          >
            <Ionicons name="settings-outline" size={scaleFont(22)} color="#1E293B" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.notificationBtn}
            onPress={() => {
              if (onNavigateNotifications) {
                onNavigateNotifications();
              } else {
                setActiveTab('sessions');
              }
            }}
            activeOpacity={0.7}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons name="notifications-outline" size={scaleFont(22)} color="#1E293B" />
            {hasUnreadNotifs && <View style={styles.notificationDot} />}
          </TouchableOpacity>
        </View>
      </View>

      {/* ================= TAB 1: HOME ================= */}
      {activeTab === 'home' && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        >
          {/* Overline Tag */}
          <Text style={[styles.goldTag, { fontSize: scaleFont(11.5), marginTop: scaleHeight(12) }]}>
            ASTROLOGER DASHBOARD
          </Text>

          {/* Profile Info & Date Card Row */}
          <View style={[styles.profileRow, { marginVertical: scaleHeight(12) }]}>
            <View style={styles.avatarWrapper}>
              {hasCustomAvatar && avatarUri ? (
                <Image
                  source={{ uri: avatarUri }}
                  onError={() => setImageLoadError(true)}
                  style={[
                    styles.avatarImage,
                    { width: scaleWidth(56), height: scaleWidth(56), borderRadius: scaleWidth(28) },
                  ]}
                />
              ) : (
                <View
                  style={[
                    styles.avatarImage,
                    {
                      width: scaleWidth(56),
                      height: scaleWidth(56),
                      borderRadius: scaleWidth(28),
                      backgroundColor: '#FEF3C7',
                      borderWidth: 2,
                      borderColor: '#D4AF37',
                      alignItems: 'center',
                      justifyContent: 'center',
                    },
                  ]}
                >
                  <Text style={{ color: '#92400E', fontWeight: '700', fontSize: scaleFont(18) }}>
                    {resolvedName.slice(0, 2).toUpperCase()}
                  </Text>
                </View>
              )}
              {/* Gold verified checkmark */}
              <View
                style={[
                  styles.verifiedBadge,
                  { width: scaleWidth(18), height: scaleWidth(18), borderRadius: scaleWidth(9) },
                ]}
              >
                <Text style={{ color: '#FFFFFF', fontSize: scaleFont(10), fontWeight: '700' }}>✓</Text>
              </View>
            </View>

            <View style={[styles.profileTextWrapper, { marginLeft: scaleWidth(12), marginRight: scaleWidth(8) }]}>
              <Text style={[styles.welcomeGreeting, { fontSize: scaleFont(17) }]} numberOfLines={1}>
                Namaste, {resolvedName}
              </Text>
              <Text style={[styles.welcomeSub, { fontSize: scaleFont(11.5), marginTop: scaleHeight(2) }]} numberOfLines={2}>
                Guiding lives with the wisdom of the stars.
              </Text>
            </View>

            {/* Clean Date Card */}
            <View
              style={[
                styles.dateCard,
                {
                  paddingHorizontal: scaleWidth(10),
                  paddingVertical: scaleHeight(6),
                  borderRadius: scaleWidth(8),
                },
              ]}
            >
              <Ionicons
                name="calendar-outline"
                size={scaleFont(15)}
                color="#B45309"
                style={{ marginBottom: scaleHeight(2) }}
              />
              <Text style={[styles.dateTextWeekday, { fontSize: scaleFont(11) }]}>{todayWeekday}</Text>
              <Text style={[styles.dateTextDay, { fontSize: scaleFont(11) }]}>{todayDateStr}</Text>
            </View>
          </View>

          {/* Availability Toggle Card */}
          <View
            style={[
              styles.availabilityCard,
              {
                paddingVertical: scaleHeight(12),
                paddingHorizontal: scaleWidth(16),
                borderRadius: scaleWidth(12),
                marginBottom: scaleHeight(14),
              },
            ]}
          >
            <View style={[styles.availabilityLeft, { marginRight: scaleWidth(8) }]}>
              <View
                style={[
                  styles.statusDotOuter,
                  isOnline ? styles.statusDotOuterOnline : styles.statusDotOuterOffline,
                  { width: scaleWidth(22), height: scaleWidth(22), borderRadius: scaleWidth(11) },
                ]}
              >
                <View
                  style={[
                    styles.statusDotInner,
                    isOnline ? styles.statusDotInnerOnline : styles.statusDotInnerOffline,
                    { width: scaleWidth(10), height: scaleWidth(10), borderRadius: scaleWidth(5) },
                  ]}
                />
              </View>

              <View style={{ marginLeft: scaleWidth(10), flex: 1 }}>
                <Text style={[styles.availabilityTitle, { fontSize: scaleFont(14.5) }]} numberOfLines={1}>
                  Your Availability
                </Text>
                <Text style={[styles.availabilitySub, { fontSize: scaleFont(11.5), marginTop: scaleHeight(1) }]} numberOfLines={2}>
                  {isOnline ? 'You are accepting new consultations.' : 'You are currently offline for seekers.'}
                </Text>
              </View>
            </View>

            <View style={styles.toggleRow}>
              <Text
                style={[
                  styles.onlineLabel,
                  { fontSize: scaleFont(11), color: isOnline ? '#15803D' : '#64748B', marginRight: scaleWidth(6) },
                ]}
              >
                {isOnline ? 'ONLINE' : 'OFFLINE'}
              </Text>
              <Switch
                value={isOnline}
                onValueChange={handleToggleAvailability}
                trackColor={{ false: '#CBD5E1', true: '#86EFAC' }}
                thumbColor={isOnline ? '#16A34A' : '#94A3B8'}
              />
            </View>
          </View>

          {/* 2x3 Quick Action Grid (Clean Ionicons, Warm Background, Sans Fonts) */}
          <View style={styles.actionGrid}>
            {/* Row 1: Audio Call & Video Call */}
            <View style={[styles.actionRow, { marginBottom: scaleHeight(10) }]}>
              <TouchableOpacity
                style={[
                  styles.actionCard,
                  { padding: scaleWidth(12), borderRadius: scaleWidth(10), marginRight: scaleWidth(8) },
                ]}
                onPress={() => handleActionClick('Audio Call')}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.actionIconCircle,
                    { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) },
                  ]}
                >
                  <Ionicons name="call" size={scaleFont(18)} color="#800000" />
                </View>
                <Text style={[styles.actionLabel, { fontSize: scaleFont(13.5) }]} numberOfLines={1} ellipsizeMode="tail">
                  Audio Call
                </Text>
                <Ionicons name="chevron-forward" size={scaleFont(16)} color="#94A3B8" />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionCard,
                  { padding: scaleWidth(12), borderRadius: scaleWidth(10) },
                ]}
                onPress={() => handleActionClick('Video Call')}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.actionIconCircle,
                    { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) },
                  ]}
                >
                  <Ionicons name="videocam" size={scaleFont(18)} color="#800000" />
                </View>
                <Text style={[styles.actionLabel, { fontSize: scaleFont(13.5) }]} numberOfLines={1} ellipsizeMode="tail">
                  Video Call
                </Text>
                <Ionicons name="chevron-forward" size={scaleFont(16)} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {/* Row 2: Chat & Wallet */}
            <View style={[styles.actionRow, { marginBottom: scaleHeight(10) }]}>
              <TouchableOpacity
                style={[
                  styles.actionCard,
                  { padding: scaleWidth(12), borderRadius: scaleWidth(10), marginRight: scaleWidth(8) },
                  liveChatUnreadCount > 0 && { borderColor: '#FCA5A5', backgroundColor: '#FFF5F5' },
                ]}
                onPress={() => handleActionClick('Chat')}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.actionIconCircle,
                    { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18), position: 'relative' },
                  ]}
                >
                  <Ionicons name="chatbubbles" size={scaleFont(18)} color="#800000" />
                  {/* Real-time SSE Message Count Badge */}
                  {liveChatUnreadCount > 0 && (
                    <Animated.View style={[styles.chatSseBadge, { opacity: sseRedPulseAnim }]}>
                      <Text style={styles.chatSseBadgeText}>
                        {liveChatUnreadCount > 99 ? '99+' : liveChatUnreadCount}
                      </Text>
                    </Animated.View>
                  )}
                </View>
                <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={[styles.actionLabel, { fontSize: scaleFont(13.5) }]} numberOfLines={1} ellipsizeMode="tail">
                    Chat
                  </Text>
                  {liveChatUnreadCount > 0 && (
                    <Animated.View
                      style={[
                        styles.sseLiveBeacon,
                        {
                          opacity: sseRedPulseAnim,
                          backgroundColor: '#FEE2E2',
                          paddingHorizontal: scaleWidth(6),
                          paddingVertical: scaleHeight(2),
                          borderRadius: scaleWidth(10),
                        },
                      ]}
                    >
                      <View style={[styles.sseLiveBeaconDot, { marginRight: scaleWidth(4) }]} />
                      <Text style={{ fontSize: scaleFont(10), fontFamily: 'PlusJakartaSans_700Bold', color: '#DC2626' }}>
                        {liveChatUnreadCount}
                      </Text>
                    </Animated.View>
                  )}
                </View>
                <Ionicons name="chevron-forward" size={scaleFont(16)} color="#94A3B8" />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionCard,
                  { padding: scaleWidth(12), borderRadius: scaleWidth(10) },
                ]}
                onPress={() => handleActionClick('Wallet')}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.actionIconCircle,
                    { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) },
                  ]}
                >
                  <Ionicons name="wallet" size={scaleFont(18)} color="#800000" />
                </View>
                <Text style={[styles.actionLabel, { fontSize: scaleFont(13.5) }]} numberOfLines={1} ellipsizeMode="tail">
                  Wallet
                </Text>
                <Ionicons name="chevron-forward" size={scaleFont(16)} color="#94A3B8" />
              </TouchableOpacity>
            </View>

            {/* Row 3: Support & Settings */}
            <View style={[styles.actionRow, { marginBottom: scaleHeight(14) }]}>
              <TouchableOpacity
                style={[
                  styles.actionCard,
                  { padding: scaleWidth(12), borderRadius: scaleWidth(10), marginRight: scaleWidth(8) },
                ]}
                onPress={() => handleActionClick('Support')}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.actionIconCircle,
                    { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) },
                  ]}
                >
                  <Ionicons name="headset" size={scaleFont(18)} color="#800000" />
                </View>
                <Text style={[styles.actionLabel, { fontSize: scaleFont(13.5) }]} numberOfLines={1} ellipsizeMode="tail">
                  Support
                </Text>
                <Ionicons name="chevron-forward" size={scaleFont(16)} color="#94A3B8" />
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.actionCard,
                  { padding: scaleWidth(12), borderRadius: scaleWidth(10) },
                ]}
                onPress={() => handleActionClick('Settings')}
                activeOpacity={0.8}
              >
                <View
                  style={[
                    styles.actionIconCircle,
                    { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) },
                  ]}
                >
                  <Ionicons name="settings-sharp" size={scaleFont(18)} color="#800000" />
                </View>
                <Text style={[styles.actionLabel, { fontSize: scaleFont(13.5) }]} numberOfLines={1} ellipsizeMode="tail">
                  Settings
                </Text>
                <Ionicons name="chevron-forward" size={scaleFont(16)} color="#94A3B8" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Overall Overview Heading */}
          <View style={styles.sectionHeaderRow}>
            <Text style={[styles.sectionHeading, { fontSize: scaleFont(17) }]}>Overview</Text>
            <View style={styles.dividerLine} />
            <Ionicons name="sparkles" size={scaleFont(12)} color="#D97706" />
          </View>

          {isLoading ? (
            <AstrologerDashboardSkeleton />
          ) : (
            <>
              {/* Overview Metrics Cards: Row 1 (Requests & Completed) */}
              <View style={[styles.metricsRow, { marginTop: scaleHeight(10), marginBottom: scaleHeight(8) }]}>
                {/* Metric 1: Requests */}
                <View
                  style={[
                    styles.metricCard,
                    { padding: scaleWidth(12), borderRadius: scaleWidth(12), marginRight: scaleWidth(10) },
                  ]}
                >
                  <View
                    style={[
                      styles.metricIconCircle,
                      { width: scaleWidth(32), height: scaleWidth(32), borderRadius: scaleWidth(16) },
                    ]}
                  >
                    <Ionicons name="people" size={scaleFont(16)} color="#800000" />
                  </View>
                  <View style={{ marginLeft: scaleWidth(10), flex: 1 }}>
                    <Text style={[styles.metricValue, { fontSize: scaleFont(19) }]} numberOfLines={1}>
                      {overviewMetrics.requests}
                    </Text>
                    <Text style={[styles.metricLabel, { fontSize: scaleFont(11.5) }]} numberOfLines={1}>Requests</Text>
                  </View>
                </View>

                {/* Metric 2: Completed */}
                <View
                  style={[
                    styles.metricCard,
                    { padding: scaleWidth(12), borderRadius: scaleWidth(12) },
                  ]}
                >
                  <View
                    style={[
                      styles.metricIconCircleGreen,
                      { width: scaleWidth(32), height: scaleWidth(32), borderRadius: scaleWidth(16) },
                    ]}
                  >
                    <Ionicons name="checkmark-circle" size={scaleFont(16)} color="#15803D" />
                  </View>
                  <View style={{ marginLeft: scaleWidth(10), flex: 1 }}>
                    <Text style={[styles.metricValue, { fontSize: scaleFont(19), color: '#15803D' }]} numberOfLines={1}>
                      {overviewMetrics.completed}
                    </Text>
                    <Text style={[styles.metricLabel, { fontSize: scaleFont(11.5) }]} numberOfLines={1}>Completed</Text>
                  </View>
                </View>
              </View>

              {/* Overview Metrics: Row 2 (Full-width Earnings Card -> opens Earnings & Payouts) */}
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => setActiveTab('earnings')}
                style={[
                  styles.metricCard,
                  {
                    padding: scaleWidth(14),
                    borderRadius: scaleWidth(12),
                    marginBottom: scaleHeight(12),
                    justifyContent: 'space-between',
                    borderColor: '#FDE68A',
                    backgroundColor: '#FFFDF7',
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: scaleWidth(8) }}>
                  <View
                    style={[
                      styles.metricIconCircleAmber,
                      { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) },
                    ]}
                  >
                    <Ionicons name="cash" size={scaleFont(18)} color="#B45309" />
                  </View>
                  <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
                    <Text style={[styles.metricLabel, { fontSize: scaleFont(11.5) }]} numberOfLines={1}>
                      Total Earnings &amp; Payouts
                    </Text>
                    <Text
                      style={[styles.metricValue, { fontSize: scaleFont(20), color: '#B45309', marginTop: 2 }]}
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.75}
                    >
                      ₹{overviewMetrics.earnings.toLocaleString('en-IN')}
                    </Text>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <Text style={{ fontSize: scaleFont(11.5), color: '#800000', fontFamily: 'PlusJakartaSans_600SemiBold', marginRight: 4 }}>
                    View
                  </Text>
                  <Ionicons name="chevron-forward" size={scaleFont(16)} color="#800000" />
                </View>
              </TouchableOpacity>

              {/* Incoming Request Banner if any */}
              {incomingRequest && (
                <View
                  style={[
                    styles.consultationCard,
                    {
                      flexDirection: 'column',
                      padding: scaleWidth(14),
                      borderRadius: scaleWidth(12),
                      marginBottom: scaleHeight(16),
                      borderWidth: 1.5,
                      borderColor: '#D4AF37',
                      backgroundColor: '#FFFDF9',
                    },
                  ]}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(6) }}>
                    <View style={[styles.notificationDot, { position: 'relative', top: 0, right: 0, marginRight: scaleWidth(6) }]} />
                    <Text style={{ fontSize: scaleFont(12), fontWeight: '700', color: '#D97706', textTransform: 'uppercase' }}>
                      Incoming Consultation Request
                    </Text>
                  </View>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(10), marginBottom: scaleHeight(4) }}>
                    {incomingRequest.userAvatar ? (
                      <Image
                        source={{ uri: incomingRequest.userAvatar }}
                        style={{ width: scaleWidth(38), height: scaleWidth(38), borderRadius: scaleWidth(19), borderWidth: 1, borderColor: '#D4AF37' }}
                      />
                    ) : (
                      <View
                        style={{
                          width: scaleWidth(38),
                          height: scaleWidth(38),
                          borderRadius: scaleWidth(19),
                          backgroundColor: '#FEF3C7',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="person" size={scaleFont(18)} color="#B45309" />
                      </View>
                    )}
                    <View style={{ flex: 1 }}>
                      <Text style={{ fontSize: scaleFont(15.5), fontWeight: '700', color: '#1E293B' }}>
                        {incomingRequest.userName || 'Devotee'}
                      </Text>
                      <Text style={{ fontSize: scaleFont(12.5), color: '#64748B', marginTop: scaleHeight(2) }}>
                        Topic: {incomingRequest.topic || 'Vedic Guidance'} • {incomingRequest.channel === 'video' ? 'Video' : incomingRequest.channel === 'chat' ? 'Chat' : 'Audio'}
                      </Text>
                    </View>
                  </View>
                  <View style={{ flexDirection: 'row', gap: scaleWidth(10), marginTop: scaleHeight(10) }}>
                    <TouchableOpacity
                      style={{ flex: 1, paddingVertical: scaleHeight(8), borderRadius: scaleWidth(8), backgroundColor: '#2E7D32', alignItems: 'center' }}
                      onPress={async () => {
                        const targetReq = incomingRequest;
                        const targetId = targetReq.consultationId;
                        const targetUser = targetReq.userName;
                        setIncomingRequest(null);
                        if (targetReq.channel === 'audio' || targetReq.channel === 'video') {
                          if (onJoinLiveCall) {
                            onJoinLiveCall(targetReq);
                          }
                          loadSessions(true);
                          return;
                        }
                        await respondToConsultationApi(targetId, { decision: 'accepted' });
                        loadSessions();
                        if (onNavigateConsultationChat) {
                          onNavigateConsultationChat(targetId, targetUser);
                        }
                      }}
                    >
                      <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: scaleFont(12.5) }}>Accept & Connect</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={{ flex: 1, paddingVertical: scaleHeight(8), borderRadius: scaleWidth(8), borderWidth: 1, borderColor: '#C62828', alignItems: 'center' }}
                      onPress={async () => {
                        const targetReq = incomingRequest;
                        setIncomingRequest(null);
                        if (targetReq.channel === 'audio' || targetReq.channel === 'video') {
                          await rejectCallApi({ sessionId: targetReq.consultationId, reason: 'Declined by astrologer' }).catch(() => {});
                        } else {
                          await respondToConsultationApi(targetReq.consultationId, { decision: 'rejected' });
                        }
                        loadSessions();
                      }}
                    >
                      <Text style={{ color: '#C62828', fontWeight: '700', fontSize: scaleFont(12.5) }}>Decline</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Upcoming Consultation Section */}
              <View style={[styles.upcomingHeaderRow, { marginTop: scaleHeight(10), marginBottom: scaleHeight(10) }]}>
                <Text style={[styles.sectionHeading, { fontSize: scaleFont(17), flex: 1, marginRight: scaleWidth(8) }]} numberOfLines={1}>
                  Upcoming Consultation
                </Text>
                <TouchableOpacity onPress={() => setActiveTab('sessions')} activeOpacity={0.7}>
                  <Text style={[styles.viewScheduleLink, { fontSize: scaleFont(12.5) }]}>View Schedule →</Text>
                </TouchableOpacity>
              </View>

              {upcomingSession ? (() => {
                const isScheduled = upcomingSession.status === 'scheduled';
                const win = isScheduled ? getScheduleWindow(upcomingSession, nowTick) : null;
                const isWindowLive = !isScheduled || win?.state === 'active_window';
                const modeLabel =
                  upcomingSession?.channel === 'video'
                    ? 'Video Call'
                    : upcomingSession?.channel === 'chat'
                    ? 'Chat'
                    : 'Audio Call';
                const dateTimeLabel =
                  upcomingSession?.scheduledDate && upcomingSession?.scheduledTimeSlot
                    ? formatScheduledDisplay(
                        upcomingSession.scheduledDate,
                        upcomingSession.scheduledTimeSlot,
                        upcomingSession.scheduledFor
                      )
                    : upcomingSession?.time || 'Live Now';

                return (
                <TouchableOpacity
                  style={[
                    styles.consultationCard,
                    {
                      padding: scaleWidth(14),
                      borderRadius: scaleWidth(12),
                      marginBottom: scaleHeight(20),
                      alignItems: 'flex-start',
                    },
                  ]}
                  onPress={() => handleJoinScheduledOrLiveSession(upcomingSession)}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.consultationIconCircle,
                      { width: scaleWidth(42), height: scaleWidth(42), borderRadius: scaleWidth(21), marginTop: scaleHeight(2) },
                    ]}
                  >
                    <Ionicons
                      name={
                        upcomingSession?.channel === 'video'
                          ? 'videocam'
                          : upcomingSession?.channel === 'chat'
                          ? 'chatbubbles'
                          : 'call'
                      }
                      size={scaleFont(19)}
                      color="#800000"
                    />
                  </View>
                  <View style={[styles.consultationDetails, { marginLeft: scaleWidth(12) }]}>
                    {/* Top Row: Mode Tag + Schedule Status Pill */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: scaleHeight(4) }}>
                      <View
                        style={{
                          backgroundColor: '#FAF5ED',
                          borderWidth: 1,
                          borderColor: '#FDE68A',
                          paddingHorizontal: scaleWidth(8),
                          paddingVertical: scaleHeight(2),
                          borderRadius: scaleWidth(6),
                        }}
                      >
                        <Text style={{ fontSize: scaleFont(10.5), fontFamily: 'PlusJakartaSans_700Bold', color: '#800000' }}>
                          {modeLabel}
                        </Text>
                      </View>
                      <View
                        style={{
                          backgroundColor: isWindowLive ? '#F0FDF4' : '#EFF6FF',
                          borderWidth: 1,
                          borderColor: isWindowLive ? '#BBF7D0' : '#BFDBFE',
                          paddingHorizontal: scaleWidth(8),
                          paddingVertical: scaleHeight(2),
                          borderRadius: scaleWidth(10),
                        }}
                      >
                        <Text
                          style={{
                            fontSize: scaleFont(10.5),
                            fontFamily: 'PlusJakartaSans_700Bold',
                            color: isWindowLive ? '#15803D' : '#1D4ED8',
                          }}
                        >
                          {isScheduled ? (isWindowLive ? 'Live Slot' : 'Scheduled') : 'Live Now'}
                        </Text>
                      </View>
                    </View>

                    {/* Devotee Name */}
                    <Text style={[styles.consultationTimeMode, { fontSize: scaleFont(14.5) }]} numberOfLines={1} ellipsizeMode="tail">
                      Consultation with {upcomingSession?.userName}
                    </Text>

                    {/* Date & Time Row */}
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: scaleHeight(4) }}>
                      <Ionicons name="calendar-outline" size={scaleFont(13)} color="#800000" style={{ marginRight: scaleWidth(5) }} />
                      <Text
                        style={{
                          fontSize: scaleFont(12.5),
                          fontFamily: 'PlusJakartaSans_600SemiBold',
                          color: '#334155',
                          flexShrink: 1,
                        }}
                        numberOfLines={2}
                      >
                        {dateTimeLabel}
                      </Text>
                    </View>

                    {Boolean(upcomingSession?.topic && String(upcomingSession.topic).trim()) && (
                      <Text style={{ fontSize: scaleFont(11.5), color: '#64748B', marginTop: scaleHeight(3) }} numberOfLines={1} ellipsizeMode="tail">
                        Purpose: {String(upcomingSession.topic).trim()}
                      </Text>
                    )}
                  </View>
                </TouchableOpacity>
                );
              })() : (
                <TouchableOpacity
                  style={[
                    styles.consultationCard,
                    { padding: scaleWidth(14), borderRadius: scaleWidth(10), marginBottom: scaleHeight(20) },
                  ]}
                  onPress={() => setActiveTab('sessions')}
                  activeOpacity={0.8}
                >
                  <View
                    style={[
                      styles.consultationIconCircle,
                      { width: scaleWidth(38), height: scaleWidth(38), borderRadius: scaleWidth(19) },
                    ]}
                  >
                    <Ionicons name="calendar-outline" size={scaleFont(18)} color="#800000" />
                  </View>
                  <View style={[styles.consultationDetails, { marginLeft: scaleWidth(12) }]}>
                    <Text style={[styles.consultationTimeMode, { fontSize: scaleFont(14.5) }]}>
                      No Consultations Scheduled
                    </Text>
                    <Text
                      style={[styles.consultationClient, { fontSize: scaleFont(12), marginTop: scaleHeight(2) }]}
                      numberOfLines={1}
                      ellipsizeMode="tail"
                    >
                      Incoming devotee requests will appear here
                    </Text>
                  </View>
                  <Ionicons name="chevron-forward" size={scaleFont(18)} color="#800000" />
                </TouchableOpacity>
              )}
            </>
          )}
        </ScrollView>
      )}

      {/* ================= TAB 2: SESSIONS ================= */}
      {activeTab === 'sessions' && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        >
          <Text style={[styles.goldTag, { fontSize: scaleFont(11.5), marginTop: scaleHeight(12) }]}>
            CONSULTATION SESSIONS
          </Text>
          <Text style={[styles.pageHeading, { fontSize: scaleFont(22), marginVertical: scaleHeight(6) }]}>
            Client Queue & Appointments
          </Text>

          {isLoading ? (
            <AstrologerSessionsSkeleton />
          ) : (
            <>
              {/* Filter Chips */}
              <View style={[styles.filterRow, { marginVertical: scaleHeight(10) }]}>
                {(['all', 'upcoming', 'completed'] as const).map((filter) => {
                  const isSelected = sessionFilter === filter;
                  const allCount = sessions.length;
                  const upcomingCount = sessions.filter(
                    (s) => s.status === 'scheduled' || s.status === 'pending' || s.status === 'active'
                  ).length;
                  const completedCount = sessions.filter((s) => s.status === 'completed').length;
                  const countLabel =
                    filter === 'all'
                      ? `All (${allCount})`
                      : filter === 'upcoming'
                      ? `Upcoming (${upcomingCount})`
                      : `Completed (${completedCount})`;

                  return (
                    <TouchableOpacity
                      key={filter}
                      style={[
                        styles.filterChip,
                        isSelected && styles.filterChipActive,
                        {
                          paddingHorizontal: scaleWidth(14),
                          paddingVertical: scaleHeight(6),
                          borderRadius: scaleWidth(16),
                          marginRight: scaleWidth(8),
                        },
                      ]}
                      onPress={() => setSessionFilter(filter)}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          isSelected && styles.filterChipTextActive,
                          { fontSize: scaleFont(12.5) },
                        ]}
                      >
                        {countLabel}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              {/* Session Cards List */}
              <View style={{ gap: scaleHeight(12), marginBottom: scaleHeight(24) }}>
                {sessions.filter((item) => {
                  if (sessionFilter === 'upcoming') {
                    return item.status === 'scheduled' || item.status === 'pending' || item.status === 'active';
                  }
                  if (sessionFilter === 'completed') return item.status === 'completed';
                  return true;
                }).length === 0 ? (
                  <View
                    style={[
                      styles.emptyQueueCard,
                      {
                        padding: scaleWidth(24),
                        borderRadius: scaleWidth(12),
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.emptyQueueIconCircle,
                        {
                          width: scaleWidth(52),
                          height: scaleWidth(52),
                          borderRadius: scaleWidth(26),
                          marginBottom: scaleHeight(10),
                        },
                      ]}
                    >
                      <Ionicons name="chatbubbles-outline" size={scaleFont(26)} color="#800000" />
                    </View>
                    <Text
                      style={{
                        fontSize: scaleFont(14.5),
                        fontWeight: '700',
                        color: '#1E293B',
                        textAlign: 'center',
                        marginBottom: scaleHeight(4),
                      }}
                    >
                      No Sessions in this Category
                    </Text>
                    <Text
                      style={{
                        fontSize: scaleFont(12),
                        color: '#64748B',
                        textAlign: 'center',
                        lineHeight: 18,
                        maxWidth: '92%',
                      }}
                    >
                      Active, upcoming, and completed consultations from devotees will be displayed here.
                    </Text>
                  </View>
                ) : (
                  sessions
                    .filter((item) => {
                      if (sessionFilter === 'upcoming') {
                        return (
                          item.status === 'pending' ||
                          item.status === 'active' ||
                          (item.status === 'scheduled' && getScheduleWindow(item, nowTick).state !== 'expired')
                        );
                      }
                      if (sessionFilter === 'completed') return item.status === 'completed';
                      return true;
                    })
                    .map((item, idx) => {
                      const schedWindow = item.status === 'scheduled' ? getScheduleWindow(item, nowTick) : null;
                      const isSchedExpired = schedWindow?.state === 'expired';
                      const isSchedUpcoming = schedWindow?.state === 'upcoming';
                      const isSchedActive = schedWindow?.state === 'active_window';

                      const badgeBg =
                        item.status === 'completed' || isSchedActive
                          ? '#F0FDF4'
                          : isSchedExpired || item.status === 'cancelled' || item.status === 'rejected'
                          ? '#FEE2E2'
                          : item.status === 'pending'
                          ? '#FEF3C7'
                          : '#EFF6FF';
                      const badgeBorder =
                        item.status === 'completed' || isSchedActive
                          ? '#BBF7D0'
                          : isSchedExpired || item.status === 'cancelled' || item.status === 'rejected'
                          ? '#FECACA'
                          : item.status === 'pending'
                          ? '#FCD34D'
                          : '#BFDBFE';
                      const badgeText =
                        item.status === 'completed' || isSchedActive
                          ? '#15803D'
                          : isSchedExpired || item.status === 'cancelled' || item.status === 'rejected'
                          ? '#DC2626'
                          : item.status === 'pending'
                          ? '#B45309'
                          : '#1D4ED8';
                      const statusLabel = isSchedExpired
                        ? 'Time Expired'
                        : isSchedActive
                        ? 'Live Slot'
                        : item.status || 'Active';

                      return (
                      <View
                        key={item.consultationId || idx}
                        style={[
                          styles.sessionCard,
                          { padding: scaleWidth(14), borderRadius: scaleWidth(12) },
                        ]}
                      >
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: scaleWidth(8) }}>
                            {item.userAvatar ? (
                              <Image
                                source={{ uri: item.userAvatar }}
                                style={{
                                  width: scaleWidth(38),
                                  height: scaleWidth(38),
                                  borderRadius: scaleWidth(19),
                                  marginRight: scaleWidth(10),
                                  borderWidth: 1,
                                  borderColor: '#D4AF37',
                                }}
                              />
                            ) : (
                              <View
                                style={[
                                  styles.actionIconCircle,
                                  { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18), marginRight: scaleWidth(10) },
                                ]}
                              >
                                <Ionicons
                                  name={
                                    item.channel === 'video'
                                      ? 'videocam'
                                      : item.channel === 'chat'
                                      ? 'chatbubbles'
                                      : 'call'
                                  }
                                  size={scaleFont(17)}
                                  color="#800000"
                                />
                              </View>
                            )}
                            <View style={{ flex: 1 }}>
                              <Text style={{ fontSize: scaleFont(14.5), fontFamily: 'PlusJakartaSans_700Bold', color: '#1E293B' }} numberOfLines={1}>
                                {item.userName}
                              </Text>
                              {Boolean(item.topic && String(item.topic).trim()) && (
                                <Text style={{ fontSize: scaleFont(11.5), color: '#475569', marginTop: scaleHeight(2) }} numberOfLines={2}>
                                  Purpose: {String(item.topic).trim()}
                                </Text>
                              )}
                            </View>
                          </View>
                          <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(6), flexShrink: 0 }}>
                            {item.status === 'completed' && (
                              <View
                                style={[
                                  styles.sessionStatusBadge,
                                  {
                                    backgroundColor: '#F1F5F9',
                                    borderColor: '#CBD5E1',
                                  },
                                ]}
                              >
                                <Text style={{ fontSize: scaleFont(11), color: '#334155', fontWeight: '700' }}>
                                  {item.totalMinutes ?? 0} min
                                </Text>
                              </View>
                            )}
                            <View
                              style={[
                                styles.sessionStatusBadge,
                                {
                                  backgroundColor: badgeBg,
                                  borderColor: badgeBorder,
                                },
                              ]}
                            >
                              <Text
                                style={{
                                  fontSize: scaleFont(11),
                                  color: badgeText,
                                  fontWeight: '700',
                                  textTransform: 'capitalize',
                                }}
                              >
                                {statusLabel}
                              </Text>
                            </View>
                          </View>
                        </View>

                        <View
                          style={{
                            flexDirection: 'row',
                            justifyContent: 'space-between',
                            alignItems: 'center',
                            marginTop: scaleHeight(12),
                            paddingTop: scaleHeight(10),
                            borderTopWidth: 1,
                            borderTopColor: '#F1F5F9',
                          }}
                        >
                          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: scaleWidth(8) }}>
                            <Ionicons name="time-outline" size={scaleFont(13)} color="#64748B" style={{ marginRight: scaleWidth(4) }} />
                            <Text style={{ fontSize: scaleFont(11.5), color: '#64748B', flexShrink: 1 }} numberOfLines={2}>
                              {item.status === 'completed'
                                ? (item.endedAt || item.updatedAt || item.createdAt
                                    ? new Date(item.endedAt || item.updatedAt || item.createdAt).toLocaleString('en-IN', {
                                        day: '2-digit',
                                        month: 'short',
                                        year: 'numeric',
                                        hour: '2-digit',
                                        minute: '2-digit',
                                        hour12: true,
                                      })
                                    : 'Ended')
                                : (item.scheduledDate && item.scheduledTimeSlot
                                    ? formatScheduledDisplay(item.scheduledDate, item.scheduledTimeSlot, item.scheduledFor)
                                    : item.time || 'Live')}
                            </Text>
                          </View>

                          {item.status === 'pending' ? (
                            <View style={{ flexDirection: 'row', gap: scaleWidth(8) }}>
                              <TouchableOpacity
                                style={[
                                  styles.sessionActionBtn,
                                  {
                                    backgroundColor: '#2E7D32',
                                    paddingHorizontal: scaleWidth(12),
                                    paddingVertical: scaleHeight(6),
                                    borderRadius: scaleWidth(6),
                                  },
                                ]}
                                onPress={async () => {
                                  if (item.channel === 'audio' || item.channel === 'video') {
                                    if (onJoinLiveCall) {
                                      onJoinLiveCall(item);
                                    }
                                    loadSessions(true);
                                    return;
                                  }
                                  await respondToConsultationApi(item.consultationId, { decision: 'accepted' });
                                  loadSessions();
                                  if (onNavigateConsultationChat) {
                                    onNavigateConsultationChat(item.consultationId, item.userName);
                                  }
                                }}
                              >
                                <Text style={{ fontSize: scaleFont(12), fontWeight: '700', color: '#FFFFFF' }}>Accept</Text>
                              </TouchableOpacity>
                              <TouchableOpacity
                                style={[
                                  styles.sessionActionBtn,
                                  {
                                    backgroundColor: '#FFFFFF',
                                    borderWidth: 1,
                                    borderColor: '#DC2626',
                                    paddingHorizontal: scaleWidth(12),
                                    paddingVertical: scaleHeight(6),
                                    borderRadius: scaleWidth(6),
                                  },
                                ]}
                                onPress={async () => {
                                  if (item.channel === 'audio' || item.channel === 'video') {
                                    await rejectCallApi({ sessionId: item.consultationId, reason: 'Declined by astrologer' }).catch(() => {});
                                  } else {
                                    await respondToConsultationApi(item.consultationId, { decision: 'rejected' });
                                  }
                                  loadSessions();
                                }}
                              >
                                <Text style={{ fontSize: scaleFont(12), fontWeight: '700', color: '#DC2626' }}>Decline</Text>
                              </TouchableOpacity>
                            </View>
                          ) : item.status === 'completed' || item.status === 'cancelled' || item.status === 'rejected' || isSchedExpired ? (
                            <Text style={{ fontSize: scaleFont(12.5), fontWeight: '700', color: item.status === 'completed' ? '#15803D' : '#DC2626', flexShrink: 0, textTransform: 'capitalize' }}>
                              {isSchedExpired
                                ? 'Time Expired'
                                : item.status === 'completed'
                                ? `Completed (${item.totalMinutes ?? 0}m)`
                                : item.status}
                            </Text>
                          ) : (
                            <TouchableOpacity
                              style={[
                                styles.sessionActionBtn,
                                {
                                  backgroundColor: isSchedUpcoming ? '#F1F5F9' : '#800000',
                                  borderWidth: isSchedUpcoming ? 1 : 0,
                                  borderColor: '#CBD5E1',
                                  paddingHorizontal: scaleWidth(12),
                                  paddingVertical: scaleHeight(6),
                                  borderRadius: scaleWidth(6),
                                },
                              ]}
                              onPress={() => handleJoinScheduledOrLiveSession(item)}
                            >
                              <Text style={{ fontSize: scaleFont(12), fontWeight: '700', color: isSchedUpcoming ? '#64748B' : '#FFFFFF' }}>
                                {isSchedUpcoming
                                  ? 'Not Started'
                                  : item.channel === 'video'
                                  ? 'Join Video →'
                                  : item.channel === 'audio'
                                  ? 'Join Call →'
                                  : 'Join Chat →'}
                              </Text>
                            </TouchableOpacity>
                          )}
                        </View>
                      </View>
                      );
                    })
                )}
              </View>
            </>
          )}
        </ScrollView>
      )}

      {/* ================= TAB 3: EARNINGS ================= */}
      {activeTab === 'earnings' && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        >
          <Text style={[styles.goldTag, { fontSize: scaleFont(11.5), marginTop: scaleHeight(12) }]}>
            PAYOUT WALLET
          </Text>
          <Text style={[styles.pageHeading, { fontSize: scaleFont(22), marginVertical: scaleHeight(6) }]}>
            Earnings & Payouts
          </Text>

          {isLoading ? (
            <AstrologerEarningsSkeleton />
          ) : (
            <>
              {/* Primary Wallet Balance Card */}
              <View
                style={[
                  styles.walletHeroCard,
                  { padding: scaleWidth(18), borderRadius: scaleWidth(14), marginVertical: scaleHeight(10) },
                ]}
              >
                <Text style={{ fontSize: scaleFont(12.5), color: '#FDE68A', fontWeight: '600' }}>
                  {pt.availableBalanceLabel}
                </Text>
                <Text
                  style={{
                    fontSize: scaleFont(32),
                    fontFamily: 'PlusJakartaSans_700Bold',
                    color: '#FFFFFF',
                    marginTop: scaleHeight(4),
                  }}
                >
                  ₹{(overviewMetrics.withdrawableBalance ?? overviewMetrics.earnings).toLocaleString('en-IN')}
                </Text>
                <Text style={{ fontSize: scaleFont(11.5), color: 'rgba(255,255,255,0.8)', marginTop: scaleHeight(4) }}>
                  Payout Account: {astrologerData?.payoutUpiId || profileData.payoutUpiId || 'Configure UPI / Bank'}
                </Text>

                <TouchableOpacity
                  style={[
                    styles.walletWithdrawBtn,
                    {
                      marginTop: scaleHeight(14),
                      paddingVertical: scaleHeight(10),
                      borderRadius: scaleWidth(8),
                      opacity: (overviewMetrics.withdrawableBalance ?? overviewMetrics.earnings) > 0 ? 1 : 0.6,
                    },
                  ]}
                  onPress={() => {
                    const avail = overviewMetrics.withdrawableBalance ?? overviewMetrics.earnings;
                    if (avail <= 0) {
                      showDashboardPopup({
                        type: 'info',
                        title: 'No Balance Available',
                        badgeText: 'Payout Wallet',
                        message: 'You currently have ₹0 withdrawable consultation balance. Earnings from completed devotee sessions will credit here.',
                      });
                      return;
                    }
                    setPayoutAmountInput(String(avail));
                    setPayoutUpiInput(astrologerData?.payoutUpiId || profileData.payoutUpiId || '');
                    setPayoutModalVisible(true);
                  }}
                  activeOpacity={0.85}
                >
                  <Text style={{ color: '#800000', fontWeight: '700', fontSize: scaleFont(13.5) }}>
                    {pt.requestPayoutBtn} →
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Settlement History Card */}
              <View
                style={[
                  styles.card,
                  { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) },
                ]}
              >
                <Text style={[styles.cardTitle, { fontSize: scaleFont(15), marginBottom: scaleHeight(10) }]}>
                  {pt.payoutHistoryTitle}
                </Text>
                {payoutHistory.length === 0 ? (
                  <Text style={{ fontSize: scaleFont(12.5), color: '#64748B' }}>{pt.payoutNoHistory}</Text>
                ) : (
                  payoutHistory.slice(0, 8).map((po: any, idx: number) => {
                    const st = String(po.status || 'REQUESTED').toUpperCase();
                    const statusLabel =
                      st === 'PAID'
                        ? pt.payoutStatusPaid
                        : st === 'PROCESSING'
                        ? pt.payoutStatusProcessing
                        : st === 'REJECTED' || st === 'FAILED'
                        ? pt.payoutStatusRejected
                        : pt.payoutStatusRequested;
                    const badgeBg =
                      st === 'PAID'
                        ? '#DCFCE7'
                        : st === 'REJECTED' || st === 'FAILED'
                        ? '#FEE2E2'
                        : '#FEF3C7';
                    const badgeColor =
                      st === 'PAID'
                        ? '#15803D'
                        : st === 'REJECTED' || st === 'FAILED'
                        ? '#B91C1C'
                        : '#B45309';

                    return (
                      <View
                        key={po.payoutId || idx}
                        style={[
                          styles.breakdownRow,
                          idx === Math.min(payoutHistory.length, 8) - 1 && { borderBottomWidth: 0 },
                        ]}
                      >
                        <View style={{ flex: 1, marginRight: scaleWidth(8) }}>
                          <Text style={{ fontSize: scaleFont(13), fontWeight: '700', color: '#1E293B' }}>
                            ₹{Number(po.requestedAmount || 0).toLocaleString('en-IN')} ({po.payoutMode || 'UPI'})
                          </Text>
                          <Text style={{ fontSize: scaleFont(11), color: '#64748B', marginTop: 2 }}>
                            Net ₹{Number(po.netPayoutAmount || 0).toLocaleString('en-IN')} •{' '}
                            {po.payoutUpiId || (po.bankAccountNumber ? `Bank ••••${String(po.bankAccountNumber).slice(-4)}` : '')}
                            {(po.utrReference || po.utrNumber) ? ` • ${pt.utrRefLabel}: ${po.utrReference || po.utrNumber}` : ''}
                          </Text>
                        </View>
                        <View
                          style={{
                            backgroundColor: badgeBg,
                            paddingHorizontal: scaleWidth(8),
                            paddingVertical: scaleHeight(3),
                            borderRadius: scaleWidth(8),
                          }}
                        >
                          <Text style={{ fontSize: scaleFont(10.5), fontWeight: '700', color: badgeColor }}>
                            {statusLabel}
                          </Text>
                        </View>
                      </View>
                    );
                  })
                )}
              </View>

              {/* Withdrawal Request Modal */}
              <Modal
                visible={payoutModalVisible}
                transparent
                animationType="fade"
                onRequestClose={() => (payoutSubmitting ? undefined : setPayoutModalVisible(false))}
              >
                <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center', paddingHorizontal: scaleWidth(18) }}>
                  <View style={{ backgroundColor: '#FCFAF7', borderRadius: scaleWidth(18), padding: scaleWidth(18), width: '100%', maxWidth: 420, borderWidth: 1, borderColor: '#EADCCF' }}>
                    <Text style={{ fontSize: scaleFont(16), fontWeight: '800', color: '#800000' }}>
                      {pt.payoutSectionTitle}
                    </Text>
                    <Text style={{ fontSize: scaleFont(12), color: '#64748B', marginTop: scaleHeight(4) }}>
                      {pt.availableBalanceLabel}: ₹{(overviewMetrics.withdrawableBalance ?? overviewMetrics.earnings).toLocaleString('en-IN')}
                    </Text>

                    <View style={{ flexDirection: 'row', gap: scaleWidth(8), marginTop: scaleHeight(12) }}>
                      {(['UPI', 'BANK'] as const).map((m) => (
                        <TouchableOpacity
                          key={m}
                          onPress={() => setPayoutMode(m)}
                          style={{
                            flex: 1,
                            paddingVertical: scaleHeight(8),
                            borderRadius: scaleWidth(10),
                            borderWidth: 1.2,
                            borderColor: payoutMode === m ? '#9E1B22' : '#E2E8F0',
                            backgroundColor: payoutMode === m ? '#FFF5F5' : '#FFFFFF',
                            alignItems: 'center',
                          }}
                        >
                          <Text style={{ fontSize: scaleFont(12.5), fontWeight: '700', color: payoutMode === m ? '#9E1B22' : '#475569' }}>
                            {m === 'UPI' ? pt.payoutModeUpi : pt.payoutModeBank}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>

                    <TextInput
                      value={payoutAmountInput}
                      onChangeText={(t) => setPayoutAmountInput(t.replace(/[^0-9]/g, ''))}
                      placeholder={pt.payoutAmountPlaceholder}
                      keyboardType="number-pad"
                      style={{
                        marginTop: scaleHeight(10),
                        borderWidth: 1,
                        borderColor: '#CBD5E1',
                        borderRadius: scaleWidth(10),
                        paddingHorizontal: scaleWidth(12),
                        height: scaleHeight(42),
                        backgroundColor: '#FFFFFF',
                        fontSize: scaleFont(14),
                      }}
                    />

                    {payoutMode === 'UPI' ? (
                      <TextInput
                        value={payoutUpiInput}
                        onChangeText={setPayoutUpiInput}
                        placeholder="UPI ID (e.g. acharya@okicici)"
                        autoCapitalize="none"
                        style={{
                          marginTop: scaleHeight(8),
                          borderWidth: 1,
                          borderColor: '#CBD5E1',
                          borderRadius: scaleWidth(10),
                          paddingHorizontal: scaleWidth(12),
                          height: scaleHeight(42),
                          backgroundColor: '#FFFFFF',
                          fontSize: scaleFont(13.5),
                        }}
                      />
                    ) : (
                      <>
                        <TextInput
                          value={bankAccountInput}
                          onChangeText={setBankAccountInput}
                          placeholder="Bank Account Number"
                          keyboardType="number-pad"
                          style={{
                            marginTop: scaleHeight(8),
                            borderWidth: 1,
                            borderColor: '#CBD5E1',
                            borderRadius: scaleWidth(10),
                            paddingHorizontal: scaleWidth(12),
                            height: scaleHeight(42),
                            backgroundColor: '#FFFFFF',
                            fontSize: scaleFont(13.5),
                          }}
                        />
                        <TextInput
                          value={bankIfscInput}
                          onChangeText={(t) => setBankIfscInput(t.toUpperCase())}
                          placeholder="IFSC Code (e.g. HDFC0001234)"
                          autoCapitalize="characters"
                          style={{
                            marginTop: scaleHeight(8),
                            borderWidth: 1,
                            borderColor: '#CBD5E1',
                            borderRadius: scaleWidth(10),
                            paddingHorizontal: scaleWidth(12),
                            height: scaleHeight(42),
                            backgroundColor: '#FFFFFF',
                            fontSize: scaleFont(13.5),
                          }}
                        />
                      </>
                    )}

                    <View style={{ flexDirection: 'row', gap: scaleWidth(8), marginTop: scaleHeight(14) }}>
                      <TouchableOpacity
                        disabled={payoutSubmitting}
                        onPress={() => setPayoutModalVisible(false)}
                        style={{
                          flex: 1,
                          height: scaleHeight(42),
                          borderRadius: scaleWidth(10),
                          backgroundColor: '#F1F5F9',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Text style={{ fontWeight: '600', color: '#475569', fontSize: scaleFont(13) }}>{pt.cfCloseModal}</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        disabled={payoutSubmitting}
                        onPress={async () => {
                          const reqAmt = Number(payoutAmountInput);
                          const astroId = String(astrologerData?._id || astrologerData?.id || '');
                          if (!astroId) {
                            setPayoutModalVisible(false);
                            showDashboardPopup({
                              type: 'info',
                              title: 'Session Required',
                              message: 'Please re-login as an approved Astrologer to submit payout requests.',
                            });
                            return;
                          }
                          setPayoutSubmitting(true);
                          try {
                            const res = await requestAstrologerPayoutApi({
                              astrologerId: astroId,
                              astrologerName: resolvedName,
                              amount: reqAmt,
                              payoutMode,
                              payoutUpiId: payoutMode === 'UPI' ? payoutUpiInput.trim() : undefined,
                              bankAccountNumber: payoutMode === 'BANK' ? bankAccountInput.trim() : undefined,
                              bankIfscCode: payoutMode === 'BANK' ? bankIfscInput.trim() : undefined,
                              accountHolder: resolvedName,
                            });
                            setPayoutModalVisible(false);
                            if (res?.success) {
                              const nextBal = Number(res.data?.newBalance ?? Math.max(0, (overviewMetrics.withdrawableBalance ?? overviewMetrics.earnings) - reqAmt));
                              setOverviewMetrics((prev) => ({ ...prev, withdrawableBalance: nextBal }));
                              loadPayoutHistory();
                              showDashboardPopup({
                                type: 'success',
                                title: pt.payoutStatusRequested,
                                badgeText: `₹${reqAmt.toLocaleString('en-IN')}`,
                                message: pt.payoutRequestedMsg,
                              });
                            } else {
                              showDashboardPopup({
                                type: 'info',
                                title: pt.cfFailedTitle,
                                message: res?.message || 'Unable to submit payout request.',
                              });
                            }
                          } catch (err: any) {
                            setPayoutModalVisible(false);
                            showDashboardPopup({
                              type: 'info',
                              title: pt.cfFailedTitle,
                              message: err?.message || 'Unable to submit payout request.',
                            });
                          } finally {
                            setPayoutSubmitting(false);
                          }
                        }}
                        style={{
                          flex: 1.5,
                          height: scaleHeight(42),
                          borderRadius: scaleWidth(10),
                          backgroundColor: '#9E1B22',
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        {payoutSubmitting ? (
                          <ActivityIndicator size="small" color="#FFFFFF" />
                        ) : (
                          <Text style={{ fontWeight: '700', color: '#FFFFFF', fontSize: scaleFont(13) }}>{pt.payoutSubmitBtn}</Text>
                        )}
                      </TouchableOpacity>
                    </View>
                  </View>
                </View>
              </Modal>

              {/* Revenue Breakdown */}
              <View
                style={[
                  styles.card,
                  { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginBottom: scaleHeight(14) },
                ]}
              >
                <Text style={[styles.cardTitle, { fontSize: scaleFont(15), marginBottom: scaleHeight(12) }]}>
                  Consultation Mode Breakdown
                </Text>

                {(() => {
                  const audioSessions = sessions.filter((s) => s.channel === 'audio');
                  const videoSessions = sessions.filter((s) => s.channel === 'video');
                  const chatSessions = sessions.filter((s) => s.channel === 'chat');
                  const audioEarn = audioSessions.reduce((acc, s) => acc + (Number(s.totalBilled) || 0), 0);
                  const videoEarn = videoSessions.reduce((acc, s) => acc + (Number(s.totalBilled) || 0), 0);
                  const chatEarn = chatSessions.reduce((acc, s) => acc + (Number(s.totalBilled) || 0), 0);

                  return (
                    <>
                      <View style={styles.breakdownRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: scaleWidth(8) }}>
                          <Ionicons name="call" size={scaleFont(16)} color="#800000" style={{ marginRight: 8 }} />
                          <Text style={{ fontSize: scaleFont(13), color: '#1E293B', fontWeight: '500' }}>
                            Audio Consultations ({audioSessions.length})
                          </Text>
                        </View>
                        <Text style={{ fontSize: scaleFont(13.5), fontWeight: '700', color: '#1E293B' }}>₹{audioEarn.toLocaleString('en-IN')}</Text>
                      </View>

                      <View style={styles.breakdownRow}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: scaleWidth(8) }}>
                          <Ionicons name="videocam" size={scaleFont(16)} color="#800000" style={{ marginRight: 8 }} />
                          <Text style={{ fontSize: scaleFont(13), color: '#1E293B', fontWeight: '500' }}>
                            Video Consultations ({videoSessions.length})
                          </Text>
                        </View>
                        <Text style={{ fontSize: scaleFont(13.5), fontWeight: '700', color: '#1E293B' }}>₹{videoEarn.toLocaleString('en-IN')}</Text>
                      </View>

                      <View style={[styles.breakdownRow, { borderBottomWidth: 0 }]}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: scaleWidth(8) }}>
                          <Ionicons name="chatbubbles" size={scaleFont(16)} color="#800000" style={{ marginRight: 8 }} />
                          <Text style={{ fontSize: scaleFont(13), color: '#1E293B', fontWeight: '500' }}>
                            Live Chat ({chatSessions.length})
                          </Text>
                        </View>
                        <Text style={{ fontSize: scaleFont(13.5), fontWeight: '700', color: '#1E293B' }}>₹{chatEarn.toLocaleString('en-IN')}</Text>
                      </View>
                    </>
                  );
                })()}
              </View>

              {/* Transaction History Option Card */}
              <TouchableOpacity
                activeOpacity={0.82}
                onPress={() => onNavigateTransactions?.()}
                style={[
                  styles.card,
                  {
                    padding: scaleWidth(16),
                    borderRadius: scaleWidth(12),
                    marginBottom: scaleHeight(20),
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginRight: scaleWidth(10) }}>
                  <View
                    style={[
                      styles.actionIconCircle,
                      { width: scaleWidth(40), height: scaleWidth(40), borderRadius: scaleWidth(20) },
                    ]}
                  >
                    <Ionicons name="receipt-outline" size={scaleFont(20)} color="#800000" />
                  </View>
                  <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
                    <Text style={[styles.cardTitle, { fontSize: scaleFont(14.5) }]} numberOfLines={1}>
                      Transaction History
                    </Text>
                    <Text style={{ fontSize: scaleFont(11.5), color: '#64748B', marginTop: 2 }} numberOfLines={1}>
                      View all consultation earnings &amp; TXN IDs
                    </Text>
                  </View>
                </View>
                <Ionicons name="chevron-forward" size={scaleFont(18)} color="#800000" />
              </TouchableOpacity>
            </>
          )}
        </ScrollView>
      )}

      {/* ================= TAB 4: PROFILE ================= */}
      {activeTab === 'profile' && (
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scrollContent, { paddingHorizontal: horizontalPadding }]}
        >
          {/* Header Row */}
          <View style={{ marginTop: scaleHeight(12) }}>
            <Text style={[styles.goldTag, { fontSize: scaleFont(11.5) }]}>
              PARTNER PROFILE
            </Text>
            <Text style={[styles.pageHeading, { fontSize: scaleFont(22), marginVertical: scaleHeight(4) }]}>
              Account & Preferences
            </Text>
          </View>

          {/* Profile Card */}
          <View
            style={[
              styles.card,
              { padding: scaleWidth(16), borderRadius: scaleWidth(12), marginVertical: scaleHeight(10) },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(12) }}>
              <View style={styles.avatarWrapper}>
                {hasCustomAvatar && avatarUri ? (
                  <Image
                    source={{ uri: avatarUri }}
                    onError={() => setImageLoadError(true)}
                    style={{
                      width: scaleWidth(60),
                      height: scaleWidth(60),
                      borderRadius: scaleWidth(30),
                      borderWidth: 2,
                      borderColor: '#D4AF37',
                    }}
                  />
                ) : (
                  <View
                    style={{
                      width: scaleWidth(60),
                      height: scaleWidth(60),
                      borderRadius: scaleWidth(30),
                      borderWidth: 2,
                      borderColor: '#D4AF37',
                      backgroundColor: '#FEF3C7',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Text style={{ color: '#92400E', fontWeight: '700', fontSize: scaleFont(20) }}>
                      {resolvedName.slice(0, 2).toUpperCase()}
                    </Text>
                  </View>
                )}
              </View>

              <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
                <Text style={{ fontSize: scaleFont(17), fontFamily: 'PlayfairDisplay_700Bold', color: '#1E293B' }}>
                  {resolvedName}
                </Text>
                <Text style={{ fontSize: scaleFont(12.5), color: '#800000', fontWeight: '600', marginTop: 2 }}>
                  {profileData.primarySpecialization} • {profileData.experience} Yrs
                </Text>
                <View
                  style={{
                    backgroundColor: '#F0FDF4',
                    borderColor: '#86EFAC',
                    borderWidth: 1,
                    paddingHorizontal: 8,
                    paddingVertical: 2,
                    borderRadius: 10,
                    alignSelf: 'flex-start',
                    marginTop: 4,
                  }}
                >
                  <Text style={{ fontSize: scaleFont(11), color: '#15803D', fontWeight: '700' }}>
                    ✓ Verified Council Partner
                  </Text>
                </View>
              </View>
            </View>

            <View style={styles.profileDetailRow}>
              <Text style={styles.profileLabel}>{strings.registeredPhoneLabel || 'Registered Phone'}:</Text>
              <Text style={styles.profileValue}>{profileData.phone || '+91 98765 43210'}</Text>
            </View>
            <View style={styles.profileDetailRow}>
              <Text style={styles.profileLabel}>{strings.payoutUpiLabel || 'Payout UPI ID'}:</Text>
              <Text style={styles.profileValue}>{profileData.payoutUpiId || 'acharya@upi'}</Text>
            </View>
            <View style={styles.profileDetailRow}>
              <Text style={styles.profileLabel}>{strings.chatRateLabel || 'Chat Consultation Rate'}:</Text>
              <Text style={styles.profileValue}>₹{profileData.chatRate || 25} / min</Text>
            </View>
            <View style={styles.profileDetailRow}>
              <Text style={styles.profileLabel}>{strings.callRateLabel || 'Audio Call Rate'}:</Text>
              <Text style={styles.profileValue}>₹{profileData.callRate || 35} / min</Text>
            </View>
            <View style={[styles.profileDetailRow, { borderBottomWidth: 0 }]}>
              <Text style={styles.profileLabel}>{strings.videoRateLabel || 'Video Call Rate'}:</Text>
              <Text style={styles.profileValue}>₹{profileData.videoRate || 50} / min</Text>
            </View>

            {/* Edit Profile Action Button */}
            <TouchableOpacity
              style={[
                styles.editProfileBtn,
                {
                  height: scaleHeight(44),
                  borderRadius: scaleWidth(8),
                  marginTop: scaleHeight(14),
                },
              ]}
              onPress={() => {
                setEditForm({
                  displayName: profileData.displayName,
                  phone: profileData.phone,
                  payoutUpiId: profileData.payoutUpiId,
                  experience: profileData.experience,
                  primarySpecialization: profileData.primarySpecialization,
                  chatRate: profileData.chatRate,
                  callRate: profileData.callRate,
                  videoRate: profileData.videoRate,
                  bio: profileData.bio,
                  photoUri: avatarUri,
                });
                setIsEditProfileVisible(true);
              }}
              activeOpacity={0.8}
            >
              <Ionicons name="create-outline" size={scaleFont(18)} color="#800000" style={{ marginRight: 6 }} />
              <Text style={[styles.editProfileBtnText, { fontSize: scaleFont(13.5) }]}>
                {strings.editProfileBtn || 'Edit Profile Information'}
              </Text>
            </TouchableOpacity>
          </View>

          {/* Partner Portal Sign Out */}
          <View style={{ marginBottom: scaleHeight(24) }}>
            <TouchableOpacity
              style={[
                styles.profileActionBtn,
                {
                  height: scaleHeight(46),
                  borderRadius: scaleWidth(8),
                  backgroundColor: '#FEF2F2',
                  borderColor: '#FECACA',
                },
              ]}
              onPress={() => setShowSignOutModal(true)}
            >
              <Ionicons name="log-out-outline" size={scaleFont(18)} color="#DC2626" style={{ marginRight: 8 }} />
              <Text style={{ fontSize: scaleFont(13.5), fontWeight: '700', color: '#DC2626' }}>
                Sign Out of Partner Portal
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      )}

      {/* 4-Tab Bottom Navigation Bar (Clean Vector Icons, No Broken Emojis) */}
      <View style={[styles.bottomNavBar, { paddingBottom: Math.max(insets.bottom, 8) }]}>
        {/* Tab 1: Home */}
        <TouchableOpacity
          style={styles.navTab}
          onPress={() => setActiveTab('home')}
          activeOpacity={0.7}
        >
          <Ionicons
            name={activeTab === 'home' ? 'home' : 'home-outline'}
            size={scaleFont(22)}
            color={activeTab === 'home' ? '#800000' : '#64748B'}
          />
          <Text style={[styles.navText, activeTab === 'home' && styles.navTextActive]}>Home</Text>
          {activeTab === 'home' && <View style={styles.activeBar} />}
        </TouchableOpacity>

        {/* Tab 2: Sessions */}
        <TouchableOpacity
          style={styles.navTab}
          onPress={() => setActiveTab('sessions')}
          activeOpacity={0.7}
        >
          <Ionicons
            name={activeTab === 'sessions' ? 'calendar' : 'calendar-outline'}
            size={scaleFont(22)}
            color={activeTab === 'sessions' ? '#800000' : '#64748B'}
          />
          <Text style={[styles.navText, activeTab === 'sessions' && styles.navTextActive]}>Sessions</Text>
          {activeTab === 'sessions' && <View style={styles.activeBar} />}
        </TouchableOpacity>

        {/* Tab 3: Earnings */}
        <TouchableOpacity
          style={styles.navTab}
          onPress={() => setActiveTab('earnings')}
          activeOpacity={0.7}
        >
          <Ionicons
            name={activeTab === 'earnings' ? 'wallet' : 'wallet-outline'}
            size={scaleFont(22)}
            color={activeTab === 'earnings' ? '#800000' : '#64748B'}
          />
          <Text style={[styles.navText, activeTab === 'earnings' && styles.navTextActive]}>Earnings</Text>
          {activeTab === 'earnings' && <View style={styles.activeBar} />}
        </TouchableOpacity>

        {/* Tab 4: Profile */}
        <TouchableOpacity
          style={styles.navTab}
          onPress={() => setActiveTab('profile')}
          activeOpacity={0.7}
        >
          <Ionicons
            name={activeTab === 'profile' ? 'person' : 'person-outline'}
            size={scaleFont(22)}
            color={activeTab === 'profile' ? '#800000' : '#64748B'}
          />
          <Text style={[styles.navText, activeTab === 'profile' && styles.navTextActive]}>Profile</Text>
          {activeTab === 'profile' && <View style={styles.activeBar} />}
        </TouchableOpacity>
      </View>

      {/* Consultation Availability Confirmation Popup */}
      <VedicPopupModal
        visible={availabilityModalVisible}
        type="confirm"
        customIcon={
          <Ionicons
            name={!targetStatus ? 'cloud-offline-outline' : 'radio-outline'}
            size={scaleFont(28)}
            color={!targetStatus ? '#800000' : '#15803D'}
          />
        }
        title={!targetStatus ? strings.availabilityOfflineTitle : strings.availabilityOnlineTitle}
        badgeText={!targetStatus ? 'Offline Mode' : 'Online Mode'}
        message={!targetStatus ? strings.availabilityOfflineMessage : strings.availabilityOnlineMessage}
        confirmText={!targetStatus ? strings.goOfflineBtn : strings.goOnlineBtn}
        cancelText={strings.cancelBtn || 'Cancel'}
        onConfirm={async () => {
          setIsOnline(targetStatus);
          setAvailabilityModalVisible(false);
          try {
            await updateAstrologerAvailabilityApi(targetStatus);
            const currentSession = await AsyncStorage.getItem('@rudhvi_auth_astrologer_session');
            if (currentSession) {
              const parsed = JSON.parse(currentSession);
              parsed.isOnline = targetStatus;
              await AsyncStorage.setItem('@rudhvi_auth_astrologer_session', JSON.stringify(parsed));
            }
            if (updateAstrologer) {
              updateAstrologer({ isOnline: targetStatus });
            }
          } catch (err) {
            console.warn('Astrologer availability sync fallback:', err);
          }
        }}
        onCancel={() => setAvailabilityModalVisible(false)}
      />

      {/* Vedic Astrologer Sign Out Modal */}
      <AstrologerSignOutModal
        visible={showSignOutModal}
        onCancel={() => setShowSignOutModal(false)}
        onConfirm={() => {
          setShowSignOutModal(false);
          if (onLogout) onLogout();
        }}
        astrologerName={resolvedName}
        currentLanguage={currentLanguage}
      />

      {/* Edit Partner Profile Modal */}
      <Modal
        visible={isEditProfileVisible}
        transparent={true}
        animationType="slide"
        onRequestClose={() => {
          if (!isSavingProfile) setIsEditProfileVisible(false);
        }}
      >
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}
        >
          <View style={styles.modalContainer}>
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <View style={{ flex: 1, marginRight: 12 }}>
                <Text style={[styles.modalTitle, { fontSize: scaleFont(19) }]}>
                  {strings.editProfileTitle || 'Edit Partner Profile'}
                </Text>
                <Text style={[styles.modalSubtitle, { fontSize: scaleFont(12) }]}>
                  {strings.editProfileSubtitle || 'Update your profile information and consultation rates'}
                </Text>
              </View>
              <TouchableOpacity
                style={styles.modalCloseBtn}
                onPress={() => setIsEditProfileVisible(false)}
                disabled={isSavingProfile}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons name="close" size={scaleFont(22)} color="#64748B" />
              </TouchableOpacity>
            </View>

            {/* Modal Body */}
            <ScrollView
              contentContainerStyle={styles.modalBody}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {/* Photo Picker */}
              <View style={styles.avatarPickerContainer}>
                <TouchableOpacity
                  style={styles.avatarPickerWrapper}
                  onPress={() => setShowPhotoOptionsModal(true)}
                  activeOpacity={0.8}
                >
                  {editForm.photoUri && isValidImageUri(editForm.photoUri) ? (
                    <Image
                      source={{ uri: editForm.photoUri }}
                      style={[
                        styles.avatarPickerImage,
                        {
                          width: scaleWidth(76),
                          height: scaleWidth(76),
                          borderRadius: scaleWidth(38),
                        },
                      ]}
                    />
                  ) : hasCustomAvatar && avatarUri ? (
                    <Image
                      source={{ uri: avatarUri }}
                      style={[
                        styles.avatarPickerImage,
                        {
                          width: scaleWidth(76),
                          height: scaleWidth(76),
                          borderRadius: scaleWidth(38),
                        },
                      ]}
                    />
                  ) : (
                    <View
                      style={[
                        styles.avatarPickerImage,
                        {
                          width: scaleWidth(76),
                          height: scaleWidth(76),
                          borderRadius: scaleWidth(38),
                          backgroundColor: '#FEF3C7',
                          borderWidth: 2,
                          borderColor: '#D4AF37',
                          alignItems: 'center',
                          justifyContent: 'center',
                        },
                      ]}
                    >
                      <Text style={{ color: '#92400E', fontWeight: '700', fontSize: scaleFont(24) }}>
                        {resolvedName.slice(0, 2).toUpperCase()}
                      </Text>
                    </View>
                  )}
                  <View
                    style={[
                      styles.avatarCameraBadge,
                      {
                        width: scaleWidth(26),
                        height: scaleWidth(26),
                        borderRadius: scaleWidth(13),
                      },
                    ]}
                  >
                    <Ionicons name="camera" size={scaleFont(14)} color="#FFFFFF" />
                  </View>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => setShowPhotoOptionsModal(true)}
                  hitSlop={{ top: 8, bottom: 8, left: 10, right: 10 }}
                >
                  <Text style={[styles.changePhotoLink, { fontSize: scaleFont(12.5) }]}>
                    {strings.changePhoto || 'Change Photo'}
                  </Text>
                </TouchableOpacity>
              </View>

              {/* Display Name */}
              <View style={styles.formSection}>
                <Text style={[styles.formLabel, { fontSize: scaleFont(12.5) }]}>
                  {strings.displayNameLabel || 'Display Name'} *
                </Text>
                <TextInput
                  style={[styles.formInput, { height: scaleHeight(44), fontSize: scaleFont(13.5) }]}
                  value={editForm.displayName}
                  onChangeText={(text) => setEditForm((p) => ({ ...p, displayName: text }))}
                  placeholder="e.g. Acharya Rajesh Sharma"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="words"
                />
              </View>

              {/* Specialization */}
              <View style={styles.formSection}>
                <Text style={[styles.formLabel, { fontSize: scaleFont(12.5) }]}>
                  {strings.primarySpecializationLabel || 'Primary Specialization'}
                </Text>
                <TextInput
                  style={[styles.formInput, { height: scaleHeight(44), fontSize: scaleFont(13.5) }]}
                  value={editForm.primarySpecialization}
                  onChangeText={(text) => setEditForm((p) => ({ ...p, primarySpecialization: text }))}
                  placeholder="e.g. Vedic Astrology, Kundli"
                  placeholderTextColor="#94A3B8"
                />
              </View>

              {/* Experience & Registered Phone Row */}
              <View style={styles.ratesRow}>
                <View style={[styles.rateInputCol, { flex: 1 }]}>
                  <Text style={[styles.formLabel, { fontSize: scaleFont(12.5) }]}>
                    {strings.experienceYearsLabel || 'Experience (Yrs)'}
                  </Text>
                  <TextInput
                    style={[styles.formInput, { height: scaleHeight(44), fontSize: scaleFont(13.5) }]}
                    value={editForm.experience}
                    onChangeText={(text) => setEditForm((p) => ({ ...p, experience: text }))}
                    placeholder="e.g. 10"
                    placeholderTextColor="#94A3B8"
                    keyboardType="numeric"
                  />
                </View>
                <View style={[styles.rateInputCol, { flex: 1.5 }]}>
                  <Text style={[styles.formLabel, { fontSize: scaleFont(12.5) }]}>
                    {strings.registeredPhoneLabel || 'Mobile Number'}
                  </Text>
                  <TextInput
                    style={[styles.formInput, { height: scaleHeight(44), fontSize: scaleFont(13.5) }]}
                    value={editForm.phone}
                    onChangeText={(text) => setEditForm((p) => ({ ...p, phone: text }))}
                    placeholder="+91 98765 43210"
                    placeholderTextColor="#94A3B8"
                    keyboardType="phone-pad"
                  />
                </View>
              </View>

              {/* Payout UPI ID */}
              <View style={[styles.formSection, { marginTop: scaleHeight(12) }]}>
                <Text style={[styles.formLabel, { fontSize: scaleFont(12.5) }]}>
                  {strings.payoutUpiLabel || 'Payout UPI ID'}
                </Text>
                <TextInput
                  style={[styles.formInput, { height: scaleHeight(44), fontSize: scaleFont(13.5) }]}
                  value={editForm.payoutUpiId}
                  onChangeText={(text) => setEditForm((p) => ({ ...p, payoutUpiId: text }))}
                  placeholder="e.g. acharya@upi"
                  placeholderTextColor="#94A3B8"
                  autoCapitalize="none"
                />
              </View>

              {/* Consultation Rates Section */}
              <View style={[styles.formSection, { marginTop: scaleHeight(8) }]}>
                <Text
                  style={[
                    styles.formLabel,
                    { fontSize: scaleFont(13), fontWeight: '700', color: '#800000', marginBottom: 8 },
                  ]}
                >
                  {strings.consultationRatesLabel || 'Consultation Fees (₹ / Min)'}
                </Text>
                <View style={styles.ratesRow}>
                  <View style={styles.rateInputCol}>
                    <Text style={[styles.formLabel, { fontSize: scaleFont(11.5) }]}>
                      {strings.chatRateLabel || 'Chat'}
                    </Text>
                    <TextInput
                      style={[styles.formInput, { height: scaleHeight(42), fontSize: scaleFont(13) }]}
                      value={editForm.chatRate}
                      onChangeText={(text) => setEditForm((p) => ({ ...p, chatRate: text }))}
                      placeholder="₹25"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.rateInputCol}>
                    <Text style={[styles.formLabel, { fontSize: scaleFont(11.5) }]}>
                      {strings.callRateLabel || 'Audio'}
                    </Text>
                    <TextInput
                      style={[styles.formInput, { height: scaleHeight(42), fontSize: scaleFont(13) }]}
                      value={editForm.callRate}
                      onChangeText={(text) => setEditForm((p) => ({ ...p, callRate: text }))}
                      placeholder="₹35"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.rateInputCol}>
                    <Text style={[styles.formLabel, { fontSize: scaleFont(11.5) }]}>
                      {strings.videoRateLabel || 'Video'}
                    </Text>
                    <TextInput
                      style={[styles.formInput, { height: scaleHeight(42), fontSize: scaleFont(13) }]}
                      value={editForm.videoRate}
                      onChangeText={(text) => setEditForm((p) => ({ ...p, videoRate: text }))}
                      placeholder="₹50"
                      placeholderTextColor="#94A3B8"
                      keyboardType="numeric"
                    />
                  </View>
                </View>
              </View>

              {/* Bio / About */}
              <View style={[styles.formSection, { marginTop: scaleHeight(8) }]}>
                <Text style={[styles.formLabel, { fontSize: scaleFont(12.5) }]}>
                  {strings.bioLabel || 'About / Professional Bio'}
                </Text>
                <TextInput
                  style={[styles.formInputMulti, { height: scaleHeight(80), fontSize: scaleFont(13) }]}
                  value={editForm.bio}
                  onChangeText={(text) => setEditForm((p) => ({ ...p, bio: text }))}
                  placeholder="Share a brief overview of your astrological experience..."
                  placeholderTextColor="#94A3B8"
                  multiline={true}
                  numberOfLines={3}
                />
              </View>
            </ScrollView>

            {/* Modal Footer Buttons */}
            <View style={[styles.modalFooter, { paddingBottom: Math.max(insets.bottom, 14) }]}>
              <TouchableOpacity
                style={styles.cancelModalBtn}
                onPress={() => setIsEditProfileVisible(false)}
                disabled={isSavingProfile}
                activeOpacity={0.8}
              >
                <Text style={[styles.cancelModalBtnText, { fontSize: scaleFont(13.5) }]}>
                  {strings.cancelBtn || 'Cancel'}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.saveModalBtn}
                onPress={handleSaveProfile}
                disabled={isSavingProfile}
                activeOpacity={0.8}
              >
                {isSavingProfile ? (
                  <ActivityIndicator color="#FFFFFF" size="small" />
                ) : (
                  <Text style={[styles.saveModalBtnText, { fontSize: scaleFont(14) }]}>
                    {strings.saveChangesBtn || 'Save Changes'}
                  </Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Photo Picker Options Modal (Gallery or Camera) */}
      <Modal
        visible={showPhotoOptionsModal}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowPhotoOptionsModal(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowPhotoOptionsModal(false)}
        >
          <View style={[styles.photoOptionsModalContainer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
            <Text style={[styles.modalTitle, { fontSize: scaleFont(17), marginBottom: scaleHeight(12) }]}>
              {strings.changePhoto || 'Change Profile Photo'}
            </Text>

            <TouchableOpacity
              style={styles.photoOptionItem}
              onPress={pickImageFromGallery}
              activeOpacity={0.7}
            >
              <View style={styles.photoOptionIconBox}>
                <Ionicons name="images-outline" size={scaleFont(22)} color="#800000" />
              </View>
              <Text style={[styles.photoOptionText, { fontSize: scaleFont(14.5) }]}>
                {strings.chooseFromGallery || 'Choose from Gallery'}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.photoOptionItem, { borderBottomWidth: 0 }]}
              onPress={captureImageWithCamera}
              activeOpacity={0.7}
            >
              <View style={styles.photoOptionIconBox}>
                <Ionicons name="camera-outline" size={scaleFont(22)} color="#800000" />
              </View>
              <Text style={[styles.photoOptionText, { fontSize: scaleFont(14.5) }]}>
                {strings.takePhoto || 'Take Photo with Camera'}
              </Text>
            </TouchableOpacity>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* General Dashboard Feedback Vedic Popup Modal */}
      <VedicPopupModal
        visible={dashboardModal.visible}
        type={dashboardModal.type || 'info'}
        title={dashboardModal.title}
        badgeText={dashboardModal.badgeText}
        subBadgeText={dashboardModal.subBadgeText}
        message={dashboardModal.message}
        confirmText={dashboardModal.confirmText}
        cancelText={dashboardModal.cancelText}
        onConfirm={dashboardModal.onConfirm || (() => setDashboardModal((p) => ({ ...p, visible: false })))}
        onCancel={dashboardModal.onCancel || (() => setDashboardModal((p) => ({ ...p, visible: false })))}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  topBar: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: 'rgba(180, 83, 9, 0.1)',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sunIcon: {
    color: '#E65100',
  },
  brandTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    color: '#800000',
    fontWeight: '700',
    letterSpacing: 0.3,
  },
  notificationBtn: {
    position: 'relative',
    padding: 6,
    justifyContent: 'center',
    alignItems: 'center',
  },
  profileSettingsBtn: {
    backgroundColor: '#FAF5ED',
    borderWidth: 1,
    borderColor: '#EFE2CD',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  notificationDot: {
    position: 'absolute',
    top: 5,
    right: 5,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#DC2626',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  scrollContent: {
    paddingBottom: 24,
  },
  goldTag: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#B45309',
    letterSpacing: 1.3,
    textTransform: 'uppercase',
  },
  pageHeading: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  profileRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  avatarWrapper: {
    position: 'relative',
  },
  avatarImage: {
    borderWidth: 2,
    borderColor: '#FEF3C7',
  },
  verifiedBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#15803D',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  profileTextWrapper: {
    flex: 1,
  },
  welcomeGreeting: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  welcomeSub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
  dateCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  dateTextWeekday: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#1E293B',
    lineHeight: 14,
  },
  dateTextDay: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#64748B',
    lineHeight: 14,
  },
  availabilityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 5,
    elevation: 2,
  },
  availabilityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  statusDotOuter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDotOuterOnline: {
    backgroundColor: '#DCFCE7',
  },
  statusDotOuterOffline: {
    backgroundColor: '#F1F5F9',
  },
  statusDotInner: {},
  statusDotInnerOnline: {
    backgroundColor: '#16A34A',
  },
  statusDotInnerOffline: {
    backgroundColor: '#94A3B8',
  },
  availabilityTitle: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  availabilitySub: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  onlineLabel: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  actionGrid: {
    width: '100%',
  },
  actionRow: {
    flexDirection: 'row',
  },
  actionCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  actionIconCircle: {
    backgroundColor: '#FAF5ED',
    borderWidth: 1,
    borderColor: 'rgba(180, 83, 9, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionLabel: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_600SemiBold',
    fontWeight: '600',
    color: '#1E293B',
    marginLeft: 10,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  sectionHeading: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#FDE68A',
    marginHorizontal: 10,
  },
  metricsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  metricCard: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  metricIconCircle: {
    backgroundColor: '#FAF5ED',
    borderWidth: 1,
    borderColor: 'rgba(128, 0, 0, 0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricIconCircleGreen: {
    backgroundColor: '#DCFCE7',
    borderWidth: 1,
    borderColor: '#BBF7D0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricIconCircleAmber: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricValue: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#800000',
    lineHeight: 22,
  },
  metricLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#64748B',
  },
  upcomingHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  viewScheduleLink: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#800000',
  },
  consultationCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  consultationIconCircle: {
    backgroundColor: '#FAF5ED',
    borderWidth: 1,
    borderColor: 'rgba(128, 0, 0, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  consultationDetails: {
    flex: 1,
  },
  consultationTimeMode: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#1E293B',
  },
  consultationClient: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
  },
  filterRow: {
    flexDirection: 'row',
  },
  filterChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  filterChipActive: {
    backgroundColor: '#800000',
    borderColor: '#800000',
  },
  filterChipText: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#64748B',
  },
  filterChipTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sessionCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  sessionStatusBadge: {
    borderWidth: 1,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
  },
  sessionActionBtn: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  walletHeroCard: {
    backgroundColor: '#800000',
    shadowColor: '#800000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  walletWithdrawBtn: {
    backgroundColor: '#FDE68A',
    justifyContent: 'center',
    alignItems: 'center',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
  },
  cardTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  profileDetailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F8FAFC',
  },
  profileLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#64748B',
    fontSize: 12.5,
    flexShrink: 1,
    marginRight: 8,
  },
  profileValue: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#1E293B',
    fontSize: 12.5,
    flex: 1,
    textAlign: 'right',
  },
  profileActionBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    backgroundColor: '#FFFFFF',
  },
  bottomNavBar: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    paddingTop: 8,
  },
  navTab: {
    flex: 1,
    alignItems: 'center',
    position: 'relative',
    paddingVertical: 2,
  },
  navText: {
    fontSize: 11,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#64748B',
    marginTop: 3,
  },
  navTextActive: {
    color: '#800000',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  activeBar: {
    position: 'absolute',
    bottom: -4,
    width: 20,
    height: 2.5,
    backgroundColor: '#800000',
    borderRadius: 1.5,
  },
  emptyQueueCard: {
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#FEF3C7',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 2,
    width: '100%',
  },
  emptyQueueIconCircle: {
    backgroundColor: '#FAF5ED',
    borderWidth: 1,
    borderColor: 'rgba(128, 0, 0, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  editProfileBtn: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#FFFDF9',
    borderWidth: 1,
    borderColor: '#D4AF37',
    shadowColor: '#78350F',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 1,
  },
  editProfileBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.6)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 10,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  modalTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  modalSubtitle: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#64748B',
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
  },
  modalBody: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 24,
  },
  avatarPickerContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  avatarPickerWrapper: {
    position: 'relative',
  },
  avatarPickerImage: {
    borderWidth: 2.5,
    borderColor: '#D4AF37',
  },
  avatarCameraBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    backgroundColor: '#800000',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  changePhotoLink: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#800000',
    marginTop: 8,
  },
  formSection: {
    marginBottom: 16,
  },
  formLabel: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#334155',
    marginBottom: 6,
  },
  formInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#1E293B',
  },
  formInputMulti: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingTop: 10,
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#1E293B',
    textAlignVertical: 'top',
  },
  ratesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  rateInputCol: {
    flex: 1,
  },
  modalFooter: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: '#F1F5F9',
    gap: 12,
    backgroundColor: '#FFFFFF',
  },
  cancelModalBtn: {
    flex: 1,
    height: 46,
    borderRadius: 8,
    backgroundColor: '#F1F5F9',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cancelModalBtnText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#64748B',
  },
  saveModalBtn: {
    flex: 2,
    height: 46,
    borderRadius: 8,
    backgroundColor: '#800000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  saveModalBtnText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#FFFFFF',
  },
  photoOptionsModalContainer: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
  },
  photoOptionItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  photoOptionIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#FAF5ED',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 14,
  },
  photoOptionText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#1E293B',
    fontSize: 15,
  },
  chatSseBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
    borderWidth: 1.5,
    borderColor: '#FFFFFF',
  },
  chatSseBadgeText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: '700',
  },
  sseLiveBeacon: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 6,
  },
  sseLiveBeaconDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#EF4444',
  },
});

export default AstrologerDashboardScreen;
