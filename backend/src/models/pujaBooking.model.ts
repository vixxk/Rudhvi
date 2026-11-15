import mongoose, { Schema, Document } from 'mongoose';

export interface IDevotee {
  name: string;
  gender: string;
  gotra?: string;
}

export interface IOptionalSeva {
  id: string;
  name: string;
  price: number;
}

export interface IPujaBooking extends Document {
  userId: string;
  pujaTitle: string;
  templeLocation: string;
  pujaDate: string;
  selectedPackage: {
    id: string;
    name: string;
    devoteeCount: number;
    price: number;
  };
  devotees: IDevotee[];
  contactDetails: {
    phone: string;
    email: string;
  };
  optionalSevas: IOptionalSeva[];
  totalAmount: number;
  deliveryAddress?: {
    id?: string;
    label?: string;
    fullName?: string;
    phoneNumber?: string;
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    pincode: string;
  };
  requiresShipping?: boolean;
  status: 'pending' | 'confirmed' | 'completed';
  pujaSlot?: string;
  panditName?: string;
  gatewayRef?: string;
  proofVideoUrl?: string;
  proofUploadedAt?: Date;
  sentOnWhatsapp?: boolean;
  sentOnWhatsappAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const devoteeSchema = new Schema<IDevotee>({
  name: { type: String, required: true },
  gender: { type: String, required: true },
  gotra: { type: String, default: '' },
});

const optionalSevaSchema = new Schema<IOptionalSeva>({
  id: { type: String, required: true },
  name: { type: String, required: true },
  price: { type: Number, required: true },
});

const pujaBookingSchema = new Schema<IPujaBooking>(
  {
    userId: {
      type: String,
      default: 'default_user',
      index: true,
    },
    pujaTitle: {
      type: String,
      default: 'Maa Tara Puja Online',
    },
    templeLocation: {
      type: String,
      default: 'Tarapith, West Bengal',
    },
    pujaDate: {
      type: String,
      default: '18 November, 2026',
    },
    selectedPackage: {
      id: { type: String, default: 'single' },
      name: { type: String, default: 'Single' },
      devoteeCount: { type: Number, default: 1 },
      price: { type: Number, default: 499 },
    },
    devotees: [devoteeSchema],
    contactDetails: {
      phone: { type: String, default: '+91 9XXXX XX482' },
      email: { type: String, default: 'demo@example.com' },
    },
    optionalSevas: [optionalSevaSchema],
    totalAmount: {
      type: Number,
      default: 499,
    },
    deliveryAddress: {
      id: { type: String, default: '' },
      label: { type: String, default: 'Home' },
      fullName: { type: String, default: '' },
      phoneNumber: { type: String, default: '' },
      addressLine1: { type: String, default: '' },
      addressLine2: { type: String, default: '' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      pincode: { type: String, default: '' },
    },
    requiresShipping: {
      type: Boolean,
      default: false,
    },
    status: {
      type: String,
      enum: ['pending', 'confirmed', 'completed'],
      default: 'confirmed',
    },
    pujaSlot: {
      type: String,
      default: '',
    },
    panditName: {
      type: String,
      default: '',
    },
    gatewayRef: {
      type: String,
      default: '',
    },
    proofVideoUrl: {
      type: String,
      default: '',
    },
    proofUploadedAt: {
      type: Date,
    },
    sentOnWhatsapp: {
      type: Boolean,
      default: false,
    },
    sentOnWhatsappAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
  }
);

export const PujaBooking = mongoose.model<IPujaBooking>('PujaBooking', pujaBookingSchema);
export default PujaBooking;
