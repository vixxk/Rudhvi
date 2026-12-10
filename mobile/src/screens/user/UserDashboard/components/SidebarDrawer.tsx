import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  Modal,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  Animated,
  TouchableWithoutFeedback,
  Alert,
  Share,
  Platform,
  StatusBar,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import SunLogo from './SunLogo';
import LotusIcon from './LotusIcon';
import SignOutModal from '../../common/SignOutModal';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';
import { getTranslation, TranslationDictionary } from '../../../../i18n/translations';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { getAiFeatureTranslation } from '../../../../i18n/aiFeatureTranslations';
import {
  fetchUserPujaBookings,
  fetchUserOrdersApi,
  fetchUserKundlisApi,
} from '../../../../api/apiClient';
import { loadAllWishlistsSummary } from '../../../../utils/wishlistStorage';

import { useWallet } from '../../../../context/WalletContext';
import { useNotifications } from '../../../../context/NotificationContext';

export interface SidebarDrawerProps {
  visible: boolean;
  onClose: () => void;
  onNavigateProfile?: () => void;
  onNavigateSettings?: () => void;
  onNavigatePujaBooking?: (step?: 'explore' | 'my_bookings') => void;
  onNavigateChadhava?: (step?: 'explore' | 'my_bookings') => void;
  onNavigateSubscriptions?: () => void;
  onNavigateVerifiedAstrologers?: () => void;
  onNavigateAiAstrologer?: () => void;
  onNavigateShop?: (mode?: 'all' | 'puja_samagri' | 'spiritual_store') => void;
  onNavigatePalmReading?: () => void;
  onNavigateRashifal?: () => void;
  onNavigateKundli?: () => void;
  onNavigateOldOrders?: () => void;
  onNavigateSavedItems?: () => void;
  onNavigateSavedKundlis?: () => void;
  onNavigateTransactions?: () => void;
  onNavigateRecharge?: () => void;
  onNavigateNotifications?: () => void;
  onNavigateAstrologerLogin?: () => void;
  onNavigateLogin?: () => void;
  onNavigateSignUp?: () => void;
  onSignOut?: () => void;
  currentUser?: any;
  currentLanguage?: string;
}

interface PujaHistoryItem {
  id: string;
  title: string;
  temple: string;
  date: string;
  pandit: string;
  status: 'scheduled' | 'completed' | 'prasad_dispatched';
  prasad: string;
  price: string;
}

interface OldOrderItem {
  id: string;
  orderNumber: string;
  items: string;
  date: string;
  total: string;
  status: 'delivered' | 'in_transit';
}

interface SavedItem {
  id: string;
  title: string;
  type: 'puja' | 'product' | 'astrologer';
  subtitle: string;
  priceOrRating: string;
}

interface SavedKundliItem {
  id: string;
  name: string;
  relation: string;
  rashi: string;
  nakshatra: string;
  dob: string;
}

