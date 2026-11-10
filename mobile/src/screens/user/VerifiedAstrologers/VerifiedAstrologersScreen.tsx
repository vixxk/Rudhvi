import React, { useState, useEffect, useMemo } from 'react';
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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import VerifiedAstrologersHeader from './components/VerifiedAstrologersHeader';
import CategoryPills from './components/CategoryPills';
import FilterBar from './components/FilterBar';
import AstrologerCard from './components/AstrologerCard';
import SortModal from './components/SortModal';
import AiCategoryModal from '../AiAstrologers/components/AiCategoryModal';
import DropdownModal, { DropdownOption } from '../Profile/components/DropdownModal';
import BottomNavBar from '../UserDashboard/components/BottomNavBar';
import { Astrologer } from '../../../types/astrologer';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation, SupportedLanguage } from '../../../i18n/translations';
import { useWallet } from '../../../context/WalletContext';
import { useNotifications } from '../../../context/NotificationContext';
import { fetchAstrologers } from '../../../api/apiClient';
import { AstrologerCardSkeleton } from '../common/Skeleton';

interface VerifiedAstrologersScreenProps {
  onBackPress?: () => void;
  onNavigateHome?: () => void;
  onNavigateAiAstrologer?: () => void;
  onNavigateChat?: (astrologer?: Astrologer) => void;
  onNavigatePuja?: () => void;
  onNavigateShop?: () => void;
  onNavigateProfile?: () => void;
  onNavigateRecharge?: () => void;
  onNavigateNotifications?: () => void;
  currentLanguage?: string;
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
}: VerifiedAstrologersScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth } = useResponsive();
  const { balance } = useWallet();
  const { unreadCount } = useNotifications();

  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchVisible, setIsSearchVisible] = useState(false);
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

  const [astrologers, setAstrologers] = useState<Astrologer[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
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
    isCategoryModalOpen,
    isPriceModalOpen,
    isRatingModalOpen,
    isLanguageModalOpen,
    isSortModalOpen,
    isSearchVisible,
    onBackPress,
    onNavigateHome,
  ]);

  // Load from API with fallback
  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        setIsLoading(true);
        const res = await fetchAstrologers({ type: 'verified' });
        if (isMounted && res?.data && Array.isArray(res.data) && res.data.length > 0) {
          // Merge API data with images
          const merged = res.data.map((item: any, idx: number) => ({
            ...item,
            id: item._id || String(idx),
            avatarUrl:
              idx % 2 === 0
                ? require('../../../../assets/astrologers/verified_acharya.jpg')
                : require('../../../../assets/astrologers/ai_guru.jpg'),
          }));
          setAstrologers(merged);
        }
      } catch {
        // Fallback to local offline data
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };
    loadData();
    return () => {
      isMounted = false;
    };
  }, []);

  // Filtered and sorted astrologers
  const filteredAstrologers = useMemo(() => {
    let list = [...astrologers];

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

  const handleChatPress = (item: Astrologer) => {
    Alert.alert(
      `${strings.chat} with ${item.name}`,
      `Start private consultation chat with ${item.name} at ₹${item.pricePerMin}${strings.perMin}?`,
      [
        { text: strings.cancelAction || 'Cancel', style: 'cancel' },
        {
          text: strings.chat || 'Start Chat',
          onPress: () => {
            if (onNavigateChat) {
              onNavigateChat(item);
            } else {
              Alert.alert(
                `${strings.chat} with ${item.name}`,
                `Connecting to astrologer consultation at ₹${item.pricePerMin}${strings.perMin}.`,
                [{ text: strings.close }]
              );
            }
          },
        },
      ]
    );
  };

  const handleCallPress = (item: Astrologer) => {
    Alert.alert(
      `${strings.call} with ${item.name}`,
      `Start direct audio consultation with ${item.name} at ₹${item.pricePerMin}${strings.perMin}?\n\nYour session will be billed per minute from your balance.`,
      [
        { text: strings.cancelAction || 'Cancel', style: 'cancel' },
        {
          text: strings.call || 'Start Call',
          onPress: () => {
            Alert.alert(
              'Call Connected',
              `Connecting audio call to ${item.name}...`,
              [{ text: strings.close }]
            );
          },
        },
      ]
    );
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
        data={filteredAstrologers}
        keyExtractor={(item) => item.id || item._id || item.name}
        showsVerticalScrollIndicator={false}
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
            onChatPress={handleChatPress}
            onCallPress={handleCallPress}
            strings={strings}
          />
        )}
        ListEmptyComponent={
          isLoading ? (
            <View style={{ marginTop: 8 }}>
              <AstrologerCardSkeleton />
              <AstrologerCardSkeleton />
              <AstrologerCardSkeleton />
              <AstrologerCardSkeleton />
            </View>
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
