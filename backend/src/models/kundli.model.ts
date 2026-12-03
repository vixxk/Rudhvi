import mongoose, { Schema, Document } from 'mongoose';

export interface IKundliPlanet {
  name: string;
  fullDegree?: number;
  normDegree?: number;
  isRetrograde?: boolean;
  sign: string;
  signLord?: string;
  nakshatra?: string;
  nakshatraPad?: number;
  house: number;
  awastha?: string;
}

export interface IKundli extends Document {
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
    lat?: number;
    lon?: number;
  };
  language?: string;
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
  tithi?: string;
  yog?: string;
  karan?: string;
  tatva?: string;
  nameAlphabet?: string;
  paya?: string;
  manglik?: {
    isManglik: boolean;
    percentage: number;
    report: string;
    cancelled?: boolean;
    statusLabel?: string;
  };
  panchang?: {
    day?: string;
    tithi?: string;
    nakshatra?: string;
    yog?: string;
    karan?: string;
    sunrise?: string;
    sunset?: string;
  };
  ascendantReport?: string;
  currentDasha?: Record<string, any>;
  majorDasha?: Array<Record<string, any>>;
  chartSvg?: string;
  houses: { houseNumber: number; signNumber?: number; sign: string; planets: string[]; planetSmall?: string[] }[];
  planets?: IKundliPlanet[];
  apiSource?: string;
  createdAt: Date;
  updatedAt: Date;
}

const kundliSchema = new Schema<IKundli>(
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
      lat: { type: Number },
      lon: { type: Number },
    },
    language: { type: String, default: 'English' },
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
    tithi: { type: String, default: '' },
    yog: { type: String, default: '' },
    karan: { type: String, default: '' },
    tatva: { type: String, default: '' },
    nameAlphabet: { type: String, default: '' },
    paya: { type: String, default: '' },
    manglik: {
      isManglik: { type: Boolean, default: false },
      percentage: { type: Number, default: 0 },
      report: { type: String, default: '' },
      cancelled: { type: Boolean, default: false },
      statusLabel: { type: String, default: '' },
    },
    panchang: {
      day: { type: String, default: '' },
      tithi: { type: String, default: '' },
      nakshatra: { type: String, default: '' },
      yog: { type: String, default: '' },
      karan: { type: String, default: '' },
      sunrise: { type: String, default: '' },
      sunset: { type: String, default: '' },
    },
    ascendantReport: { type: String, default: '' },
    currentDasha: { type: Schema.Types.Mixed },
    majorDasha: [{ type: Schema.Types.Mixed }],
    chartSvg: { type: String, default: '' },
    houses: [
      {
        houseNumber: Number,
        signNumber: Number,
        sign: String,
        planets: [String],
        planetSmall: [String],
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
        nakshatraPad: Number,
        house: Number,
        awastha: String,
      },
    ],
    apiSource: { type: String, default: 'astrologyapi_live' },
  },
  { timestamps: true }
);

export const Kundli = mongoose.model<IKundli>('Kundli', kundliSchema);
