import mongoose, { Schema, Document } from 'mongoose';

export interface IKundliPlanet {
  name: string;
  fullDegree?: number;
  normDegree?: number;
  isRetrograde?: boolean;
  sign: string;
  signLord?: string;
  nakshatra?: string;
  house: number;
}

export interface IKundli extends Document {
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
  lagna: string;
  lagnaLord?: string;
  rashi: string;
  rashiLord?: string;
  nakshatra: string;
  nakshatraLord?: string;
  varna?: string;
  vashya?: string;
  yoni?: string;
  gan?: string;
  nadi?: string;
  charan?: number;
  manglik?: {
    isManglik: boolean;
    percentage: number;
    report: string;
  };
  houses: { houseNumber: number; sign: string; planets: string[] }[];
  planets?: IKundliPlanet[];
  apiSource?: string;
  createdAt: Date;
  updatedAt: Date;
}

const kundliSchema = new Schema<IKundli>(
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
    lagna: { type: String, default: 'Mesha (Aries)' },
    lagnaLord: { type: String, default: 'Mars' },
    rashi: { type: String, default: 'Vrishabha (Taurus)' },
    rashiLord: { type: String, default: 'Venus' },
    nakshatra: { type: String, default: 'Rohini' },
    nakshatraLord: { type: String, default: 'Moon' },
    varna: { type: String, default: 'Brahmin' },
    vashya: { type: String, default: 'Chatushpada' },
    yoni: { type: String, default: 'Ashwa' },
    gan: { type: String, default: 'Deva' },
    nadi: { type: String, default: 'Antya' },
    charan: { type: Number, default: 1 },
    manglik: {
      isManglik: { type: Boolean, default: false },
      percentage: { type: Number, default: 0 },
      report: { type: String, default: '' },
    },
    houses: [
      {
        houseNumber: Number,
        sign: String,
        planets: [String],
      },
    ],
    planets: [
      {
        name: String,
        fullDegree: Number,
        normDegree: Number,
        isRetrograde: Boolean,
        sign: String,
        signLord: String,
        nakshatra: String,
        house: Number,
      },
    ],
    apiSource: { type: String, default: 'astrologyapi' },
  },
  { timestamps: true }
);

export const Kundli = mongoose.model<IKundli>('Kundli', kundliSchema);
