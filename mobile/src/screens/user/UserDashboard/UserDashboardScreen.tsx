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
import { fetchPublicPujas, fetchProducts, fetchPublicBanners } from '../../../api/apiClient';
import { useWallet } from '../../../context/WalletContext';
import { useNotifications } from '../../../context/NotificationContext';

interface UserDashboardScreenProps {
  onNavigateProfile?: () => void;
  onNavigateVerifiedAstrologers?: () => void;
  onNavigateAiAstrologer?: () => void;
  onNavigateAiChat?: () => void;
  onNavigatePalmReading?: () => void;
  onNavigateShop?: (mode?: 'puja_samagri' | 'spiritual_store') => void;
  onNavigatePujaBooking?: () => void;
  onNavigateKundli?: () => void;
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

  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState('home');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState(true);
  const [dynamicPujas, setDynamicPujas] = useState<PujaItem[]>([]);
  const [dynamicProducts, setDynamicProducts] = useState<ProductItem[]>([]);

  // Unified Hero Banner State (No flicker, consistent single text)
  const [heroBannerData, setHeroBannerData] = useState<any>({
    headline: 'Experience the sacred from home',
    tag: 'RUDHVI • FEATURED',
    cta: 'Explore Now',
  });

  useEffect(() => {
    let isMounted = true;
    async function loadDashboardData() {
      try {
        const [pujaRes, prodRes, bannerRes] = await Promise.all([
          fetchPublicPujas().catch(() => null),
          fetchProducts().catch(() => null),
          fetchPublicBanners('Homepage Hero').catch(() => null),
        ]);

        if (isMounted && pujaRes?.data && Array.isArray(pujaRes.data) && pujaRes.data.length > 0) {
          const mapped: PujaItem[] = pujaRes.data.slice(0, 6).map((item: any, idx: number) => {
            let img = require('../../../../assets/dashboard/maa_kali_puja.jpg');
            const title = (item.title || '').toLowerCase();
            if (title.includes('tara') || title.includes('special')) {
              img = require('../../../../assets/puja/maa_tara.jpg');
            } else if (title.includes('mrityunjaya') || title.includes('shiva') || title.includes('archana')) {
              img = require('../../../../assets/dashboard/mahamrityunjaya_puja.jpg');
            } else if (title.includes('lakshmi') || title.includes('prosperity')) {
              img = require('../../../../assets/dashboard/lakshmi_puja.jpg');
            } else if (title.includes('family') || title.includes('harmony')) {
              img = require('../../../../assets/puja/family_pkg.jpg');
            }
            const minPrice = item.priceTiers?.[0]?.offerPrice || item.startsFrom || 499;
            return {
              id: item.pujaId || item._id || `puja_${idx}`,
              title: item.title,
              subtitle: item.subtitle ? item.subtitle.slice(0, 45) + '...' : 'Sacred Vedic ritual',
              price: `From ₹${minPrice}`,
              image: img,
            };
          });
          setDynamicPujas(mapped);
        }

        if (isMounted && prodRes?.data && Array.isArray(prodRes.data) && prodRes.data.length > 0) {
          const mappedProds: ProductItem[] = prodRes.data.slice(0, 8).map((p: any, idx: number) => {
            let img = require('../../../../assets/shop/brass_thali.jpg');
            const title = (p.title || '').toLowerCase();
            const cat = (p.category || '').toLowerCase();
            if (title.includes('rudraksha') || cat.includes('rudraksha')) {
              img = require('../../../../assets/shop/rudraksha_mala.jpg');
            } else if (title.includes('bracelet') || cat.includes('bracelets')) {
              img = require('../../../../assets/shop/chakra_bracelet.jpg');
            } else if (title.includes('diya')) {
              img = require('../../../../assets/shop/brass_diya.jpg');
            } else if (title.includes('gangajal')) {
              img = require('../../../../assets/shop/gangajal.jpg');
            } else if (title.includes('havan')) {
              img = require('../../../../assets/shop/havan_samagri.jpg');
            } else if (title.includes('kumkum') || title.includes('samagri') || cat.includes('samagri')) {
              img = require('../../../../assets/shop/samagri.jpg');
            } else if (title.includes('crystal') || cat.includes('crystals')) {
              img = require('../../../../assets/shop/crystals.jpg');
            } else if (title.includes('gemstone') || cat.includes('gemstones')) {
              img = require('../../../../assets/shop/gemstones.jpg');
            }
            return {
              id: p._id || `prod_${idx}`,
              title: p.title,
              price: `₹ ${p.price}`,
              image: img,
            };
          });
          setDynamicProducts(mappedProds);
        }

        if (isMounted && bannerRes?.data && Array.isArray(bannerRes.data) && bannerRes.data.length > 0) {
          const b = bannerRes.data[0];
          setHeroBannerData({
            headline: b.headline || 'Experience the sacred from home',
            tag: b.tag || 'RUDHVI • FEATURED',
            cta: b.cta ? b.cta.replace(/[→\->>]+$/, '').trim() : 'Explore Now',
          });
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
    if (onNavigatePujaBooking) {
      onNavigatePujaBooking();
    }
  };

  const handleSelectProduct = (product: ProductItem) => {
    if (onNavigateShop) {
      onNavigateShop('spiritual_store');
    }
  };

  const handleViewAllPujas = () => {
    if (onNavigatePujaBooking) {
      onNavigatePujaBooking();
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
          {/* Hero Banner (Unified, No flicker, exactly 1 arrow) */}
          <HeroBanner banner={heroBannerData} onExplorePress={handleExplore} />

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
          />

          <SpiritualProductsSection
            products={dynamicProducts}
            isLoading={isLoadingDashboard}
            onViewAllPress={handleViewAllProducts}
            onSelectProduct={handleSelectProduct}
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

      {/* Voice Search Interactive Modal */}
      <VoiceSearchModal
        visible={isVoiceModalVisible}
        onClose={() => setIsVoiceModalVisible(false)}
        onSelectQuery={(q) => setSearchQuery(q)}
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
