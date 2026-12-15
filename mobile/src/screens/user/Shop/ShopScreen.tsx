import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
  Alert,
  BackHandler,
  RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import ShopHeader from './components/ShopHeader';
import ShopSearchBar from './components/ShopSearchBar';
import ShopCategories, { normalizeCategoryKey } from './components/ShopCategories';
import TrustStrip from './components/TrustStrip';
import ProductCard from './components/ProductCard';
import FloatingCartBar from './components/FloatingCartBar';
import CartView, { SavedAddress } from './components/CartView';
import AllSamagriView from './components/AllSamagriView';
import MyOrdersView from './components/MyOrdersView';
import FavouritesView from './components/FavouritesView';
import SortModal from '../VerifiedAstrologers/components/SortModal';
import ProductDetailsView from './components/ProductDetailsView';
import BottomNavBar from '../UserDashboard/components/BottomNavBar';
import VoiceSearchModal from '../UserDashboard/components/VoiceSearchModal';
import {
  Product,
  CartItem,
  ProductVariant,
  ProductAddOnOffer,
  CouponValidationResult,
  StoreCategoryItem,
} from '../../../types/product';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation } from '../../../i18n/translations';
import { getRevisionTranslation } from '../../../i18n/revisionTranslations';
import {
  fetchProducts,
  fetchStoreCategoriesApi,
  createOrderApi,
  fetchPaymentConfigApi,
  initiatePaymentApi,
  MobilePaymentMode,
  PaymentGatewayConfigResponse,
  syncCartApi,
  fetchCartApi,
} from '../../../api/apiClient';
import { useNotifications } from '../../../context/NotificationContext';
import { useAuth } from '../../../context/AuthContext';
import { useWallet } from '../../../context/WalletContext';
import { getPaymentTranslation } from '../../../i18n/paymentTranslations';
import CashfreeCheckoutModal from '../../common/CashfreeCheckoutModal';
import { ProductGridCardSkeleton } from '../common/Skeleton';
import DivineConfirmModal from '../common/DivineConfirmModal';
import CheckoutConfirmationModal from './components/CheckoutConfirmationModal';
import OrderSuccessModal from './components/OrderSuccessModal';
import { resolveStoreImage } from '../../../utils/productImageUtils';
import {
  RitualWishlistItem,
  loadRitualWishlist,
  saveRitualWishlist,
} from '../../../utils/wishlistStorage';

type ShopView = 'store' | 'product_details' | 'cart' | 'all_samagri' | 'my_orders' | 'favourites';

interface ShopHistoryEntry {
  view: ShopView;
  product?: Product | null;
}

const getShopProductKey = (prod?: Product | null): string =>
  prod ? String(prod.id || prod._id || prod.title || '') : '';

interface ShopScreenProps {
  onBackPress?: () => void;
  onNavigateHome?: () => void;
  onNavigateAstrologers?: () => void;
  onNavigatePuja?: (pujaId?: string) => void;
  onNavigateChadhava?: (chadhavaId?: string) => void;
  onNavigateProfile?: () => void;
  onNavigateNotifications?: () => void;
  currentLanguage?: string;
  initialStoreMode?: 'all' | 'puja_samagri' | 'spiritual_store';
  initialView?: 'store' | 'product_details' | 'cart' | 'all_samagri' | 'my_orders' | 'favourites';
  initialProduct?: Product | null;
  initialFocusOrderId?: string;
}

