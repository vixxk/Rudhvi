import mongoose, { Schema, Document } from 'mongoose';

export interface IPincodeRule {
  id: string;
  label: string;
  pinPrefix?: string;
  exactPins?: string[];
  serviceable: boolean;
  etaDays: number;
  etaText: string;
}

export interface IPartnerLogo {
  id: string;
  name: string;
  logoUrl: string;
}

export interface IStoreTrustCard {
  id: string;
  icon: string;
  title: string;
  subtitle?: string;
}

export interface IStoreSettings extends Document {
  key: string;
  trustCards: IStoreTrustCard[];
  paymentPartnerLogos: IPartnerLogo[];
  shippingPartnerLogos: IPartnerLogo[];
  defaultShippingInfo: string;
  defaultReturnWarranty: string;
  defaultPanIndiaServiceable: boolean;
  defaultEtaText: string;
  pincodeRules: IPincodeRule[];
  createdAt: Date;
  updatedAt: Date;
}

const storeSettingsSchema = new Schema<IStoreSettings>(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    trustCards: {
      type: [
        new Schema(
          {
            id: { type: String, required: true },
            icon: { type: String, default: 'shield-checkmark-outline' },
            title: { type: String, required: true },
            subtitle: { type: String, default: '' },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    paymentPartnerLogos: {
      type: [
        new Schema(
          {
            id: { type: String, required: true },
            name: { type: String, required: true },
            logoUrl: { type: String, default: '' },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    shippingPartnerLogos: {
      type: [
        new Schema(
          {
            id: { type: String, required: true },
            name: { type: String, required: true },
            logoUrl: { type: String, default: '' },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
    defaultShippingInfo: {
      type: String,
      default: 'Dispatched within 24-48 hours after Vedic mantra energization. Free shipping on orders ₹499+.',
    },
    defaultReturnWarranty: {
      type: String,
      default: '7-day easy replacement for damaged or defective items. Authentic Rudraksha & crystals backed by lab certification.',
    },
    defaultPanIndiaServiceable: { type: Boolean, default: true },
    defaultEtaText: { type: String, default: '3-5 business days' },
    pincodeRules: {
      type: [
        new Schema(
          {
            id: { type: String, required: true },
            label: { type: String, required: true },
            pinPrefix: { type: String, default: '' },
            exactPins: { type: [String], default: [] },
            serviceable: { type: Boolean, default: true },
            etaDays: { type: Number, default: 4 },
            etaText: { type: String, default: '3-5 business days' },
          },
          { _id: false }
        ),
      ],
      default: [],
    },
  },
  { timestamps: true }
);

export const StoreSettings = mongoose.model<IStoreSettings>('StoreSettings', storeSettingsSchema);

export function getDefaultStoreSettings() {
  return {
    key: 'default',
    trustCards: [
      {
        id: 'tc-1',
        icon: 'shield-checkmark-outline',
        title: '100% Authentic',
        subtitle: 'Lab-tested sacred purity',
      },
      {
        id: 'tc-2',
        icon: 'sparkles-outline',
        title: 'Temple Blessed',
        subtitle: 'Energized by Vedic mantras',
      },
      {
        id: 'tc-3',
        icon: 'cube-outline',
        title: 'Safe Delivery',
        subtitle: 'Tamper-proof sacred packing',
      },
    ],
    paymentPartnerLogos: [
      { id: 'pay-1', name: 'UPI', logoUrl: '' },
      { id: 'pay-2', name: 'Visa', logoUrl: '' },
      { id: 'pay-3', name: 'Mastercard', logoUrl: '' },
      { id: 'pay-4', name: 'RuPay', logoUrl: '' },
      { id: 'pay-5', name: 'NetBanking', logoUrl: '' },
    ],
    shippingPartnerLogos: [
      { id: 'ship-1', name: 'Delhivery', logoUrl: '' },
      { id: 'ship-2', name: 'BlueDart', logoUrl: '' },
      { id: 'ship-3', name: 'DTDC', logoUrl: '' },
      { id: 'ship-4', name: 'India Post', logoUrl: '' },
    ],
    defaultShippingInfo:
      'Dispatched within 24-48 hours after Vedic mantra energization. Free shipping on orders ₹499+.',
    defaultReturnWarranty:
      '7-day easy replacement for damaged or defective items. Authentic Rudraksha & gemstones include lab certification.',
    defaultPanIndiaServiceable: true,
    defaultEtaText: '3-5 business days',
    pincodeRules: [
      {
        id: 'pin-metro',
        label: 'Metro Cities (Delhi NCR, Mumbai, Bengaluru)',
        pinPrefix: '110,400,560',
        exactPins: [],
        serviceable: true,
        etaDays: 2,
        etaText: '2-3 business days',
      },
      {
        id: 'pin-kashi',
        label: 'Varanasi & UP Express Zone',
        pinPrefix: '221,226',
        exactPins: [],
        serviceable: true,
        etaDays: 2,
        etaText: '1-2 business days',
      },
    ],
  };
}

