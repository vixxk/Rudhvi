import React, { useState, useMemo, useEffect, useCallback } from 'react';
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
  OptionalSeva,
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
import { PopularPujaItem } from './components/OnlinePujaExploreView';
import { CatalogPujaItem } from './components/AllPujasView';

import { OnlinePujaExploreView } from './components/OnlinePujaExploreView';
import { AllPujasView } from './components/AllPujasView';
import { PujaBookingHeader } from './components/PujaBookingHeader';
import { PujaDetailsView, resolvePujaImageSource } from './components/PujaDetailsView';
import { SelectPackageView } from './components/SelectPackageView';
import { DevoteeDetailsView } from './components/DevoteeDetailsView';
import {
  OptionalSevaView,
  AddOnGroupSection,
  computeAppliedAddOnGroupDiscounts,
} from './components/OptionalSevaView';
import { ConfirmBookingView } from './components/ConfirmBookingView';
import PujaCheckoutConfirmModal from './components/PujaCheckoutConfirmModal';
import SavedPujaSuccessModal from './components/SavedPujaSuccessModal';
import { SavedPujasView, SavedPujaItem } from './components/SavedPujasView';
import { MyBookingsView } from './components/MyBookingsView';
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
import { getCompletedDevotees, validatePujaDevotees } from '../../../utils/pujaDevoteeUtils';

export type PujaBookingStep =
  | 'explore'
  | 'all_pujas'
  | 'details'
  | 'package'
  | 'sankalp'
  | 'seva'
  | 'confirm'
  | 'saved_pujas'
  | 'my_bookings';

interface PujaBookingScreenProps {
  moduleType?: 'puja' | 'chadhava';
  onBackPress: () => void;
  onNavigateHome?: () => void;
  onNavigateAstrologers?: () => void;
  onNavigateShop?: () => void;
  onNavigateProfile?: () => void;
  onNavigateNotifications?: () => void;
  currentLanguage?: string;
  initialPujaId?: string;
  initialStep?: PujaBookingStep;
  initialPujaData?: any;
  initialFocusBookingId?: string;
}

