import mongoose, { Schema, Document } from 'mongoose';

export interface IProduct extends Document {
  title: string;
  subtitle: string;
  category: string; // 'puja_kits' | 'samagri' | 'rudraksha' | 'bracelets' | 'crystals' | 'gemstones'
  sku?: string;
  price: number;
  originalPrice?: number;
  discountPercentage?: number;
  inStock: boolean;
  stockCount: number;
  badge?: string; // 'Popular' | '10% OFF'
  rating: number;
  reviewCount: number;
  imageUrl: string;
  isBestSeller: boolean;
  isRitualEssential: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const productSchema = new Schema<IProduct>(
  {
    title: {
      type: String,
      required: true,
      trim: true,
    },
    subtitle: {
      type: String,
      default: '',
      trim: true,
    },
    category: {
      type: String,
      required: true,
      index: true,
    },
    sku: {
      type: String,
      trim: true,
      index: true,
    },
    price: {
      type: Number,
      required: true,
    },
    originalPrice: {
      type: Number,
      default: 0,
    },
    discountPercentage: {
      type: Number,
      default: 0,
    },
    inStock: {
      type: Boolean,
      default: true,
    },
    stockCount: {
      type: Number,
      default: 50,
    },
    badge: {
      type: String,
      default: '',
    },
    rating: {
      type: Number,
      default: 4.8,
    },
    reviewCount: {
      type: Number,
      default: 120,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    isBestSeller: {
      type: Boolean,
      default: true,
      index: true,
    },
    isRitualEssential: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Product = mongoose.model<IProduct>('Product', productSchema);
export default Product;
