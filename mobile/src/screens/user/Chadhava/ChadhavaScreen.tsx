import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  View,
  StyleSheet,
  StatusBar,
  Modal,
  Text,
  TouchableOpacity,
  BackHandler,
  Share,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { getPujaTranslation } from '../../../i18n/pujaTranslations';
import { getRevisionTranslation } from '../../../i18n/revisionTranslations';
import {
  Devotee,
  PujaPackage,
  PujaModuleGlobalSettings,
  SelectedChadhavaPackageItem,
} from '../../../types/pujaBooking';
import { CouponValidationResult } from '../../../types/product';
import {
  createPujaBooking,
  fetchPaymentConfigApi,
  initiatePaymentApi,
  MobilePaymentMode,
  PaymentGatewayConfigResponse,
  fetchPublicPujas,
  fetchPublicPujaById,
  fetchPublicPujaMeta,
} from '../../../api/apiClient';
import { useNotifications } from '../../../context/NotificationContext';
import { useAuth } from '../../../context/AuthContext';
import { useWallet } from '../../../context/WalletContext';
import { getPaymentTranslation } from '../../../i18n/paymentTranslations';
import CashfreeCheckoutModal from '../../common/CashfreeCheckoutModal';
import {
  ChadhavaStep,
  ChadhavaPlanInfo,
  ChadhavaSummaryItem,
  ChadhavaDetailData,
} from './types';
import { ChadhavaExploreView } from './components/ChadhavaExploreView';
import { ChadhavaCatalogView } from './components/ChadhavaCatalogView';
import { ChadhavaDetailsView } from './components/ChadhavaDetailsView';
import { ChadhavaSankalpView } from './components/ChadhavaSankalpView';
import { ChadhavaConfirmOfferingView } from './components/ChadhavaConfirmOfferingView';
import { PujaBookingHeader } from '../PujaBooking/components/PujaBookingHeader';
import { resolvePujaImageSource } from '../PujaBooking/components/PujaDetailsView';
import PujaCheckoutConfirmModal from '../PujaBooking/components/PujaCheckoutConfirmModal';
import SavedPujaSuccessModal from '../PujaBooking/components/SavedPujaSuccessModal';
import { SavedPujasView, SavedPujaItem } from '../PujaBooking/components/SavedPujasView';
import { MyBookingsView } from '../PujaBooking/components/MyBookingsView';
import DivineConfirmModal from '../common/DivineConfirmModal';
import PageExplanationModal from '../common/PageExplanationModal';
import SavedAddressesModal from '../common/SavedAddressesModal';
import { SavedAddress } from '../Shop/components/CartView';
import { isPujaDateExpired } from '../../../utils/pujaDateUtils';
import {
  isRitualWishlisted,
  loadRitualWishlist,
  saveRitualWishlist,
} from '../../../utils/wishlistStorage';

interface ChadhavaScreenProps {
  onBackPress: () => void;
  onNavigateHome?: () => void;
  onNavigateAstrologers?: () => void;
  onNavigatePuja?: () => void;
  onNavigateShop?: () => void;
  onNavigateProfile?: () => void;
  onNavigateNotifications?: () => void;
  onNavigateSubscriptions?: () => void;
  currentLanguage?: string;
  initialChadhavaId?: string;
  initialStep?: 'explore' | 'catalog' | 'all_pujas' | 'details' | 'saved_pujas' | 'my_bookings' | 'my_offerings';
  initialChadhavaData?: any;
  initialFocusBookingId?: string;
}

function normalizeInitialStep(step?: string): ChadhavaStep {
  if (step === 'all_pujas' || step === 'catalog') return 'catalog';
  if (step === 'saved_pujas' || step === 'saved') return 'saved';
  if (step === 'my_bookings' || step === 'my_offerings') return 'my_offerings';
  if (step === 'details') return 'details';
  return 'explore';
}

function resolveDirectChadhavaPricing(raw: any) {
  const firstPkg = Array.isArray(raw?.packages) && raw.packages[0] ? raw.packages[0] : null;
  const hasExplicit =
    Number(raw?.oneTimePrice || 0) > 0 ||
    (Boolean(raw?.subscriptionEnabled) && Number(raw?.subscriptionPrice || 0) > 0);

  const oneTimeEnabled = hasExplicit
    ? raw?.oneTimeEnabled !== false
    : firstPkg
    ? firstPkg.oneTimeEnabled !== false
    : true;
  const oneTimePrice = hasExplicit
    ? Number(raw?.oneTimePrice ?? raw?.startsFrom ?? raw?.price ?? 0)
    : Number(firstPkg?.oneTimePrice ?? firstPkg?.price ?? raw?.startsFrom ?? raw?.price ?? 0);
  const subscriptionEnabled = hasExplicit
    ? Boolean(raw?.subscriptionEnabled)
    : Boolean(firstPkg?.subscriptionEnabled);
  const subscriptionPrice = hasExplicit
    ? Number(raw?.subscriptionPrice || 0)
    : Number(firstPkg?.subscriptionPrice || 0);
  const billingCycle = raw?.billingCycle || firstPkg?.billingCycle || 'Monthly';
  const subscriptionBadge = raw?.subscriptionBadge || firstPkg?.subscriptionBadge || firstPkg?.packageBadge || '';

  const candidates: number[] = [];
  if (subscriptionEnabled && subscriptionPrice > 0) candidates.push(subscriptionPrice);
  if (oneTimeEnabled && oneTimePrice >= 0) candidates.push(oneTimePrice);
  const startsFrom = candidates.length > 0 ? Math.min(...candidates) : Number(raw?.startsFrom ?? raw?.price ?? 0);

  return {
    oneTimeEnabled,
    oneTimePrice,
    subscriptionEnabled,
    subscriptionPrice,
    billingCycle,
    subscriptionBadge,
    startsFrom,
  };
}

