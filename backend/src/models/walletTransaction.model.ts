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
  category: 'recharge' | 'puja' | 'consultation' | 'shop' | 'cashback' | 'refund';
  paymentMethod?: string;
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
      enum: ['recharge', 'puja', 'consultation', 'shop', 'cashback', 'refund'],
      default: 'recharge',
    },
    paymentMethod: { type: String, default: 'UPI' },
    status: { type: String, enum: ['completed', 'pending', 'failed'], default: 'completed' },
    metadata: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const WalletTransaction = mongoose.model<IWalletTransaction>('WalletTransaction', walletTransactionSchema);
export default WalletTransaction;
