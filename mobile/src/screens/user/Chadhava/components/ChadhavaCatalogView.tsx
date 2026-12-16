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
import { PujaTranslationDictionary } from '../../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import {
  ChadhavaItemCartHandler,
  ChadhavaSelectedCartItem,
  ChadhavaSummaryItem,
} from '../types';
import { ChadhavaPlanActionRows } from './ChadhavaOfferingsView';
import { RitualImage } from '../../PujaBooking/components/PujaDetailsView';
import SunLogo from '../../UserDashboard/components/SunLogo';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import VoiceSearchModal from '../../UserDashboard/components/VoiceSearchModal';
import { ChadhavaCatalogRowSkeleton } from '../../common/Skeleton';

interface ChadhavaCatalogViewProps {
  strings: PujaTranslationDictionary;
  chadhavas: ChadhavaSummaryItem[];
  categories: Array<{ id: string; label: string }>;
  selectedItems: ChadhavaSelectedCartItem[];
  onUpdateItem: ChadhavaItemCartHandler;
  onContinueToSankalp: () => void;
  showHelpButton?: boolean;
  isLoading?: boolean;
  refreshing?: boolean;
  onRefresh?: () => void;
  onSelectChadhava: (chadhavaId: string) => void;
  onBack: () => void;
  onHelpPress?: () => void;
  onNotificationPress?: () => void;
  currentLanguage?: string;
}

