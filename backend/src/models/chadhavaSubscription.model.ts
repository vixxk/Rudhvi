import mongoose, { Schema, Document } from 'mongoose';
import { ChadhavaBillingCycle } from './pujaCatalog.model';

export interface IChadhavaSubscription extends Document {
  subscriptionId: string;
  userId: string;
  customerPhone?: string;
  customerName?: string;
  chadhavaId: string;
  chadhavaTitle: string;
  chadhavaImage?: string;
  packageId: string;
  packageName: string;
  quantity: number;
  unitPrice: number;
  totalPerCycle: number;
  billingCycle: ChadhavaBillingCycle;
  status: 'active' | 'cancelled' | 'paused' | 'past_due';
  nextBillingDate: Date;
  startedAt: Date;
  lastPaymentAt?: Date;
  paymentOrderId?: string;
  cfSubscriptionId?: string;
  cfPlanId?: string;
  authLink?: string;
  mandateStatus?: string;
  paymentMethod?: string;
  cancelledAt?: Date;
  cancelReason?: string;
  createdAt: Date;
  updatedAt: Date;
}

const chadhavaSubscriptionSchema = new Schema<IChadhavaSubscription>(
  {
    subscriptionId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    customerPhone: { type: String, default: '' },
    customerName: { type: String, default: '' },
    chadhavaId: { type: String, required: true },
    chadhavaTitle: { type: String, required: true },
    chadhavaImage: { type: String, default: '' },
    packageId: { type: String, required: true },
    packageName: { type: String, required: true },
    quantity: { type: Number, default: 1, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    totalPerCycle: { type: Number, required: true, min: 0 },
    billingCycle: {
      type: String,
      enum: ['Weekly', 'Monthly', 'Quarterly', 'Yearly'],
      default: 'Monthly',
    },
    status: {
      type: String,
      enum: ['active', 'cancelled', 'paused', 'past_due'],
      default: 'active',
      index: true,
    },
    nextBillingDate: { type: Date, required: true },
    startedAt: { type: Date, default: Date.now },
    lastPaymentAt: { type: Date },
    paymentOrderId: { type: String, default: '' },
    cfSubscriptionId: { type: String, default: '' },
    cfPlanId: { type: String, default: '' },
    authLink: { type: String, default: '' },
    mandateStatus: { type: String, default: 'active' },
    paymentMethod: { type: String, default: 'Cashfree' },
    cancelledAt: { type: Date },
    cancelReason: { type: String, default: '' },
  },
  { timestamps: true }
);

export const ChadhavaSubscription = mongoose.model<IChadhavaSubscription>(
  'ChadhavaSubscription',
  chadhavaSubscriptionSchema
);

export function computeNextBillingDate(
  cycle: ChadhavaBillingCycle,
  from: Date = new Date()
): Date {
  const next = new Date(from.getTime());
  switch (cycle) {
    case 'Weekly':
      next.setDate(next.getDate() + 7);
      break;
    case 'Quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'Yearly':
      next.setFullYear(next.getFullYear() + 1);
      break;
    case 'Monthly':
    default:
      next.setMonth(next.getMonth() + 1);
      break;
  }
  return next;
}

