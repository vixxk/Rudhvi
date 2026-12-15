import mongoose, { Schema, Document } from 'mongoose';

export type PaymentPurpose =
  | 'wallet_recharge'
  | 'product_order'
  | 'puja_booking'
  | 'chadhava_booking'
  | 'chadhava_subscription'
  | 'ai_chat_unlock'
  | 'consultation_topup';

export type PaymentMode =
  | 'cashfree'
  | 'wallet'
  | 'wallet_plus_cashfree'
  | 'free_zero_payable';

export type PaymentStatus =
  | 'CREATED'
  | 'PENDING'
  | 'USER_DROPPED'
  | 'FAILED'
  | 'EXPIRED'
  | 'PAID'
  | 'PARTIALLY_REFUNDED'
  | 'REFUNDED'
  | 'CANCELLED';

export interface IRefundEntry {
  refundId: string;
  cfRefundId?: string;
  amount: number;
  speed?: 'STANDARD' | 'INSTANT';
  reason?: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'CANCELLED' | 'ONHOLD' | 'REJECTED';
  refundTo: 'gateway' | 'wallet';
  initiatedBy: string;
  createdAt: Date;
  processedAt?: Date;
  raw?: Record<string, any>;
}

export interface IWebhookEventEntry {
  eventType: string;
  eventTime?: string;
  signatureVerified: boolean;
  cfPaymentId?: string;
  paymentStatus?: string;
  payloadSummary?: Record<string, any>;
  receivedAt: Date;
}

export interface IPaymentAuditEntry {
  action: string;
  actor: string;
  note?: string;
  timestamp: Date;
}

