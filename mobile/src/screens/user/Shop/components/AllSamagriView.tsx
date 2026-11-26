import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  TextInput,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import NotificationBell from '../../UserDashboard/components/NotificationBell';
import ProductCard from './ProductCard';
import FloatingCartBar from './FloatingCartBar';
import SortModal from '../../VerifiedAstrologers/components/SortModal';
import VoiceSearchModal from '../../UserDashboard/components/VoiceSearchModal';
import { Product, CartItem } from '../../../../types/product';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { TranslationDictionary } from '../../../../i18n/translations';

export interface AllSamagriViewProps {
  initialCategory?: string;
  initialTitle?: string;
  cartCount: number;
  cartItems?: CartItem[];
  onBackPress: () => void;
  onCartPress: () => void;
  onAddToCart: (product: Product) => void;
  onIncrement?: (product: Product) => void;
  onDecrement?: (product: Product) => void;
  favouriteIds?: string[];
  onToggleWishlist?: (product: Product) => void;
  strings: TranslationDictionary;
  storeMode?: 'puja_samagri' | 'spiritual_store';
  currentLanguage?: string;
}

// Complete authentic Spiritual Store Catalog
export const SPIRITUAL_CATALOG: Product[] = [
  {
    id: 'sp-1',
    title: '5 Mukhi Nepal Rudraksha Mala',
    subtitle: '108 authentic blessed sacred beads from Nepal for Shiva grace',
    category: 'rudraksha',
    price: 599,
    originalPrice: 799,
    discountPercentage: 25,
    inStock: true,
    badge: 'Energized',
    rating: 4.9,
    reviewCount: 640,
    imageUrl: require('../../../../../assets/shop/rudraksha_mala.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    id: 'sp-2',
    title: '7 Chakra Healing Bracelet',
    subtitle: 'Natural energizing gemstone beads with OM charm for aura balance',
    category: 'bracelets',
    price: 699,
    originalPrice: 899,
    discountPercentage: 22,
    inStock: true,
    badge: 'Popular',
    rating: 4.8,
    reviewCount: 390,
    imageUrl: require('../../../../../assets/shop/chakra_bracelet.jpg'),
    isBestSeller: true,
    isRitualEssential: false,
  },
  {
    id: 'sp-3',
    title: 'Natural Amethyst Crystal Cluster',
    subtitle: 'High vibration quartz for meditation altar & peace',
    category: 'crystals',
    price: 899,
    originalPrice: 1199,
    discountPercentage: 25,
    inStock: true,
    badge: 'Certified',
    rating: 4.9,
    reviewCount: 180,
    imageUrl: require('../../../../../assets/shop/crystals.jpg'),
    isBestSeller: false,
    isRitualEssential: false,
  },
  {
    id: 'sp-4',
    title: 'Vedic Navratna Gemstone Pack',
    subtitle: '9 certified astrological gemstones for planetary peace',
    category: 'gemstones',
    price: 1299,
    originalPrice: 1699,
    discountPercentage: 23,
    inStock: true,
    badge: 'Vedic',
    rating: 4.9,
    reviewCount: 145,
    imageUrl: require('../../../../../assets/shop/gemstones.jpg'),
    isBestSeller: true,
    isRitualEssential: false,
  },
  {
    id: 'sp-5',
    title: 'Black Tourmaline Protection Bracelet',
    subtitle: 'Protection against evil eye, negative energy & harm',
    category: 'bracelets',
    price: 549,
    originalPrice: 749,
    discountPercentage: 27,
    inStock: true,
    badge: 'Shield',
    rating: 4.8,
    reviewCount: 210,
    imageUrl: require('../../../../../assets/shop/chakra_bracelet.jpg'),
    isBestSeller: false,
    isRitualEssential: false,
  },
  {
    id: 'sp-6',
    title: 'Sphatik Pure Quartz Mala',
    subtitle: '108 cooling crystal beads for mantra jaap & clarity',
    category: 'crystals',
    price: 799,
    originalPrice: 1099,
    discountPercentage: 27,
    inStock: true,
    badge: 'Pure',
    rating: 4.8,
    reviewCount: 180,
    imageUrl: require('../../../../../assets/shop/crystals.jpg'),
    isBestSeller: false,
    isRitualEssential: false,
  },
  {
    id: 'sp-7',
    title: 'Original Vrindavan Tulsi Mala',
    subtitle: 'Handcrafted holy basil beads for Krishna & Vishnu japa',
    category: 'rudraksha',
    price: 299,
    originalPrice: 399,
    discountPercentage: 25,
    inStock: true,
    badge: 'Sacred',
    rating: 4.9,
    reviewCount: 320,
    imageUrl: require('../../../../../assets/shop/rudraksha_mala.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    id: 'sp-8',
    title: 'Kamal Gatta Lotus Seed Mala',
    subtitle: '108 natural sacred lotus seeds for Lakshmi wealth prayer',
    category: 'rudraksha',
    price: 399,
    originalPrice: 499,
    discountPercentage: 20,
    inStock: true,
    badge: 'Lakshmi Grace',
    rating: 4.8,
    reviewCount: 215,
    imageUrl: require('../../../../../assets/shop/rudraksha_mala.jpg'),
    isBestSeller: false,
    isRitualEssential: true,
  },
];

// Complete authentic Hindu Puja Samagri Catalog
export const SAMAGRI_CATALOG: Product[] = [
  // 1. Puja Kits & Thalis
  {
    id: 'sam-1',
    title: 'Brass Puja Thali Set',
    subtitle: 'Complete 7-piece brass worship set with bell & diya',
    category: 'puja_kits',
    price: 799,
    originalPrice: 999,
    discountPercentage: 20,
    inStock: true,
    badge: 'Popular',
    rating: 4.9,
    reviewCount: 420,
    imageUrl: require('../../../../../assets/shop/brass_thali.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    id: 'sam-2',
    title: 'Carved Brass Diya Pair',
    subtitle: 'Handcrafted traditional oil lamps (Set of 2)',
    category: 'puja_kits',
    price: 449,
    originalPrice: 499,
    discountPercentage: 10,
    inStock: true,
    badge: '10% OFF',
    rating: 4.8,
    reviewCount: 210,
    imageUrl: require('../../../../../assets/shop/brass_diya.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    id: 'sam-3',
    title: 'Copper Panchpatra & Achmani',
    subtitle: 'Pure copper Vedic ritual holy water vessel',
    category: 'puja_kits',
    price: 349,
    originalPrice: 449,
    discountPercentage: 22,
    inStock: true,
    badge: '',
    rating: 4.7,
    reviewCount: 135,
    imageUrl: require('../../../../../assets/shop/brass_thali.jpg'),
    isBestSeller: false,
    isRitualEssential: true,
  },
  {
    id: 'sam-4',
    title: 'Pure Kumkum & Haldi Samagri',
    subtitle: 'Organic Vedic Roli & turmeric powder set',
    category: 'samagri',
    price: 199,
    originalPrice: 249,
    discountPercentage: 20,
    inStock: true,
    badge: 'Pure',
    rating: 4.9,
    reviewCount: 380,
    imageUrl: require('../../../../../assets/shop/samagri.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    id: 'sam-5',
    title: 'Certified Haridwar Gangajal',
    subtitle: 'Holy Ganga water in sealed brass-capped bottle',
    category: 'samagri',
    price: 149,
    originalPrice: 199,
    discountPercentage: 25,
    inStock: true,
    badge: 'Sacred',
    rating: 5.0,
    reviewCount: 560,
    imageUrl: require('../../../../../assets/shop/gangajal.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    id: 'sam-6',
    title: 'Sampoorna Havan Samagri',
    subtitle: '31 pure Ayurvedic herbs with gola & samidha wood',
    category: 'samagri',
    price: 299,
    originalPrice: 399,
    discountPercentage: 25,
    inStock: true,
    badge: 'Havan Kit',
    rating: 4.9,
    reviewCount: 310,
    imageUrl: require('../../../../../assets/shop/havan_samagri.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    id: 'sam-7',
    title: 'Pure Bhimseni Kapur Tablets',
    subtitle: 'Residue-free 100% pure edible camphor for Aarti',
    category: 'samagri',
    price: 199,
    originalPrice: 249,
    discountPercentage: 20,
    inStock: true,
    badge: 'Bestseller',
    rating: 4.9,
    reviewCount: 310,
    imageUrl: require('../../../../../assets/shop/brass_diya.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
  // 3. Sacred Camphor & Dhoop
  {
    id: 'sam-8',
    title: 'Pure Bhimseni Camphor',
    subtitle: '100% organic divine aroma camphor for daily aarti',
    category: 'samagri',
    price: 199,
    originalPrice: 249,
    discountPercentage: 20,
    inStock: true,
    badge: 'Aarti',
    rating: 4.9,
    reviewCount: 310,
    imageUrl: require('../../../../../assets/shop/samagri.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    id: 'sam-9',
    title: 'Pure Mysore Chandan Paste & Tika',
    subtitle: 'Vedic sandalwood paste with kesar for deity tilak',
    category: 'samagri',
    price: 179,
    originalPrice: 229,
    discountPercentage: 22,
    inStock: true,
    badge: '',
    rating: 4.8,
    reviewCount: 190,
    imageUrl: require('../../../../../assets/shop/samagri.jpg'),
    isBestSeller: false,
    isRitualEssential: true,
  },
  {
    id: 'sam-10',
    title: 'Shuddha Desi Ghee Diya Wicks',
    subtitle: 'Ready-to-light cow ghee batti (Pack of 50)',
    category: 'diyas',
    price: 129,
    originalPrice: 169,
    discountPercentage: 24,
    inStock: true,
    badge: 'Bestseller',
    rating: 4.9,
    reviewCount: 410,
    imageUrl: require('../../../../../assets/shop/brass_diya.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    id: 'sam-11',
    title: 'Sacred Raksha Sutra Mouli & Kalawa',
    subtitle: 'Consecrated pure cotton puja thread roll (Set of 3)',
    category: 'samagri',
    price: 99,
    originalPrice: 149,
    discountPercentage: 34,
    inStock: true,
    badge: 'Pure',
    rating: 4.9,
    reviewCount: 360,
    imageUrl: require('../../../../../assets/shop/samagri.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
  {
    id: 'sam-12',
    title: 'Sacred Mango Wood Samidha Sticks',
    subtitle: 'Natural dried mango wood twigs for Havan & Yajna',
    category: 'havan',
    price: 149,
    originalPrice: 199,
    discountPercentage: 25,
    inStock: true,
    badge: '',
    rating: 4.7,
    reviewCount: 120,
    imageUrl: require('../../../../../assets/shop/havan_samagri.jpg'),
    isBestSeller: false,
    isRitualEssential: true,
  },
  {
    id: 'sam-13',
    title: 'Certified Haridwar Gangajal (1 Litre)',
    subtitle: 'Original Brahmakund holy Ganga water bottle',
    category: 'gangajal',
    price: 249,
    originalPrice: 329,
    discountPercentage: 24,
    inStock: true,
    badge: 'Holy',
    rating: 5.0,
    reviewCount: 480,
    imageUrl: require('../../../../../assets/shop/gangajal.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
  // 5. Sacred Fabrics & Chunri
  {
    id: 'sam-14',
    title: 'Mata Rani Red Chunri',
    subtitle: 'Golden zari border sacred altar cloth (Set of 2)',
    category: 'fabrics',
    price: 199,
    originalPrice: 249,
    discountPercentage: 20,
    inStock: true,
    badge: 'Devi Puja',
    rating: 4.9,
    reviewCount: 230,
    imageUrl: require('../../../../../assets/puja/red_chunri.jpg'),
    isBestSeller: true,
    isRitualEssential: true,
  },
];

export default function AllSamagriView({
  initialCategory = 'all',
  initialTitle,
  cartCount,
  cartItems = [],
  onBackPress,
  onCartPress,
  onAddToCart,
  onIncrement,
  onDecrement,
  favouriteIds = [],
  onToggleWishlist,
  strings,
  storeMode = 'puja_samagri',
  currentLanguage = 'English',
}: AllSamagriViewProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();

  const [searchQuery, setSearchQuery] = useState('');
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [isInStockOnly, setIsInStockOnly] = useState(false);
  const [selectedSort, setSelectedSort] = useState('rating');
  const [isSortModalOpen, setIsSortModalOpen] = useState(false);

  const categories = useMemo(() => {
    if (storeMode === 'spiritual_store') {
      return [
        { id: 'all', label: strings.catAll },
        { id: 'rudraksha', label: strings.catRudraksha || 'Rudraksha' },
        { id: 'bracelets', label: strings.catBracelets || 'Bracelets' },
        { id: 'crystals', label: strings.catCrystals || 'Crystals' },
        { id: 'gemstones', label: strings.catGemstones || 'Gemstones' },
      ];
    }
    return [
      { id: 'all', label: strings.catAll },
      { id: 'puja_kits', label: strings.catPujaKits },
      { id: 'samagri', label: strings.catSamagri },
      { id: 'gangajal', label: strings.catGangajal },
      { id: 'havan', label: strings.catHavan },
      { id: 'diyas', label: strings.catDiyas },
      { id: 'fabrics', label: 'Sacred Fabrics' },
    ];
  }, [storeMode, strings]);

  const catalog = storeMode === 'spiritual_store' ? SPIRITUAL_CATALOG : SAMAGRI_CATALOG;

  const filteredProducts = useMemo(() => {
    let list = [...catalog];

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.subtitle.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q)
      );
    }

    if (selectedCategory !== 'all') {
      list = list.filter((p) => p.category === selectedCategory);
    }

    if (isInStockOnly) {
      list = list.filter((p) => p.inStock);
    }

    if (selectedSort === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (selectedSort === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    } else {
      list.sort((a, b) => b.rating - a.rating);
    }

    return list;
  }, [catalog, searchQuery, selectedCategory, isInStockOnly, selectedSort]);

  const pageTitle =
    initialTitle ||
    (storeMode === 'spiritual_store'
      ? strings.spiritualStoreTitle || 'Spiritual Store'
      : strings.storeTitle);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <View style={[styles.header, { paddingHorizontal: scaleWidth(16), paddingVertical: scaleHeight(8) }]}>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBackPress}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
        </TouchableOpacity>

        <Text numberOfLines={1} style={[styles.headerTitle, { fontSize: scaleFont(17) }]}>
          {pageTitle}
        </Text>

        <View style={styles.rightActions}>
          <NotificationBell />
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={onCartPress}
            style={[styles.cartBtn, { marginLeft: scaleWidth(10) }]}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Ionicons name="cart-outline" size={scaleFont(24)} color="#1C1C1E" />
            {cartCount > 0 && (
              <View style={styles.cartBadge}>
                <Text style={styles.cartBadgeText}>{cartCount}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      {/* Search Input Bar */}
      <View style={[styles.searchBox, { marginHorizontal: scaleWidth(16), marginVertical: scaleHeight(8) }]}>
        <Ionicons name="search" size={scaleFont(18)} color="#8E8E93" style={{ marginRight: scaleWidth(8) }} />
        <TextInput
          value={searchQuery}
          onChangeText={setSearchQuery}
          placeholder={
            storeMode === 'spiritual_store'
              ? strings.searchSpiritualPlaceholder || 'Search rudraksha, bracelets, crystals...'
              : strings.storeSearchPlaceholder
          }
          placeholderTextColor="#A09E9B"
          style={[styles.searchInput, { fontSize: scaleFont(13) }]}
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name="close-circle" size={scaleFont(16)} color="#8E8E93" />
          </TouchableOpacity>
        )}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => setIsVoiceModalVisible(true)}
          style={{ padding: 4, marginLeft: 4 }}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityLabel="Voice Search"
        >
          <Ionicons name="mic" size={scaleFont(18)} color={colors.primary} />
        </TouchableOpacity>
      </View>

      {/* Category Filter Pills (Horizontal Scroll) */}
      <View style={{ marginBottom: scaleHeight(6) }}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[styles.categoryScroll, { paddingHorizontal: scaleWidth(16) }]}
        >
          {categories.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <TouchableOpacity
                key={cat.id}
                activeOpacity={0.8}
                onPress={() => setSelectedCategory(cat.id)}
                style={[
                  styles.catPill,
                  {
                    borderRadius: scaleWidth(18),
                    paddingHorizontal: scaleWidth(12),
                    paddingVertical: scaleHeight(5.5),
                    marginRight: scaleWidth(6),
                  },
                  isSelected && styles.catPillActive,
                ]}
              >
                <Text
                  style={[
                    styles.catPillText,
                    {
                      fontSize: scaleFont(12),
                      color: isSelected ? '#FFFFFF' : '#2C2C2E',
                      fontWeight: isSelected ? '700' : '500',
                    },
                  ]}
                >
                  {cat.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Filter / Sort Quick Bar */}
      <View style={[styles.filterBar, { paddingHorizontal: scaleWidth(16), marginBottom: scaleHeight(8) }]}>
        <View style={styles.filterLeft}>
          {/* In Stock toggle */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setIsInStockOnly(!isInStockOnly)}
            style={[
              styles.quickPill,
              {
                borderRadius: scaleWidth(16),
                paddingHorizontal: scaleWidth(10),
                paddingVertical: scaleHeight(4.5),
                marginRight: scaleWidth(6),
              },
              isInStockOnly && styles.quickPillActive,
            ]}
          >
            <Text
              style={[
                styles.quickPillText,
                {
                  fontSize: scaleFont(11.5),
                  color: isInStockOnly ? '#FFFFFF' : '#2C2C2E',
                  fontWeight: isInStockOnly ? '700' : '500',
                },
              ]}
            >
              {strings.inStock}
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={[styles.itemCountText, { fontSize: scaleFont(11.5) }]}>
          {filteredProducts.length} items
        </Text>
      </View>

      {/* 2-Column Product Grid */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.gridContent,
          {
            paddingHorizontal: scaleWidth(16),
            paddingBottom: scaleHeight(110),
          },
        ]}
      >
        <View style={styles.grid}>
          {filteredProducts.map((prod) => {
            const prodId = prod.id || (prod as any)._id || prod.title;
            const inCart = cartItems.find(
              (c) => (c.product.id || (c.product as any)._id || c.product.title) === prodId
            );
            return (
              <ProductCard
                key={prodId}
                product={prod}
                quantity={inCart ? inCart.quantity : 0}
                isWishlisted={favouriteIds.includes(prodId)}
                onToggleWishlist={onToggleWishlist}
                onAddToCart={onAddToCart}
                onIncrement={onIncrement}
                onDecrement={onDecrement}
                strings={strings}
              />
            );
          })}
        </View>
      </ScrollView>

      {/* Floating View Cart Pill */}
      <FloatingCartBar
        itemCount={cartCount}
        onPress={onCartPress}
        strings={strings}
      />

      {/* Voice Search Interactive Modal */}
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
  container: {
    flex: 1,
    backgroundColor: '#FAFAF7',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAFAF7',
  },
  backBtn: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    fontWeight: '700',
    flex: 1,
    textAlign: 'center',
    marginHorizontal: 8,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartBtn: {
    position: 'relative',
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -2,
    right: -4,
    backgroundColor: '#C62828',
    borderRadius: 8,
    width: 16,
    height: 16,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: '#FAFAF7',
  },
  cartBadgeText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '800',
    fontSize: 9.5,
    lineHeight: 12,
    includeFontPadding: false,
    textAlignVertical: 'center',
    textAlign: 'center',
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
    elevation: 1,
    shadowColor: '#C49774',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
  },
  searchInput: {
    flex: 1,
    fontFamily: typography.sansRegular,
    color: '#1C1C1E',
    paddingVertical: 0,
  },
  categoryScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 4,
  },
  catPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E3DA',
  },
  catPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  catPillText: {
    fontFamily: typography.sansMedium,
  },
  filterBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  filterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  quickPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E3DA',
  },
  quickPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  quickPillText: {
    fontFamily: typography.sansMedium,
  },
  itemCountText: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
  },
  gridContent: {
    paddingTop: 4,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});

