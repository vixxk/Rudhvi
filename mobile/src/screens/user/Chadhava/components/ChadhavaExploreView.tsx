import React, { useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  TextInput,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { PujaModuleGlobalSettings } from '../../../../types/pujaBooking';
import {
  ChadhavaItemCartHandler,
  ChadhavaSelectedCartItem,
  ChadhavaSummaryItem,
} from '../types';
import { ChadhavaPlanActionRows } from './ChadhavaOfferingsView';
import { resolvePujaImageSource, RitualImage } from '../../PujaBooking/components/PujaDetailsView';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import BottomNavBar from '../../UserDashboard/components/BottomNavBar';
import VoiceSearchModal from '../../UserDashboard/components/VoiceSearchModal';
import { ChadhavaEditorialCardSkeleton, HorizontalPillsSkeleton, Skeleton } from '../../common/Skeleton';

interface ChadhavaExploreViewProps {
  strings: PujaTranslationDictionary;
  chadhavas: ChadhavaSummaryItem[];
  categories: Array<{ id: string; label: string }>;
  globalSettings?: PujaModuleGlobalSettings | null;
  selectedItems: ChadhavaSelectedCartItem[];
  onUpdateItem: ChadhavaItemCartHandler;
  onContinueToSankalp: () => void;
  isLoading?: boolean;
  refreshing?: boolean;
  loadError?: string | null;
  onRefresh?: () => void;
  onSelectChadhava: (chadhavaId: string) => void;
  onOpenCatalog: () => void;
  onOpenSubscriptions?: () => void;
  onOpenMyOfferings: () => void;
  onOpenSaved: () => void;
  onBack: () => void;
  onHelpPress?: () => void;
  onNotificationPress?: () => void;
  onTabPress?: (tabId: string) => void;
  currentLanguage?: string;
}

export const ChadhavaExploreView: React.FC<ChadhavaExploreViewProps> = ({
  strings,
  chadhavas,
  categories: propCategories,
  globalSettings,
  selectedItems,
  onUpdateItem,
  onContinueToSankalp,
  isLoading = false,
  refreshing = false,
  loadError = null,
  onRefresh,
  onSelectChadhava,
  onOpenCatalog,
  onOpenSubscriptions,
  onOpenMyOfferings,
  onOpenSaved,
  onBack,
  onHelpPress,
  onNotificationPress,
  onTabPress,
  currentLanguage = 'English',
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding, contentWidth } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const totalSelectedCount = selectedItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalSelectedAmount = selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [planFilter, setPlanFilter] = useState<'all' | 'subscription' | 'one_time'>('all');
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false);

  const categories = useMemo(() => {
    const base = [{ id: 'all', label: strings.exploreAll }];
    if (propCategories && propCategories.length > 0) {
      return [...base, ...propCategories];
    }
    return base;
  }, [propCategories, strings.exploreAll]);

  const filteredChadhavas = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const selCat = selectedCategory.toLowerCase();
    return chadhavas.filter((item) => {
      const catText = `${item.category} ${item.categoryName}`.toLowerCase();
      const matchesCat =
        selectedCategory === 'all' || catText === selCat || catText.includes(selCat);
      const matchesPlan =
        planFilter === 'all' ||
        (planFilter === 'subscription' && item.hasSubscription) ||
        (planFilter === 'one_time' && item.hasOneTime);
      const matchesQuery =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.templeName.toLowerCase().includes(q) ||
        item.templeLocation.toLowerCase().includes(q) ||
        item.templeDeity.toLowerCase().includes(q);
      return matchesCat && matchesPlan && matchesQuery;
    });
  }, [chadhavas, planFilter, searchQuery, selectedCategory]);

  const lp = globalSettings?.listPage;
  const processSteps = useMemo(() => {
    return Array.isArray(lp?.steps) ? lp.steps : [];
  }, [lp?.steps]);

  const bannerSource = useMemo(() => {
    return lp?.bannerUrl ? resolvePujaImageSource(lp.bannerUrl) : null;
  }, [lp?.bannerUrl]);

  const heroHeadline = lp?.bannerTitle?.trim() || lp?.pageTitle?.trim() || '';
  const heroBody = lp?.bannerSubtitle?.trim() || lp?.pageSubtitle?.trim() || '';
  const hasHelpModal = Boolean(
    onHelpPress &&
      lp?.helpModal &&
      (lp.helpModal.title?.trim() ||
        lp.helpModal.subtitle?.trim() ||
        lp.helpModal.description?.trim() ||
        (lp.helpModal.points && lp.helpModal.points.length > 0))
  );

  return (
    <View style={styles.container}>
      {/* Top App Header matching Rudhvi Identity */}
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
          <SunLogo size={scaleFont(25)} color="#D99426" />
          <Text style={[styles.brandText, { fontSize: scaleFont(22), marginLeft: scaleWidth(6) }]}>
            Rudhvi
          </Text>
        </View>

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
              accessibilityLabel="About Temple Chadhava"
            >
              <Text style={[styles.helpText, { fontSize: scaleFont(14) }]}>?</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        stickyHeaderIndices={[1]}
        contentContainerStyle={{
          paddingBottom: scaleHeight(totalSelectedCount > 0 ? 96 : 28),
        }}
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
        {/* [0] Editorial Banner & Utility Pills */}
        <View style={{ paddingHorizontal: horizontalPadding }}>
        {/* Warm Temple Editorial Intro Card (configurable from Admin Settings) */}
        {((isLoading && !globalSettings) || Boolean(heroHeadline || heroBody || bannerSource)) && (
          <View
            style={[
              styles.sanctuaryHeroCard,
              {
                marginTop: scaleHeight(12),
                borderRadius: scaleWidth(18),
                padding: scaleWidth(14),
              },
            ]}
          >
            {isLoading && !globalSettings ? (
              <View style={{ gap: scaleHeight(8) }}>
                <Skeleton width="65%" height={scaleFont(20)} borderRadius={8} />
                <Skeleton width="90%" height={scaleFont(14)} borderRadius={6} />
              </View>
            ) : (
              <View style={styles.heroTopRow}>
                <View style={{ flex: 1, paddingRight: bannerSource ? scaleWidth(10) : 0 }}>
                  {heroHeadline ? (
                    <Text style={[styles.heroTitle, { fontSize: scaleFont(21), lineHeight: scaleFont(26) }]}>
                      {heroHeadline}
                    </Text>
                  ) : null}
                  {heroBody ? (
                    <Text style={[styles.heroSubtitle, { fontSize: scaleFont(11.5), lineHeight: scaleFont(16), marginTop: scaleHeight(4) }]}>
                      {heroBody}
                    </Text>
                  ) : null}
                </View>

                {bannerSource ? (
                  <Image
                    source={bannerSource}
                    style={{
                      width: Math.min(scaleWidth(98), contentWidth * 0.28),
                      height: Math.min(scaleWidth(98), contentWidth * 0.28),
                      borderRadius: scaleWidth(14),
                      borderWidth: 1.5,
                      borderColor: '#D4AF37',
                      backgroundColor: '#FFFBEB',
                    }}
                    resizeMode="stretch"
                  />
                ) : null}
              </View>
            )}
          </View>
        )}

        {/* Dedicated Chadhava Utility Pills Row (outside & below hero card) */}
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            gap: scaleWidth(8),
            marginTop: scaleHeight(12),
          }}
        >
          {onOpenSubscriptions && (
            <TouchableOpacity
              onPress={onOpenSubscriptions}
              activeOpacity={0.85}
              style={[
                styles.utilityPillPrimary,
                { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(6.5), borderRadius: scaleWidth(16) },
              ]}
            >
              <Ionicons name="repeat-outline" size={scaleFont(12.5)} color="#FFFFFF" />
              <Text style={[styles.utilityPillPrimaryText, { fontSize: scaleFont(11) }]}>
                {revStrings.mySubscriptions}
              </Text>
            </TouchableOpacity>
          )}

          <TouchableOpacity
            onPress={onOpenMyOfferings}
            activeOpacity={0.85}
            style={[
              styles.utilityPillGold,
              { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(6.5), borderRadius: scaleWidth(16) },
            ]}
          >
            <Ionicons name="flower-outline" size={scaleFont(12.5)} color="#800000" />
            <Text style={[styles.utilityPillGoldText, { fontSize: scaleFont(11) }]}>
              {revStrings.myOfferingsTitle}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            onPress={onOpenSaved}
            activeOpacity={0.85}
            style={[
              styles.utilityPillGold,
              { paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(6.5), borderRadius: scaleWidth(16) },
            ]}
          >
            <Ionicons name="heart-outline" size={scaleFont(12.5)} color="#E11D48" />
            <Text style={[styles.utilityPillGoldText, { fontSize: scaleFont(11) }]}>
              {revStrings.wishlistLabel}
            </Text>
          </TouchableOpacity>
        </View>
        </View>

        {/* [1] Sticky Search Bar */}
        <View style={{ backgroundColor: '#FCFAF7', paddingHorizontal: horizontalPadding, paddingTop: scaleHeight(10), paddingBottom: scaleHeight(10) }}>
        <View
          style={[
            styles.searchContainer,
            {
              height: scaleHeight(44),
              borderRadius: scaleWidth(22),
              marginTop: 0,
              marginBottom: 0,
            },
          ]}
        >
          <Ionicons
            name="search-outline"
            size={scaleFont(18)}
            color="#800000"
            style={{ marginLeft: scaleWidth(14), marginRight: scaleWidth(8) }}
          />
          <TextInput
            style={[styles.searchInput, { fontSize: scaleFont(13) }]}
            placeholder={revStrings.searchChadhavaPlaceholder}
            placeholderTextColor="#9CA3AF"
            value={searchQuery}
            onChangeText={setSearchQuery}
            returnKeyType="search"
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={{ padding: 4, marginRight: scaleWidth(4) }}>
              <Ionicons name="close-circle" size={scaleFont(17)} color="#9CA3AF" />
            </TouchableOpacity>
          )}
          <TouchableOpacity
            onPress={() => setIsVoiceModalVisible(true)}
            style={{ marginRight: scaleWidth(12), padding: 4 }}
            activeOpacity={0.7}
            accessibilityLabel="Voice search chadhava"
          >
            <Ionicons name="mic" size={scaleFont(18)} color="#800000" />
          </TouchableOpacity>
        </View>
        </View>

        {/* [2] Scrollable Body */}
        <View style={{ paddingHorizontal: horizontalPadding }}>
        {/* Categories Pills */}
        {isLoading && categories.length <= 1 ? (
          <View style={{ marginBottom: scaleHeight(10) }}>
            <HorizontalPillsSkeleton count={4} pillHeight={32} />
          </View>
        ) : (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: scaleWidth(8), marginBottom: scaleHeight(10) }}
          >
            {categories.map((cat) => {
              const active = selectedCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  onPress={() => setSelectedCategory(cat.id)}
                  activeOpacity={0.85}
                  style={[
                    styles.categoryPill,
                    active ? styles.categoryPillActive : styles.categoryPillInactive,
                    { height: scaleHeight(32), paddingHorizontal: scaleWidth(15), borderRadius: scaleWidth(16) },
                  ]}
                >
                  <Text
                    style={[
                      styles.categoryPillText,
                      active ? styles.categoryPillTextActive : styles.categoryPillTextInactive,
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

        {/* Plan Type Quick Filter (Chadhava-only distinction) */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: scaleWidth(8), marginBottom: scaleHeight(16) }}
        >
          {[
            { id: 'all' as const, label: strings.exploreAll, icon: 'layers-outline' as const },
            { id: 'subscription' as const, label: revStrings.recurringAvailableFilter, icon: 'repeat-outline' as const },
            { id: 'one_time' as const, label: revStrings.oneTimeAvailableFilter, icon: 'flash-outline' as const },
          ].map((chip) => {
            const active = planFilter === chip.id;
            return (
              <TouchableOpacity
                key={chip.id}
                onPress={() => setPlanFilter(chip.id)}
                activeOpacity={0.82}
                style={[
                  styles.planFilterChip,
                  active && styles.planFilterChipActive,
                  { paddingHorizontal: scaleWidth(11), paddingVertical: scaleHeight(5), borderRadius: scaleWidth(14) },
                ]}
              >
                <Ionicons
                  name={chip.icon}
                  size={scaleFont(12)}
                  color={active ? '#8B0D18' : '#6B7280'}
                />
                <Text
                  style={[
                    styles.planFilterText,
                    active && styles.planFilterTextActive,
                    { fontSize: scaleFont(11) },
                  ]}
                >
                  {chip.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* Section Header */}
        <View style={[styles.sectionHeaderRow, { marginBottom: scaleHeight(12) }]}>
          <View>
            <Text style={[styles.sectionTitle, { fontSize: scaleFont(20) }]}>
              {revStrings.popularChadhavas}
            </Text>
            <Text style={{ fontSize: scaleFont(11), color: '#7A6855', marginTop: 1 }}>
              {filteredChadhavas.length} {filteredChadhavas.length === 1 ? 'seva' : 'sevas'} available
            </Text>
          </View>
          <TouchableOpacity onPress={onOpenCatalog} activeOpacity={0.7}>
            <Text style={[styles.viewAllText, { fontSize: scaleFont(12) }]}>
              {strings.viewAll} &gt;
            </Text>
          </TouchableOpacity>
        </View>

        {/* Editorial Chadhava Cards Feed */}
        {isLoading ? (
          <View style={{ gap: scaleHeight(12) }}>
            <ChadhavaEditorialCardSkeleton count={2} />
          </View>
        ) : loadError && chadhavas.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {
                paddingVertical: scaleHeight(24),
                paddingHorizontal: scaleWidth(16),
                borderRadius: scaleWidth(16),
                marginBottom: scaleHeight(18),
              },
            ]}
          >
            <Ionicons name="cloud-offline-outline" size={scaleFont(32)} color="#DC2626" />
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(14), marginTop: scaleHeight(8) }]}>
              {loadError}
            </Text>
            {onRefresh && (
              <TouchableOpacity
                onPress={onRefresh}
                style={[styles.resetPill, { marginTop: scaleHeight(12), paddingHorizontal: scaleWidth(16), paddingVertical: scaleHeight(8), borderRadius: scaleWidth(14) }]}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: scaleFont(12) }}>
                  Retry
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : filteredChadhavas.length === 0 ? (
          <View
            style={[
              styles.emptyCard,
              {
                paddingVertical: scaleHeight(28),
                paddingHorizontal: scaleWidth(16),
                borderRadius: scaleWidth(16),
                marginBottom: scaleHeight(18),
              },
            ]}
          >
            <Ionicons name="flower-outline" size={scaleFont(32)} color="#D97706" />
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(14.5), marginTop: scaleHeight(8) }]}>
              {revStrings.noChadhavasFound}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setSelectedCategory('all');
                setPlanFilter('all');
                setSearchQuery('');
              }}
              style={[styles.resetPill, { marginTop: scaleHeight(10), paddingHorizontal: scaleWidth(14), paddingVertical: scaleHeight(7), borderRadius: scaleWidth(14) }]}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: scaleFont(11.5) }}>
                {strings.clearFilters}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ gap: scaleHeight(14), marginBottom: scaleHeight(12) }}>
            {filteredChadhavas.map((item) => {
              const coverHeight = Math.round(Math.min(scaleHeight(175), contentWidth * 0.48));
              const isInCart = selectedItems.some((i) => i.id === item.id);
              return (
                <View
                  key={item.id}
                  style={[
                    styles.chadhavaCard,
                    isInCart && { borderColor: '#D99426', borderWidth: 1.5, backgroundColor: '#FFFCF7' },
                    { borderRadius: scaleWidth(16) },
                  ]}
                >
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => onSelectChadhava(item.id)}
                  >
                    <View style={[styles.cardImageWrap, { height: coverHeight }]}>
                      <RitualImage source={item.image} style={styles.cardImage} resizeMode="stretch" iconSize={32} />
                      <View style={styles.cardBadgesOverlay}>
                        {item.categoryName ? (
                          <View style={styles.categoryTagBadge}>
                            <Text style={[styles.categoryTagText, { fontSize: scaleFont(10) }]}>
                              {item.categoryName}
                            </Text>
                          </View>
                        ) : (
                          <View />
                        )}

                        <View
                          style={[
                            styles.planAvailabilityBadge,
                            { backgroundColor: item.hasSubscription ? '#8B0D18' : '#FAF5EA' },
                          ]}
                        >
                          <Ionicons
                            name={item.hasSubscription ? 'repeat' : 'flower'}
                            size={scaleFont(10.5)}
                            color={item.hasSubscription ? '#FFFFFF' : '#800000'}
                          />
                          <Text
                            style={[
                              styles.planAvailabilityText,
                              {
                                fontSize: scaleFont(9.8),
                                color: item.hasSubscription ? '#FFFFFF' : '#800000',
                              },
                            ]}
                          >
                            {item.hasSubscription
                              ? revStrings.recurringAndOneTimeTag
                              : revStrings.oneTimeSevaTag}
                          </Text>
                        </View>
                      </View>
                    </View>

                    <View style={{ paddingHorizontal: scaleWidth(14), paddingTop: scaleWidth(12), paddingBottom: scaleHeight(8) }}>
                      {(item.templeLocation || item.templeDeity) && (
                        <View style={styles.templeRow}>
                          <Ionicons name="location" size={scaleFont(12)} color="#B45309" />
                          <Text style={[styles.templeMetaText, { fontSize: scaleFont(11) }]} numberOfLines={1}>
                            {[item.templeLocation, item.templeDeity].filter(Boolean).join(' • ')}
                          </Text>
                        </View>
                      )}

                      <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', marginTop: scaleHeight(4) }}>
                        <Text style={[styles.cardTitle, { fontSize: scaleFont(17), flex: 1, paddingRight: 8 }]} numberOfLines={2}>
                          {item.title}
                        </Text>
                        <Text style={{ fontSize: scaleFont(11.5), fontWeight: '700', color: '#8B0D18', marginTop: 3 }}>
                          Details ›
                        </Text>
                      </View>

                      {!!item.subtitle && (
                        <Text style={[styles.cardSubtitle, { fontSize: scaleFont(12), marginTop: scaleHeight(3) }]} numberOfLines={2}>
                          {item.subtitle}
                        </Text>
                      )}
                    </View>
                  </TouchableOpacity>

                  {/* Direct Add / Quantity Stepper Controls Right on Main Chadhava Card */}
                  <View style={{ paddingHorizontal: scaleWidth(14), paddingBottom: scaleWidth(14), paddingTop: scaleHeight(4) }}>
                    <ChadhavaPlanActionRows
                      item={item}
                      selectedItems={selectedItems}
                      currentLanguage={currentLanguage}
                      compact
                      onUpdateItem={onUpdateItem}
                    />
                  </View>
                </View>
              );
            })}
          </View>
        )}

        {/* Chadhava Seva Process Cards (Driven by Chadhava Global Settings) */}
        {processSteps.length > 0 && (
          <View style={{ marginTop: scaleHeight(22), marginBottom: scaleHeight(14) }}>
            <Text style={[styles.sectionTitle, { fontSize: scaleFont(17), marginBottom: scaleHeight(10) }]}>
              {revStrings.chadhavaProcessHeading}
            </Text>
            <View style={styles.stepsStack}>
              {processSteps.map((step, idx) => (
                <View
                  key={step.id || idx}
                  style={[styles.stepCard, { borderRadius: scaleWidth(12), padding: scaleWidth(12) }]}
                >
                  <View style={[styles.stepNumberCircle, { width: scaleWidth(32), height: scaleWidth(32), borderRadius: scaleWidth(16) }]}>
                    <Ionicons name={(step.icon as any) || 'sparkles-outline'} size={scaleFont(16)} color="#8B0D18" />
                  </View>
                  <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
                    <Text style={[styles.stepCardTitle, { fontSize: scaleFont(13) }]}>{step.title}</Text>
                    <Text style={[styles.stepCardDesc, { fontSize: scaleFont(11.5), marginTop: 2 }]}>
                      {step.description}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>
        )}
        </View>
      </ScrollView>

      {totalSelectedCount > 0 && (
        <View
          style={[
            styles.floatingCartBar,
            {
              paddingHorizontal: horizontalPadding,
              paddingVertical: scaleHeight(10),
            },
          ]}
        >
          <View style={{ flex: 1, marginRight: scaleWidth(10) }}>
            <Text style={{ fontSize: scaleFont(11), color: '#5A4A3A', fontWeight: '600' }} numberOfLines={1}>
              {totalSelectedCount} {revStrings.selectedOfferingsSummary}
            </Text>
            <Text style={{ fontSize: scaleFont(18), fontWeight: '800', color: '#800000' }}>
              ₹{totalSelectedAmount.toLocaleString('en-IN')}
            </Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.88}
            onPress={onContinueToSankalp}
            style={[
              styles.offerCtaBtn,
              { height: scaleHeight(42), paddingHorizontal: scaleWidth(18), borderRadius: scaleWidth(12) },
            ]}
          >
            <Text style={[styles.offerCtaText, { fontSize: scaleFont(13) }]}>
              {revStrings.continueToSankalpBtn} →
            </Text>
          </TouchableOpacity>
        </View>
      )}

      <BottomNavBar
        activeTab="puja"
        onTabPress={(tab) => onTabPress?.(tab)}
        bottomInset={insets.bottom}
      />

      <VoiceSearchModal
        visible={isVoiceModalVisible}
        onClose={() => setIsVoiceModalVisible(false)}
        onSelectQuery={setSearchQuery}
        currentLanguage={currentLanguage}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FCFAF7' },
  headerContainer: {
    height: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F2EFEB',
  },
  iconBtn: { alignItems: 'center', justifyContent: 'center' },
  brandContainer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center' },
  brandText: { fontFamily: 'serif', fontWeight: '700', color: '#7B1113', letterSpacing: 0.5 },
  rightActionsRow: { flexDirection: 'row', alignItems: 'center' },
  helpCircle: {
    borderWidth: 1.5,
    borderColor: '#7B1113',
    backgroundColor: '#FFF9F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  helpText: { color: '#7B1113', fontWeight: '700' },
  sanctuaryHeroCard: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#E8DCB8',
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
    elevation: 2,
  },
  heroTopRow: { flexDirection: 'row', alignItems: 'center' },
  heroKickerPill: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  heroKickerText: { fontWeight: '800', color: '#92400E', letterSpacing: 0.4 },
  heroTitle: { fontFamily: typography.serifBold, color: '#800000' },
  heroSubtitle: { fontFamily: typography.sansRegular, color: '#5A4A3A' },
  utilityPillPrimary: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#8B0D18',
  },
  utilityPillPrimaryText: { color: '#FFFFFF', fontWeight: '700' },
  utilityPillGold: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8DCB8',
  },
  utilityPillGoldText: { color: '#800000', fontWeight: '700' },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
  },
  searchInput: { flex: 1, color: '#1F2937', paddingVertical: 0 },
  categoryPill: { alignItems: 'center', justifyContent: 'center', borderWidth: 1 },
  categoryPillActive: { backgroundColor: '#8B0D18', borderColor: '#8B0D18' },
  categoryPillInactive: { backgroundColor: '#FFFFFF', borderColor: '#EAE5DC' },
  categoryPillText: { fontWeight: '600' },
  categoryPillTextActive: { color: '#FFFFFF' },
  categoryPillTextInactive: { color: '#4B5563' },
  planFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  planFilterChipActive: {
    backgroundColor: '#FFF5F5',
    borderColor: '#8B0D18',
  },
  planFilterText: { fontWeight: '600', color: '#6B7280' },
  planFilterTextActive: { color: '#8B0D18', fontWeight: '700' },
  sectionHeaderRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' },
  sectionTitle: { fontFamily: typography.serifBold, color: '#800000' },
  viewAllText: { fontWeight: '700', color: '#8B0D18' },
  chadhavaCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 6,
  },
  cardImageWrap: { width: '100%', backgroundColor: '#F3EFE6', position: 'relative' },
  cardImage: { width: '100%', height: '100%' },
  cardBadgesOverlay: {
    position: 'absolute',
    top: 10,
    left: 10,
    right: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  categoryTagBadge: {
    backgroundColor: 'rgba(128, 0, 0, 0.88)',
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
  },
  categoryTagText: { color: '#FFFFFF', fontWeight: '700' },
  planAvailabilityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.45)',
  },
  planAvailabilityText: { fontWeight: '700' },
  templeRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  templeMetaText: { color: '#92400E', fontWeight: '600', flex: 1 },
  cardTitle: { fontFamily: typography.serifBold, color: '#2B2B2B' },
  cardSubtitle: { fontFamily: typography.sansRegular, color: '#5A4A3A', lineHeight: 17 },
  priceHighlightStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#E8DCB8',
  },
  floatingCartBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF5EA',
    borderTopWidth: 1,
    borderTopColor: '#E8DCB8',
    elevation: 6,
  },
  offerCtaBtn: { backgroundColor: '#8B0D18', alignItems: 'center', justifyContent: 'center' },
  offerCtaText: { color: '#FFFFFF', fontWeight: '700' },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
    alignItems: 'center',
  },
  emptyTitle: { color: '#374151', fontWeight: '600', textAlign: 'center' },
  resetPill: { backgroundColor: '#8B0D18' },
  stepsStack: { gap: 8 },
  stepCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#E8DCB8',
  },
  stepNumberCircle: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8DCB8',
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepCardTitle: { fontWeight: '700', color: '#800000' },
  stepCardDesc: { color: '#5A4A3A', lineHeight: 16 },
});

export default ChadhavaExploreView;

