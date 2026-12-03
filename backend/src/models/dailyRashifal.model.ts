import mongoose, { Schema, Document } from 'mongoose';

export interface IDailyRashifalTranslation {
  overview: string;
  career: string;
  love: string;
  health: string;
  tipOfTheDay?: string;
  luckyColor?: string;
}

export interface IDailyRashifal extends Document {
  sign: string; // 'aries', 'taurus', etc.
  rashiName: string; // 'Mesha (Aries)', etc.
  date: string; // 'YYYY-MM-DD' in IST
  dayOffset: number; // -1 = yesterday, 0 = today, 1 = tomorrow
  scores: {
    finance: number;
    love: number;
    health: number;
    overall: number;
  };
  luckyNumber: number;
  luckyColor: string;
  tipOfTheDay: string;
  overview: string;
  career: string;
  love: string;
  health: string;
  emotions?: string;
  travel?: string;
  luck?: string;
  remedy?: string;
  mantra?: string;
  translations?: Record<string, IDailyRashifalTranslation>;
  source: string;
  createdAt: Date;
  updatedAt: Date;
}

const dailyRashifalSchema = new Schema<IDailyRashifal>(
  {
    sign: { type: String, required: true, lowercase: true, trim: true, index: true },
    rashiName: { type: String, required: true },
    date: { type: String, required: true, index: true },
    dayOffset: { type: Number, default: 0 },
    scores: {
      finance: { type: Number, default: 85 },
      love: { type: Number, default: 80 },
      health: { type: Number, default: 90 },
      overall: { type: Number, default: 85 },
    },
    luckyNumber: { type: Number, default: 7 },
    luckyColor: { type: String, default: 'Saffron Gold' },
    tipOfTheDay: { type: String, default: '' },
    overview: { type: String, default: '' },
    career: { type: String, default: '' },
    love: { type: String, default: '' },
    health: { type: String, default: '' },
    emotions: { type: String, default: '' },
    travel: { type: String, default: '' },
    luck: { type: String, default: '' },
    remedy: { type: String, default: '' },
    mantra: { type: String, default: '' },
    translations: { type: Schema.Types.Mixed, default: {} },
    source: { type: String, default: 'astrologyapi_live' },
  },
  { timestamps: true }
);

dailyRashifalSchema.index({ sign: 1, date: 1, dayOffset: 1 }, { unique: true });

export const DailyRashifal = mongoose.model<IDailyRashifal>('DailyRashifal', dailyRashifalSchema);
