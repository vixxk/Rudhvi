import React, { useState, useEffect, useMemo, useRef } from 'react';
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
import { Ionicons } from '@expo/vector-icons';
import AiAstrologersHeader from './components/AiAstrologersHeader';
import AiCategoryPills from './components/AiCategoryPills';
import AiCategoryModal from './components/AiCategoryModal';
import PriceTypeFilter, { PriceFilterType } from './components/PriceTypeFilter';
import AiAstrologerCard from './components/AiAstrologerCard';
import SortModal from '../VerifiedAstrologers/components/SortModal';
import BottomNavBar from '../UserDashboard/components/BottomNavBar';
import VoiceSearchModal from '../UserDashboard/components/VoiceSearchModal';
import { Astrologer } from '../../../types/astrologer';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation, SupportedLanguage } from '../../../i18n/translations';
import { fetchAstrologers } from '../../../api/apiClient';
import { useWallet } from '../../../context/WalletContext';
import { useNotifications } from '../../../context/NotificationContext';
import { AiAstrologerListSkeleton } from '../common/Skeleton';
import {
  findAstrologerFocusIndex,
  getAstrologerFocusKey,
  handleAstrologerScrollToIndexFailed,
  scrollFlatListToFocusedIndex,
} from '../../../utils/astrologerFocus';

interface AiAstrologersScreenProps {
  onBackPress?: () => void;
  onNavigateHome?: () => void;
  onNavigateVerifiedAstrologers?: () => void;
  onNavigateAiChat?: (astrologer?: Astrologer) => void;
  onNavigatePuja?: () => void;
  onNavigateShop?: () => void;
  onNavigateProfile?: () => void;
  onNavigateRecharge?: () => void;
  onNavigateNotifications?: () => void;
  currentLanguage?: string;
  initialFocusedAstrologer?: any;
}

