import React, { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import {
  View,
  Text,
  Image,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Alert,
  BackHandler,
  RefreshControl,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import VerifiedAstrologersHeader from './components/VerifiedAstrologersHeader';
import CategoryPills from './components/CategoryPills';
import FilterBar from './components/FilterBar';
import AstrologerCard from './components/AstrologerCard';
import AstrologerDetailModal from './components/AstrologerDetailModal';
import SessionConfirmationModal from './components/SessionConfirmationModal';
import ActiveCallModal from './components/ActiveCallModal';
import SortModal from './components/SortModal';
import AiCategoryModal from '../AiAstrologers/components/AiCategoryModal';
import DropdownModal, { DropdownOption } from '../Profile/components/DropdownModal';
import BottomNavBar from '../UserDashboard/components/BottomNavBar';
import VoiceSearchModal from '../UserDashboard/components/VoiceSearchModal';
import { Astrologer } from '../../../types/astrologer';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation, SupportedLanguage } from '../../../i18n/translations';
import { useWallet } from '../../../context/WalletContext';
import { useNotifications } from '../../../context/NotificationContext';
import { fetchAstrologers, requestConsultationApi } from '../../../api/apiClient';
import VedicPopupModal from '../../common/VedicPopupModal';
import { VerifiedAstrologerListSkeleton } from '../common/Skeleton';
import { resolveAstrologerAvatar, isPortableImageUri } from '../../../utils/astrologerImageUtils';
import {
  findAstrologerFocusIndex,
  getAstrologerFocusKey,
  handleAstrologerScrollToIndexFailed,
  scrollFlatListToFocusedIndex,
} from '../../../utils/astrologerFocus';

interface VerifiedAstrologersScreenProps {
  onBackPress?: () => void;
  onNavigateHome?: () => void;
  onNavigateAiAstrologer?: () => void;
  onNavigateChat?: (astrologer?: Astrologer) => void;
  onNavigatePuja?: () => void;
  onNavigateShop?: () => void;
  onNavigateProfile?: (initialTab?: 'personal' | 'birth') => void;
  onNavigateRecharge?: () => void;
  onNavigateNotifications?: () => void;
  currentLanguage?: string;
  initialFocusedAstrologer?: any;
}

const PRICE_FILTER_OPTIONS: DropdownOption[] = [
  { label: 'All Prices', value: 'all' },
  { label: 'Price: Low to High', value: 'price_asc' },
  { label: 'Price: High to Low', value: 'price_desc' },
  { label: 'Under ₹20/min', value: 'under_20' },
  { label: '₹20 - ₹35/min', value: '20_35' },
  { label: 'Above ₹35/min', value: 'above_35' },
];

const RATING_FILTER_OPTIONS: DropdownOption[] = [
  { label: 'All Ratings', value: 'all' },
  { label: '4.8 ★ & Above', value: '4.8' },
  { label: '4.5 ★ & Above', value: '4.5' },
  { label: '4.0 ★ & Above', value: '4.0' },
];

const LANGUAGE_OPTIONS: DropdownOption[] = [
  { label: 'All Languages', value: 'All' },
  { label: 'English', value: 'English' },
  { label: 'हिन्दी (Hindi)', value: 'Hindi' },
  { label: 'বাংলা (Bengali)', value: 'Bengali' },
  { label: 'తెలుగు (Telugu)', value: 'Telugu' },
  { label: 'मराठी (Marathi)', value: 'Marathi' },
  { label: 'தமிழ் (Tamil)', value: 'Tamil' },
  { label: 'ગુજરાતી (Gujarati)', value: 'Gujarati' },
  { label: 'ಕನ್ನಡ (Kannada)', value: 'Kannada' },
  { label: 'മലയാളം (Malayalam)', value: 'Malayalam' },
  { label: 'ਪੰਜਾਬੀ (Punjabi)', value: 'Punjabi' },
  { label: 'ଓଡ଼ିଆ (Odia)', value: 'Odia' },
];

export default function VerifiedAstrologersScreen({
  onBackPress,
  onNavigateHome,
  onNavigateAiAstrologer,
  onNavigateChat,
  onNavigatePuja,
  onNavigateShop,
  onNavigateProfile,
  onNavigateRecharge,
  onNavigateNotifications,
  currentLanguage = 'English',
  initialFocusedAstrologer,
}: VerifiedAstrologersScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth } = useResponsive();
  const { balance } = useWallet();
  const { unreadCount } = useNotifications();

  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [isAvailableNowOnly, setIsAvailableNowOnly] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState('All');
  const [isLanguageModalOpen, setIsLanguageModalOpen] = useState(false);
  const [selectedPriceFilter, setSelectedPriceFilter] = useState('all');
  const [isPriceModalOpen, setIsPriceModalOpen] = useState(false);
  const [selectedRatingFilter, setSelectedRatingFilter] = useState('all');
  const [isRatingModalOpen, setIsRatingModalOpen] = useState(false);
  const [selectedSort, setSelectedSort] = useState('rating');
  const [isSortModalOpen, setIsSortModalOpen] = useState(false);
  const [selectedAstrologerForModal, setSelectedAstrologerForModal] = useState<Astrologer | null>(null);
  const [sessionConfirmModal, setSessionConfirmModal] = useState<{
    visible: boolean;
    astrologer: Astrologer | null;
    mode: 'chat' | 'call';
  }>({
    visible: false,
    astrologer: null,
    mode: 'chat',
  });
  const [activeCallModal, setActiveCallModal] = useState<{
    visible: boolean;
    astrologer: Astrologer | null;
    callType?: 'audio' | 'video';
  }>({
    visible: false,
    astrologer: null,
    callType: 'audio',
  });
  const [offlineModalAstrologer, setOfflineModalAstrologer] = useState<Astrologer | null>(null);
  const [offlineSuccessMessage, setOfflineSuccessMessage] = useState<string | null>(null);

  const [astrologers, setAstrologers] = useState<Astrologer[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [focusedAstrologerKey, setFocusedAstrologerKey] = useState<string | null>(null);
  const flatListRef = useRef<FlatList<Astrologer> | null>(null);
  const appliedFocusTargetRef = useRef<string>('');

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (activeCallModal.visible) {
        setActiveCallModal({ visible: false, astrologer: null });
        return true;
      }
      if (sessionConfirmModal.visible) {
        setSessionConfirmModal({ visible: false, astrologer: null, mode: 'chat' });
        return true;
      }
      if (selectedAstrologerForModal) {
        setSelectedAstrologerForModal(null);
        return true;
      }
      if (isCategoryModalOpen) {
        setIsCategoryModalOpen(false);
        return true;
      }
      if (isPriceModalOpen) {
        setIsPriceModalOpen(false);
        return true;
      }
      if (isRatingModalOpen) {
        setIsRatingModalOpen(false);
        return true;
      }
      if (isLanguageModalOpen) {
        setIsLanguageModalOpen(false);
        return true;
      }
      if (isSortModalOpen) {
        setIsSortModalOpen(false);
        return true;
      }
      if (isSearchVisible) {
        setIsSearchVisible(false);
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
  }, [
    selectedAstrologerForModal,
    isCategoryModalOpen,
    isPriceModalOpen,
    isRatingModalOpen,
    isLanguageModalOpen,
    isSortModalOpen,
    isSearchVisible,
    onBackPress,
    onNavigateHome,
  ]);

  // Load all verified astrologers (both online and offline) from API
  const loadData = useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const res = await fetchAstrologers({ type: 'verified' });
      if (res?.data && Array.isArray(res.data)) {
        // Strictly filter for approved/active & verified astrologers (keep both online & offline)
        const approvedOnly = res.data.filter((item: any) => {
          if (item.isVerified === false) return false;
          if (item.isBanned === true) return false;
          const status = (item.status || '').toLowerCase();
          if (status === 'submitted' || status === 'pending' || status === 'rejected' || status === 'suspended' || status === 'banned') {
            return false;
          }
          return true;
        });

        // Merge API data resolving real avatar URLs or local asset requires
        const merged = approvedOnly.map((item: any, idx: number) => {
          const rawAvatar = item.avatarUrl || item.profilePhoto;
          return {
            ...item,
            id: item._id || item.id || String(idx),
            rawAvatarUrl: typeof rawAvatar === 'string' ? rawAvatar : '',
            avatarUrl: resolveAstrologerAvatar(rawAvatar, item.name),
            pricing: item.pricing || {
              chatRate: Number(item.pricePerMin) || 25,
              callRate: 35,
              videoRate: 50,
            },
          };
        });

        // Check if a real astrologer signed up & is approved locally
        try {
          const [storedAstroSession, storedCustomAvatar] = await Promise.all([
            AsyncStorage.getItem('@rudhvi_auth_astrologer_session'),
            AsyncStorage.getItem('@rudhvi_astrologer_avatar'),
          ]);
          if (storedAstroSession) {
            const parsed = JSON.parse(storedAstroSession);
            if (parsed && (parsed.status === 'approved' || parsed.status === 'active') && parsed.isVerified === true) {
              const realName = parsed.displayName || parsed.name;
              const existingIdx = merged.findIndex(
                (a: any) =>
                  a.name === realName ||
                  a.name === parsed.name ||
                  (a.id && parsed._id && String(a.id) === String(parsed._id))
              );
              const localAvatar =
                storedCustomAvatar ||
                parsed.profilePhoto ||
                parsed.avatarUrl ||
                parsed.profilePhotoUri;
              const portableLocalAvatar =
                typeof localAvatar === 'string' && isPortableImageUri(localAvatar)
                  ? localAvatar.trim()
                  : '';
              const realAstro: any = {
                ...parsed,
                id: parsed._id || 'local_approved_astro',
                name: realName,
                ...(portableLocalAvatar
                  ? {
                      rawAvatarUrl: portableLocalAvatar,
                      avatarUrl: resolveAstrologerAvatar(portableLocalAvatar, realName),
                    }
                  : {}),
                pricing: parsed.pricing || {
                  chatRate: Number(parsed.pricing?.chatRate) || 25,
                  callRate: Number(parsed.pricing?.callRate) || 35,
                  videoRate: Number(parsed.pricing?.videoRate) || 50,
                },
                isVerified: true,
                isOnline: parsed.isOnline !== false,
                skills: parsed.specializations?.length ? parsed.specializations : ['Vedic Astrology'],
                categories: parsed.consultationCategories?.length
                  ? ['all', ...parsed.consultationCategories.map((c: string) => String(c).toLowerCase())]
                  : ['all', 'career', 'marriage', 'love'],
                languages: parsed.languages?.length ? parsed.languages : ['Hindi', 'English'],
                experienceYears: Number(parsed.experience) || 8,
                pricePerMin: Number(parsed.pricing?.chatRate) || 25,
                rating: 5.0,
                reviewCount: 24,
                callEnabled: true,
                chatEnabled: true,
                bio: parsed.bio || 'Verified Vedic Astrologer partner on Rudhvi council.',
              };
              if (existingIdx >= 0) {
                const existing = merged[existingIdx];
                merged[existingIdx] = {
                  ...existing,
                  ...realAstro,
                  ...(portableLocalAvatar
                    ? {}
                    : {
                        rawAvatarUrl: existing.rawAvatarUrl || '',
                        avatarUrl:
                          existing.avatarUrl ||
                          resolveAstrologerAvatar(existing.rawAvatarUrl, realName),
                      }),
                };
              } else {
                merged.unshift({
                  ...realAstro,
                  ...(portableLocalAvatar
                    ? {}
                    : {
                        rawAvatarUrl: '',
                        avatarUrl: resolveAstrologerAvatar(undefined, realName),
                      }),
                });
              }
            }
          }
        } catch (storageErr) {
          console.warn('Local approved astrologer check:', storageErr);
        }

        setAstrologers(merged);
      }
    } catch {
      // Fallback to existing state
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData(false);
  }, [loadData]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadData(true);
    setIsRefreshing(false);
  }, [loadData]);

  // Filtered and sorted astrologers (strictly approved only on user side)
  const filteredAstrologers = useMemo(() => {
    let list = astrologers.filter((a: any) => {
      if (a.isVerified === false) return false;
      const status = (a.status || '').toLowerCase();
      if (status === 'submitted' || status === 'pending' || status === 'rejected' || status === 'suspended') {
        return false;
      }
      return true;
    });

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (a) =>
          a.name.toLowerCase().includes(q) ||
          a.skills.some((s) => s.toLowerCase().includes(q)) ||
          a.languages.some((l) => l.toLowerCase().includes(q))
      );
    }

    // Category filter
    if (selectedCategory !== 'all') {
      list = list.filter((a) =>
        a.categories?.includes(selectedCategory) ||
        a.skills.some((s) => s.toLowerCase().includes(selectedCategory))
      );
    }

    // Available now filter
    if (isAvailableNowOnly) {
      list = list.filter((a) => a.isOnline);
    }

    // Language filter
    if (selectedLanguage !== 'All') {
      const l = selectedLanguage.toLowerCase();
      list = list.filter((a) => a.languages.some((lang) => lang.toLowerCase().includes(l)));
    }

    // Rating filter
    if (selectedRatingFilter === '4.8') {
      list = list.filter((a) => a.rating >= 4.8);
    } else if (selectedRatingFilter === '4.5') {
      list = list.filter((a) => a.rating >= 4.5);
    } else if (selectedRatingFilter === '4.0') {
      list = list.filter((a) => a.rating >= 4.0);
    }

    // Price range filter
    if (selectedPriceFilter === 'under_20') {
      list = list.filter((a) => a.pricePerMin < 20);
    } else if (selectedPriceFilter === '20_35') {
      list = list.filter((a) => a.pricePerMin >= 20 && a.pricePerMin <= 35);
    } else if (selectedPriceFilter === 'above_35') {
      list = list.filter((a) => a.pricePerMin > 35);
    }

    // Effective sorting
    const effectiveSort =
      selectedPriceFilter === 'price_asc' || selectedPriceFilter === 'price_desc'
        ? selectedPriceFilter
        : selectedSort;

    // Sorting
    if (effectiveSort === 'price_asc') {
      list.sort((a, b) => a.pricePerMin - b.pricePerMin);
    } else if (effectiveSort === 'price_desc') {
      list.sort((a, b) => b.pricePerMin - a.pricePerMin);
    } else if (effectiveSort === 'experience') {
      list.sort((a, b) => b.experienceYears - a.experienceYears);
    } else {
      list.sort((a, b) => b.rating - a.rating);
    }

    return list;
  }, [
    astrologers,
    searchQuery,
    selectedCategory,
    isAvailableNowOnly,
    selectedLanguage,
    selectedPriceFilter,
    selectedRatingFilter,
    selectedSort,
  ]);

  // Scroll smoothly and highlight the search-selected astrologer card once loaded
  useEffect(() => {
    if (!initialFocusedAstrologer || isLoading || filteredAstrologers.length === 0) return;
    const focusKey = getAstrologerFocusKey(initialFocusedAstrologer);
    if (!focusKey || appliedFocusTargetRef.current === focusKey) return;

    const matchIndex = findAstrologerFocusIndex(filteredAstrologers, initialFocusedAstrologer);
    if (matchIndex < 0) return;

    appliedFocusTargetRef.current = focusKey;
    const matchedItemKey = getAstrologerFocusKey(filteredAstrologers[matchIndex]);
    setFocusedAstrologerKey(matchedItemKey);

    const scrollTimer = setTimeout(() => {
      scrollFlatListToFocusedIndex(flatListRef, matchIndex);
    }, 180);

    const clearTimer = setTimeout(() => {
      setFocusedAstrologerKey((prev) => (prev === matchedItemKey ? null : prev));
    }, 4500);

    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [initialFocusedAstrologer, isLoading, filteredAstrologers]);

  const handleChatPress = (item: Astrologer) => {
    setSessionConfirmModal({
      visible: true,
      astrologer: item,
      mode: 'chat',
    });
  };

  const handleCallPress = (item: Astrologer) => {
    setSessionConfirmModal({
      visible: true,
      astrologer: item,
      mode: 'call',
    });
  };

  const handleConfirmSession = (selectedCallType?: 'audio' | 'video') => {
    const astro = sessionConfirmModal.astrologer;
    const mode = sessionConfirmModal.mode;
    setSessionConfirmModal({ visible: false, astrologer: null, mode: 'chat' });

    if (!astro) return;

    if (mode === 'chat') {
      if (onNavigateChat) {
        onNavigateChat(astro);
      }
    } else {
      setActiveCallModal({
        visible: true,
        astrologer: astro,
        callType: selectedCallType || 'audio',
      });
    }
  };

  const handleSendOfflineRequest = async () => {
    if (!offlineModalAstrologer) return;
    const astro = offlineModalAstrologer;
    setOfflineModalAstrologer(null);
    try {
      await requestConsultationApi({
        astrologerId: String(astro.id),
        astrologerName: astro.name,
        astrologerAvatar: astro.rawAvatarUrl || (typeof astro.avatarUrl === 'string' ? astro.avatarUrl : ''),
        channel: 'chat',
        ratePerMin: astro.pricePerMin,
        topic: 'Priority Offline Janam Kundli Guidance',
      });
      setOfflineSuccessMessage(`✓ Priority request sent to ${astro.name}! You will receive a notification as soon as Acharya is online.`);
    } catch {
      setOfflineSuccessMessage(`✓ Request noted for ${astro.name}. You will be notified as soon as they come online.`);
    }
  };

  const handleTabPress = (tabId: string) => {
    if (tabId === 'home' && onNavigateHome) onNavigateHome();
    else if (tabId === 'astrologer') {
      // already on astrologer
    } else if (tabId === 'puja' && onNavigatePuja) onNavigatePuja();
    else if (tabId === 'shop' && onNavigateShop) onNavigateShop();
    else if (tabId === 'profile' && onNavigateProfile) onNavigateProfile();
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <VerifiedAstrologersHeader
        onBackPress={onBackPress || onNavigateHome}
        onWalletPress={onNavigateRecharge}
        onNotificationPress={onNavigateNotifications}
        walletBalance={balance}
        unreadCount={unreadCount}
        onSearchPress={() => setIsSearchVisible(!isSearchVisible)}
      />

      {/* FlatList for performant scrollable content */}
      <FlatList
        ref={flatListRef}
        data={filteredAstrologers}
        keyExtractor={(item) => item.id || item._id || item.name}
        onScrollToIndexFailed={(info) => handleAstrologerScrollToIndexFailed(flatListRef, info)}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            colors={[colors.primary]}
            tintColor={colors.primary}
          />
        }
        contentContainerStyle={[
          styles.listContainer,
          { paddingBottom: Math.max(insets.bottom, 16) + 60 },
        ]}
        ListHeaderComponent={
          <View style={styles.headerBlock}>
            {/* Temple Watermark Illustration on Top-Right */}
            <Image
              source={require('../../../../assets/astrologers/ai_temple_watermark.jpg')}
              style={[
                styles.templeWatermark,
                { width: scaleWidth(140), height: scaleWidth(68) },
              ]}
              resizeMode="contain"
            />

            {/* Title Section with Golden Shield Check */}
            <View style={styles.titleRow}>
              <Text
                style={[
                  styles.mainTitle,
                  {
                    fontSize: scaleFont(23.5),
                    lineHeight: scaleFont(30),
                  },
                ]}
              >
                {strings.verifiedTitle}
              </Text>
              <View style={[styles.shieldWrapper, { marginLeft: scaleWidth(7) }]}>
                <Ionicons
                  name="shield-checkmark"
                  size={scaleFont(19)}
                  color="#F59E0B"
                />
              </View>
            </View>

            <Text style={[styles.subtitle, { fontSize: scaleFont(12.5) }]}>
              {strings.verifiedSubtitle}
            </Text>

            {/* Search Input Bar (Toggleable) */}
            {isSearchVisible && (
              <View style={[styles.searchBox, { marginTop: scaleWidth(10) }]}>
                <Ionicons name="search" size={scaleFont(18)} color="#8E8E93" />
                <TextInput
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  placeholder={strings.searchPlaceholder}
                  placeholderTextColor="#A09E9B"
                  autoFocus
                  style={[styles.searchInput, { fontSize: scaleFont(13) }]}
                />
                {searchQuery.length > 0 && (
                  <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
                    <Ionicons name="close-circle" size={scaleFont(17)} color="#8E8E93" />
                  </TouchableOpacity>
                )}
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setIsVoiceModalVisible(true)}
                  style={{ padding: 4, marginLeft: 6 }}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  accessibilityLabel="Voice Search"
                >
                  <Ionicons name="mic" size={scaleFont(18)} color={colors.primary} />
                </TouchableOpacity>
              </View>
            )}

            {/* Category Pills with 4-square grid icon button */}
            <View style={{ marginTop: 8 }}>
              <CategoryPills
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onOpenCategories={() => setIsCategoryModalOpen(true)}
                strings={strings}
              />
            </View>

            {/* Filter Bar Row (No funnel button at end) */}
            <View style={{ marginTop: 2 }}>
              <FilterBar
                isAvailableNowOnly={isAvailableNowOnly}
                onToggleAvailableNow={() => setIsAvailableNowOnly(!isAvailableNowOnly)}
                selectedLanguage={selectedLanguage}
                onLanguagePress={() => setIsLanguageModalOpen(true)}
                isPriceFilterActive={selectedPriceFilter !== 'all'}
                priceLabel={selectedPriceFilter !== 'all' ? PRICE_FILTER_OPTIONS.find(o => o.value === selectedPriceFilter)?.label : undefined}
                onPricePress={() => setIsPriceModalOpen(true)}
                isRatingFilterActive={selectedRatingFilter !== 'all'}
                ratingLabel={selectedRatingFilter !== 'all' ? RATING_FILTER_OPTIONS.find(o => o.value === selectedRatingFilter)?.label : undefined}
                onRatingPress={() => setIsRatingModalOpen(true)}
                strings={strings}
              />
            </View>

            {/* Available Verified Experts Count & Sort Row */}
            <View style={styles.countAndSortRow}>
              <Text style={[styles.countText, { fontSize: scaleFont(12.5) }]}>
                {strings.availableVerifiedExperts} ({filteredAstrologers.length})
              </Text>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setIsSortModalOpen(true)}
                style={styles.sortButton}
              >
                <Ionicons name="swap-vertical" size={scaleFont(13)} color={colors.primary} />
                <Text style={[styles.sortText, { fontSize: scaleFont(12.5) }]}>
                  {strings.sort} ⌵
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <AstrologerCard
            astrologer={item}
            isFocused={
              Boolean(focusedAstrologerKey) &&
              getAstrologerFocusKey(item) === focusedAstrologerKey
            }
            onChatPress={handleChatPress}
            onCallPress={handleCallPress}
            onCardPress={(astro) => {
              setFocusedAstrologerKey(null);
              setSelectedAstrologerForModal(astro);
            }}
            strings={strings}
          />
        )}
        ListEmptyComponent={
          isLoading ? (
            <VerifiedAstrologerListSkeleton />
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="people-outline" size={scaleFont(40)} color="#C7C7CC" />
              <Text style={[styles.emptyText, { fontSize: scaleFont(14) }]}>
                No verified astrologers found matching your filters.
              </Text>
            </View>
          )
        }
      />

      {/* Language Filter Dropdown Modal */}
      <DropdownModal
        visible={isLanguageModalOpen}
        title={strings.language}
        options={LANGUAGE_OPTIONS}
        selectedValue={selectedLanguage}
        onSelect={(val) => {
          setSelectedLanguage(val);
          setIsLanguageModalOpen(false);
        }}
        onClose={() => setIsLanguageModalOpen(false)}
      />

      {/* Price Filter Dropdown Modal */}
      <DropdownModal
        visible={isPriceModalOpen}
        title={strings.price}
        options={PRICE_FILTER_OPTIONS}
        selectedValue={selectedPriceFilter}
        onSelect={(val) => {
          setSelectedPriceFilter(val);
          setIsPriceModalOpen(false);
        }}
        onClose={() => setIsPriceModalOpen(false)}
      />

      {/* Rating Filter Dropdown Modal */}
      <DropdownModal
        visible={isRatingModalOpen}
        title={strings.rating}
        options={RATING_FILTER_OPTIONS}
        selectedValue={selectedRatingFilter}
        onSelect={(val) => {
          setSelectedRatingFilter(val);
          setIsRatingModalOpen(false);
        }}
        onClose={() => setIsRatingModalOpen(false)}
      />

      {/* Categories Bottom Sheet Modal */}
      <AiCategoryModal
        visible={isCategoryModalOpen}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onClose={() => setIsCategoryModalOpen(false)}
        strings={strings}
      />

      {/* Sort Options Modal */}
      <SortModal
        visible={isSortModalOpen}
        selectedSort={selectedSort}
        onSelectSort={setSelectedSort}
        onClose={() => setIsSortModalOpen(false)}
        strings={strings}
      />

      {/* Persistent Bottom Nav Bar */}
      <BottomNavBar
        activeTab="astrologer"
        onTabPress={handleTabPress}
        bottomInset={insets.bottom}
      />

      {/* Voice Search Interactive Modal with STT & Auto-Search */}
      <VoiceSearchModal
        visible={isVoiceModalVisible}
        onClose={() => setIsVoiceModalVisible(false)}
        onSelectQuery={(q) => setSearchQuery(q)}
        currentLanguage={currentLanguage}
      />

      {/* Astrologer Details Popup Modal */}
      <AstrologerDetailModal
        visible={!!selectedAstrologerForModal}
        astrologer={selectedAstrologerForModal}
        onClose={() => setSelectedAstrologerForModal(null)}
        onChatPress={(astro) => {
          setSelectedAstrologerForModal(null);
          handleChatPress(astro);
        }}
        onCallPress={(astro) => {
          setSelectedAstrologerForModal(null);
          handleCallPress(astro);
        }}
        strings={strings}
      />

      {/* Session Confirmation Popup Modal (Chat & Call) */}
      <SessionConfirmationModal
        visible={sessionConfirmModal.visible}
        astrologer={sessionConfirmModal.astrologer}
        mode={sessionConfirmModal.mode}
        userBalance={balance}
        onClose={() => setSessionConfirmModal({ visible: false, astrologer: null, mode: 'chat' })}
        onConfirm={handleConfirmSession}
        onRechargePress={() => {
          setSessionConfirmModal({ visible: false, astrologer: null, mode: 'chat' });
          if (onNavigateRecharge) onNavigateRecharge();
        }}
        onNavigateProfile={(targetTab) => {
          setSessionConfirmModal({ visible: false, astrologer: null, mode: 'chat' });
          if (onNavigateProfile) onNavigateProfile(targetTab);
        }}
        currentLanguage={currentLanguage}
      />

      {/* Active Agora Audio / Video Call Modal */}
      <ActiveCallModal
        visible={activeCallModal.visible}
        astrologer={activeCallModal.astrologer}
        initialCallType={activeCallModal.callType || 'audio'}
        userBalance={balance}
        onClose={() => setActiveCallModal({ visible: false, astrologer: null, callType: 'audio' })}
      />

      {/* Offline Astrologer Modal */}
      <VedicPopupModal
        visible={Boolean(offlineModalAstrologer)}
        type="confirm"
        title="Astrologer is Offline"
        badgeText="Away from Sanctum"
        message={`${offlineModalAstrologer?.name} is currently offline and not taking live consultations. Would you like to leave a priority consultation request? They will be notified immediately upon coming online.`}
        confirmText="Leave Priority Request"
        cancelText="Cancel"
        onConfirm={handleSendOfflineRequest}
        onCancel={() => setOfflineModalAstrologer(null)}
      />

      {/* Offline Request Success Modal */}
      <VedicPopupModal
        visible={Boolean(offlineSuccessMessage)}
        type="info"
        title="Request Submitted 🙏"
        badgeText="Priority Queue"
        message={offlineSuccessMessage || ''}
        confirmText="Done"
        onConfirm={() => setOfflineSuccessMessage(null)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FAFAF7',
  },
  listContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  headerBlock: {
    position: 'relative',
    marginBottom: 8,
  },
  templeWatermark: {
    position: 'absolute',
    top: -2,
    right: -10,
    opacity: 0.28,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  mainTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: -0.3,
    includeFontPadding: false,
    textAlignVertical: 'center',
  },
  shieldWrapper: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  subtitle: {
    fontFamily: typography.sansRegular,
    color: '#6E6E73',
    marginTop: 2,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E7E2D8',
    borderRadius: 22,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  searchInput: {
    flex: 1,
    marginLeft: 8,
    fontFamily: typography.sansRegular,
    color: colors.textDark,
  },
  countAndSortRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginTop: 10,
    marginBottom: 6,
  },
  countText: {
    fontFamily: typography.sansRegular,
    color: '#666666',
  },
  sortButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary,
    marginLeft: 3,
    fontWeight: '600',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyText: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
    marginTop: 10,
    textAlign: 'center',
  },
});
