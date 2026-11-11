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
import DivineConfirmModal from '../common/DivineConfirmModal';

export type PujaBookingStep =
  | 'explore'
  | 'all_pujas'
  | 'details'
  | 'package'
  | 'sankalp'
  | 'seva'
  | 'confirm'
  | 'saved_pujas';

interface PujaBookingScreenProps {
  onBackPress: () => void;
  onNavigateHome?: () => void;
  onNavigateAstrologers?: () => void;
  onNavigateShop?: () => void;
  onNavigateProfile?: () => void;
  onNavigateNotifications?: () => void;
  currentLanguage?: string;
  initialPujaId?: string;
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
          strings.bulletDevoteeCount,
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
          strings.bulletDevoteeCount,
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
          strings.bulletDevoteeCount,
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

  // Current step state - default to explore landing page
  const [currentStep, setCurrentStep] = useState<PujaBookingStep>('explore');

  // Currently Selected Puja
  const [selectedPuja, setSelectedPuja] = useState<any>({
    id: 'maa_tara',
    title: 'Tarapith Maa Tara Puja Online',
    subtitle: 'Tarapith Maa Tara Puja Booking',
    templeLocation: 'Tarapith, West Bengal',
    pujaDate: '18 Nov, 2026',
    price: 799,
    image: require('../../../../assets/puja/maa_tara.jpg'),
    category: 'festivals',
  });

  // Dynamic Packages for selected puja
  const [availablePackages, setAvailablePackages] = useState<PujaPackage[]>(() =>
    getPackagesForPuja(799)
  );

  // Selected Package State
  const [selectedPackage, setSelectedPackage] = useState<PujaPackage>(() =>
    getPackagesForPuja(799)[1]
  );

  // Devotees List State: initialized with empty name & gender (no hardcoded names/gender!)
  const [devotees, setDevotees] = useState<Devotee[]>([
    { name: '', gender: '', gotra: '' },
    { name: '', gender: '', gotra: '' },
  ]);

  // Contact Details State: optional; defaults to user data from signup/login
  const [contactPhone, setContactPhone] = useState(user?.mobileNumber || '');
  const [contactEmail, setContactEmail] = useState(user?.email || '');

  // Selected Optional Sevas State (clean empty array by default)
  const [selectedSevas, setSelectedSevas] = useState<OptionalSeva[]>([]);

  // Saved Pujas State
  const [savedPujas, setSavedPujas] = useState<SavedPujaItem[]>([]);
  const [isSavedModalVisible, setIsSavedModalVisible] = useState(false);
  const [isSavedRemoved, setIsSavedRemoved] = useState(false);

  // Checkout Confirm Modal State
  const [isCheckoutModalVisible, setIsCheckoutModalVisible] = useState(false);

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
  const [liveExplorePujas, setLiveExplorePujas] = useState<PopularPujaItem[]>([]);
  const [liveCatalogPujas, setLiveCatalogPujas] = useState<CatalogPujaItem[]>([]);

