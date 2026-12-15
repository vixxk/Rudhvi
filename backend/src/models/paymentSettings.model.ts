import mongoose, { Schema, Document } from 'mongoose';

export interface IPaymentSettings extends Document {
  key: string;
  cashfreeEnabled: boolean;
  walletEnabled: boolean;
  hybridSplitEnabled: boolean;
  upiEnabled: boolean;
  cardsEnabled: boolean;
  netbankingEnabled: boolean;
  walletsEnabled: boolean;
  minRechargeAmount: number;
  maxRechargeAmount: number;
  freeShippingThreshold: number;
  flatShippingFee: number;
  aiUnlockPrice: number;
  platformFeePercentage: number;
  tdsPercentage: number;
  minAstrologerPayout: number;
  autoRefundToWalletOnUserCancel: boolean;
  updatedBy?: string;
  createdAt: Date;
  updatedAt: Date;
}

const paymentSettingsSchema = new Schema<IPaymentSettings>(
  {
    key: { type: String, required: true, unique: true, default: 'default' },
    cashfreeEnabled: { type: Boolean, default: true },
    walletEnabled: { type: Boolean, default: true },
    hybridSplitEnabled: { type: Boolean, default: true },
    upiEnabled: { type: Boolean, default: true },
    cardsEnabled: { type: Boolean, default: true },
    netbankingEnabled: { type: Boolean, default: true },
    walletsEnabled: { type: Boolean, default: true },
    minRechargeAmount: { type: Number, default: 50, min: 1 },
    maxRechargeAmount: { type: Number, default: 50000, min: 100 },
    freeShippingThreshold: { type: Number, default: 499, min: 0 },
    flatShippingFee: { type: Number, default: 49, min: 0 },
    aiUnlockPrice: { type: Number, default: 19, min: 0 },
    platformFeePercentage: { type: Number, default: 0, min: 0, max: 50 },
    tdsPercentage: { type: Number, default: 0, min: 0, max: 30 },
    minAstrologerPayout: { type: Number, default: 100, min: 1 },
    autoRefundToWalletOnUserCancel: { type: Boolean, default: false },
    updatedBy: { type: String, default: 'Admin' },
  },
  { timestamps: true }
);

export const PaymentSettings = mongoose.model<IPaymentSettings>(
  'PaymentSettings',
  paymentSettingsSchema
);

export function getDefaultPaymentSettings() {
  return {
    key: 'default',
    cashfreeEnabled: true,
    walletEnabled: true,
    hybridSplitEnabled: true,
    upiEnabled: true,
    cardsEnabled: true,
    netbankingEnabled: true,
    walletsEnabled: true,
    minRechargeAmount: 50,
    maxRechargeAmount: 50000,
    freeShippingThreshold: 499,
    flatShippingFee: 49,
    aiUnlockPrice: 19,
    platformFeePercentage: 0,
    tdsPercentage: 0,
    minAstrologerPayout: 100,
    autoRefundToWalletOnUserCancel: false,
  };
}

export async function loadPaymentSettings() {
  if (mongoose.connection.readyState !== 1) {
    return getDefaultPaymentSettings();
  }
  const existing = await PaymentSettings.findOne({ key: 'default' }).lean();
  if (existing) return existing;
  return getDefaultPaymentSettings();
}

export default PaymentSettings;

