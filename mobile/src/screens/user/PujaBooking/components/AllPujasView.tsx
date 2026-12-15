import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  TextInput,
  Modal,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { colors } from '../../../../theme/colors';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import VoiceSearchModal from '../../UserDashboard/components/VoiceSearchModal';
import { CatalogPujaCardSkeleton } from '../../common/Skeleton';
import { isPujaDateExpired } from '../../../../utils/pujaDateUtils';
import { resolvePujaImageSource, RitualImage } from './PujaDetailsView';

export interface CatalogPujaItem {
  id: string;
  title: string;
  subtitle: string;
  templeLocation: string;
  pujaDate: string;
  benefits: string;
  price: number;
  image: any;
  category: string;
  categoryName?: string;
  badge?: string;
  rating?: number;
  isBookingClosed?: boolean;
}

interface AllPujasViewProps {
  strings: PujaTranslationDictionary;
  moduleType?: 'puja' | 'chadhava';
  pujas?: CatalogPujaItem[];
  categories?: Array<{ id: string; label: string }>;
  showHelpButton?: boolean;
  isLoading?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  onSelectPuja: (pujaId?: string) => void;
  onBack: () => void;
  onHelpPress?: () => void;
  onNotificationPress?: () => void;
  currentLanguage?: string;
}