export default function ShopScreen({
  onBackPress,
  onNavigateHome,
  onNavigateAstrologers,
  onNavigatePuja,
  onNavigateChadhava,
  onNavigateProfile,
  onNavigateNotifications,
  currentLanguage = 'English',
  initialStoreMode = 'all',
  initialView = 'store',
  initialProduct = null,
  initialFocusOrderId,
}: ShopScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const { addNotification, unreadCount } = useNotifications();
  const { user } = useAuth();

  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const [storeMode, setStoreMode] = useState<'all' | 'puja_samagri' | 'spiritual_store'>(initialStoreMode);

  useEffect(() => {
    if (initialStoreMode) {
      setStoreMode(initialStoreMode);
    }
  }, [initialStoreMode]);

  const [navStack, setNavStack] = useState<ShopHistoryEntry[]>(() => [
    {
      view: initialProduct ? 'product_details' : initialView,
      product: initialProduct || null,
    },
  ]);
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(null);
  const { balance, refreshBalance } = useWallet();
  const pt = useMemo(() => getPaymentTranslation(currentLanguage), [currentLanguage]);
  const [selectedPaymentMode, setSelectedPaymentMode] = useState<MobilePaymentMode>('cashfree_gateway');
  const [paymentConfig, setPaymentConfig] = useState<PaymentGatewayConfigResponse | null>(null);
  const [gatewaySession, setGatewaySession] = useState<{
    visible: boolean;
    paymentOrderId: string | null;
    checkoutUrl?: string | null;
    environment?: 'sandbox' | 'production';
    totalAmount: number;
    walletUsedAmount: number;
    gatewayAmount: number;
  }>({ visible: false, paymentOrderId: null, totalAmount: 0, walletUsedAmount: 0, gatewayAmount: 0 });
  const [paymentErrorMessage, setPaymentErrorMessage] = useState<string>('');

  useEffect(() => {
    fetchPaymentConfigApi()
      .then((res) => {
        if (res?.success && res?.data) setPaymentConfig(res.data);
      })
      .catch(() => {});
  }, []);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const isInitialMountRef = useRef(true);

  useEffect(() => {
    if (isInitialMountRef.current) {
      isInitialMountRef.current = false;
      return;
    }
    if (initialProduct) {
      setNavStack([{ view: 'product_details', product: initialProduct }]);
    } else if (initialView) {
      setNavStack([{ view: initialView, product: null }]);
    }
  }, [initialView, initialProduct]);

  const currentEntry = navStack[navStack.length - 1] || { view: 'store', product: null };
  const currentView = currentEntry.view;
  const selectedProduct = currentEntry.view === 'product_details' ? (currentEntry.product ?? null) : null;

  const pushView = useCallback((view: ShopView, product: Product | null = null) => {
    setNavStack((prev) => {
      const top = prev[prev.length - 1];
      if (top && top.view === view) {
        if (view !== 'product_details') {
          return prev;
        }
        if (getShopProductKey(top.product) === getShopProductKey(product)) {
          return prev;
        }
      }
      return [...prev, { view, product }];
    });
  }, []);

  const resetToView = useCallback((view: ShopView = 'store', product: Product | null = null) => {
    setNavStack([{ view, product }]);
  }, []);

  const handleNavigateBack = useCallback((): boolean => {
    if (navStack.length > 1) {
      setNavStack((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev));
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
    if (currentView !== 'store') {
      resetToView('store');
      return true;
    }
    return false;
  }, [navStack.length, currentView, onBackPress, onNavigateHome, resetToView]);
  const [allSamagriInitialCategory, setAllSamagriInitialCategory] = useState('all');
  const [allSamagriInitialTitle, setAllSamagriInitialTitle] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const pendingCategoryRef = useRef<string | null>(null);
  const [isInStockOnly, setIsInStockOnly] = useState(false);
  const [selectedSort, setSelectedSort] = useState('rating');
  const [isSortModalOpen, setIsSortModalOpen] = useState(false);
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const cartItemsRef = useRef<CartItem[]>([]);
  useEffect(() => {
    cartItemsRef.current = cartItems;
  }, [cartItems]);
  const [allDbProducts, setAllDbProducts] = useState<Product[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [storeCategories, setStoreCategories] = useState<StoreCategoryItem[]>([]);
  const [hasLoadedCategories, setHasLoadedCategories] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isCartLoading, setIsCartLoading] = useState<boolean>(true);
  const [isWishlistLoading, setIsWishlistLoading] = useState<boolean>(true);
  const [removeTarget, setRemoveTarget] = useState<{ id: string; title: string } | null>(null);
  const [favourites, setFavourites] = useState<Product[]>([]);
  const [pujaWishlist, setPujaWishlist] = useState<RitualWishlistItem[]>([]);
  const [chadhavaWishlist, setChadhavaWishlist] = useState<RitualWishlistItem[]>([]);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null);

  // Modals for Checkout and Order Placed
  const [showCheckoutModal, setShowCheckoutModal] = useState<boolean>(false);
  const [isPlacingOrder, setIsPlacingOrder] = useState<boolean>(false);
  const [showOrderSuccessModal, setShowOrderSuccessModal] = useState<boolean>(false);
  const [lastPlacedOrderInfo, setLastPlacedOrderInfo] = useState<{
    itemsCount: number;
    totalAmount: number;
    deliveryAddress: any;
  } | null>(null);
  const [shopNoticeModal, setShopNoticeModal] = useState<{
    visible: boolean;
    title: string;
    message: string;
    iconName?: any;
    iconColor?: string;
    confirmText?: string;
    onConfirm?: () => void;
  }>({
    visible: false,
    title: '',
    message: '',
  });

  const effectiveUserId = user?.userId || 'default_user';
  const favouritesStorageKey = `@rudhvi_shop_favourites_${effectiveUserId}`;
  const addressesStorageKey = `@rudhvi_saved_addresses_${effectiveUserId}`;
  const selectedAddressStorageKey = `@rudhvi_selected_address_${effectiveUserId}`;
  const cartStorageKey = `@rudhvi_shop_cart_${effectiveUserId}`;

  // Load cart from AsyncStorage and sync with backend on mount
  useEffect(() => {
    let isMounted = true;
    async function loadCartData() {
      let hasLocalItems = false;
      try {
        const local = await AsyncStorage.getItem(cartStorageKey);
        if (local && isMounted) {
          const parsed = JSON.parse(local);
          if (Array.isArray(parsed) && parsed.length > 0) {
            hasLocalItems = true;
            cartItemsRef.current = parsed;
            setCartItems(parsed);
          }
        }
      } catch (e) {
        console.warn('Failed to load local cart:', e);
      }

      // Sync with server unconverted cart for this user
      try {
        const res = await fetchCartApi(effectiveUserId);
        if (!isMounted) return;
        const serverList = res?.data?.items;
        if (Array.isArray(serverList) && serverList.length > 0) {
          const serverItems: CartItem[] = serverList.map((it: any) => ({
            product: {
              id: it.productId,
              title: it.title,
              price: Number(it.price) || 0,
              imageUrl: resolveStoreImage(it.imageUrl, it.title, it.category),
              category: it.category || 'samagri',
              inStock: true,
              rating: Number(it.rating) || 0,
              reviewCount: Number(it.reviewCount) || 0,
            } as any,
            quantity: Number(it.quantity) || 1,
          }));
          if (!hasLocalItems) {
            cartItemsRef.current = serverItems;
            setCartItems(serverItems);
            AsyncStorage.setItem(cartStorageKey, JSON.stringify(serverItems)).catch(() => {});
          }
        } else if (hasLocalItems && effectiveUserId !== 'default_user' && res?.success && res?.data && Array.isArray(res.data.items) && res.data.items.length === 0 && res.data.convertedToOrder) {
          cartItemsRef.current = [];
          setCartItems([]);
          AsyncStorage.setItem(cartStorageKey, JSON.stringify([])).catch(() => {});
        }
      } catch {}
      finally {
        if (isMounted) setIsCartLoading(false);
      }
    }

    loadCartData();
    return () => {
      isMounted = false;
    };
  }, [cartStorageKey, effectiveUserId]);

  // Helper to persist cart locally and sync with backend
  const persistCart = (updatedCart: CartItem[]) => {
    AsyncStorage.setItem(cartStorageKey, JSON.stringify(updatedCart)).catch(() => {});
    const payload = {
      userId: effectiveUserId,
      customerName: user?.fullName || (user as any)?.name || selectedAddress?.fullName || '',
      customerPhone: user?.mobileNumber || selectedAddress?.phoneNumber || '',
      customerEmail: user?.email || '',
      storeMode: storeMode === 'all' ? 'mixed' : storeMode,
      items: updatedCart.map((item) => ({
        productId: item.product.id || (item.product as any)._id || item.product.title,
        title: item.product.title,
        price: Number(item.product.price) || 0,
        quantity: item.quantity,
        imageUrl: typeof item.product.imageUrl === 'string' ? item.product.imageUrl : '',
        category: item.product.category || (storeMode === 'all' ? 'samagri' : storeMode),
        variantId: item.variantId,
        variantLabel: item.variantLabel,
        isAddOn: item.isAddOn,
      })),
    };
    syncCartApi(payload).catch(() => {});
  };

  const commitCartUpdate = (next: CartItem[]) => {
    cartItemsRef.current = next;
    setCartItems(next);
    persistCart(next);
  };

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(addressesStorageKey),
      AsyncStorage.getItem(selectedAddressStorageKey),
    ])
      .then(([rawList, rawSelected]) => {
        const parsedList: SavedAddress[] = rawList ? JSON.parse(rawList) : [];
        if (Array.isArray(parsedList)) {
          let list = parsedList;
          if (list.length === 0 && user?.deliveryAddress?.addressLine1) {
            const profileAddr: SavedAddress = {
              id: `addr_profile_${Date.now()}`,
              label: 'Home',
              fullName: user.deliveryAddress.fullName || user.fullName,
              phoneNumber: user.deliveryAddress.phoneNumber || user.mobileNumber || '',
              addressLine1: user.deliveryAddress.addressLine1,
              addressLine2: user.deliveryAddress.addressLine2,
              city: user.deliveryAddress.city,
              state: user.deliveryAddress.state,
              pincode: user.deliveryAddress.pincode,
            };
            list = [profileAddr];
            AsyncStorage.setItem(addressesStorageKey, JSON.stringify(list)).catch(() => {});
          }
          setSavedAddresses(list);
          if (rawSelected && list.some((a) => a.id === rawSelected)) {
            setSelectedAddressId(rawSelected);
          } else if (list.length > 0) {
            setSelectedAddressId(list[0].id);
          } else {
            setSelectedAddressId(null);
          }
        }
      })
      .catch(() => {
        setSavedAddresses([]);
        setSelectedAddressId(null);
      });
  }, [addressesStorageKey, selectedAddressStorageKey]);

  const selectedAddress = useMemo(
    () => savedAddresses.find((a) => a.id === selectedAddressId) || null,
    [savedAddresses, selectedAddressId]
  );

  const handleSelectAddress = (id: string) => {
    setSelectedAddressId(id);
    AsyncStorage.setItem(selectedAddressStorageKey, id).catch(() => {});
  };

  const handleAddAddress = (addr: Omit<SavedAddress, 'id'>) => {
    const newAddr: SavedAddress = {
      ...addr,
      id: `addr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    };
    setSavedAddresses((prev) => {
      const next = [newAddr, ...prev];
      AsyncStorage.setItem(addressesStorageKey, JSON.stringify(next)).catch(() => {});
      return next;
    });
    setSelectedAddressId(newAddr.id);
    AsyncStorage.setItem(selectedAddressStorageKey, newAddr.id).catch(() => {});
  };

  const handleDeleteAddress = (id: string) => {
    setSavedAddresses((prev) => {
      const next = prev.filter((a) => a.id !== id);
      AsyncStorage.setItem(addressesStorageKey, JSON.stringify(next)).catch(() => {});
      if (selectedAddressId === id) {
        const fallbackId = next.length > 0 ? next[0].id : null;
        setSelectedAddressId(fallbackId);
        if (fallbackId) {
          AsyncStorage.setItem(selectedAddressStorageKey, fallbackId).catch(() => {});
        } else {
          AsyncStorage.removeItem(selectedAddressStorageKey).catch(() => {});
        }
      }
      return next;
    });
  };

  const loadRitualWishlists = useCallback(() => {
    Promise.all([
      loadRitualWishlist('puja', effectiveUserId),
      loadRitualWishlist('chadhava', effectiveUserId),
    ])
      .then(([pList, cList]) => {
        setPujaWishlist(pList);
        setChadhavaWishlist(cList);
      })
      .catch(() => {});
  }, [effectiveUserId]);

  useEffect(() => {
    loadRitualWishlists();
  }, [loadRitualWishlists, currentView]);

  const handleRemoveRitualWishlist = (kind: 'puja' | 'chadhava', id: string) => {
    if (kind === 'puja') {
      setPujaWishlist((prev) => {
        const next = prev.filter((item) => String(item.id) !== String(id));
        saveRitualWishlist('puja', next, effectiveUserId).catch(() => {});
        return next;
      });
    } else {
      setChadhavaWishlist((prev) => {
        const next = prev.filter((item) => String(item.id) !== String(id));
        saveRitualWishlist('chadhava', next, effectiveUserId).catch(() => {});
        return next;
      });
    }
  };

  useEffect(() => {
    setIsWishlistLoading(true);
    AsyncStorage.getItem(favouritesStorageKey)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setFavourites(parsed);
        } else {
          setFavourites([]);
        }
      })
      .catch(() => {})
      .finally(() => setIsWishlistLoading(false));
  }, [favouritesStorageKey]);

  const favouriteIds = useMemo(
    () => favourites.map((p) => p.id || (p as any)._id || p.title),
    [favourites]
  );

  const handleToggleFavourite = (product: Product) => {
    const prodId = product.id || (product as any)._id || product.title;
    setFavourites((prev) => {
      const exists = prev.some((p) => (p.id || (p as any)._id || p.title) === prodId);
      const next = exists
        ? prev.filter((p) => (p.id || (p as any)._id || p.title) !== prodId)
        : [product, ...prev];
      AsyncStorage.setItem(favouritesStorageKey, JSON.stringify(next)).catch(() => {});
      return next;
    });
  };

  useEffect(() => {
    if (pendingCategoryRef.current) {
      setSelectedCategory(pendingCategoryRef.current);
      pendingCategoryRef.current = null;
    } else {
      setSelectedCategory('all');
    }
    if (allDbProducts.length > 0) {
      const catStoreMap = new Map<string, string>();
      storeCategories.forEach((c) => {
        if (c.slug) catStoreMap.set(normalizeCategoryKey(c.slug), c.storeType || 'both');
        if (c.name) catStoreMap.set(normalizeCategoryKey(c.name), c.storeType || 'both');
      });
      const spiritualCats = new Set(['rudraksha', 'bracelets', 'gemstones', 'crystals', 'yantra', 'spiritual_books']);
      if (storeMode === 'all') {
        setProducts(allDbProducts);
      } else if (storeMode === 'spiritual_store') {
        setProducts(
          allDbProducts.filter((p) => {
            if ((p as any).storeType === 'spiritual_store') return true;
            if ((p as any).storeType === 'puja_samagri') return false;
            const norm = normalizeCategoryKey(p.category);
            const catStore = catStoreMap.get(norm);
            if (catStore) return catStore === 'spiritual_store' || catStore === 'both';
            return spiritualCats.has(norm);
          })
        );
      } else {
        setProducts(
          allDbProducts.filter((p) => {
            if ((p as any).storeType === 'puja_samagri') return true;
            if ((p as any).storeType === 'spiritual_store') return false;
            const norm = normalizeCategoryKey(p.category);
            const catStore = catStoreMap.get(norm);
            if (catStore) return catStore === 'puja_samagri' || catStore === 'both';
            return !spiritualCats.has(norm);
          })
        );
      }
    } else {
      setProducts([]);
    }
  }, [storeMode, allDbProducts, storeCategories]);

  const totalCartCount = useMemo(
    () => cartItems.reduce((acc, curr) => acc + curr.quantity, 0),
    [cartItems]
  );

  // Fetch from API with pull-to-refresh support
  const loadProducts = useCallback(async (isRefresh = false) => {
    try {
      if (isRefresh) {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }
      const [res, catRes] = await Promise.all([
        fetchProducts(),
        fetchStoreCategoriesApi().catch(() => null),
      ]);
      if (Array.isArray(catRes?.data)) {
        setStoreCategories(catRes.data);
        setHasLoadedCategories(true);
      }
      if (res?.data && Array.isArray(res.data) && res.data.length > 0) {
        const mapped: Product[] = res.data.map((item: any, idx: number) => {
          const resolvedImg = resolveStoreImage(item.imageUrl || item.image, item.title, item.category);
          return {
            ...item,
            id: item._id || String(idx),
            imageUrl: resolvedImg,
          };
        });
        setAllDbProducts(mapped);
      }
    } catch {
      // Fallback to local offline catalog
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    loadProducts(false);
  }, [loadProducts]);

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (isSortModalOpen) {
        setIsSortModalOpen(false);
        return true;
      }
      return handleNavigateBack();
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);

    return () => backSub.remove();
  }, [isSortModalOpen, handleNavigateBack]);

  // Filter products
  const filteredProducts = useMemo(() => {
    let list = [...products];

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
      const targetKey = normalizeCategoryKey(selectedCategory);
      list = list.filter(
        (p) =>
          p.category === selectedCategory ||
          normalizeCategoryKey(p.category) === targetKey
      );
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
  }, [products, searchQuery, selectedCategory, isInStockOnly, selectedSort]);

  // Split into Best Sellers and Ritual Essentials
  const bestSellers = useMemo(() => {
    const bs = filteredProducts.filter((p) => p.isBestSeller);
    return bs.length > 0 ? bs : filteredProducts.slice(0, 4);
  }, [filteredProducts]);

  const ritualEssentials = useMemo(() => {
    const re = filteredProducts.filter((p) => p.isRitualEssential);
    return re.length > 0 ? re : filteredProducts.slice(2);
  }, [filteredProducts]);

  const handleOpenProduct = (product: Product) => {
    pushView('product_details', product);
  };

  const handleAddWithOptions = (
    product: Product,
    quantity = 1,
    variant?: ProductVariant,
    addOns: ProductAddOnOffer[] = []
  ) => {
    const prodId = product.id || product._id || product.title;
    const variantId = variant?.id || '';
    const pricedProduct: Product = variant
      ? {
          ...product,
          price: variant.price,
          originalPrice: variant.originalPrice ?? product.originalPrice,
        }
      : product;

    let next = [...cartItemsRef.current];
    const existingIdx = next.findIndex(
      (item) =>
        (item.product.id || item.product._id || item.product.title) === prodId &&
        (item.variantId || '') === variantId
    );
    if (existingIdx > -1) {
      next[existingIdx] = {
        ...next[existingIdx],
        quantity: next[existingIdx].quantity + quantity,
      };
    } else {
      next.push({
        product: pricedProduct,
        quantity,
        variantId: variant?.id,
        variantLabel: variant?.label,
      });
    }

    addOns.forEach((ao) => {
      const addOnProdId = ao.productId || ao.id;
      const aoPrice = ao.isFree ? 0 : ao.offerPrice;
      const aoIdx = next.findIndex(
        (item) => (item.product.id || item.product._id || item.product.title) === addOnProdId
      );
      if (aoIdx > -1) {
        next[aoIdx] = { ...next[aoIdx], quantity: next[aoIdx].quantity + 1 };
      } else {
        next.push({
          product: {
            id: addOnProdId,
            title: ao.title,
            subtitle: ao.isFree ? 'Free Add-On Offer' : 'Bundled Add-On Offer',
            category: product.category,
            price: aoPrice,
            originalPrice: ao.originalPrice,
            inStock: true,
            rating: 0,
            reviewCount: 0,
            imageUrl: ao.imageUrl || product.imageUrl,
          },
          quantity: 1,
          isAddOn: true,
        });
      }
    });

    commitCartUpdate(next);
  };

  const handleBuyNow = (
    product: Product,
    quantity = 1,
    variant?: ProductVariant,
    addOns: ProductAddOnOffer[] = [],
    coupon?: CouponValidationResult | null
  ) => {
    handleAddWithOptions(product, quantity, variant, addOns);
    if (coupon !== undefined) {
      setAppliedCoupon(coupon);
    }
    pushView('cart');
  };

  const handleAddToCart = (product: Product, variantId?: string) => {
    const prodId = product.id || product._id || product.title;
    const prev = cartItemsRef.current;
    const targetVariant = variantId || '';
    const existingIdx = prev.findIndex(
      (item) =>
        (item.product.id || item.product._id || item.product.title) === prodId &&
        (item.variantId || '') === targetVariant
    );
    let next: CartItem[];
    if (existingIdx > -1) {
      next = [...prev];
      next[existingIdx] = {
        ...next[existingIdx],
        quantity: next[existingIdx].quantity + 1,
      };
    } else {
      next = [...prev, { product, quantity: 1, variantId: variantId || undefined }];
    }
    commitCartUpdate(next);
  };

  const handleIncrement = (product: Product, variantId?: string) => {
    handleAddToCart(product, variantId);
  };

  const handleDecrement = (product: Product, variantId?: string) => {
    const prodId = product.id || product._id || product.title;
    const targetVariant = variantId || '';
    const prev = cartItemsRef.current;
    const existingIdx = prev.findIndex(
      (item) =>
        (item.product.id || item.product._id || item.product.title) === prodId &&
        (item.variantId || '') === targetVariant
    );
    const fallbackIdx =
      existingIdx > -1
        ? existingIdx
        : prev.findIndex((item) => (item.product.id || item.product._id || item.product.title) === prodId);

    if (fallbackIdx === -1) return;
    const existing = prev[fallbackIdx];
    if (existing.quantity <= 1) {
      setRemoveTarget({ id: `${prodId}:::${existing.variantId || ''}`, title: product.title });
      return;
    }
    const next = [...prev];
    next[fallbackIdx] = {
      ...next[fallbackIdx],
      quantity: next[fallbackIdx].quantity - 1,
    };
    commitCartUpdate(next);
  };

  const handleRemove = (productId: string, variantId?: string) => {
    const targetVariant = variantId || '';
    const item = cartItemsRef.current.find(
      (i) =>
        (i.product.id || i.product._id || i.product.title) === productId &&
        (i.variantId || '') === targetVariant
    );
    const title = item ? item.product.title : 'this item';
    setRemoveTarget({ id: `${productId}:::${targetVariant}`, title });
  };

  const confirmRemoveItem = () => {
    if (!removeTarget) return;
    const [targetId, targetVariant = ''] = removeTarget.id.split(':::');
    const next = cartItemsRef.current.filter(
      (i) =>
        !(
          (i.product.id || i.product._id || i.product.title) === targetId &&
          (i.variantId || '') === targetVariant
        )
    );
    commitCartUpdate(next);
    setRemoveTarget(null);
  };

  const handleClearCart = () => {
    commitCartUpdate([]);
  };

  const handleCheckout = () => {
    if (cartItems.length === 0) {
      setShopNoticeModal({
        visible: true,
        title: strings.myCart || 'Cart',
        message: strings.emptyCartSubtitle || 'Your sacred cart is currently empty.',
        iconName: 'cart-outline',
        iconColor: colors.primary,
        confirmText: strings.close || 'OK',
      });
      return;
    }
    if (!selectedAddress) {
      setShopNoticeModal({
        visible: true,
        title: 'Delivery Address Required',
        message: 'Please add or select a delivery address before proceeding to checkout.',
        iconName: 'location-outline',
        iconColor: colors.primary,
        confirmText: strings.close || 'OK',
      });
      return;
    }
    setShowCheckoutModal(true);
  };

  const handleConfirmOrder = async () => {
    if (!selectedAddress) return;
    const cartTotal = cartItems.reduce(
      (acc, curr) => acc + (curr.product.price || 0) * curr.quantity,
      0
    );
    const subtotal = cartTotal;
    const couponDiscount = appliedCoupon?.valid ? Math.round(appliedCoupon.discountAmount || 0) : 0;
    const couponFreeShipping = Boolean(appliedCoupon?.valid && appliedCoupon.freeShipping);
    const deliveryFee = cartTotal >= 499 || couponFreeShipping ? 0 : 49;
    const totalAmount = Math.max(0, subtotal - couponDiscount + deliveryFee);
    const count = totalCartCount;
    const addr = selectedAddress;

    try {
      setIsPlacingOrder(true);
      const orderPayload = {
        userId: effectiveUserId,
        customerName: user?.fullName || (user as any)?.name || selectedAddress.fullName || 'Devotee Customer',
        customerPhone: selectedAddress.phoneNumber || user?.mobileNumber || '',
        customerEmail: user?.email || '',
        shippingAddress: {
          phoneNumber: selectedAddress.phoneNumber,
          addressLine1: selectedAddress.addressLine1,
          addressLine2: selectedAddress.addressLine2 || '',
          city: selectedAddress.city,
          state: selectedAddress.state,
          pincode: selectedAddress.pincode,
          country: 'India',
        },
        items: cartItems.map((item) => ({
          productId: item.product.id || (item.product as any)._id || 'prod_default',
          title: item.product.title,
          price: item.product.price,
          quantity: item.quantity,
          imageUrl: typeof item.product.imageUrl === 'string' ? item.product.imageUrl : '/assets/shop/brass_thali.jpg',
          category: item.product.category,
          variantId: item.variantId,
          variantLabel: item.variantLabel,
        })),
        subtotal,
        discount: couponDiscount,
        couponCode: appliedCoupon?.valid ? appliedCoupon.code : '',
        deliveryFee,
        totalAmount,
      };
      const initRes = await initiatePaymentApi({
        purpose: 'product_order',
        paymentMode: totalAmount <= 0 ? 'wallet' : selectedPaymentMode,
        ...orderPayload,
      });

      if (!initRes?.success || !initRes?.data) {
        setShowCheckoutModal(false);
        setPaymentErrorMessage(initRes?.message || 'Unable to place order. Please check payment details and try again.');
        return;
      }

      const initData = initRes.data;
      if (initData.requiresGatewayCheckout && initData.paymentOrderId) {
        setShowCheckoutModal(false);
        setGatewaySession({
          visible: true,
          paymentOrderId: initData.paymentOrderId,
          checkoutUrl: initData.checkoutUrl,
          environment: initData.environment || 'sandbox',
          totalAmount,
          walletUsedAmount: Number(initData.walletUsedAmount || 0),
          gatewayAmount: Number(initData.gatewayAmount || totalAmount),
        });
        return;
      }

      const fulfillment = initData.fulfillment || {};
      let placedOrderId = fulfillment.orderId || `ORD-${Date.now()}`;
      let placedRawOrderId = fulfillment.referenceMongoId ? String(fulfillment.referenceMongoId) : '';
      await refreshBalance().catch(() => {});
      setAppliedCoupon(null);
      // Clear local cart immediately so converted items cannot be re-synced as abandoned
      cartItemsRef.current = [];
      setCartItems([]);
      AsyncStorage.setItem(cartStorageKey, JSON.stringify([])).catch(() => {});
      try {
        const savedOrder = {
          _id: placedRawOrderId || undefined,
          orderId: placedOrderId,
          ...orderPayload,
          paymentStatus: 'Paid',
          paymentMethod: initData.paymentMode === 'wallet' ? 'Rudhvi Wallet' : 'Online',
          status: 'confirmed',
          createdAt: new Date().toISOString(),
        };
        const uId = effectiveUserId;
        const key = `@rudhvi_orders_${uId}`;
        const existingStr = await AsyncStorage.getItem(key);
        const existingList = existingStr ? JSON.parse(existingStr) : [];
        const updatedList = [savedOrder, ...(Array.isArray(existingList) ? existingList : [])];
        await AsyncStorage.setItem(key, JSON.stringify(updatedList));
        await AsyncStorage.setItem('@rudhvi_orders_default_user', JSON.stringify(updatedList));
      } catch (storageErr) {
        console.warn('Failed saving order to local storage:', storageErr);
      }
      // Trigger real app notification focusing the newly placed order
      addNotification(
        {
          title: 'Sacred Order Placed! 📦',
          message: `Your order #${placedOrderId} for ${count} item(s) (₹${totalAmount.toLocaleString('en-IN')}) is confirmed and being prepared.`,
          type: 'order',
          actionRoute: 'my_orders',
          actionParams: {
            orderId: placedOrderId,
            rawOrderId: placedRawOrderId,
          },
          iconName: 'cube-outline',
          iconColor: '#1976D2',
        },
        { skipRemoteCreate: true }
      ).catch(() => {});

      setShowCheckoutModal(false);
      setLastPlacedOrderInfo({
        itemsCount: count,
        totalAmount,
        deliveryAddress: addr,
      });
      setShowOrderSuccessModal(true);
    } catch (err: any) {
      setShowCheckoutModal(false);
      setPaymentErrorMessage(err?.message || 'Unable to process payment. Please try again.');
    } finally {
      setIsPlacingOrder(false);
    }
  };

  const handleCloseOrderSuccess = () => {
    setShowOrderSuccessModal(false);
    cartItemsRef.current = [];
    setCartItems([]);
    AsyncStorage.setItem(cartStorageKey, JSON.stringify([])).catch(() => {});
    resetToView('store');
  };

  const handleViewCart = () => {
    pushView('cart');
  };

  const handleTabPress = (tabId: string) => {
    if (tabId === 'home' && onNavigateHome) onNavigateHome();
    else if (tabId === 'astrologer' && onNavigateAstrologers) onNavigateAstrologers();
    else if (tabId === 'puja' && onNavigatePuja) onNavigatePuja();
    else if (tabId === 'shop') {
      if (currentView !== 'store') resetToView('store');
    } else if (tabId === 'profile' && onNavigateProfile) onNavigateProfile();
  };

  const removeConfirmModal = (
    <DivineConfirmModal
      visible={Boolean(removeTarget)}
      onClose={() => setRemoveTarget(null)}
      onConfirm={confirmRemoveItem}
      title={strings.remove || 'Remove Item'}
      message={`Remove "${removeTarget?.title || 'this item'}" from your cart?`}
      iconName="trash-outline"
      iconColor="#C62828"
      iconBg="#FEE2E2"
      confirmText={strings.remove || 'Remove'}
      cancelText={strings.cancelAction || 'Cancel'}
      isDestructive
    />
  );

  const cartSubtotal = cartItems.reduce(
    (acc, curr) => acc + (curr.product.price || 0) * curr.quantity,
    0
  );
  const cartCouponDiscount = appliedCoupon?.valid ? Math.round(appliedCoupon.discountAmount || 0) : 0;
  const cartFreeShipping = Boolean(appliedCoupon?.valid && appliedCoupon.freeShipping);
  const cartDeliveryFee = cartSubtotal >= 499 || cartFreeShipping ? 0 : 49;
  const cartTotalPayable = Math.max(0, cartSubtotal - cartCouponDiscount + cartDeliveryFee);
  const cartFreeGiftLabel =
    appliedCoupon?.valid && appliedCoupon.freeItems && appliedCoupon.freeItems.length > 0
      ? appliedCoupon.freeItems.map((fi) => fi.title).join(', ')
      : undefined;

  const renderSharedShopModals = () => (
    <>
      {removeConfirmModal}

      {/* Checkout Confirmation Modal */}
      <CheckoutConfirmationModal
        visible={showCheckoutModal}
        onClose={() => setShowCheckoutModal(false)}
        onConfirm={handleConfirmOrder}
        selectedPaymentMode={selectedPaymentMode}
        onSelectPaymentMode={setSelectedPaymentMode}
        walletBalance={balance}
        paymentConfig={paymentConfig}
        itemsCount={totalCartCount}
        subtotal={cartSubtotal}
        deliveryFee={cartDeliveryFee}
        couponCode={appliedCoupon?.valid ? appliedCoupon.code : undefined}
        couponDiscount={cartCouponDiscount}
        freeGiftLabel={cartFreeGiftLabel}
        totalAmount={cartTotalPayable}
        deliveryAddress={selectedAddress}
        currentLanguage={currentLanguage}
        isSubmitting={isPlacingOrder}
      />

      {/* Celebratory Order Success Modal */}
      <OrderSuccessModal
        visible={showOrderSuccessModal}
        onClose={handleCloseOrderSuccess}
        itemsCount={lastPlacedOrderInfo?.itemsCount || totalCartCount}
        totalAmount={lastPlacedOrderInfo?.totalAmount || cartTotalPayable}
        deliveryAddress={lastPlacedOrderInfo?.deliveryAddress || selectedAddress}
        currentLanguage={currentLanguage}
      />

      {/* Shop Payment Error Modal */}
      <DivineConfirmModal
        visible={Boolean(paymentErrorMessage)}
        onClose={() => setPaymentErrorMessage('')}
        onConfirm={() => setPaymentErrorMessage('')}
        title={pt.cfFailedTitle}
        message={paymentErrorMessage}
        iconName="alert-circle-outline"
        iconColor="#C62828"
        iconBg="#FFEBEE"
        confirmText={pt.cfCloseModal}
        singleButton
      />

      {/* Cashfree Hosted Checkout Modal */}
      <CashfreeCheckoutModal
        visible={gatewaySession.visible}
        paymentOrderId={gatewaySession.paymentOrderId}
        checkoutUrl={gatewaySession.checkoutUrl}
        environment={gatewaySession.environment}
        totalAmount={gatewaySession.totalAmount}
        walletUsedAmount={gatewaySession.walletUsedAmount}
        gatewayAmount={gatewaySession.gatewayAmount}
        currentLanguage={currentLanguage}
        onSuccess={async () => {
          setGatewaySession((prev) => ({ ...prev, visible: false }));
          await refreshBalance().catch(() => {});
          setAppliedCoupon(null);
          cartItemsRef.current = [];
          setCartItems([]);
          AsyncStorage.setItem(cartStorageKey, JSON.stringify([])).catch(() => {});
          setLastPlacedOrderInfo({
            itemsCount: totalCartCount,
            totalAmount: gatewaySession.totalAmount,
            deliveryAddress: selectedAddress,
          });
          setShowOrderSuccessModal(true);
        }}
        onCancelOrClose={(reason) => {
          setGatewaySession((prev) => ({ ...prev, visible: false }));
          if (reason && reason !== 'Cancelled') {
            setPaymentErrorMessage(reason);
          }
        }}
        onRetry={() => {
          setGatewaySession((prev) => ({ ...prev, visible: false }));
          handleConfirmOrder();
        }}
      />

      {/* Shop Notice Modal */}
      <DivineConfirmModal
        visible={shopNoticeModal.visible}
        onClose={() => setShopNoticeModal({ visible: false, title: '', message: '' })}
        onConfirm={() => {
          if (shopNoticeModal.onConfirm) shopNoticeModal.onConfirm();
          setShopNoticeModal({ visible: false, title: '', message: '' });
        }}
        title={shopNoticeModal.title}
        message={shopNoticeModal.message}
        iconName={shopNoticeModal.iconName || 'alert-circle-outline'}
        iconColor={shopNoticeModal.iconColor || colors.primary}
        confirmText={shopNoticeModal.confirmText || strings.close || 'OK'}
        singleButton
      />
    </>
  );

  if (currentView === 'product_details' && selectedProduct) {
    const selId = String(selectedProduct._id || selectedProduct.id || selectedProduct.title);
    return (
      <View style={[styles.screen, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" />
        <ProductDetailsView
          product={selectedProduct}
          currentLanguage={currentLanguage}
          userId={effectiveUserId}
          userPhone={user?.mobileNumber}
          cartCount={totalCartCount}
          isFavourite={favouriteIds.includes(selId)}
          initialCoupon={appliedCoupon}
          onBackPress={handleNavigateBack}
          onNavigateHome={onNavigateHome || (() => resetToView('store'))}
          onSelectCategory={(category) => {
            const nextCat = category || 'all';
            pendingCategoryRef.current = nextCat;
            if (storeMode !== 'all') {
              setStoreMode('all');
            } else {
              pendingCategoryRef.current = null;
            }
            setSelectedCategory(nextCat);
            resetToView('store');
          }}
          onToggleFavourite={() => handleToggleFavourite(selectedProduct)}
          onOpenCart={() => pushView('cart')}
          onAddToCart={handleAddWithOptions}
          onBuyNow={handleBuyNow}
          onSelectProduct={(nextProd) => pushView('product_details', nextProd)}
          onApplyCouponGlobally={setAppliedCoupon}
        />
        {renderSharedShopModals()}
      </View>
    );
  }

  if (currentView === 'cart') {
    return (
      <>
        <CartView
          cartItems={cartItems}
          isLoading={isCartLoading}
          onBackPress={handleNavigateBack}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
          onRemove={handleRemove}
          onClearCart={handleClearCart}
          onCheckout={handleCheckout}
          onStartShopping={() => resetToView('store')}
          addresses={savedAddresses}
          selectedAddress={selectedAddress}
          onSelectAddress={handleSelectAddress}
          onAddAddress={handleAddAddress}
          onDeleteAddress={handleDeleteAddress}
          strings={strings}
          currentLanguage={currentLanguage}
          appliedCoupon={appliedCoupon}
          onApplyCoupon={setAppliedCoupon}
          onProductPress={handleOpenProduct}
        />
        {renderSharedShopModals()}
      </>
    );
  }

  if (currentView === 'all_samagri') {
    return (
      <>
        <AllSamagriView
          initialCategory={allSamagriInitialCategory}
          initialTitle={allSamagriInitialTitle}
          products={products}
          storeCategories={storeCategories}
          hasLoadedCategories={hasLoadedCategories}
          isLoading={isLoading}
          onRefresh={() => loadProducts(true)}
          cartCount={totalCartCount}
          cartItems={cartItems}
          onBackPress={handleNavigateBack}
          onCartPress={() => pushView('cart')}
          onAddToCart={(p) => handleAddToCart(p)}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
          onProductPress={handleOpenProduct}
          favouriteIds={favouriteIds}
          onToggleWishlist={handleToggleFavourite}
          strings={strings}
          storeMode={storeMode}
          currentLanguage={currentLanguage}
        />
        {renderSharedShopModals()}
      </>
    );
  }

  if (currentView === 'my_orders') {
    return (
      <MyOrdersView
        currentLanguage={currentLanguage}
        onBackPress={handleNavigateBack}
        onBrowseStore={() => resetToView('store')}
        focusOrderId={initialFocusOrderId}
      />
    );
  }

  if (currentView === 'favourites') {
    return (
      <>
        <FavouritesView
          favourites={favourites}
          pujaWishlist={pujaWishlist}
          chadhavaWishlist={chadhavaWishlist}
          isLoading={isWishlistLoading}
          cartItems={cartItems}
          cartCount={totalCartCount}
          onBackPress={handleNavigateBack}
          onExploreStore={() => resetToView('store')}
          onCartPress={() => pushView('cart')}
          onAddToCart={(p) => handleAddToCart(p)}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
          onProductPress={handleOpenProduct}
          onToggleWishlist={handleToggleFavourite}
          onRemoveRitualWishlist={handleRemoveRitualWishlist}
          onOpenRitual={(kind, id) => {
            if (kind === 'chadhava') onNavigateChadhava?.(id);
            else onNavigatePuja?.(id);
          }}
          strings={strings}
          currentLanguage={currentLanguage}
        />
        {renderSharedShopModals()}
      </>
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
      <ShopHeader
        onBackPress={onBackPress || onNavigateHome}
        onNotificationPress={onNavigateNotifications || (() => Alert.alert('Notifications', 'No unread store notifications'))}
        onCartPress={handleViewCart}
        cartCount={totalCartCount}
        unreadCount={unreadCount}
      />

      <ScrollView
        stickyHeaderIndices={[1]}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingHorizontal: 0, paddingBottom: Math.max(insets.bottom, 16) + 120 },
        ]}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadProducts(true)}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {/* [0] Title & Store Filter Tabs */}
        <View style={{ paddingHorizontal: scaleWidth(16) }}>
        {/* Title Section */}
        <View style={styles.titleRow}>
          <Text style={[styles.storeTitle, { fontSize: scaleFont(23) }]}>
            {storeMode === 'all'
              ? revStrings.unifiedStoreTitle
              : storeMode === 'spiritual_store'
              ? strings.spiritualStoreTitle
              : strings.storeTitle}
          </Text>
          <Ionicons
            name="sparkles"
            size={scaleFont(15)}
            color="#E5A93C"
            style={{ marginLeft: scaleWidth(6) }}
          />
        </View>

        <Text style={[styles.storeSubtitle, { fontSize: scaleFont(12.5) }]}>
          {storeMode === 'all'
            ? revStrings.unifiedStoreSubtitle
            : storeMode === 'spiritual_store'
            ? strings.spiritualStoreSubtitle
            : strings.storeSubtitle}
        </Text>

        {/* Store Filter Tabs: All | Puja Samagri | Spiritual Store */}
        <View
          style={[
            styles.storeToggleContainer,
            {
              borderRadius: scaleWidth(10),
              padding: scaleWidth(3),
              marginTop: scaleHeight(12),
              marginBottom: scaleHeight(2),
            },
          ]}
        >
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setStoreMode('all')}
            style={[
              styles.storeToggleTab,
              { flex: 0.72, borderRadius: scaleWidth(8), paddingVertical: scaleHeight(8), paddingHorizontal: scaleWidth(4) },
              storeMode === 'all' && styles.storeToggleTabActive,
            ]}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              style={[
                styles.storeToggleText,
                storeMode === 'all' && styles.storeToggleTextActive,
                { fontSize: scaleFont(12) },
              ]}
            >
              {strings.catAll}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setStoreMode('puja_samagri')}
            style={[
              styles.storeToggleTab,
              storeMode === 'puja_samagri' && styles.storeToggleTabActive,
              { borderRadius: scaleWidth(8), paddingVertical: scaleHeight(8), paddingHorizontal: scaleWidth(4) },
            ]}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              style={[
                styles.storeToggleText,
                storeMode === 'puja_samagri' && styles.storeToggleTextActive,
                { fontSize: scaleFont(12) },
              ]}
            >
              {strings.tabPujaSamagri}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setStoreMode('spiritual_store')}
            style={[
              styles.storeToggleTab,
              storeMode === 'spiritual_store' && styles.storeToggleTabActive,
              { borderRadius: scaleWidth(8), paddingVertical: scaleHeight(8), paddingHorizontal: scaleWidth(4) },
            ]}
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              style={[
                styles.storeToggleText,
                storeMode === 'spiritual_store' && styles.storeToggleTextActive,
                { fontSize: scaleFont(12) },
              ]}
            >
              {strings.tabSpiritualStore}
            </Text>
          </TouchableOpacity>
        </View>
        </View>

        {/* [1] Sticky Search Bar */}
        <View
          style={{
            backgroundColor: '#FAFAF7',
            paddingHorizontal: scaleWidth(16),
            paddingTop: scaleHeight(10),
            paddingBottom: scaleHeight(6),
            zIndex: 5,
          }}
        >
          <ShopSearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={
              storeMode === 'all'
                ? revStrings.unifiedStoreSearchPlaceholder
                : storeMode === 'spiritual_store'
                ? strings.searchSpiritualPlaceholder
                : strings.storeSearchPlaceholder
            }
            onMicPress={() => setIsVoiceModalVisible(true)}
          />
        </View>

        {/* [2] Store Content */}
        <View style={{ paddingHorizontal: scaleWidth(16) }}>
        {/* Shop By Category */}
        <View style={{ marginTop: scaleWidth(8) }}>
          <ShopCategories
            products={products}
            storeCategories={storeCategories}
            hasLoadedCategories={hasLoadedCategories}
            isLoading={isLoading}
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            storeMode={storeMode}
            onViewAllPress={() => {
              setAllSamagriInitialCategory('all');
              setAllSamagriInitialTitle(
                storeMode === 'all'
                  ? revStrings.unifiedStoreTitle
                  : storeMode === 'spiritual_store'
                  ? strings.tabSpiritualStore
                  : strings.shopByCategory
              );
              pushView('all_samagri');
            }}
            strings={strings}
          />
        </View>

        {/* Trust Quality Strip */}
        <TrustStrip strings={strings} />

        {/* Best Selling Essentials */}
        <View style={styles.sectionHeaderRow}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>
            {strings.bestSelling}
          </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              setAllSamagriInitialCategory('all');
              setAllSamagriInitialTitle(strings.bestSelling);
              pushView('all_samagri');
            }}
          >
            <Text style={[styles.viewAllText, { fontSize: scaleFont(12.5) }]}>
              {strings.viewAll} ›
            </Text>
          </TouchableOpacity>
        </View>

        {/* Filter Chips Row */}
        <View style={styles.filterChipsRow}>
          {/* All */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => {
              setSelectedCategory('all');
              setIsInStockOnly(false);
            }}
            style={[
              styles.filterPill,
              selectedCategory === 'all' && !isInStockOnly && styles.activeFilterPill,
            ]}
          >
            <Text
              style={[
                styles.filterPillText,
                {
                  fontSize: scaleFont(12),
                  color: selectedCategory === 'all' && !isInStockOnly ? '#FFFFFF' : '#2C2C2E',
                  fontFamily: selectedCategory === 'all' && !isInStockOnly ? typography.sansBold : typography.sansMedium,
                },
              ]}
            >
              {strings.catAll}
            </Text>
          </TouchableOpacity>

          {/* In Stock */}
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={() => setIsInStockOnly(!isInStockOnly)}
            style={[styles.filterPill, isInStockOnly && styles.activeFilterPill]}
          >
            <Text
              style={[
                styles.filterPillText,
                {
                  fontSize: scaleFont(12),
                  color: isInStockOnly ? '#FFFFFF' : '#2C2C2E',
                  fontFamily: isInStockOnly ? typography.sansBold : typography.sansMedium,
                },
              ]}
            >
              {strings.inStock}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 2-Column Product Grid for Best Sellers */}
        <View style={styles.productGrid}>
          {isLoading ? (
            <>
              <ProductGridCardSkeleton />
              <ProductGridCardSkeleton />
              <ProductGridCardSkeleton />
              <ProductGridCardSkeleton />
            </>
          ) : bestSellers.length === 0 ? (
            <View
              style={{
                width: '100%',
                backgroundColor: '#FFFFFF',
                borderRadius: scaleWidth(14),
                borderWidth: 1,
                borderColor: '#EFE7DA',
                padding: scaleWidth(20),
                alignItems: 'center',
                marginBottom: scaleHeight(14),
              }}
            >
              <Ionicons name="cube-outline" size={scaleFont(32)} color="#D99426" />
              <Text
                style={{
                  fontFamily: typography.serifBold,
                  fontSize: scaleFont(15),
                  color: colors.primary,
                  marginTop: scaleHeight(8),
                  textAlign: 'center',
                }}
              >
                No Store Items Found
              </Text>
              <Text
                style={{
                  fontFamily: typography.sansRegular,
                  fontSize: scaleFont(12),
                  color: '#6B7280',
                  marginTop: scaleHeight(4),
                  textAlign: 'center',
                }}
              >
                {searchQuery.trim() || selectedCategory !== 'all' || isInStockOnly
                  ? 'Try clearing search or category filters.'
                  : 'Store items added by Admin will appear here.'}
              </Text>
            </View>
          ) : (
            bestSellers.map((prod) => {
              const prodId = prod.id || prod._id || prod.title;
              const inCart = cartItems.find(
                (c) => (c.product.id || c.product._id || c.product.title) === prodId
              );

  return (
                <ProductCard
                  key={prodId}
                  product={prod}
                  quantity={inCart ? inCart.quantity : 0}
                  isWishlisted={favouriteIds.includes(prodId)}
                  onToggleWishlist={handleToggleFavourite}
                  onAddToCart={(p) => handleAddToCart(p)}
                  onIncrement={handleIncrement}
                  onDecrement={handleDecrement}
                  onProductPress={handleOpenProduct}
                  strings={strings}
                />
              );
            })
          )}
        </View>

        {/* Ritual Essentials Section */}
        {(isLoading || ritualEssentials.length > 0) && (
          <>
            <View style={[styles.sectionHeaderRow, { marginTop: 12 }]}>
              <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>
                {strings.ritualEssentials}
              </Text>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => {
                  setAllSamagriInitialCategory(storeMode === 'puja_samagri' ? 'samagri' : 'all');
                  setAllSamagriInitialTitle(strings.ritualEssentials);
                  pushView('all_samagri');
                }}
              >
                <Text style={[styles.viewAllText, { fontSize: scaleFont(12.5) }]}>
                  {strings.viewAll} ›
                </Text>
              </TouchableOpacity>
            </View>

            {/* 2-Column Product Grid for Ritual Essentials */}
            <View style={styles.productGrid}>
              {isLoading ? (
                <>
                  <ProductGridCardSkeleton />
                  <ProductGridCardSkeleton />
                </>
              ) : (
                ritualEssentials.map((prod) => {
                  const prodId = prod.id || prod._id || prod.title;
                  const inCart = cartItems.find(
                    (c) => (c.product.id || c.product._id || c.product.title) === prodId
                  );

      return (
                    <ProductCard
                      key={`ritual-${prodId}`}
                      product={prod}
                      quantity={inCart ? inCart.quantity : 0}
                      isWishlisted={favouriteIds.includes(prodId)}
                      onToggleWishlist={handleToggleFavourite}
                      onAddToCart={(p) => handleAddToCart(p)}
                      onIncrement={handleIncrement}
                      onDecrement={handleDecrement}
                      onProductPress={handleOpenProduct}
                      strings={strings}
                    />
                  );
                })
              )}
            </View>
          </>
        )}
        </View>
      </ScrollView>

      {/* Floating View Cart Pill */}
      <FloatingCartBar
        itemCount={totalCartCount}
        onPress={handleViewCart}
        strings={strings}
      />

      {/* Bottom Navigation Bar */}
      <BottomNavBar
        activeTab="shop"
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

      {renderSharedShopModals()}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FAFAF7',
  },
  scrollContainer: {
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  storeTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: -0.3,
  },
  sparkleIcon: {
    marginLeft: 6,
  },
  storeSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#6E6E73',
    marginTop: 2,
  },
  storeToggleContainer: {
    flexDirection: 'row',
    backgroundColor: '#F2ECE1',
    borderWidth: 1,
    borderColor: '#E6DECE',
  },
  storeToggleTab: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  storeToggleTabActive: {
    backgroundColor: colors.primary,
    elevation: 2,
    shadowColor: '#8B0D18',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  storeToggleText: {
    fontFamily: typography.sansMedium,
    color: '#666668',
    fontWeight: '600',
  },
  storeToggleTextActive: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    marginTop: 10,
    marginBottom: 8,
  },
  sectionTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
  },
  viewAllText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary,
    fontWeight: '600',
  },
  filterChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  filterPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E3DA',
    borderRadius: 18,
    paddingHorizontal: 12,
    paddingVertical: 5.5,
    marginRight: 7,
  },
  filterPillWithArrow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  activeFilterPill: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  outlineActivePill: {
    borderColor: colors.primary,
    backgroundColor: '#FFF8F8',
  },
  iconFilterPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E3DA',
    borderRadius: 18,
    width: 32,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterPillText: {
    letterSpacing: 0.1,
    color: '#2C2C2E',
  },
  productGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
});
