import mongoose, { Schema, Document } from 'mongoose';

export type AstrologerPayoutStatus =
  | 'REQUESTED'
  | 'PROCESSING'
  | 'PAID'
  | 'REJECTED'
  | 'FAILED';

export interface IAstrologerPayout extends Document {
  payoutId: string;
  astrologerId: string;
  astrologerName: string;
  payoutMode: 'UPI' | 'BANK';
  payoutUpiId?: string;
  bankAccountNumber?: string;
  bankIfscCode?: string;
  accountHolder?: string;
  requestedAmount: number;
  platformFeeAmount: number;
  tdsAmount: number;
  netPayoutAmount: number;
  status: AstrologerPayoutStatus;
  utrReference?: string;
  gatewayPayoutRef?: string;
  adminNote?: string;
  processedBy?: string;
  processedAt?: Date;
  walletTransactionId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const astrologerPayoutSchema = new Schema<IAstrologerPayout>(
  {
    payoutId: { type: String, required: true, unique: true, index: true },
    astrologerId: { type: String, required: true, index: true },
    astrologerName: { type: String, required: true },
    payoutMode: { type: String, enum: ['UPI', 'BANK'], default: 'UPI' },
    payoutUpiId: { type: String, default: '' },
    bankAccountNumber: { type: String, default: '' },
    bankIfscCode: { type: String, default: '' },
    accountHolder: { type: String, default: '' },
    requestedAmount: { type: Number, required: true, min: 1 },
    platformFeeAmount: { type: Number, default: 0, min: 0 },
    tdsAmount: { type: Number, default: 0, min: 0 },
    netPayoutAmount: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: ['REQUESTED', 'PROCESSING', 'PAID', 'REJECTED', 'FAILED'],
      default: 'REQUESTED',
      index: true,
    },
    utrReference: { type: String, default: '' },
    gatewayPayoutRef: { type: String, default: '' },
    adminNote: { type: String, default: '' },
    processedBy: { type: String, default: '' },
    processedAt: { type: Date },
    walletTransactionId: { type: String, default: '' },
  },
  { timestamps: true }
);

export const AstrologerPayout = mongoose.model<IAstrologerPayout>(
  'AstrologerPayout',
  astrologerPayoutSchema
);
export default AstrologerPayout;