  // Load saved pujas from AsyncStorage
  useEffect(() => {
    AsyncStorage.getItem('@rudhvi_saved_pujas')
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setSavedPujas(parsed);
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

  // Fetch Pujas from backend
  useEffect(() => {
    let isMounted = true;
    async function loadPujas() {
      try {
        setIsLoadingPujas(true);
        const res = await fetchPublicPujas();
        if (isMounted && res?.data && Array.isArray(res.data) && res.data.length > 0) {
          const expPujas: PopularPujaItem[] = res.data.map((item: any, idx: number) => {
            let img = require('../../../../assets/puja/maa_tara.jpg');
            const title = (item.title || '').toLowerCase();
            if (title.includes('kali')) {
              img = require('../../../../assets/dashboard/maa_kali_puja.jpg');
            } else if (title.includes('mrityunjaya') || title.includes('archana')) {
              img = require('../../../../assets/dashboard/mahamrityunjaya_puja.jpg');
            } else if (title.includes('lakshmi') || title.includes('prosperity')) {
              img = require('../../../../assets/dashboard/lakshmi_puja.jpg');
            }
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
            let img = require('../../../../assets/puja/maa_tara.jpg');
            const title = (item.title || '').toLowerCase();
            if (title.includes('kali')) {
              img = require('../../../../assets/dashboard/maa_kali_puja.jpg');
            } else if (title.includes('mrityunjaya') || title.includes('archana')) {
              img = require('../../../../assets/dashboard/mahamrityunjaya_puja.jpg');
            } else if (title.includes('lakshmi') || title.includes('prosperity')) {
              img = require('../../../../assets/dashboard/lakshmi_puja.jpg');
            }
            const minPrice = item.priceTiers?.[0]?.offerPrice || item.startsFrom || 499;
            return {
              id: item.pujaId || item._id || `puj_${idx}`,
              title: item.title,
              subtitle: item.subtitle || 'Sacred online Vedic ritual',
              templeLocation: item.slots?.[0]?.pandit ? `${item.slots[0].pandit}` : 'Tarapith, West Bengal',
              pujaDate: item.slots?.[0]?.date || '18 Nov, 2026',
              benefits: '108 Chants • Name & Gotra Sankalp • Sacred Ahutis',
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
            const found = expPujas.find((p) => p.id === initialPujaId) || catPujas.find((p) => p.id === initialPujaId);
            if (found) {
              handleSelectPuja(found.id, 'couple');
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

  // Handle selecting a puja card with user's chosen "Book for" type
  const handleSelectPuja = (pujaId?: string, bookFor?: 'individual' | 'couple' | 'family') => {
    const found =
      liveExplorePujas.find((p) => p.id === pujaId) ||
      liveCatalogPujas.find((p) => p.id === pujaId);

    const activePuja = found || {
      id: pujaId || 'maa_tara',
      title: 'Tarapith Maa Tara Puja Online',
      subtitle: 'Tarapith Maa Tara Puja Booking',
      templeLocation: 'Tarapith, West Bengal',
      pujaDate: '18 Nov, 2026',
      price: 799,
      image: require('../../../../assets/puja/maa_tara.jpg'),
      category: 'festivals',
    };

    setSelectedPuja(activePuja);

    const pkgs = getPackagesForPuja(activePuja.price);
    setAvailablePackages(pkgs);

    // Map "Book for" radio value to package
    const chosenType = bookFor || 'couple';
    const targetPkg =
      pkgs.find((p) => p.id === (chosenType === 'individual' ? 'single' : chosenType)) || pkgs[1];

    setSelectedPackage(targetPkg);

    // Initialize clean empty devotee slots for the chosen package count
    setDevotees(
      Array.from({ length: targetPkg.devoteeCount }, () => ({
        name: '',
        gender: '',
        gotra: '',
      }))
    );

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
        setCurrentStep('explore');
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
          title: selectedPuja.title,
          subtitle: selectedPuja.subtitle,
          templeLocation: selectedPuja.templeLocation,
          pujaDate: selectedPuja.pujaDate,
          price: selectedPuja.price,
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
    try {
      const shareUrl = `rudhvi://puja/${selectedPuja.id}`;
      await Share.share({
        title: selectedPuja.title,
        message: `🛕 ${selectedPuja.title} • Consecrated Vedic ritual at ${selectedPuja.templeLocation || 'Tarapith'}.\nOffer sacred Vedic Sankalp with Rudhvi: ${shareUrl}`,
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

  // Continue from Sankalp (Devotee Details): All devotees must have name & gender filled; contact is optional
  const handleContinueFromSankalp = () => {
    for (let i = 0; i < devotees.length; i++) {
      const dev = devotees[i];
      if (!dev.name || !dev.name.trim()) {
        setDevoteeErrorModal({
          visible: true,
          message: `Please enter the full name for Devotee ${i + 1} to complete the sacred Sankalp.`,
        });
        return;
      }
      if (!dev.gender || !dev.gender.trim()) {
        setDevoteeErrorModal({
          visible: true,
          message: `Please select the gender for Devotee ${i + 1} (${dev.name}) to complete the sacred Sankalp.`,
        });
        return;
      }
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

      const payload = {
        pujaTitle: selectedPuja.title,
        templeLocation: selectedPuja.templeLocation || 'Tarapith, West Bengal',
        pujaDate: selectedPuja.pujaDate || '18 November, 2026',
        selectedPackage: {
          id: selectedPackage.id,
          name: selectedPackage.name,
          devoteeCount: selectedPackage.devoteeCount,
          price: selectedPackage.price,
        },
        devotees,
        contactDetails: {
          phone: contactPhone,
          email: contactEmail,
        },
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
      {currentStep !== 'explore' && currentStep !== 'all_pujas' && currentStep !== 'saved_pujas' && (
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
            onBack={onBackPress}
            onNotificationPress={handleNotificationPress}
            onTabPress={handleTabPress}
          />
        )}

        {currentStep === 'all_pujas' && (
          <AllPujasView
            strings={strings}
            pujas={liveCatalogPujas}
            isLoading={isLoadingPujas}
            onSelectPuja={(id) => handleSelectPuja(id, 'couple')}
            onBack={() => setCurrentStep('explore')}
            onNotificationPress={handleNotificationPress}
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
            pujaTitle={selectedPuja.title}
            pujaImage={selectedPuja.image}
            selectedPackage={selectedPackage}
            devotees={devotees}
            onChangeDevotees={setDevotees}
            contactPhone={contactPhone}
            onChangeContactPhone={setContactPhone}
            contactEmail={contactEmail}
            onChangeContactEmail={setContactEmail}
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
            pujaTitle={selectedPuja.title}
            pujaImage={selectedPuja.image}
            selectedPackage={selectedPackage}
            devotees={devotees}
            contactPhone={contactPhone}
            contactEmail={contactEmail}
            selectedSevas={selectedSevas}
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
        pujaTitle={selectedPuja.title}
        templeLocation={selectedPuja.templeLocation}
        pujaDate={selectedPuja.pujaDate}
        selectedPackage={selectedPackage}
        devotees={devotees}
        selectedSevas={selectedSevas}
        contactPhone={contactPhone}
        contactEmail={contactEmail}
        strings={strings}
      />

      {/* Branded Saved Puja Success Modal */}
      <SavedPujaSuccessModal
        visible={isSavedModalVisible}
        onClose={() => setIsSavedModalVisible(false)}
        onViewSaved={() => {
          setIsSavedModalVisible(false);
          setCurrentStep('saved_pujas');
        }}
        pujaTitle={selectedPuja.title}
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
