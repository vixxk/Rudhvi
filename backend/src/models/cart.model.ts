import mongoose, { Schema, Document } from 'mongoose';

export interface ICartItem {
  productId: string;
  title: string;
  price: number;
  quantity: number;
  imageUrl?: string;
  category?: string;
}

export interface ICart extends Document {
  userId: string;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  storeMode: 'puja_samagri' | 'spiritual_store' | 'mixed';
  items: ICartItem[];
  itemCount: number;
  totalAmount: number;
  convertedToOrder: boolean;
  convertedOrderId?: string;
  lastActiveAt: Date;
  status: 'active' | 'converted' | 'abandoned';
  abandonedAt?: Date | null;
  reminderSent: boolean;
  reminderSentAt?: Date | null;
  reminderCount: number;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const cartItemSchema = new Schema<ICartItem>(
  {
    productId: { type: String, required: true },
    title: { type: String, required: true },
    price: { type: Number, required: true, default: 0 },
    quantity: { type: Number, required: true, default: 1 },
    imageUrl: { type: String, default: '' },
    category: { type: String, default: '' },
  },
  { _id: false }
);

const cartSchema = new Schema<ICart>(
  {
    userId: { type: String, required: true, index: true },
    customerName: { type: String, default: 'Devotee Customer' },
    customerPhone: { type: String, default: '' },
    customerEmail: { type: String, default: '' },
    storeMode: {
      type: String,
      enum: ['puja_samagri', 'spiritual_store', 'mixed'],
      default: 'puja_samagri',
    },
    items: { type: [cartItemSchema], default: [] },
    itemCount: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    convertedToOrder: { type: Boolean, default: false, index: true },
    convertedOrderId: { type: String },
    lastActiveAt: { type: Date, default: Date.now, index: true },
    status: {
      type: String,
      enum: ['active', 'converted', 'abandoned'],
      default: 'active',
      index: true,
    },
    abandonedAt: { type: Date, default: null },
    reminderSent: { type: Boolean, default: false, index: true },
    reminderSentAt: { type: Date, default: null },
    reminderCount: { type: Number, default: 0 },
    notes: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Cart = mongoose.model<ICart>('Cart', cartSchema);
export default Cart;