export default function SidebarDrawer({
  visible,
  onClose,
  onNavigateProfile,
  onNavigateSettings,
  onNavigatePujaBooking,
  onNavigateChadhava,
  onNavigateSubscriptions,
  onNavigateVerifiedAstrologers,
  onNavigateAiAstrologer,
  onNavigateShop,
  onNavigatePalmReading,
  onNavigateRashifal,
  onNavigateKundli,
  onNavigateOldOrders,
  onNavigateSavedItems,
  onNavigateSavedKundlis,
  onNavigateTransactions,
  onNavigateRecharge,
  onNavigateNotifications,
  onNavigateAstrologerLogin,
  onNavigateLogin,
  onNavigateSignUp,
  onSignOut,
  currentUser,
  currentLanguage = 'English',
}: SidebarDrawerProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();
  const strings: TranslationDictionary = getTranslation(currentLanguage);
  const revStrings = getRevisionTranslation(currentLanguage);
  const aiStrings = getAiFeatureTranslation(currentLanguage);
  const { balance } = useWallet();
  const { unreadCount } = useNotifications();

  const [signOutModalVisible, setSignOutModalVisible] = useState(false);

  const drawerWidth = Math.min(width * 0.82, 340);
  const slideAnim = useRef(new Animated.Value(-drawerWidth)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  // Active sub-sheet inside drawer
  const [activeSheet, setActiveSheet] = useState<
    'none' | 'pujas' | 'orders' | 'saved' | 'kundlis' | 'support'
  >('none');
  const [pujaFilter, setPujaFilter] = useState<'all' | 'scheduled' | 'completed'>('all');

  // Real Dynamic Counts & Data
  const [pujaBookingsCount, setPujaBookingsCount] = useState<number>(0);
  const [chadhavaBookingsCount, setChadhavaBookingsCount] = useState<number>(0);
  const [pujaHistoryList, setPujaHistoryList] = useState<PujaHistoryItem[]>([]);
  const [myOrdersCount, setMyOrdersCount] = useState<number>(0);
  const [oldOrdersList, setOldOrdersList] = useState<OldOrderItem[]>([]);
  const [savedItemsCount, setSavedItemsCount] = useState<number>(0);
  const [savedItemsList, setSavedItemsList] = useState<SavedItem[]>([]);
  const [savedKundlisCount, setSavedKundlisCount] = useState<number>(0);
  const [savedKundlis, setSavedKundlis] = useState<SavedKundliItem[]>([]);

  useEffect(() => {
    if (!visible) return;
    let isMounted = true;
    async function loadDrawerCounts() {
      try {
        const userEmail = currentUser?.email || currentUser?.mobileNumber || '';
        const userId = currentUser?.userId || currentUser?._id || 'default_user';

        // 1. Puja bookings & Chadhava offerings history
        try {
          const pujaRes = await fetchUserPujaBookings(userId, currentUser?.mobileNumber || undefined);
          const list = pujaRes?.data?.bookings || pujaRes?.data || [];
          if (isMounted && Array.isArray(list)) {
            const chadhavaOnly = list.filter((b: any) => String(b.moduleType || '').toLowerCase() === 'chadhava');
            const pujaOnly = list.filter((b: any) => String(b.moduleType || '').toLowerCase() !== 'chadhava');
            setPujaBookingsCount(pujaOnly.length);
            setChadhavaBookingsCount(chadhavaOnly.length);
            setPujaHistoryList(
              pujaOnly.map((b: any, idx: number) => ({
                id: String(b._id || b.bookingId || `ph-${idx}`),
                title: b.pujaTitle || '',
                temple: b.templeLocation || '',
                date: b.pujaDate || (b.createdAt ? new Date(b.createdAt).toLocaleDateString('en-IN') : ''),
                pandit: b.assignedPanditName || b.panditName || '',
                status: b.status === 'completed' ? 'completed' : 'scheduled',
                prasad: b.requiresShipping ? 'Prasad Delivery' : 'Online Sankalp',
                price: `₹ ${Number(b.totalAmount || 0).toLocaleString('en-IN')}`,
              }))
            );
          }
        } catch {}

        // 2. Orders
        try {
          let orderList: any[] = [];
          const userPhone = currentUser?.mobileNumber || '';

          const ordersRes = await fetchUserOrdersApi(userId, userPhone);
          const list = ordersRes?.data?.orders || ordersRes?.data || [];
          if (Array.isArray(list) && list.length > 0) {
            orderList = list;
          }

          if (orderList.length === 0 && userId !== 'default_user') {
            try {
              const fallbackRes = await fetchUserOrdersApi('default_user', userPhone);
              const fList = fallbackRes?.data?.orders || fallbackRes?.data || [];
              if (Array.isArray(fList) && fList.length > 0) {
                orderList = fList;
              }
            } catch {}
          }

          if (orderList.length === 0 && userEmail) {
            try {
              const emailRes = await fetchUserOrdersApi(userEmail);
              const fList = emailRes?.data?.orders || emailRes?.data || [];
              if (Array.isArray(fList) && fList.length > 0) {
                orderList = fList;
              }
            } catch {}
          }

          if (orderList.length === 0) {
            try {
              const localKeys = [`@rudhvi_orders_${userId}`, '@rudhvi_orders_default_user', '@rudhvi_orders'];
              for (const k of localKeys) {
                const raw = await AsyncStorage.getItem(k);
                if (raw) {
                  const parsed = JSON.parse(raw);
                  if (Array.isArray(parsed) && parsed.length > 0) {
                    orderList = parsed;
                    break;
                  }
                }
              }
            } catch {}
          }

          if (isMounted) {
            setMyOrdersCount(orderList.length);
            setOldOrdersList(
              orderList.map((o: any, idx: number) => ({
                id: String(o._id || o.orderId || `ord-${idx}`),
                orderNumber: String(o.orderId || o.orderNumber || o._id || '').slice(-8).toUpperCase(),
                items: Array.isArray(o.items)
                  ? o.items.map((it: any) => `${it.title || ''}${it.quantity > 1 ? ` ×${it.quantity}` : ''}`).filter(Boolean).join(', ')
                  : '',
                date: o.createdAt ? new Date(o.createdAt).toLocaleDateString('en-IN') : '',
                total: `₹ ${Number(o.totalAmount || 0).toLocaleString('en-IN')}`,
                status: o.status === 'delivered' ? 'delivered' : 'in_transit',
              }))
            );
          }
        } catch (err) {
          console.warn('Orders count load error:', err);
        }

        // 3. Unified Wishlist (Store Favourites + Pujas + Chadhavas)
        try {
          const summary = await loadAllWishlistsSummary(userId);
          if (isMounted) {
            setSavedItemsCount(summary.totalCount);
            const combined: SavedItem[] = [
              ...(summary.pujaWishlist || []).map((p: any, i: number) => ({
                id: `pw-${p.id || i}`,
                title: p.title || '',
                type: 'puja' as const,
                subtitle: p.templeLocation || p.subtitle || '',
                priceOrRating: p.price ? `₹ ${Number(p.price).toLocaleString('en-IN')}` : '',
              })),
              ...(summary.chadhavaWishlist || []).map((c: any, i: number) => ({
                id: `cw-${c.id || i}`,
                title: c.title || '',
                type: 'puja' as const,
                subtitle: c.templeLocation || c.subtitle || '',
                priceOrRating: c.price ? `₹ ${Number(c.price).toLocaleString('en-IN')}` : '',
              })),
              ...(summary.shopFavourites || []).map((pr: any, i: number) => ({
                id: `sw-${pr._id || pr.id || i}`,
                title: pr.title || '',
                type: 'product' as const,
                subtitle: pr.subtitle || pr.category || '',
                priceOrRating: pr.price ? `₹ ${Number(pr.price).toLocaleString('en-IN')}` : '',
              })),
            ];
            setSavedItemsList(combined);
          }
        } catch {}

        // 4. Saved Kundlis (Live Backend API + AsyncStorage fallback)
        try {
          let loadedKundlis: SavedKundliItem[] = [];
          try {
            const apiRes = await fetchUserKundlisApi(userId);
            const rawList = Array.isArray(apiRes?.data) ? apiRes.data : [];
            if (rawList.length > 0) {
              loadedKundlis = rawList.map((k: any, idx: number) => ({
                id: k._id || `kd-${idx}`,
                name: k.name || 'Devotee',
                relation: k.relation || 'Saved Chart',
                rashi: k.rashi || k.ascendant || 'Vedic Chart',
                nakshatra: k.nakshatra || '—',
                dob: `${k.dateOfBirth || ''} ${k.birthTime || ''} ${k.birthPeriod || ''}${
                  k.birthPlace?.city ? ` • ${k.birthPlace.city}` : ''
                }`.trim(),
              }));
            }
          } catch {}

          if (loadedKundlis.length === 0) {
            const kundliKeys = [`@rudhvi_saved_kundlis_${userId}`, `@rudhvi_saved_kundlis`];
            for (const k of kundliKeys) {
              const kundliStr = await AsyncStorage.getItem(k);
              if (kundliStr) {
                const parsed = JSON.parse(kundliStr);
                if (Array.isArray(parsed) && parsed.length > 0) {
                  loadedKundlis = parsed.map((item: any, idx: number) => ({
                    id: item._id || item.id || `local-${idx}`,
                    name: item.name || 'Devotee',
                    relation: item.relation || 'Saved Chart',
                    rashi: item.rashi || 'Vedic Chart',
                    nakshatra: item.nakshatra || '—',
                    dob: `${item.dateOfBirth || item.dob || ''} ${item.birthTime || ''}`.trim(),
                  }));
                  break;
                }
              }
            }
          }

          if (isMounted) {
            setSavedKundlis(loadedKundlis);
            setSavedKundlisCount(loadedKundlis.length);
          }
        } catch {}
      } catch (err) {
        console.warn('Error loading drawer counts:', err);
      }
    }
    loadDrawerCounts();
    return () => {
      isMounted = false;
    };
  }, [visible, currentUser]);

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 260,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 260,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: -drawerWidth,
          duration: 220,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 220,
          useNativeDriver: true,
        }),
      ]).start();
      setActiveSheet('none');
    }
  }, [visible, drawerWidth, slideAnim, fadeAnim]);

  const handleClose = () => {
    Animated.parallel([
      Animated.timing(slideAnim, {
        toValue: -drawerWidth,
        duration: 200,
        useNativeDriver: true,
      }),
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }),
    ]).start(() => {
      onClose();
    });
  };

  const handleShareApp = async () => {
    try {
      await Share.share({
        message:
          'Experience sacred online Pujas, authentic energized Rudraksha, and guidance from verified Vedic Astrologers on Rudhvi app: https://rudhvi.com/app',
        title: 'Rudhvi - Vedic Pujas & Spiritual Astrology',
      });
    } catch {
      // ignore
    }
  };

  const filteredPujas = pujaHistoryList.filter((p) => {
    if (pujaFilter === 'scheduled') return p.status === 'scheduled';
    if (pujaFilter === 'completed') return p.status === 'completed' || p.status === 'prasad_dispatched';
    return true;
  });

  const topInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 24) : 20
  );

  return (
    <>
      <Modal
        visible={visible}
      transparent
      animationType="none"
      statusBarTranslucent={true}
      onRequestClose={handleClose}
    >
      <View style={styles.modalRoot}>
        {/* Semi-transparent Backdrop */}
        <TouchableWithoutFeedback onPress={handleClose}>
          <Animated.View style={[styles.backdrop, { opacity: fadeAnim }]} />
        </TouchableWithoutFeedback>

        {/* Sliding Drawer Container */}
        <Animated.View
          style={[
            styles.drawerContent,
            {
              width: drawerWidth,
              paddingTop: 0,
              paddingBottom: 0,
              transform: [{ translateX: slideAnim }],
            },
          ]}
        >
          {/* Top User Profile Bar */}
          <View
            style={[
              styles.profileCard,
              {
                paddingHorizontal: scaleWidth(16),
                paddingTop: topInset + scaleHeight(8),
                paddingBottom: scaleHeight(14),
              },
            ]}
          >
            <View style={styles.avatarRow}>
              <View
                style={[
                  styles.avatarRing,
                  {
                    width: scaleWidth(52),
                    height: scaleWidth(52),
                    borderRadius: scaleWidth(26),
                  },
                ]}
              >
                <SunLogo size={scaleFont(28)} color={colors.gold} />
              </View>

              <View style={[styles.avatarInfo, { marginLeft: scaleWidth(12) }]}>
                <View style={styles.nameRow}>
                  <Text style={[styles.userName, { fontSize: scaleFont(16) }]}>
                    {currentUser?.fullName || 'Aditya Sharma'}
                  </Text>
                </View>

                <Text style={[styles.userContact, { fontSize: scaleFont(11.5) }]}>
                  {currentUser?.mobileNumber ? `+91 ${currentUser.mobileNumber}` : '+91 98765 43210'}
                </Text>
              </View>

              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleClose}
                style={[styles.closeIconBtn, { width: scaleWidth(32), height: scaleWidth(32) }]}
                hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                accessibilityRole="button"
                accessibilityLabel="Close menu"
              >
                <Ionicons name="close" size={scaleFont(20)} color="#1C1C1E" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Drawer Scrollable Navigation Items */}
          <ScrollView
            showsVerticalScrollIndicator={false}
            style={{ flex: 1 }}
            contentContainerStyle={[
              styles.scrollList,
              {
                paddingHorizontal: scaleWidth(14),
                paddingBottom: scaleHeight(24),
              },
            ]}
          >
            {/* Quick Wallet & Recharge Card */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => {
                handleClose();
                if (onNavigateRecharge) onNavigateRecharge();
              }}
              style={[
                styles.drawerWalletCard,
                {
                  marginTop: scaleHeight(10),
                  padding: scaleWidth(12),
                  borderRadius: scaleWidth(12),
                },
              ]}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <View
                  style={[
                    styles.walletIconCircle,
                    {
                      width: scaleWidth(34),
                      height: scaleWidth(34),
                      borderRadius: scaleWidth(17),
                    },
                  ]}
                >
                  <Ionicons name="wallet-outline" size={scaleFont(18)} color="#FFFFFF" />
                </View>
                <View style={{ marginLeft: scaleWidth(10) }}>
                  <Text style={[styles.drawerWalletLabel, { fontSize: scaleFont(11) }]}>
                    RUDHVI WALLET
                  </Text>
                  <Text style={[styles.drawerWalletBalance, { fontSize: scaleFont(15) }]}>
                    ₹{balance}
                  </Text>
                </View>
              </View>

              <View
                style={[
                  styles.rechargePillButton,
                  {
                    paddingHorizontal: scaleWidth(10),
                    paddingVertical: scaleHeight(4),
                    borderRadius: scaleWidth(12),
                  },
                ]}
              >
                <Text style={[styles.rechargePillText, { fontSize: scaleFont(11.5) }]}>
                  + Recharge
                </Text>
              </View>
            </TouchableOpacity>

            {/* SECTION 1: MY SACRED ACTIVITY */}
            <Text
              style={[
                styles.sectionHeading,
                {
                  fontSize: scaleFont(11.5),
                  marginTop: scaleHeight(12),
                  marginBottom: scaleHeight(6),
                },
              ]}
            >
              {strings.mySpiritualJourney?.toUpperCase() || 'MY SPIRITUAL JOURNEY'}
            </Text>

            {/* Puja Bookings */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                onClose();
                onNavigatePujaBooking?.('my_bookings');
              }}
              style={[styles.menuItem, { paddingVertical: scaleHeight(10.5) }]}
            >
              <View
                style={[
                  styles.iconWrap,
                  {
                    backgroundColor: 'rgba(217, 148, 38, 0.12)',
                    width: scaleWidth(36),
                    height: scaleWidth(36),
                    borderRadius: scaleWidth(10),
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name="temple-hindu-outline"
                  size={scaleFont(19)}
                  color={colors.goldDark}
                />
              </View>

              <View style={[styles.menuItemTextCol, { marginLeft: scaleWidth(12) }]}>
                <Text style={[styles.menuItemTitle, { fontSize: scaleFont(13) }]}>
                  {strings.historyOfPujas || 'Puja Bookings'}
                </Text>
                <Text style={[styles.menuItemSubtitle, { fontSize: scaleFont(10.5) }]}>
                  Past & scheduled consecrated rituals
                </Text>
              </View>

              <View
                style={[
                  styles.countBadge,
                  {
                    backgroundColor: 'rgba(158, 27, 34, 0.08)',
                    borderRadius: scaleWidth(12),
                    paddingHorizontal: scaleWidth(8),
                    paddingVertical: scaleHeight(2),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.countBadgeText,
                    { fontSize: scaleFont(10.5), color: colors.primary },
                  ]}
                >
                  {pujaBookingsCount}
                </Text>
              </View>
            </TouchableOpacity>

            {/* My Chadhavas History */}
            {onNavigateChadhava && (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  onClose();
                  onNavigateChadhava('my_bookings');
                }}
                style={[styles.menuItem, { paddingVertical: scaleHeight(10.5) }]}
              >
                <View
                  style={[
                    styles.iconWrap,
                    {
                      backgroundColor: 'rgba(217, 148, 38, 0.14)',
                      width: scaleWidth(36),
                      height: scaleWidth(36),
                      borderRadius: scaleWidth(10),
                    },
                  ]}
                >
                  <Ionicons name="flower-outline" size={scaleFont(18)} color={colors.goldDark} />
                </View>

                <View style={[styles.menuItemTextCol, { marginLeft: scaleWidth(12) }]}>
                  <Text style={[styles.menuItemTitle, { fontSize: scaleFont(13) }]}>
                    {revStrings.myOfferingsTitle}
                  </Text>
                  <Text style={[styles.menuItemSubtitle, { fontSize: scaleFont(10.5) }]}>
                    {revStrings.myChadhavasSubtitle}
                  </Text>
                </View>
                <View
                  style={[
                    styles.countBadge,
                    {
                      backgroundColor: 'rgba(158, 27, 34, 0.08)',
                      borderRadius: scaleWidth(12),
                      paddingHorizontal: scaleWidth(8),
                      paddingVertical: scaleHeight(2),
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.countBadgeText,
                      { fontSize: scaleFont(10.5), color: colors.primary },
                    ]}
                  >
                    {chadhavaBookingsCount}
                  </Text>
                </View>
              </TouchableOpacity>
            )}

            {/* My Subscriptions */}
            {onNavigateSubscriptions && (
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => {
                  onClose();
                  onNavigateSubscriptions();
                }}
                style={[styles.menuItem, { paddingVertical: scaleHeight(10.5) }]}
              >
                <View
                  style={[
                    styles.iconWrap,
                    {
                      backgroundColor: 'rgba(158, 27, 34, 0.08)',
                      width: scaleWidth(36),
                      height: scaleWidth(36),
                      borderRadius: scaleWidth(10),
                    },
                  ]}
                >
                  <Ionicons name="repeat-outline" size={scaleFont(18)} color={colors.primary} />
                </View>

                <View style={[styles.menuItemTextCol, { marginLeft: scaleWidth(12) }]}>
                  <Text style={[styles.menuItemTitle, { fontSize: scaleFont(13) }]}>
                    {revStrings.mySubscriptions}
                  </Text>
                  <Text style={[styles.menuItemSubtitle, { fontSize: scaleFont(10.5) }]}>
                    {revStrings.cancelAnytime}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={scaleFont(16)} color="#94A3B8" />
              </TouchableOpacity>
            )}

            {/* My Orders */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                onClose();
                onNavigateOldOrders?.();
              }}
              style={[styles.menuItem, { paddingVertical: scaleHeight(10.5) }]}
            >
              <View
                style={[
                  styles.iconWrap,
                  {
                    backgroundColor: 'rgba(158, 27, 34, 0.1)',
                    width: scaleWidth(36),
                    height: scaleWidth(36),
                    borderRadius: scaleWidth(10),
                  },
                ]}
              >
                <Ionicons name="bag-handle-outline" size={scaleFont(18)} color={colors.primary} />
              </View>

              <View style={[styles.menuItemTextCol, { marginLeft: scaleWidth(12) }]}>
                <Text style={[styles.menuItemTitle, { fontSize: scaleFont(13) }]}>
                  {strings.myOrders || strings.oldOrders || 'My Orders'}
                </Text>
                <Text style={[styles.menuItemSubtitle, { fontSize: scaleFont(10.5) }]}>
                  Rudraksha, samagri kits & malas
                </Text>
              </View>

              <View
                style={[
                  styles.countBadge,
                  {
                    backgroundColor: 'rgba(158, 27, 34, 0.08)',
                    borderRadius: scaleWidth(12),
                    paddingHorizontal: scaleWidth(8),
                    paddingVertical: scaleHeight(2),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.countBadgeText,
                    { fontSize: scaleFont(10.5), color: colors.primary },
                  ]}
                >
                  {myOrdersCount}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Saved Items */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                onClose();
                onNavigateSavedItems?.();
              }}
              style={[styles.menuItem, { paddingVertical: scaleHeight(10.5) }]}
            >
              <View
                style={[
                  styles.iconWrap,
                  {
                    backgroundColor: 'rgba(229, 57, 53, 0.1)',
                    width: scaleWidth(36),
                    height: scaleWidth(36),
                    borderRadius: scaleWidth(10),
                  },
                ]}
              >
                <Ionicons name="heart-outline" size={scaleFont(18)} color="#E53935" />
              </View>

              <View style={[styles.menuItemTextCol, { marginLeft: scaleWidth(12) }]}>
                <Text style={[styles.menuItemTitle, { fontSize: scaleFont(13) }]}>
                  {strings.savedThings || 'Wishlist'}
                </Text>
                <Text style={[styles.menuItemSubtitle, { fontSize: scaleFont(10.5) }]}>
                  Wishlisted pujas, astrologers & samagri
                </Text>
              </View>

              <View
                style={[
                  styles.countBadge,
                  {
                    backgroundColor: 'rgba(229, 57, 53, 0.08)',
                    borderRadius: scaleWidth(12),
                    paddingHorizontal: scaleWidth(8),
                    paddingVertical: scaleHeight(2),
                  },
                ]}
              >
                <Text
                  style={[
                    styles.countBadgeText,
                    { fontSize: scaleFont(10.5), color: '#E53935' },
                  ]}
                >
                  {savedItemsCount}
                </Text>
              </View>
            </TouchableOpacity>

            {/* Transaction History */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                onClose();
                onNavigateTransactions?.();
              }}
              style={[styles.menuItem, { paddingVertical: scaleHeight(10.5) }]}
            >
              <View
                style={[
                  styles.iconWrap,
                  {
                    backgroundColor: 'rgba(158, 27, 34, 0.1)',
                    width: scaleWidth(36),
                    height: scaleWidth(36),
                    borderRadius: scaleWidth(10),
                  },
                ]}
              >
                <Ionicons name="receipt-outline" size={scaleFont(18)} color="#9E1B22" />
              </View>

              <View style={[styles.menuItemTextCol, { marginLeft: scaleWidth(12) }]}>
                <Text style={[styles.menuItemTitle, { fontSize: scaleFont(13) }]}>
                  {strings.transactionHistory || 'Transaction History'}
                </Text>
                <Text style={[styles.menuItemSubtitle, { fontSize: scaleFont(10.5) }]}>
                  Wallet recharges & consultation records
                </Text>
              </View>

              <Ionicons name="chevron-forward" size={scaleFont(16)} color="#94A3B8" />
            </TouchableOpacity>

            <View style={[styles.divider, { marginVertical: scaleHeight(10) }]} />

            {/* SECTION 2: SACRED SERVICES */}
            <Text
              style={[
                styles.sectionHeading,
                {
                  fontSize: scaleFont(11.5),
                  marginBottom: scaleHeight(6),
                },
              ]}
            >
              {strings.servicesTitle?.toUpperCase() || 'SACRED SERVICES'}
            </Text>

            {/* Book a Puja */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                handleClose();
                if (onNavigatePujaBooking) onNavigatePujaBooking();
              }}
              style={[styles.menuItem, { paddingVertical: scaleHeight(9.5) }]}
            >
              <LotusIcon size={scaleFont(18)} color={colors.primary} />
              <Text
                style={[styles.simpleMenuText, { marginLeft: scaleWidth(12), fontSize: scaleFont(13) }]}
              >
                Book Online Puja
              </Text>
              <Ionicons name="chevron-forward" size={scaleFont(14)} color="#C7C7CC" style={styles.chevron} />
            </TouchableOpacity>

            {/* Verified Astrologers */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                handleClose();
                if (onNavigateVerifiedAstrologers) onNavigateVerifiedAstrologers();
              }}
              style={[styles.menuItem, { paddingVertical: scaleHeight(9.5) }]}
            >
              <Ionicons name="people-outline" size={scaleFont(18)} color={colors.primary} />
              <Text
                style={[styles.simpleMenuText, { marginLeft: scaleWidth(12), fontSize: scaleFont(13) }]}
              >
                Consult Astrologers
              </Text>
              <Ionicons name="chevron-forward" size={scaleFont(14)} color="#C7C7CC" style={styles.chevron} />
            </TouchableOpacity>

            {/* AI Vedic Astrologer */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                handleClose();
                if (onNavigateAiAstrologer) onNavigateAiAstrologer();
              }}
              style={[styles.menuItem, { paddingVertical: scaleHeight(9.5) }]}
            >
              <Ionicons name="planet-outline" size={scaleFont(18)} color={colors.primary} />
              <Text
                style={[styles.simpleMenuText, { marginLeft: scaleWidth(12), fontSize: scaleFont(13) }]}
              >
                AI Vedic Astrologer
              </Text>
              <Ionicons name="chevron-forward" size={scaleFont(14)} color="#C7C7CC" style={styles.chevron} />
            </TouchableOpacity>

            {/* Sacred Store */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                handleClose();
                if (onNavigateShop) onNavigateShop('all');
              }}
              style={[styles.menuItem, { paddingVertical: scaleHeight(9.5) }]}
            >
              <Ionicons name="storefront-outline" size={scaleFont(18)} color={colors.primary} />
              <Text
                style={[styles.simpleMenuText, { marginLeft: scaleWidth(12), fontSize: scaleFont(13) }]}
              >
                {revStrings.unifiedStoreTitle}
              </Text>
              <Ionicons name="chevron-forward" size={scaleFont(14)} color="#C7C7CC" style={styles.chevron} />
            </TouchableOpacity>

            {/* Palm Reading AI */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                handleClose();
                if (onNavigatePalmReading) onNavigatePalmReading();
              }}
              style={[styles.menuItem, { paddingVertical: scaleHeight(9.5) }]}
            >
              <Ionicons name="hand-right-outline" size={scaleFont(18)} color={colors.primary} />
              <Text
                style={[styles.simpleMenuText, { marginLeft: scaleWidth(12), fontSize: scaleFont(13) }]}
              >
                AI Palm Reading
              </Text>
              <Ionicons name="chevron-forward" size={scaleFont(14)} color="#C7C7CC" style={styles.chevron} />
            </TouchableOpacity>

            {/* Daily Rashifal */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                handleClose();
                if (onNavigateRashifal) onNavigateRashifal();
              }}
              style={[styles.menuItem, { paddingVertical: scaleHeight(9.5) }]}
            >
              <Ionicons name="sunny-outline" size={scaleFont(18)} color={colors.primary} />
              <Text
                style={[styles.simpleMenuText, { marginLeft: scaleWidth(12), fontSize: scaleFont(13) }]}
              >
                Daily Rashifal & Panchang
              </Text>
              <Ionicons name="chevron-forward" size={scaleFont(14)} color="#C7C7CC" style={styles.chevron} />
            </TouchableOpacity>

            <View style={[styles.divider, { marginVertical: scaleHeight(10) }]} />

            {/* SECTION 3: PREFERENCES & SUPPORT */}
            <Text
              style={[
                styles.sectionHeading,
                {
                  fontSize: scaleFont(11.5),
                  marginBottom: scaleHeight(6),
                },
              ]}
            >
              {strings.appPreferences?.toUpperCase() || 'PREFERENCES & SUPPORT'}
            </Text>

            {/* Settings */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                handleClose();
                if (onNavigateSettings) onNavigateSettings();
              }}
              style={[styles.menuItem, { paddingVertical: scaleHeight(9.5) }]}
            >
              <Ionicons name="settings-outline" size={scaleFont(18)} color="#48484A" />
              <Text
                style={[styles.simpleMenuText, { marginLeft: scaleWidth(12), fontSize: scaleFont(13) }]}
              >
                {strings.settings || 'Settings'}
              </Text>
              <Ionicons name="chevron-forward" size={scaleFont(14)} color="#C7C7CC" style={styles.chevron} />
            </TouchableOpacity>

            {/* 24x7 Devotee Helpline */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => setActiveSheet('support')}
              style={[styles.menuItem, { paddingVertical: scaleHeight(9.5) }]}
            >
              <Ionicons name="headset-outline" size={scaleFont(18)} color="#48484A" />
              <Text
                style={[styles.simpleMenuText, { marginLeft: scaleWidth(12), fontSize: scaleFont(13) }]}
              >
                {strings.contactUs || 'Contact & Support'}
              </Text>
              <Ionicons name="chevron-forward" size={scaleFont(14)} color="#C7C7CC" style={styles.chevron} />
            </TouchableOpacity>

            {/* Share App */}
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={handleShareApp}
              style={[styles.menuItem, { paddingVertical: scaleHeight(9.5) }]}
            >
              <Ionicons name="share-social-outline" size={scaleFont(18)} color="#48484A" />
              <Text
                style={[styles.simpleMenuText, { marginLeft: scaleWidth(12), fontSize: scaleFont(13) }]}
              >
                {strings.shareApp || 'Share App'}
              </Text>
            </TouchableOpacity>
          </ScrollView>

          {/* Bottom Pinned Footer with Sign Out Button */}
          <View
            style={[
              styles.drawerFooter,
              {
                paddingHorizontal: scaleWidth(14),
                paddingTop: scaleHeight(10),
                paddingBottom: Math.max(insets.bottom, scaleHeight(14)),
              },
            ]}
          >
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => setSignOutModalVisible(true)}
              style={[
                styles.signOutBtn,
                {
                  paddingVertical: scaleHeight(10.5),
                  paddingHorizontal: scaleWidth(14),
                  borderRadius: scaleWidth(12),
                },
              ]}
              accessibilityRole="button"
              accessibilityLabel={strings.signOut || 'Sign Out'}
            >
              <View style={styles.signOutBtnLeft}>
                <View
                  style={[
                    styles.signOutIconContainer,
                    {
                      width: scaleWidth(32),
                      height: scaleWidth(32),
                      borderRadius: scaleWidth(16),
                    },
                  ]}
                >
                  <Ionicons name="log-out-outline" size={scaleFont(18)} color="#C62828" />
                </View>
                <Text
                  style={[
                    styles.signOutBtnText,
                    { marginLeft: scaleWidth(10), fontSize: scaleFont(13.5) },
                  ]}
                >
                  {strings.signOut || 'Sign Out'}
                </Text>
              </View>
              <Ionicons name="arrow-forward" size={scaleFont(15)} color="#C62828" />
            </TouchableOpacity>
          </View>
        </Animated.View>

        {/* =========================================================================
            INTERACTIVE SUB-SHEET MODALS (Pujas, Orders, Saved, Kundlis, Language, etc.)
            ========================================================================= */}

        {/* 1. HISTORY OF PUJAS SHEET */}
        <Modal
          visible={activeSheet === 'pujas'}
          transparent
          animationType="slide"
          statusBarTranslucent={true}
          onRequestClose={() => setActiveSheet('none')}
        >
          <View style={styles.sheetOverlay}>
            <View
              style={[
                styles.sheetCard,
                {
                  maxHeight: '88%',
                  paddingBottom: Math.max(insets.bottom, scaleHeight(16)),
                  paddingTop: scaleHeight(16),
                  paddingHorizontal: scaleWidth(16),
                },
              ]}
            >
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={[styles.sheetTitle, { fontSize: scaleFont(18) }]}>
                    {strings.historyOfPujas || 'Puja History'}
                  </Text>
                  <Text style={[styles.sheetSubtitle, { fontSize: scaleFont(11.5) }]}>
                    Your sacred rituals, sankalps & prasad status
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setActiveSheet('none')}
                  style={styles.sheetCloseBtn}
                >
                  <Ionicons name="close" size={scaleFont(22)} color="#1C1C1E" />
                </TouchableOpacity>
              </View>

              {/* Status Filter Tabs */}
              <View style={[styles.tabsRow, { marginTop: scaleHeight(12) }]}>
                {(['all', 'scheduled', 'completed'] as const).map((tab) => (
                  <TouchableOpacity
                    key={tab}
                    activeOpacity={0.8}
                    onPress={() => setPujaFilter(tab)}
                    style={[
                      styles.filterTab,
                      pujaFilter === tab && styles.filterTabActive,
                      {
                        borderRadius: scaleWidth(16),
                        paddingHorizontal: scaleWidth(12),
                        paddingVertical: scaleHeight(5),
                        marginRight: scaleWidth(8),
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.filterTabText,
                        pujaFilter === tab && styles.filterTabTextActive,
                        { fontSize: scaleFont(11) },
                      ]}
                    >
                      {tab === 'all'
                        ? `All (${pujaHistoryList.length})`
                        : tab === 'scheduled'
                        ? `Scheduled (${pujaHistoryList.filter((p) => p.status === 'scheduled').length})`
                        : `Completed (${pujaHistoryList.filter((p) => p.status !== 'scheduled').length})`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: scaleHeight(12) }}>
                {filteredPujas.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.cardItem,
                      {
                        borderRadius: scaleWidth(12),
                        padding: scaleWidth(12),
                        marginBottom: scaleHeight(12),
                      },
                    ]}
                  >
                    <View style={styles.cardItemHeader}>
                      <Text style={[styles.cardItemTitle, { fontSize: scaleFont(14) }]}>
                        {item.title}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor:
                              item.status === 'scheduled'
                                ? 'rgba(217, 148, 38, 0.12)'
                                : 'rgba(46, 125, 50, 0.12)',
                            borderRadius: scaleWidth(6),
                            paddingHorizontal: scaleWidth(8),
                            paddingVertical: scaleHeight(3),
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            {
                              fontSize: scaleFont(9.5),
                              color: item.status === 'scheduled' ? colors.goldDark : '#2E7D32',
                            },
                          ]}
                        >
                          {item.status === 'scheduled'
                            ? 'Scheduled'
                            : item.status === 'prasad_dispatched'
                            ? 'Prasad Dispatched'
                            : 'Completed'}
                        </Text>
                      </View>
                    </View>

                    <Text style={[styles.cardItemMeta, { fontSize: scaleFont(11), marginTop: scaleHeight(4) }]}>
                      📍 {item.temple}
                    </Text>
                    <Text style={[styles.cardItemMeta, { fontSize: scaleFont(11), marginTop: scaleHeight(2) }]}>
                      🗓️ {item.date}
                    </Text>
                    <Text style={[styles.cardItemMeta, { fontSize: scaleFont(11), marginTop: scaleHeight(2) }]}>
                      🪔 Pandit: {item.pandit}
                    </Text>

                    <View
                      style={[
                        styles.prasadBox,
                        {
                          borderRadius: scaleWidth(8),
                          padding: scaleWidth(8),
                          marginTop: scaleHeight(8),
                        },
                      ]}
                    >
                      <Text style={[styles.prasadBoxText, { fontSize: scaleFont(10.5) }]}>
                        🎁 Blessed Prasad: {item.prasad}
                      </Text>
                    </View>

                    <View style={[styles.cardItemActions, { marginTop: scaleHeight(10) }]}>
                      <Text style={[styles.cardPrice, { fontSize: scaleFont(13) }]}>
                        Dakshina: {item.price}
                      </Text>

                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => {
                          setActiveSheet('none');
                          handleClose();
                          if (onNavigatePujaBooking) {
                            onNavigatePujaBooking(
                              item.status === 'scheduled' ? 'my_bookings' : undefined
                            );
                          }
                        }}
                        style={[
                          styles.cardActionBtn,
                          {
                            borderRadius: scaleWidth(8),
                            paddingHorizontal: scaleWidth(10),
                            paddingVertical: scaleHeight(5),
                          },
                        ]}
                      >
                        <Text style={[styles.cardActionBtnText, { fontSize: scaleFont(11) }]}>
                          {item.status === 'scheduled' ? 'View Sankalp' : 'Book Again'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* 2. OLD ORDERS SHEET */}
        <Modal
          visible={activeSheet === 'orders'}
          transparent
          animationType="slide"
          statusBarTranslucent={true}
          onRequestClose={() => setActiveSheet('none')}
        >
          <View style={styles.sheetOverlay}>
            <View
              style={[
                styles.sheetCard,
                {
                  maxHeight: '85%',
                  paddingBottom: Math.max(insets.bottom, scaleHeight(16)),
                  paddingTop: scaleHeight(16),
                  paddingHorizontal: scaleWidth(16),
                },
              ]}
            >
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={[styles.sheetTitle, { fontSize: scaleFont(18) }]}>
                    {strings.myOrders || strings.oldOrders || 'My Orders'}
                  </Text>
                  <Text style={[styles.sheetSubtitle, { fontSize: scaleFont(11.5) }]}>
                    Your spiritual store orders & samagri delivery
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setActiveSheet('none')}
                  style={styles.sheetCloseBtn}
                >
                  <Ionicons name="close" size={scaleFont(22)} color="#1C1C1E" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: scaleHeight(14) }}>
                {oldOrdersList.map((order) => (
                  <View
                    key={order.id}
                    style={[
                      styles.cardItem,
                      {
                        borderRadius: scaleWidth(12),
                        padding: scaleWidth(12),
                        marginBottom: scaleHeight(12),
                      },
                    ]}
                  >
                    <View style={styles.cardItemHeader}>
                      <Text style={[styles.cardItemTitle, { fontSize: scaleFont(13.5) }]}>
                        Order #{order.orderNumber}
                      </Text>
                      <View
                        style={[
                          styles.statusBadge,
                          {
                            backgroundColor:
                              order.status === 'in_transit'
                                ? 'rgba(33, 150, 243, 0.12)'
                                : 'rgba(46, 125, 50, 0.12)',
                            borderRadius: scaleWidth(6),
                            paddingHorizontal: scaleWidth(8),
                            paddingVertical: scaleHeight(3),
                          },
                        ]}
                      >
                        <Text
                          style={[
                            styles.statusBadgeText,
                            {
                              fontSize: scaleFont(9.5),
                              color: order.status === 'in_transit' ? '#1976D2' : '#2E7D32',
                            },
                          ]}
                        >
                          {order.status === 'in_transit' ? 'In Transit' : 'Delivered'}
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={[
                        styles.orderItemsText,
                        { fontSize: scaleFont(12), marginTop: scaleHeight(6) },
                      ]}
                    >
                      {order.items}
                    </Text>

                    <Text style={[styles.cardItemMeta, { fontSize: scaleFont(11), marginTop: scaleHeight(4) }]}>
                      Ordered on: {order.date}
                    </Text>

                    <View style={[styles.cardItemActions, { marginTop: scaleHeight(10) }]}>
                      <Text style={[styles.cardPrice, { fontSize: scaleFont(14) }]}>
                        {order.total}
                      </Text>

                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        {order.status === 'in_transit' ? (
                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => {
                              setActiveSheet('none');
                              handleClose();
                              onNavigateOldOrders?.();
                            }}
                            style={[
                              styles.cardActionBtn,
                              {
                                borderRadius: scaleWidth(8),
                                paddingHorizontal: scaleWidth(10),
                                paddingVertical: scaleHeight(5),
                              },
                            ]}
                          >
                            <Text style={[styles.cardActionBtnText, { fontSize: scaleFont(11) }]}>
                              Track Package
                            </Text>
                          </TouchableOpacity>
                        ) : (
                          <TouchableOpacity
                            activeOpacity={0.8}
                            onPress={() => {
                              Alert.alert(
                                strings.reorderAction || 'Reorder',
                                `Reorder ${order.items} (${order.total})?`,
                                [
                                  { text: strings.cancelAction || 'Cancel', style: 'cancel' },
                                  {
                                    text: strings.reorderAction || 'Reorder',
                                    onPress: () => {
                                      setActiveSheet('none');
                                      handleClose();
                                      if (onNavigateShop) onNavigateShop('all');
                                    },
                                  },
                                ]
                              );
                            }}
                            style={[
                              styles.cardActionBtn,
                              {
                                borderRadius: scaleWidth(8),
                                paddingHorizontal: scaleWidth(10),
                                paddingVertical: scaleHeight(5),
                              },
                            ]}
                          >
                            <Text style={[styles.cardActionBtnText, { fontSize: scaleFont(11) }]}>
                              {strings.reorderAction || 'Reorder'}
                            </Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* 3. SAVED THINGS (WISHLIST) SHEET */}
        <Modal
          visible={activeSheet === 'saved'}
          transparent
          animationType="slide"
          statusBarTranslucent={true}
          onRequestClose={() => setActiveSheet('none')}
        >
          <View style={styles.sheetOverlay}>
            <View
              style={[
                styles.sheetCard,
                {
                  maxHeight: '85%',
                  paddingBottom: Math.max(insets.bottom, scaleHeight(16)),
                  paddingTop: scaleHeight(16),
                  paddingHorizontal: scaleWidth(16),
                },
              ]}
            >
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={[styles.sheetTitle, { fontSize: scaleFont(18) }]}>
                    {strings.savedThings || 'Wishlist'}
                  </Text>
                  <Text style={[styles.sheetSubtitle, { fontSize: scaleFont(11.5) }]}>
                    Your wishlisted items, pujas & astrologers
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setActiveSheet('none')}
                  style={styles.sheetCloseBtn}
                >
                  <Ionicons name="close" size={scaleFont(22)} color="#1C1C1E" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: scaleHeight(14) }}>
                {savedItemsList.map((item) => (
                  <View
                    key={item.id}
                    style={[
                      styles.cardItem,
                      {
                        borderRadius: scaleWidth(12),
                        padding: scaleWidth(12),
                        marginBottom: scaleHeight(12),
                      },
                    ]}
                  >
                    <View style={styles.cardItemHeader}>
                      <Text style={[styles.cardItemTitle, { fontSize: scaleFont(13.5) }]}>
                        {item.title}
                      </Text>
                      <View
                        style={[
                          styles.typePill,
                          {
                            borderRadius: scaleWidth(6),
                            paddingHorizontal: scaleWidth(6),
                            paddingVertical: scaleHeight(2),
                          },
                        ]}
                      >
                        <Text style={[styles.typePillText, { fontSize: scaleFont(9.5) }]}>
                          {item.type.toUpperCase()}
                        </Text>
                      </View>
                    </View>

                    <Text
                      style={[
                        styles.orderItemsText,
                        { fontSize: scaleFont(11.5), marginTop: scaleHeight(4) },
                      ]}
                    >
                      {item.subtitle}
                    </Text>

                    <View style={[styles.cardItemActions, { marginTop: scaleHeight(8) }]}>
                      <Text style={[styles.cardPrice, { fontSize: scaleFont(13) }]}>
                        {item.priceOrRating}
                      </Text>

                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => {
                          setActiveSheet('none');
                          handleClose();
                          if (item.type === 'product' && onNavigateShop) {
                            onNavigateShop('all');
                          } else if (item.type === 'puja' && onNavigatePujaBooking) {
                            onNavigatePujaBooking();
                          } else if (item.type === 'astrologer' && onNavigateVerifiedAstrologers) {
                            onNavigateVerifiedAstrologers();
                          }
                        }}
                        style={[
                          styles.cardActionBtn,
                          {
                            borderRadius: scaleWidth(8),
                            paddingHorizontal: scaleWidth(10),
                            paddingVertical: scaleHeight(5),
                          },
                        ]}
                      >
                        <Text style={[styles.cardActionBtnText, { fontSize: scaleFont(11) }]}>
                          {item.type === 'astrologer'
                            ? 'Consult'
                            : item.type === 'product'
                            ? 'View Item'
                            : 'Book Puja'}
                        </Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* 4. SAVED KUNDLIS SHEET */}
        <Modal
          visible={activeSheet === 'kundlis'}
          transparent
          animationType="slide"
          statusBarTranslucent={true}
          onRequestClose={() => setActiveSheet('none')}
        >
          <View style={styles.sheetOverlay}>
            <View
              style={[
                styles.sheetCard,
                {
                  maxHeight: '85%',
                  paddingBottom: Math.max(insets.bottom, scaleHeight(16)),
                  paddingTop: scaleHeight(16),
                  paddingHorizontal: scaleWidth(16),
                },
              ]}
            >
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={[styles.sheetTitle, { fontSize: scaleFont(18) }]}>
                    {strings.savedKundlis || 'Saved Kundlis'}
                  </Text>
                  <Text style={[styles.sheetSubtitle, { fontSize: scaleFont(11.5) }]}>
                    Family birth charts for instant consultations
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setActiveSheet('none')}
                  style={styles.sheetCloseBtn}
                >
                  <Ionicons name="close" size={scaleFont(22)} color="#1C1C1E" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false} style={{ marginTop: scaleHeight(14) }}>
                {savedKundlis.length === 0 ? (
                  <View
                    style={[
                      styles.cardItem,
                      {
                        borderRadius: scaleWidth(12),
                        padding: scaleWidth(16),
                        alignItems: 'center',
                      },
                    ]}
                  >
                    <Ionicons name="sparkles-outline" size={scaleFont(28)} color={colors.primary} />
                    <Text
                      style={[
                        styles.cardItemTitle,
                        { fontSize: scaleFont(14), marginTop: scaleHeight(8), textAlign: 'center' },
                      ]}
                    >
                      {aiStrings.noSavedKundlis}
                    </Text>
                    <Text
                      style={[
                        styles.cardItemMeta,
                        {
                          fontSize: scaleFont(11.5),
                          marginTop: scaleHeight(4),
                          textAlign: 'center',
                        },
                      ]}
                    >
                      {aiStrings.noSavedKundlisSub}
                    </Text>
                    <TouchableOpacity
                      activeOpacity={0.8}
                      onPress={() => {
                        setActiveSheet('none');
                        handleClose();
                        if (onNavigateKundli) onNavigateKundli();
                      }}
                      style={[
                        styles.cardActionBtn,
                        {
                          borderRadius: scaleWidth(8),
                          paddingHorizontal: scaleWidth(14),
                          paddingVertical: scaleHeight(7),
                          marginTop: scaleHeight(12),
                        },
                      ]}
                    >
                      <Text style={[styles.cardActionBtnText, { fontSize: scaleFont(11.5) }]}>
                        {aiStrings.generateKundliTab}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : (
                  savedKundlis.map((item) => (
                    <View
                      key={item.id}
                      style={[
                        styles.cardItem,
                        {
                          borderRadius: scaleWidth(12),
                          padding: scaleWidth(12),
                          marginBottom: scaleHeight(12),
                        },
                      ]}
                    >
                      <View style={styles.cardItemHeader}>
                        <Text style={[styles.cardItemTitle, { fontSize: scaleFont(14) }]}>
                          {item.name} ({item.relation})
                        </Text>
                        <View
                          style={[
                            styles.typePill,
                            {
                              borderRadius: scaleWidth(6),
                              paddingHorizontal: scaleWidth(6),
                              paddingVertical: scaleHeight(2),
                            },
                          ]}
                        >
                          <Text style={[styles.typePillText, { fontSize: scaleFont(9.5) }]}>
                            {item.rashi}
                          </Text>
                        </View>
                      </View>

                      <Text style={[styles.cardItemMeta, { fontSize: scaleFont(11), marginTop: scaleHeight(4) }]}>
                        Nakshatra: {item.nakshatra}
                      </Text>
                      <Text style={[styles.cardItemMeta, { fontSize: scaleFont(11), marginTop: scaleHeight(2) }]}>
                        Birth: {item.dob}
                      </Text>

                      <View style={[styles.cardItemActions, { marginTop: scaleHeight(10) }]}>
                        <TouchableOpacity
                          activeOpacity={0.8}
                          onPress={() => {
                            setActiveSheet('none');
                            handleClose();
                            if (onNavigateSavedKundlis) {
                              onNavigateSavedKundlis();
                            } else if (onNavigateKundli) {
                              onNavigateKundli();
                            }
                          }}
                          style={[
                            styles.cardActionBtn,
                            {
                              borderRadius: scaleWidth(8),
                              paddingHorizontal: scaleWidth(12),
                              paddingVertical: scaleHeight(5),
                            },
                          ]}
                        >
                          <Text style={[styles.cardActionBtnText, { fontSize: scaleFont(11) }]}>
                            {aiStrings.viewFullChart}
                          </Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  ))
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>

        {/* 5. DEVOTEE HELPLINE / SUPPORT SHEET */}
        <Modal
          visible={activeSheet === 'support'}
          transparent
          animationType="slide"
          statusBarTranslucent={true}
          onRequestClose={() => setActiveSheet('none')}
        >
          <View style={styles.sheetOverlay}>
            <View
              style={[
                styles.sheetCard,
                {
                  paddingBottom: Math.max(insets.bottom, scaleHeight(16)),
                  paddingTop: scaleHeight(16),
                  paddingHorizontal: scaleWidth(16),
                },
              ]}
            >
              <View style={styles.sheetHeader}>
                <View>
                  <Text style={[styles.sheetTitle, { fontSize: scaleFont(18) }]}>
                    24x7 Divine Devotee Support
                  </Text>
                  <Text style={[styles.sheetSubtitle, { fontSize: scaleFont(11.5) }]}>
                    We are blessed to assist you on your spiritual path
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => setActiveSheet('none')}
                  style={styles.sheetCloseBtn}
                >
                  <Ionicons name="close" size={scaleFont(22)} color="#1C1C1E" />
                </TouchableOpacity>
              </View>

              <View style={{ marginTop: scaleHeight(16) }}>
                {/* WhatsApp */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() =>
                    Alert.alert('WhatsApp Support', 'Opening Rudhvi Official WhatsApp Helpline (+91 98765 43210)')
                  }
                  style={[
                    styles.supportCard,
                    {
                      padding: scaleWidth(12),
                      borderRadius: scaleWidth(12),
                      marginBottom: scaleHeight(10),
                    },
                  ]}
                >
                  <Ionicons name="logo-whatsapp" size={scaleFont(24)} color="#25D366" />
                  <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
                    <Text style={[styles.supportTitle, { fontSize: scaleFont(13.5) }]}>
                      WhatsApp Devotee Care
                    </Text>
                    <Text style={[styles.supportDesc, { fontSize: scaleFont(11) }]}>
                      Instant help with pujas, prasad tracking & astrologers
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Toll-Free */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => Alert.alert('Helpline Call', 'Calling 1800-RUDHVI (1800-783-484)')}
                  style={[
                    styles.supportCard,
                    {
                      padding: scaleWidth(12),
                      borderRadius: scaleWidth(12),
                      marginBottom: scaleHeight(10),
                    },
                  ]}
                >
                  <Ionicons name="call-outline" size={scaleFont(22)} color={colors.primary} />
                  <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
                    <Text style={[styles.supportTitle, { fontSize: scaleFont(13.5) }]}>
                      Toll-Free Helpline: 1800-RUDHVI
                    </Text>
                    <Text style={[styles.supportDesc, { fontSize: scaleFont(11) }]}>
                      Available 7:00 AM – 11:00 PM IST daily
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Email */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => Alert.alert('Email Support', 'Opening mail to care@rudhvi.com')}
                  style={[
                    styles.supportCard,
                    {
                      padding: scaleWidth(12),
                      borderRadius: scaleWidth(12),
                    },
                  ]}
                >
                  <Ionicons name="mail-outline" size={scaleFont(22)} color={colors.goldDark} />
                  <View style={{ marginLeft: scaleWidth(12), flex: 1 }}>
                    <Text style={[styles.supportTitle, { fontSize: scaleFont(13.5) }]}>
                      Email: care@rudhvi.com
                    </Text>
                    <Text style={[styles.supportDesc, { fontSize: scaleFont(11) }]}>
                      Response within 2 hours
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </Modal>

    {/* Dedicated Vedic Sign Out Confirmation Popup */}
    <SignOutModal
      visible={signOutModalVisible}
      onCancel={() => setSignOutModalVisible(false)}
      userName={currentUser?.fullName || 'Devotee'}
      currentLanguage={currentLanguage}
      onConfirm={() => {
        setSignOutModalVisible(false);
        handleClose();
        if (onSignOut) {
          onSignOut();
        } else if (onNavigateLogin) {
          onNavigateLogin();
        }
      }}
    />
  </>
  );
}

