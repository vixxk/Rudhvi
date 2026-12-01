import React, { useState, useEffect, useMemo, useRef } from 'react';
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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import ShopHeader from './components/ShopHeader';
import ShopSearchBar from './components/ShopSearchBar';
import ShopHeroBanner from './components/ShopHeroBanner';
import ShopCategories from './components/ShopCategories';
import TrustStrip from './components/TrustStrip';
import ProductCard from './components/ProductCard';
import FloatingCartBar from './components/FloatingCartBar';
import CartView, { SavedAddress } from './components/CartView';
import AllSamagriView from './components/AllSamagriView';
import MyOrdersView from './components/MyOrdersView';
import FavouritesView from './components/FavouritesView';
import SortModal from '../VerifiedAstrologers/components/SortModal';
import BottomNavBar from '../UserDashboard/components/BottomNavBar';
import VoiceSearchModal from '../UserDashboard/components/VoiceSearchModal';
import { Product, CartItem } from '../../../types/product';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useResponsive } from '../../../theme/useResponsive';
import { getTranslation } from '../../../i18n/translations';
import { fetchProducts, createOrderApi, syncCartApi, fetchCartApi } from '../../../api/apiClient';
import { useNotifications } from '../../../context/NotificationContext';
import { useAuth } from '../../../context/AuthContext';
import { ProductCardSkeleton } from '../common/Skeleton';
import DivineConfirmModal from '../common/DivineConfirmModal';
import CheckoutConfirmationModal from './components/CheckoutConfirmationModal';
import OrderSuccessModal from './components/OrderSuccessModal';
import { resolveStoreImage } from '../../../utils/productImageUtils';

interface ShopScreenProps {
  onBackPress?: () => void;
  onNavigateHome?: () => void;
  onNavigateAstrologers?: () => void;
  onNavigatePuja?: () => void;
  onNavigateProfile?: () => void;
  onNavigateNotifications?: () => void;
  currentLanguage?: string;
  initialStoreMode?: 'puja_samagri' | 'spiritual_store';
  initialView?: 'store' | 'cart' | 'all_samagri' | 'my_orders' | 'favourites';
}

