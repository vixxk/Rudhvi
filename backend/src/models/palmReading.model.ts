import mongoose, { Schema, Document } from 'mongoose';

export interface IPalmReading extends Document {
  userId: string;
  userName: string;
  userPhone?: string;
  handSide: 'left' | 'right';
  imageUrl: string;
  externalPalmId?: string;
  language: string;
  status: 'completed' | 'failed';
  errorMessage?: string;
  handType?: {
    shape?: string;
    element?: string;
    skinTexture?: string;
    elasticity?: string;
  };
  majorLines?: {
    heartLine?: Record<string, any>;
    headLine?: Record<string, any>;
    lifeLine?: Record<string, any>;
    fateLine?: Record<string, any>;
  };
  minorLines?: Record<string, any>;
  mounts?: Record<string, any>;
  fingers?: {
    generalLength?: string;
    spacing?: string;
  };
  summary?: {
    overall: string;
    categories: {
      personality?: string;
      career?: string;
      money?: string;
      love?: string;
      marriage?: string;
      health?: string;
      challenges?: string;
      luck?: string;
    };
  };
  apiSource: string;
  createdAt: Date;
  updatedAt: Date;
}

const palmReadingSchema = new Schema<IPalmReading>(
  {
    userId: { type: String, default: 'default_user', index: true },
    userName: { type: String, default: 'Devotee' },
    userPhone: { type: String, default: '' },
    handSide: { type: String, enum: ['left', 'right'], default: 'left' },
    imageUrl: { type: String, default: '' },
    externalPalmId: { type: String, default: '', index: true },
    language: { type: String, default: 'English' },
    status: { type: String, enum: ['completed', 'failed'], default: 'completed' },
    errorMessage: { type: String, default: '' },
    handType: {
      shape: { type: String, default: '' },
      element: { type: String, default: '' },
      skinTexture: { type: String, default: '' },
      elasticity: { type: String, default: '' },
    },
    majorLines: {
      type: Schema.Types.Mixed,
      default: {},
    },
    minorLines: {
      type: Schema.Types.Mixed,
      default: {},
    },
    mounts: {
      type: Schema.Types.Mixed,
      default: {},
    },
    fingers: {
      generalLength: { type: String, default: '' },
      spacing: { type: String, default: '' },
    },
    summary: {
      overall: { type: String, default: '' },
      categories: {
        personality: { type: String, default: '' },
        career: { type: String, default: '' },
        money: { type: String, default: '' },
        love: { type: String, default: '' },
        marriage: { type: String, default: '' },
        health: { type: String, default: '' },
        challenges: { type: String, default: '' },
        luck: { type: String, default: '' },
      },
    },
    apiSource: { type: String, default: 'astrologyapi_vision_live' },
  },
  { timestamps: true }
);

export const PalmReading = mongoose.model<IPalmReading>('PalmReading', palmReadingSchema);
export default PalmReading;

