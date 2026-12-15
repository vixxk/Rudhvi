export interface ProductVariant {
  id: string;
  label: string;
  size?: string;
  weight?: string;
  price: number;
  originalPrice?: number;
  sku?: string;
  stockCount?: number;
  inStock: boolean;
  imageUrl?: string;
}

export interface ProductAddOnOffer {
  id: string;
  productId?: string;
  title: string;
  imageUrl?: string;
  originalPrice: number;
  offerPrice: number;
  isFree: boolean;
}

export interface ProductReview {
  id: string;
  userId?: string;
  userName: string;
  rating: number;
  type: 'text' | 'video';
  text?: string;
  mediaUrl?: string;
  createdAt?: string;
}

export interface ProductFaq {
  id: string;
  question: string;
  answer: string;
}

export interface TrustCardItem {
  id: string;
  icon: string;
  title: string;
  subtitle?: string;
}

export interface PartnerLogoItem {
  id: string;
  name: string;
  logoUrl: string;
}

export interface StoreSettingsData {
  key?: string;
  trustCards: TrustCardItem[];
  paymentPartnerLogos: PartnerLogoItem[];
  shippingPartnerLogos: PartnerLogoItem[];
  defaultShippingInfo: string;
  defaultReturnWarranty: string;
  defaultPanIndiaServiceable?: boolean;
  defaultEtaText?: string;
}

export interface PincodeCheckResult {
  pincode: string;
  serviceable: boolean;
  etaDays?: number;
  etaText?: string;
  zoneLabel?: string;
}

export interface CouponValidationResult {
  valid: boolean;
  code: string;
  discountType?: string;
  discountAmount: number;
  freeShipping: boolean;
  freeItems: Array<{
    productId: string;
    title: string;
    imageUrl?: string;
    quantity: number;
  }>;
  eligibleSubtotal: number;
  reasonCode?: string;
  reasonMessage?: string;
  couponSummary?: {
    id: string;
    code: string;
    discountType: string;
    discountValue: number;
    appliesTo: string;
  };
}

export interface StoreCategoryItem {
  _id?: string;
  name: string;
  slug: string;
  imageUrl?: string;
  storeType?: 'puja_samagri' | 'spiritual_store' | 'both';
  sortOrder?: number;
  active?: boolean;
  showInApp?: boolean;
  productCount?: number;
}

export interface Product {
  _id?: string;
  id?: string;
  title: string;
  subtitle: string;
  brand?: string;
  category: string;
  storeType?: 'puja_samagri' | 'spiritual_store';
  sku?: string;
  canReview?: boolean;
  hasPurchased?: boolean;
  price: number;
  originalPrice?: number;
  discountPercentage?: number;
  inStock: boolean;
  stockCount?: number;
  badge?: string; // 'Popular' | '10% OFF'
  rating: number;
  reviewCount: number;
  imageUrl?: any; // require(...) or uri string
  images?: string[];
  productDetails?: string;
  variants?: ProductVariant[];
  addOnOffers?: ProductAddOnOffer[];
  shippingInfo?: string;
  returnWarranty?: string;
  recommendedProductIds?: string[];
  recommendedProducts?: Product[];
  reviews?: ProductReview[];
  faqs?: ProductFaq[];
  trustCards?: TrustCardItem[];
  storeSettings?: StoreSettingsData;
  isBestSeller?: boolean;
  isRitualEssential?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
  variantId?: string;
  variantLabel?: string;
  isAddOn?: boolean;
}
