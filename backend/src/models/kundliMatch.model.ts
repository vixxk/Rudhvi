import mongoose, { Schema, Document } from 'mongoose';

export interface IKundliMatch extends Document {
  userId: string;
  userName?: string;
  male: {
    name: string;
    dateOfBirth: string;
    birthTime: string;
    birthPeriod: string;
    city?: string;
    state?: string;
    country?: string;
  };
  female: {
    name: string;
    dateOfBirth: string;
    birthTime: string;
    birthPeriod: string;
    city?: string;
    state?: string;
    country?: string;
  };
  totalPoints: number;
  maxPoints: number;
  minimumRequired: number;
  isCompatible: boolean;
  report: string;
  gunas: Record<string, any>;
  language: string;
  apiSource: string;
  createdAt: Date;
  updatedAt: Date;
}

const kundliMatchSchema = new Schema<IKundliMatch>(
  {
    userId: { type: String, default: 'default_user', index: true },
    userName: { type: String, default: 'Devotee' },
    male: { type: Schema.Types.Mixed, required: true },
    female: { type: Schema.Types.Mixed, required: true },
    totalPoints: { type: Number, required: true },
    maxPoints: { type: Number, default: 36 },
    minimumRequired: { type: Number, default: 18 },
    isCompatible: { type: Boolean, default: false },
    report: { type: String, default: '' },
    gunas: { type: Schema.Types.Mixed, default: {} },
    language: { type: String, default: 'English' },
    apiSource: { type: String, default: 'astrologyapi_live' },
  },
  { timestamps: true }
);

export const KundliMatch = mongoose.model<IKundliMatch>('KundliMatch', kundliMatchSchema);
export default KundliMatch;

