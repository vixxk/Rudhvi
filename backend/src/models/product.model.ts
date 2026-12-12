import mongoose, { Schema, Document } from 'mongoose';

export interface IProductVariant {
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

export interface IProductAddOnOffer {
  id: string;
  productId?: string;
  title: string;
  imageUrl?: string;
  originalPrice: number;
  offerPrice: number;
  isFree: boolean;
}

export interface IProductReview {
  id: string;
  userId?: string;
  userName: string;
  rating: number;
  type: 'text' | 'video';
  text?: string;
  mediaUrl?: string;
  createdAt: Date;
}

export interface IProductFaq {
  id: string;
  question: string;
  answer: string;
}

export interface ITrustCardItem {
  id: string;
  icon: string;
  title: string;
  subtitle?: string;
}

export interface IProduct extends Document {
  title: string;
  subtitle: string;
  brand?: string;
  category: string;
  storeType?: 'puja_samagri' | 'spiritual_store';
  sku?: string;
  price: number;
  originalPrice?: number;
  discountPercentage?: number;
  inStock: boolean;
  stockCount: number;
  badge?: string;
  rating: number;
  reviewCount: number;
  imageUrl: string;
  images: string[];
  productDetails?: string;
  variants: IProductVariant[];
  addOnOffers: IProductAddOnOffer[];
  shippingInfo?: string;
  returnWarranty?: string;
  recommendedProductIds: string[];
  reviews: IProductReview[];
  faqs: IProductFaq[];
  trustCards: ITrustCardItem[];
  isBestSeller: boolean;
  isRitualEssential: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const variantSchema = new Schema<IProductVariant>(
  {
    id: { type: String, required: true },
    label: { type: String, required: true },
    size: { type: String, default: '' },
    weight: { type: String, default: '' },
    price: { type: Number, required: true },
    originalPrice: { type: Number, default: 0 },
    sku: { type: String, default: '' },
    stockCount: { type: Number, default: 25 },
    inStock: { type: Boolean, default: true },
    imageUrl: { type: String, default: '' },
  },
  { _id: false }
);

const addOnOfferSchema = new Schema<IProductAddOnOffer>(
  {
    id: { type: String, required: true },
    productId: { type: String, default: '' },
    title: { type: String, required: true },
    imageUrl: { type: String, default: '' },
    originalPrice: { type: Number, default: 0 },
    offerPrice: { type: Number, default: 0 },
    isFree: { type: Boolean, default: false },
  },
  { _id: false }
);

const reviewSchema = new Schema<IProductReview>(
  {
    id: { type: String, required: true },
    userId: { type: String, default: '' },
    userName: { type: String, required: true },
    rating: { type: Number, default: 5, min: 1, max: 5 },
    type: { type: String, enum: ['text', 'video'], default: 'text' },
    text: { type: String, default: '' },
    mediaUrl: { type: String, default: '' },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const faqSchema = new Schema<IProductFaq>(
  {
    id: { type: String, required: true },
    question: { type: String, required: true },
    answer: { type: String, required: true },
  },
  { _id: false }
);

const trustCardSchema = new Schema<ITrustCardItem>(
  {
    id: { type: String, required: true },
    icon: { type: String, default: 'shield-checkmark-outline' },
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
  },
  { _id: false }
);

const productSchema = new Schema<IProduct>(
  {
    title: { type: String, required: true, trim: true },
    subtitle: { type: String, default: '', trim: true },
    brand: { type: String, default: 'Rudhvi Originals', trim: true },
    category: { type: String, required: true, index: true },
    storeType: {
      type: String,
      enum: ['puja_samagri', 'spiritual_store'],
      default: 'spiritual_store',
    },
    sku: { type: String, trim: true, index: true },
    price: { type: Number, required: true },
    originalPrice: { type: Number, default: 0 },
    discountPercentage: { type: Number, default: 0 },
    inStock: { type: Boolean, default: true },
    stockCount: { type: Number, default: 50 },
    badge: { type: String, default: '' },
    rating: { type: Number, default: 4.8 },
    reviewCount: { type: Number, default: 120 },
    imageUrl: { type: String, default: '' },
    images: { type: [String], default: [] },
    productDetails: { type: String, default: '' },
    variants: { type: [variantSchema], default: [] },
    addOnOffers: { type: [addOnOfferSchema], default: [] },
    shippingInfo: { type: String, default: '' },
    returnWarranty: { type: String, default: '' },
    recommendedProductIds: { type: [String], default: [] },
    reviews: { type: [reviewSchema], default: [] },
    faqs: { type: [faqSchema], default: [] },
    trustCards: { type: [trustCardSchema], default: [] },
    isBestSeller: { type: Boolean, default: true, index: true },
    isRitualEssential: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Product = mongoose.model<IProduct>('Product', productSchema);
export default Product;
