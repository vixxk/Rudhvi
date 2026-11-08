import mongoose, { Schema, Document } from 'mongoose';

export interface IWalletPlan extends Document {
  planId: string;
  amount: number;
  bonusAmount: number;
  bonusPercentage: number;
  totalCredit: number;
  title: string;
  subtitle: string;
  popularTag?: string;
  badgeColor?: string;
  isActive: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const walletPlanSchema = new Schema<IWalletPlan>(
  {
    planId: { type: String, required: true, unique: true, index: true },
    amount: { type: Number, required: true },
    bonusAmount: { type: Number, default: 0 },
    bonusPercentage: { type: Number, default: 0 },
    totalCredit: { type: Number, required: true },
    title: { type: String, required: true },
    subtitle: { type: String, default: '' },
    popularTag: { type: String, default: '' },
    badgeColor: { type: String, default: '#D99426' },
    isActive: { type: Boolean, default: true, index: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const WalletPlan = mongoose.model<IWalletPlan>('WalletPlan', walletPlanSchema);
export default WalletPlan;
