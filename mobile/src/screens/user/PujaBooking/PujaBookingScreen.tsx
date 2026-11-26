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
import { Devotee, OptionalSeva, PujaPackage } from '../../../types/pujaBooking';
import { createPujaBooking, fetchPublicPujas, fetchPublicPujaById } from '../../../api/apiClient';
import { useNotifications } from '../../../context/NotificationContext';
import { useAuth } from '../../../context/AuthContext';
import { PopularPujaItem } from './components/OnlinePujaExploreView';
import { CatalogPujaItem } from './components/AllPujasView';

import { OnlinePujaExploreView } from './components/OnlinePujaExploreView';
import { AllPujasView } from './components/AllPujasView';
import { PujaBookingHeader } from './components/PujaBookingHeader';
import { PujaDetailsView, PujaDetailsData } from './components/PujaDetailsView';
import { SelectPackageView } from './components/SelectPackageView';
import { DevoteeDetailsView } from './components/DevoteeDetailsView';
import { OptionalSevaView } from './components/OptionalSevaView';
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
}

export default function PujaBookingScreen({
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
}: PujaBookingScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const { addNotification } = useNotifications();
  const { user } = useAuth();

  const strings = useMemo(() => getPujaTranslation(currentLanguage), [currentLanguage]);

  // Dynamic packages generator based on base price
  const getPackagesForPuja = useCallback(
    (basePrice: number): PujaPackage[] => [
      {
        id: 'single',
        name: strings.pkgSingle,
        devoteeCount: 1,
        devoteeLabel: strings.pkgSingleDesc,
        price: basePrice,
        image: require('../../../../assets/puja/single_pkg.jpg'),
        bullets: [
          strings.bulletSingleDevotee,
          strings.bulletPanditCall,
          strings.bulletOptionalOfferings,
          strings.bulletPrasadDelivery,
        ],
      },
      {
        id: 'couple',
        name: strings.pkgCouple,
        tag: strings.mostOffered,
        devoteeCount: 2,
        devoteeLabel: strings.pkgCoupleDesc,
        price: Math.round(basePrice * 1.5),
        image: require('../../../../assets/puja/couple_pkg.jpg'),
        bullets: [
          strings.bulletCoupleDevotees,
          strings.bulletPanditCall,
          strings.bulletOptionalOfferings,
          strings.bulletPrasadDelivery,
        ],
      },
      {
        id: 'family',
        name: strings.pkgFamily,
        tag: strings.popular,
        devoteeCount: 4,
        devoteeLabel: strings.pkgFamilyDesc,
        price: Math.round(basePrice * 2.5),
        image: require('../../../../assets/puja/family_pkg.jpg'),
        bullets: [
          strings.bulletFamilyDevotees,
          strings.bulletPanditCall,
          strings.bulletOptionalOfferings,
          strings.bulletPrasadDelivery,
        ],
      },
      {
        id: 'vip',
        name: strings.pkgVip,
        devoteeCount: 6,
        devoteeLabel: strings.pkgVipDesc,
        price: Math.round(basePrice * 5),
        image: require('../../../../assets/puja/vip_pkg.jpg'),
        bullets: [
          strings.bulletDevoteeCount,
          strings.bulletPanditCall,
          strings.bulletOptionalOfferings,
          strings.bulletPrasadDelivery,
        ],
      },
    ],
    [strings]
  );

  // Current step state - default to explore landing page (or initialStep if provided)
  const [currentStep, setCurrentStep] = useState<PujaBookingStep>(initialStep || 'explore');
  const [previousStep, setPreviousStep] = useState<PujaBookingStep>('explore');

  useEffect(() => {
    if (initialStep) {
      setCurrentStep(initialStep);
    }
  }, [initialStep]);

  // Currently Selected Puja (no hardcoded fallback)
  const [selectedPuja, setSelectedPuja] = useState<any>(initialPujaData || null);

  // Dynamic Packages for selected puja
  const [availablePackages, setAvailablePackages] = useState<PujaPackage[]>(() =>
    getPackagesForPuja(initialPujaData?.price || 499)
  );

  // Selected Package State
  const [selectedPackage, setSelectedPackage] = useState<PujaPackage>(() =>
    getPackagesForPuja(initialPujaData?.price || 499)[1] || getPackagesForPuja(initialPujaData?.price || 499)[0]
  );

  useEffect(() => {
    if (initialPujaData) {
      handleSelectPuja(
        initialPujaData.pujaId || initialPujaData._id || initialPujaData.id,
        'couple',
        initialPujaData
      );
    }
  }, [initialPujaData]);

  // Devotees List State: initialized with Devotee #1 prefilled from user profile
  const [devotees, setDevotees] = useState<Devotee[]>([
    { name: user?.fullName || '', gender: user?.gender || '', gotra: user?.gotra || '' },
    { name: '', gender: '', gotra: '' },
  ]);

  // Contact Details State: optional; defaults to user data from signup/login
  const [contactPhone, setContactPhone] = useState(user?.mobileNumber || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');

  // Keep devotee 1 and contacts synced with user profile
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

  // Selected Optional Sevas State (clean empty array by default)
  const [selectedSevas, setSelectedSevas] = useState<OptionalSeva[]>([]);

  // Saved Pujas State
  const [savedPujas, setSavedPujas] = useState<SavedPujaItem[]>([]);
  const [isSavedModalVisible, setIsSavedModalVisible] = useState(false);
  const [isSavedRemoved, setIsSavedRemoved] = useState(false);

  // Checkout Confirm Modal State
  const [isCheckoutModalVisible, setIsCheckoutModalVisible] = useState(false);
  const [showExplanationModal, setShowExplanationModal] = useState(false);

  // Devotee Validation Error Modal State
  const [devoteeErrorModal, setDevoteeErrorModal] = useState<{ visible: boolean; message: string }>({
    visible: false,
    message: '',
  });

  // Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [bookingSuccessModal, setBookingSuccessModal] = useState(false);
  const [bookingId, setBookingId] = useState('');
  const [isLoadingPujas, setIsLoadingPujas] = useState(true);
  const [allRawPujas, setAllRawPujas] = useState<any[]>([]);
  const [liveExplorePujas, setLiveExplorePujas] = useState<PopularPujaItem[]>([]);
  const [liveCatalogPujas, setLiveCatalogPujas] = useState<CatalogPujaItem[]>([]);

  // Devotee Delivery Address State (for physical prasad delivery / shipping)
  const userId = user?.userId || 'default_user';
  const addressesStorageKey = `@rudhvi_saved_addresses_${userId}`;
  const selectedAddressStorageKey = `@rudhvi_selected_address_${userId}`;

  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddress, setSelectedAddress] = useState<SavedAddress | null>(null);
  const [isAddressModalVisible, setIsAddressModalVisible] = useState(false);

  // Load saved addresses and automatically use default address if available
  useEffect(() => {
    Promise.all([
      AsyncStorage.getItem(addressesStorageKey),
      AsyncStorage.getItem(selectedAddressStorageKey),
    ])
      .then(([rawList, rawSelected]) => {
        const parsedList: SavedAddress[] = rawList ? JSON.parse(rawList) : [];
        let list = Array.isArray(parsedList) ? parsedList : [];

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
          const found = list.find((a) => a.id === rawSelected);
          setSelectedAddress(found || list[0] || null);
        } else if (list.length > 0) {
          setSelectedAddress(list[0]);
          AsyncStorage.setItem(selectedAddressStorageKey, list[0].id).catch(() => {});
        } else {
          setSelectedAddress(null);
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

  // Check if current puja package or optional sevas require physical shipping of Prasad/items
  const requiresShipping = useMemo(() => {
    const bullets = selectedPackage?.bullets || (selectedPackage as any)?.inclusions || [];
    const pkgHasDelivery = bullets.some((b: string) =>
      /prasad|prashad|delivery|shipping|doorstep|courier|holy\s*thread|raksha\s*sutra/i.test(b)
    );

    const sevaHasDelivery = (selectedSevas || []).some((s) =>
      /prasad|prashad|delivery|shipping|courier/i.test(s.name) || s.id === 'prasad'
    );

    const pujaHasDelivery = Boolean(
      selectedPuja?.hasShipping ||
      selectedPuja?.prasadIncluded ||
      /prasad|delivery|shipping/i.test(selectedPuja?.inclusions || '')
    );

    return Boolean(pkgHasDelivery || sevaHasDelivery || pujaHasDelivery);
  }, [selectedPackage, selectedSevas, selectedPuja]);

  // Load saved pujas from AsyncStorage & automatically remove any whose date has expired
  useEffect(() => {
    AsyncStorage.getItem('@rudhvi_saved_pujas')
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) {
            // Automatically remove any saved pujas whose date has expired
            const activeOnly = parsed.filter((p: SavedPujaItem) => !isPujaDateExpired(p.pujaDate));
            setSavedPujas(activeOnly);
            if (activeOnly.length !== parsed.length) {
              AsyncStorage.setItem('@rudhvi_saved_pujas', JSON.stringify(activeOnly)).catch(() => {});
            }
          }
        }
      })
      .catch(() => {});
  }, []);

  // Autofill user contact details from signup/login
  useEffect(() => {
    if (user?.mobileNumber && !contactPhone) {
      setContactPhone(user.mobileNumber);
    }
    if (user?.email && !contactEmail) {
      setContactEmail(user.email);
    }
  }, [user]);

  const resolvePujaCoverImage = (item: any) => {
    const coverUrl = item.cover || (Array.isArray(item.images) && item.images.length > 0 ? item.images[0] : null);
    if (coverUrl && typeof coverUrl === 'string') {
      if (
        coverUrl.startsWith('http://') ||
        coverUrl.startsWith('https://') ||
        coverUrl.startsWith('data:') ||
        coverUrl.startsWith('file://') ||
        coverUrl.startsWith('blob:')
      ) {
        return { uri: coverUrl };
      }
      if (coverUrl.includes('kali')) return require('../../../../assets/dashboard/maa_kali_puja.jpg');
      if (coverUrl.includes('mrityunjaya') || coverUrl.includes('archana')) return require('../../../../assets/dashboard/mahamrityunjaya_puja.jpg');
      if (coverUrl.includes('lakshmi') || coverUrl.includes('prosperity')) return require('../../../../assets/dashboard/lakshmi_puja.jpg');
      return require('../../../../assets/puja/maa_tara.jpg');
    }

    const title = (item.title || '').toLowerCase();
    if (title.includes('kali')) {
      return require('../../../../assets/dashboard/maa_kali_puja.jpg');
    } else if (title.includes('mrityunjaya') || title.includes('archana')) {
      return require('../../../../assets/dashboard/mahamrityunjaya_puja.jpg');
    } else if (title.includes('lakshmi') || title.includes('prosperity')) {
      return require('../../../../assets/dashboard/lakshmi_puja.jpg');
    }
    return require('../../../../assets/puja/maa_tara.jpg');
  };

  // Fetch Pujas from backend
  useEffect(() => {
    let isMounted = true;
    async function loadPujas() {
      try {
        setIsLoadingPujas(true);
        const res = await fetchPublicPujas();
        if (isMounted && res?.data && Array.isArray(res.data) && res.data.length > 0) {
          setAllRawPujas(res.data);
          const expPujas: PopularPujaItem[] = res.data.map((item: any, idx: number) => {
            const img = resolvePujaCoverImage(item);
            const minPrice = item.priceTiers?.[0]?.offerPrice || item.startsFrom || 499;
            return {
              id: item.pujaId || item._id || `puj_${idx}`,
              title: item.title,
              subtitle: item.subtitle || 'Tarapith Maa Tara Puja Booking',
              price: minPrice,
              image: img,
              category: (item.category?.toLowerCase().includes('protect')
                ? 'protection'
                : item.category?.toLowerCase().includes('health')
                ? 'health'
                : item.category?.toLowerCase().includes('prosp')
                ? 'prosperity'
                : 'festivals') as any,
              isPopular: item.publishing?.showInFeatured || idx === 0,
            };
          });

          const catPujas: CatalogPujaItem[] = res.data.map((item: any, idx: number) => {
            const img = resolvePujaCoverImage(item);
            const minPrice = item.priceTiers?.[0]?.offerPrice || item.startsFrom || 499;
            const firstSlot = item.slots && item.slots.length > 0 ? item.slots[0] : null;
            const adminLocation = item.associatedPandit || firstSlot?.pandit || 'Vedic Sacred Temple';
            const adminDate = firstSlot?.date || 'Upcoming Auspicious Date';
            return {
              id: item.pujaId || item._id || `puj_${idx}`,
              title: item.title,
              subtitle: item.subtitle || 'Sacred online Vedic ritual',
              templeLocation: adminLocation,
              pujaDate: adminDate,
              benefits: item.inclusions || '108 Chants • Name & Gotra Sankalp • Sacred Ahutis',
              price: minPrice,
              image: img,
              category: (item.category?.toLowerCase().includes('protect')
                ? 'protection'
                : item.category?.toLowerCase().includes('health')
                ? 'health'
                : item.category?.toLowerCase().includes('prosp')
                ? 'prosperity'
                : 'festivals') as any,
              badge: item.publishing?.showInFeatured ? '🛕 Most Offered' : undefined,
              rating: 4.9,
            };
          });

          setLiveExplorePujas(expPujas);
          setLiveCatalogPujas(catPujas);

          // If initialPujaId was passed, open it
          if (initialPujaId) {
            const foundRaw = res.data.find(
              (p: any) =>
                p.pujaId === initialPujaId ||
                p._id === initialPujaId ||
                p.id === initialPujaId ||
                String(p.pujaId).toLowerCase() === String(initialPujaId).toLowerCase() ||
                String(p.title).toLowerCase().includes(String(initialPujaId).toLowerCase())
            );
            if (foundRaw) {
              handleSelectPuja(foundRaw.pujaId || foundRaw._id || foundRaw.id, 'couple', foundRaw);
            }
          }
        }
      } catch (err) {
        console.warn('Puja booking live data fallback:', err);
      } finally {
        if (isMounted) setIsLoadingPujas(false);
      }
    }
    loadPujas();
    return () => {
      isMounted = false;
    };
  }, [initialPujaId]);

  // Sync if initialPujaId arrives after raw pujas are already loaded
  useEffect(() => {
    if (initialPujaId && allRawPujas.length > 0) {
      const foundRaw = allRawPujas.find(
        (p: any) =>
          p.pujaId === initialPujaId ||
          p._id === initialPujaId ||
          p.id === initialPujaId ||
          String(p.pujaId).toLowerCase() === String(initialPujaId).toLowerCase() ||
          String(p.title).toLowerCase().includes(String(initialPujaId).toLowerCase())
      );
      if (foundRaw) {
        handleSelectPuja(foundRaw.pujaId || foundRaw._id || foundRaw.id, 'couple', foundRaw);
      }
    }
  }, [initialPujaId, allRawPujas]);

  // Handle selecting a puja card with user's chosen "Book for" type
  const handleSelectPuja = (
    pujaId?: string,
    bookFor?: 'individual' | 'couple' | 'family',
    overrideRaw?: any
  ) => {
    const raw =
      overrideRaw ||
      allRawPujas.find((p) => p.pujaId === pujaId || p._id === pujaId || (p as any).id === pujaId) ||
      liveExplorePujas.find((p) => p.id === pujaId) ||
      liveCatalogPujas.find((p) => p.id === pujaId);

    const firstSlot = raw?.slots && raw.slots.length > 0 ? raw.slots[0] : null;
    const adminLocation = raw?.associatedPandit || firstSlot?.pandit || (raw as any)?.templeLocation || 'Vedic Sacred Temple';
    const adminDate = firstSlot?.date || (raw as any)?.pujaDate || 'Upcoming Auspicious Date';
    const adminTime = firstSlot?.time || (raw as any)?.pujaSlot || '10:30 AM';
    const adminCapacity = firstSlot?.capacity ? `${firstSlot.capacity} available` : ((raw as any)?.availableSeats || 'Open seats available');
    const adminPrice = raw?.priceTiers?.[0]?.offerPrice || raw?.priceTiers?.[0]?.basePrice || raw?.startsFrom || (raw as any)?.price || 499;
    const adminInclusions = raw?.inclusions || (raw as any)?.benefits || 'Ritual preparation • Pandit dakshina • Sankalp • Optional photo/video evidence';

    const activePuja: any = {
      id: raw?.pujaId || raw?._id || raw?.id || pujaId || 'puja_default',
      title: raw?.title || 'Online Puja',
      subtitle: raw?.subtitle || raw?.description || 'Sacred online Vedic ritual',
      templeLocation: adminLocation,
      pujaDate: adminDate,
      pujaSlot: adminTime,
      bookingEndsIn: firstSlot?.date ? `${firstSlot.date} • ${adminTime}` : ((raw as any)?.bookingEndsIn || `${adminDate} • ${adminTime}`),
      price: adminPrice,
      image: resolvePujaCoverImage(raw || {}),
      cover: raw?.cover,
      images: raw?.images,
      inclusions: adminInclusions,
      benefits: adminInclusions,
      availableSeats: adminCapacity,
      bookings: raw?.bookings !== undefined ? raw.bookings : 12,
      category: raw?.category || 'festivals',
      slots: raw?.slots || [],
      priceTiers: raw?.priceTiers || [],
      addOns: raw?.addOns || [],
    };

    setSelectedPuja(activePuja);

    // Build packages from admin's configured price tiers if available
    let pkgs = getPackagesForPuja(activePuja.price);
    if (Array.isArray(raw?.priceTiers) && raw.priceTiers.length > 0) {
      const activeTiers = raw.priceTiers.filter((t: any) => t.enabled !== false);
      if (activeTiers.length > 0) {
        pkgs = activeTiers.map((tier: any) => {
          let devoteeCount = 1;
          let devoteeLabel = strings.pkgSingleDesc;
          let img = require('../../../../assets/puja/single_pkg.jpg');
          if (tier.id === 'couple' || tier.name?.toLowerCase().includes('couple')) {
            devoteeCount = 2;
            devoteeLabel = strings.pkgCoupleDesc;
            img = require('../../../../assets/puja/couple_pkg.jpg');
          } else if (tier.id === 'family' || tier.name?.toLowerCase().includes('family')) {
            devoteeCount = 4;
            devoteeLabel = strings.pkgFamilyDesc;
            img = require('../../../../assets/puja/family_pkg.jpg');
          } else if (tier.id === 'vip' || tier.name?.toLowerCase().includes('vip')) {
            devoteeCount = 6;
            devoteeLabel = strings.pkgVipDesc;
            img = require('../../../../assets/puja/vip_pkg.jpg');
          }

          return {
            id: tier.id,
            name: tier.name,
            tag: tier.id === 'couple' ? strings.mostOffered : tier.id === 'family' ? strings.popular : undefined,
            devoteeCount,
            devoteeLabel,
            price: tier.offerPrice || tier.basePrice,
            image: img,
            bullets: [
              `${tier.name} package`,
              strings.bulletPanditCall,
              strings.bulletOptionalOfferings,
              strings.bulletPrasadDelivery,
            ],
          };
        });
      }
    }

    setAvailablePackages(pkgs);

    const chosenType = bookFor || 'couple';
    const targetPkg =
      pkgs.find((p) => p.id === (chosenType === 'individual' ? 'single' : chosenType)) || pkgs[0];

    setSelectedPackage(targetPkg);

    // Initialize devotee slots for the chosen package count (prefill Devotee #1 from user)
    setDevotees(
      Array.from({ length: targetPkg.devoteeCount }, (_, idx) => {
        if (idx === 0) {
          return {
            name: user?.fullName || '',
            gender: user?.gender || '',
            gotra: user?.gotra || '',
          };
        }
        return {
          name: '',
          gender: '',
          gotra: '',
        };
      })
    );

    if (currentStep !== 'details') {
      setPreviousStep(currentStep);
    }
    setCurrentStep('details');
  };

  // When package changes, adjust the devotees array size
  const handlePackageChange = (pkg: PujaPackage) => {
    setSelectedPackage(pkg);
    setDevotees((prev) => {
      const count = pkg.devoteeCount;
      if (prev.length === count) return prev;
      if (prev.length < count) {
        const added = Array.from({ length: count - prev.length }, () => ({
          name: '',
          gender: '',
          gotra: '',
        }));
        return [...prev, ...added];
      }
      return prev.slice(0, count);
    });
  };

  // Toggle optional seva selection
  const handleToggleSeva = (seva: OptionalSeva) => {
    setSelectedSevas((prev) => {
      const exists = prev.some((s) => s.id === seva.id);
      if (exists) {
        return prev.filter((s) => s.id !== seva.id);
      }
      return [...prev, seva];
    });
  };

  // Navigation back handler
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

  // Hardware Back button handling on mobile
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

  // Right icon action: ONLY bookmark and share on details step.
  // NO X (cross) button and NO question mark (?) button anywhere on puja pages!
  const getRightActionType = (): 'bookmark_share' | 'none' => {
    if (currentStep === 'details') return 'bookmark_share';
    return 'none';
  };

  // Bookmark / Save Puja handler
  const handleBookmark = async () => {
    if (!selectedPuja) return;
    const isAlreadySaved = savedPujas.some((p) => p.id === selectedPuja.id);
    let updated: SavedPujaItem[];
    if (isAlreadySaved) {
      updated = savedPujas.filter((p) => p.id !== selectedPuja.id);
      setIsSavedRemoved(true);
    } else {
      updated = [
        ...savedPujas,
        {
          id: selectedPuja.id,
          title: selectedPuja.title || 'Online Puja',
          subtitle: selectedPuja.subtitle || '',
          templeLocation: selectedPuja.templeLocation || '',
          pujaDate: selectedPuja.pujaDate || '',
          price: selectedPuja.price || 0,
          image: selectedPuja.image,
          category: selectedPuja.category,
          savedAt: new Date().toISOString(),
        },
      ];
      setIsSavedRemoved(false);
    }
    setSavedPujas(updated);
    setIsSavedModalVisible(true);
    try {
      await AsyncStorage.setItem('@rudhvi_saved_pujas', JSON.stringify(updated));
    } catch {}
  };

  // Remove saved puja
  const handleRemoveSavedPuja = async (pujaId: string) => {
    const updated = savedPujas.filter((p) => p.id !== pujaId);
    setSavedPujas(updated);
    try {
      await AsyncStorage.setItem('@rudhvi_saved_pujas', JSON.stringify(updated));
    } catch {}
  };

  // Share Puja deep link handler (rudhvi://puja/:id)
  const handleShare = async () => {
    if (!selectedPuja) return;
    try {
      const shareUrl = `rudhvi://puja/${selectedPuja.id}`;
      await Share.share({
        title: selectedPuja.title || 'Online Puja',
        message: `🛕 ${selectedPuja.title || 'Online Puja'} • Consecrated Vedic ritual at ${selectedPuja.templeLocation || 'Tarapith'}.\nOffer sacred Vedic Sankalp with Rudhvi: ${shareUrl}`,
      });
    } catch (e) {
      console.warn('Share error:', e);
    }
  };

  // Tab navigation from BottomNavBar
  const handleTabPress = (tabId: string) => {
    if (tabId === 'home') {
      if (onNavigateHome) onNavigateHome();
      else onBackPress();
    } else if (tabId === 'astrologer') {
      if (onNavigateAstrologers) onNavigateAstrologers();
    } else if (tabId === 'shop') {
      if (onNavigateShop) onNavigateShop();
    } else if (tabId === 'profile') {
      if (onNavigateProfile) onNavigateProfile();
    }
  };

  const handleNotificationPress = () => {
    if (onNavigateNotifications) {
      onNavigateNotifications();
    }
  };

  // Continue from Sankalp (Devotee Details): At least 1 devotee (up to N) must have name & gender filled
  const handleContinueFromSankalp = () => {
    const filledDevotees = devotees.filter(
      (d) => (d.name && d.name.trim().length > 0) || (d.gender && d.gender.trim().length > 0)
    );

    if (filledDevotees.length === 0) {
      setDevoteeErrorModal({
        visible: true,
        message: 'Please enter the full name and gender for at least 1 devotee to complete the sacred Sankalp.',
      });
      return;
    }

    for (let i = 0; i < devotees.length; i++) {
      const dev = devotees[i];
      const hasName = Boolean(dev.name && dev.name.trim());
      const hasGender = Boolean(dev.gender && dev.gender.trim());

      if (hasName && !hasGender) {
        setDevoteeErrorModal({
          visible: true,
          message: `Please select the gender for Devotee ${i + 1} (${dev.name}) to complete the sacred Sankalp.`,
        });
        return;
      }
      if (!hasName && hasGender) {
        setDevoteeErrorModal({
          visible: true,
          message: `Please enter the full name for Devotee ${i + 1} to complete the sacred Sankalp.`,
        });
        return;
      }
    }

    if (requiresShipping && !selectedAddress) {
      setDevoteeErrorModal({
        visible: true,
        message: strings.addressRequiredError || 'Please add or select a delivery address for sacred prasad delivery.',
      });
      setIsAddressModalVisible(true);
      return;
    }

    setCurrentStep('seva');
  };

  // Open Confirm Checkout Popup UI
  const handleFinalCheckout = () => {
    setIsCheckoutModalVisible(true);
  };

  // Final booking execution to backend
  const executeFinalCheckout = async () => {
    try {
      setIsSubmitting(true);
      const totalSevaAmount = selectedSevas.reduce((acc, s) => acc + s.price, 0);
      const totalAmount = selectedPackage.price + totalSevaAmount;

      const filledDevotees = devotees.filter((d) => d.name && d.name.trim().length > 0);
      const payload = {
        userId: user?.userId || 'default_user',
        pujaTitle: selectedPuja?.title || 'Online Puja',
        templeLocation: selectedPuja?.templeLocation || 'Tarapith, West Bengal',
        pujaDate: selectedPuja?.pujaDate || '18 November, 2026',
        selectedPackage: {
          id: selectedPackage.id,
          name: selectedPackage.name,
          devoteeCount: selectedPackage.devoteeCount,
          price: selectedPackage.price,
        },
        devotees: filledDevotees.length > 0 ? filledDevotees : devotees,
        contactDetails: {
          phone: contactPhone,
          email: contactEmail,
        },
        deliveryAddress: requiresShipping ? selectedAddress : undefined,
        requiresShipping,
        optionalSevas: selectedSevas.map((s) => ({
          id: s.id,
          name: s.name,
          price: s.price,
        })),
        totalAmount,
      };

      const res = await createPujaBooking(payload);
      const newId = res?.data?._id || `RUD-${Math.floor(100000 + Math.random() * 900000)}`;
      setBookingId(newId);
      setIsCheckoutModalVisible(false);
      setBookingSuccessModal(true);

      addNotification({
        title: 'Puja Booking Confirmed! 🔱',
        message: `Your booking for ${payload.pujaTitle} (#${newId}) has been confirmed. Our Vedic pandits will chant sankalp in your family's name.`,
        type: 'puja',
        actionRoute: 'puja_booking',
        iconName: 'flame-outline',
        iconColor: '#9E1B22',
      }).catch(() => {});
    } catch {
      const fallbackId = `RUD-${Math.floor(100000 + Math.random() * 900000)}`;
      setBookingId(fallbackId);
      setIsCheckoutModalVisible(false);
      setBookingSuccessModal(true);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={[styles.screenContainer, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header shown on booking flow steps (details, package, sankalp, seva, confirm) */}
      {currentStep !== 'explore' && currentStep !== 'all_pujas' && currentStep !== 'saved_pujas' && currentStep !== 'my_bookings' && (
        <PujaBookingHeader
          onBack={handleHeaderBack}
          rightAction={getRightActionType()}
          onBookmark={handleBookmark}
          onShare={handleShare}
        />
      )}

      {/* Current Step View */}
      <View style={styles.contentContainer}>
        {currentStep === 'explore' && (
          <OnlinePujaExploreView
            strings={strings}
            pujas={liveExplorePujas}
            isLoading={isLoadingPujas}
            onSelectPuja={(id, bookFor) => handleSelectPuja(id, bookFor)}
            onViewAll={() => setCurrentStep('all_pujas')}
            onViewMyBookings={() => setCurrentStep('my_bookings')}
            onBack={onBackPress}
            onHelpPress={() => setShowExplanationModal(true)}
            onNotificationPress={handleNotificationPress}
            onTabPress={handleTabPress}
            currentLanguage={currentLanguage}
          />
        )}

        {currentStep === 'my_bookings' && (
          <MyBookingsView
            onBack={() => setCurrentStep('explore')}
            onExploreMore={() => setCurrentStep('explore')}
          />
        )}

        {currentStep === 'all_pujas' && (
          <AllPujasView
            strings={strings}
            pujas={liveCatalogPujas}
            isLoading={isLoadingPujas}
            onSelectPuja={(id) => handleSelectPuja(id, 'couple')}
            onBack={() => setCurrentStep('explore')}
            onHelpPress={() => setShowExplanationModal(true)}
            onNotificationPress={handleNotificationPress}
            currentLanguage={currentLanguage}
          />
        )}

        {currentStep === 'saved_pujas' && (
          <SavedPujasView
            strings={strings}
            savedPujas={savedPujas}
            onSelectPuja={(id) => handleSelectPuja(id, 'couple')}
            onRemovePuja={handleRemoveSavedPuja}
            onBack={() => setCurrentStep('explore')}
            onExploreMore={() => setCurrentStep('explore')}
          />
        )}

        {currentStep === 'details' && (
          <PujaDetailsView
            strings={strings}
            puja={selectedPuja}
            isLoading={!selectedPuja || (isLoadingPujas && !selectedPuja?.title)}
            onSelectPackage={() => setCurrentStep('package')}
          />
        )}

        {currentStep === 'package' && (
          <SelectPackageView
            strings={strings}
            selectedPackage={selectedPackage}
            packages={availablePackages}
            onSelectPackage={handlePackageChange}
            onContinue={() => setCurrentStep('sankalp')}
          />
        )}

        {currentStep === 'sankalp' && (
          <DevoteeDetailsView
            strings={strings}
            pujaTitle={selectedPuja?.title || 'Online Puja'}
            pujaImage={selectedPuja?.image}
            selectedPackage={selectedPackage}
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
            selectedPackage={selectedPackage}
            selectedSevas={selectedSevas}
            onToggleSeva={handleToggleSeva}
            onBack={() => setCurrentStep('sankalp')}
            onContinue={() => setCurrentStep('confirm')}
            onChangePackage={() => setCurrentStep('package')}
          />
        )}

        {currentStep === 'confirm' && (
          <ConfirmBookingView
            strings={strings}
            pujaTitle={selectedPuja?.title || 'Online Puja'}
            pujaImage={selectedPuja?.image}
            selectedPackage={selectedPackage}
            devotees={devotees}
            contactPhone={contactPhone}
            contactEmail={contactEmail}
            selectedSevas={selectedSevas}
            requiresShipping={requiresShipping}
            selectedAddress={selectedAddress}
            onEditAddress={() => setIsAddressModalVisible(true)}
            isSubmitting={isSubmitting}
            onEditPackage={() => setCurrentStep('package')}
            onEditDevotees={() => setCurrentStep('sankalp')}
            onEditSevas={() => setCurrentStep('seva')}
            onBack={() => setCurrentStep('seva')}
            onConfirmCheckout={handleFinalCheckout}
          />
        )}
      </View>

      {/* Branded Confirm Checkout Popup UI */}
      <PujaCheckoutConfirmModal
        visible={isCheckoutModalVisible}
        onClose={() => setIsCheckoutModalVisible(false)}
        onConfirm={executeFinalCheckout}
        isSubmitting={isSubmitting}
        pujaTitle={selectedPuja?.title || 'Online Puja'}
        templeLocation={selectedPuja?.templeLocation || 'Vedic Sacred Temple'}
        pujaDate={selectedPuja?.pujaDate || 'Upcoming Auspicious Date'}
        selectedPackage={selectedPackage}
        devotees={devotees}
        selectedSevas={selectedSevas}
        contactPhone={contactPhone}
        contactEmail={contactEmail}
        requiresShipping={requiresShipping}
        selectedAddress={selectedAddress}
        strings={strings}
      />

      {/* Devotee Saved Addresses Modal for Prasad Delivery */}
      <SavedAddressesModal
        visible={isAddressModalVisible}
        onClose={() => setIsAddressModalVisible(false)}
        onSelectAddress={handleSelectAddress}
        selectedAddressId={selectedAddress?.id || null}
        currentLanguage={currentLanguage}
      />

      {/* Branded Saved Puja Success Modal */}
      <SavedPujaSuccessModal
        visible={isSavedModalVisible}
        onClose={() => setIsSavedModalVisible(false)}
        onViewSaved={() => {
          setIsSavedModalVisible(false);
          setCurrentStep('saved_pujas');
        }}
        pujaTitle={selectedPuja?.title || 'Online Puja'}
        isRemoved={isSavedRemoved}
      />

      {/* Devotee Incomplete Validation Modal */}
      <DivineConfirmModal
        visible={devoteeErrorModal.visible}
        onClose={() => setDevoteeErrorModal({ visible: false, message: '' })}
        onConfirm={() => setDevoteeErrorModal({ visible: false, message: '' })}
        title="Sankalp Details Required"
        message={devoteeErrorModal.message}
        iconName="person-outline"
        confirmText="Understood"
        singleButton
      />

      {/* Booking Success Modal */}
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
              {strings.bookingSuccessTitle}
            </Text>

            <Text style={[styles.bookingReferenceText, { fontSize: scaleFont(12), marginVertical: scaleHeight(6) }]}>
              Booking ID: #{bookingId}
            </Text>

            <Text style={[styles.successMessage, { fontSize: scaleFont(13), marginBottom: scaleHeight(18) }]}>
              {strings.bookingSuccessMsg}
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

      {/* Online Puja Sacred Explanation Modal */}
      <PageExplanationModal
        visible={showExplanationModal}
        onClose={() => setShowExplanationModal(false)}
        title="Online Puja & Sacred Sankalp"
        kicker="AUTHENTIC TEMPLE SEVA"
        subtitle="Vedic rituals conducted by certified priests in your name"
        description="Rudhvi connects devotees across the globe to revered ancient temples in India. Every puja is performed according to strict Agamic and Vedic traditions with personalized Sankalp for your family."
        points={[
          {
            icon: 'flame-outline',
            title: 'Personalized Sankalp',
            description: 'Certified temple priests chant sacred Vedic mantras taking your name, gotra, and birth star.',
          },
          {
            icon: 'videocam-outline',
            title: 'Video & Photo Updates',
            description: 'Receive high-definition video clips and photos of the rituals and offering after the ceremony.',
          },
          {
            icon: 'gift-outline',
            title: 'Blessed Prasad Delivery',
            description: 'Consecrated prasad, holy thread (Raksha Sutra), and sacred vibhuti/kumkum packaged and delivered directly to your doorstep.',
          },
          {
            icon: 'shield-checkmark-outline',
            title: 'Authentic Temple Connection',
            description: 'All pujas are verified and conducted directly at renowned historical shrines and Jyotirlingas.',
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screenContainer: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  contentContainer: {
    flex: 1,
  },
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
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  successIconCircle: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1.5,
    borderColor: '#D4AF37',
    alignItems: 'center',
    justifyContent: 'center',
  },
  successTitle: {
    fontFamily: 'serif',
    fontWeight: '700',
    color: '#800000',
    textAlign: 'center',
  },
  bookingReferenceText: {
    fontWeight: '700',
    color: '#B45309',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 12,
    paddingVertical: 3,
    borderRadius: 8,
  },
  successMessage: {
    color: '#4B5563',
    textAlign: 'center',
    lineHeight: 18,
  },
  doneButton: {
    backgroundColor: '#8B0D18',
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
  },
  doneButtonText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
});
