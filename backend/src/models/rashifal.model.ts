import mongoose, { Schema, Document } from 'mongoose';

export interface IRashifal extends Document {
  userId: string;
  name: string;
  dateOfBirth: string;
  birthTime: string;
  birthPeriod: 'AM' | 'PM';
  birthPlace: {
    city: string;
    district: string;
    state: string;
    pincode: string;
    country: string;
  };
  rashi: string;
  guidance: {
    love: string;
    career: string;
    wellbeing: string;
  };
  luckyNumber: number;
  luckyColor: string;
  createdAt: Date;
}

const rashifalSchema = new Schema<IRashifal>(
  {
    userId: { type: String, default: 'default_user', index: true },
    name: { type: String, required: true },
    dateOfBirth: { type: String, required: true },
    birthTime: { type: String, required: true },
    birthPeriod: { type: String, enum: ['AM', 'PM'], default: 'AM' },
    birthPlace: {
      city: { type: String, default: '' },
      district: { type: String, default: '' },
      state: { type: String, default: '' },
      pincode: { type: String, default: '' },
      country: { type: String, default: 'India' },
    },
    rashi: { type: String, default: 'Mesha (Aries)' },
    guidance: {
      love: { type: String, default: '' },
      career: { type: String, default: '' },
      wellbeing: { type: String, default: '' },
    },
    luckyNumber: { type: Number, default: 7 },
    luckyColor: { type: String, default: 'Saffron Gold' },
  },
  { timestamps: true }
);

export const Rashifal = mongoose.model<IRashifal>('Rashifal', rashifalSchema);