export default function ShopScreen({
  onBackPress,
  onNavigateHome,
  onNavigateAstrologers,
  onNavigatePuja,
  onNavigateProfile,
  onNavigateNotifications,
  currentLanguage = 'English',
  initialStoreMode = 'puja_samagri',
  initialView = 'store',
}: ShopScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const { addNotification, unreadCount } = useNotifications();
  const { user } = useAuth();

  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);

  const [storeMode, setStoreMode] = useState<'puja_samagri' | 'spiritual_store'>(initialStoreMode);

  useEffect(() => {
    if (initialStoreMode) {
      setStoreMode(initialStoreMode);
    }
  }, [initialStoreMode]);

  const [currentView, setCurrentView] = useState<'store' | 'cart' | 'all_samagri' | 'my_orders' | 'favourites'>(initialView);

  useEffect(() => {
    if (initialView) {
      setCurrentView(initialView);
    }
  }, [initialView]);
  const [allSamagriInitialCategory, setAllSamagriInitialCategory] = useState('all');
  const [allSamagriInitialTitle, setAllSamagriInitialTitle] = useState('');

  const [searchQuery, setSearchQuery] = useState('');
  const [isVoiceModalVisible, setIsVoiceModalVisible] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('all');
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
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [removeTarget, setRemoveTarget] = useState<{ id: string; title: string } | null>(null);
  const [favourites, setFavourites] = useState<Product[]>([]);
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
              rating: 4.8,
              reviewCount: 42,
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
      customerName: user?.fullName || (user as any)?.name || selectedAddress?.fullName || 'Devotee Customer',
      customerPhone: user?.mobileNumber || selectedAddress?.phoneNumber || '',
      customerEmail: user?.email || '',
      storeMode,
      items: updatedCart.map((item) => ({
        productId: item.product.id || (item.product as any)._id || item.product.title,
        title: item.product.title,
        price: Number(item.product.price) || 0,
        quantity: item.quantity,
        imageUrl: typeof item.product.imageUrl === 'string' ? item.product.imageUrl : '',
        category: item.product.category || storeMode,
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

  useEffect(() => {
    AsyncStorage.getItem(favouritesStorageKey)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setFavourites(parsed);
        } else {
          setFavourites([]);
        }
      })
      .catch(() => {});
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
    setSelectedCategory('all');
    if (allDbProducts.length > 0) {
      if (storeMode === 'spiritual_store') {
        setProducts(
          allDbProducts.filter(
            (p) =>
              p.category === 'rudraksha' ||
              p.category === 'bracelets' ||
              p.category === 'gemstones' ||
              p.category === 'crystals'
          )
        );
      } else {
        setProducts(
          allDbProducts.filter(
            (p) =>
              p.category === 'samagri' ||
              p.category === 'diyas' ||
              p.category === 'puja_kits' ||
              p.category === 'gangajal' ||
              !['rudraksha', 'bracelets', 'gemstones', 'crystals'].includes(p.category)
          )
        );
      }
    } else {
      setProducts([]);
    }
  }, [storeMode, allDbProducts]);

  const totalCartCount = useMemo(
    () => cartItems.reduce((acc, curr) => acc + curr.quantity, 0),
    [cartItems]
  );

  // Fetch from API with fallback
  useEffect(() => {
    let isMounted = true;
    const loadProducts = async () => {
      try {
        setIsLoading(true);
        const res = await fetchProducts();
        if (isMounted && res?.data && Array.isArray(res.data) && res.data.length > 0) {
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
        if (isMounted) setIsLoading(false);
      }
    };
    loadProducts();

  return () => {
      isMounted = false;
    };
  }, []);

  // Hardware Back button handling on mobile
  useEffect(() => {
    const handleHardwareBack = () => {
      if (isSortModalOpen) {
        setIsSortModalOpen(false);
        return true;
      }
      if (currentView === 'cart' || currentView === 'all_samagri') {
        setCurrentView('store');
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
      return false;
    };

    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);

  return () => backSub.remove();
  }, [isSortModalOpen, currentView, onBackPress, onNavigateHome]);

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

  const handleAddToCart = (product: Product) => {
    const prodId = product.id || product._id || product.title;
    const prev = cartItemsRef.current;
    const existingIdx = prev.findIndex(
      (item) => (item.product.id || item.product._id || item.product.title) === prodId
    );
    let next: CartItem[];
    if (existingIdx > -1) {
      next = [...prev];
      next[existingIdx] = {
        ...next[existingIdx],
        quantity: next[existingIdx].quantity + 1,
      };
    } else {
      next = [...prev, { product, quantity: 1 }];
    }
    commitCartUpdate(next);
  };

  const handleIncrement = (product: Product) => {
    handleAddToCart(product);
  };

  const handleDecrement = (product: Product) => {
    const prodId = product.id || product._id || product.title;
    const prev = cartItemsRef.current;
    const existing = prev.find(
      (item) => (item.product.id || item.product._id || item.product.title) === prodId
    );
    if (existing && existing.quantity <= 1) {
      setRemoveTarget({ id: prodId, title: product.title });
      return;
    }
    const existingIdx = prev.findIndex(
      (item) => (item.product.id || item.product._id || item.product.title) === prodId
    );
    if (existingIdx > -1) {
      const next = [...prev];
      next[existingIdx] = {
        ...next[existingIdx],
        quantity: next[existingIdx].quantity - 1,
      };
      commitCartUpdate(next);
    }
  };

  const handleRemove = (productId: string) => {
    const item = cartItemsRef.current.find(
      (i) => (i.product.id || i.product._id || i.product.title) === productId
    );
    const title = item ? item.product.title : 'this item';
    setRemoveTarget({ id: productId, title });
  };

  const confirmRemoveItem = () => {
    if (!removeTarget) return;
    const targetId = removeTarget.id;
    const next = cartItemsRef.current.filter(
      (i) => (i.product.id || i.product._id || i.product.title) !== targetId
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
    const deliveryFee = cartTotal >= 499 ? 0 : 49;
    const totalAmount = cartTotal >= 499 ? cartTotal : cartTotal + 49;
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
        })),
        subtotal,
        deliveryFee,
        totalAmount,
      };
      const res = await createOrderApi(orderPayload);
      // Clear local cart immediately so converted items cannot be re-synced as abandoned
      cartItemsRef.current = [];
      setCartItems([]);
      AsyncStorage.setItem(cartStorageKey, JSON.stringify([])).catch(() => {});
      try {
        const savedOrder = res?.data || {
          orderId: `ORD-${Date.now()}`,
          ...orderPayload,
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
    } catch (err) {
      console.warn('Order sync fallback:', err);
    } finally {
      setIsPlacingOrder(false);
      setShowCheckoutModal(false);
    }

    // Trigger real app notification
    addNotification({
      title: 'Order Placed with Blessings! 📦',
      message: `Your sacred order for ${count} item(s) (₹${totalAmount.toLocaleString('en-IN')}) has been confirmed. Our Vedic pandits will energize your items with sacred mantras.`,
      type: 'order',
      actionRoute: 'shop',
      iconName: 'cube-outline',
      iconColor: '#1976D2',
    }).catch(() => {});

    // Open Celebratory Order Success Modal
    setLastPlacedOrderInfo({
      itemsCount: count,
      totalAmount,
      deliveryAddress: addr,
    });
    setShowOrderSuccessModal(true);
  };

  const handleCloseOrderSuccess = () => {
    setShowOrderSuccessModal(false);
    cartItemsRef.current = [];
    setCartItems([]);
    AsyncStorage.setItem(cartStorageKey, JSON.stringify([])).catch(() => {});
    setCurrentView('store');
  };

  const handleViewCart = () => {
    setCurrentView('cart');
  };

  const handleTabPress = (tabId: string) => {
    if (tabId === 'home' && onNavigateHome) onNavigateHome();
    else if (tabId === 'astrologer' && onNavigateAstrologers) onNavigateAstrologers();
    else if (tabId === 'puja' && onNavigatePuja) onNavigatePuja();
    else if (tabId === 'shop') {
      if (currentView === 'cart') setCurrentView('store');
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
  const cartDeliveryFee = cartSubtotal >= 499 ? 0 : 49;
  const cartTotalPayable = cartSubtotal >= 499 ? cartSubtotal : cartSubtotal + 49;

  const renderSharedShopModals = () => (
    <>
      {removeConfirmModal}

      {/* Checkout Confirmation Modal */}
      <CheckoutConfirmationModal
        visible={showCheckoutModal}
        onClose={() => setShowCheckoutModal(false)}
        onConfirm={handleConfirmOrder}
        itemsCount={totalCartCount}
        subtotal={cartSubtotal}
        deliveryFee={cartDeliveryFee}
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

  if (currentView === 'cart') {
    return (
      <>
        <CartView
          cartItems={cartItems}
          onBackPress={() => setCurrentView('store')}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
          onRemove={handleRemove}
          onClearCart={handleClearCart}
          onCheckout={handleCheckout}
          onStartShopping={() => setCurrentView('store')}
          addresses={savedAddresses}
          selectedAddress={selectedAddress}
          onSelectAddress={handleSelectAddress}
          onAddAddress={handleAddAddress}
          onDeleteAddress={handleDeleteAddress}
          strings={strings}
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
          cartCount={totalCartCount}
          cartItems={cartItems}
          onBackPress={() => setCurrentView('store')}
          onCartPress={() => setCurrentView('cart')}
          onAddToCart={handleAddToCart}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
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
        onBackPress={() => {
          if (initialView === 'my_orders' && onBackPress) {
            onBackPress();
          } else {
            setCurrentView('store');
          }
        }}
        onBrowseStore={() => setCurrentView('store')}
      />
    );
  }

  if (currentView === 'favourites') {
    return (
      <>
        <FavouritesView
          favourites={favourites}
          cartItems={cartItems}
          cartCount={totalCartCount}
          onBackPress={() => {
            if (initialView === 'favourites' && onBackPress) {
              onBackPress();
            } else {
              setCurrentView('store');
            }
          }}
          onExploreStore={() => setCurrentView('store')}
          onCartPress={() => setCurrentView('cart')}
          onAddToCart={handleAddToCart}
          onIncrement={handleIncrement}
          onDecrement={handleDecrement}
          onToggleWishlist={handleToggleFavourite}
          strings={strings}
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
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContainer,
          { paddingBottom: Math.max(insets.bottom, 16) + 120 },
        ]}
      >
        {/* Title Section */}
        <View style={styles.titleRow}>
          <Text style={[styles.storeTitle, { fontSize: scaleFont(23) }]}>
            {storeMode === 'spiritual_store' ? strings.spiritualStoreTitle : strings.storeTitle}
          </Text>
          <Ionicons
            name="sparkles"
            size={scaleFont(15)}
            color="#E5A93C"
            style={{ marginLeft: scaleWidth(6) }}
          />
        </View>

        <Text style={[styles.storeSubtitle, { fontSize: scaleFont(12.5) }]}>
          {storeMode === 'spiritual_store' ? strings.spiritualStoreSubtitle : strings.storeSubtitle}
        </Text>

        {/* Store Tabs Toggle: Puja Samagri | Spiritual Store */}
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
            onPress={() => setStoreMode('puja_samagri')}
            style={[
              styles.storeToggleTab,
              storeMode === 'puja_samagri' && styles.storeToggleTabActive,
              { borderRadius: scaleWidth(8), paddingVertical: scaleHeight(8) },
            ]}
          >
            <Text
              style={[
                styles.storeToggleText,
                storeMode === 'puja_samagri' && styles.storeToggleTextActive,
                { fontSize: scaleFont(12.5) },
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
              { borderRadius: scaleWidth(8), paddingVertical: scaleHeight(8) },
            ]}
          >
            <Text
              style={[
                styles.storeToggleText,
                storeMode === 'spiritual_store' && styles.storeToggleTextActive,
                { fontSize: scaleFont(12.5) },
              ]}
            >
              {strings.tabSpiritualStore}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Search Bar */}
        <View style={{ marginTop: scaleWidth(10) }}>
          <ShopSearchBar
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={
              storeMode === 'spiritual_store'
                ? strings.searchSpiritualPlaceholder
                : strings.storeSearchPlaceholder
            }
            onMicPress={() => setIsVoiceModalVisible(true)}
          />
        </View>

        {/* Hero Banner (Puja Samagri) */}
        {storeMode === 'puja_samagri' && (
          <View style={{ marginTop: scaleWidth(14) }}>
            <ShopHeroBanner
              onShopNowPress={() => {
                setAllSamagriInitialCategory('all');
                setAllSamagriInitialTitle(strings.heroEverythingPuja);
                setCurrentView('all_samagri');
              }}
              strings={strings}
            />
          </View>
        )}

        {/* Shop By Category */}
        <View style={{ marginTop: scaleWidth(14) }}>
          <ShopCategories
            selectedCategory={selectedCategory}
            onSelectCategory={setSelectedCategory}
            storeMode={storeMode}
            onViewAllPress={() => {
              setAllSamagriInitialCategory('all');
              setAllSamagriInitialTitle(
                storeMode === 'spiritual_store' ? strings.tabSpiritualStore : strings.shopByCategory
              );
              setCurrentView('all_samagri');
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
              setCurrentView('all_samagri');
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
              <ProductCardSkeleton />
              <ProductCardSkeleton />
              <ProductCardSkeleton />
              <ProductCardSkeleton />
            </>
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
                  onAddToCart={handleAddToCart}
                  onIncrement={handleIncrement}
                  onDecrement={handleDecrement}
                  strings={strings}
                />
              );
            })
          )}
        </View>

        {/* Ritual Essentials Section */}
        <View style={[styles.sectionHeaderRow, { marginTop: 12 }]}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFont(18) }]}>
            {strings.ritualEssentials}
          </Text>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => {
              setAllSamagriInitialCategory(storeMode === 'spiritual_store' ? 'all' : 'samagri');
              setAllSamagriInitialTitle(strings.ritualEssentials);
              setCurrentView('all_samagri');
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
              <ProductCardSkeleton />
              <ProductCardSkeleton />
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
                  onAddToCart={handleAddToCart}
                  onIncrement={handleIncrement}
                  onDecrement={handleDecrement}
                  strings={strings}
                />
              );
            })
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
