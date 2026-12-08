import mongoose, { Schema, Document } from 'mongoose';

export interface IOrderItem {
  productId: string;
  title: string;
  price: number;
  quantity: number;
  variantId?: string;
  variantLabel?: string;
  isAddOn?: boolean;
  isFreeGift?: boolean;
  imageUrl?: string;
  category?: string;
}

export interface IOrder extends Document {
  orderId: string;
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  shippingAddress: {
    addressLine1?: string;
    addressLine2?: string;
    city: string;
    state: string;
    pincode: string;
    country: string;
  };
  items: IOrderItem[];
  subtotal: number;
  discount: number;
  couponCode?: string;
  deliveryFee: number;
  totalAmount: number;
  paymentStatus: 'Paid' | 'Pending';
  paymentMethod: string;
  fulfilmentStatus: 'Packing' | 'Shipped' | 'Out for Delivery' | 'Completed';
  awbTracking?: string;
  courierPartner?: string;
  trackingLink?: string;
  notes?: string;
  auditActivity?: Array<{
    title: string;
    timestamp: Date;
    actor?: string;
  }>;
  createdAt: Date;
  updatedAt: Date;
}

const orderItemSchema = new Schema<IOrderItem>({
  productId: { type: String, required: true },
  title: { type: String, required: true },
  price: { type: Number, required: true },
  quantity: { type: Number, default: 1 },
  variantId: { type: String, default: '' },
  variantLabel: { type: String, default: '' },
  isAddOn: { type: Boolean, default: false },
  isFreeGift: { type: Boolean, default: false },
  imageUrl: { type: String, default: '' },
  category: { type: String, default: '' },
});

const orderSchema = new Schema<IOrder>(
  {
    orderId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: String,
      default: 'default_user',
      index: true,
    },
    customerName: {
      type: String,
      default: 'Devotee Customer',
    },
    customerPhone: {
      type: String,
      default: '+91 98765 43210',
    },
    customerEmail: {
      type: String,
      default: '',
    },
    shippingAddress: {
      addressLine1: { type: String, default: '' },
      addressLine2: { type: String, default: '' },
      city: { type: String, default: 'Varanasi' },
      state: { type: String, default: 'Uttar Pradesh' },
      pincode: { type: String, default: '221001' },
      country: { type: String, default: 'India' },
    },
    items: [orderItemSchema],
    subtotal: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    couponCode: { type: String, default: '' },
    deliveryFee: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    paymentStatus: {
      type: String,
      enum: ['Paid', 'Pending'],
      default: 'Paid',
    },
    paymentMethod: {
      type: String,
      default: 'UPI',
    },
    fulfilmentStatus: {
      type: String,
      enum: ['Packing', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered', 'Completed'],
      default: 'Packing',
    },
    awbTracking: {
      type: String,
      default: '',
    },
    courierPartner: {
      type: String,
      default: '',
    },
    trackingLink: {
      type: String,
      default: '',
    },
    notes: {
      type: String,
      default: 'Energized with Vedic mantras prior to dispatch.',
    },
    auditActivity: [
      {
        title: { type: String, required: true },
        timestamp: { type: Date, default: Date.now },
        actor: { type: String, default: 'System' },
      },
    ],
  },
  { timestamps: true }
);

export const Order = mongoose.model<IOrder>('Order', orderSchema);
export default Order;

