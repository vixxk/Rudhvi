import mongoose, { Schema, Document } from 'mongoose';

export interface IWalletTransaction extends Document {
  transactionId: string;
  userId: string;
  type: 'credit' | 'debit';
  amount: number;
  bonusAmount?: number;
  balanceAfter: number;
  title: string;
  description: string;
  category: 'recharge' | 'puja' | 'chadhava' | 'consultation' | 'shop' | 'cashback' | 'refund' | 'adjustment' | 'payout';
  paymentMethod?: string;
  paymentOrderId?: string;
  cfOrderId?: string;
  cfPaymentId?: string;
  gatewayRef?: string;
  refundId?: string;
  status: 'completed' | 'pending' | 'failed';
  metadata?: Record<string, any>;
  createdAt: Date;
  updatedAt: Date;
}

const walletTransactionSchema = new Schema<IWalletTransaction>(
  {
    transactionId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    type: { type: String, enum: ['credit', 'debit'], required: true },
    amount: { type: Number, required: true },
    bonusAmount: { type: Number, default: 0 },
    balanceAfter: { type: Number, required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    category: {
      type: String,
      enum: ['recharge', 'puja', 'chadhava', 'consultation', 'shop', 'cashback', 'refund', 'adjustment', 'payout'],
      default: 'recharge',
    },
    paymentMethod: { type: String, default: 'UPI' },
    paymentOrderId: { type: String, default: '', index: true },
    cfOrderId: { type: String, default: '' },
    cfPaymentId: { type: String, default: '' },
    gatewayRef: { type: String, default: '' },
    refundId: { type: String, default: '' },
    status: { type: String, enum: ['completed', 'pending', 'failed'], default: 'completed' },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const WalletTransaction = mongoose.model<IWalletTransaction>('WalletTransaction', walletTransactionSchema);
export default WalletTransaction;