const styles = StyleSheet.create({
  modalRoot: {
    flex: 1,
    flexDirection: 'row',
  },
  backdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0, 0, 0, 0.48)',
  },
  drawerContent: {
    height: '100%',
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 4, height: 0 },
    shadowOpacity: 0.18,
    shadowRadius: 10,
    elevation: 16,
    zIndex: 10,
  },
  profileCard: {
    backgroundColor: '#FCFAF6',
    borderBottomWidth: 1,
    borderBottomColor: '#F0ECE4',
  },
  avatarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  avatarRing: {
    borderWidth: 2,
    borderColor: colors.gold,
    backgroundColor: '#FFFDF9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInfo: {
    flex: 1,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  userName: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  verifiedBadge: {
    marginLeft: 4,
  },
  userContact: {
    fontFamily: typography.sansRegular,
    color: '#78787E',
    marginTop: 2,
  },
  devoteeTag: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFF4E5',
    paddingHorizontal: 6,
    paddingVertical: 1.5,
    borderRadius: 6,
  },
  devoteeTagText: {
    fontFamily: typography.sansBold,
    color: colors.goldDark,
    fontWeight: '700',
  },
  closeIconBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 16,
    backgroundColor: '#F2EFE9',
  },
  editProfilePill: {
    alignSelf: 'flex-start',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E2D6',
  },
  editProfileText: {
    fontFamily: typography.sansSemiBold,
    color: colors.primary,
    fontWeight: '600',
  },
  scrollList: {
    paddingTop: 8,
  },
  sectionHeading: {
    fontFamily: typography.sansBold,
    color: '#8E8E93',
    letterSpacing: 0.8,
    fontWeight: '700',
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconWrap: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuItemTextCol: {
    flex: 1,
  },
  menuItemTitle: {
    fontFamily: typography.sansSemiBold,
    color: '#1C1C1E',
    fontWeight: '600',
  },
  menuItemSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#8E8E93',
    marginTop: 1,
  },
  countBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  countBadgeText: {
    fontFamily: typography.sansBold,
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#F2EFE9',
  },
  simpleMenuText: {
    flex: 1,
    fontFamily: typography.sansMedium,
    color: '#1C1C1E',
    fontWeight: '500',
  },
  chevron: {
    marginLeft: 'auto',
  },
  langPill: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  langPillText: {
    fontFamily: typography.sansSemiBold,
    color: '#48484A',
    fontWeight: '600',
  },
  astrologerJoinPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8EC',
    borderWidth: 1,
    borderColor: '#F1DEB9',
  },
  astrologerJoinText: {
    flex: 1,
    fontFamily: typography.sansBold,
    color: colors.goldDark,
    fontWeight: '700',
  },
  drawerFooter: {
    borderTopWidth: 1,
    borderTopColor: '#F2EDE4',
    backgroundColor: '#FCFAF7',
  },
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#FED7D7',
  },
  signOutBtnLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  signOutIconContainer: {
    backgroundColor: '#FEE2E2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutBtnText: {
    fontFamily: typography.sansBold,
    color: '#C62828',
    fontWeight: '700',
  },
  versionWrap: {
    alignItems: 'center',
  },
  versionText: {
    fontFamily: typography.sansRegular,
    color: '#AEAEB2',
  },

  // Sheet styles
  sheetOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'flex-end',
  },
  sheetCard: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  sheetHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  sheetTitle: {
    fontFamily: typography.serifBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  sheetSubtitle: {
    fontFamily: typography.sansRegular,
    color: '#78787E',
    marginTop: 2,
  },
  sheetCloseBtn: {
    padding: 4,
  },
  tabsRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  filterTab: {
    backgroundColor: '#F2F2F7',
  },
  filterTabActive: {
    backgroundColor: colors.primary,
  },
  filterTabText: {
    fontFamily: typography.sansMedium,
    color: '#48484A',
    fontWeight: '600',
  },
  filterTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  cardItem: {
    backgroundColor: '#FAF8F5',
    borderWidth: 1,
    borderColor: '#ECE6DC',
  },
  cardItemHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardItemTitle: {
    flex: 1,
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
    marginRight: 8,
  },
  statusBadge: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusBadgeText: {
    fontFamily: typography.sansBold,
    fontWeight: '700',
  },
  cardItemMeta: {
    fontFamily: typography.sansRegular,
    color: '#48484A',
  },
  prasadBox: {
    backgroundColor: '#FFF9ED',
    borderWidth: 1,
    borderColor: '#F3E4C3',
  },
  prasadBoxText: {
    fontFamily: typography.sansMedium,
    color: '#795548',
  },
  cardItemActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#ECE6DC',
    paddingTop: 8,
  },
  cardPrice: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  cardActionBtn: {
    backgroundColor: colors.primary,
  },
  cardActionBtnText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  orderItemsText: {
    fontFamily: typography.sansMedium,
    color: '#1C1C1E',
  },
  typePill: {
    backgroundColor: '#EBEBF0',
  },
  typePillText: {
    fontFamily: typography.sansBold,
    color: '#48484A',
    fontWeight: '700',
  },
  langSelectItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#F9F9FB',
  },
  langSelectItemActive: {
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: 'rgba(158, 27, 34, 0.3)',
  },
  langSelectText: {
    fontFamily: typography.sansMedium,
    color: '#1C1C1E',
  },
  langSelectTextActive: {
    fontFamily: typography.sansBold,
    color: colors.primary,
    fontWeight: '700',
  },
  supportCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDFBF9',
    borderWidth: 1,
    borderColor: '#ECE7DE',
  },
  supportTitle: {
    fontFamily: typography.sansBold,
    color: '#1C1C1E',
    fontWeight: '700',
  },
  supportDesc: {
    fontFamily: typography.sansRegular,
    color: '#78787E',
    marginTop: 2,
  },
  drawerWalletCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#9E1B22',
  },
  walletIconCircle: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  drawerWalletLabel: {
    fontFamily: typography.sansBold,
    color: '#FFE4E6',
    letterSpacing: 0.5,
  },
  drawerWalletBalance: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: '#FFFFFF',
  },
  rechargePillButton: {
    backgroundColor: '#FFFFFF',
  },
  rechargePillText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
});
