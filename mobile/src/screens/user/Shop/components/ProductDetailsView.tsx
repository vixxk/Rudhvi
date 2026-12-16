import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  TextInput,
  RefreshControl,
  ActivityIndicator,
  StyleSheet,
  Platform,
  NativeSyntheticEvent,
  NativeScrollEvent,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as ImagePicker from 'expo-image-picker';
import * as FileSystem from 'expo-file-system/legacy';
import {
  Product,
  ProductVariant,
  ProductAddOnOffer,
  StoreSettingsData,
  PincodeCheckResult,
  CouponValidationResult,
} from '../../../../types/product';
import {
  fetchProductById,
  fetchStoreSettingsApi,
  checkPincodeApi,
  addProductReviewApi,
  uploadMediaFile,
} from '../../../../api/apiClient';
import { getS3ImageUrl, MAX_REVIEW_VIDEO_BYTES } from '../../../../utils/s3';
import { resolveStoreImage, resolveServerMediaUrl } from '../../../../utils/productImageUtils';
import { getRevisionTranslation } from '../../../../i18n/revisionTranslations';
import { RichTextRenderer } from '../../common/RichTextRenderer';
import { VideoPlayerModal } from '../../common/VideoPreviewPlayer';
import { ProductDetailsSkeleton, ProductDetailsSectionsSkeleton } from '../../common/Skeleton';
import { CouponCodeBox } from '../../common/CouponCodeBox';
import { FullScreenImageZoomModal } from '../../common/FullScreenImageZoomModal';
import { KeyboardAwareModal } from '../../common/KeyboardAwareModalContainer';
import { useKeyboardAwareScroll } from '../../common/useKeyboardAwareScroll';
import { colors } from '../../../../theme/colors';
import { typography } from '../../../../theme/typography';
import { useResponsive } from '../../../../theme/useResponsive';

interface ProductDetailsViewProps {
  product: Product;
  currentLanguage?: string;
  userId?: string;
  userPhone?: string;
  cartCount?: number;
  isFavourite?: boolean;
  initialCoupon?: CouponValidationResult | null;
  onBackPress: () => void;
  onNavigateHome?: () => void;
  onSelectCategory?: (category: string) => void;
  onToggleFavourite?: (productId: string) => void;
  onOpenCart?: () => void;
  onAddToCart: (
    product: Product,
    quantity: number,
    variant?: ProductVariant,
    addOns?: ProductAddOnOffer[]
  ) => void;
  onBuyNow: (
    product: Product,
    quantity: number,
    variant?: ProductVariant,
    addOns?: ProductAddOnOffer[],
    coupon?: CouponValidationResult | null
  ) => void;
  onSelectProduct: (product: Product) => void;
  onApplyCouponGlobally?: (coupon: CouponValidationResult | null) => void;
}

const SAFE_IONICONS = new Set([
  'shield-checkmark-outline',
  'sparkles-outline',
  'ribbon-outline',
  'cube-outline',
  'star-outline',
  'checkmark-circle-outline',
  'heart-outline',
  'lock-closed-outline',
  'gift-outline',
]);

function resolveSafeIcon(name?: string): any {
  if (name && SAFE_IONICONS.has(name)) return name;
  return 'shield-checkmark-outline';
}

function getPartnerBadgeVisual(name: string, kind: 'payment' | 'shipping'): { icon: any; bg: string; fg: string } {
  const n = name.toLowerCase();
  if (kind === 'payment') {
    if (n.includes('upi')) return { icon: 'qr-code-outline', bg: '#ECFDF5', fg: '#047857' };
    if (n.includes('visa')) return { icon: 'card', bg: '#EFF6FF', fg: '#1D4ED8' };
    if (n.includes('master')) return { icon: 'card-outline', bg: '#FFF7ED', fg: '#C2410C' };
    if (n.includes('rupay')) return { icon: 'wallet-outline', bg: '#F5F3FF', fg: '#6D28D9' };
    if (n.includes('net') || n.includes('bank')) return { icon: 'business-outline', bg: '#F0FDF4', fg: '#15803D' };
    return { icon: 'lock-closed-outline', bg: '#F8FAFC', fg: '#475569' };
  }
  if (n.includes('blue')) return { icon: 'airplane-outline', bg: '#EFF6FF', fg: '#1D4ED8' };
  if (n.includes('delhivery') || n.includes('dtdc')) return { icon: 'cube-outline', bg: '#FFF7ED', fg: '#B45309' };
  if (n.includes('india')) return { icon: 'mail-outline', bg: '#FEF2F2', fg: '#B91C1C' };
  return { icon: 'car-outline', bg: '#F8FAFC', fg: '#475569' };
}

