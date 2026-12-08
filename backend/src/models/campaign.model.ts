import mongoose, { Schema, Document } from 'mongoose';

export interface IHomepageSection extends Document {
  sectionId: number;
  name: string;
  enabled: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const homepageSectionSchema = new Schema<IHomepageSection>(
  {
    sectionId: { type: Number, required: true, unique: true },
    name: { type: String, required: true, trim: true },
    enabled: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const HomepageSection = mongoose.model<IHomepageSection>(
  'HomepageSection',
  homepageSectionSchema
);

export type CouponDiscountType =
  | 'percentage'
  | 'flat'
  | 'free_product'
  | 'free_shipping'
  | 'buy_x_get_y';

export type CouponAppliesTo =
  | 'all_products'
  | 'specific_products'
  | 'specific_categories'
  | 'pujas'
  | 'chadhava';

export type CouponUserEligibility = 'all' | 'first_order' | 'specific_users';

export interface ICoupon extends Document {
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountCap?: number;
  minOrderValue?: number;
  freeProductId?: string;
  freeProductTitle?: string;
  freeProductImage?: string;
  buyQty?: number;
  getQty?: number;
  appliesTo: CouponAppliesTo;
  applicableProductIds: string[];
  applicableCategories: string[];
  validFrom?: Date | null;
  validTo?: Date | null;
  totalUsageLimit?: number;
  usedCount: number;
  perUserUsageLimit?: number;
  userEligibility: CouponUserEligibility;
  eligibleUserIds: string[];
  active: boolean;
  // Legacy fields preserved for backward compatibility
  offerType?: string;
  maxDiscount?: number;
  minOrder?: number;
  redemptionLimit?: string;
  validityDates?: string;
  eligibleItems?: string;
  campaignActive?: boolean;
  allowOnDiscounted?: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    discountType: {
      type: String,
      enum: ['percentage', 'flat', 'free_product', 'free_shipping', 'buy_x_get_y'],
      default: 'percentage',
    },
    discountValue: { type: Number, default: 0 },
    maxDiscountCap: { type: Number, default: 0 },
    minOrderValue: { type: Number, default: 0 },
    freeProductId: { type: String, default: '' },
    freeProductTitle: { type: String, default: '' },
    freeProductImage: { type: String, default: '' },
    buyQty: { type: Number, default: 1 },
    getQty: { type: Number, default: 1 },
    appliesTo: {
      type: String,
      enum: ['all_products', 'specific_products', 'specific_categories', 'pujas', 'chadhava'],
      default: 'all_products',
    },
    applicableProductIds: { type: [String], default: [] },
    applicableCategories: { type: [String], default: [] },
    validFrom: { type: Date, default: null },
    validTo: { type: Date, default: null },
    totalUsageLimit: { type: Number, default: 0 },
    usedCount: { type: Number, default: 0 },
    perUserUsageLimit: { type: Number, default: 0 },
    userEligibility: {
      type: String,
      enum: ['all', 'first_order', 'specific_users'],
      default: 'all',
    },
    eligibleUserIds: { type: [String], default: [] },
    active: { type: Boolean, default: true, index: true },
    // Legacy compatibility fields
    offerType: { type: String },
    maxDiscount: { type: Number },
    minOrder: { type: Number },
    redemptionLimit: { type: String },
    validityDates: { type: String },
    eligibleItems: { type: String },
    campaignActive: { type: Boolean, default: true },
    allowOnDiscounted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Coupon = mongoose.model<ICoupon>('Coupon', couponSchema);

export interface ICouponUsage extends Document {
  couponId: mongoose.Types.ObjectId | string;
  code: string;
  userId: string;
  userPhone?: string;
  orderId?: string;
  usedAt: Date;
}

const couponUsageSchema = new Schema<ICouponUsage>({
  couponId: { type: Schema.Types.ObjectId, ref: 'Coupon', required: true, index: true },
  code: { type: String, required: true, uppercase: true, index: true },
  userId: { type: String, required: true, index: true },
  userPhone: { type: String, default: '' },
  orderId: { type: String, default: '' },
  usedAt: { type: Date, default: Date.now },
});

export const CouponUsage = mongoose.model<ICouponUsage>('CouponUsage', couponUsageSchema);