export const AllPujasView: React.FC<AllPujasViewProps> = ({
  strings,
  moduleType = 'puja',
  pujas,
  categories: propCategories,
  showHelpButton = false,
  isLoading = false,
  refreshing = false,
  onRefresh,
  onSelectPuja,
  onBack,
  onHelpPress,
  onNotificationPress,
  currentLanguage = 'English',
}) => {
  const isChadhava = moduleType === 'chadhava';
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const [searchQuery, setSearchQuery] = useState('');
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPriceRange, setSelectedPriceRange] = useState<'all' | 'under_1000' | '1000_1500' | 'above_1500'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'low_high' | 'high_low'>('featured');
  const [onlyBookingsOpen, setOnlyBookingsOpen] = useState<boolean>(false);

  // Filter Modal
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [modalTempCategory, setModalTempCategory] = useState<string>('all');
  const [modalTempPrice, setModalTempPrice] = useState<'all' | 'under_1000' | '1000_1500' | 'above_1500'>('all');

  const categories = useMemo(() => {
    const base = [{ id: 'all', label: strings.exploreAll }];
    if (propCategories && propCategories.length > 0) {
      return [...base, ...propCategories];
    }
    return base;
  }, [propCategories, strings.exploreAll]);

  const priceRanges = useMemo(
    () => [
      { id: 'all', label: strings.filterAllPrices },
      { id: 'under_1000', label: strings.filterUnder1000 },
      { id: '1000_1500', label: strings.filter1000To1500 },
      { id: 'above_1500', label: strings.filterAbove1500 },
    ],
    [strings]
  );

  const displayPujas = pujas || [];

  const resolveImageSource = (img: any) => resolvePujaImageSource(img);

  const filteredPujas = useMemo(() => {
    let list = displayPujas.filter((item) => {
      const closed = Boolean(item.isBookingClosed || isPujaDateExpired(item.pujaDate));
      if (onlyBookingsOpen && closed) {
        return false;
      }

      const catLower = String(item.category || item.categoryName || '').toLowerCase();
      const selLower = selectedCategory.toLowerCase();
      const matchesCategory =
        selectedCategory === 'all' || catLower === selLower || catLower.includes(selLower);
      const matchesSearch =
        !searchQuery.trim() ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.subtitle.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.templeLocation.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.benefits.toLowerCase().includes(searchQuery.toLowerCase());

      let matchesPrice = true;
      if (selectedPriceRange === 'under_1000') {
        matchesPrice = item.price < 1000;
      } else if (selectedPriceRange === '1000_1500') {
        matchesPrice = item.price >= 1000 && item.price <= 1500;
      } else if (selectedPriceRange === 'above_1500') {
        matchesPrice = item.price > 1500;
      }

      return matchesCategory && matchesSearch && matchesPrice;
    });

    if (sortBy === 'low_high') {
      list = [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'high_low') {
      list = [...list].sort((a, b) => b.price - a.price);
    }

    return list;
  }, [displayPujas, selectedCategory, searchQuery, selectedPriceRange, sortBy, onlyBookingsOpen]);

  const handleTogglePriceSort = () => {
    if (sortBy === 'low_high') {
      setSortBy('high_low');
    } else {
      setSortBy('low_high');
    }
  };

  const openFilterModal = () => {
    setModalTempCategory(selectedCategory);
    setModalTempPrice(selectedPriceRange);
    setIsFilterModalOpen(true);
  };

  const applyFilters = () => {
    setSelectedCategory(modalTempCategory);
    setSelectedPriceRange(modalTempPrice);
    setIsFilterModalOpen(false);
  };

  const resetFilters = () => {
    setModalTempCategory('all');
    setModalTempPrice('all');
    setSelectedCategory('all');
    setSelectedPriceRange('all');
    setOnlyBookingsOpen(false);
    setSortBy('featured');
    setSearchQuery('');
    setIsFilterModalOpen(false);
  };

  const hasActiveFilters = selectedCategory !== 'all' || selectedPriceRange !== 'all' || onlyBookingsOpen;

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={[styles.headerContainer, { paddingHorizontal: horizontalPadding }]}>
        <TouchableOpacity
          onPress={onBack}
          style={[styles.iconBtn, { width: scaleWidth(36), height: scaleWidth(36) }]}
          activeOpacity={0.7}
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color="#800000" />
        </TouchableOpacity>

        <View style={styles.brandContainer}>
          <SunLogo size={scaleFont(26)} color="#D99426" />
          <Text style={[styles.brandText, { fontSize: scaleFont(23), marginLeft: scaleWidth(6) }]}>
            Rudhvi
          </Text>
        </View>

        {/* Right Actions: Notification Bell + Help Circle */}
        <View style={styles.rightActionsRow}>
          <NotificationBell onPress={onNotificationPress} />
          {showHelpButton && (
            <TouchableOpacity
              onPress={onHelpPress}
              style={[
                styles.helpCircle,
                {
                  width: scaleWidth(26),
                  height: scaleWidth(26),
                  borderRadius: scaleWidth(13),
                  marginLeft: scaleWidth(8),
                },
              ]}
              activeOpacity={0.7}
              accessibilityLabel="About Online Puja"
            >
              <Text style={[styles.helpText, { fontSize: scaleFont(14) }]}>?</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Main Content */}
      <ScrollView
        stickyHeaderIndices={[1]}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: Math.max(insets.bottom, 20) + scaleHeight(30),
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
        {/* [0] Title & Count Badge */}
        <View style={{ paddingHorizontal: horizontalPadding }}>
        <View style={[styles.titleSection, { marginTop: scaleHeight(12), marginBottom: scaleHeight(10) }]}>
          <View style={styles.titleRow}>
            <Text style={[styles.pageTitle, { fontSize: scaleFont(26) }]}>
              {isChadhava ? revStrings.allChadhavasTitle : strings.allPujasTitle}
            </Text>
            <View style={[styles.countBadge, { borderRadius: scaleWidth(12), paddingHorizontal: scaleWidth(8), paddingVertical: scaleHeight(3) }]}>
              <Text style={[styles.countBadgeText, { fontSize: scaleFont(11) }]}>
                {filteredPujas.length} {strings.pujasAvailable}
              </Text>
            </View>
          </View>
          <Text style={[styles.pageSubtitle, { fontSize: scaleFont(13), marginTop: scaleHeight(2) }]}>
            {strings.allPujasSubtitle}
          </Text>
        </View>
        </View>

        {/* [1] Sticky Search Bar with Filter Icon */}
        <View style={{ backgroundColor: '#FCFAF7', paddingHorizontal: horizontalPadding, paddingTop: scaleHeight(4), paddingBottom: scaleHeight(10) }}>
        <View style={[styles.searchContainer, { height: scaleHeight(46), borderRadius: scaleWidth(23), marginBottom: 0 }]}>
          <Ionicons
            name="search-outline"
            size={scaleFont(18)}
            color="#800000"
            style={{ marginLeft: scaleWidth(14), marginRight: scaleWidth(8) }}
          />
          <TextInput
            style={[styles.searchInput, { fontSize: scaleFont(13) }]}
            placeholder={strings.searchAllPujasPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.trim().length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={{ padding: 4, marginRight: 4 }}>
              <Ionicons name="close-circle" size={scaleFont(16)} color="#9CA3AF" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.filterButton,
              { marginRight: scaleWidth(6), backgroundColor: '#FFF1F2' },
            ]}
            onPress={() => setIsVoiceModalVisible(true)}
            activeOpacity={0.7}
            accessibilityLabel="Voice Search"
          >
            <Ionicons
              name="mic"
              size={scaleFont(18)}
              color={colors.primary}
            />
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.filterButton,
              hasActiveFilters && styles.filterButtonActive,
              { marginRight: scaleWidth(10) },
            ]}
            onPress={openFilterModal}
            activeOpacity={0.7}
            accessibilityLabel="Filter pujas"
          >
            <Ionicons
              name="options-outline"
              size={scaleFont(18)}
              color={hasActiveFilters ? '#FFFFFF' : '#4B5563'}
            />
          </TouchableOpacity>
        </View>
        </View>

        {/* [2] Scrollable Body */}
        <View style={{ paddingHorizontal: horizontalPadding }}>
        {/* Categories Horizontal Pills */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.categoriesScroll, { marginBottom: scaleHeight(14) }]}
        >
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                onPress={() => setSelectedCategory(cat.id)}
                style={[
                  styles.categoryPill,
                  isSelected ? styles.categoryPillActive : styles.categoryPillInactive,
                  {
                    height: scaleHeight(32),
                    paddingHorizontal: scaleWidth(16),
                    borderRadius: scaleWidth(16),
                    marginRight: scaleWidth(8),
                  },
                ]}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.categoryPillText,
                    isSelected ? styles.categoryPillTextActive : styles.categoryPillTextInactive,
                    { fontSize: scaleFont(12) },
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Sort & Filter Pills Row */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.sortRow, { marginBottom: scaleHeight(14) }]}
        >
          {/* Option 1: Featured */}
          <TouchableOpacity
            style={[
              styles.sortPill,
              { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(5), borderRadius: scaleWidth(12) },
              sortBy === 'featured' && styles.sortPillActive,
            ]}
            onPress={() => setSortBy('featured')}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={strings.sortFeatured}
          >
            <Ionicons
              name={sortBy === 'featured' ? 'sparkles' : 'sparkles-outline'}
              size={scaleFont(11.5)}
              color={sortBy === 'featured' ? '#8B0D18' : '#6B7280'}
              style={{ marginRight: scaleWidth(3) }}
            />
            <Text
              style={[
                styles.sortPillText,
                sortBy === 'featured' && styles.sortPillTextActive,
                { fontSize: scaleFont(11) },
              ]}
            >
              {strings.sortFeatured}
            </Text>
          </TouchableOpacity>

          {/* Option 2: Price Low to High / High to Low Toggle Button (Does both works!) */}
          <TouchableOpacity
            style={[
              styles.sortPill,
              { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(5), borderRadius: scaleWidth(12), marginLeft: scaleWidth(8) },
              (sortBy === 'low_high' || sortBy === 'high_low') && styles.sortPillActive,
            ]}
            onPress={handleTogglePriceSort}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={
              sortBy === 'high_low'
                ? strings.sortPriceHighLow
                : strings.sortPriceLowHigh
            }
          >
            <Ionicons
              name={
                sortBy === 'high_low'
                  ? 'arrow-down-outline'
                  : sortBy === 'low_high'
                  ? 'arrow-up-outline'
                  : 'swap-vertical-outline'
              }
              size={scaleFont(11.5)}
              color={sortBy === 'low_high' || sortBy === 'high_low' ? '#8B0D18' : '#6B7280'}
              style={{ marginRight: scaleWidth(3) }}
            />
            <Text
              style={[
                styles.sortPillText,
                (sortBy === 'low_high' || sortBy === 'high_low') && styles.sortPillTextActive,
                { fontSize: scaleFont(11) },
              ]}
            >
              {sortBy === 'high_low'
                ? strings.sortPriceHighLow
                : strings.sortPriceLowHigh}
            </Text>
          </TouchableOpacity>

          {/* Option 3: Bookings Open Filter Toggle */}
          <TouchableOpacity
            style={[
              styles.sortPill,
              { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(5), borderRadius: scaleWidth(12), marginLeft: scaleWidth(8) },
              onlyBookingsOpen ? styles.bookingsOpenPillActive : null,
            ]}
            onPress={() => setOnlyBookingsOpen((prev) => !prev)}
            activeOpacity={0.7}
            accessibilityRole="button"
            accessibilityLabel={strings.bookingsOpen}
          >
            <Ionicons
              name={onlyBookingsOpen ? 'checkmark-circle' : 'time-outline'}
              size={scaleFont(12)}
              color={onlyBookingsOpen ? '#166534' : '#6B7280'}
              style={{ marginRight: scaleWidth(3) }}
            />
            <Text
              style={[
                styles.sortPillText,
                onlyBookingsOpen ? styles.bookingsOpenPillTextActive : null,
                { fontSize: scaleFont(11) },
              ]}
            >
              {strings.bookingsOpen}
            </Text>
          </TouchableOpacity>
        </ScrollView>

        {/* Pujas List */}
        {isLoading ? (
          <View style={{ width: '100%', gap: scaleHeight(12) }}>
            <CatalogPujaCardSkeleton count={3} />
          </View>
        ) : filteredPujas.length > 0 ? (
          <View style={styles.pujasList}>
            {filteredPujas.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.pujaCard, { borderRadius: scaleWidth(16), marginBottom: scaleHeight(14) }]}
                onPress={() => onSelectPuja(item.id)}
                activeOpacity={0.9}
              >
                {/* Image Section with badges */}
                <View style={styles.cardImageContainer}>
                  <RitualImage source={item.image} style={styles.cardCoverImage} resizeMode="contain" iconSize={32} />

                  {/* Top Badge Overlay */}
                  <View style={styles.badgeRow}>
                    {item.badge ? (
                      <View style={styles.popularBadge}>
                        <Text style={[styles.popularBadgeText, { fontSize: scaleFont(10) }]}>{item.badge}</Text>
                      </View>
                    ) : (
                      <View />
                    )}

                    {item.rating && (
                      <View style={styles.ratingBadge}>
                        <Ionicons name="star" size={scaleFont(11)} color="#F59E0B" />
                        <Text style={[styles.ratingText, { fontSize: scaleFont(11), marginLeft: 3 }]}>
                          {item.rating}
                        </Text>
                      </View>
                    )}
                  </View>
                </View>

                {/* Card Body */}
                <View style={[styles.cardBody, { padding: scaleWidth(12) }]}>
                  {/* Title */}
                  <Text style={[styles.cardTitle, { fontSize: scaleFont(16) }]}>{item.title}</Text>
                  <Text style={[styles.cardSubtitle, { fontSize: scaleFont(12), marginTop: 2 }]} numberOfLines={2}>
                    {item.subtitle}
                  </Text>

                  {/* Metadata: Location & Date */}
                  <View style={[styles.metadataRow, { marginTop: scaleHeight(8) }]}>
                    <View style={styles.metaItem}>
                      <Ionicons name="location-outline" size={scaleFont(13)} color="#8B0D18" />
                      <Text style={[styles.metaText, { fontSize: scaleFont(11), marginLeft: 4 }]}>
                        {item.templeLocation}
                      </Text>
                    </View>
                    <View style={[styles.metaItem, { marginLeft: scaleWidth(12) }]}>
                      <Ionicons name="calendar-outline" size={scaleFont(13)} color="#8B0D18" />
                      <Text style={[styles.metaText, { fontSize: scaleFont(11), marginLeft: 4 }]}>
                        {item.pujaDate}
                      </Text>
                    </View>
                  </View>

                  {/* Key Benefits Pill */}
                  <View style={[styles.benefitsPill, { marginTop: scaleHeight(8) }]}>
                    <Text style={[styles.benefitsText, { fontSize: scaleFont(10) }]} numberOfLines={1}>
                      {item.benefits}
                    </Text>
                  </View>

                  <View style={styles.cardDivider} />

                  {/* Card Footer: Price and Book Button */}
                  <View style={styles.cardFooter}>
                    <View>
                      <Text style={[styles.fromLabel, { fontSize: scaleFont(10.5) }]}>{strings.fromPrice}</Text>
                      <Text style={[styles.priceAmount, { fontSize: scaleFont(17) }]}>
                        ₹{item.price.toLocaleString('en-IN')}
                      </Text>
                    </View>

                    {(() => {
                      const isExpired = Boolean(item.isBookingClosed || isPujaDateExpired(item.pujaDate));
                      return (
                        <TouchableOpacity
                          style={[
                            styles.bookButton,
                            isExpired && { backgroundColor: '#E2E8F0', shadowOpacity: 0 },
                            {
                              height: scaleHeight(36),
                              paddingHorizontal: scaleWidth(18),
                              borderRadius: scaleWidth(18),
                            },
                          ]}
                          onPress={() => onSelectPuja(item.id)}
                          activeOpacity={0.88}
                        >
                          <Text
                            style={[
                              styles.bookButtonText,
                              isExpired && { color: '#64748B' },
                              { fontSize: scaleFont(13) },
                            ]}
                          >
                            {isExpired ? revStrings.bookingClosed : `${strings.bookNow} →`}
                          </Text>
                        </TouchableOpacity>
                      );
                    })()}
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        ) : (
          /* Empty State */
          <View style={[styles.emptyStateContainer, { paddingVertical: scaleHeight(40) }]}>
            <View style={[styles.emptyIconCircle, { width: scaleWidth(56), height: scaleWidth(56), borderRadius: scaleWidth(28) }]}>
              <Ionicons name="search-outline" size={scaleFont(26)} color="#8B0D18" />
            </View>
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(16), marginTop: scaleHeight(12) }]}>
              {strings.noPujasFound}
            </Text>
            <Text style={[styles.emptySubtitle, { fontSize: scaleFont(12), marginTop: 4, marginBottom: scaleHeight(16) }]}>
              {strings.tryDifferentFilter}
            </Text>
            <TouchableOpacity
              style={[styles.clearButton, { height: scaleHeight(38), paddingHorizontal: scaleWidth(20), borderRadius: scaleWidth(19) }]}
              onPress={resetFilters}
              activeOpacity={0.8}
            >
              <Text style={[styles.clearButtonText, { fontSize: scaleFont(12) }]}>
                {strings.clearFilters}
              </Text>
            </TouchableOpacity>
          </View>
        )}
        </View>
      </ScrollView>

      {/* Filter Bottom Sheet Modal */}
      <Modal
        visible={isFilterModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setIsFilterModalOpen(false)}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setIsFilterModalOpen(false)}
        >
          <TouchableOpacity
            style={[styles.modalSheet, { paddingBottom: Math.max(insets.bottom, 16) }]}
            activeOpacity={1}
            onPress={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { fontSize: scaleFont(18) }]}>
                {strings.filterPujasTitle}
              </Text>
              <TouchableOpacity
                onPress={() => setIsFilterModalOpen(false)}
                style={styles.modalCloseBtn}
                activeOpacity={0.7}
              >
                <Ionicons name="close" size={scaleFont(22)} color="#4B5563" />
              </TouchableOpacity>
            </View>

            {/* Category Filter Section */}
            <Text style={[styles.filterSectionTitle, { fontSize: scaleFont(14), marginTop: scaleHeight(12) }]}>
              {strings.filterCategorySection}
            </Text>
            <View style={styles.modalPillsRow}>
              {categories.map((cat) => {
                const isSelected = modalTempCategory === cat.id;
                return (
                  <TouchableOpacity
                    key={cat.id}
                    onPress={() => setModalTempCategory(cat.id)}
                    style={[
                      styles.modalPill,
                      isSelected && styles.modalPillActive,
                      { paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(7), borderRadius: scaleWidth(16) },
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.modalPillText,
                        isSelected && styles.modalPillTextActive,
                        { fontSize: scaleFont(12) },
                      ]}
                    >
                      {cat.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Price Filter Section */}
            <Text style={[styles.filterSectionTitle, { fontSize: scaleFont(14), marginTop: scaleHeight(16) }]}>
              {strings.filterPriceSection}
            </Text>
            <View style={styles.modalPillsRow}>
              {priceRanges.map((pr) => {
                const isSelected = modalTempPrice === pr.id;
                return (
                  <TouchableOpacity
                    key={pr.id}
                    onPress={() => setModalTempPrice(pr.id as any)}
                    style={[
                      styles.modalPill,
                      isSelected && styles.modalPillActive,
                      { paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(7), borderRadius: scaleWidth(16) },
                    ]}
                    activeOpacity={0.8}
                  >
                    <Text
                      style={[
                        styles.modalPillText,
                        isSelected && styles.modalPillTextActive,
                        { fontSize: scaleFont(12) },
                      ]}
                    >
                      {pr.label}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Modal Actions */}
            <View style={[styles.modalActionsRow, { marginTop: scaleHeight(22) }]}>
              <TouchableOpacity
                style={[styles.resetButton, { height: scaleHeight(44), borderRadius: scaleWidth(22) }]}
                onPress={resetFilters}
                activeOpacity={0.8}
              >
                <Text style={[styles.resetButtonText, { fontSize: scaleFont(13) }]}>
                  {strings.resetFilters}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.applyButton, { height: scaleHeight(44), borderRadius: scaleWidth(22) }]}
                onPress={applyFilters}
                activeOpacity={0.85}
              >
                <Text style={[styles.applyButtonText, { fontSize: scaleFont(13) }]}>
                  {strings.applyFilters}
                </Text>
              </TouchableOpacity>
            </View>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>

      {/* Voice Search Modal with STT & Auto-Search */}
      <VoiceSearchModal
        visible={isVoiceModalVisible}
        onClose={() => setIsVoiceModalVisible(false)}
        onSelectQuery={(query) => setSearchQuery(query)}
        currentLanguage={currentLanguage}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  headerContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F2EFEB',
  },
  rightActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  helpCircle: {
    borderWidth: 1.5,
    borderColor: '#7B1113',
    backgroundColor: '#FFF9F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpText: {
    color: '#7B1113',
    fontWeight: '700',
  },
  iconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandText: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#7B1113',
    letterSpacing: 0.5,
  },
  scrollContent: {
    paddingTop: 8,
  },
  titleSection: {},
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  countBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  countBadgeText: {
    color: '#B45309',
    fontWeight: '700',
  },
  pageSubtitle: {
    color: '#6B7280',
    fontWeight: '400',
    lineHeight: 18,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE1',
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  searchInput: {
    flex: 1,
    color: '#1F2937',
    paddingVertical: 0,
  },
  filterButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3EFEA',
  },
  filterButtonActive: {
    backgroundColor: '#8B0D18',
  },
  categoriesScroll: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  categoryPill: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  categoryPillActive: {
    backgroundColor: '#8B0D18',
    borderColor: '#8B0D18',
  },
  categoryPillInactive: {
    backgroundColor: '#FAF6F0',
    borderColor: '#E8DFD3',
  },
  categoryPillText: {
    fontWeight: '600',
  },
  categoryPillTextActive: {
    color: '#FFFFFF',
  },
  categoryPillTextInactive: {
    color: '#4B5563',
  },
  sortRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sortPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 12,
    backgroundColor: '#F3EFEA',
    borderWidth: 1,
    borderColor: '#E6DFD5',
  },
  sortPillActive: {
    backgroundColor: '#FDF2F2',
    borderColor: '#F3C5C5',
  },
  sortPillText: {
    color: '#6B7280',
    fontWeight: '600',
  },
  sortPillTextActive: {
    color: '#8B0D18',
    fontWeight: '700',
  },
  bookingsOpenPillActive: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  bookingsOpenPillTextActive: {
    color: '#166534',
    fontWeight: '700',
  },
  pujasList: {},
  pujaCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE1',
    overflow: 'hidden',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.07,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  cardImageContainer: {
    width: '100%',
    height: 140,
    position: 'relative',
    backgroundColor: '#FAF5EA',
  },
  cardCoverImage: {
    width: '100%',
    height: '100%',
  },
  badgeRow: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  popularBadge: {
    backgroundColor: 'rgba(254, 242, 242, 0.95)',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  popularBadgeText: {
    color: '#B91C1C',
    fontWeight: '700',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.92)',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderRadius: 8,
  },
  ratingText: {
    color: '#1F2937',
    fontWeight: '700',
  },
  cardBody: {},
  cardTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#1F2937',
  },
  cardSubtitle: {
    color: '#6B7280',
    lineHeight: 16,
  },
  metadataRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  metaText: {
    color: '#4B5563',
    fontWeight: '500',
  },
  benefitsPill: {
    backgroundColor: '#FAF5EA',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    alignSelf: 'flex-start',
  },
  benefitsText: {
    color: '#8A5A12',
    fontWeight: '600',
  },
  cardDivider: {
    height: 1,
    backgroundColor: '#F3EFE6',
    marginVertical: 10,
  },
  cardFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fromLabel: {
    color: '#6B7280',
    fontWeight: '500',
  },
  priceAmount: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontVariant: ['tabular-nums'],
    fontWeight: '700',
    color: '#800000',
  },
  bookButton: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  bookButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  emptyStateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    backgroundColor: '#FDF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#374151',
  },
  emptySubtitle: {
    color: '#6B7280',
    textAlign: 'center',
  },
  clearButton: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    paddingHorizontal: 20,
    paddingTop: 18,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.15,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: -4 },
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F2EFEB',
  },
  modalTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  modalCloseBtn: {
    padding: 4,
  },
  filterSectionTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#374151',
  },
  modalPillsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  modalPill: {
    backgroundColor: '#FAF6F0',
    borderWidth: 1,
    borderColor: '#E8DFD3',
  },
  modalPillActive: {
    backgroundColor: '#8B0D18',
    borderColor: '#8B0D18',
  },
  modalPillText: {
    color: '#4B5563',
    fontWeight: '600',
  },
  modalPillTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  modalActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  resetButton: {
    flex: 1,
    backgroundColor: '#F3EFEA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  resetButtonText: {
    color: '#4B5563',
    fontWeight: '700',
  },
  applyButton: {
    flex: 2,
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  applyButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});

