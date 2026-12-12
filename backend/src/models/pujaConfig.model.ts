import mongoose, { Schema, Document } from 'mongoose';
import { ChadhavaBillingCycle, PujaModuleType } from './pujaCatalog.model';

export interface IPriceTier {
  id: string;
  name: string;
  basePrice: number;
  offerPrice: number;
  enabled: boolean;
}

export interface IPujaSlot {
  id: string;
  date: string;
  time: string;
  pujaStartDate?: string;
  pujaStartTime?: string;
  bookingEndDate?: string;
  bookingEndTime?: string;
  capacity: string;
  pandit: string;
  state: 'Open' | 'Full';
}

export interface IPaidAddOn {
  id: string;
  name: string;
  detail: string;
  price: number;
  active: boolean;
}

export interface IPujaPackageOverride {
  packageId: string;
  priceOverride?: number;
}

export interface IPujaConfig extends Document {
  moduleType: PujaModuleType;
  pujaId: string;
  title: string;
  shortDescription?: string;
  subtitle: string;
  category?: string;
  categoryId?: mongoose.Types.ObjectId | string;
  cover?: string;
  images: string[];
  description?: string;
  inclusions?: string;
  supportWhatsApp?: string;
  associatedPandit?: string;
  packageIds: mongoose.Types.ObjectId[];
  packageOverrides?: IPujaPackageOverride[];
  pujaDate?: string;
  templeDeity?: string;
  templeName?: string;
  location?: string;
  templeImage?: string;
  aboutTemple?: string;
  bookingDeadline?: string;
  benefits: string[];
  featuredOnHome: boolean;
  durationMinutes?: number;
  // Direct Chadhava pricing fields (Chadhavas carry pricing directly without packages)
  oneTimeEnabled?: boolean;
  oneTimePrice?: number;
  subscriptionEnabled?: boolean;
  subscriptionPrice?: number;
  billingCycle?: ChadhavaBillingCycle;
  subscriptionBadge?: string;
  addOnGroupIds: mongoose.Types.ObjectId[];
  addOnIds: mongoose.Types.ObjectId[];
  devoteeTypes?: string;
  startsFrom?: number;
  nextSlot?: string;
  bookings?: number;
  visibility?: 'Published' | 'Featured' | 'Scheduled' | 'Draft';
  priceTiers: IPriceTier[];
  slots: IPujaSlot[];
  addOns: IPaidAddOn[];
  publishing: {
    showInFeatured: boolean;
    acceptBookings: boolean;
    listingStatus: string;
  };
  createdAt: Date;
  updatedAt: Date;
}

const priceTierSchema = new Schema<IPriceTier>({
  id: { type: String, required: true },
  name: { type: String, required: true },
  basePrice: { type: Number, required: true },
  offerPrice: { type: Number, required: true },
  enabled: { type: Boolean, default: true },
});

const pujaSlotSchema = new Schema<IPujaSlot>({
  id: { type: String, required: true },
  date: { type: String, required: true },
  time: { type: String, required: true },
  pujaStartDate: { type: String, default: '' },
  pujaStartTime: { type: String, default: '' },
  bookingEndDate: { type: String, default: '' },
  bookingEndTime: { type: String, default: '' },
  capacity: { type: String, required: true },
  pandit: { type: String, default: 'Verified pandit' },
  state: { type: String, enum: ['Open', 'Full'], default: 'Open' },
});

const paidAddOnSchema = new Schema<IPaidAddOn>({
  id: { type: String, required: true },
  name: { type: String, required: true },
  detail: { type: String, required: true },
  price: { type: Number, required: true },
  active: { type: Boolean, default: true },
});

const packageOverrideSchema = new Schema<IPujaPackageOverride>(
  {
    packageId: { type: String, required: true },
    priceOverride: { type: Number, min: 0 },
  },
  { _id: false }
);

const pujaConfigSchema = new Schema<IPujaConfig>(
  {
    moduleType: {
      type: String,
      enum: ['puja', 'chadhava'],
      default: 'puja',
      index: true,
    },
    pujaId: { type: String, required: true, unique: true, default: 'online-puja-default' },
    title: { type: String, required: true, trim: true, default: 'Online Puja' },
    shortDescription: { type: String, default: '', trim: true },
    subtitle: { type: String, default: '' },
    category: { type: String, default: 'Sacred ritual' },
    categoryId: { type: Schema.Types.ObjectId, ref: 'PujaCategory' },
    cover: { type: String, default: '' },
    images: { type: [String], default: [] },
    description: { type: String, default: '' },
    inclusions: { type: String, default: '' },
    supportWhatsApp: { type: String, default: '' },
    associatedPandit: { type: String, default: '' },
    packageIds: [{ type: Schema.Types.ObjectId, ref: 'PujaPackage' }],
    packageOverrides: { type: [packageOverrideSchema], default: [] },
    pujaDate: { type: String, default: '' },
    templeDeity: { type: String, default: '' },
    templeName: { type: String, default: '' },
    location: { type: String, default: '' },
    templeImage: { type: String, default: '' },
    aboutTemple: { type: String, default: '' },
    bookingDeadline: { type: String, default: '' },
    benefits: { type: [String], default: [] },
    featuredOnHome: { type: Boolean, default: false },
    durationMinutes: { type: Number },
    // Direct Chadhava pricing fields
    oneTimeEnabled: { type: Boolean, default: true },
    oneTimePrice: { type: Number, default: 0, min: 0 },
    subscriptionEnabled: { type: Boolean, default: false },
    subscriptionPrice: { type: Number, default: 0, min: 0 },
    billingCycle: {
      type: String,
      enum: ['Weekly', 'Monthly', 'Quarterly', 'Yearly'],
      default: 'Monthly',
    },
    subscriptionBadge: { type: String, default: '', trim: true },
    addOnGroupIds: [{ type: Schema.Types.ObjectId, ref: 'PujaAddOnGroup' }],
    addOnIds: [{ type: Schema.Types.ObjectId, ref: 'PujaAddOn' }],
    devoteeTypes: { type: String, default: 'Single • Couple • Family' },
    startsFrom: { type: Number, default: 499 },
    nextSlot: { type: String, default: '' },
    bookings: { type: Number, default: 0 },
    visibility: {
      type: String,
      enum: ['Published', 'Featured', 'Scheduled', 'Draft'],
      default: 'Published',
    },
    priceTiers: { type: [priceTierSchema], default: [] },
    slots: { type: [pujaSlotSchema], default: [] },
    addOns: { type: [paidAddOnSchema], default: [] },
    publishing: {
      showInFeatured: { type: Boolean, default: false },
      acceptBookings: { type: Boolean, default: true },
      listingStatus: { type: String, default: 'Published' },
    },
  },
  {
    timestamps: true,
  }
);

export const PujaConfig = mongoose.model<IPujaConfig>('PujaConfig', pujaConfigSchema);
export default PujaConfig;