export default function ProductDetailsView({
  product: initialProduct,
  currentLanguage = 'English',
  userId,
  userPhone,
  cartCount = 0,
  isFavourite = false,
  initialCoupon = null,
  onBackPress,
  onNavigateHome,
  onSelectCategory,
  onToggleFavourite,
  onOpenCart,
  onAddToCart,
  onBuyNow,
  onSelectProduct,
  onApplyCouponGlobally,
}: ProductDetailsViewProps): React.JSX.Element {
  const rev = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);
  const { scaleFont, scaleWidth, scaleHeight, horizontalPadding, contentWidth } = useResponsive();
  const sliderRef = useRef<any>(null);
  const [variantsRowWidth, setVariantsRowWidth] = useState<number>(contentWidth);

  const [product, setProduct] = useState<Product>(initialProduct);
  const [storeSettings, setStoreSettings] = useState<StoreSettingsData | null>(
    initialProduct.storeSettings || null
  );
  const [isDetailLoading, setIsDetailLoading] = useState<boolean>(
    Boolean(initialProduct?._id || initialProduct?.id)
  );
  const [refreshing, setRefreshing] = useState(false);

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | undefined>(
    initialProduct.variants && initialProduct.variants.length > 0
      ? initialProduct.variants.find((v) => v.inStock) || initialProduct.variants[0]
      : undefined
  );
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);
  const [addedToast, setAddedToast] = useState(false);

  // Image slider & full-screen zoom modal
  const [activeSlideIndex, setActiveSlideIndex] = useState(0);
  const [sliderInnerWidth, setSliderInnerWidth] = useState<number>(Math.max(240, contentWidth - 2));
  const [zoomModalVisible, setZoomModalVisible] = useState(false);
  const [zoomStartIndex, setZoomStartIndex] = useState(0);
  const activeSlideRef = useRef(0);
  const sliderPausedUntilRef = useRef(0);

  // PIN code & keyboard-aware scroll
  const {
    scrollViewRef,
    effectiveKeyboardPadding,
    onRootLayout,
    onScroll,
    keepElementAboveKeyboard,
  } = useKeyboardAwareScroll();
  const pincodeCardRef = useRef<React.ComponentRef<typeof View> | null>(null);
  const [pincode, setPincode] = useState('');
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeResult, setPincodeResult] = useState<PincodeCheckResult | null>(null);
  const [pincodeError, setPincodeError] = useState<string | null>(null);

  // Accordions
  const [returnExpanded, setReturnExpanded] = useState(false);
  const [openFaqIds, setOpenFaqIds] = useState<Record<string, boolean>>({});

  // Applied Coupon state
  const [appliedCoupon, setAppliedCoupon] = useState<CouponValidationResult | null>(initialCoupon);

  // Video review modal & submit review modal
  const [activeVideo, setActiveVideo] = useState<{ uri: string; title: string } | null>(null);
  const [reviewModalVisible, setReviewModalVisible] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewType, setReviewType] = useState<'text' | 'video'>('text');
  const [reviewText, setReviewText] = useState('');
  const [selectedReviewVideo, setSelectedReviewVideo] = useState<{
    uri: string;
    fileName: string;
    mimeType: string;
    sizeBytes?: number;
  } | null>(null);
  const [uploadedReviewVideo, setUploadedReviewVideo] = useState<{
    localUri: string;
    s3Url: string;
  } | null>(null);
  const [uploadingReviewVideo, setUploadingReviewVideo] = useState(false);
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);

  const productId = String(product._id || product.id || '');
  const [effectivePhoneForVerify, setEffectivePhoneForVerify] = useState<string>(userPhone || '');

  useEffect(() => {
    if (userPhone) {
      setEffectivePhoneForVerify(userPhone);
      return;
    }
    const uid = userId || 'default_user';
    AsyncStorage.getItem(`@rudhvi_orders_${uid}`)
      .then((raw) => {
        if (!raw) return;
        const list = JSON.parse(raw);
        if (Array.isArray(list)) {
          const phoneFromOrder = list.find((o: any) => o?.customerPhone)?.customerPhone;
          if (phoneFromOrder) setEffectivePhoneForVerify(String(phoneFromOrder));
        }
      })
      .catch(() => {});
  }, [userId, userPhone]);

  const loadFullProduct = useCallback(async (id: string, isRefresh = false) => {
    if (!id) {
      setIsDetailLoading(false);
      return;
    }
    if (!isRefresh) setIsDetailLoading(true);
    try {
      const [prodRes, settingsRes] = await Promise.all([
        fetchProductById(id, userId, effectivePhoneForVerify || userPhone),
        fetchStoreSettingsApi().catch(() => null),
      ]);
      if (prodRes?.success && prodRes?.data) {
        const fetched: Product = prodRes.data;
        setProduct(fetched);
        if (fetched.storeSettings) {
          setStoreSettings(fetched.storeSettings);
        }
        if (fetched.variants && fetched.variants.length > 0) {
          setSelectedVariant((prev) => {
            if (prev) {
              const matched = fetched.variants?.find((v) => v.id === prev.id);
              if (matched) return matched;
            }
            return fetched.variants?.find((v) => v.inStock) || fetched.variants?.[0];
          });
        } else {
          setSelectedVariant(undefined);
        }
      }
      if (settingsRes?.success && settingsRes?.data) {
        setStoreSettings(settingsRes.data);
      }
    } catch {
      // Keep initial product state if request fails
    } finally {
      setIsDetailLoading(false);
    }
  }, [userId, userPhone, effectivePhoneForVerify]);

  useEffect(() => {
    setProduct(initialProduct);
    if (initialProduct.storeSettings) {
      setStoreSettings(initialProduct.storeSettings);
    }
    setSelectedVariant(
      initialProduct.variants && initialProduct.variants.length > 0
        ? initialProduct.variants.find((v) => v.inStock) || initialProduct.variants[0]
        : undefined
    );
    setSelectedAddOnIds([]);
    setQty(1);
    setActiveSlideIndex(0);
    setPincodeResult(null);
    setPincodeError(null);

    const nextId = String(initialProduct._id || initialProduct.id || '');
    loadFullProduct(nextId, false);
  }, [initialProduct, loadFullProduct]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadFullProduct(productId, true);
    setRefreshing(false);
  }, [productId, loadFullProduct]);

  // Computed pricing & stock
  const activePrice = selectedVariant ? selectedVariant.price : product.price;
  const activeMrp = selectedVariant
    ? selectedVariant.originalPrice || 0
    : product.originalPrice || 0;
  const isAvailable = selectedVariant ? selectedVariant.inStock : product.inStock !== false;
  const discountPct =
    activeMrp > activePrice && activeMrp > 0
      ? Math.round(((activeMrp - activePrice) / activeMrp) * 100)
      : product.discountPercentage || 0;

  const selectedAddOns = useMemo(
    () => (product.addOnOffers || []).filter((o) => selectedAddOnIds.includes(o.id)),
    [product.addOnOffers, selectedAddOnIds]
  );

  // Slider images array: product.images + product.imageUrl + variant image (deduped)
  const sliderImages = useMemo(() => {
    const raw: any[] = [];
    const pushUnique = (img: any) => {
      if (img && !raw.includes(img)) raw.push(img);
    };
    if (Array.isArray(product.images) && product.images.length > 0) {
      product.images.forEach(pushUnique);
    }
    if (product.imageUrl) {
      pushUnique(product.imageUrl);
    }
    if (selectedVariant?.imageUrl && !raw.includes(selectedVariant.imageUrl)) {
      raw.unshift(selectedVariant.imageUrl);
    }
    return raw;
  }, [product.images, product.imageUrl, selectedVariant?.imageUrl]);

  const resolvedSliderSources = useMemo(
    () => sliderImages.map((imgItem) => resolveStoreImage(imgItem, product.title, product.category)),
    [sliderImages, product.title, product.category]
  );

  const slideWidth = sliderInnerWidth;
  const slideHeight = Math.round(
    Math.min(scaleHeight(260), Math.max(scaleHeight(210), slideWidth * 0.72))
  );

  useEffect(() => {
    activeSlideRef.current = 0;
    setActiveSlideIndex(0);
    sliderRef.current?.scrollTo({ x: 0, animated: false });
  }, [productId]);

  useEffect(() => {
    if (sliderImages.length <= 1 || zoomModalVisible || slideWidth <= 0) return;
    const timer = setInterval(() => {
      if (Date.now() < sliderPausedUntilRef.current) return;
      const nextIdx = (activeSlideRef.current + 1) % sliderImages.length;
      activeSlideRef.current = nextIdx;
      setActiveSlideIndex(nextIdx);
      sliderRef.current?.scrollTo({ x: nextIdx * slideWidth, animated: true });
    }, 3000);
    return () => clearInterval(timer);
  }, [sliderImages.length, zoomModalVisible, slideWidth]);

  const handleSliderScrollBeginDrag = () => {
    sliderPausedUntilRef.current = Date.now() + 5000;
  };

  const handleSliderScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const x = e.nativeEvent.contentOffset.x;
    const idx = Math.max(0, Math.min(sliderImages.length - 1, Math.round(x / Math.max(slideWidth, 1))));
    activeSlideRef.current = idx;
    setActiveSlideIndex(idx);
    sliderPausedUntilRef.current = Date.now() + 4000;
  };

  const handleSelectVariant = (v: ProductVariant) => {
    setSelectedVariant(v);
    if (v.imageUrl) {
      sliderRef.current?.scrollTo({ x: 0, animated: true });
      activeSlideRef.current = 0;
      setActiveSlideIndex(0);
    }
  };

  const toggleAddOn = (id: string) => {
    setSelectedAddOnIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleCheckPincode = async () => {
    const cleaned = pincode.replace(/\D/g, '');
    if (cleaned.length !== 6) {
      setPincodeError(rev.invalidPincodeMsg);
      setPincodeResult(null);
      return;
    }
    setPincodeError(null);
    setPincodeLoading(true);
    try {
      const res = await checkPincodeApi(cleaned);
      if (res?.success && res?.data) {
        setPincodeResult(res.data);
      } else {
        setPincodeError(res?.message || rev.invalidPincodeMsg);
      }
    } catch (err: any) {
      setPincodeError(err?.message || rev.invalidPincodeMsg);
    } finally {
      setPincodeLoading(false);
    }
  };

  const couponLineItems = useMemo(
    () => [
      {
        id: productId,
        title: product.title,
        category: product.category,
        price: activePrice,
        quantity: qty,
      },
      ...selectedAddOns.map((ao) => ({
        id: ao.productId || ao.id,
        title: ao.title,
        category: product.category,
        price: ao.isFree ? 0 : ao.offerPrice,
        quantity: 1,
      })),
    ],
    [productId, product.title, product.category, activePrice, qty, selectedAddOns]
  );

  const couponSubtotal = useMemo(
    () => couponLineItems.reduce((acc, it) => acc + it.price * it.quantity, 0),
    [couponLineItems]
  );

  const handleAddClick = () => {
    if (!isAvailable) return;
    onAddToCart(product, qty, selectedVariant, selectedAddOns);
    setAddedToast(true);
    setTimeout(() => setAddedToast(false), 1800);
  };

  const handleBuyNowClick = () => {
    if (!isAvailable) return;
    onBuyNow(product, qty, selectedVariant, selectedAddOns, appliedCoupon);
  };

  const canReview = Boolean(product.canReview || product.hasPurchased);

  const handlePickReviewVideo = async () => {
    setReviewError(null);
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) {
        setReviewError(rev.galleryPermissionReviewVideo);
        return;
      }

      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        allowsEditing: false,
        quality: 1,
      });

      if (res.canceled || !res.assets?.length) return;
      const asset = res.assets[0];

      let sizeBytes =
        typeof asset.fileSize === 'number' && asset.fileSize > 0 ? asset.fileSize : 0;
      if (!sizeBytes && Platform.OS !== 'web') {
        try {
          const info = await FileSystem.getInfoAsync(asset.uri);
          if (info.exists && typeof (info as any).size === 'number') {
            sizeBytes = (info as any).size;
          }
        } catch {
          // Ignore size probe fallback failure; backend also enforces 60 MB limit
        }
      }

      if (sizeBytes > MAX_REVIEW_VIDEO_BYTES) {
        setReviewError(rev.videoSizeLimitError);
        return;
      }

      const rawName =
        asset.fileName ||
        asset.uri.split('/').pop() ||
        `review_video_${Date.now()}.mp4`;
      const mimeType = asset.mimeType || 'video/mp4';

      setSelectedReviewVideo({
        uri: asset.uri,
        fileName: rawName,
        mimeType,
        sizeBytes: sizeBytes || undefined,
      });
      if (uploadedReviewVideo && uploadedReviewVideo.localUri !== asset.uri) {
        setUploadedReviewVideo(null);
      }
    } catch (err: any) {
      setReviewError(err?.message || rev.reviewVideoUrlPlaceholder);
    }
  };

  const handleSubmitReview = async () => {
    if (!productId) return;
    if (!canReview) {
      setReviewError(rev.verifiedBuyerReviewNotice);
      return;
    }
    const trimmedName = reviewName.trim() || 'Devotee';
    const trimmedText = reviewText.trim();
    if (reviewType === 'text' && !trimmedText) {
      setReviewError(rev.reviewCommentPlaceholder);
      return;
    }
    if (reviewType === 'video') {
      if (!selectedReviewVideo) {
        setReviewError(rev.reviewVideoUrlPlaceholder);
        return;
      }
      if (
        selectedReviewVideo.sizeBytes &&
        selectedReviewVideo.sizeBytes > MAX_REVIEW_VIDEO_BYTES
      ) {
        setReviewError(rev.videoSizeLimitError);
        return;
      }
    }
    try {
      setSubmittingReview(true);
      setReviewError(null);

      let finalMediaUrl = '';
      if (reviewType === 'video' && selectedReviewVideo) {
        if (uploadedReviewVideo?.localUri === selectedReviewVideo.uri && uploadedReviewVideo.s3Url) {
          finalMediaUrl = uploadedReviewVideo.s3Url;
        } else {
          setUploadingReviewVideo(true);
          const uploadRes = await uploadMediaFile(
            selectedReviewVideo.uri,
            selectedReviewVideo.mimeType,
            selectedReviewVideo.fileName,
            'product-reviews'
          );
          const s3Url = uploadRes?.data?.url || uploadRes?.url || '';
          if (!s3Url || s3Url.startsWith('file:') || s3Url.startsWith('content:')) {
            throw new Error(uploadRes?.message || 'Failed to upload review video to AWS S3.');
          }
          finalMediaUrl = s3Url;
          setUploadedReviewVideo({ localUri: selectedReviewVideo.uri, s3Url });
          setUploadingReviewVideo(false);
        }
      }

      const res = await addProductReviewApi(productId, {
        userId,
        userPhone: effectivePhoneForVerify || userPhone,
        userName: trimmedName,
        rating: reviewRating,
        type: reviewType,
        text: trimmedText,
        mediaUrl: finalMediaUrl,
      });
      if (res?.success && res?.data) {
        setProduct((prev) => ({
          ...prev,
          reviews: Array.isArray(res.data.reviews) ? res.data.reviews : prev.reviews,
          reviewCount: Number(res.data.reviewCount ?? prev.reviewCount ?? 0),
        }));
      }
      setReviewModalVisible(false);
      setReviewText('');
      setSelectedReviewVideo(null);
      setUploadedReviewVideo(null);
      setReviewRating(5);
    } catch (err: any) {
      setReviewError(err?.message || 'Unable to submit review');
    } finally {
      setUploadingReviewVideo(false);
      setSubmittingReview(false);
    }
  };

  const effectiveTrustCards =
    product.trustCards && product.trustCards.length > 0
      ? product.trustCards
      : storeSettings?.trustCards && storeSettings.trustCards.length > 0
      ? storeSettings.trustCards
      : [];

  const effectiveShippingInfo =
    product.shippingInfo || storeSettings?.defaultShippingInfo || '';
  const effectiveReturnWarranty =
    product.returnWarranty || storeSettings?.defaultReturnWarranty || '';
  const recommendedList = product.recommendedProducts || [];
  const reviewsList = product.reviews || [];
  const faqsList = product.faqs || [];
  const computedReviewRating =
    reviewsList.length > 0
      ? reviewsList.reduce((acc, r) => acc + (Number(r.rating) || 0), 0) / reviewsList.length
      : 0;
  const displayRating = Number(product.rating) > 0 ? Number(product.rating) : computedReviewRating;
  const displayReviewCount = product.reviewCount || reviewsList.length;
  const paymentLogos = storeSettings?.paymentPartnerLogos || [];
  const shippingLogos = storeSettings?.shippingPartnerLogos || [];

  const prettyCategory = String(product.category || 'Store')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <View style={styles.container} onLayout={onRootLayout}>
      {/* Sticky Top Header */}
      <View
        style={[
          styles.topBar,
          {
            paddingHorizontal: horizontalPadding,
            paddingVertical: scaleHeight(10),
          },
        ]}
      >
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={onBackPress}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color={colors.primary} />
        </TouchableOpacity>

        <Text
          numberOfLines={1}
          style={[styles.topBarTitle, { fontSize: scaleFont(16), marginHorizontal: scaleWidth(10) }]}
        >
          {product.title}
        </Text>

        <View style={styles.topRightRow}>
          {onToggleFavourite && productId ? (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => onToggleFavourite(productId)}
              style={[styles.iconCircle, { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) }]}
            >
              <Ionicons
                name={isFavourite ? 'heart' : 'heart-outline'}
                size={scaleFont(19)}
                color={isFavourite ? '#B91C1C' : '#3A2E2C'}
              />
            </TouchableOpacity>
          ) : null}

          {onOpenCart ? (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={onOpenCart}
              style={[
                styles.iconCircle,
                {
                  width: scaleWidth(36),
                  height: scaleWidth(36),
                  borderRadius: scaleWidth(18),
                  marginLeft: scaleWidth(8),
                },
              ]}
            >
              <Ionicons name="cart-outline" size={scaleFont(19)} color="#3A2E2C" />
              {cartCount > 0 && (
                <View style={styles.cartBadge}>
                  <Text style={styles.cartBadgeText}>{cartCount}</Text>
                </View>
              )}
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        onScroll={onScroll}
        scrollEventThrottle={16}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingBottom: scaleHeight(40) + effectiveKeyboardPadding,
        }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      >
        {isDetailLoading && !product.title ? (
          <ProductDetailsSkeleton />
        ) : (
          <>
        {/* 1. BREADCRUMB */}
        <View style={[styles.breadcrumbRow, { marginTop: scaleHeight(8), marginBottom: scaleHeight(10) }]}>
          <TouchableOpacity onPress={onNavigateHome} activeOpacity={0.7}>
            <Text style={[styles.breadcrumbLink, { fontSize: scaleFont(11.5) }]}>
              {rev.pdpHome}
            </Text>
          </TouchableOpacity>
          <Ionicons name="chevron-forward" size={scaleFont(11)} color="#8C7E7B" style={{ marginHorizontal: 4 }} />
          <TouchableOpacity
            onPress={() => onSelectCategory && onSelectCategory(product.category)}
            activeOpacity={0.7}
          >
            <Text style={[styles.breadcrumbLink, { fontSize: scaleFont(11.5) }]}>
              {prettyCategory}
            </Text>
          </TouchableOpacity>
          <Ionicons name="chevron-forward" size={scaleFont(11)} color="#8C7E7B" style={{ marginHorizontal: 4 }} />
          <TouchableOpacity
            onPress={() => scrollViewRef.current?.scrollTo({ y: 0, animated: true })}
            activeOpacity={0.7}
            style={{ flex: 1 }}
          >
            <Text numberOfLines={1} style={[styles.breadcrumbCurrent, { fontSize: scaleFont(11.5) }]}>
              {product.title}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 2. PRODUCT IMAGE SLIDER (Top after Breadcrumb) */}
        <View style={[styles.sectionBlock, { marginBottom: scaleHeight(14) }]}>
          <View style={[styles.sliderFrame, { borderRadius: scaleWidth(16), overflow: 'hidden' }]}>
            <View
              style={{ width: '100%' }}
              onLayout={(e) => {
                const w = Math.floor(e.nativeEvent.layout.width);
                if (w > 0 && w !== sliderInnerWidth) {
                  setSliderInnerWidth(w);
                }
              }}
            >
              {resolvedSliderSources.length === 0 ? (
                <View
                  style={{
                    width: slideWidth,
                    height: slideHeight,
                    backgroundColor: '#F3EEE6',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="image-outline" size={scaleFont(42)} color="#C2B5A7" />
                </View>
              ) : (
                <>
                  <ScrollView
                    ref={sliderRef}
                    horizontal
                    pagingEnabled
                    decelerationRate="fast"
                    showsHorizontalScrollIndicator={false}
                    onScrollBeginDrag={handleSliderScrollBeginDrag}
                    onMomentumScrollEnd={handleSliderScrollEnd}
                    contentContainerStyle={{ padding: 0 }}
                  >
                    {resolvedSliderSources.map((imgSource, idx) => (
                      <TouchableOpacity
                        key={`slide_${idx}`}
                        activeOpacity={0.94}
                        onPress={() => {
                          setZoomStartIndex(idx);
                          setZoomModalVisible(true);
                        }}
                        style={{ width: slideWidth, height: slideHeight }}
                      >
                        <Image
                          source={imgSource}
                          style={{
                            width: slideWidth,
                            height: slideHeight,
                            backgroundColor: '#F3EEE6',
                          }}
                          resizeMode="stretch"
                        />
                      </TouchableOpacity>
                    ))}
                  </ScrollView>

                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() => {
                      setZoomStartIndex(activeSlideIndex);
                      setZoomModalVisible(true);
                    }}
                    style={[
                      styles.sliderZoomBadge,
                      {
                        bottom: scaleHeight(10),
                        right: scaleWidth(10),
                        paddingHorizontal: scaleWidth(8),
                        paddingVertical: scaleHeight(4),
                        borderRadius: scaleWidth(12),
                      },
                    ]}
                  >
                    <Ionicons name="expand-outline" size={scaleFont(13)} color="#FFFFFF" />
                    {resolvedSliderSources.length > 1 ? (
                      <Text style={[styles.sliderZoomBadgeText, { fontSize: scaleFont(11), marginLeft: scaleWidth(4) }]}>
                        {activeSlideIndex + 1}/{resolvedSliderSources.length}
                      </Text>
                    ) : null}
                  </TouchableOpacity>
                </>
              )}
            </View>
          </View>
          {resolvedSliderSources.length > 1 && (
            <View style={[styles.dotsRow, { marginTop: scaleHeight(8) }]}>
              {resolvedSliderSources.map((_, idx) => (
                <View
                  key={`dot_${idx}`}
                  style={[
                    styles.dot,
                    {
                      width: activeSlideIndex === idx ? scaleWidth(18) : scaleWidth(7),
                      height: scaleWidth(7),
                      borderRadius: scaleWidth(4),
                      backgroundColor: activeSlideIndex === idx ? colors.primary : '#D6CBC3',
                    },
                  ]}
                />
              ))}
            </View>
          )}
        </View>

        {/* 3. TITLE */}
        <View style={{ marginBottom: scaleHeight(6) }}>
          {product.brand ? (
            <Text style={[styles.brandEyebrow, { fontSize: scaleFont(11), marginBottom: scaleHeight(2) }]}>
              {product.brand.toUpperCase()}
            </Text>
          ) : null}
          <Text style={[styles.productTitle, { fontSize: scaleFont(22), lineHeight: scaleFont(28) }]}>
            {product.title}
          </Text>
          {product.subtitle ? (
            <Text style={[styles.productSubtitle, { fontSize: scaleFont(13), marginTop: scaleHeight(3) }]}>
              {product.subtitle}
            </Text>
          ) : null}
        </View>

        {/* 3. PRICE (Dynamic per selected variant + MRP strikethrough) */}
        <View style={[styles.priceRow, { marginBottom: scaleHeight(14) }]}>
          <Text style={[styles.priceMain, { fontSize: scaleFont(23) }]}>
            ₹{Math.round(activePrice).toLocaleString('en-IN')}
          </Text>
          {activeMrp > activePrice && (
            <Text style={[styles.mrpText, { fontSize: scaleFont(13.5), marginLeft: scaleWidth(8) }]}>
              {rev.mrpLabel} ₹{Math.round(activeMrp).toLocaleString('en-IN')}
            </Text>
          )}
          {discountPct > 0 && (
            <View style={[styles.discountPill, { marginLeft: scaleWidth(8), paddingHorizontal: scaleWidth(8), paddingVertical: scaleHeight(2) }]}>
              <Text style={[styles.discountPillText, { fontSize: scaleFont(11) }]}>
                {discountPct}% {rev.offLabel}
              </Text>
            </View>
          )}
          {qty > 1 && (
            <Text style={[styles.qtyTotalHint, { fontSize: scaleFont(12), marginLeft: 'auto' }]}>
              × {qty} = ₹{Math.round(activePrice * qty).toLocaleString('en-IN')}
            </Text>
          )}
        </View>

        {/* 4. VARIANTS */}
        {product.variants && product.variants.length > 0 && (() => {
          const variantGap = scaleWidth(8);
          const effectiveWidth = variantsRowWidth > 0 ? variantsRowWidth : contentWidth;
          const variantColWidth = Math.floor((effectiveWidth - variantGap) / 2);
          return (
            <View
              style={[styles.sectionBlock, { marginBottom: scaleHeight(14) }]}
              onLayout={(e) => {
                const w = Math.floor(e.nativeEvent.layout.width);
                if (w > 0 && w !== variantsRowWidth) {
                  setVariantsRowWidth(w);
                }
              }}
            >
              <Text style={[styles.sectionLabel, { fontSize: scaleFont(13), marginBottom: scaleHeight(8) }]}>
                {rev.selectVariant}
              </Text>
              <View style={styles.variantsWrap}>
                {product.variants.map((v, idx) => {
                  const isSelected = selectedVariant?.id === v.id;
                  const disabled = v.inStock === false;
                  const isLeftCol = idx % 2 === 0;
                  return (
                    <TouchableOpacity
                      key={v.id}
                      activeOpacity={disabled ? 1 : 0.8}
                      disabled={disabled}
                      onPress={() => handleSelectVariant(v)}
                      style={[
                        styles.variantPill,
                        {
                          width: variantColWidth,
                          paddingHorizontal: scaleWidth(10),
                          paddingVertical: scaleHeight(8),
                          borderRadius: scaleWidth(10),
                          marginRight: isLeftCol ? variantGap : 0,
                          marginBottom: scaleHeight(8),
                        },
                        isSelected && styles.variantPillSelected,
                        disabled && styles.variantPillDisabled,
                      ]}
                    >
                      <Text
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.78}
                        ellipsizeMode="tail"
                        style={[
                          styles.variantText,
                          { fontSize: scaleFont(12) },
                          isSelected && styles.variantTextSelected,
                          disabled && styles.variantTextDisabled,
                        ]}
                      >
                        {v.label} • ₹{v.price}
                      </Text>
                      {v.weight || v.size ? (
                        <Text
                          numberOfLines={1}
                          adjustsFontSizeToFit
                          minimumFontScale={0.82}
                          ellipsizeMode="tail"
                          style={[styles.variantMeta, { fontSize: scaleFont(10.5) }]}
                        >
                          {[v.size, v.weight].filter(Boolean).join(' • ')}
                          {disabled ? ` • ${rev.outOfStockLabel}` : ''}
                        </Text>
                      ) : disabled ? (
                        <Text
                          numberOfLines={1}
                          style={[styles.variantMeta, { fontSize: scaleFont(10.5), color: '#DC2626' }]}
                        >
                          {rev.outOfStockLabel}
                        </Text>
                      ) : null}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          );
        })()}

        {/* 5. ADD-ON OFFERS */}
        {product.addOnOffers && product.addOnOffers.length > 0 && (
          <View style={[styles.sectionBlock, { marginBottom: scaleHeight(14) }]}>
            <Text style={[styles.sectionLabel, { fontSize: scaleFont(13), marginBottom: scaleHeight(8) }]}>
              {rev.addOnOffersTitle}
            </Text>
            {product.addOnOffers.map((offer) => {
              const checked = selectedAddOnIds.includes(offer.id);
              const imgSource = resolveStoreImage(offer.imageUrl, offer.title, product.category);
              return (
                <TouchableOpacity
                  key={offer.id}
                  activeOpacity={0.8}
                  onPress={() => toggleAddOn(offer.id)}
                  style={[
                    styles.addOnCard,
                    {
                      padding: scaleWidth(10),
                      borderRadius: scaleWidth(12),
                      marginBottom: scaleHeight(8),
                    },
                    checked && styles.addOnCardSelected,
                  ]}
                >
                  <Ionicons
                    name={checked ? 'checkbox' : 'square-outline'}
                    size={scaleFont(20)}
                    color={checked ? colors.primary : '#8C7E7B'}
                  />
                  <Image
                    source={imgSource}
                    style={{
                      width: scaleWidth(42),
                      height: scaleWidth(42),
                      borderRadius: scaleWidth(8),
                      marginLeft: scaleWidth(10),
                      backgroundColor: '#F3EEE6',
                    }}
                    resizeMode="stretch"
                  />
                  <View style={{ flex: 1, marginLeft: scaleWidth(10) }}>
                    <Text style={[styles.addOnTitle, { fontSize: scaleFont(13) }]}>{offer.title}</Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 2 }}>
                      {offer.isFree ? (
                        <View style={styles.freeBadge}>
                          <Text style={[styles.freeBadgeText, { fontSize: scaleFont(10) }]}>
                            {rev.freeLabel}
                          </Text>
                        </View>
                      ) : (
                        <Text style={[styles.addOnOfferPrice, { fontSize: scaleFont(12.5) }]}>
                          +₹{offer.offerPrice}
                        </Text>
                      )}
                      {offer.originalPrice > (offer.isFree ? 0 : offer.offerPrice) && (
                        <Text style={[styles.addOnMrp, { fontSize: scaleFont(11), marginLeft: scaleWidth(6) }]}>
                          ₹{offer.originalPrice}
                        </Text>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* 6. PIN CODE AVAILABILITY CHECK */}
        <View
          ref={pincodeCardRef}
          collapsable={false}
          style={[
            styles.cardBox,
            {
              padding: scaleWidth(12),
              borderRadius: scaleWidth(12),
              marginBottom: scaleHeight(14),
            },
          ]}
        >
          <Text style={[styles.sectionLabel, { fontSize: scaleFont(13), marginBottom: scaleHeight(8) }]}>
            {rev.checkPincodeTitle}
          </Text>
          <View style={styles.inlineInputRow}>
            <TextInput
              value={pincode}
              onChangeText={(txt) => {
                setPincode(txt.replace(/\D/g, '').slice(0, 6));
                setPincodeError(null);
              }}
              onFocus={() => keepElementAboveKeyboard(pincodeCardRef)}
              placeholder={rev.pincodePlaceholder}
              placeholderTextColor="#9CA3AF"
              keyboardType="number-pad"
              maxLength={6}
              style={[
                styles.textInputBox,
                {
                  height: scaleHeight(42),
                  paddingHorizontal: scaleWidth(12),
                  borderRadius: scaleWidth(10),
                  fontSize: scaleFont(13.5),
                },
              ]}
            />
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handleCheckPincode}
              disabled={pincodeLoading}
              style={[
                styles.inlineActionBtn,
                {
                  height: scaleHeight(42),
                  paddingHorizontal: scaleWidth(16),
                  borderRadius: scaleWidth(10),
                  marginLeft: scaleWidth(8),
                },
              ]}
            >
              {pincodeLoading ? (
                <ActivityIndicator size="small" color="#FFFFFF" />
              ) : (
                <Text style={[styles.inlineActionBtnText, { fontSize: scaleFont(13) }]}>
                  {rev.checkBtn}
                </Text>
              )}
            </TouchableOpacity>
          </View>
          {pincodeError ? (
            <Text style={[styles.errorText, { fontSize: scaleFont(12), marginTop: scaleHeight(6) }]}>
              {pincodeError}
            </Text>
          ) : null}
          {pincodeResult ? (
            <View
              style={[
                styles.pincodeBanner,
                {
                  marginTop: scaleHeight(8),
                  padding: scaleWidth(10),
                  borderRadius: scaleWidth(8),
                  backgroundColor: pincodeResult.serviceable ? '#ECFDF5' : '#FEF2F2',
                },
              ]}
            >
              <Ionicons
                name={pincodeResult.serviceable ? 'checkmark-circle' : 'close-circle'}
                size={scaleFont(16)}
                color={pincodeResult.serviceable ? '#16A34A' : '#DC2626'}
              />
              <View style={{ flex: 1, marginLeft: scaleWidth(8) }}>
                <Text
                  style={[
                    styles.pincodeStatusText,
                    {
                      fontSize: scaleFont(12.5),
                      color: pincodeResult.serviceable ? '#15803D' : '#B91C1C',
                    },
                  ]}
                >
                  {pincodeResult.serviceable ? rev.deliveryAvailable : rev.deliveryUnavailable}
                  {pincodeResult.zoneLabel ? ` (${pincodeResult.zoneLabel})` : ''}
                </Text>
                {pincodeResult.serviceable && pincodeResult.etaText ? (
                  <Text style={[styles.pincodeEtaText, { fontSize: scaleFont(11.5), marginTop: 2 }]}>
                    {rev.estimatedDelivery}: {pincodeResult.etaText}
                  </Text>
                ) : null}
              </View>
            </View>
          ) : null}
        </View>

        {/* 7. ADD TO CART (WITH QTY STEPPER) */}
        <View style={[styles.cartActionRow, { marginBottom: scaleHeight(10) }]}>
          <View
            style={[
              styles.qtyStepper,
              {
                height: scaleHeight(46),
                borderRadius: scaleWidth(12),
                paddingHorizontal: scaleWidth(6),
              },
            ]}
          >
            <TouchableOpacity
              onPress={() => setQty((q) => Math.max(1, q - 1))}
              style={[styles.qtyStepBtn, { width: scaleWidth(32), height: scaleWidth(32) }]}
              activeOpacity={0.7}
            >
              <Ionicons name="remove" size={scaleFont(16)} color={colors.primary} />
            </TouchableOpacity>
            <Text style={[styles.qtyCountText, { fontSize: scaleFont(15), minWidth: scaleWidth(28) }]}>
              {qty}
            </Text>
            <TouchableOpacity
              onPress={() => setQty((q) => q + 1)}
              style={[styles.qtyStepBtn, { width: scaleWidth(32), height: scaleWidth(32) }]}
              activeOpacity={0.7}
            >
              <Ionicons name="add" size={scaleFont(16)} color={colors.primary} />
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.85}
            disabled={!isAvailable}
            onPress={handleAddClick}
            style={[
              styles.addToCartBtn,
              {
                height: scaleHeight(46),
                borderRadius: scaleWidth(12),
                marginLeft: scaleWidth(10),
              },
              !isAvailable && styles.disabledBtn,
            ]}
          >
            <Ionicons
              name={addedToast ? 'checkmark-circle-outline' : 'cart-outline'}
              size={scaleFont(18)}
              color={colors.primary}
            />
            <Text style={[styles.addToCartText, { fontSize: scaleFont(14.5), marginLeft: scaleWidth(6) }]}>
              {!isAvailable ? rev.outOfStockLabel : addedToast ? rev.addedToCartLabel : rev.addToCartBtn}
            </Text>
          </TouchableOpacity>
        </View>

        {/* 8. BUY NOW */}
        <TouchableOpacity
          activeOpacity={0.88}
          disabled={!isAvailable}
          onPress={handleBuyNowClick}
          style={[
            styles.buyNowBtn,
            {
              height: scaleHeight(48),
              borderRadius: scaleWidth(12),
              marginBottom: scaleHeight(16),
            },
            !isAvailable && styles.disabledBtn,
          ]}
        >
          <Ionicons name="flash" size={scaleFont(17)} color="#FFFFFF" />
          <Text style={[styles.buyNowText, { fontSize: scaleFont(15.5), marginLeft: scaleWidth(6) }]}>
            {rev.buyNowBtn}
          </Text>
        </TouchableOpacity>

        {/* 9. AUTHENTICITY / TRUST CARDS */}
        {isDetailLoading && effectiveTrustCards.length === 0 ? (
          <ProductDetailsSectionsSkeleton />
        ) : null}
        {effectiveTrustCards.length > 0 && (
          <View style={[styles.sectionBlock, { marginBottom: scaleHeight(16) }]}>
            <Text style={[styles.sectionLabel, { fontSize: scaleFont(13.5), marginBottom: scaleHeight(8) }]}>
              {rev.authenticityTitle}
            </Text>
            <View style={styles.trustGrid}>
              {effectiveTrustCards.map((card) => (
                <View
                  key={card.id}
                  style={[
                    styles.trustCard,
                    {
                      width: '48.5%',
                      padding: scaleWidth(10),
                      borderRadius: scaleWidth(12),
                      marginBottom: scaleHeight(8),
                    },
                  ]}
                >
                  <View style={styles.trustIconCircle}>
                    <Ionicons
                      name={resolveSafeIcon(card.icon)}
                      size={scaleFont(17)}
                      color={colors.primary}
                    />
                  </View>
                  <Text style={[styles.trustTitle, { fontSize: scaleFont(12.5), marginTop: scaleHeight(6) }]}>
                    {card.title}
                  </Text>
                  {card.subtitle ? (
                    <Text style={[styles.trustSubtitle, { fontSize: scaleFont(11), marginTop: 2 }]}>
                      {card.subtitle}
                    </Text>
                  ) : null}
                </View>
              ))}
            </View>
          </View>
        )}

        {/* 10. PRODUCT DETAILS (Rich Text) */}
        {(product.productDetails || product.subtitle) ? (
          <View
            style={[
              styles.cardBox,
              { padding: scaleWidth(14), borderRadius: scaleWidth(14), marginBottom: scaleHeight(14) },
            ]}
          >
            <Text style={[styles.sectionHeading, { fontSize: scaleFont(16), marginBottom: scaleHeight(8) }]}>
              {rev.productDetailsTitle}
            </Text>
            <RichTextRenderer content={product.productDetails || product.subtitle || ''} />
          </View>
        ) : null}

        {/* 12. SHIPPING INFO */}
        {effectiveShippingInfo ? (
          <View
            style={[
              styles.cardBox,
              { padding: scaleWidth(14), borderRadius: scaleWidth(14), marginBottom: scaleHeight(14) },
            ]}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(6) }}>
              <Ionicons name="car-outline" size={scaleFont(18)} color={colors.primary} />
              <Text style={[styles.sectionHeading, { fontSize: scaleFont(15), marginLeft: scaleWidth(8) }]}>
                {rev.shippingInfoTitle}
              </Text>
            </View>
            <Text style={[styles.bodyText, { fontSize: scaleFont(13), lineHeight: scaleFont(19) }]}>
              {effectiveShippingInfo}
            </Text>
          </View>
        ) : null}

        {/* 13. RETURN / WARRANTY (ACCORDION) */}
        {effectiveReturnWarranty ? (
          <TouchableOpacity
            activeOpacity={0.85}
            onPress={() => setReturnExpanded((p) => !p)}
            style={[
              styles.cardBox,
              { padding: scaleWidth(14), borderRadius: scaleWidth(14), marginBottom: scaleHeight(14) },
            ]}
          >
            <View style={styles.accordionHeader}>
              <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                <Ionicons name="refresh-circle-outline" size={scaleFont(19)} color={colors.primary} />
                <Text style={[styles.sectionHeading, { fontSize: scaleFont(15), marginLeft: scaleWidth(8) }]}>
                  {rev.returnWarrantyTitle}
                </Text>
              </View>
              <Ionicons
                name={returnExpanded ? 'chevron-up' : 'chevron-down'}
                size={scaleFont(18)}
                color="#6D5E5A"
              />
            </View>
            {returnExpanded && (
              <Text
                style={[
                  styles.bodyText,
                  { fontSize: scaleFont(13), lineHeight: scaleFont(19), marginTop: scaleHeight(10) },
                ]}
              >
                {effectiveReturnWarranty}
              </Text>
            )}
          </TouchableOpacity>
        ) : null}

        {/* 14. COUPON CODE CHECK */}
        <CouponCodeBox
          contextType="store"
          items={couponLineItems}
          subtotal={couponSubtotal}
          shippingFee={couponSubtotal >= 499 ? 0 : 49}
          userId={userId}
          userPhone={userPhone}
          appliedCoupon={appliedCoupon}
          onApplyCoupon={(coupon) => {
            setAppliedCoupon(coupon);
            onApplyCouponGlobally?.(coupon);
          }}
          rev={rev}
          onInputFocus={keepElementAboveKeyboard}
          containerStyle={{ marginBottom: scaleHeight(16) }}
        />

        {/* 15. RECOMMENDED PRODUCTS */}
        {recommendedList.length > 0 && (
          <View style={[styles.sectionBlock, { marginBottom: scaleHeight(16) }]}>
            <Text style={[styles.sectionHeading, { fontSize: scaleFont(16), marginBottom: scaleHeight(10) }]}>
              {rev.recommendedProductsTitle}
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {recommendedList.map((rec) => {
                const recId = String(rec._id || rec.id || rec.title);
                return (
                  <TouchableOpacity
                    key={recId}
                    activeOpacity={0.85}
                    onPress={() => onSelectProduct(rec)}
                    style={[
                      styles.recCard,
                      {
                        width: scaleWidth(145),
                        borderRadius: scaleWidth(12),
                        marginRight: scaleWidth(10),
                        padding: scaleWidth(8),
                      },
                    ]}
                  >
                    <Image
                      source={resolveStoreImage(rec.imageUrl, rec.title, rec.category)}
                      style={{
                        width: '100%',
                        height: scaleHeight(96),
                        borderRadius: scaleWidth(8),
                        backgroundColor: '#F3EEE6',
                      }}
                      resizeMode="stretch"
                    />
                    <Text
                      numberOfLines={2}
                      style={[styles.recTitle, { fontSize: scaleFont(12.5), marginTop: scaleHeight(6) }]}
                    >
                      {rec.title}
                    </Text>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: 4 }}>
                      <Text style={[styles.recPrice, { fontSize: scaleFont(13.5) }]}>₹{rec.price}</Text>
                      {rec.originalPrice && rec.originalPrice > rec.price ? (
                        <Text style={[styles.addOnMrp, { fontSize: scaleFont(11), marginLeft: 5 }]}>
                          ₹{rec.originalPrice}
                        </Text>
                      ) : null}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        )}

        {/* 16. REVIEWS (TEXT OR VIDEO) */}
        <View style={[styles.sectionBlock, { marginBottom: scaleHeight(16) }]}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: scaleHeight(10) }}>
            <Text style={[styles.sectionHeading, { fontSize: scaleFont(16) }]}>
              {rev.reviewsTitle}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(8) }}>
              {(displayRating > 0 || displayReviewCount > 0) && (
                <View style={styles.ratingSummaryPill}>
                  <Ionicons name="star" size={scaleFont(13)} color="#D99426" />
                  <Text style={[styles.ratingSummaryText, { fontSize: scaleFont(12), marginLeft: 4 }]}>
                    {displayRating.toFixed(1)} ({displayReviewCount})
                  </Text>
                </View>
              )}
              {productId && canReview ? (
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => {
                    setReviewError(null);
                    setReviewModalVisible(true);
                  }}
                  style={styles.writeReviewPill}
                >
                  <Ionicons name="create-outline" size={scaleFont(13)} color={colors.primary} />
                  <Text style={[styles.writeReviewPillText, { fontSize: scaleFont(11.5), marginLeft: 4 }]}>
                    {rev.writeReviewBtn}
                  </Text>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>

          {!canReview && productId ? (
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: '#FAF5EA',
                borderWidth: 1,
                borderColor: '#E8DCB8',
                borderRadius: scaleWidth(10),
                paddingHorizontal: scaleWidth(10),
                paddingVertical: scaleHeight(7),
                marginBottom: scaleHeight(10),
              }}
            >
              <Ionicons name="shield-checkmark-outline" size={scaleFont(14)} color="#9A6B16" />
              <Text
                style={{
                  fontSize: scaleFont(11.5),
                  color: '#6A4E1A',
                  marginLeft: scaleWidth(6),
                  flex: 1,
                  fontFamily: typography.sansMedium,
                }}
              >
                {rev.verifiedBuyerReviewNotice}
              </Text>
            </View>
          ) : null}

          {reviewsList.length === 0 ? (
            <View style={[styles.cardBox, { padding: scaleWidth(14), borderRadius: scaleWidth(12) }]}>
              <Text style={[styles.mutedText, { fontSize: scaleFont(12.5) }]}>
                {rev.noReviewsYet}
              </Text>
            </View>
          ) : (
            reviewsList.map((r) => (
              <View
                key={r.id}
                style={[
                  styles.cardBox,
                  { padding: scaleWidth(12), borderRadius: scaleWidth(12), marginBottom: scaleHeight(8) },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={[styles.reviewerName, { fontSize: scaleFont(13) }]}>{r.userName}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                    {Array.from({ length: 5 }).map((_, i) => (
                      <Ionicons
                        key={i}
                        name={i < (r.rating || 5) ? 'star' : 'star-outline'}
                        size={scaleFont(12)}
                        color="#D99426"
                      />
                    ))}
                  </View>
                </View>

                {r.text ? (
                  <Text style={[styles.bodyText, { fontSize: scaleFont(12.5), marginTop: scaleHeight(6) }]}>
                    {r.text}
                  </Text>
                ) : null}

                {r.type === 'video' && r.mediaUrl ? (
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={() =>
                      setActiveVideo({
                        uri: resolveServerMediaUrl(getS3ImageUrl(r.mediaUrl || '')),
                        title: `${r.userName} • ${rev.videoReviewLabel}`,
                      })
                    }
                    style={[
                      styles.videoReviewBtn,
                      {
                        marginTop: scaleHeight(8),
                        paddingHorizontal: scaleWidth(12),
                        paddingVertical: scaleHeight(8),
                        borderRadius: scaleWidth(10),
                      },
                    ]}
                  >
                    <Ionicons name="play-circle" size={scaleFont(20)} color={colors.primary} />
                    <Text style={[styles.videoReviewText, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(6) }]}>
                      {rev.videoReviewLabel}
                    </Text>
                  </TouchableOpacity>
                ) : null}
              </View>
            ))
          )}
        </View>

        {/* 17. FAQS (ACCORDION) */}
        {faqsList.length > 0 && (
          <View style={[styles.sectionBlock, { marginBottom: scaleHeight(16) }]}>
            <Text style={[styles.sectionHeading, { fontSize: scaleFont(16), marginBottom: scaleHeight(10) }]}>
              {rev.faqsTitle}
            </Text>
            {faqsList.map((faq) => {
              const isOpen = Boolean(openFaqIds[faq.id]);
              return (
                <TouchableOpacity
                  key={faq.id}
                  activeOpacity={0.85}
                  onPress={() => setOpenFaqIds((prev) => ({ ...prev, [faq.id]: !isOpen }))}
                  style={[
                    styles.cardBox,
                    { padding: scaleWidth(12), borderRadius: scaleWidth(12), marginBottom: scaleHeight(8) },
                  ]}
                >
                  <View style={styles.accordionHeader}>
                    <Text style={[styles.faqQuestion, { fontSize: scaleFont(13.5), flex: 1, marginRight: 8 }]}>
                      {faq.question}
                    </Text>
                    <Ionicons
                      name={isOpen ? 'chevron-up' : 'chevron-down'}
                      size={scaleFont(17)}
                      color="#6D5E5A"
                    />
                  </View>
                  {isOpen && (
                    <Text
                      style={[
                        styles.bodyText,
                        { fontSize: scaleFont(12.5), lineHeight: scaleFont(18), marginTop: scaleHeight(8) },
                      ]}
                    >
                      {faq.answer}
                    </Text>
                  )}
                </TouchableOpacity>
              );
            })}
          </View>
        )}

        {/* 18. PAYMENT PARTNER LOGOS */}
        {paymentLogos.length > 0 && (
          <View style={[styles.sectionBlock, { marginBottom: scaleHeight(14) }]}>
            <Text style={[styles.partnerTitle, { fontSize: scaleFont(12), marginBottom: scaleHeight(8) }]}>
              {rev.paymentPartnersTitle}
            </Text>
            <View style={styles.partnersWrap}>
              {paymentLogos.map((partner) => {
                const resolvedLogo = resolveServerMediaUrl(partner.logoUrl);
                const visual = getPartnerBadgeVisual(partner.name || '', 'payment');
                return (
                  <View
                    key={partner.id}
                    style={[
                      styles.partnerBadge,
                      {
                        paddingHorizontal: scaleWidth(10),
                        paddingVertical: scaleHeight(6),
                        borderRadius: scaleWidth(8),
                        marginRight: scaleWidth(8),
                        marginBottom: scaleHeight(6),
                      },
                    ]}
                  >
                    {resolvedLogo ? (
                      <Image
                        source={{ uri: resolvedLogo }}
                        style={{
                          width: scaleWidth(22),
                          height: scaleWidth(16),
                          resizeMode: 'contain',
                          marginRight: scaleWidth(5),
                        }}
                      />
                    ) : (
                      <View
                        style={{
                          width: scaleWidth(20),
                          height: scaleWidth(20),
                          borderRadius: scaleWidth(5),
                          backgroundColor: visual.bg,
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: scaleWidth(6),
                        }}
                      >
                        <Ionicons name={visual.icon} size={scaleFont(12)} color={visual.fg} />
                      </View>
                    )}
                    <Text style={[styles.partnerName, { fontSize: scaleFont(11.5) }]}>
                      {partner.name}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}

        {/* 19. SHIPPING PARTNER LOGOS */}
        {shippingLogos.length > 0 && (
          <View style={[styles.sectionBlock, { marginBottom: scaleHeight(12) }]}>
            <Text style={[styles.partnerTitle, { fontSize: scaleFont(12), marginBottom: scaleHeight(8) }]}>
              {rev.shippingPartnersTitle}
            </Text>
            <View style={styles.partnersWrap}>
              {shippingLogos.map((partner) => {
                const resolvedLogo = resolveServerMediaUrl(partner.logoUrl);
                const visual = getPartnerBadgeVisual(partner.name || '', 'shipping');
                return (
                  <View
                    key={partner.id}
                    style={[
                      styles.partnerBadge,
                      {
                        paddingHorizontal: scaleWidth(10),
                        paddingVertical: scaleHeight(6),
                        borderRadius: scaleWidth(8),
                        marginRight: scaleWidth(8),
                        marginBottom: scaleHeight(6),
                      },
                    ]}
                  >
                    {resolvedLogo ? (
                      <Image
                        source={{ uri: resolvedLogo }}
                        style={{
                          width: scaleWidth(22),
                          height: scaleWidth(16),
                          resizeMode: 'contain',
                          marginRight: scaleWidth(5),
                        }}
                      />
                    ) : (
                      <View
                        style={{
                          width: scaleWidth(20),
                          height: scaleWidth(20),
                          borderRadius: scaleWidth(5),
                          backgroundColor: visual.bg,
                          alignItems: 'center',
                          justifyContent: 'center',
                          marginRight: scaleWidth(6),
                        }}
                      >
                        <Ionicons name={visual.icon} size={scaleFont(12)} color={visual.fg} />
                      </View>
                    )}
                    <Text style={[styles.partnerName, { fontSize: scaleFont(11.5) }]}>
                      {partner.name}
                    </Text>
                  </View>
                );
              })}
            </View>
          </View>
        )}
          </>
        )}
      </ScrollView>

      <VideoPlayerModal
        visible={Boolean(activeVideo)}
        uri={activeVideo?.uri || ''}
        title={activeVideo?.title}
        currentLanguage={currentLanguage}
        onClose={() => setActiveVideo(null)}
      />

      <FullScreenImageZoomModal
        visible={zoomModalVisible}
        images={resolvedSliderSources}
        initialIndex={zoomStartIndex}
        title={product.title}
        subtitle={product.subtitle}
        hintText={rev.pinchToZoomHint}
        onClose={() => setZoomModalVisible(false)}
      />

      {/* Write a Review Modal */}
      <KeyboardAwareModal
        visible={reviewModalVisible}
        variant="sheet"
        onRequestClose={() => !submittingReview && setReviewModalVisible(false)}
      >
        <View
          style={[
            styles.reviewModalCard,
            {
              borderTopLeftRadius: scaleWidth(20),
              borderTopRightRadius: scaleWidth(20),
              paddingHorizontal: horizontalPadding,
              paddingTop: scaleHeight(16),
              paddingBottom: Platform.OS === 'ios' ? scaleHeight(24) : scaleHeight(18),
            },
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: scaleHeight(12) }}>
            <Text style={[styles.sectionHeading, { fontSize: scaleFont(17) }]}>
              {rev.submitReviewTitle}
            </Text>
            <TouchableOpacity onPress={() => !submittingReview && setReviewModalVisible(false)} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
              <Ionicons name="close" size={scaleFont(22)} color="#3A2E2C" />
            </TouchableOpacity>
          </View>

          <Text style={[styles.sectionLabel, { fontSize: scaleFont(12), marginBottom: scaleHeight(6) }]}>
            {rev.ratingLabel}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: scaleHeight(12), gap: scaleWidth(8) }}>
            {[1, 2, 3, 4, 5].map((star) => (
              <TouchableOpacity key={star} onPress={() => setReviewRating(star)} activeOpacity={0.7}>
                <Ionicons
                  name={star <= reviewRating ? 'star' : 'star-outline'}
                  size={scaleFont(26)}
                  color="#D99426"
                />
              </TouchableOpacity>
            ))}
          </View>

          <View style={{ flexDirection: 'row', gap: scaleWidth(8), marginBottom: scaleHeight(12) }}>
            <TouchableOpacity
              onPress={() => setReviewType('text')}
              style={[styles.reviewTypeChip, reviewType === 'text' && styles.reviewTypeChipActive]}
            >
              <Text style={[styles.reviewTypeChipText, reviewType === 'text' && styles.reviewTypeChipTextActive]}>
                {rev.reviewTypeText}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setReviewType('video')}
              style={[styles.reviewTypeChip, reviewType === 'video' && styles.reviewTypeChipActive]}
            >
              <Text style={[styles.reviewTypeChipText, reviewType === 'video' && styles.reviewTypeChipTextActive]}>
                {rev.reviewTypeVideo}
              </Text>
            </TouchableOpacity>
          </View>

          <TextInput
            value={reviewName}
            onChangeText={setReviewName}
            placeholder={rev.yourNameLabel}
            placeholderTextColor="#9CA3AF"
            style={[styles.textInputBox, { flex: 0, height: scaleHeight(42), borderRadius: scaleWidth(10), paddingHorizontal: scaleWidth(12), marginBottom: scaleHeight(10), fontSize: scaleFont(13) }]}
          />

          {reviewType === 'video' ? (
            selectedReviewVideo ? (
              <View
                style={[
                  styles.videoUploadSelectedCard,
                  {
                    borderRadius: scaleWidth(12),
                    padding: scaleWidth(12),
                    marginBottom: scaleHeight(10),
                  },
                ]}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={() =>
                      setActiveVideo({
                        uri: uploadedReviewVideo?.s3Url || selectedReviewVideo.uri,
                        title: selectedReviewVideo.fileName,
                      })
                    }
                    style={[
                      styles.videoUploadIconBox,
                      { width: scaleWidth(38), height: scaleWidth(38), borderRadius: scaleWidth(10) },
                    ]}
                  >
                    <Ionicons name="play-circle" size={scaleFont(22)} color={colors.primary} />
                  </TouchableOpacity>
                  <View style={{ flex: 1, marginLeft: scaleWidth(10), marginRight: scaleWidth(8) }}>
                    <Text
                      numberOfLines={1}
                      style={{
                        fontFamily: typography.sansSemiBold,
                        fontSize: scaleFont(12.5),
                        color: '#221816',
                      }}
                    >
                      {selectedReviewVideo.fileName}
                    </Text>
                    <Text
                      style={{
                        fontFamily: typography.sansRegular,
                        fontSize: scaleFont(11),
                        color: '#6A5D5A',
                        marginTop: scaleHeight(2),
                      }}
                    >
                      {selectedReviewVideo.sizeBytes
                        ? `${(selectedReviewVideo.sizeBytes / (1024 * 1024)).toFixed(1)} MB / 60 MB`
                        : rev.uploadVideoLimitHint}
                    </Text>
                  </View>
                </View>

                <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(8) }}>
                  <TouchableOpacity
                    disabled={submittingReview}
                    onPress={handlePickReviewVideo}
                    style={[
                      styles.videoChangeBtn,
                      {
                        paddingHorizontal: scaleWidth(10),
                        paddingVertical: scaleHeight(6),
                        borderRadius: scaleWidth(8),
                      },
                    ]}
                  >
                    <Text
                      style={{
                        fontFamily: typography.sansSemiBold,
                        fontSize: scaleFont(11.5),
                        color: colors.primary,
                      }}
                    >
                      {rev.changeVideoLabel}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    disabled={submittingReview}
                    onPress={() => {
                      setSelectedReviewVideo(null);
                      setUploadedReviewVideo(null);
                    }}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <Ionicons name="close-circle" size={scaleFont(20)} color="#9CA3AF" />
                  </TouchableOpacity>
                </View>
              </View>
            ) : (
              <TouchableOpacity
                activeOpacity={0.82}
                disabled={submittingReview}
                onPress={handlePickReviewVideo}
                style={[
                  styles.videoUploadDropBox,
                  {
                    borderRadius: scaleWidth(12),
                    paddingVertical: scaleHeight(14),
                    paddingHorizontal: scaleWidth(14),
                    marginBottom: scaleHeight(10),
                  },
                ]}
              >
                <Ionicons name="cloud-upload-outline" size={scaleFont(24)} color={colors.primary} />
                <Text
                  style={{
                    fontFamily: typography.sansBold,
                    fontSize: scaleFont(13),
                    color: colors.primary,
                    marginTop: scaleHeight(4),
                  }}
                >
                  {rev.uploadReviewVideoLabel}
                </Text>
                <Text
                  style={{
                    fontFamily: typography.sansRegular,
                    fontSize: scaleFont(11),
                    color: '#6A5D5A',
                    marginTop: scaleHeight(2),
                  }}
                >
                  {rev.uploadVideoLimitHint}
                </Text>
              </TouchableOpacity>
            )
          ) : null}

          <TextInput
            value={reviewText}
            onChangeText={setReviewText}
            placeholder={rev.reviewCommentPlaceholder}
            placeholderTextColor="#9CA3AF"
            multiline
            numberOfLines={3}
            textAlignVertical="top"
            style={[
              styles.textInputBox,
              {
                flex: 0,
                height: scaleHeight(86),
                borderRadius: scaleWidth(10),
                paddingHorizontal: scaleWidth(12),
                paddingVertical: scaleHeight(10),
                marginBottom: scaleHeight(10),
                fontSize: scaleFont(13),
              },
            ]}
          />

          {reviewError ? (
            <Text style={[styles.errorText, { fontSize: scaleFont(12), marginBottom: scaleHeight(8) }]}>
              {reviewError}
            </Text>
          ) : null}

          <TouchableOpacity
            activeOpacity={0.88}
            disabled={submittingReview}
            onPress={handleSubmitReview}
            style={[styles.buyNowBtn, { height: scaleHeight(46), borderRadius: scaleWidth(12) }]}
          >
            {submittingReview ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: scaleWidth(8) }}>
                <ActivityIndicator size="small" color="#FFFFFF" />
                {uploadingReviewVideo ? (
                  <Text style={[styles.buyNowText, { fontSize: scaleFont(13) }]}>
                    {rev.uploadingVideoLabel}
                  </Text>
                ) : null}
              </View>
            ) : (
              <Text style={[styles.buyNowText, { fontSize: scaleFont(14.5) }]}>{rev.submitReviewBtn}</Text>
            )}
          </TouchableOpacity>
        </View>
      </KeyboardAwareModal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FCFAF7',
    borderBottomWidth: 1,
    borderBottomColor: '#EFE6DC',
  },
  topBarTitle: {
    flex: 1,
    fontFamily: typography.serifBold,
    color: '#2A1D1B',
  },
  topRightRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  backBtn: {
    padding: 4,
    justifyContent: 'center',
    alignItems: 'center',
  },
  iconCircle: {
    backgroundColor: '#F5EFE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cartBadge: {
    position: 'absolute',
    top: -3,
    right: -3,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  cartBadgeText: {
    color: '#FFFFFF',
    fontSize: 9.5,
    fontFamily: typography.sansBold,
  },
  breadcrumbRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  breadcrumbLink: {
    color: colors.primary,
    fontFamily: typography.sansSemiBold,
  },
  breadcrumbCurrent: {
    color: '#786B68',
    fontFamily: typography.sansRegular,
  },
  brandEyebrow: {
    color: '#9A6B16',
    fontFamily: typography.sansBold,
    letterSpacing: 0.7,
  },
  productTitle: {
    color: '#221816',
    fontFamily: typography.serifBold,
  },
  productSubtitle: {
    color: '#6A5D5A',
    fontFamily: typography.sansRegular,
  },
  priceRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
  },
  priceMain: {
    color: colors.primary,
    fontFamily: typography.sansBold,
  },
  mrpText: {
    color: '#8C827E',
    fontFamily: typography.sansRegular,
    textDecorationLine: 'line-through',
  },
  discountPill: {
    backgroundColor: '#ECFDF5',
    borderRadius: 99,
  },
  discountPillText: {
    color: '#15803D',
    fontFamily: typography.sansBold,
  },
  qtyTotalHint: {
    color: '#5C4F4C',
    fontFamily: typography.sansSemiBold,
  },
  sectionBlock: {},
  sectionLabel: {
    color: '#2C211F',
    fontFamily: typography.sansBold,
  },
  sectionHeading: {
    color: '#221816',
    fontFamily: typography.serifBold,
  },
  variantsWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  variantPill: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DDD3',
    justifyContent: 'center',
  },
  variantPillSelected: {
    backgroundColor: '#FDF3EC',
    borderColor: colors.primary,
    borderWidth: 1.5,
  },
  variantPillDisabled: {
    opacity: 0.5,
    backgroundColor: '#F3F4F6',
  },
  variantText: {
    color: '#2C211F',
    fontFamily: typography.sansSemiBold,
  },
  variantTextSelected: {
    color: colors.primary,
  },
  variantTextDisabled: {
    color: '#6B7280',
  },
  variantMeta: {
    color: '#786B68',
    fontFamily: typography.sansRegular,
    marginTop: 2,
  },
  addOnCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8DFD5',
  },
  addOnCardSelected: {
    borderColor: colors.primary,
    backgroundColor: '#FDF6F0',
  },
  addOnTitle: {
    color: '#221816',
    fontFamily: typography.sansSemiBold,
  },
  addOnOfferPrice: {
    color: colors.primary,
    fontFamily: typography.sansBold,
  },
  addOnMrp: {
    color: '#9CA3AF',
    fontFamily: typography.sansRegular,
    textDecorationLine: 'line-through',
  },
  freeBadge: {
    backgroundColor: '#16A34A',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  freeBadgeText: {
    color: '#FFFFFF',
    fontFamily: typography.sansBold,
  },
  cardBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBE2D8',
  },
  inlineInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  textInputBox: {
    flex: 1,
    backgroundColor: '#FAF7F2',
    borderWidth: 1,
    borderColor: '#DFD6CC',
    color: '#221816',
    fontFamily: typography.sansMedium,
  },
  inlineActionBtn: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  inlineActionBtnText: {
    color: '#FFFFFF',
    fontFamily: typography.sansBold,
  },
  errorText: {
    color: '#DC2626',
    fontFamily: typography.sansMedium,
  },
  pincodeBanner: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  pincodeStatusText: {
    fontFamily: typography.sansSemiBold,
  },
  pincodeEtaText: {
    color: '#374151',
    fontFamily: typography.sansRegular,
  },
  cartActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  qtyStepper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#DFD6CC',
  },
  qtyStepBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  qtyCountText: {
    textAlign: 'center',
    color: '#221816',
    fontFamily: typography.sansBold,
  },
  addToCartBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFF5EF',
    borderWidth: 1.5,
    borderColor: colors.primary,
  },
  addToCartText: {
    color: colors.primary,
    fontFamily: typography.sansBold,
  },
  buyNowBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.primary,
  },
  buyNowText: {
    color: '#FFFFFF',
    fontFamily: typography.sansBold,
  },
  disabledBtn: {
    opacity: 0.5,
  },
  trustGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  trustCard: {
    backgroundColor: '#FFF9F0',
    borderWidth: 1,
    borderColor: '#EFE0C9',
  },
  trustIconCircle: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FCEEE6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  trustTitle: {
    color: '#2C211F',
    fontFamily: typography.sansBold,
  },
  trustSubtitle: {
    color: '#6A5D5A',
    fontFamily: typography.sansRegular,
  },
  sliderFrame: {
    width: '100%',
    borderWidth: 1,
    borderColor: '#EBE2D8',
    backgroundColor: '#F6F1EA',
  },
  sliderZoomBadge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(20, 14, 12, 0.72)',
  },
  sliderZoomBadgeText: {
    color: '#FFFFFF',
    fontFamily: typography.sansBold,
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  dot: {},
  bodyText: {
    color: '#463B38',
    fontFamily: typography.sansRegular,
  },
  accordionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  appliedCouponBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
  },
  appliedCouponCode: {
    color: '#065F46',
    fontFamily: typography.sansBold,
  },
  appliedCouponBenefit: {
    color: '#047857',
    fontFamily: typography.sansSemiBold,
  },
  removeCouponText: {
    color: '#B91C1C',
    fontFamily: typography.sansBold,
    paddingHorizontal: 8,
  },
  recCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EBE2D8',
  },
  recTitle: {
    color: '#221816',
    fontFamily: typography.sansSemiBold,
  },
  recPrice: {
    color: colors.primary,
    fontFamily: typography.sansBold,
  },
  ratingSummaryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF8EB',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#F3DFB6',
  },
  ratingSummaryText: {
    color: '#5C4516',
    fontFamily: typography.sansBold,
  },
  mutedText: {
    color: '#786B68',
    fontFamily: typography.sansRegular,
  },
  reviewerName: {
    color: '#221816',
    fontFamily: typography.sansBold,
  },
  videoReviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FDF3EC',
    borderWidth: 1,
    borderColor: '#F1D4C3',
  },
  videoReviewText: {
    color: colors.primary,
    fontFamily: typography.sansSemiBold,
  },
  faqQuestion: {
    color: '#221816',
    fontFamily: typography.sansSemiBold,
  },
  partnerTitle: {
    color: '#6A5D5A',
    fontFamily: typography.sansBold,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
  },
  partnersWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  partnerBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DDD3',
  },
  partnerName: {
    color: '#3A2E2C',
    fontFamily: typography.sansSemiBold,
  },
  writeReviewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#F3D4D6',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 99,
  },
  writeReviewPillText: {
    color: colors.primary,
    fontFamily: typography.sansBold,
  },
  reviewModalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'flex-end',
  },
  reviewModalCard: {
    backgroundColor: '#FFFFFF',
  },
  reviewTypeChip: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 99,
    borderWidth: 1,
    borderColor: '#E5DDD3',
    backgroundColor: '#FFFFFF',
  },
  reviewTypeChipActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  reviewTypeChipText: {
    fontFamily: typography.sansSemiBold,
    color: '#463B38',
    fontSize: 12,
  },
  reviewTypeChipTextActive: {
    color: '#FFFFFF',
  },
  videoUploadDropBox: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFBF5',
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: '#D99426',
  },
  videoUploadSelectedCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFBF5',
    borderWidth: 1,
    borderColor: '#E5DDD3',
  },
  videoUploadIconBox: {
    backgroundColor: '#FFF0F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoChangeBtn: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E5DDD3',
  },
});
