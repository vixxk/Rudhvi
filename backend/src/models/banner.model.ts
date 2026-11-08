import mongoose, { Schema, Document } from 'mongoose';

export interface IBanner extends Document {
  bannerId: string;
  title: string;
  image: string;
  headline: string;
  tag: string;
  cta: string;
  placement: string;
  enabled: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const bannerSchema = new Schema<IBanner>(
  {
    bannerId: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    image: { type: String, required: true },
    headline: { type: String, default: '' },
    tag: { type: String, default: '' },
    cta: { type: String, default: 'Explore Now →' },
    placement: { type: String, default: 'Homepage Hero - Slot 1', index: true },
    enabled: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const Banner = mongoose.model<IBanner>('Banner', bannerSchema);
export default Banner;

