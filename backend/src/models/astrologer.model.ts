import mongoose, { Schema, Document } from 'mongoose';

export type AstrologerType = 'verified' | 'ai';

export interface IAstrologer extends Document {
  name: string;
  prefix?: string; // Acharya, Pandit, Jyotish, Dr., Guru
  type: AstrologerType;
  avatarUrl: string;
  isVerified: boolean;
  isTopRated: boolean;
  isOnline: boolean;
  skills: string[]; // e.g., ["Vedic Astrology", "Kundli", "Love", "Marriage"]
  categories: string[]; // ["all", "love", "career", "marriage", "finance", "health"]
  languages: string[]; // ["Hindi", "English", "Bengali"]
  experienceYears: number;
  rating: number;
  reviewCount: number;
  pricePerMin: number;
  isFree: boolean;
  callEnabled: boolean;
  chatEnabled: boolean;
  bio?: string;
  waitMinutes?: number;
  createdAt: Date;
  updatedAt: Date;
}

const astrologerSchema = new Schema<IAstrologer>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
    },
    prefix: {
      type: String,
      trim: true,
      default: '',
    },
    type: {
      type: String,
      enum: ['verified', 'ai'],
      required: true,
      index: true,
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isTopRated: {
      type: Boolean,
      default: false,
    },
    isOnline: {
      type: Boolean,
      default: true,
    },
    skills: {
      type: [String],
      default: [],
    },
    categories: {
      type: [String],
      default: ['all'],
      index: true,
    },
    languages: {
      type: [String],
      default: ['Hindi', 'English'],
    },
    experienceYears: {
      type: Number,
      default: 5,
    },
    rating: {
      type: Number,
      default: 4.8,
    },
    reviewCount: {
      type: Number,
      default: 1000,
    },
    pricePerMin: {
      type: Number,
      default: 15,
    },
    isFree: {
      type: Boolean,
      default: false,
    },
    callEnabled: {
      type: Boolean,
      default: true,
    },
    chatEnabled: {
      type: Boolean,
      default: true,
    },
    bio: {
      type: String,
      default: '',
    },
    waitMinutes: {
      type: Number,
      default: 0,
    },
  },
  {
    timestamps: true,
  }
);

export const Astrologer = mongoose.model<IAstrologer>('Astrologer', astrologerSchema);
export default Astrologer;
