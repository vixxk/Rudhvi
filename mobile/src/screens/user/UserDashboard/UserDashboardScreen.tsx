import React, { useState, useEffect, useMemo, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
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
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import {
  fetchPublicPujas,
  fetchProducts,
  fetchPublicBanners,
  fetchAstrologers,
  syncCartApi,
} from '../../../api/apiClient';
import { useWallet } from '../../../context/WalletContext';
import { useNotifications } from '../../../context/NotificationContext';
import { useAuth } from '../../../context/AuthContext';
import { resolveStoreImage } from '../../../utils/productImageUtils';
import { getRevisionTranslation } from '../../../i18n/revisionTranslations';
import { resolvePujaImageSource } from '../PujaBooking/components/PujaDetailsView';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface UserDashboardScreenProps {
  onNavigateProfile?: () => void;
  onNavigateVerifiedAstrologers?: (focusedAstrologer?: any) => void;
  onNavigateAiAstrologer?: (focusedAstrologer?: any) => void;
  onNavigateAiChat?: () => void;
  onNavigatePalmReading?: () => void;
  onNavigateShop?: (mode?: 'all' | 'puja_samagri' | 'spiritual_store', initialProduct?: any) => void;
  onNavigatePujaBooking?: (
    step?: 'explore' | 'my_bookings' | 'details' | 'all_pujas' | 'saved_pujas',
    pujaId?: string,
    initialPujaData?: any
  ) => void;
  onNavigateChadhava?: (
    step?: 'explore' | 'my_bookings' | 'details' | 'all_pujas' | 'saved_pujas',
    chadhavaId?: string,
    initialData?: any
  ) => void;
  onNavigateSubscriptions?: () => void;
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
  onNavigateChadhava,
  onNavigateSubscriptions,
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
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [dynamicPujas, setDynamicPujas] = useState<PujaItem[]>([]);
  const [allSearchPujas, setAllSearchPujas] = useState<PujaItem[]>([]);
  const [dynamicChadhavas, setDynamicChadhavas] = useState<PujaItem[]>([]);
  const [allSearchChadhavas, setAllSearchChadhavas] = useState<PujaItem[]>([]);
  const [dynamicProducts, setDynamicProducts] = useState<ProductItem[]>([]);
  const [allSearchProducts, setAllSearchProducts] = useState<ProductItem[]>([]);
  const [dynamicAstrologers, setDynamicAstrologers] = useState<any[]>([]);
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  // Top Promotional Ads Carousel State (empty by default so no ad appears unless created)
  const [adBanners, setAdBanners] = useState<AdBannerItem[]>([]);

  const mapOfferingToCardItem = useCallback((item: any, idx: number, prefix: string): PujaItem => {
    const coverUrl = item.cover || (Array.isArray(item.images) && item.images.length > 0 ? item.images[0] : null);
    const img: any = resolvePujaImageSource(coverUrl);
    const minPrice = Number(item.startsFrom ?? item.priceTiers?.[0]?.offerPrice ?? 0);
    const rawDesc = item.shortDescription || item.subtitle || '';
    return {
      id: item.pujaId || item._id || `${prefix}_${idx}`,
      pujaId: item.pujaId || item._id,
      title: item.title || '',
      subtitle: rawDesc ? (rawDesc.length > 45 ? rawDesc.slice(0, 45) + '...' : rawDesc) : '',
      price: minPrice > 0 ? `₹${minPrice}` : '',
      image: img,
      rawPuja: item,
    };
  }, []);

  const loadDashboardData = useCallback(async (isPull = false) => {
    try {
      if (isPull) setIsRefreshing(true);
      const [pujaRes, chadhavaRes, prodRes, bannerRes, astroRes] = await Promise.all([
        fetchPublicPujas({ moduleType: 'puja' }).catch(() => null),
        fetchPublicPujas({ moduleType: 'chadhava' }).catch(() => null),
        fetchProducts().catch(() => null),
        fetchPublicBanners().catch(() => null),
        fetchAstrologers().catch(() => null),
      ]);

      const pujaRows = Array.isArray(pujaRes?.data) ? pujaRes.data : [];
      const mappedAllPujas = pujaRows.map((item: any, idx: number) =>
        mapOfferingToCardItem(item, idx, 'puja')
      );
      setAllSearchPujas(mappedAllPujas);
      const featuredPujas = pujaRows.filter(
        (item: any) =>
          item.featuredOnHome === true ||
          item.publishing?.showInFeatured === true ||
          item.visibility === 'Featured'
      );
      setDynamicPujas(
        (featuredPujas.length > 0 ? featuredPujas : pujaRows)
          .slice(0, 8)
          .map((item: any, idx: number) => mapOfferingToCardItem(item, idx, 'puja'))
      );

      const chadhavaRows = Array.isArray(chadhavaRes?.data) ? chadhavaRes.data : [];
      const mappedAllChadhavas = chadhavaRows.map((item: any, idx: number) =>
        mapOfferingToCardItem(item, idx, 'chadhava')
      );
      setAllSearchChadhavas(mappedAllChadhavas);
      const featuredChadhavas = chadhavaRows.filter(
        (item: any) =>
          item.featuredOnHome === true ||
          item.publishing?.showInFeatured === true ||
          item.visibility === 'Featured'
      );
      const displayChadhavas = featuredChadhavas.length > 0 ? featuredChadhavas : chadhavaRows;
      setDynamicChadhavas(
        displayChadhavas.slice(0, 8).map((item: any, idx: number) => mapOfferingToCardItem(item, idx, 'chadhava'))
      );

      if (prodRes?.data && Array.isArray(prodRes.data) && prodRes.data.length > 0) {
        const allMappedProds: ProductItem[] = prodRes.data.map((p: any, idx: number) => ({
          id: p._id || p.id || `prod_${idx}`,
          title: p.title,
          price: `₹ ${p.price}`,
          image: resolveStoreImage(p.imageUrl || p.image, p.title, p.category),
          rawProduct: p,
        }));
        setAllSearchProducts(allMappedProds);

        const adminProds = prodRes.data.filter(
          (p: any) =>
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
      } else {
        setDynamicProducts([]);
        setAllSearchProducts([]);
      }

      if (bannerRes?.data && Array.isArray(bannerRes.data)) {
        setAdBanners(bannerRes.data.filter((b: any) => b.enabled !== false && Boolean(b.image)));
      } else {
        setAdBanners([]);
      }

      if (astroRes?.data && Array.isArray(astroRes.data)) {
        setDynamicAstrologers(astroRes.data);
      } else {
        setDynamicAstrologers([]);
      }
    } catch (err) {
      console.warn('Dashboard live data fetch fallback:', err);
    } finally {
      setIsLoadingDashboard(false);
      setIsRefreshing(false);
    }
  }, [mapOfferingToCardItem]);

  useEffect(() => {
    loadDashboardData(false);
  }, [loadDashboardData]);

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
    if (target.includes('chadhava') && onNavigateChadhava) {
      onNavigateChadhava('explore');
    } else if (target.includes('puja') && !target.includes('samagri') && onNavigatePujaBooking) {
      onNavigatePujaBooking();
    } else if ((target.includes('astrologer') || target.includes('consult')) && onNavigateVerifiedAstrologers) {
      onNavigateVerifiedAstrologers();
    } else if ((target.includes('product') || target.includes('store') || target.includes('samagri') || target.includes('spiritual')) && onNavigateShop) {
      const targetMode =
        target.includes('spiritual') && !target.includes('samagri')
          ? 'spiritual_store'
          : target.includes('samagri') && !target.includes('spiritual')
          ? 'puja_samagri'
          : 'all';
      onNavigateShop(targetMode);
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
    } else if (sId === 'chadhava' && onNavigateChadhava) {
      onNavigateChadhava('explore');
    } else if (
      (sId === 'sacred_store' || sId === 'puja_samagri' || sId === 'spiritual_products') &&
      onNavigateShop
    ) {
      onNavigateShop(
        sId === 'spiritual_products'
          ? 'spiritual_store'
          : sId === 'puja_samagri'
          ? 'puja_samagri'
          : 'all'
      );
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
        price: parseInt(product.price.replace(/[^\d]/g, ''), 10) || 0,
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
            title: ci.product?.title || '',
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
      const raw = (product as any).rawProduct || {
        id: product.id,
        title: product.title,
        price: Number(String(product.price || '0').replace(/[^\d.]/g, '')) || 0,
        imageUrl: product.image,
        category: 'spiritual_items',
        inStock: true,
        rating: 0,
        reviewCount: 0,
      };
      onNavigateShop('spiritual_store', raw);
    }
  };

  const handleViewAllPujas = () => {
    if (onNavigatePujaBooking) {
      onNavigatePujaBooking('all_pujas');
    }
  };

  const handleViewAllProducts = () => {
    if (onNavigateShop) {
      onNavigateShop('all');
    }
  };

  // Comprehensive Global Search Catalog
  const allGlobalItems: GlobalSearchResultItem[] = useMemo(() => {
    const list: GlobalSearchResultItem[] = [];
    const pujaSource = allSearchPujas.length > 0 ? allSearchPujas : dynamicPujas;
    const chadhavaSource = allSearchChadhavas.length > 0 ? allSearchChadhavas : dynamicChadhavas;
    const productSource = allSearchProducts.length > 0 ? allSearchProducts : dynamicProducts;

    // 1. Pujas (opens directly into selected Puja Details View)
    if (pujaSource.length > 0) {
      pujaSource.forEach((p) => {
        list.push({
          id: `puja_${p.id}`,
          type: 'puja',
          title: p.title,
          subtitle: p.price ? `${p.price}${p.subtitle ? ` • ${p.subtitle}` : ''}` : p.subtitle,
          keywords: [
            'puja',
            'pooja',
            revStrings.searchChipPuja,
            p.rawPuja?.category,
            p.rawPuja?.templeName,
            p.rawPuja?.templeDeity,
            p.rawPuja?.location,
          ]
            .filter(Boolean)
            .join(' '),
          iconName: 'flame',
          badgeLabel: revStrings.searchBadgePuja,
          badgeBg: '#FFF1F2',
          badgeColor: '#9E1B22',
          onSelect: () => {
            setSearchQuery('');
            if (onNavigatePujaBooking) {
              const targetId = p.pujaId || p.rawPuja?.pujaId || p.rawPuja?._id || p.id;
              onNavigatePujaBooking('details', targetId, p.rawPuja);
            }
          },
        });
      });
    }

    // 1b. Chadhavas (opens directly into selected Chadhava Details View)
    if (chadhavaSource.length > 0) {
      chadhavaSource.forEach((c) => {
        list.push({
          id: `chadhava_${c.id}`,
          type: 'puja',
          title: c.title,
          subtitle: c.price ? `${c.price} • ${revStrings.chadhavaTitle}` : revStrings.chadhavaTitle,
          keywords: [
            'chadhava',
            'seva',
            'puja',
            revStrings.chadhavaTitle,
            revStrings.quickChadhavaTitle,
            c.rawPuja?.category,
            c.rawPuja?.templeName,
            c.rawPuja?.location,
          ]
            .filter(Boolean)
            .join(' '),
          iconName: 'flower',
          badgeLabel: revStrings.searchBadgeChadhava,
          badgeBg: '#FEF3C7',
          badgeColor: '#B45309',
          onSelect: () => {
            setSearchQuery('');
            if (onNavigateChadhava) {
              const targetId = c.pujaId || c.rawPuja?.pujaId || c.rawPuja?._id || c.id;
              onNavigateChadhava('details', targetId, c.rawPuja);
            }
          },
        });
      });
    }

    // 2. Astrologers (opens Astrologer screen scrolled & focused on the selected astrologer)
    if (dynamicAstrologers && dynamicAstrologers.length > 0) {
      dynamicAstrologers.forEach((a: any, idx: number) => {
        const isAi = Boolean(a.isAi || a.type === 'ai');
        const skillsText = Array.isArray(a.skills) ? a.skills.slice(0, 2).join(', ') : '';
        const expText = a.experienceYears ? `${a.experienceYears} yrs` : '';
        list.push({
          id: `astro_${a._id || a.id || idx}`,
          type: 'astrologer',
          title: a.name || '',
          subtitle: [skillsText, expText].filter(Boolean).join(' • '),
          keywords: [
            'astrology',
            'astrologer',
            'jyotish',
            'pandit',
            'acharya',
            revStrings.searchChipAstrology,
            ...(Array.isArray(a.skills) ? a.skills : []),
            ...(Array.isArray(a.languages) ? a.languages : []),
          ]
            .filter(Boolean)
            .join(' '),
          iconName: isAi ? 'sparkles' : 'people',
          badgeLabel: isAi ? revStrings.searchBadgeAiAstrologer : revStrings.searchBadgeVerifiedAstrologer,
          badgeBg: isAi ? '#FFF8E7' : '#EFF6FF',
          badgeColor: isAi ? '#D99426' : '#1D4ED8',
          onSelect: () => {
            setSearchQuery('');
            if (isAi) {
              if (onNavigateAiAstrologer) onNavigateAiAstrologer(a);
              else if (onNavigateAiChat) onNavigateAiChat();
            } else if (onNavigateVerifiedAstrologers) {
              onNavigateVerifiedAstrologers(a);
            }
          },
        });
      });
    }

    // 3. Spiritual Store Products (opens directly onto selected Product Details View)
    if (productSource.length > 0) {
      productSource.forEach((pr) => {
        list.push({
          id: `prod_${pr.id}`,
          type: 'product',
          title: pr.title,
          subtitle: `${pr.price} • ${revStrings.unifiedStoreTitle}`,
          keywords: [
            'store',
            'shop',
            'samagri',
            'product',
            'spiritual',
            revStrings.searchChipStore,
            revStrings.unifiedStoreTitle,
            pr.rawProduct?.category,
            pr.rawProduct?.badge,
          ]
            .filter(Boolean)
            .join(' '),
          iconName: 'cube-outline',
          badgeLabel: revStrings.searchBadgeStore,
          badgeBg: '#F0FDF4',
          badgeColor: '#16A34A',
          onSelect: () => {
            setSearchQuery('');
            if (onNavigateShop) {
              const targetProd = pr.rawProduct || {
                id: pr.id,
                title: pr.title,
                price: Number(String(pr.price || '0').replace(/[^\d.]/g, '')) || 0,
                imageUrl: pr.image,
                category: 'spiritual_items',
                inStock: true,
                rating: 0,
                reviewCount: 0,
              };
              onNavigateShop('all', targetProd);
            }
          },
        });
      });
    }

    // 4. Services & Features
    [
      {
        title: 'Janam Kundli & Birth Horoscope',
        subtitle: 'Vedic chart calculation & dosha analysis',
        keywords: `kundli horoscope birth chart jyotish astrology ${revStrings.searchChipKundli} ${revStrings.searchChipAstrology}`,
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
        keywords: `rashifal horoscope rashi zodiac astrology ${revStrings.searchChipAstrology}`,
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
        keywords: `palm reading hastrekha palmistry astrology ${revStrings.searchChipAstrology}`,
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
        keywords: 'wallet recharge balance money',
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
        keywords: 'notifications alerts updates reminders',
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
        keywords: s.keywords,
        iconName: s.iconName,
        badgeLabel: s.badgeLabel,
        badgeBg: '#F3E8FF',
        badgeColor: '#7E22CE',
        onSelect: s.action,
      });
    });

    return list;
  }, [
    allSearchPujas,
    allSearchChadhavas,
    allSearchProducts,
    dynamicPujas,
    dynamicChadhavas,
    dynamicAstrologers,
    dynamicProducts,
    balance,
    unreadCount,
    revStrings,
    onNavigatePujaBooking,
    onNavigateChadhava,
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
        item.type.toLowerCase().includes(q) ||
        (item.keywords ? item.keywords.toLowerCase().includes(q) : false)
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
          refreshControl={
            <RefreshControl
              refreshing={isRefreshing}
              onRefresh={() => loadDashboardData(true)}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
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
          <HeroBanner currentLanguage={currentLanguage} onExplorePress={handleExplore} />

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
              currentLanguage={currentLanguage}
              onClear={() => setSearchQuery('')}
              onSuggestionTap={(sug) => setSearchQuery(sug)}
            />
          )}

          <QuickAccessGrid onSelectService={handleServiceSelect} currentLanguage={currentLanguage} />

          <AiAstrologerPromo currentLanguage={currentLanguage} onChatPress={handleAiChat} />

          <OnlinePujasSection
            pujas={dynamicPujas}
            isLoading={isLoadingDashboard}
            hideWhenEmpty
            onViewAllPress={handleViewAllPujas}
            onBookPuja={handleBookPuja}
            currentLanguage={currentLanguage}
          />

          <OnlinePujasSection
            sectionTitle={revStrings.chadhavaTitle}
            ctaLabel={revStrings.chadhavaTitle}
            hideWhenEmpty
            pujas={dynamicChadhavas}
            isLoading={isLoadingDashboard}
            onViewAllPress={() => onNavigateChadhava?.('all_pujas')}
            onBookPuja={(item) => {
              const targetId = item.pujaId || item.rawPuja?.pujaId || item.rawPuja?._id || item.id;
              onNavigateChadhava?.('details', targetId, item.rawPuja);
            }}
            currentLanguage={currentLanguage}
          />

          {!isLoadingDashboard && dynamicChadhavas.length === 0 && onNavigateChadhava && (
            <TouchableOpacity
              activeOpacity={0.86}
              onPress={() => onNavigateChadhava('explore')}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'space-between',
                backgroundColor: '#FAF5EA',
                borderWidth: 1,
                borderColor: '#E8DCB8',
                borderRadius: 14,
                padding: 14,
                marginVertical: 8,
              }}
            >
              <View style={{ flex: 1, paddingRight: 10 }}>
                <Text style={{ fontFamily: typography.serifBold, fontSize: 16, color: '#800000' }}>
                  {revStrings.chadhavaTitle}
                </Text>
                <Text style={{ fontFamily: typography.sansRegular, fontSize: 12, color: '#5A4A3A', marginTop: 2 }}>
                  {revStrings.chadhavaSubtitle}
                </Text>
              </View>
              <View
                style={{
                  backgroundColor: '#8B0D18',
                  paddingHorizontal: 14,
                  paddingVertical: 8,
                  borderRadius: 18,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4,
                }}
              >
                <Text style={{ fontFamily: typography.sansBold, fontSize: 12, color: '#FFFFFF' }}>
                  Explore
                </Text>
                <Ionicons name="chevron-forward" size={14} color="#FFFFFF" />
              </View>
            </TouchableOpacity>
          )}

          <SpiritualProductsSection
            products={dynamicProducts}
            sectionTitle={revStrings.unifiedStoreTitle}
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
        onNavigateChadhava={onNavigateChadhava}
        onNavigateSubscriptions={onNavigateSubscriptions}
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
