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
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import { PujaCardSkeleton } from '../../common/Skeleton';

export interface CatalogPujaItem {
  id: string;
  title: string;
  subtitle: string;
  templeLocation: string;
  pujaDate: string;
  benefits: string;
  price: number;
  image: any;
  category: 'health' | 'prosperity' | 'protection' | 'festivals';
  badge?: string;
  rating?: number;
}

interface AllPujasViewProps {
  strings: PujaTranslationDictionary;
  pujas?: CatalogPujaItem[];
  isLoading?: boolean;
  onSelectPuja: (pujaId?: string) => void;
  onBack: () => void;
  onNotificationPress?: () => void;
}

export const AllPujasView: React.FC<AllPujasViewProps> = ({
  strings,
  pujas,
  isLoading = false,
  onSelectPuja,
  onBack,
  onNotificationPress,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPriceRange, setSelectedPriceRange] = useState<'all' | 'under_1000' | '1000_1500' | 'above_1500'>('all');
  const [sortBy, setSortBy] = useState<'featured' | 'low_high' | 'high_low'>('featured');

  // Filter Modal
  const [isFilterModalOpen, setIsFilterModalOpen] = useState(false);
  const [modalTempCategory, setModalTempCategory] = useState<string>('all');
  const [modalTempPrice, setModalTempPrice] = useState<'all' | 'under_1000' | '1000_1500' | 'above_1500'>('all');

  const categories = useMemo(
    () => [
      { id: 'all', label: strings.exploreAll },
      { id: 'health', label: strings.exploreHealth },
      { id: 'prosperity', label: strings.exploreProsperity },
      { id: 'protection', label: strings.exploreProtection },
      { id: 'festivals', label: strings.exploreFestivals },
    ],
    [strings]
  );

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

  const filteredPujas = useMemo(() => {
    let list = displayPujas.filter((item) => {
      const matchesCategory =
        selectedCategory === 'all' || item.category === selectedCategory;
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
  }, [displayPujas, selectedCategory, searchQuery, selectedPriceRange, sortBy]);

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
    setIsFilterModalOpen(false);
  };

  const hasActiveFilters = selectedCategory !== 'all' || selectedPriceRange !== 'all';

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

        <NotificationBell onPress={onNotificationPress} />
      </View>

      {/* Main Content */}
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingHorizontal: horizontalPadding,
            paddingBottom: Math.max(insets.bottom, 20) + scaleHeight(30),
          },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Title & Count Badge */}
        <View style={[styles.titleSection, { marginTop: scaleHeight(12), marginBottom: scaleHeight(12) }]}>
          <View style={styles.titleRow}>
            <Text style={[styles.pageTitle, { fontSize: scaleFont(26) }]}>{strings.allPujasTitle}</Text>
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

        {/* Search Bar with Filter Icon */}
        <View style={[styles.searchContainer, { height: scaleHeight(46), borderRadius: scaleWidth(23), marginBottom: scaleHeight(12) }]}>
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

        {/* Sort Pill Row */}
        <View style={[styles.sortRow, { marginBottom: scaleHeight(14) }]}>
          <TouchableOpacity
            style={[styles.sortPill, sortBy === 'featured' && styles.sortPillActive]}
            onPress={() => setSortBy('featured')}
            activeOpacity={0.7}
          >
            <Text style={[styles.sortPillText, sortBy === 'featured' && styles.sortPillTextActive, { fontSize: scaleFont(11) }]}>
              {strings.sortFeatured}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.sortPill, sortBy === 'low_high' && styles.sortPillActive, { marginLeft: scaleWidth(8) }]}
            onPress={() => setSortBy('low_high')}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-up-outline" size={scaleFont(11)} color={sortBy === 'low_high' ? '#8B0D18' : '#6B7280'} style={{ marginRight: 2 }} />
            <Text style={[styles.sortPillText, sortBy === 'low_high' && styles.sortPillTextActive, { fontSize: scaleFont(11) }]}>
              {strings.sortPriceLowHigh}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.sortPill, sortBy === 'high_low' && styles.sortPillActive, { marginLeft: scaleWidth(8) }]}
            onPress={() => setSortBy('high_low')}
            activeOpacity={0.7}
          >
            <Ionicons name="arrow-down-outline" size={scaleFont(11)} color={sortBy === 'high_low' ? '#8B0D18' : '#6B7280'} style={{ marginRight: 2 }} />
            <Text style={[styles.sortPillText, sortBy === 'high_low' && styles.sortPillTextActive, { fontSize: scaleFont(11) }]}>
              {strings.sortPriceHighLow}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Pujas List */}
        {isLoading ? (
          <View style={{ width: '100%', gap: scaleHeight(12) }}>
            <PujaCardSkeleton />
            <PujaCardSkeleton />
            <PujaCardSkeleton />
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
                  <Image source={item.image} style={styles.cardCoverImage} resizeMode="cover" />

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

                    <TouchableOpacity
                      style={[
                        styles.bookButton,
                        {
                          height: scaleHeight(36),
                          paddingHorizontal: scaleWidth(18),
                          borderRadius: scaleWidth(18),
                        },
                      ]}
                      onPress={() => onSelectPuja(item.id)}
                      activeOpacity={0.88}
                    >
                      <Text style={[styles.bookButtonText, { fontSize: scaleFont(13) }]}>
                        {strings.bookNow} →
                      </Text>
                    </TouchableOpacity>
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
    backgroundColor: '#350608',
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
    fontFamily: 'serif',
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

