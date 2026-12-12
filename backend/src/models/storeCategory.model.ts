import mongoose, { Schema, Document } from 'mongoose';

export type StoreCategorySection = 'puja_samagri' | 'spiritual_store' | 'both';

export interface IStoreCategory extends Document {
  name: string;
  slug: string;
  imageUrl: string;
  storeType: StoreCategorySection;
  sortOrder: number;
  active: boolean;
  showInApp: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const storeCategorySchema = new Schema<IStoreCategory>(
  {
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    imageUrl: { type: String, default: '/assets/shop/brass_thali.jpg', trim: true },
    storeType: {
      type: String,
      enum: ['puja_samagri', 'spiritual_store', 'both'],
      default: 'both',
    },
    sortOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
    showInApp: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const StoreCategory = mongoose.model<IStoreCategory>('StoreCategory', storeCategorySchema);

export const DEFAULT_STORE_CATEGORIES: Array<{
  name: string;
  slug: string;
  imageUrl: string;
  storeType: StoreCategorySection;
  sortOrder: number;
  active: boolean;
  showInApp: boolean;
}> = [
  {
    name: 'Puja Kits',
    slug: 'puja_kits',
    imageUrl: '/assets/shop/brass_thali.jpg',
    storeType: 'puja_samagri',
    sortOrder: 1,
    active: true,
    showInApp: true,
  },
  {
    name: 'Puja Samagri',
    slug: 'samagri',
    imageUrl: '/assets/shop/samagri.jpg',
    storeType: 'puja_samagri',
    sortOrder: 2,
    active: true,
    showInApp: true,
  },
  {
    name: 'Gangajal',
    slug: 'gangajal',
    imageUrl: '/assets/shop/gangajal.jpg',
    storeType: 'puja_samagri',
    sortOrder: 3,
    active: true,
    showInApp: true,
  },
  {
    name: 'Havan Samagri',
    slug: 'havan',
    imageUrl: '/assets/shop/havan_samagri.jpg',
    storeType: 'puja_samagri',
    sortOrder: 4,
    active: true,
    showInApp: true,
  },
  {
    name: 'Brass & Diyas',
    slug: 'diyas',
    imageUrl: '/assets/shop/brass_diya.jpg',
    storeType: 'puja_samagri',
    sortOrder: 5,
    active: true,
    showInApp: true,
  },
  {
    name: 'Rudraksha',
    slug: 'rudraksha',
    imageUrl: '/assets/shop/rudraksha_mala.jpg',
    storeType: 'spiritual_store',
    sortOrder: 6,
    active: true,
    showInApp: true,
  },
  {
    name: 'Bracelets',
    slug: 'bracelets',
    imageUrl: '/assets/shop/chakra_bracelet.jpg',
    storeType: 'spiritual_store',
    sortOrder: 7,
    active: true,
    showInApp: true,
  },
  {
    name: 'Crystals',
    slug: 'crystals',
    imageUrl: '/assets/shop/crystals.jpg',
    storeType: 'spiritual_store',
    sortOrder: 8,
    active: true,
    showInApp: true,
  },
  {
    name: 'Gemstones',
    slug: 'gemstones',
    imageUrl: '/assets/shop/gemstones.jpg',
    storeType: 'spiritual_store',
    sortOrder: 9,
    active: true,
    showInApp: true,
  },
  {
    name: 'Yantra',
    slug: 'yantra',
    imageUrl: '/assets/shop/brass_thali.jpg',
    storeType: 'spiritual_store',
    sortOrder: 10,
    active: true,
    showInApp: true,
  },
  {
    name: 'Spiritual Books',
    slug: 'spiritual_books',
    imageUrl: '/assets/shop/samagri.jpg',
    storeType: 'spiritual_store',
    sortOrder: 11,
    active: true,
    showInApp: true,
  },
];

export default StoreCategory;

