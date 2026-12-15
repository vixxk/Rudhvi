import mongoose, { Schema, Document } from 'mongoose';
import { PujaModuleType } from './pujaCatalog.model';

export interface IDevotee {
  name: string;
  gender: string;
  gotra?: string;
}

export interface IOptionalSeva {
  id: string;
  name: string;
  price: number;
  quantity?: number;
}

export interface IBookedPackageLine {
  id: string;
  name: string;
  devoteeCount: number;
  price: number;
  quantity: number;
  purchaseType?: 'one_time' | 'subscription';
  billingCycle?: 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly';
}

export type ChadhavaFulfilmentStatus =
  | 'Confirmed'
  | 'Sankalp Chanted'
  | 'Seva Performed'
  | 'Prasad Packing'
  | 'Prasad Shipped'
  | 'Completed';

export interface IBookingAuditEntry {
  action: string;
  actor: string;
  timestamp: Date;
}

export interface IPujaBooking extends Document {
  moduleType: PujaModuleType;
  pujaId?: string;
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
  selectedPackages: IBookedPackageLine[];
  devotees: IDevotee[];
  contactDetails: {
    phone: string;
    email: string;
  };
  optionalSevas: IOptionalSeva[];
  comboDiscountAmount?: number;
  couponCode?: string;
  discountAmount?: number;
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
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  fulfilmentStatus?: string;
  paymentStatus?: 'Paid' | 'Pending' | 'Failed' | 'Refunded' | 'Partially Refunded' | 'Cancelled';
  paymentMethod?: string;
  paymentOrderId?: string;
  cfOrderId?: string;
  cfPaymentId?: string;
  walletPaidAmount?: number;
  gatewayPaidAmount?: number;
  refundedAmount?: number;
  refundStatus?: 'None' | 'Pending' | 'Partially Refunded' | 'Refunded';
  paidAt?: Date;
  chadhavaImage?: string;
  courierPartner?: string;
  awbTracking?: string;
  trackingLink?: string;
  statusNote?: string;
  auditActivity?: IBookingAuditEntry[];
  pujaSlot?: string;
  panditName?: string;
  gatewayRef?: string;
  proofVideoUrl?: string;
  proofImageUrl?: string;
  proofMediaType?: 'image' | 'video' | 'both' | '';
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
  quantity: { type: Number, default: 1 },
});

const bookedPackageLineSchema = new Schema<IBookedPackageLine>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    devoteeCount: { type: Number, default: 1 },
    price: { type: Number, required: true },
    quantity: { type: Number, default: 1 },
    purchaseType: { type: String, enum: ['one_time', 'subscription'], default: 'one_time' },
    billingCycle: { type: String, enum: ['Weekly', 'Monthly', 'Quarterly', 'Yearly'] },
  },
  { _id: false }
);

const pujaBookingSchema = new Schema<IPujaBooking>(
  {
    moduleType: {
      type: String,
      enum: ['puja', 'chadhava'],
      default: 'puja',
      index: true,
    },
    pujaId: { type: String, default: '' },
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
    selectedPackages: {
      type: [bookedPackageLineSchema],
      default: [],
    },
    devotees: [devoteeSchema],
    contactDetails: {
      phone: { type: String, default: '+91 9XXXX XX482' },
      email: { type: String, default: 'demo@example.com' },
    },
    optionalSevas: [optionalSevaSchema],
    comboDiscountAmount: { type: Number, default: 0 },
    couponCode: { type: String, default: '' },
    discountAmount: { type: Number, default: 0 },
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
      enum: ['pending', 'confirmed', 'completed', 'cancelled'],
      default: 'confirmed',
    },
    fulfilmentStatus: {
      type: String,
      default: 'Confirmed',
    },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Pending', 'Failed', 'Refunded', 'Partially Refunded', 'Cancelled'],
      default: 'Paid',
    },
    paymentMethod: {
      type: String,
      default: 'Cashfree',
    },
    paymentOrderId: {
      type: String,
      default: '',
      index: true,
    },
    cfOrderId: {
      type: String,
      default: '',
    },
    cfPaymentId: {
      type: String,
      default: '',
    },
    walletPaidAmount: {
      type: Number,
      default: 0,
    },
    gatewayPaidAmount: {
      type: Number,
      default: 0,
    },
    refundedAmount: {
      type: Number,
      default: 0,
    },
    refundStatus: {
      type: String,
      enum: ['None', 'Pending', 'Partially Refunded', 'Refunded'],
      default: 'None',
    },
    paidAt: {
      type: Date,
    },
    chadhavaImage: {
      type: String,
      default: '',
    },
    courierPartner: {
      type: String,
      default: '',
    },
    awbTracking: {
      type: String,
      default: '',
    },
    trackingLink: {
      type: String,
      default: '',
    },
    statusNote: {
      type: String,
      default: '',
    },
    auditActivity: {
      type: [
        new Schema<IBookingAuditEntry>(
          {
            action: { type: String, required: true },
            actor: { type: String, default: 'Admin' },
            timestamp: { type: Date, default: Date.now },
          },
          { _id: false }
        ),
      ],
      default: [],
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
    proofImageUrl: {
      type: String,
      default: '',
    },
    proofMediaType: {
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