export default function AiAstrologersScreen({
  onBackPress,
  onNavigateHome,
  onNavigateVerifiedAstrologers,
  onNavigateAiChat,
  onNavigatePuja,
  onNavigateShop,
  onNavigateProfile,
  onNavigateRecharge,
  onNavigateNotifications,
  currentLanguage = 'English',
  initialFocusedAstrologer,
}: AiAstrologersScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth } = useResponsive();
  const { balance } = useWallet();
  const { unreadCount } = useNotifications();

  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);

  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchVisible, setIsSearchVisible] = useState(false);
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedPriceType, setSelectedPriceType] = useState<PriceFilterType>('all');
  const [selectedSort, setSelectedSort] = useState('rating');
  const [isSortModalOpen, setIsSortModalOpen] = useState(false);
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);

  const [astrologers, setAstrologers] = useState<Astrologer[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [focusedAstrologerKey, setFocusedAstrologerKey] = useState<string | null>(null);
  const flatListRef = useRef<FlatList<Astrologer> | null>(null);
  const appliedFocusTargetRef = useRef<string>('');

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (isCategoryModalOpen) {
        setIsCategoryModalOpen(false);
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
  }, [isSortModalOpen, isSearchVisible, onBackPress, onNavigateHome]);

  // Load from API with fallback
  useEffect(() => {
    let isMounted = true;
    const loadData = async () => {
      try {
        setIsLoading(true);
        const res = await fetchAstrologers({ type: 'ai' });
        if (isMounted && res?.data && Array.isArray(res.data) && res.data.length > 0) {
          const merged = res.data.map((item: any, idx: number) => ({
            ...item,
            id: item._id || String(idx),
            avatarUrl: item.avatarUrl || '',
            isAi: true,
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

  // Filtered list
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

    // Price type filter (Free vs Paid)
    if (selectedPriceType === 'free') {
      list = list.filter((a) => a.isFree || a.pricePerMin === 0);
    } else if (selectedPriceType === 'paid') {
      list = list.filter((a) => !a.isFree && a.pricePerMin > 0);
    }

    // Sorting
    if (selectedSort === 'price_asc') {
      list.sort((a, b) => a.pricePerMin - b.pricePerMin);
    } else if (selectedSort === 'price_desc') {
      list.sort((a, b) => b.pricePerMin - a.pricePerMin);
    } else {
      list.sort((a, b) => b.rating - a.rating);
    }

    return list;
  }, [astrologers, searchQuery, selectedCategory, selectedPriceType, selectedSort]);

  // Scroll smoothly and highlight the search-selected AI astrologer card once loaded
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
    if (onNavigateAiChat) {
      onNavigateAiChat(item);
    } else {
      const costText = item.isFree || item.pricePerMin === 0 ? strings.freePrice : `₹${item.pricePerMin}${strings.perMin}`;
      Alert.alert(
        `${strings.chat} with AI ${item.name}`,
        `Starting 24/7 instant AI consultation (${costText}). First 2 minutes are free!`,
        [{ text: strings.close }]
      );
    }
  };

  const handleTabPress = (tabId: string) => {
    if (tabId === 'home' && onNavigateHome) onNavigateHome();
    else if (tabId === 'astrologer' && onNavigateVerifiedAstrologers) onNavigateVerifiedAstrologers();
    else if (tabId === 'puja' && onNavigatePuja) onNavigatePuja();
    else if (tabId === 'shop' && onNavigateShop) onNavigateShop();
    else if (tabId === 'profile' && onNavigateProfile) onNavigateProfile();
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <AiAstrologersHeader
        onBackPress={onBackPress || onNavigateHome}
        onWalletPress={onNavigateRecharge}
        onNotificationPress={onNavigateNotifications}
        walletBalance={balance}
        unreadCount={unreadCount}
        onSearchPress={() => setIsSearchVisible(!isSearchVisible)}
      />

      <FlatList
        ref={flatListRef}
        data={filteredAstrologers}
        keyExtractor={(item) => item.id || item._id || item.name}
        onScrollToIndexFailed={(info) => handleAstrologerScrollToIndexFailed(flatListRef, info)}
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

            {/* Title Section */}
            <View style={styles.titleContainer}>
              <Text style={[styles.mainTitle, { fontSize: scaleFont(23.5) }]}>
                {strings.aiTitle}
              </Text>
              <Text style={[styles.subtitle, { fontSize: scaleFont(12.5) }]}>
                {strings.aiSubtitle}
              </Text>
            </View>

            {/* Optional Collapsible Search Input */}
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

            {/* Category Pills */}
            <View style={{ marginTop: 10 }}>
              <AiCategoryPills
                selectedCategory={selectedCategory}
                onSelectCategory={setSelectedCategory}
                onOpenCategories={() => setIsCategoryModalOpen(true)}
                strings={strings}
              />
            </View>


            {/* Price Type Sub-Filters (All, Free, Paid, Filters) */}
            <View style={{ marginTop: 5 }}>
              <PriceTypeFilter
                selectedPriceType={selectedPriceType}
                onSelectPriceType={setSelectedPriceType}
                onFiltersPress={() => setIsSortModalOpen(true)}
                strings={strings}
              />
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <AiAstrologerCard
            astrologer={item}
            isFocused={
              Boolean(focusedAstrologerKey) &&
              getAstrologerFocusKey(item) === focusedAstrologerKey
            }
            onChatPress={(astro) => {
              setFocusedAstrologerKey(null);
              handleChatPress(astro);
            }}
            strings={strings}
          />
        )}
        ListEmptyComponent={
          isLoading ? (
            <AiAstrologerListSkeleton />
          ) : (
            <View style={styles.emptyContainer}>
              <Ionicons name="sparkles-outline" size={scaleFont(40)} color="#C7C7CC" />
              <Text style={[styles.emptyText, { fontSize: scaleFont(14) }]}>
                No AI astrologers found matching your criteria.
              </Text>
            </View>
          )
        }
      />

      {/* Sort / Filter Modal */}
      <SortModal
        visible={isSortModalOpen}
        selectedSort={selectedSort}
        onSelectSort={setSelectedSort}
        onClose={() => setIsSortModalOpen(false)}
        strings={strings}
      />

      {/* Category Bottom Sheet Modal */}
      <AiCategoryModal
        visible={isCategoryModalOpen}
        selectedCategory={selectedCategory}
        onSelectCategory={setSelectedCategory}
        onClose={() => setIsCategoryModalOpen(false)}
        strings={strings}
      />

      {/* Bottom Nav Bar with AI Astrologer active indication */}
      <BottomNavBar
        activeTab="ai_astrologer"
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
  titleContainer: {
    paddingRight: 60,
  },
  mainTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: -0.3,
    marginTop: 4,
  },
  subtitle: {
    fontFamily: typography.sansRegular,
    color: '#555555',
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
