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

export const HomepageSection = mongoose.model<IHomepageSection>('HomepageSection', homepageSectionSchema);

export interface ICoupon extends Document {
  code: string;
  offerType: string;
  discountValue: string;
  maxDiscount: number;
  minOrder: number;
  redemptionLimit: string;
  validityDates: string;
  eligibleItems: string;
  campaignActive: boolean;
  allowOnDiscounted: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const couponSchema = new Schema<ICoupon>(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    offerType: { type: String, default: 'Flat percentage' },
    discountValue: { type: String, default: '10%' },
    maxDiscount: { type: Number, default: 300 },
    minOrder: { type: Number, default: 699 },
    redemptionLimit: { type: String, default: '1 per user' },
    validityDates: { type: String, default: '01-30 Nov 2026' },
    eligibleItems: { type: String, default: 'Selected pujas & products' },
    campaignActive: { type: Boolean, default: true },
    allowOnDiscounted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const Coupon = mongoose.model<ICoupon>('Coupon', couponSchema);

