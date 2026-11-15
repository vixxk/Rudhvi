import mongoose, { Schema, Document } from 'mongoose';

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

export interface IPujaConfig extends Document {
  pujaId: string;
  title: string;
  subtitle: string;
  category?: string;
  cover?: string;
  images?: string[];
  inclusions?: string;
  supportWhatsApp?: string;
  associatedPandit?: string;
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

const pujaConfigSchema = new Schema<IPujaConfig>(
  {
    pujaId: { type: String, required: true, unique: true, default: 'online-puja-default' },
    title: { type: String, default: 'Puja Pricing, Slots & Add-ons' },
    subtitle: { type: String, default: 'Step 2-3: Sell the correct devotee package and map available service capacity.' },
    category: { type: String, default: 'Sacred ritual' },
    cover: { type: String, default: '/pujas/maa_tara.jpg' },
    images: { type: [String], default: [] },
    inclusions: { type: String, default: '' },
    supportWhatsApp: { type: String, default: '' },
    associatedPandit: { type: String, default: '' },
    devoteeTypes: { type: String, default: 'Single • Couple • Family' },
    startsFrom: { type: Number, default: 499 },
    nextSlot: { type: String, default: '18 Nov • 10:30 AM' },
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
      showInFeatured: { type: Boolean, default: true },
      acceptBookings: { type: Boolean, default: true },
      listingStatus: { type: String, default: 'Ready to Publish' },
    },
  },
  {
    timestamps: true,
  }
);

export const PujaConfig = mongoose.model<IPujaConfig>('PujaConfig', pujaConfigSchema);
export default PujaConfig;