export default function PujaBookingScreen({
  moduleType = 'puja',
  onBackPress,
  onNavigateHome,
  onNavigateAstrologers,
  onNavigateShop,
  onNavigateProfile,
  onNavigateNotifications,
  currentLanguage = 'English',
  initialPujaId,
  initialStep,
  initialPujaData,
  initialFocusBookingId,
}: PujaBookingScreenProps): React.JSX.Element {
  const isChadhava = moduleType === 'chadhava';
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const { addNotification } = useNotifications();
  const { user } = useAuth();

  const strings = useMemo(() => getPujaTranslation(currentLanguage), [currentLanguage]);
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const [currentStep, setCurrentStep] = useState<PujaBookingStep>(initialStep || 'explore');
  const [previousStep, setPreviousStep] = useState<PujaBookingStep>('explore');

  useEffect(() => {
    if (initialStep) setCurrentStep(initialStep);
  }, [initialStep]);

  const [globalSettings, setGlobalSettings] = useState<PujaModuleGlobalSettings | null>(null);
  const [dynamicCategories, setDynamicCategories] = useState<Array<{ id: string; label: string }>>([]);

  const [selectedPuja, setSelectedPuja] = useState<any>(initialPujaData || null);
  const [availablePackages, setAvailablePackages] = useState<PujaPackage[]>([]);
  const [selectedPackage, setSelectedPackage] = useState<PujaPackage | null>(null);
  const [selectedChadhavaItems, setSelectedChadhavaItems] = useState<SelectedChadhavaPackageItem[]>([]);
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

  const [availableAddOnGroups, setAvailableAddOnGroups] = useState<AddOnGroupSection[]>([]);
  const [availableSingleAddOns, setAvailableSingleAddOns] = useState<OptionalSeva[]>([]);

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

  const [selectedSevas, setSelectedSevas] = useState<OptionalSeva[]>([]);
  const [savedPujas, setSavedPujas] = useState<SavedPujaItem[]>([]);
  const [isSavedModalVisible, setIsSavedModalVisible] = useState(false);
  const [isSavedRemoved, setIsSavedRemoved] = useState(false);

  const [isCheckoutModalVisible, setIsCheckoutModalVisible] = useState(false);
  const [showExplanationModal, setShowExplanationModal] = useState(false);
  const [devoteeErrorModal, setDevoteeErrorModal] = useState<{ visible: boolean; message: string }>({
    visible: false,
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccessModal, setBookingSuccessModal] = useState(false);
  const [bookingId, setBookingId] = useState('');

  const [isLoadingPujas, setIsLoadingPujas] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [allRawPujas, setAllRawPujas] = useState<any[]>([]);
  const [liveExplorePujas, setLiveExplorePujas] = useState<PopularPujaItem[]>([]);
  const [liveCatalogPujas, setLiveCatalogPujas] = useState<CatalogPujaItem[]>([]);

  const userId = user?.userId || 'default_user';
  const addressesStorageKey = `@rudhvi_saved_addresses_${userId}`;
  const selectedAddressStorageKey = `@rudhvi_selected_address_${userId}`;
  const wishlistKind: 'puja' | 'chadhava' = isChadhava ? 'chadhava' : 'puja';
  const [isLoadingWishlist, setIsLoadingWishlist] = useState(true);

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<SavedAddress | null>(null);
  const [isAddressModalVisible, setIsAddressModalVisible] = useState(false);

  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(addressesStorageKey),
      AsyncStorage.getItem(selectedAddressStorageKey),
    ])
      .then(([rawList, rawSelected]) => {
        const parsedList: SavedAddress[] = rawList ? JSON.parse(rawList) : [];
        let list = Array.isArray(parsedList) ? parsedList : [];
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
        if (rawSelected && list.some((a) => a.id === rawSelected)) {
          setSelectedAddress(list.find((a) => a.id === rawSelected) || list[0] || null);
        } else {
          setSelectedAddress(list[0] || null);
        }
      })
      .catch(() => {
        setSavedAddresses([]);
        setSelectedAddress(null);
      });
  }, [addressesStorageKey, selectedAddressStorageKey, user]);

  const handleSelectAddress = (addr: SavedAddress) => {
    setSelectedAddress(addr);
    AsyncStorage.setItem(selectedAddressStorageKey, addr.id).catch(() => {});
  };

  useEffect(() => {
    setIsLoadingWishlist(true);
    loadRitualWishlist(wishlistKind, userId)
      .then(setSavedPujas)
      .catch(() => {})
      .finally(() => setIsLoadingWishlist(false));
  }, [userId, wishlistKind]);

  const resolvePujaCoverImage = (item: any) => {
    const coverUrl =
      item?.cover ||
      (Array.isArray(item?.images) && item.images.length > 0 ? item.images[0] : null);
    return resolvePujaImageSource(coverUrl);
  };

  const applyRawToSelectedState = useCallback(
    (raw: any, bookFor?: 'individual' | 'couple' | 'family', settingsOverride?: PujaModuleGlobalSettings | null) => {
      if (!raw) return;
      const imagesArr: string[] =
        Array.isArray(raw.images) && raw.images.length > 0
          ? raw.images.filter(Boolean)
          : raw.cover
          ? [raw.cover]
          : [];

      const activePuja: any = {
        ...raw,
        id: raw.pujaId || raw._id || raw.id,
        pujaId: raw.pujaId || raw._id || raw.id,
        title: raw.title || '',
        shortDescription: raw.shortDescription ?? '',
        subtitle: raw.shortDescription || raw.subtitle || '',
        description: raw.description || raw.subtitle || '',
        templeLocation: [raw.templeName, raw.location].filter(Boolean).join(', '),
        price: Number(raw.startsFrom ?? raw.price ?? 0),
        startsFrom: Number(raw.startsFrom ?? raw.price ?? 0),
        image: resolvePujaCoverImage(raw),
        cover: imagesArr[0] || raw.cover,
        images: imagesArr,
        globalSettings: raw.globalSettings || settingsOverride || globalSettings || undefined,
      };

      const freshSettings = raw.globalSettings || settingsOverride;
      if (freshSettings) {
        setGlobalSettings(freshSettings);
      }

      setSelectedPuja(activePuja);

      // Hydrate packages from Spec 1.4 / 2.2 (with legacy priceTiers fallback before static defaults)
      let pkgs: PujaPackage[] = [];
      if (Array.isArray(raw.packages) && raw.packages.length > 0) {
        pkgs = raw.packages.filter(Boolean).map((p: any) => {
          const count = Number(p.devoteeCount || 1);
          return {
            id: String(p._id || p.id),
            name: p.packageName || p.name,
            tag: p.packageBadge || undefined,
            devoteeCount: count,
            devoteeLabel: `${count} ${count > 1 ? 'Devotees' : 'Devotee'}`,
            price: Number(p.price ?? p.oneTimePrice ?? p.subscriptionPrice ?? 0),
            image: p.image || '',
            descriptionHtml: p.packageDescription || '',
            oneTimeEnabled: p.oneTimeEnabled !== false,
            oneTimePrice: Number(p.oneTimePrice ?? p.price ?? 0),
            subscriptionEnabled: Boolean(p.subscriptionEnabled),
            subscriptionPrice: Number(p.subscriptionPrice ?? 0),
            billingCycle: p.billingCycle || 'Monthly',
            subscriptionBadge: p.subscriptionBadge || p.packageBadge || '',
          };
        });
      } else if (Array.isArray(raw.priceTiers) && raw.priceTiers.length > 0) {
        pkgs = raw.priceTiers
          .filter((t: any) => t && t.enabled !== false)
          .map((t: any) => {
            const tierText = `${t.id || ''} ${t.name || ''}`.toLowerCase();
            const isFamily = /family|samuhik|parivar/.test(tierText);
            const isCouple = !isFamily && /couple|joint|dampati/.test(tierText);
            const devoteeCount = isFamily ? 4 : isCouple ? 2 : 1;
            return {
              id: String(t.id || t._id || (isFamily ? 'family' : isCouple ? 'couple' : 'single')),
              name: isFamily
                ? strings.pkgFamily
                : isCouple
                ? strings.pkgCouple
                : t.name || strings.pkgSingle,
              tag: isCouple ? strings.mostOffered : undefined,
              devoteeCount,
              devoteeLabel: isFamily
                ? strings.pkgFamilyDesc
                : isCouple
                ? strings.pkgCoupleDesc
                : strings.pkgSingleDesc,
              price: Number(t.offerPrice ?? t.basePrice ?? activePuja.price ?? 0),
              image: t.image || '',
              oneTimeEnabled: true,
              oneTimePrice: Number(t.offerPrice ?? t.basePrice ?? activePuja.price ?? 0),
              bullets: [
                isFamily
                  ? strings.bulletFamilyDevotees
                  : isCouple
                  ? strings.bulletCoupleDevotees
                  : strings.bulletSingleDevotee,
                strings.bulletPanditCall,
                strings.bulletOptionalOfferings,
                strings.bulletPrasadDelivery,
              ],
            };
          });
      }
      setAvailablePackages(pkgs);

      const chosenType = bookFor || 'couple';
      const targetPkg =
        pkgs.find((p) => {
          const lowerName = String(p.name || '').toLowerCase();
          if (chosenType === 'family') {
            return p.id === 'family' || /family|samuhik|parivar/.test(lowerName) || p.devoteeCount >= 3;
          }
          if (chosenType === 'couple') {
            return p.id === 'couple' || /couple|joint|dampati/.test(lowerName) || p.devoteeCount === 2;
          }
          return p.id === 'single' || /single|individual|solo/.test(lowerName) || p.devoteeCount === 1;
        }) || pkgs[0] || null;
      const nextId = String(activePuja.pujaId || activePuja.id || '');
      const prevId = String(selectedPuja?.pujaId || selectedPuja?.id || '');
      const isSameOffering = Boolean(nextId && prevId && nextId === prevId);
      if (!isSameOffering) {
        setSelectedPackage(targetPkg);
        setSelectedChadhavaItems([]);
        setSelectedSevas([]);
        setAppliedCoupon(null);
      } else {
        setSelectedPackage((prevPkg) => {
          const updatedMatch = pkgs.find((p) => p.id === prevPkg?.id);
          return updatedMatch || targetPkg;
        });
      }

      // Hydrate Add-On Groups & Single Add-Ons (Spec 1.5)
      const mapAddOn = (a: any): OptionalSeva => ({
        id: String(a?._id || a?.id || ''),
        name: a?.name || '',
        tag: a?.badge || undefined,
        description: a?.description || '',
        price: Number(a?.price || 0),
        image: a?.image || a?.imageUrl || '',
      });

      const groups: AddOnGroupSection[] = Array.isArray(raw.addOnGroups)
        ? raw.addOnGroups.map((g: any) => ({
            _id: String(g._id),
            groupName: g.groupName,
            badge: g.badge || undefined,
            comboDiscountEnabled: Boolean(g.comboDiscountEnabled),
            discountType: g.discountType || 'combo_price',
            discountValue: Number(g.discountValue || 0),
            regularTotal: Number(g.regularTotal || 0),
            comboPrice: Number(g.comboPrice || 0),
            comboDiscountAmount: Number(g.comboDiscountAmount || 0),
            comboSavingsPercent: Number(g.comboSavingsPercent || 0),
            addOns: Array.isArray(g.addOns) ? g.addOns.map(mapAddOn) : [],
          }))
        : [];

      let singles: OptionalSeva[] = Array.isArray(raw.singleAddOns)
        ? raw.singleAddOns.map(mapAddOn)
        : [];

      if (groups.length === 0 && singles.length === 0 && Array.isArray(raw.resolvedAddOns)) {
        singles = raw.resolvedAddOns.map(mapAddOn);
      }

      setAvailableAddOnGroups(groups);
      setAvailableSingleAddOns(singles);

      if (!isSameOffering) {
        const count = isChadhava ? 1 : Math.max(1, targetPkg?.devoteeCount || 1);
        setDevotees(
          Array.from({ length: count }, (_, idx) =>
            idx === 0
              ? { name: user?.fullName || '', gender: user?.gender || '', gotra: user?.gotra || '' }
              : { name: '', gender: '', gotra: '' }
          )
        );
      }
    },
    [globalSettings, isChadhava, selectedPuja, strings, user]
  );

  const loadListAndMeta = useCallback(
    async (isPullRefresh = false) => {
      try {
        if (isPullRefresh) setIsRefreshing(true);
        else setIsLoadingPujas(true);

        const [listRes, metaRes] = await Promise.all([
          fetchPublicPujas({ moduleType }),
          fetchPublicPujaMeta(moduleType).catch(() => null),
        ]);

        const metaCats = Array.isArray(metaRes?.data?.categories)
          ? metaRes.data.categories.filter(Boolean).map((c: any) => ({
              id: String(c.name || c.slug || c._id).toLowerCase(),
              label: c.name,
            }))
          : [];
        if (metaCats.length > 0) setDynamicCategories(metaCats);

        const loadedSettings: PujaModuleGlobalSettings | null = metaRes?.data?.settings || null;
        if (loadedSettings) setGlobalSettings(loadedSettings);

        const rows = Array.isArray(listRes?.data) ? listRes.data : [];
        setAllRawPujas(rows);

        const expList: PopularPujaItem[] = rows.map((item: any, idx: number) => ({
          id: item.pujaId || item._id || `item_${idx}`,
          title: item.title || '',
          subtitle: item.shortDescription || item.subtitle || '',
          price: Number(item.startsFrom ?? item.price ?? 0),
          image: resolvePujaCoverImage(item),
          category: String(item.category || '').toLowerCase(),
          categoryName: item.category || '',
          isPopular: Boolean(item.featuredOnHome || item.publishing?.showInFeatured),
          isBookingClosed: Boolean(item.isBookingClosed),
        }));

        const catList: CatalogPujaItem[] = rows.map((item: any, idx: number) => ({
          id: item.pujaId || item._id || `item_${idx}`,
          title: item.title || '',
          subtitle: item.shortDescription || item.subtitle || '',
          templeLocation: [item.templeName, item.location].filter(Boolean).join(', '),
          pujaDate: item.pujaDate || '',
          benefits: Array.isArray(item.benefits) ? item.benefits.join(' • ') : '',
          price: Number(item.startsFrom ?? item.price ?? 0),
          image: resolvePujaCoverImage(item),
          category: String(item.category || '').toLowerCase(),
          categoryName: item.category || '',
          badge: item.featuredOnHome ? strings.popular : undefined,
          rating: typeof item.rating === 'number' ? item.rating : undefined,
          isBookingClosed: Boolean(item.isBookingClosed),
        }));

        setLiveExplorePujas(expList);
        setLiveCatalogPujas(catList);

        if (initialPujaId && !selectedPuja) {
          const match = rows.find(
            (p: any) =>
              p.pujaId === initialPujaId ||
              p._id === initialPujaId ||
              String(p.title).toLowerCase().includes(String(initialPujaId).toLowerCase())
          );
          if (match) {
            applyRawToSelectedState(match, 'couple', loadedSettings);
            setCurrentStep('details');
          }
        }
      } catch (err) {
        console.warn('Load pujas error:', err);
      } finally {
        setIsLoadingPujas(false);
        setIsRefreshing(false);
      }
    },
    [applyRawToSelectedState, initialPujaId, moduleType, selectedPuja]
  );

  useEffect(() => {
    loadListAndMeta(false);
  }, [moduleType]);

  useEffect(() => {
    let active = true;
    if (initialPujaData) {
      applyRawToSelectedState(initialPujaData, 'couple');
    }
    const targetId =
      initialPujaId || initialPujaData?.pujaId || initialPujaData?._id || initialPujaData?.id;
    if (targetId) {
      fetchPublicPujaById(String(targetId), moduleType)
        .then((res) => {
          if (active && res?.data) {
            applyRawToSelectedState(res.data, 'couple', res.data.globalSettings);
          }
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [initialPujaData, initialPujaId, moduleType]);

  const handleSelectPuja = async (
    pujaId?: string,
    bookFor?: 'individual' | 'couple' | 'family'
  ) => {
    const rawLocal = allRawPujas.find(
      (p) => p.pujaId === pujaId || p._id === pujaId || p.id === pujaId
    );
    if (rawLocal) {
      applyRawToSelectedState(rawLocal, bookFor);
    }
    if (currentStep !== 'details') setPreviousStep(currentStep);
    setCurrentStep('details');

    // Fetch full hydrated detail + latest global settings from server
    if (pujaId) {
      try {
        const res = await fetchPublicPujaById(pujaId, moduleType);
        if (res?.data) {
          applyRawToSelectedState(res.data, bookFor, res.data.globalSettings);
        }
      } catch {
        // Keep local data if offline
      }
    }
  };

  const handleRefreshDetail = async () => {
    const id = selectedPuja?.pujaId || selectedPuja?.id;
    if (!id) {
      await loadListAndMeta(true);
      return;
    }
    try {
      setIsRefreshing(true);
      const res = await fetchPublicPujaById(id, moduleType);
      if (res?.data) {
        applyRawToSelectedState(res.data, 'couple', res.data.globalSettings);
      }
    } catch {
      // ignore
    } finally {
      setIsRefreshing(false);
    }
  };

  const handlePackageChange = (pkg: PujaPackage) => {
    setSelectedPackage(pkg);
    setDevotees((prev) => {
      const count = Math.max(1, Number(pkg.devoteeCount || 1));
      if (prev.length === count) return prev;
      if (prev.length < count) {
        return [
          ...prev,
          ...Array.from({ length: count - prev.length }, () => ({ name: '', gender: '', gotra: '' })),
        ];
      }
      const sliced = prev.slice(0, count);
      const completedInSlice = getCompletedDevotees(sliced);
      if (completedInSlice.length > 0) return sliced;
      const allCompleted = getCompletedDevotees(prev);
      if (allCompleted.length > 0) {
        const padded = allCompleted.slice(0, count);
        while (padded.length < count) padded.push({ name: '', gender: '', gotra: '' });
        return padded;
      }
      return sliced;
    });
  };

  // Chadhava multi-package + quantity stepper handler (Spec 2.1)
  const handleUpdateChadhavaItem = (
    pkg: PujaPackage,
    purchaseType: 'one_time' | 'subscription',
    delta: number
  ) => {
    const unitPrice =
      purchaseType === 'subscription'
        ? Number(pkg.subscriptionPrice || pkg.price)
        : Number(pkg.oneTimePrice ?? pkg.price);

    setSelectedChadhavaItems((prev) => {
      const idx = prev.findIndex((i) => i.id === pkg.id && i.purchaseType === purchaseType);
      if (idx === -1) {
        if (delta <= 0) return prev;
        return [
          ...prev,
          {
            id: pkg.id,
            name: pkg.name,
            devoteeCount: pkg.devoteeCount,
            price: unitPrice,
            quantity: purchaseType === 'subscription' ? 1 : delta,
            purchaseType,
            billingCycle: purchaseType === 'subscription' ? pkg.billingCycle || 'Monthly' : undefined,
            image: pkg.image,
          },
        ];
      }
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

  const chadhavaPackageSubtotal = useMemo(
    () => selectedChadhavaItems.reduce((sum, item) => sum + item.price * item.quantity, 0),
    [selectedChadhavaItems]
  );

  const requiresShipping = useMemo(() => {
    const shipRegex = /prasad|prashad|delivery|shipping|courier/i;
    const sevaHasDelivery = (selectedSevas || []).some(
      (s) => shipRegex.test(s.name || '') || shipRegex.test(s.description || '') || s.id === 'prasad'
    );
    const pujaHasDelivery = shipRegex.test(selectedPuja?.inclusions || '');
    return Boolean(sevaHasDelivery || pujaHasDelivery);
  }, [selectedSevas, selectedPuja]);

  const handleToggleSeva = (seva: OptionalSeva) => {
    setSelectedSevas((prev) =>
      prev.some((s) => s.id === seva.id) ? prev.filter((s) => s.id !== seva.id) : [...prev, seva]
    );
  };

  const handleToggleSevaGroup = (group: AddOnGroupSection, selectAll: boolean) => {
    const groupAddOns = group.addOns || [];
    const groupIds = new Set(groupAddOns.map((a) => a.id));
    setSelectedSevas((prev) => {
      if (!selectAll) {
        return prev.filter((s) => !groupIds.has(s.id));
      }
      const existingIds = new Set(prev.map((s) => s.id));
      const toAdd = groupAddOns.filter((a) => !existingIds.has(a.id));
      return [...prev, ...toAdd];
    });
  };

  const addOnPricing = useMemo(
    () => computeAppliedAddOnGroupDiscounts(availableAddOnGroups, selectedSevas),
    [availableAddOnGroups, selectedSevas]
  );

  const handleHeaderBack = () => {
    switch (currentStep) {
      case 'explore':
        onBackPress();
        break;
      case 'all_pujas':
      case 'saved_pujas':
        setCurrentStep('explore');
        break;
      case 'details':
        setCurrentStep(previousStep || 'explore');
        break;
      case 'package':
        setCurrentStep('details');
        break;
      case 'sankalp':
        setCurrentStep('package');
        break;
      case 'seva':
        setCurrentStep('sankalp');
        break;
      case 'confirm':
        setCurrentStep('seva');
        break;
    }
  };

  useEffect(() => {
    const handleHardwareBack = () => {
      if (bookingSuccessModal) {
        setBookingSuccessModal(false);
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
    const backSub = BackHandler.addEventListener('hardwareBackPress', handleHardwareBack);
    return () => backSub.remove();
  }, [bookingSuccessModal, isCheckoutModalVisible, currentStep, onBackPress]);

  const isCurrentWishlisted = useMemo(
    () => isRitualWishlisted(savedPujas, selectedPuja),
    [savedPujas, selectedPuja]
  );

  const handleToggleWishlist = async () => {
    if (!selectedPuja) return;
    const targetIds = new Set(
      [selectedPuja.id, selectedPuja.pujaId, selectedPuja._id].filter(Boolean).map(String)
    );
    const isAlreadyWishlisted = isRitualWishlisted(savedPujas, selectedPuja);
    const updated = isAlreadyWishlisted
      ? savedPujas.filter((p) => !targetIds.has(String(p.id)) && !targetIds.has(String((p as any).pujaId || '')))
      : [
          ...savedPujas,
          {
            id: selectedPuja.pujaId || selectedPuja.id,
            pujaId: selectedPuja.pujaId || selectedPuja.id,
            moduleType: wishlistKind,
            title: selectedPuja.title,
            subtitle: selectedPuja.subtitle || '',
            templeLocation: selectedPuja.templeLocation || '',
            pujaDate: selectedPuja.pujaDate || '',
            price: selectedPuja.price || 0,
            image: selectedPuja.cover || selectedPuja.images?.[0] || selectedPuja.image,
            category: selectedPuja.category,
            savedAt: new Date().toISOString(),
          },
        ];
    setIsSavedRemoved(isAlreadyWishlisted);
    setSavedPujas(updated);
    setIsSavedModalVisible(true);
    await saveRitualWishlist(wishlistKind, updated, userId);
  };

  const handleRemoveSavedPuja = async (pujaId: string) => {
    const updated = savedPujas.filter((p) => String(p.id) !== String(pujaId));
    setSavedPujas(updated);
    await saveRitualWishlist(wishlistKind, updated, userId);
  };

  const handleShare = async () => {
    if (!selectedPuja) return;
    const shareUrl = `rudhvi://${moduleType}/${selectedPuja.id}`;
    await Share.share({
      title: selectedPuja.title,
      message: `${selectedPuja.title} on Rudhvi: ${shareUrl}`,
    }).catch(() => {});
  };

  const handleTabPress = (tabId: string) => {
    if (tabId === 'home') (onNavigateHome ? onNavigateHome() : onBackPress());
    else if (tabId === 'astrologer') onNavigateAstrologers?.();
    else if (tabId === 'shop') onNavigateShop?.();
    else if (tabId === 'profile') onNavigateProfile?.();
  };

  const handleContinueFromSankalp = () => {
    const devoteeError = validatePujaDevotees(devotees, strings);
    if (devoteeError) {
      setDevoteeErrorModal({
        visible: true,
        message: devoteeError,
      });
      return;
    }
    if (requiresShipping && !selectedAddress) {
      setDevoteeErrorModal({
        visible: true,
        message: strings.addressRequiredError || 'Please select a delivery address.',
      });
      setIsAddressModalVisible(true);
      return;
    }
    setCurrentStep('seva');
  };

  const executeFinalCheckout = async () => {
    if (!selectedPackage && (!isChadhava || selectedChadhavaItems.length === 0)) {
      setIsCheckoutModalVisible(false);
      setDevoteeErrorModal({ visible: true, message: revStrings.noPackagesConfigured });
      return;
    }
    if (requiresShipping && !selectedAddress) {
      setIsCheckoutModalVisible(false);
      setDevoteeErrorModal({
        visible: true,
        message: strings.addressRequiredError || 'Please select a delivery address.',
      });
      setIsAddressModalVisible(true);
      return;
    }
    try {
      setIsSubmitting(true);
      const pkgSubtotal = isChadhava ? chadhavaPackageSubtotal : (selectedPackage?.price || 0);
      const couponDiscount = appliedCoupon?.valid ? Math.round(appliedCoupon.discountAmount || 0) : 0;
      const totalAmount = Math.max(0, pkgSubtotal + addOnPricing.netSevaTotal - couponDiscount);

      const filledDevotees = getCompletedDevotees(devotees);
      if (filledDevotees.length === 0) {
        setIsSubmitting(false);
        setIsCheckoutModalVisible(false);
        setDevoteeErrorModal({
          visible: true,
          message: strings.minOneDevoteeError,
        });
        return;
      }
      const payload = {
        moduleType,
        pujaId: selectedPuja?.pujaId || selectedPuja?.id,
        userId: user?.userId || 'default_user',
        pujaTitle: selectedPuja?.title || '',
        templeLocation: selectedPuja?.templeLocation || '',
        pujaDate: selectedPuja?.pujaDate || '',
        chadhavaImage: selectedPuja?.cover || '',
        selectedPackage: {
          id: isChadhava && selectedChadhavaItems[0] ? selectedChadhavaItems[0].id : (selectedPackage?.id || ''),
          name:
            isChadhava && selectedChadhavaItems.length > 0
              ? selectedChadhavaItems.map((i) => `${i.name} x${i.quantity}`).join(', ')
              : (selectedPackage?.name || ''),
          devoteeCount: selectedPackage?.devoteeCount || 1,
          price: pkgSubtotal,
        },
        selectedPackages: isChadhava
          ? selectedChadhavaItems.map((i) => ({
              id: i.id,
              name: i.name,
              devoteeCount: i.devoteeCount,
              price: i.price,
              quantity: i.quantity,
              purchaseType: i.purchaseType,
              billingCycle: i.billingCycle,
            }))
          : undefined,
        devotees: filledDevotees,
        contactDetails: { phone: contactPhone, email: contactEmail },
        deliveryAddress: requiresShipping ? selectedAddress : undefined,
        requiresShipping,
        optionalSevas: selectedSevas.map((s) => ({ id: s.id, name: s.name, price: s.price })),
        comboDiscountAmount: addOnPricing.totalSavings > 0 ? addOnPricing.totalSavings : undefined,
        couponCode: appliedCoupon?.valid ? appliedCoupon.code : undefined,
        discountAmount: couponDiscount > 0 ? couponDiscount : undefined,
        totalAmount,
      };

      const hasSubItem =
        isChadhava && selectedChadhavaItems.some((i) => i.purchaseType === 'subscription');
      const initRes = await initiatePaymentApi({
        purpose: hasSubItem
          ? 'chadhava_subscription'
          : isChadhava
          ? 'chadhava_booking'
          : 'puja_booking',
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
          message: initRes?.message || 'Unable to initiate payment for your booking.',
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
      const shortBookingCode =
        fulfillmentRef.bookingId ||
        (fulfillmentRef.referenceMongoId
          ? `${isChadhava ? 'CHD' : 'RPU'}-${String(fulfillmentRef.referenceMongoId).slice(-6).toUpperCase()}`
          : `${isChadhava ? 'CHD' : 'RPU'}-${Math.floor(100000 + Math.random() * 900000)}`);
      await refreshBalance().catch(() => {});
      setAppliedCoupon(null);
      setBookingId(shortBookingCode);
      setIsCheckoutModalVisible(false);
      setBookingSuccessModal(true);

      addNotification(
        {
          title: isChadhava ? 'Sacred Chadhava Confirmed 🙏' : 'Sacred Puja Booked 🙏',
          message: isChadhava
            ? `Your ${payload.pujaTitle} offering (#${shortBookingCode}) has been received. Track Sankalp & darshan updates anytime in My Chadhavas.`
            : `Your ${payload.pujaTitle} booking (#${shortBookingCode}) is confirmed. Verified temple priests will perform your Sankalp on the scheduled date.`,
          type: 'puja',
          actionRoute: isChadhava ? 'my_offerings' : 'puja_booking',
          actionParams: {
            bookingId: fulfillmentRef.referenceMongoId || shortBookingCode,
            moduleType: isChadhava ? 'chadhava' : 'puja',
          },
          iconName: isChadhava ? 'flower-outline' : 'sparkles-outline',
          iconColor: '#9E1B22',
        },
        { skipRemoteCreate: true }
      ).catch(() => {});
    } catch (err: any) {
      setIsCheckoutModalVisible(false);
      setDevoteeErrorModal({
        visible: true,
        message: err?.message || 'Booking could not be completed. Please try again.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={[styles.screenContainer, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {currentStep !== 'explore' &&
        currentStep !== 'all_pujas' &&
        currentStep !== 'saved_pujas' &&
        currentStep !== 'my_bookings' && (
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
          <OnlinePujaExploreView
            strings={strings}
            moduleType={moduleType}
            pujas={liveExplorePujas}
            categories={dynamicCategories}
            globalSettings={globalSettings}
            isLoading={isLoadingPujas}
            refreshing={isRefreshing}
            onRefresh={() => loadListAndMeta(true)}
            onSelectPuja={(id, bookFor) => handleSelectPuja(id, bookFor)}
            onViewAll={() => setCurrentStep('all_pujas')}
            onViewMyBookings={() => setCurrentStep('my_bookings')}
            onBack={onBackPress}
            onHelpPress={() => setShowExplanationModal(true)}
            onNotificationPress={onNavigateNotifications}
            onTabPress={handleTabPress}
            currentLanguage={currentLanguage}
          />
        )}

        {currentStep === 'my_bookings' && (
          <MyBookingsView
            moduleType={moduleType}
            onBack={() =>
              initialStep === 'my_bookings' ? onBackPress() : setCurrentStep('explore')
            }
            onExploreMore={() => setCurrentStep('explore')}
            currentLanguage={currentLanguage}
            focusBookingId={initialFocusBookingId}
          />
        )}

        {currentStep === 'all_pujas' && (
          <AllPujasView
            strings={strings}
            moduleType={moduleType}
            pujas={liveCatalogPujas}
            categories={dynamicCategories}
            showHelpButton={Boolean(
              globalSettings?.listPage?.helpModal &&
                (globalSettings.listPage.helpModal.title?.trim() ||
                  globalSettings.listPage.helpModal.description?.trim() ||
                  (globalSettings.listPage.helpModal.points &&
                    globalSettings.listPage.helpModal.points.length > 0))
            )}
            isLoading={isLoadingPujas}
            refreshing={isRefreshing}
            onRefresh={() => loadListAndMeta(true)}
            onSelectPuja={(id) => handleSelectPuja(id, 'couple')}
            onBack={() => setCurrentStep('explore')}
            onHelpPress={() => setShowExplanationModal(true)}
            onNotificationPress={onNavigateNotifications}
            currentLanguage={currentLanguage}
          />
        )}

        {currentStep === 'saved_pujas' && (
          <SavedPujasView
            strings={strings}
            moduleType={moduleType}
            savedPujas={savedPujas}
            isLoading={isLoadingWishlist}
            refreshing={isRefreshing}
            onRefresh={() => loadListAndMeta(true)}
            onSelectPuja={(id) => handleSelectPuja(id, 'couple')}
            onRemovePuja={handleRemoveSavedPuja}
            onBack={() => setCurrentStep('explore')}
            onExploreMore={() => setCurrentStep('explore')}
            currentLanguage={currentLanguage}
          />
        )}

        {currentStep === 'details' && (
          <PujaDetailsView
            strings={strings}
            currentLanguage={currentLanguage}
            puja={selectedPuja}
            globalSettings={globalSettings}
            isLoading={!selectedPuja || (isLoadingPujas && !selectedPuja?.title)}
            refreshing={isRefreshing}
            onRefresh={handleRefreshDetail}
            onSelectPackage={() => setCurrentStep('package')}
          />
        )}

        {currentStep === 'package' && (
          <SelectPackageView
            strings={strings}
            currentLanguage={currentLanguage}
            moduleType={moduleType}
            pujaTitle={selectedPuja?.title}
            pujaSubtitle={selectedPuja?.shortDescription}
            pujaImage={selectedPuja?.cover || selectedPuja?.image}
            selectedPackage={selectedPackage}
            packages={availablePackages}
            selectedChadhavaItems={selectedChadhavaItems}
            onUpdateChadhavaItem={handleUpdateChadhavaItem}
            onSelectPackage={handlePackageChange}
            onContinue={() => setCurrentStep('sankalp')}
          />
        )}

        {currentStep === 'sankalp' && (
          <DevoteeDetailsView
            strings={strings}
            pujaTitle={selectedPuja?.title || ''}
            pujaImage={selectedPuja?.image}
            selectedPackage={
              isChadhava && selectedChadhavaItems.length > 0
                ? {
                    ...(selectedPackage || { id: selectedChadhavaItems[0].id, name: selectedChadhavaItems[0].name, devoteeCount: devotees.length, devoteeLabel: '', price: chadhavaPackageSubtotal, image: '' }),
                    id: selectedChadhavaItems[0].id,
                    name: selectedChadhavaItems.map((i) => `${i.name} x${i.quantity}`).join(', '),
                    devoteeCount: devotees.length,
                    devoteeLabel: `${selectedChadhavaItems.reduce((sum, i) => sum + i.quantity, 0)} ${
                      selectedChadhavaItems.reduce((sum, i) => sum + i.quantity, 0) === 1
                        ? 'package'
                        : 'packages'
                    }`,
                    price: chadhavaPackageSubtotal,
                  }
                : selectedPackage
            }
            devotees={devotees}
            onChangeDevotees={setDevotees}
            contactPhone={contactPhone}
            onChangeContactPhone={setContactPhone}
            contactEmail={contactEmail}
            onChangeContactEmail={setContactEmail}
            requiresShipping={requiresShipping}
            selectedAddress={selectedAddress}
            onOpenAddressModal={() => setIsAddressModalVisible(true)}
            onBackToPackages={() => setCurrentStep('package')}
            onContinue={handleContinueFromSankalp}
          />
        )}

        {currentStep === 'seva' && (
          <OptionalSevaView
            strings={strings}
            currentLanguage={currentLanguage}
            pujaTitle={selectedPuja?.title}
            pujaImage={selectedPuja?.cover || selectedPuja?.image}
            selectedPackage={selectedPackage}
            packageSubtotalOverride={isChadhava ? chadhavaPackageSubtotal : undefined}
            addOnGroups={availableAddOnGroups}
            singleAddOns={availableSingleAddOns}
            selectedSevas={selectedSevas}
            requiresShipping={requiresShipping}
            selectedAddress={selectedAddress}
            fallbackPhone={contactPhone}
            onOpenAddressModal={() => setIsAddressModalVisible(true)}
            onToggleSeva={handleToggleSeva}
            onToggleSevaGroup={handleToggleSevaGroup}
            onBack={() => setCurrentStep('sankalp')}
            onContinue={() => {
              if (requiresShipping && !selectedAddress) {
                setDevoteeErrorModal({
                  visible: true,
                  message: strings.addressRequiredError || 'Please select a delivery address.',
                });
                setIsAddressModalVisible(true);
                return;
              }
              setCurrentStep('confirm');
            }}
            onChangePackage={() => setCurrentStep('package')}
          />
        )}

        {currentStep === 'confirm' && (
          <ConfirmBookingView
            strings={strings}
            moduleType={moduleType}
            pujaId={selectedPuja?.pujaId || selectedPuja?.id}
            pujaTitle={selectedPuja?.title}
            pujaCategory={selectedPuja?.category}
            pujaImage={selectedPuja?.image}
            userId={user?.userId}
            currentLanguage={currentLanguage}
            selectedPackage={selectedPackage}
            selectedChadhavaItems={selectedChadhavaItems}
            devotees={devotees}
            contactPhone={contactPhone}
            contactEmail={contactEmail}
            selectedSevas={selectedSevas}
            comboDiscountAmount={addOnPricing.totalSavings}
            requiresShipping={requiresShipping}
            selectedAddress={selectedAddress}
            onEditAddress={() => setIsAddressModalVisible(true)}
            appliedCoupon={appliedCoupon}
            onApplyCoupon={setAppliedCoupon}
            isSubmitting={isSubmitting}
            onEditPackage={() => setCurrentStep('package')}
            onEditDevotees={() => setCurrentStep('sankalp')}
            onEditSevas={() => setCurrentStep('seva')}
            onBack={() => setCurrentStep('seva')}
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
        currentLanguage={currentLanguage}
        checkoutModalSettings={globalSettings?.checkoutModal}
        pujaTitle={selectedPuja?.title}
        templeLocation={selectedPuja?.templeLocation || ''}
        pujaDate={selectedPuja?.pujaDate || ''}
        selectedPackage={selectedPackage}
        packageSubtotalOverride={isChadhava ? chadhavaPackageSubtotal : undefined}
        couponDiscount={appliedCoupon?.valid ? Math.round(appliedCoupon.discountAmount || 0) : 0}
        couponCode={appliedCoupon?.valid ? appliedCoupon.code : undefined}
        devotees={devotees}
        selectedSevas={selectedSevas}
        comboDiscountAmount={addOnPricing.totalSavings}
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
          setCurrentStep('saved_pujas');
        }}
        pujaTitle={selectedPuja?.title || ''}
        isRemoved={isSavedRemoved}
        currentLanguage={currentLanguage}
      />

      <DivineConfirmModal
        visible={devoteeErrorModal.visible}
        onClose={() => setDevoteeErrorModal({ visible: false, message: '' })}
        onConfirm={() => setDevoteeErrorModal({ visible: false, message: '' })}
        title={strings.detailsRequiredTitle}
        message={devoteeErrorModal.message}
        iconName="person-outline"
        confirmText={strings.understoodBtn}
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
              ? `${isChadhava ? 'CHD' : 'RPU'}-${String(verifyData.referenceMongoId).slice(-6).toUpperCase()}`
              : `${isChadhava ? 'CHD' : 'RPU'}-${Date.now().toString().slice(-6)}`);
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
              {isChadhava ? revStrings.chadhavaSuccessTitle : strings.bookingSuccessTitle}
            </Text>
            <Text style={[styles.bookingReferenceText, { fontSize: scaleFont(12), marginVertical: scaleHeight(6) }]}>
              {isChadhava ? revStrings.chadhavaOfferingIdLabel : 'Booking ID'}: #{bookingId}
            </Text>
            <Text style={[styles.successMessage, { fontSize: scaleFont(13), marginBottom: scaleHeight(18) }]}>
              {isChadhava ? revStrings.chadhavaSuccessMsg : strings.bookingSuccessMsg}
            </Text>
            <TouchableOpacity
              style={[styles.doneButton, { height: scaleHeight(44), borderRadius: scaleWidth(22) }]}
              onPress={() => {
                setBookingSuccessModal(false);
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
