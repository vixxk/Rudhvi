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
import { PujaModuleGlobalSettings } from '../../../../types/pujaBooking';
import { colors } from '../../../../theme/colors';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import BottomNavBar from '../../UserDashboard/components/BottomNavBar';
import VoiceSearchModal from '../../UserDashboard/components/VoiceSearchModal';
import { HorizontalPillsSkeleton, OnlinePujaRowSkeleton, Skeleton } from '../../common/Skeleton';
import { resolvePujaImageSource, RitualImage } from './PujaDetailsView';

export interface PopularPujaItem {
  id: string;
  title: string;
  subtitle: string;
  price: number;
  image: any;
  category: string;
  categoryName?: string;
  isPopular?: boolean;
  isBookingClosed?: boolean;
}

interface OnlinePujaExploreViewProps {
  strings: PujaTranslationDictionary;
  moduleType?: 'puja' | 'chadhava';
  pujas?: PopularPujaItem[];
  categories?: Array<{ id: string; label: string }>;
  globalSettings?: PujaModuleGlobalSettings | null;
  isLoading?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  onSelectPuja: (pujaId?: string, bookFor?: 'individual' | 'couple' | 'family') => void;
  onViewAll?: () => void;
  onViewMyBookings?: () => void;
  onBack: () => void;
  onHelpPress?: () => void;
  onNotificationPress?: () => void;
  onTabPress?: (tabId: string) => void;
  currentLanguage?: string;
}

