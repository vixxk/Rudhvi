import mongoose, { Schema, Document } from 'mongoose';

export interface IRashifal extends Document {
  userId: string;
  userPhone?: string;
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
  language?: string;
  rashi: string;
  guidance: {
    overview?: string;
    love: string;
    career: string;
    wellbeing: string;
    emotions?: string;
    travel?: string;
    luck?: string;
  };
  luckyNumber: number;
  luckyColor: string;
  apiSource?: string;
  createdAt: Date;
  updatedAt: Date;
}

const rashifalSchema = new Schema<IRashifal>(
  {
    userId: { type: String, default: 'default_user', index: true },
    userPhone: { type: String, default: '' },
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
    language: { type: String, default: 'English' },
    rashi: { type: String, default: 'Mesha (Aries)' },
    guidance: {
      overview: { type: String, default: '' },
      love: { type: String, default: '' },
      career: { type: String, default: '' },
      wellbeing: { type: String, default: '' },
      emotions: { type: String, default: '' },
      travel: { type: String, default: '' },
      luck: { type: String, default: '' },
    },
    luckyNumber: { type: Number, default: 7 },
    luckyColor: { type: String, default: 'Saffron Gold' },
    apiSource: { type: String, default: 'astrologyapi_live' },
  },
  { timestamps: true }
);

export const Rashifal = mongoose.model<IRashifal>('Rashifal', rashifalSchema);
