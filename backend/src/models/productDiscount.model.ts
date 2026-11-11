import mongoose, { Schema, Document } from 'mongoose';

export interface IProductDiscount extends Document {
  sku: string;
  productName: string;
  listPrice: number;
  salePrice: number;
  discountType: string;
  discountValue: number;
  startDate: string;
  endDate: string;
  allowStacking: boolean;
  displayBadge: boolean;
  deepLink: string;
  createdAt: Date;
  updatedAt: Date;
}

const productDiscountSchema = new Schema<IProductDiscount>(
  {
    sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
    productName: { type: String, required: true },
    listPrice: { type: Number, required: true },
    salePrice: { type: Number, required: true },
    discountType: { type: String, default: 'Percentage (%)' },
    discountValue: { type: Number, default: 10 },
    startDate: { type: String, default: '01 Nov 2026' },
    endDate: { type: String, default: '30 Nov 2026' },
    allowStacking: { type: Boolean, default: false },
    displayBadge: { type: Boolean, default: true },
    deepLink: { type: String, default: '' },
  },
  { timestamps: true }
);

export const ProductDiscount = mongoose.model<IProductDiscount>('ProductDiscount', productDiscountSchema);
export default ProductDiscount;