export const ChadhavaCatalogView: React.FC<ChadhavaCatalogViewProps> = ({
  strings,
  chadhavas,
  categories: propCategories,
  selectedItems,
  onUpdateItem,
  onContinueToSankalp,
  showHelpButton = false,
  isLoading = false,
  refreshing = false,
  onRefresh,
  onSelectChadhava,
  onBack,
  onHelpPress,
  onNotificationPress,
  currentLanguage = 'English',
}) => {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const totalSelectedCount = selectedItems.reduce((sum, item) => sum + item.quantity, 0);
  const totalSelectedAmount = selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [sortBy, setSortBy] = useState<'featured' | 'low_high' | 'high_low' | 'subscription'>('featured');
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false);

  const categories = useMemo(() => {
    const base = [{ id: 'all', label: strings.exploreAll }];
    return propCategories.length > 0 ? [...base, ...propCategories] : base;
  }, [propCategories, strings.exploreAll]);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const selCat = selectedCategory.toLowerCase();
    let list = chadhavas.filter((item) => {
      const catText = `${item.category} ${item.categoryName}`.toLowerCase();
      const matchesCat =
        selectedCategory === 'all' || catText === selCat || catText.includes(selCat);
      const matchesSearch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.templeLocation.toLowerCase().includes(q) ||
        item.templeDeity.toLowerCase().includes(q);
      const matchesSub = sortBy === 'subscription' ? item.hasSubscription : true;
      return matchesCat && matchesSearch && matchesSub;
    });

    if (sortBy === 'low_high') {
      list = [...list].sort((a, b) => a.startsFrom - b.startsFrom);
    } else if (sortBy === 'high_low') {
      list = [...list].sort((a, b) => b.startsFrom - a.startsFrom);
    }
    return list;
  }, [chadhavas, searchQuery, selectedCategory, sortBy]);

  return (
    <View style={styles.container}>
      <View style={[styles.headerContainer, { paddingHorizontal: horizontalPadding }]}>
        <TouchableOpacity
          onPress={onBack}
          style={[styles.iconBtn, { width: scaleWidth(36), height: scaleWidth(36) }]}
          activeOpacity={0.7}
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
          {showHelpButton && (
            <TouchableOpacity
              onPress={onHelpPress}
              style={[
                styles.helpCircle,
                { width: scaleWidth(26), height: scaleWidth(26), borderRadius: scaleWidth(13), marginLeft: scaleWidth(8) },
              ]}
            >
              <Text style={[styles.helpText, { fontSize: scaleFont(14) }]}>?</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        stickyHeaderIndices={[1]}
        contentContainerStyle={{
          paddingBottom: Math.max(insets.bottom, 20) + scaleHeight(totalSelectedCount > 0 ? 84 : 24),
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
        {/* [0] Title & Subtitle */}
        <View style={{ paddingHorizontal: horizontalPadding }}>
        <View style={{ marginTop: scaleHeight(14), marginBottom: scaleHeight(10) }}>
          <View style={styles.titleRow}>
            <Text style={[styles.pageTitle, { fontSize: scaleFont(24), flex: 1 }]}>
              {revStrings.allChadhavasTitle}
            </Text>
            <View style={[styles.countBadge, { borderRadius: scaleWidth(12), paddingHorizontal: scaleWidth(10), paddingVertical: scaleHeight(3) }]}>
              <Text style={[styles.countBadgeText, { fontSize: scaleFont(11) }]}>
                {filtered.length}
              </Text>
            </View>
          </View>
          <Text style={[styles.pageSubtitle, { fontSize: scaleFont(12.5), marginTop: scaleHeight(3) }]}>
            {revStrings.chadhavaCatalogSubtitle}
          </Text>
        </View>
        </View>

        {/* [1] Sticky Search Bar */}
        <View style={{ backgroundColor: '#FCFAF7', paddingHorizontal: horizontalPadding, paddingTop: scaleHeight(4), paddingBottom: scaleHeight(10) }}>
        <View style={[styles.searchContainer, { height: scaleHeight(44), borderRadius: scaleWidth(22), marginBottom: 0 }]}>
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
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity onPress={() => setSearchQuery('')} style={{ padding: 4 }}>
              <Ionicons name="close-circle" size={scaleFont(16)} color="#9CA3AF" />
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => setIsVoiceModalVisible(true)} style={{ marginHorizontal: scaleWidth(10) }}>
            <Ionicons name="mic" size={scaleFont(18)} color="#800000" />
          </TouchableOpacity>
        </View>
        </View>

        {/* [2] Scrollable Body */}
        <View style={{ paddingHorizontal: horizontalPadding }}>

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
                style={[
                  styles.categoryPill,
                  active ? styles.categoryPillActive : styles.categoryPillInactive,
                  { height: scaleHeight(31), paddingHorizontal: scaleWidth(14), borderRadius: scaleWidth(16) },
                ]}
              >
                <Text
                  style={[
                    styles.categoryPillText,
                    active ? styles.categoryPillTextActive : styles.categoryPillTextInactive,
                    { fontSize: scaleFont(11.8) },
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: scaleWidth(8), marginBottom: scaleHeight(14) }}
        >
          {[
            { id: 'featured' as const, label: strings.sortFeatured },
            { id: 'subscription' as const, label: revStrings.recurringAvailableFilter },
            { id: 'low_high' as const, label: strings.sortPriceLowHigh },
            { id: 'high_low' as const, label: strings.sortPriceHighLow },
          ].map((opt) => {
            const active = sortBy === opt.id;
            return (
              <TouchableOpacity
                key={opt.id}
                onPress={() => setSortBy(opt.id)}
                style={[
                  styles.sortPill,
                  active && styles.sortPillActive,
                  { paddingHorizontal: scaleWidth(11), paddingVertical: scaleHeight(5), borderRadius: scaleWidth(14) },
                ]}
              >
                <Text style={[styles.sortPillText, active && styles.sortPillTextActive, { fontSize: scaleFont(11) }]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {isLoading ? (
          <View style={{ gap: scaleHeight(12) }}>
            <ChadhavaCatalogRowSkeleton count={3} />
          </View>
        ) : filtered.length === 0 ? (
          <View style={[styles.emptyCard, { paddingVertical: scaleHeight(32), borderRadius: scaleWidth(16) }]}>
            <Ionicons name="search-outline" size={scaleFont(28)} color="#8B0D18" />
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(14.5), marginTop: scaleHeight(8) }]}>
              {revStrings.noChadhavasFound}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setSelectedCategory('all');
                setSortBy('featured');
                setSearchQuery('');
              }}
              style={[styles.clearBtn, { marginTop: scaleHeight(12), paddingHorizontal: scaleWidth(16), paddingVertical: scaleHeight(8), borderRadius: scaleWidth(16) }]}
            >
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: scaleFont(12) }}>
                {strings.clearFilters}
              </Text>
            </TouchableOpacity>
          </View>
        ) : (
          <View style={{ gap: scaleHeight(12) }}>
            {filtered.map((item) => {
              const isInCart = selectedItems.some((i) => i.id === item.id);
              return (
                <View
                  key={item.id}
                  style={[
                    styles.catalogRowCard,
                    { flexDirection: 'column', borderRadius: scaleWidth(14), padding: scaleWidth(12) },
                    isInCart && { borderColor: '#D99426', borderWidth: 1.5, backgroundColor: '#FFFCF7' },
                  ]}
                >
                  <TouchableOpacity
                    onPress={() => onSelectChadhava(item.id)}
                    activeOpacity={0.9}
                    style={{ flexDirection: 'row' }}
                  >
                    <RitualImage
                      source={item.image}
                      style={{ width: scaleWidth(86), height: scaleWidth(88), borderRadius: scaleWidth(12), backgroundColor: '#FAF5EA' }}
                      resizeMode="stretch"
                    />
                    <View style={{ flex: 1, marginLeft: scaleWidth(12), justifyContent: 'space-between' }}>
                      <View>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 4 }}>
                          <Text style={{ fontSize: scaleFont(10), fontWeight: '700', color: '#B45309' }} numberOfLines={1}>
                            {item.categoryName || revStrings.chadhavaTitle}
                          </Text>
                          {item.hasSubscription && (
                            <View style={styles.subChip}>
                              <Text style={{ fontSize: scaleFont(9), fontWeight: '700', color: '#800000' }}>
                                Monthly/Weekly
                              </Text>
                            </View>
                          )}
                        </View>
                        <Text style={[styles.cardTitle, { fontSize: scaleFont(14.5), marginTop: 2 }]} numberOfLines={2}>
                          {item.title}
                        </Text>
                        {!!item.templeLocation && (
                          <Text style={{ fontSize: scaleFont(10.8), color: '#6B7280', marginTop: 2 }} numberOfLines={1}>
                            🛕 {item.templeLocation}
                          </Text>
                        )}
                      </View>
                      <Text style={{ fontSize: scaleFont(11), fontWeight: '700', color: '#8B0D18', marginTop: 4 }}>
                        View Details ›
                      </Text>
                    </View>
                  </TouchableOpacity>

                  <View style={{ marginTop: scaleHeight(10) }}>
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
        </View>
      </ScrollView>

      {totalSelectedCount > 0 && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: '#FAF5EA',
            borderTopWidth: 1,
            borderTopColor: '#E8DCB8',
            paddingHorizontal: horizontalPadding,
            paddingTop: scaleHeight(10),
            paddingBottom: Math.max(insets.bottom, scaleHeight(12)),
          }}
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
              styles.offerBtn,
              { height: scaleHeight(42), paddingHorizontal: scaleWidth(18), borderRadius: scaleWidth(12), alignItems: 'center', justifyContent: 'center' },
            ]}
          >
            <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: scaleFont(13) }}>
              {revStrings.continueToSankalpBtn} →
            </Text>
          </TouchableOpacity>
        </View>
      )}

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
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  pageTitle: { fontFamily: typography.serifBold, color: '#800000' },
  countBadge: { backgroundColor: '#FAF5EA', borderWidth: 1, borderColor: '#E8DCB8' },
  countBadgeText: { color: '#8B0D18', fontWeight: '800' },
  pageSubtitle: { color: '#5A4A3A' },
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
  sortPill: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#E5E7EB' },
  sortPillActive: { backgroundColor: '#FFF1F2', borderColor: '#8B0D18' },
  sortPillText: { color: '#6B7280', fontWeight: '600' },
  sortPillTextActive: { color: '#8B0D18', fontWeight: '700' },
  catalogRowCard: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EAE5DC',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
  },
  cardTitle: { fontFamily: typography.serifBold, color: '#1F2937' },
  subChip: { backgroundColor: '#FAF5EA', borderWidth: 1, borderColor: '#E8DCB8', borderRadius: 6, paddingHorizontal: 6, paddingVertical: 2 },
  offerBtn: { backgroundColor: '#8B0D18' },
  emptyCard: { backgroundColor: '#FFFFFF', borderWidth: 1, borderColor: '#EAE5DC', alignItems: 'center', paddingHorizontal: 20 },
  emptyTitle: { color: '#4B5563', fontWeight: '600', textAlign: 'center' },
  clearBtn: { backgroundColor: '#8B0D18' },
});

export default ChadhavaCatalogView;