export interface IPaymentTransaction extends Document {
  paymentOrderId: string;
  cfOrderId?: string;
  cfPaymentId?: string;
  paymentSessionId?: string;
  paymentLinkUrl?: string;
  cfLinkId?: string;
  environment: 'sandbox' | 'production';
  purpose: PaymentPurpose;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  grossAmount: number;
  comboDiscount: number;
  couponCode?: string;
  couponDiscount: number;
  deliveryFee: number;
  netPayableAmount: number;
  walletUsedAmount: number;
  gatewayAmount: number;
  bonusAmount: number;
  currency: string;
  paymentMode: PaymentMode;
  status: PaymentStatus;
  cashfreeOrderStatus?: string;
  paymentMethod: string;
  paymentMethodDetails?: Record<string, any>;
  bankReference?: string;
  failureReason?: string;
  referenceType: 'Order' | 'PujaBooking' | 'WalletTransaction' | 'ChadhavaSubscription' | 'AiChatSession' | 'None';
  referenceId?: string;
  referenceMongoId?: string;
  fulfilled: boolean;
  fulfilledAt?: Date;
  walletDebited: boolean;
  walletRefundedOnFail: boolean;
  businessPayload: Record<string, any>;
  refundedAmount: number;
  refunds: IRefundEntry[];
  reconciled: boolean;
  reconciledAt?: Date;
  lastCheckedAt?: Date;
  webhookEvents: IWebhookEventEntry[];
  auditLogs: IPaymentAuditEntry[];
  expiresAt?: Date;
  paidAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const refundEntrySchema = new Schema<IRefundEntry>(
  {
    refundId: { type: String, required: true },
    cfRefundId: { type: String, default: '' },
    amount: { type: Number, required: true, min: 0 },
    speed: { type: String, enum: ['STANDARD', 'INSTANT'], default: 'STANDARD' },
    reason: { type: String, default: '' },
    status: {
      type: String,
      enum: ['PENDING', 'SUCCESS', 'FAILED', 'CANCELLED', 'ONHOLD', 'REJECTED'],
      default: 'PENDING',
    },
    refundTo: { type: String, enum: ['gateway', 'wallet'], default: 'gateway' },
    initiatedBy: { type: String, default: 'Admin' },
    createdAt: { type: Date, default: Date.now },
    processedAt: { type: Date },
    raw: { type: Schema.Types.Mixed, default: {} },
  },
  { _id: false }
);

const webhookEventSchema = new Schema<IWebhookEventEntry>(
  {
    eventType: { type: String, required: true },
    eventTime: { type: String, default: '' },
    signatureVerified: { type: Boolean, default: false },
    cfPaymentId: { type: String, default: '' },
    paymentStatus: { type: String, default: '' },
    payloadSummary: { type: Schema.Types.Mixed, default: {} },
    receivedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const auditLogSchema = new Schema<IPaymentAuditEntry>(
  {
    action: { type: String, required: true },
    actor: { type: String, default: 'System' },
    note: { type: String, default: '' },
    timestamp: { type: Date, default: Date.now },
  },
  { _id: false }
);

const paymentTransactionSchema = new Schema<IPaymentTransaction>(
  {
    paymentOrderId: { type: String, required: true, unique: true, index: true },
    cfOrderId: { type: String, default: '', index: true },
    cfPaymentId: { type: String, default: '', index: true },
    paymentSessionId: { type: String, default: '' },
    paymentLinkUrl: { type: String, default: '' },
    cfLinkId: { type: String, default: '' },
    environment: { type: String, enum: ['sandbox', 'production'], default: 'sandbox' },
    purpose: {
      type: String,
      enum: [
        'wallet_recharge',
        'product_order',
        'puja_booking',
        'chadhava_booking',
        'chadhava_subscription',
        'ai_chat_unlock',
        'consultation_topup',
      ],
      required: true,
      index: true,
    },
    userId: { type: String, required: true, index: true },
    customerName: { type: String, default: 'Devotee' },
    customerPhone: { type: String, default: '' },
    customerEmail: { type: String, default: '' },
    grossAmount: { type: Number, required: true, min: 0 },
    comboDiscount: { type: Number, default: 0 },
    couponCode: { type: String, default: '' },
    couponDiscount: { type: Number, default: 0 },
    deliveryFee: { type: Number, default: 0 },
    netPayableAmount: { type: Number, required: true, min: 0 },
    walletUsedAmount: { type: Number, default: 0, min: 0 },
    gatewayAmount: { type: Number, default: 0, min: 0 },
    bonusAmount: { type: Number, default: 0, min: 0 },
    currency: { type: String, default: 'INR' },
    paymentMode: {
      type: String,
      enum: ['cashfree', 'wallet', 'wallet_plus_cashfree', 'free_zero_payable'],
      default: 'cashfree',
    },
    status: {
      type: String,
      enum: [
        'CREATED',
        'PENDING',
        'USER_DROPPED',
        'FAILED',
        'EXPIRED',
        'PAID',
        'PARTIALLY_REFUNDED',
        'REFUNDED',
        'CANCELLED',
      ],
      default: 'CREATED',
      index: true,
    },
    cashfreeOrderStatus: { type: String, default: '' },
    paymentMethod: { type: String, default: 'Cashfree' },
    paymentMethodDetails: { type: Schema.Types.Mixed, default: {} },
    bankReference: { type: String, default: '' },
    failureReason: { type: String, default: '' },
    referenceType: {
      type: String,
      enum: ['Order', 'PujaBooking', 'WalletTransaction', 'ChadhavaSubscription', 'AiChatSession', 'None'],
      default: 'None',
    },
    referenceId: { type: String, default: '', index: true },
    referenceMongoId: { type: String, default: '' },
    fulfilled: { type: Boolean, default: false, index: true },
    fulfilledAt: { type: Date },
    walletDebited: { type: Boolean, default: false },
    walletRefundedOnFail: { type: Boolean, default: false },
    businessPayload: { type: Schema.Types.Mixed, default: {} },
    refundedAmount: { type: Number, default: 0, min: 0 },
    refunds: { type: [refundEntrySchema], default: [] },
    reconciled: { type: Boolean, default: false },
    reconciledAt: { type: Date },
    lastCheckedAt: { type: Date },
    webhookEvents: { type: [webhookEventSchema], default: [] },
    auditLogs: { type: [auditLogSchema], default: [] },
    expiresAt: { type: Date },
    paidAt: { type: Date },
  },
  { timestamps: true }
);

export const PaymentTransaction = mongoose.model<IPaymentTransaction>(
  'PaymentTransaction',
  paymentTransactionSchema
);
export default PaymentTransaction;