export default function ChadhavaScreen({
  onBackPress,
  onNavigateHome,
  onNavigateAstrologers,
  onNavigatePuja,
  onNavigateShop,
  onNavigateProfile,
  onNavigateNotifications,
  onNavigateSubscriptions,
  currentLanguage = 'English',
  initialChadhavaId,
  initialStep,
  initialChadhavaData,
  initialFocusBookingId,
}: ChadhavaScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const { addNotification } = useNotifications();
  const { user } = useAuth();

  const strings = useMemo(() => getPujaTranslation(currentLanguage), [currentLanguage]);
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const [currentStep, setCurrentStep] = useState<ChadhavaStep>(() => normalizeInitialStep(initialStep));
  const [detailsOriginStep, setDetailsOriginStep] = useState<'explore' | 'catalog' | 'saved'>('explore');
  const [sankalpOriginStep, setSankalpOriginStep] = useState<'explore' | 'catalog' | 'details'>('explore');

  useEffect(() => {
    if (initialStep) {
      setCurrentStep(normalizeInitialStep(initialStep));
    }
  }, [initialStep]);

  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingWishlist, setIsLoadingWishlist] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [globalSettings, setGlobalSettings] = useState<PujaModuleGlobalSettings | null>(null);
  const [dynamicCategories, setDynamicCategories] = useState<Array<{ id: string; label: string }>>([]);
  const [rawList, setRawList] = useState<any[]>([]);
  const [summaryItems, setSummaryItems] = useState<ChadhavaSummaryItem[]>([]);

  const [selectedChadhava, setSelectedChadhava] = useState<ChadhavaDetailData | null>(null);
  const [selectedItems, setSelectedItems] = useState<SelectedChadhavaPackageItem[]>([]);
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
  const [scrollToOfferingsSignal, setScrollToOfferingsSignal] = useState(0);

  const [devotees, setDevotees] = useState<Devotee[]>([
    { name: user?.fullName || '', gender: user?.gender || '', gotra: user?.gotra || '' },
  ]);
  const [contactPhone, setContactPhone] = useState(user?.mobileNumber || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');

  useEffect(() => {
    if (user) {
      if (user.mobileNumber && !contactPhone) setContactPhone(user.mobileNumber);
      if (user.email && !contactEmail) setContactEmail(user.email);
      setDevotees((prev) => {
        if (prev.length === 0) {
          return [{ name: user.fullName || '', gender: user.gender || '', gotra: user.gotra || '' }];
        }
        const copy = [...prev];
        if (!copy[0].name && user.fullName) copy[0].name = user.fullName;
        if (!copy[0].gender && user.gender) copy[0].gender = user.gender;
        if (!copy[0].gotra && user.gotra) copy[0].gotra = user.gotra;
        return copy;
      });
    }
  }, [user]);

  const [savedChadhavas, setSavedChadhavas] = useState<SavedPujaItem[]>([]);
  const [isSavedModalVisible, setIsSavedModalVisible] = useState(false);
  const [isSavedRemoved, setIsSavedRemoved] = useState(false);
  const [showExplanationModal, setShowExplanationModal] = useState(false);

  const userId = user?.userId || 'default_user';
  const addressesStorageKey = `@rudhvi_saved_addresses_${userId}`;
  const selectedAddressStorageKey = `@rudhvi_selected_address_${userId}`;
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<SavedAddress | null>(null);
  const [isAddressModalVisible, setIsAddressModalVisible] = useState(false);

  const [devoteeErrorModal, setDevoteeErrorModal] = useState<{ visible: boolean; message: string }>({
    visible: false,
    message: '',
  });
  const [isCheckoutModalVisible, setIsCheckoutModalVisible] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccessModal, setBookingSuccessModal] = useState(false);
  const [bookingId, setBookingId] = useState('');

  useEffect(() => {
    setIsLoadingWishlist(true);
    loadRitualWishlist('chadhava', userId)
      .then(setSavedChadhavas)
      .catch(() => {})
      .finally(() => setIsLoadingWishlist(false));
  }, [userId]);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(addressesStorageKey),
      AsyncStorage.getItem(selectedAddressStorageKey),
    ])
      .then(([rawAddrList, rawSel]) => {
        let list: SavedAddress[] = rawAddrList ? JSON.parse(rawAddrList) : [];
        if (!Array.isArray(list)) list = [];
        if (list.length === 0 && user?.deliveryAddress?.addressLine1) {
          list = [
            {
              id: `addr_profile_${Date.now()}`,
              label: 'Home',
              fullName: user.deliveryAddress.fullName || user.fullName,
              phoneNumber: user.deliveryAddress.phoneNumber || user.mobileNumber || '',
              addressLine1: user.deliveryAddress.addressLine1,
              addressLine2: user.deliveryAddress.addressLine2,
              city: user.deliveryAddress.city,
              state: user.deliveryAddress.state,
              pincode: user.deliveryAddress.pincode,
            },
          ];
        }
        setSavedAddresses(list);
        if (rawSel && list.some((a) => a.id === rawSel)) {
          setSelectedAddress(list.find((a) => a.id === rawSel) || list[0] || null);
        } else {
          setSelectedAddress(list[0] || null);
        }
      })
      .catch(() => {
        setSavedAddresses([]);
        setSelectedAddress(null);
      });
  }, [addressesStorageKey, selectedAddressStorageKey, user]);

  const applyRawDetail = useCallback(
    (raw: any, settingsOverride?: PujaModuleGlobalSettings | null) => {
      if (!raw) return;
      const imagesArr: string[] =
        Array.isArray(raw.images) && raw.images.length > 0
          ? raw.images.filter(Boolean)
          : raw.cover
          ? [raw.cover]
          : [];

      const pricing = resolveDirectChadhavaPricing(raw);

      const detail: ChadhavaDetailData = {
        id: String(raw.pujaId || raw._id || raw.id),
        pujaId: String(raw.pujaId || raw._id || raw.id),
        moduleType: 'chadhava',
        title: raw.title || '',
        shortDescription: raw.shortDescription ?? '',
        subtitle: raw.shortDescription || raw.subtitle || '',
        description: raw.description || raw.subtitle || '',
        inclusions: raw.inclusions || '',
        supportWhatsApp: raw.supportWhatsApp || '',
        templeDeity: raw.templeDeity || '',
        templeName: raw.templeName || '',
        location: raw.location || '',
        templeLocation: [raw.templeName, raw.location].filter(Boolean).join(', '),
        templeImage: raw.templeImage || '',
        aboutTemple: raw.aboutTemple || '',
        pujaDate: raw.pujaDate || '',
        bookingDeadline: raw.bookingDeadline || '',
        durationMinutes: raw.durationMinutes,
        benefits: Array.isArray(raw.benefits) ? raw.benefits : [],
        price: pricing.startsFrom,
        startsFrom: pricing.startsFrom,
        oneTimeEnabled: pricing.oneTimeEnabled,
        oneTimePrice: pricing.oneTimePrice,
        subscriptionEnabled: pricing.subscriptionEnabled,
        subscriptionPrice: pricing.subscriptionPrice,
        billingCycle: pricing.billingCycle,
        subscriptionBadge: pricing.subscriptionBadge,
        image: resolvePujaImageSource(imagesArr[0] || raw.cover),
        cover: imagesArr[0] || raw.cover || '',
        images: imagesArr,
        category: raw.category || '',
        isBookingClosed: Boolean(raw.isBookingClosed),
        globalSettings: raw.globalSettings || settingsOverride || globalSettings || undefined,
      };

      const freshSettings = raw.globalSettings || settingsOverride;
      if (freshSettings) {
        setGlobalSettings(freshSettings);
      }

      setSelectedChadhava(detail);
    },
    [globalSettings]
  );

  const loadChadhavaCatalog = useCallback(
    async (isPull = false) => {
      try {
        if (isPull) setIsRefreshing(true);
        else setIsLoading(true);
        setLoadError(null);

        const [listRes, metaRes] = await Promise.all([
          fetchPublicPujas({ moduleType: 'chadhava' }),
          fetchPublicPujaMeta('chadhava').catch(() => null),
        ]);

        const metaCats = Array.isArray(metaRes?.data?.categories)
          ? metaRes.data.categories.map((c: any) => ({
              id: String(c.name || c.slug || c._id).toLowerCase(),
              label: c.name,
            }))
          : [];
        if (metaCats.length > 0) setDynamicCategories(metaCats);

        const loadedSettings: PujaModuleGlobalSettings | null = metaRes?.data?.settings || null;
        if (loadedSettings) setGlobalSettings(loadedSettings);

        const rows = Array.isArray(listRes?.data) ? listRes.data : [];
        setRawList(rows);

        const mapped: ChadhavaSummaryItem[] = rows.map((item: any, idx: number) => {
          const pricing = resolveDirectChadhavaPricing(item);

          return {
            id: String(item.pujaId || item._id || `chad_${idx}`),
            title: item.title || '',
            subtitle: item.shortDescription || item.subtitle || '',
            shortDescription: item.shortDescription || '',
            templeName: item.templeName || '',
            templeLocation: [item.templeName, item.location].filter(Boolean).join(', '),
            templeDeity: item.templeDeity || '',
            pujaDate: item.pujaDate || '',
            category: String(item.category || '').toLowerCase(),
            categoryName: item.category || '',
            image: resolvePujaImageSource(
              item.cover || (Array.isArray(item.images) && item.images[0])
            ),
            startsFrom: pricing.startsFrom,
            oneTimeEnabled: pricing.oneTimeEnabled,
            oneTimePrice: pricing.oneTimePrice,
            subscriptionEnabled: pricing.subscriptionEnabled,
            subscriptionPrice: pricing.subscriptionPrice,
            billingCycle: pricing.billingCycle,
            subscriptionBadge: pricing.subscriptionBadge,
            hasSubscription: pricing.subscriptionEnabled,
            hasOneTime: pricing.oneTimeEnabled,
            benefits: Array.isArray(item.benefits) ? item.benefits : [],
            isFeatured: Boolean(item.featuredOnHome || item.publishing?.showInFeatured),
            isBookingClosed: Boolean(item.isBookingClosed),
            raw: item,
          };
        });

        setSummaryItems(mapped);

        if (initialChadhavaId && !selectedChadhava) {
          const found = rows.find(
            (r: any) =>
              r.pujaId === initialChadhavaId ||
              r._id === initialChadhavaId ||
              String(r.title || '').toLowerCase() === String(initialChadhavaId).toLowerCase()
          );
          if (found) {
            applyRawDetail(found, loadedSettings);
            setCurrentStep('details');
          }
        }
      } catch (err: any) {
        console.warn('Failed to load Chadhavas:', err);
        setLoadError(err?.message || 'Unable to load Chadhava offerings.');
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [applyRawDetail, initialChadhavaId, revStrings.chadhavaTitle, selectedChadhava]
  );

  useEffect(() => {
    loadChadhavaCatalog(false);
  }, []);

  useEffect(() => {
    let active = true;
    if (initialChadhavaData) {
      applyRawDetail(initialChadhavaData);
    }
    const targetId =
      initialChadhavaId ||
      initialChadhavaData?.pujaId ||
      initialChadhavaData?._id ||
      initialChadhavaData?.id;
    if (targetId) {
      fetchPublicPujaById(String(targetId), 'chadhava')
        .then((res) => {
          if (active && res?.data) {
            applyRawDetail(res.data, res.data.globalSettings);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [initialChadhavaData, initialChadhavaId]);

  const handleSelectChadhava = async (chadhavaId: string) => {
    const localMatch = rawList.find(
      (item) => item.pujaId === chadhavaId || item._id === chadhavaId || item.id === chadhavaId
    );
    if (localMatch) {
      applyRawDetail(localMatch);
    }
    setScrollToOfferingsSignal(0);
    if (currentStep === 'explore' || currentStep === 'catalog' || currentStep === 'saved') {
      setDetailsOriginStep(currentStep);
    } else if (currentStep !== 'details') {
      setDetailsOriginStep('explore');
    }
    setCurrentStep('details');

    try {
      const res = await fetchPublicPujaById(chadhavaId, 'chadhava');
      if (res?.data) {
        applyRawDetail(res.data, res.data.globalSettings);
      }
    } catch {
      // Keep local snapshot
    }
  };

  const handleRefreshDetail = async () => {
    const id = selectedChadhava?.pujaId || selectedChadhava?.id;
    if (!id) {
      await loadChadhavaCatalog(true);
      return;
    }
    try {
      setIsRefreshing(true);
      const res = await fetchPublicPujaById(id, 'chadhava');
      if (res?.data) applyRawDetail(res.data, res.data.globalSettings);
    } catch {
      // ignore
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleUpdateCartItem = (
    item: ChadhavaPlanInfo,
    purchaseType: 'one_time' | 'subscription',
    delta: number
  ) => {
    const unitPrice =
      purchaseType === 'subscription'
        ? Number(item.subscriptionPrice || 0)
        : Number(item.oneTimePrice ?? 0);

    setSelectedItems((prev) => {
      const idx = prev.findIndex((i) => i.id === item.id && i.purchaseType === purchaseType);
      if (idx === -1) {
        if (delta <= 0) return prev;
        return [
          ...prev,
          {
            id: item.id,
            name: item.title,
            devoteeCount: 1,
            price: unitPrice,
            quantity: purchaseType === 'subscription' ? 1 : delta,
            purchaseType,
            billingCycle: purchaseType === 'subscription' ? item.billingCycle || 'Monthly' : undefined,
            image: item.image,
          },
        ];
      }
      // Chadhava subscriptions have a fixed amount/quantity (cannot increase or decrease)
      if (purchaseType === 'subscription') {
        if (delta < 0) {
          return prev.filter((_, i) => i !== idx);
        }
        return prev;
      }
      const nextQty = prev[idx].quantity + delta;
      if (nextQty <= 0) {
        return prev.filter((_, i) => i !== idx);
      }
      const copy = [...prev];
      copy[idx] = { ...copy[idx], quantity: nextQty };
      return copy;
    });
  };

  const offeringsSubtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedItems]
  );

  const basketTitleDisplay = useMemo(() => {
    if (selectedItems.length > 0) {
      const uniqueNames = Array.from(new Set(selectedItems.map((i) => i.name).filter(Boolean)));
      if (uniqueNames.length > 0) return uniqueNames.join(', ');
    }
    return selectedChadhava?.title || revStrings.chadhavaTitle;
  }, [revStrings.chadhavaTitle, selectedChadhava?.title, selectedItems]);

  const basketHeroItem = useMemo(() => {
    const firstId = selectedItems[0]?.id;
    const matchFromList = firstId
      ? rawList.find((r: any) => String(r.pujaId || r._id || r.id) === String(firstId))
      : null;
    if (selectedChadhava && (!firstId || selectedChadhava.pujaId === firstId || selectedChadhava.id === firstId)) {
      return {
        id: selectedChadhava.pujaId || selectedChadhava.id,
        title: selectedChadhava.title,
        subtitle: selectedChadhava.templeLocation || selectedChadhava.shortDescription,
        templeLocation: selectedChadhava.templeLocation || '',
        image: selectedChadhava.cover || selectedChadhava.image,
        cover: selectedChadhava.cover || '',
        category: selectedChadhava.category || '',
        pujaDate: selectedChadhava.pujaDate || '',
      };
    }
    if (matchFromList) {
      const cover = matchFromList.cover || (Array.isArray(matchFromList.images) && matchFromList.images[0]) || '';
      return {
        id: String(matchFromList.pujaId || matchFromList._id),
        title: basketTitleDisplay,
        subtitle: [matchFromList.templeName, matchFromList.location].filter(Boolean).join(', '),
        templeLocation: [matchFromList.templeName, matchFromList.location].filter(Boolean).join(', '),
        image: resolvePujaImageSource(cover),
        cover,
        category: matchFromList.category || '',
        pujaDate: matchFromList.pujaDate || '',
      };
    }
    return {
      id: selectedChadhava?.pujaId || selectedChadhava?.id || selectedItems[0]?.id || '',
      title: basketTitleDisplay,
      subtitle: selectedChadhava?.templeLocation || selectedChadhava?.shortDescription || '',
      templeLocation: selectedChadhava?.templeLocation || '',
      image: selectedChadhava?.cover || selectedChadhava?.image || selectedItems[0]?.image,
      cover: selectedChadhava?.cover || '',
      category: selectedChadhava?.category || '',
      pujaDate: selectedChadhava?.pujaDate || '',
    };
  }, [basketTitleDisplay, rawList, selectedChadhava, selectedItems]);

  const syntheticPackageSummary: PujaPackage = useMemo(() => {
    const first = selectedItems[0];
    const totalUnits = selectedItems.reduce((sum, item) => sum + item.quantity, 0);
    return {
      id: first?.id || basketHeroItem.id || 'chadhava-selection',
      name:
        selectedItems.length > 0
          ? selectedItems.map((i) => `${i.name} x${i.quantity}`).join(', ')
          : basketTitleDisplay,
      devoteeCount: devotees.length || 1,
      devoteeLabel: `${totalUnits || 1} ${(totalUnits || 1) === 1 ? 'offering' : 'offerings'}`,
      price: offeringsSubtotal,
      image: first?.image || basketHeroItem.cover || '',
    };
  }, [basketHeroItem.cover, basketHeroItem.id, basketTitleDisplay, devotees.length, offeringsSubtotal, selectedItems]);

  const requiresShipping = useMemo(() => {
    const shipPattern = /prasad\s*delivery|shipping/i;
    if (shipPattern.test(selectedChadhava?.inclusions || '')) return true;
    return selectedItems.some((item) => {
      const match = rawList.find((r: any) => String(r.pujaId || r._id || r.id) === String(item.id));
      return Boolean(match && shipPattern.test(match.inclusions || ''));
    });
  }, [rawList, selectedChadhava?.inclusions, selectedItems]);

  const handleSelectAddress = (addr: SavedAddress) => {
    setSelectedAddress(addr);
    AsyncStorage.setItem(selectedAddressStorageKey, addr.id).catch(() => {});
  };

  const returnToOfferingsFromFlow = useCallback(() => {
    if (sankalpOriginStep === 'explore' || sankalpOriginStep === 'catalog') {
      setScrollToOfferingsSignal(0);
      setCurrentStep(sankalpOriginStep);
      return;
    }
    setScrollToOfferingsSignal((c) => c + 1);
    setCurrentStep('details');
  }, [sankalpOriginStep]);

  const handleHeaderBack = useCallback(() => {
    switch (currentStep) {
      case 'explore':
        onBackPress();
        break;
      case 'catalog':
      case 'saved':
        setCurrentStep('explore');
        break;
      case 'my_offerings':
        if (initialStep === 'my_bookings' || initialStep === 'my_offerings') {
          onBackPress();
        } else {
          setCurrentStep('explore');
        }
        break;
      case 'details':
        setScrollToOfferingsSignal(0);
        setCurrentStep(detailsOriginStep || 'explore');
        break;
      case 'sankalp':
        returnToOfferingsFromFlow();
        break;
      case 'confirm':
        setCurrentStep('sankalp');
        break;
    }
  }, [currentStep, detailsOriginStep, initialStep, onBackPress, returnToOfferingsFromFlow]);

  useEffect(() => {
    const onBack = () => {
      if (bookingSuccessModal) {
        setBookingSuccessModal(false);
        setAppliedCoupon(null);
        setSelectedItems([]);
        onBackPress();
        return true;
      }
      if (isCheckoutModalVisible) {
        setIsCheckoutModalVisible(false);
        return true;
      }
      handleHeaderBack();
      return true;
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', onBack);
    return () => sub.remove();
  }, [bookingSuccessModal, isCheckoutModalVisible, handleHeaderBack, onBackPress]);

  const isCurrentWishlisted = useMemo(
    () => isRitualWishlisted(savedChadhavas, selectedChadhava),
    [savedChadhavas, selectedChadhava]
  );

  const handleToggleWishlist = async () => {
    if (!selectedChadhava) return;
    const targetIds = new Set(
      [selectedChadhava.id, selectedChadhava.pujaId].filter(Boolean).map(String)
    );
    const isAlreadyWishlisted = isRitualWishlisted(savedChadhavas, selectedChadhava);
    const updated = isAlreadyWishlisted
      ? savedChadhavas.filter((p) => !targetIds.has(String(p.id)) && !targetIds.has(String((p as any).pujaId || '')))
      : [
          ...savedChadhavas,
          {
            id: selectedChadhava.pujaId || selectedChadhava.id,
            pujaId: selectedChadhava.pujaId || selectedChadhava.id,
            moduleType: 'chadhava' as const,
            title: selectedChadhava.title,
            subtitle: selectedChadhava.subtitle || '',
            templeLocation: selectedChadhava.templeLocation || '',
            pujaDate: selectedChadhava.pujaDate || '',
            price: selectedChadhava.startsFrom || 0,
            image: selectedChadhava.cover || selectedChadhava.images?.[0] || selectedChadhava.image,
            category: selectedChadhava.category,
            savedAt: new Date().toISOString(),
          },
        ];
    setIsSavedRemoved(isAlreadyWishlisted);
    setSavedChadhavas(updated);
    setIsSavedModalVisible(true);
    await saveRitualWishlist('chadhava', updated, userId);
  };

  const handleRemoveSaved = async (id: string) => {
    const updated = savedChadhavas.filter((p) => String(p.id) !== String(id));
    setSavedChadhavas(updated);
    await saveRitualWishlist('chadhava', updated, userId);
  };

  const handleShare = async () => {
    if (!selectedChadhava) return;
    await Share.share({
      title: selectedChadhava.title,
      message: `${selectedChadhava.title} on Rudhvi: rudhvi://chadhava/${selectedChadhava.id}`,
    }).catch(() => {});
  };

  const handleContinueFromSankalp = () => {
    const filled = devotees.filter((d) => d.name?.trim() || d.gender?.trim());
    if (filled.length === 0) {
      setDevoteeErrorModal({
        visible: true,
        message: revStrings.chadhavaSankalpMissingError,
      });
      return;
    }
    for (let i = 0; i < devotees.length; i++) {
      const dev = devotees[i];
      if (dev.name?.trim() && !dev.gender?.trim()) {
        setDevoteeErrorModal({ visible: true, message: `Please select gender for Devotee ${i + 1}.` });
        return;
      }
      if (!dev.name?.trim() && dev.gender?.trim()) {
        setDevoteeErrorModal({ visible: true, message: `Please enter name for Devotee ${i + 1}.` });
        return;
      }
    }
    if (requiresShipping && !selectedAddress) {
      setDevoteeErrorModal({
        visible: true,
        message: strings.addressRequiredError || 'Please select a delivery address.',
      });
      setIsAddressModalVisible(true);
      return;
    }
    setCurrentStep('confirm');
  };

  const executeFinalCheckout = async () => {
    try {
      setIsSubmitting(true);
      const couponDiscount = appliedCoupon?.valid ? Math.round(appliedCoupon.discountAmount || 0) : 0;
      const totalAmount = Math.max(0, offeringsSubtotal - couponDiscount);
      const filledDevotees = devotees.filter((d) => d.name && d.name.trim().length > 0);

      const payload = {
        moduleType: 'chadhava' as const,
        pujaId: basketHeroItem.id,
        userId,
        pujaTitle: basketTitleDisplay,
        templeLocation: basketHeroItem.templeLocation,
        pujaDate: basketHeroItem.pujaDate,
        chadhavaImage: basketHeroItem.cover,
        selectedPackage: {
          id: syntheticPackageSummary.id,
          name: syntheticPackageSummary.name,
          devoteeCount: syntheticPackageSummary.devoteeCount,
          price: offeringsSubtotal,
        },
        selectedPackages: selectedItems.map((i) => ({
          id: i.id,
          name: i.name,
          devoteeCount: i.devoteeCount,
          price: i.price,
          quantity: i.quantity,
          purchaseType: i.purchaseType,
          billingCycle: i.billingCycle,
          image: typeof i.image === 'string' ? i.image : undefined,
        })),
        devotees: filledDevotees.length > 0 ? filledDevotees : devotees,
        contactDetails: { phone: contactPhone, email: contactEmail },
        deliveryAddress: requiresShipping ? selectedAddress : undefined,
        requiresShipping,
        optionalSevas: [],
        couponCode: appliedCoupon?.valid ? appliedCoupon.code : undefined,
        discountAmount: couponDiscount > 0 ? couponDiscount : undefined,
        totalAmount,
      };

      const hasSubItem = selectedItems.some((i) => i.purchaseType === 'subscription');
      const initRes = await initiatePaymentApi({
        purpose: hasSubItem ? 'chadhava_subscription' : 'chadhava_booking',
        paymentMode: totalAmount <= 0 ? 'wallet' : selectedPaymentMode,
        customerName:
          filledDevotees[0]?.name || user?.fullName || 'Devotee',
        customerPhone: contactPhone || user?.mobileNumber || '9999999999',
        customerEmail: contactEmail || user?.email || undefined,
        ...payload,
      });

      if (!initRes?.success || !initRes?.data) {
        setIsCheckoutModalVisible(false);
        setDevoteeErrorModal({
          visible: true,
          message: initRes?.message || 'Unable to initiate payment for your offering.',
        });
        return;
      }

      const initData = initRes.data;
      if (initData.requiresGatewayCheckout && initData.paymentOrderId) {
        setIsCheckoutModalVisible(false);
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

      const fulfillmentRef = initData.fulfillment || {};
      const shortChadhavaId =
        fulfillmentRef.bookingId ||
        (fulfillmentRef.referenceMongoId
          ? `CHD-${String(fulfillmentRef.referenceMongoId).slice(-6).toUpperCase()}`
          : `CHD-${Math.floor(100000 + Math.random() * 900000)}`);
      await refreshBalance().catch(() => {});
      setAppliedCoupon(null);
      setBookingId(shortChadhavaId);
      setIsCheckoutModalVisible(false);
      setBookingSuccessModal(true);

      addNotification(
        {
          title: 'Sacred Chadhava Confirmed 🙏',
          message: `Your ${payload.pujaTitle} offering (#${shortChadhavaId}) has been received. Track Sankalp & darshan updates anytime in My Chadhavas.`,
          type: 'puja',
          actionRoute: 'my_offerings',
          actionParams: {
            bookingId: fulfillmentRef.referenceMongoId || shortChadhavaId,
            moduleType: 'chadhava',
          },
          iconName: 'flower-outline',
          iconColor: '#9E1B22',
        },
        { skipRemoteCreate: true }
      ).catch(() => {});
    } catch (err: any) {
      setIsCheckoutModalVisible(false);
      setDevoteeErrorModal({
        visible: true,
        message: err?.message || 'Offering could not be completed. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleTabPress = (tabId: string) => {
    if (tabId === 'home') (onNavigateHome ? onNavigateHome() : onBackPress());
    else if (tabId === 'astrologer') onNavigateAstrologers?.();
    else if (tabId === 'puja') onNavigatePuja?.();
    else if (tabId === 'shop') onNavigateShop?.();
    else if (tabId === 'profile') onNavigateProfile?.();
  };

  return (
    <View style={[styles.screenContainer, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {currentStep !== 'explore' &&
        currentStep !== 'catalog' &&
        currentStep !== 'saved' &&
        currentStep !== 'my_offerings' && (
          <PujaBookingHeader
            onBack={handleHeaderBack}
            rightAction={currentStep === 'details' ? 'wishlist_share' : 'none'}
            isWishlisted={isCurrentWishlisted}
            onToggleWishlist={handleToggleWishlist}
            onShare={handleShare}
          />
        )}

      <View style={styles.contentContainer}>
        {currentStep === 'explore' && (
          <ChadhavaExploreView
            strings={strings}
            chadhavas={summaryItems}
            categories={dynamicCategories}
            globalSettings={globalSettings}
            selectedItems={selectedItems}
            onUpdateItem={handleUpdateCartItem}
            onContinueToSankalp={() => {
              setSankalpOriginStep('explore');
              setCurrentStep('sankalp');
            }}
            isLoading={isLoading}
            refreshing={isRefreshing}
            loadError={loadError}
            onRefresh={() => loadChadhavaCatalog(true)}
            onSelectChadhava={handleSelectChadhava}
            onOpenCatalog={() => setCurrentStep('catalog')}
            onOpenSubscriptions={onNavigateSubscriptions}
            onOpenMyOfferings={() => setCurrentStep('my_offerings')}
            onOpenSaved={() => setCurrentStep('saved')}
            onBack={onBackPress}
            onHelpPress={() => setShowExplanationModal(true)}
            onNotificationPress={onNavigateNotifications}
            onTabPress={handleTabPress}
            currentLanguage={currentLanguage}
          />
        )}

        {currentStep === 'catalog' && (
          <ChadhavaCatalogView
            strings={strings}
            chadhavas={summaryItems}
            categories={dynamicCategories}
            selectedItems={selectedItems}
            onUpdateItem={handleUpdateCartItem}
            onContinueToSankalp={() => {
              setSankalpOriginStep('catalog');
              setCurrentStep('sankalp');
            }}
            showHelpButton={Boolean(
              globalSettings?.listPage?.helpModal &&
                (globalSettings.listPage.helpModal.title?.trim() ||
                  globalSettings.listPage.helpModal.description?.trim() ||
                  (globalSettings.listPage.helpModal.points &&
                    globalSettings.listPage.helpModal.points.length > 0))
            )}
            isLoading={isLoading}
            refreshing={isRefreshing}
            onRefresh={() => loadChadhavaCatalog(true)}
            onSelectChadhava={handleSelectChadhava}
            onBack={() => setCurrentStep('explore')}
            onHelpPress={() => setShowExplanationModal(true)}
            onNotificationPress={onNavigateNotifications}
            currentLanguage={currentLanguage}
          />
        )}

        {currentStep === 'my_offerings' && (
          <MyBookingsView
            moduleType="chadhava"
            onBack={() =>
              initialStep === 'my_bookings' || initialStep === 'my_offerings'
                ? onBackPress()
                : setCurrentStep('explore')
            }
            onExploreMore={() => setCurrentStep('explore')}
            onOpenSubscriptions={onNavigateSubscriptions}
            currentLanguage={currentLanguage}
            focusBookingId={initialFocusBookingId}
          />
        )}

        {currentStep === 'saved' && (
          <SavedPujasView
            strings={strings}
            moduleType="chadhava"
            savedPujas={savedChadhavas}
            isLoading={isLoadingWishlist}
            refreshing={isRefreshing}
            onRefresh={() => loadChadhavaCatalog(true)}
            onSelectPuja={(id) => id && handleSelectChadhava(id)}
            onRemovePuja={handleRemoveSaved}
            onBack={() => setCurrentStep('explore')}
            onExploreMore={() => setCurrentStep('explore')}
            currentLanguage={currentLanguage}
          />
        )}

        {currentStep === 'details' && (
          <ChadhavaDetailsView
            strings={strings}
            currentLanguage={currentLanguage}
            chadhava={selectedChadhava}
            globalSettings={globalSettings}
            selectedItems={selectedItems}
            onUpdateOfferingItem={handleUpdateCartItem}
            onContinueToSankalp={() => {
              setSankalpOriginStep('details');
              setCurrentStep('sankalp');
            }}
            scrollToOfferingsSignal={scrollToOfferingsSignal}
            isLoading={!selectedChadhava || (isLoading && !selectedChadhava?.title)}
            refreshing={isRefreshing}
            onRefresh={handleRefreshDetail}
          />
        )}

        {currentStep === 'sankalp' && (
          <ChadhavaSankalpView
            strings={strings}
            currentLanguage={currentLanguage}
            chadhavaTitle={basketHeroItem.title}
            chadhavaSubtitle={basketHeroItem.subtitle}
            chadhavaImage={basketHeroItem.image}
            selectedItems={selectedItems}
            devotees={devotees}
            onChangeDevotees={setDevotees}
            contactPhone={contactPhone}
            onChangeContactPhone={setContactPhone}
            contactEmail={contactEmail}
            onChangeContactEmail={setContactEmail}
            requiresShipping={requiresShipping}
            selectedAddress={selectedAddress}
            onOpenAddressModal={() => setIsAddressModalVisible(true)}
            onBackToOfferings={returnToOfferingsFromFlow}
            onContinue={handleContinueFromSankalp}
          />
        )}

        {currentStep === 'confirm' && (
          <ChadhavaConfirmOfferingView
            strings={strings}
            currentLanguage={currentLanguage}
            chadhavaId={basketHeroItem.id}
            chadhavaTitle={basketHeroItem.title}
            chadhavaCategory={basketHeroItem.category}
            chadhavaImage={basketHeroItem.image}
            templeLocation={basketHeroItem.templeLocation}
            userId={user?.userId}
            selectedItems={selectedItems}
            devotees={devotees}
            contactPhone={contactPhone}
            contactEmail={contactEmail}
            requiresShipping={requiresShipping}
            selectedAddress={selectedAddress}
            onEditAddress={() => setIsAddressModalVisible(true)}
            appliedCoupon={appliedCoupon}
            onApplyCoupon={setAppliedCoupon}
            isSubmitting={isSubmitting}
            onEditOfferings={returnToOfferingsFromFlow}
            onEditSankalp={() => setCurrentStep('sankalp')}
            onBack={() => setCurrentStep('sankalp')}
            onConfirmCheckout={() => {
              if (requiresShipping && !selectedAddress) {
                setDevoteeErrorModal({
                  visible: true,
                  message: strings.addressRequiredError || 'Please select a delivery address.',
                });
                setIsAddressModalVisible(true);
                return;
              }
              setIsCheckoutModalVisible(true);
            }}
          />
        )}
      </View>

      <PujaCheckoutConfirmModal
        visible={isCheckoutModalVisible}
        onClose={() => setIsCheckoutModalVisible(false)}
        onConfirm={executeFinalCheckout}
        selectedPaymentMode={selectedPaymentMode}
        onSelectPaymentMode={setSelectedPaymentMode}
        walletBalance={balance}
        paymentConfig={paymentConfig}
        isSubmitting={isSubmitting}
        moduleType="chadhava"
        currentLanguage={currentLanguage}
        checkoutModalSettings={globalSettings?.checkoutModal}
        pujaTitle={basketTitleDisplay}
        templeLocation={basketHeroItem.templeLocation}
        pujaDate={basketHeroItem.pujaDate}
        selectedPackage={syntheticPackageSummary}
        selectedChadhavaItems={selectedItems}
        packageSubtotalOverride={offeringsSubtotal}
        couponDiscount={appliedCoupon?.valid ? Math.round(appliedCoupon.discountAmount || 0) : 0}
        couponCode={appliedCoupon?.valid ? appliedCoupon.code : undefined}
        devotees={devotees}
        selectedSevas={[]}
        contactPhone={contactPhone}
        contactEmail={contactEmail}
        requiresShipping={requiresShipping}
        selectedAddress={selectedAddress}
        strings={strings}
      />

      <SavedAddressesModal
        visible={isAddressModalVisible}
        onClose={() => setIsAddressModalVisible(false)}
        onSelectAddress={handleSelectAddress}
        selectedAddressId={selectedAddress?.id || null}
        currentLanguage={currentLanguage}
      />

      <SavedPujaSuccessModal
        visible={isSavedModalVisible}
        onClose={() => setIsSavedModalVisible(false)}
        onViewSaved={() => {
          setIsSavedModalVisible(false);
          setCurrentStep('saved');
        }}
        pujaTitle={selectedChadhava?.title || revStrings.chadhavaTitle}
        isRemoved={isSavedRemoved}
        currentLanguage={currentLanguage}
      />

      <DivineConfirmModal
        visible={devoteeErrorModal.visible}
        onClose={() => setDevoteeErrorModal({ visible: false, message: '' })}
        onConfirm={() => setDevoteeErrorModal({ visible: false, message: '' })}
        title="Details Required"
        message={devoteeErrorModal.message}
        iconName="person-outline"
        confirmText="Understood"
        singleButton
      />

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

      <CashfreeCheckoutModal
        visible={gatewaySession.visible}
        paymentOrderId={gatewaySession.paymentOrderId}
        checkoutUrl={gatewaySession.checkoutUrl}
        environment={gatewaySession.environment}
        totalAmount={gatewaySession.totalAmount}
        walletUsedAmount={gatewaySession.walletUsedAmount}
        gatewayAmount={gatewaySession.gatewayAmount}
        currentLanguage={currentLanguage}
        onSuccess={async (verifyData) => {
          setGatewaySession((prev) => ({ ...prev, visible: false }));
          await refreshBalance().catch(() => {});
          const fulfillment = verifyData?.fulfillment || {};
          const shortCode =
            fulfillment.bookingId ||
            verifyData?.referenceId ||
            (verifyData?.referenceMongoId
              ? `CHD-${String(verifyData.referenceMongoId).slice(-6).toUpperCase()}`
              : `CHD-${Date.now().toString().slice(-6)}`);
          setAppliedCoupon(null);
          setBookingId(shortCode);
          setBookingSuccessModal(true);
        }}
        onCancelOrClose={(reason) => {
          setGatewaySession((prev) => ({ ...prev, visible: false }));
          if (reason && reason !== 'Cancelled') {
            setPaymentErrorMessage(reason);
          }
        }}
        onRetry={() => {
          setGatewaySession((prev) => ({ ...prev, visible: false }));
          executeFinalCheckout();
        }}
      />

      <Modal
        visible={bookingSuccessModal}
        transparent
        animationType="fade"
        onRequestClose={() => {
          setBookingSuccessModal(false);
          setAppliedCoupon(null);
          setSelectedItems([]);
          if (onNavigateHome) onNavigateHome();
          else onBackPress();
        }}
      >
        <View style={styles.successModalOverlay}>
          <View style={[styles.successModalCard, { borderRadius: scaleWidth(18), padding: scaleWidth(20) }]}>
            <View style={[styles.successIconCircle, { width: scaleWidth(56), height: scaleWidth(56), borderRadius: scaleWidth(28) }]}>
              <Text style={{ fontSize: scaleFont(28) }}>🪔</Text>
            </View>
            <Text style={[styles.successTitle, { fontSize: scaleFont(20), marginTop: scaleHeight(12) }]}>
              {revStrings.chadhavaSuccessTitle}
            </Text>
            <Text style={[styles.bookingReferenceText, { fontSize: scaleFont(12), marginVertical: scaleHeight(6) }]}>
              {revStrings.chadhavaOfferingIdLabel}: #{bookingId}
            </Text>
            <Text style={[styles.successMessage, { fontSize: scaleFont(13), marginBottom: scaleHeight(18) }]}>
              {revStrings.chadhavaSuccessMsg}
            </Text>
            <TouchableOpacity
              style={[styles.doneButton, { height: scaleHeight(44), borderRadius: scaleWidth(22) }]}
              onPress={() => {
                setBookingSuccessModal(false);
                setAppliedCoupon(null);
                setSelectedItems([]);
                if (onNavigateHome) onNavigateHome();
                else onBackPress();
              }}
              activeOpacity={0.88}
            >
              <Text style={[styles.doneButtonText, { fontSize: scaleFont(14) }]}>{strings.done}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      <PageExplanationModal
        visible={showExplanationModal}
        onClose={() => setShowExplanationModal(false)}
        title={globalSettings?.listPage?.helpModal?.title || globalSettings?.listPage?.pageTitle || ''}
        kicker={globalSettings?.listPage?.helpModal?.kicker || ''}
        subtitle={globalSettings?.listPage?.helpModal?.subtitle || ''}
        description={globalSettings?.listPage?.helpModal?.description || ''}
        points={(globalSettings?.listPage?.helpModal?.points || []) as any}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: { flex: 1, backgroundColor: '#FCFAF7' },
  contentContainer: { flex: 1 },
  successModalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  successModalCard: {
    backgroundColor: '#FFFFFF',
    width: '100%',
    maxWidth: 360,
    alignItems: 'center',
    elevation: 8,
  },
  successIconCircle: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: { fontFamily: 'serif', fontWeight: '700', color: '#800000', textAlign: 'center' },
  bookingReferenceText: {
    fontWeight: '700',
    color: '#B45309',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 8,
  },
  successMessage: { color: '#4B5563', textAlign: 'center', lineHeight: 18 },
  doneButton: { backgroundColor: '#8B0D18', width: '100%', alignItems: 'center', justifyContent: 'center', elevation: 2 },
  doneButtonText: { color: '#FFFFFF', fontWeight: '700' },
});

