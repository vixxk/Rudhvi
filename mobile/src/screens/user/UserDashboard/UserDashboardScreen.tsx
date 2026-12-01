import React, { useState, useEffect, useMemo } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Header from './components/Header';
import HeroBanner from './components/HeroBanner';
import PromotionalAdsCarousel, { AdBannerItem, DEFAULT_PROMOTIONAL_ADS } from './components/PromotionalAdsCarousel';
import SearchBar from './components/SearchBar';
import QuickAccessGrid, { ServiceItem } from './components/QuickAccessGrid';
import AiAstrologerPromo from './components/AiAstrologerPromo';
import OnlinePujasSection, { PujaItem } from './components/OnlinePujasSection';
import SpiritualProductsSection, { ProductItem } from './components/SpiritualProductsSection';
import BottomNavBar from './components/BottomNavBar';
import SidebarDrawer from './components/SidebarDrawer';
import VoiceSearchModal from './components/VoiceSearchModal';
import GlobalSearchResultsCard, { GlobalSearchResultItem } from './components/GlobalSearchResultsCard';
import { colors } from '../../../theme/colors';
import { useResponsive } from '../../../theme/useResponsive';
import { fetchPublicPujas, fetchProducts, fetchPublicBanners, syncCartApi } from '../../../api/apiClient';
import { useWallet } from '../../../context/WalletContext';
import { useNotifications } from '../../../context/NotificationContext';
import { useAuth } from '../../../context/AuthContext';
import { resolveStoreImage } from '../../../utils/productImageUtils';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UserDashboardScreenProps {
  onNavigateProfile?: () => void;
  onNavigateVerifiedAstrologers?: () => void;
  onNavigateAiAstrologer?: () => void;
  onNavigateAiChat?: () => void;
  onNavigatePalmReading?: () => void;
  onNavigateShop?: (mode?: 'puja_samagri' | 'spiritual_store') => void;
  onNavigatePujaBooking?: (
    step?: 'explore' | 'my_bookings' | 'details' | 'all_pujas' | 'saved_pujas',
    pujaId?: string,
    initialPujaData?: any
  ) => void;
  onNavigateKundli?: () => void;
  onNavigateOldOrders?: () => void;
  onNavigateSavedItems?: () => void;
  onNavigateSavedKundlis?: () => void;
  onNavigateTransactions?: () => void;
  onNavigateRashifal?: () => void;
  onNavigateRecharge?: () => void;
  onNavigateNotifications?: () => void;
  onNavigateSettings?: () => void;
  onNavigateAstrologerLogin?: () => void;
  onNavigateLogin?: () => void;
  onNavigateSignUp?: () => void;
  onSignOut?: () => void;
  currentUser?: any;
  currentLanguage?: string;
  onLanguageChange?: (language: string) => void;
}