export const OnlinePujaExploreView: React.FC<OnlinePujaExploreViewProps> = ({
  strings,
  moduleType = 'puja',
  pujas,
  categories: propCategories,
  globalSettings,
  isLoading = false,
  refreshing = false,
  onRefresh,
  onSelectPuja,
  onViewAll,
  onViewMyBookings,
  onBack,
  onHelpPress,
  onNotificationPress,
  onTabPress,
  currentLanguage = 'English',
}) => {
  const isChadhava = moduleType === 'chadhava';
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding, contentWidth } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const [searchQuery, setSearchQuery] = useState('');
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedPriceRange, setSelectedPriceRange] = useState<'all' | 'under_1000' | '1000_1500' | 'above_1500'>('all');
  const [bookForType, setBookForType] = useState<'individual' | 'couple' | 'family'>('individual');

  // Filter Modal State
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

  const pujaList = pujas || [];

  const filteredPujas = useMemo(() => {
    return pujaList.filter((item) => {
      const catLower = String(item.category || item.categoryName || '').toLowerCase();
      const selLower = selectedCategory.toLowerCase();
      const matchesCategory =
        selectedCategory === 'all' || catLower === selLower || catLower.includes(selLower);
      const matchesSearch =
        !searchQuery.trim() ||
        item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        item.subtitle.toLowerCase().includes(searchQuery.toLowerCase());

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
  }, [pujaList, selectedCategory, searchQuery, selectedPriceRange]);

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

  const lp = globalSettings?.listPage;
  const helpModalCfg = lp?.helpModal;
  const hasHelpModal = Boolean(
    onHelpPress &&
      helpModalCfg &&
      (helpModalCfg.title?.trim() ||
        helpModalCfg.subtitle?.trim() ||
        helpModalCfg.description?.trim() ||
        (helpModalCfg.points && helpModalCfg.points.length > 0))
  );
  const resolvedBanner = resolvePujaImageSource(lp?.bannerUrl);
  const bannerHeadline = lp?.bannerTitle?.trim() || '';
  const bannerSubtitle = lp?.bannerSubtitle?.trim() || '';
  const pageTitleText = lp?.pageTitle?.trim() || '';
  const pageSubtitleText = lp?.pageSubtitle?.trim() || '';
  const listSteps = Array.isArray(lp?.steps) ? lp.steps : [];

  const hasActiveFilters = selectedCategory !== 'all' || selectedPriceRange !== 'all';

  return (
    <View style={styles.container}>
      {/* Top Header */}
      <View style={[styles.headerContainer, { paddingHorizontal: horizontalPadding }]}>
        {/* Back Button */}
        <TouchableOpacity
          onPress={onBack}
          style={[styles.iconBtn, { width: scaleWidth(36), height: scaleWidth(36) }]}
          activeOpacity={0.7}
          accessibilityLabel="Go back"
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color="#800000" />
        </TouchableOpacity>

        {/* Brand Center */}
        <View style={styles.brandContainer}>
          <SunLogo size={scaleFont(26)} color="#D99426" />
          <Text style={[styles.brandText, { fontSize: scaleFont(23), marginLeft: scaleWidth(6) }]}>
            Rudhvi
          </Text>
        </View>

        {/* Right Actions: Notification Bell + Question Mark Help Icon */}
        <View style={styles.rightActionsRow}>
          <NotificationBell onPress={onNotificationPress} />
          {hasHelpModal && (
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

      {/* Main Scroll Content */}
      <ScrollView
        stickyHeaderIndices={[1]}
        contentContainerStyle={[
          styles.scrollContent,
          {
            paddingBottom: scaleHeight(28),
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
        {/* [0] Page Title & Subtitle (scrolls away above sticky search bar) */}
        <View style={{ paddingHorizontal: horizontalPadding }}>
        {isLoading && !globalSettings ? (
          <View style={[styles.titleSection, { marginTop: scaleHeight(12), marginBottom: scaleHeight(10), gap: scaleHeight(6) }]}>
            <Skeleton width="52%" height={scaleFont(26)} borderRadius={8} />
            <Skeleton width="78%" height={scaleFont(14)} borderRadius={6} />
          </View>
        ) : pageTitleText || pageSubtitleText ? (
          <View style={[styles.titleSection, { marginTop: scaleHeight(12), marginBottom: scaleHeight(10) }]}>
            {pageTitleText ? (
              <Text style={[styles.titleText, { fontSize: scaleFont(28) }]}>
                {pageTitleText}
              </Text>
            ) : null}
            {pageSubtitleText ? (
              <Text style={[styles.subtitleText, { fontSize: scaleFont(13), marginTop: scaleHeight(2) }]}>
                {pageSubtitleText}
              </Text>
            ) : null}
          </View>
        ) : (
          <View style={{ height: scaleHeight(8) }} />
        )}
        </View>

        {/* [1] Sticky Search Bar */}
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
            placeholder={isChadhava ? revStrings.searchChadhavaPlaceholder : strings.searchPujaPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setSearchQuery('')}
              style={{ padding: 4, marginRight: scaleWidth(4) }}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close-circle" size={scaleFont(17)} color="#8E8E93" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            style={[
              styles.micButton,
              { marginRight: scaleWidth(10) },
            ]}
            onPress={() => setIsVoiceModalVisible(true)}
            activeOpacity={0.7}
            accessibilityLabel="Voice search pujas"
          >
            <Ionicons
              name="mic"
              size={scaleFont(19)}
              color="#800000"
            />
          </TouchableOpacity>
        </View>
        </View>

        {/* [2] Scrollable Body */}
        <View style={{ paddingHorizontal: horizontalPadding }}>
        {/* Categories Pills */}
        {isLoading && categories.length <= 1 ? (
          <View style={[styles.categoriesScroll, { marginBottom: scaleHeight(16) }]}>
            <HorizontalPillsSkeleton count={4} pillHeight={32} />
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={[styles.categoriesScroll, { marginBottom: scaleHeight(16) }]}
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
        )}

        {/* Hero Banner Card (configurable from Admin Settings) */}
        {isLoading && !globalSettings ? (
          <View style={{ marginBottom: scaleHeight(18) }}>
            <Skeleton
              width="100%"
              height={Math.round(contentWidth * (768 / 1376))}
              borderRadius={scaleWidth(16)}
            />
          </View>
        ) : resolvedBanner || bannerHeadline || bannerSubtitle ? (
          <View
            style={[
              styles.heroBanner,
              {
                height: Math.round(contentWidth * (768 / 1376)),
                borderRadius: scaleWidth(16),
                marginBottom: scaleHeight(18),
              },
            ]}
          >
            {resolvedBanner ? (
              <Image source={resolvedBanner} style={styles.heroImage} resizeMode="stretch" />
            ) : null}
            {(bannerHeadline || bannerSubtitle) && (
              <View style={styles.heroOverlay}>
                <View style={styles.heroTextContainer}>
                  {bannerHeadline ? (
                    <Text style={[styles.heroHeading, { fontSize: scaleFont(20) }]}>
                      {bannerHeadline}
                    </Text>
                  ) : null}
                  {bannerSubtitle ? (
                    <Text style={[styles.heroSubtitle, { fontSize: scaleFont(11), marginTop: scaleHeight(4) }]}>
                      {bannerSubtitle}
                    </Text>
                  ) : null}
                </View>
              </View>
            )}
          </View>
        ) : null}

        {/* Global Steps Process Strip (configurable from Admin Settings) */}
        {isLoading && !globalSettings ? (
          <View style={{ marginBottom: scaleHeight(18) }}>
            <Skeleton width="100%" height={scaleHeight(58)} borderRadius={scaleWidth(14)} />
          </View>
        ) : listSteps.length > 0 ? (
          <View style={[styles.processStrip, { borderRadius: scaleWidth(14), paddingVertical: scaleHeight(10), paddingHorizontal: scaleWidth(6), marginBottom: scaleHeight(18) }]}>
            {listSteps.map((step, idx) => (
              <React.Fragment key={step.id || idx}>
                {idx > 0 && (
                  <Ionicons name="chevron-forward" size={scaleFont(14)} color="#EAB308" style={{ marginHorizontal: scaleWidth(2) }} />
                )}
                <View style={styles.processStep}>
                  <View style={[styles.processIconCircle, { width: scaleWidth(24), height: scaleWidth(24), borderRadius: scaleWidth(12) }]}>
                    <Ionicons name={(step.icon as any) || 'sparkles-outline'} size={scaleFont(13)} color="#9E1B22" />
                  </View>
                  <View style={styles.processStepInfo}>
                    <Text style={[styles.processStepTitle, { fontSize: scaleFont(9.2) }]} numberOfLines={1}>
                      {step.title}
                    </Text>
                    <Text style={[styles.processStepDesc, { fontSize: scaleFont(7.8), lineHeight: scaleFont(9.8) }]} numberOfLines={3}>
                      {step.description}
                    </Text>
                  </View>
                </View>
              </React.Fragment>
            ))}
          </View>
        ) : null}

        {/* "Book for" Section — controllable via Settings toggle (Spec 1.7) */}
        {!isChadhava && globalSettings?.listPage?.showBookForSection !== false && (
        <View style={[styles.bookForSection, { marginBottom: scaleHeight(20) }]}>
          <View style={[styles.bookForHeaderRow, { marginBottom: scaleHeight(10) }]}>
            <Text style={[styles.bookForTitle, { fontSize: scaleFont(18) }]}>{strings.bookFor}</Text>
            <View style={styles.sankalpNoteRow}>
              <Ionicons name="information-circle-outline" size={scaleFont(13)} color="#B45309" />
              <Text style={[styles.sankalpNoteText, { fontSize: scaleFont(10), marginLeft: scaleWidth(4) }]}>
                {strings.sankalpCheckoutNote}
              </Text>
            </View>
          </View>

          {/* Radio Row */}
          <View style={styles.radioRow}>
            {/* Individual */}
            <TouchableOpacity
              style={[
                styles.radioPill,
                bookForType === 'individual' && styles.radioPillActive,
                { height: scaleHeight(38), paddingHorizontal: scaleWidth(14), borderRadius: scaleWidth(19) },
              ]}
              onPress={() => setBookForType('individual')}
              activeOpacity={0.8}
            >
              <View style={[styles.radioCircle, bookForType === 'individual' && styles.radioCircleActive]}>
                {bookForType === 'individual' && <View style={styles.radioDot} />}
              </View>
              <Text
                style={[
                  styles.radioLabel,
                  bookForType === 'individual' && styles.radioLabelActive,
                  { fontSize: scaleFont(12), marginLeft: scaleWidth(6) },
                ]}
              >
                {strings.individual}
              </Text>
            </TouchableOpacity>

            {/* Couple */}
            <TouchableOpacity
              style={[
                styles.radioPill,
                bookForType === 'couple' && styles.radioPillActive,
                { height: scaleHeight(38), paddingHorizontal: scaleWidth(14), borderRadius: scaleWidth(19), marginLeft: scaleWidth(8) },
              ]}
              onPress={() => setBookForType('couple')}
              activeOpacity={0.8}
            >
              <View style={[styles.radioCircle, bookForType === 'couple' && styles.radioCircleActive]}>
                {bookForType === 'couple' && <View style={styles.radioDot} />}
              </View>
              <Text
                style={[
                  styles.radioLabel,
                  bookForType === 'couple' && styles.radioLabelActive,
                  { fontSize: scaleFont(12), marginLeft: scaleWidth(6) },
                ]}
              >
                {strings.couple}
              </Text>
            </TouchableOpacity>

            {/* Family */}
            <TouchableOpacity
              style={[
                styles.radioPill,
                bookForType === 'family' && styles.radioPillActive,
                { height: scaleHeight(38), paddingHorizontal: scaleWidth(14), borderRadius: scaleWidth(19), marginLeft: scaleWidth(8) },
              ]}
              onPress={() => setBookForType('family')}
              activeOpacity={0.8}
            >
              <View style={[styles.radioCircle, bookForType === 'family' && styles.radioCircleActive]}>
                {bookForType === 'family' && <View style={styles.radioDot} />}
              </View>
              <Text
                style={[
                  styles.radioLabel,
                  bookForType === 'family' && styles.radioLabelActive,
                  { fontSize: scaleFont(12), marginLeft: scaleWidth(6) },
                ]}
              >
                {strings.family}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        )}

        {/* Popular Pujas Section */}
        <View style={[styles.sectionHeaderRow, { marginBottom: scaleHeight(12) }]}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFont(20) }]}>
            {isChadhava ? revStrings.popularChadhavas : strings.popularPujas}
          </Text>
          <TouchableOpacity
            onPress={onViewAll}
            activeOpacity={0.7}
          >
            <Text style={[styles.viewAllText, { fontSize: scaleFont(12) }]}>{strings.viewAll} &gt;</Text>
          </TouchableOpacity>
        </View>

        {/* Puja Cards List */}
        <View style={[styles.pujasGrid, { marginBottom: scaleHeight(20) }]}>
          {isLoading ? (
            <View style={{ width: '100%', gap: scaleHeight(12) }}>
              <OnlinePujaRowSkeleton count={3} />
            </View>
          ) : filteredPujas.length === 0 ? (
            <View style={{ width: '100%', paddingVertical: scaleHeight(28), alignItems: 'center' }}>
              <Text style={{ fontSize: scaleFont(13), color: '#6B7280' }}>
                No sacred rituals found for the selected filter.
              </Text>
            </View>
          ) : (
            filteredPujas.map((item) => (
            <TouchableOpacity
              key={item.id}
              style={[styles.pujaCard, { borderRadius: scaleWidth(14), marginBottom: scaleHeight(12) }]}
              onPress={() => onSelectPuja(item.id, bookForType)}
              activeOpacity={0.88}
            >
              <RitualImage source={item.image} style={[styles.pujaCardImage, { width: scaleWidth(110) }]} resizeMode="stretch" />

              <View style={[styles.pujaCardDetails, { padding: scaleWidth(10) }]}>
                {/* Title and Popular badge */}
                <View style={styles.cardHeaderRow}>
                  <Text style={[styles.pujaCardTitle, { fontSize: scaleFont(14) }]} numberOfLines={1}>
                    {item.title}
                  </Text>
                  {item.isPopular && (
                    <View style={styles.popularBadge}>
                      <Text style={[styles.popularBadgeText, { fontSize: scaleFont(9) }]}>✨ {strings.popular}</Text>
                    </View>
                  )}
                </View>

                {/* Subtitle */}
                <Text style={[styles.pujaCardSubtitle, { fontSize: scaleFont(11), marginVertical: scaleHeight(3) }]} numberOfLines={1}>
                  {item.subtitle}
                </Text>

                {/* Price and Book Button */}
                <View style={[styles.cardBottomRow, { marginTop: scaleHeight(8) }]}>
                  <Text style={[styles.cardPriceText, { fontSize: scaleFont(12) }]}>
                    {strings.fromPrice} <Text style={[styles.cardPriceBold, { fontSize: scaleFont(13) }]}>₹{item.price.toLocaleString('en-IN')}</Text>
                  </Text>

                  <TouchableOpacity
                    style={[
                      styles.cardBookButton,
                      item.isBookingClosed && { backgroundColor: '#9CA3AF' },
                      {
                        height: scaleHeight(28),
                        paddingHorizontal: scaleWidth(12),
                        borderRadius: scaleWidth(14),
                      },
                    ]}
                    onPress={() => onSelectPuja(item.id, bookForType)}
                    activeOpacity={0.85}
                  >
                    <Text style={[styles.cardBookButtonText, { fontSize: scaleFont(11) }]}>
                      {item.isBookingClosed ? revStrings.bookingClosed : `${strings.bookNow} →`}
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            </TouchableOpacity>
          )))}
        </View>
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

      {/* Bottom Navigation Bar */}
      <BottomNavBar
        activeTab="puja"
        onTabPress={onTabPress}
        bottomInset={insets.bottom}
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
  titleText: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
    letterSpacing: 0.3,
  },
  subtitleText: {
    color: '#6B7280',
    fontWeight: '400',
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
  micButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F3EFEA',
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
  heroBanner: {
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#350608',
    height: 154,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.12,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 3 },
  },
  heroImage: {
    position: 'absolute',
    right: 0,
    top: 0,
    width: '100%',
    height: '100%',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(28, 4, 6, 0.25)',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  heroTextContainer: {
    width: '62%',
  },
  heroHeading: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#FFFFFF',
    lineHeight: 24,
  },
  heroSubtitle: {
    color: '#FFEEC2',
    fontWeight: '500',
  },
  exploreButton: {
    alignSelf: 'flex-start',
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255, 255, 255, 0.3)',
  },
  exploreButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  processStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF5ED',
    borderWidth: 1,
    borderColor: '#EBDDC9',
  },
  processStep: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  processIconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#D4AF37',
    marginRight: 4,
  },
  processStepInfo: {
    flex: 1,
  },
  processStepTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#4B181B',
  },
  processStepDesc: {
    color: '#7C756B',
    marginTop: 1,
  },
  processChevron: {
    color: '#EAB308',
    fontWeight: '700',
    marginHorizontal: 1,
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  viewAllText: {
    color: '#8B0D18',
    fontWeight: '700',
  },
  pujasGrid: {},
  pujaCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE1',
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  pujaCardImage: {
    height: '100%',
    minHeight: 104,
    backgroundColor: '#FAF5EA',
  },
  pujaCardDetails: {
    flex: 1,
    justifyContent: 'space-between',
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pujaCardTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
  },
  popularBadge: {
    backgroundColor: '#FDE8E8',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
    marginLeft: 6,
  },
  popularBadgeText: {
    color: '#C53030',
    fontWeight: '700',
  },
  pujaCardSubtitle: {
    color: '#6B7280',
    fontWeight: '400',
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardPriceText: {
    color: '#4B5563',
  },
  cardPriceBold: {
    color: '#1F2937',
    fontWeight: '700',
  },
  cardBookButton: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardBookButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  bookForSection: {},
  bookForHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  bookForTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
  },
  sankalpNoteRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sankalpNoteText: {
    color: '#B45309',
    fontWeight: '500',
  },
  radioRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  radioPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE1',
    flex: 1,
    justifyContent: 'center',
  },
  radioPillActive: {
    backgroundColor: '#FDF7F7',
    borderColor: '#F3C5C5',
  },
  radioCircle: {
    width: 14,
    height: 14,
    borderRadius: 7,
    borderWidth: 1.5,
    borderColor: '#9CA3AF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radioCircleActive: {
    borderColor: '#8B0D18',
  },
  radioDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: '#8B0D18',
  },
  radioLabel: {
    color: '#4B5563',
    fontWeight: '600',
  },
  radioLabelActive: {
    color: '#8B0D18',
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