export default function UserDashboardScreen({
  onNavigateProfile,
  onNavigateVerifiedAstrologers,
  onNavigateAiAstrologer,
  onNavigateAiChat,
  onNavigatePalmReading,
  onNavigateShop,
  onNavigatePujaBooking,
  onNavigateKundli,
  onNavigateOldOrders,
  onNavigateSavedItems,
  onNavigateSavedKundlis,
  onNavigateTransactions,
  onNavigateRashifal,
  onNavigateRecharge,
  onNavigateNotifications,
  onNavigateSettings,
  onNavigateAstrologerLogin,
  onNavigateLogin,
  onNavigateSignUp,
  onSignOut,
  currentUser,
  currentLanguage = 'English',
  onLanguageChange,
}: UserDashboardScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { horizontalPadding, width } = useResponsive();
  const { balance } = useWallet();
  const { unreadCount } = useNotifications();
  const { user } = useAuth();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [dynamicPujas, setDynamicPujas] = useState<PujaItem[]>([]);
  const [dynamicProducts, setDynamicProducts] = useState<ProductItem[]>([]);

  // Top Promotional Ads Carousel State (empty by default so no ad appears unless created)
  const [adBanners, setAdBanners] = useState<AdBannerItem[]>([]);

  useEffect(() => {
    let isMounted = true;
    async function loadDashboardData() {
      try {
        const [pujaRes, prodRes, bannerRes] = await Promise.all([
          fetchPublicPujas().catch(() => null),
          fetchProducts().catch(() => null),
          fetchPublicBanners().catch(() => null),
        ]);

        if (isMounted && pujaRes?.data && Array.isArray(pujaRes.data) && pujaRes.data.length > 0) {
          // Real data selected by admin (showInFeatured, Featured visibility, or isFeatured)
          const adminFeaturedPujas = pujaRes.data.filter((item: any) =>
            item.publishing?.showInFeatured === true ||
            item.visibility === 'Featured' ||
            item.isFeatured === true
          );
          const sourceList = adminFeaturedPujas.length > 0 ? adminFeaturedPujas : pujaRes.data;

          const mapped: PujaItem[] = sourceList.slice(0, 8).map((item: any, idx: number) => {
            let img: any = require('../../../../assets/puja/maa_tara.jpg');
            const coverUrl = item.cover || (Array.isArray(item.images) && item.images.length > 0 ? item.images[0] : null);
            if (coverUrl && typeof coverUrl === 'string') {
              if (
                coverUrl.startsWith('http://') ||
                coverUrl.startsWith('https://') ||
                coverUrl.startsWith('data:') ||
                coverUrl.startsWith('file://') ||
                coverUrl.startsWith('blob:')
              ) {
                img = { uri: coverUrl };
              } else if (coverUrl.includes('kali')) {
                img = require('../../../../assets/dashboard/maa_kali_puja.jpg');
              } else if (coverUrl.includes('mrityunjaya') || coverUrl.includes('shiva') || coverUrl.includes('archana')) {
                img = require('../../../../assets/dashboard/mahamrityunjaya_puja.jpg');
              } else if (coverUrl.includes('lakshmi') || coverUrl.includes('prosperity')) {
                img = require('../../../../assets/dashboard/lakshmi_puja.jpg');
              } else if (coverUrl.includes('family') || coverUrl.includes('harmony')) {
                img = require('../../../../assets/puja/family_pkg.jpg');
              }
            } else {
              const title = (item.title || '').toLowerCase();
              if (title.includes('tara') || title.includes('special')) {
                img = require('../../../../assets/puja/maa_tara.jpg');
              } else if (title.includes('mrityunjaya') || title.includes('shiva') || title.includes('archana')) {
                img = require('../../../../assets/dashboard/mahamrityunjaya_puja.jpg');
              } else if (title.includes('lakshmi') || title.includes('prosperity')) {
                img = require('../../../../assets/dashboard/lakshmi_puja.jpg');
              } else if (title.includes('family') || title.includes('harmony')) {
                img = require('../../../../assets/puja/family_pkg.jpg');
              } else if (title.includes('kali')) {
                img = require('../../../../assets/dashboard/maa_kali_puja.jpg');
              }
            }
            const minPrice = item.priceTiers?.[0]?.offerPrice || item.startsFrom || 499;
            return {
              id: item.pujaId || item._id || `puja_${idx}`,
              pujaId: item.pujaId || item._id,
              title: item.title,
              subtitle: item.subtitle ? item.subtitle.slice(0, 45) + '...' : 'Sacred Vedic ritual',
              price: `From ₹${minPrice}`,
              image: img,
              rawPuja: item,
            };
          });
          setDynamicPujas(mapped);
        } else if (isMounted) {
          setDynamicPujas([]);
        }

        if (isMounted && prodRes?.data && Array.isArray(prodRes.data) && prodRes.data.length > 0) {
          // Real products selected by admin (bestsellers, ritual essentials, or badge-tagged)
          const adminProds = prodRes.data.filter((p: any) =>
            p.isBestSeller === true ||
            p.isRitualEssential === true ||
            (p.badge && String(p.badge).trim().length > 0)
          );
          const sourceProds = adminProds.length > 0 ? adminProds : prodRes.data;

          const mappedProds: ProductItem[] = sourceProds.slice(0, 10).map((p: any, idx: number) => {
            const resolvedImg = resolveStoreImage(p.imageUrl || p.image, p.title, p.category);
            return {
              id: p._id || p.id || `prod_${idx}`,
              title: p.title,
              price: `₹ ${p.price}`,
              image: resolvedImg,
              rawProduct: p,
            };
          });
          setDynamicProducts(mappedProds);
        } else if (isMounted) {
          setDynamicProducts([]);
        }

        if (isMounted && bannerRes?.data && Array.isArray(bannerRes.data)) {
          const activeOnly: AdBannerItem[] = bannerRes.data.filter((b: any) => b.enabled !== false && Boolean(b.image));
          setAdBanners(activeOnly);
        } else if (isMounted) {
          setAdBanners([]);
        }
      } catch (err) {
        console.warn('Dashboard live data fetch fallback:', err);
      } finally {
        if (isMounted) setIsLoadingDashboard(false);
      }
    }
    loadDashboardData();
    return () => {
      isMounted = false;
    };
  }, []);

  const handleMenuPress = () => {
    setIsSidebarOpen(true);
  };

  const handleNotificationPress = () => {
    if (onNavigateNotifications) {
      onNavigateNotifications();
    }
  };

  const handleWalletPress = () => {
    if (onNavigateRecharge) {
      onNavigateRecharge();
    }
  };

  const handleExplore = () => {
    if (onNavigatePujaBooking) {
      onNavigatePujaBooking();
    }
  };

  const handleBannerPress = (banner: AdBannerItem) => {
    const target = (banner.linksTo || '').toLowerCase();
    if (target.includes('puja') && onNavigatePujaBooking) {
      onNavigatePujaBooking();
    } else if ((target.includes('astrologer') || target.includes('consult')) && onNavigateVerifiedAstrologers) {
      onNavigateVerifiedAstrologers();
    } else if ((target.includes('product') || target.includes('store') || target.includes('samagri')) && onNavigateShop) {
      onNavigateShop(target.includes('spiritual') ? 'spiritual_store' : 'puja_samagri');
    } else if (target.includes('kundli') && onNavigateKundli) {
      onNavigateKundli();
    } else if (target.includes('rashifal') && onNavigateRashifal) {
      onNavigateRashifal();
    } else if ((target.includes('wallet') || target.includes('recharge')) && onNavigateRecharge) {
      onNavigateRecharge();
    } else if (onNavigatePujaBooking) {
      onNavigatePujaBooking();
    }
  };

  const handleServiceSelect = (service: ServiceItem) => {
    const sId = service.id.replace(/-/g, '_');
    if (sId === 'chat_call' && onNavigateVerifiedAstrologers) {
      onNavigateVerifiedAstrologers();
    } else if (sId === 'ai_astrologer') {
      if (onNavigateAiAstrologer) {
        onNavigateAiAstrologer();
      } else if (onNavigateAiChat) {
        onNavigateAiChat();
      }
    } else if (sId === 'kundli' && onNavigateKundli) {
      onNavigateKundli();
    } else if (sId === 'rashifal' && onNavigateRashifal) {
      onNavigateRashifal();
    } else if (sId === 'palm_reading' && onNavigatePalmReading) {
      onNavigatePalmReading();
    } else if (sId === 'online_puja' && onNavigatePujaBooking) {
      onNavigatePujaBooking();
    } else if (sId === 'puja_samagri' && onNavigateShop) {
      onNavigateShop('puja_samagri');
    } else if (sId === 'spiritual_products' && onNavigateShop) {
      onNavigateShop('spiritual_store');
    }
  };

  const handleAiChat = () => {
    if (onNavigateAiAstrologer) {
      onNavigateAiAstrologer();
    } else if (onNavigateAiChat) {
      onNavigateAiChat();
    }
  };

  const handleBookPuja = (puja: PujaItem) => {
    const targetId = puja.pujaId || puja.rawPuja?.pujaId || puja.rawPuja?._id || puja.id;
    if (onNavigatePujaBooking) {
      onNavigatePujaBooking('details', targetId, puja.rawPuja);
    }
  };

  const handleAddToCartFromDashboard = async (product: ProductItem) => {
    try {
      const prodToCart = product.rawProduct || {
        id: product.id,
        _id: product.id,
        title: product.title,
        price: parseInt(product.price.replace(/[^\d]/g, ''), 10) || 499,
        category: 'spiritual_store',
        inStock: true,
        imageUrl: '',
      };

      const cartKey = `@rudhvi_shop_cart_${user?.userId || 'default_user'}`;
      const existingStr = await AsyncStorage.getItem(cartKey);
      let currentCart: any[] = existingStr ? JSON.parse(existingStr) : [];
      const prodId = prodToCart.id || prodToCart._id || prodToCart.title;
      const existingIdx = currentCart.findIndex(
        (ci) => (ci.product?.id || ci.product?._id || ci.product?.title) === prodId
      );

      if (existingIdx > -1) {
        currentCart[existingIdx] = {
          ...currentCart[existingIdx],
          quantity: (currentCart[existingIdx].quantity || 1) + 1,
        };
      } else {
        currentCart.push({ product: prodToCart, quantity: 1 });
      }

      await AsyncStorage.setItem(cartKey, JSON.stringify(currentCart));

      const categoryMode =
        prodToCart.category === 'samagri' ||
        prodToCart.category === 'puja_kits' ||
        prodToCart.category === 'diyas' ||
        prodToCart.category === 'gangajal'
          ? 'puja_samagri'
          : 'spiritual_store';

      try {
        await syncCartApi({
          userId: user?.userId || 'default_user',
          customerName: user?.fullName || (user as any)?.name || 'Devotee Customer',
          customerPhone: user?.mobileNumber || '',
          customerEmail: user?.email || '',
          storeMode: categoryMode,
          items: currentCart.map((ci: any) => ({
            productId: ci.product?.id || ci.product?._id || ci.product?.title || 'prod_item',
            title: ci.product?.title || 'Sacred Item',
            price: Number(ci.product?.price) || 0,
            quantity: Number(ci.quantity) || 1,
            imageUrl: typeof ci.product?.imageUrl === 'string' ? ci.product.imageUrl : '',
            category: ci.product?.category || categoryMode,
          })),
        });
      } catch {}
      if (onNavigateShop) {
        onNavigateShop(categoryMode);
      }
    } catch (err) {
      console.warn('Failed to add to cart from dashboard:', err);
      if (onNavigateShop) onNavigateShop('spiritual_store');
    }
  };

  const handleSelectProduct = (product: ProductItem) => {
    if (onNavigateShop) {
      onNavigateShop('spiritual_store');
    }
  };

  const handleViewAllPujas = () => {
    if (onNavigatePujaBooking) {
      onNavigatePujaBooking('all_pujas');
    }
  };

  const handleViewAllProducts = () => {
    if (onNavigateShop) {
      onNavigateShop('spiritual_store');
    }
  };

  // Comprehensive Global Search Catalog
  const allGlobalItems: GlobalSearchResultItem[] = useMemo(() => {
    const list: GlobalSearchResultItem[] = [];

    // 1. Pujas
    if (dynamicPujas && dynamicPujas.length > 0) {
      dynamicPujas.forEach((p) => {
        list.push({
          id: `puja_${p.id}`,
          type: 'puja',
          title: p.title,
          subtitle: `${p.price} • Consecrated Temple Puja`,
          iconName: 'flame',
          badgeLabel: 'PUJA',
          badgeBg: '#FFF1F2',
          badgeColor: '#9E1B22',
          onSelect: () => {
            setSearchQuery('');
            if (onNavigatePujaBooking) onNavigatePujaBooking();
          },
        });
      });
    } else {
      [
        { title: 'Maa Tara Special Puja', price: '₹1100' },
        { title: 'Mahamrityunjaya Puja', price: '₹1250' },
        { title: 'Lakshmi Kubera Puja', price: '₹999' },
        { title: 'Kaal Sarp Dosh Nivaran', price: '₹2100' },
        { title: 'Navgraha Shanti Archana', price: '₹1500' },
      ].forEach((p, idx) => {
        list.push({
          id: `seed_puja_${idx}`,
          type: 'puja',
          title: p.title,
          subtitle: `${p.price} • Consecrated Temple Puja`,
          iconName: 'flame',
          badgeLabel: 'PUJA',
          badgeBg: '#FFF1F2',
          badgeColor: '#9E1B22',
          onSelect: () => {
            setSearchQuery('');
            if (onNavigatePujaBooking) onNavigatePujaBooking();
          },
        });
      });
    }

    // 2. Astrologers
    [
      { name: 'Acharya Somesh', role: 'Vedic Astrology • 15 yrs exp', target: 'verified' },
      { name: 'Dr. Raghav', role: 'Numerology & Career • 12 yrs exp', target: 'verified' },
      { name: 'Pandit Arjun', role: 'Kundli & Prashna • 18 yrs exp', target: 'verified' },
      { name: 'Guru Nandita', role: 'Tarot & Marriage • 9 yrs exp', target: 'verified' },
      { name: 'Arya Sharma', role: 'Vedic & Horoscope • 8 yrs exp', target: 'verified' },
      { name: 'AI Astrologer (Rishi Vedant)', role: 'Instant 24/7 Vedic AI Guidance', target: 'ai' },
    ].forEach((a, idx) => {
      list.push({
        id: `astro_${idx}`,
        type: 'astrologer',
        title: a.name,
        subtitle: a.role,
        iconName: a.target === 'ai' ? 'sparkles' : 'people',
        badgeLabel: a.target === 'ai' ? 'AI ASTROLOGER' : 'VERIFIED ASTROLOGER',
        badgeBg: a.target === 'ai' ? '#FFF8E7' : '#EFF6FF',
        badgeColor: a.target === 'ai' ? '#D99426' : '#1D4ED8',
        onSelect: () => {
          setSearchQuery('');
          if (a.target === 'ai') {
            if (onNavigateAiAstrologer) onNavigateAiAstrologer();
            else if (onNavigateAiChat) onNavigateAiChat();
          } else {
            if (onNavigateVerifiedAstrologers) onNavigateVerifiedAstrologers();
          }
        },
      });
    });

    // 3. Spiritual Store Products
    if (dynamicProducts && dynamicProducts.length > 0) {
      dynamicProducts.forEach((pr) => {
        list.push({
          id: `prod_${pr.id}`,
          type: 'product',
          title: pr.title,
          subtitle: `${pr.price} • Energized Spiritual Product`,
          iconName: 'cube-outline',
          badgeLabel: 'STORE',
          badgeBg: '#F0FDF4',
          badgeColor: '#16A34A',
          onSelect: () => {
            setSearchQuery('');
            if (onNavigateShop) onNavigateShop('spiritual_store');
          },
        });
      });
    } else {
      [
        { title: 'Brass Puja Thali Set', price: '₹ 899' },
        { title: 'Pure Black Tourmaline Bracelet', price: '₹ 499' },
        { title: '7 Chakra Crystal Healing Mala', price: '₹ 699' },
        { title: 'Certified 5 Mukhi Rudraksha', price: '₹ 549' },
        { title: 'Gangajal Holy Consecrated Water', price: '₹ 199' },
        { title: 'Pure Organic Havan Samagri', price: '₹ 349' },
      ].forEach((pr, idx) => {
        list.push({
          id: `seed_prod_${idx}`,
          type: 'product',
          title: pr.title,
          subtitle: `${pr.price} • Energized Spiritual Product`,
          iconName: 'cube-outline',
          badgeLabel: 'STORE',
          badgeBg: '#F0FDF4',
          badgeColor: '#16A34A',
          onSelect: () => {
            setSearchQuery('');
            if (onNavigateShop) onNavigateShop('spiritual_store');
          },
        });
      });
    }

    // 4. Services & Features
    [
      {
        title: 'Janam Kundli & Birth Horoscope',
        subtitle: 'Vedic chart calculation & dosha analysis',
        iconName: 'planet-outline' as const,
        badgeLabel: 'KUNDLI',
        action: () => {
          setSearchQuery('');
          if (onNavigateKundli) onNavigateKundli();
        },
      },
      {
        title: 'Daily Rashifal (Horoscope)',
        subtitle: 'Daily guidance for all 12 rashis',
        iconName: 'sunny-outline' as const,
        badgeLabel: 'RASHIFAL',
        action: () => {
          setSearchQuery('');
          if (onNavigateRashifal) onNavigateRashifal();
        },
      },
      {
        title: 'Palm Reading & Hastrekha',
        subtitle: 'Sacred hand scan & line reading',
        iconName: 'hand-left-outline' as const,
        badgeLabel: 'PALMISTRY',
        action: () => {
          setSearchQuery('');
          if (onNavigatePalmReading) onNavigatePalmReading();
        },
      },
      {
        title: 'Wallet Recharge & Balance',
        subtitle: `Current balance: ₹${balance} • Add credits`,
        iconName: 'wallet-outline' as const,
        badgeLabel: 'WALLET',
        action: () => {
          setSearchQuery('');
          if (onNavigateRecharge) onNavigateRecharge();
        },
      },
      {
        title: 'Devotee Notifications',
        subtitle: `${unreadCount} unread • Puja alerts & reminders`,
        iconName: 'notifications-outline' as const,
        badgeLabel: 'UPDATES',
        action: () => {
          setSearchQuery('');
          if (onNavigateNotifications) onNavigateNotifications();
        },
      },
    ].forEach((s, idx) => {
      list.push({
        id: `svc_${idx}`,
        type: 'service',
        title: s.title,
        subtitle: s.subtitle,
        iconName: s.iconName,
        badgeLabel: s.badgeLabel,
        badgeBg: '#F3E8FF',
        badgeColor: '#7E22CE',
        onSelect: s.action,
      });
    });

    return list;
  }, [
    dynamicPujas,
    dynamicProducts,
    balance,
    unreadCount,
    onNavigatePujaBooking,
    onNavigateVerifiedAstrologers,
    onNavigateAiAstrologer,
    onNavigateAiChat,
    onNavigateShop,
    onNavigateKundli,
    onNavigateRashifal,
    onNavigatePalmReading,
    onNavigateRecharge,
    onNavigateNotifications,
  ]);

  // Real-time Global Filtering
  const filteredGlobalResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    return allGlobalItems.filter((item) => {
      return (
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.badgeLabel.toLowerCase().includes(q) ||
        item.type.toLowerCase().includes(q)
      );
    });
  }, [searchQuery, allGlobalItems]);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      <View style={[styles.screenContainer, { maxWidth: width }]}>
        <Header
          onMenuPress={handleMenuPress}
          onNotificationPress={handleNotificationPress}
          onWalletPress={handleWalletPress}
          walletBalance={balance}
          unreadCount={unreadCount}
        />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[
            styles.scrollContent,
            { paddingHorizontal: horizontalPadding },
          ]}
        >
          {/* Top Promotional Ads Carousel (Above the Hero Section - only if ads exist) */}
          {adBanners.length > 0 && (
            <PromotionalAdsCarousel
              banners={adBanners}
              onBannerPress={handleBannerPress}
              onExplorePress={handleExplore}
            />
          )}

          {/* Hero Section (Below the Ads Carousel) */}
          <HeroBanner onExplorePress={handleExplore} />

          {/* Interactive Global Search Bar */}
          <SearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            onClear={() => setSearchQuery('')}
            onSearchPress={() => {}}
            onMicPress={() => setIsVoiceModalVisible(true)}
          />

          {/* Real-time Global Search Results (Active when query is entered) */}
          {searchQuery.trim().length > 0 && (
            <GlobalSearchResultsCard
              query={searchQuery.trim()}
              results={filteredGlobalResults}
              onClear={() => setSearchQuery('')}
              onSuggestionTap={(sug) => setSearchQuery(sug)}
            />
          )}

          <QuickAccessGrid onSelectService={handleServiceSelect} />

          <AiAstrologerPromo onChatPress={handleAiChat} />

          <OnlinePujasSection
            pujas={dynamicPujas}
            isLoading={isLoadingDashboard}
            onViewAllPress={handleViewAllPujas}
            onBookPuja={handleBookPuja}
            currentLanguage={currentLanguage}
          />

          <SpiritualProductsSection
            products={dynamicProducts}
            isLoading={isLoadingDashboard}
            onViewAllPress={handleViewAllProducts}
            onSelectProduct={handleSelectProduct}
            onAddToCart={handleAddToCartFromDashboard}
          />
        </ScrollView>

        <BottomNavBar
          activeTab={activeTab}
          onTabPress={(tab) => {
            setActiveTab(tab);
            if (tab === 'astrologer' && onNavigateVerifiedAstrologers) {
              onNavigateVerifiedAstrologers();
            } else if (tab === 'puja' && onNavigatePujaBooking) {
              onNavigatePujaBooking();
            } else if (tab === 'shop' && onNavigateShop) {
              onNavigateShop();
            } else if (tab === 'profile' && onNavigateProfile) {
              onNavigateProfile();
            }
          }}
          bottomInset={insets.bottom}
        />
      </View>

      {/* Voice Search Interactive Modal with complete STT & auto-search */}
      <VoiceSearchModal
        visible={isVoiceModalVisible}
        onClose={() => setIsVoiceModalVisible(false)}
        onSelectQuery={(q) => setSearchQuery(q)}
        currentLanguage={currentLanguage}
      />

      {/* Side Bar Menu Drawer */}
      <SidebarDrawer
        visible={isSidebarOpen}
        onClose={() => setIsSidebarOpen(false)}
        onNavigateProfile={onNavigateProfile}
        onNavigateSettings={onNavigateSettings}
        onNavigatePujaBooking={onNavigatePujaBooking}
        onNavigateVerifiedAstrologers={onNavigateVerifiedAstrologers}
        onNavigateAiAstrologer={onNavigateAiAstrologer}
        onNavigateShop={onNavigateShop}
        onNavigatePalmReading={onNavigatePalmReading}
        onNavigateRashifal={onNavigateRashifal}
        onNavigateKundli={onNavigateKundli}
        onNavigateOldOrders={onNavigateOldOrders}
        onNavigateSavedItems={onNavigateSavedItems}
        onNavigateSavedKundlis={onNavigateSavedKundlis}
        onNavigateTransactions={onNavigateTransactions}
        onNavigateRecharge={onNavigateRecharge}
        onNavigateNotifications={onNavigateNotifications}
        onNavigateAstrologerLogin={onNavigateAstrologerLogin}
        onNavigateLogin={onNavigateLogin}
        onNavigateSignUp={onNavigateSignUp}
        onSignOut={onSignOut}
        currentUser={currentUser}
        currentLanguage={currentLanguage}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  screenContainer: {
    flex: 1,
    width: '100%',
  },
  scrollContent: {
    paddingTop: 8,
    paddingBottom: 20,
  },
});
