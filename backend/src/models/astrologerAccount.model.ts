import mongoose, { Schema, Document } from 'mongoose';

export interface IAstrologerAccount extends Document {
  email: string;
  passwordHash?: string;
  name: string;
  displayName?: string;
  phone: string;
  gender?: string;
  experience?: number;
  city?: string;
  state?: string;
  country?: string;
  pincode?: string;
  specializations: string[];
  languages: string[];
  consultationCategories: string[];
  primarySpecialization?: string;
  primaryLanguage?: string;
  learningBackground?: string;
  bio?: string;
  idType?: string;
  idNumber?: string;
  idProofUploaded?: boolean;
  payoutUpiId?: string;
  bankAccountNumber?: string;
  bankIfscCode?: string;
  accountHolder?: string;
  pricing: {
    chatRate: number;
    callRate: number;
    videoRate: number;
  };
  isVerified: boolean;
  isOnline: boolean;
  kycStatus: 'Uploaded' | 'Verified' | 'Correction' | 'Rejected' | 'Pending';
  status: 'submitted' | 'pending_verification' | 'action_required' | 'approved' | 'rejected' | 'suspended' | 'active';
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const astrologerAccountSchema = new Schema<IAstrologerAccount>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: {
      type: String,
      default: 'pending_setup_after_approval',
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    displayName: {
      type: String,
      default: '',
      trim: true,
    },
    phone: {
      type: String,
      default: '',
    },
    gender: {
      type: String,
      default: 'Male',
    },
    experience: {
      type: Number,
      default: 5,
    },
    city: {
      type: String,
      default: '',
    },
    state: {
      type: String,
      default: '',
    },
    country: {
      type: String,
      default: 'India',
    },
    pincode: {
      type: String,
      default: '',
    },
    specializations: {
      type: [String],
      default: ['Vedic Astrology'],
    },
    languages: {
      type: [String],
      default: ['Hindi', 'English'],
    },
    consultationCategories: {
      type: [String],
      default: ['Love & Relationships', 'Career & Business'],
    },
    primarySpecialization: {
      type: String,
      default: 'Vedic Astrology',
    },
    primaryLanguage: {
      type: String,
      default: 'Hindi',
    },
    learningBackground: {
      type: String,
      default: 'Traditional Gurukul & Vedic lineage training',
    },
    bio: {
      type: String,
      default: '',
    },
    idType: {
      type: String,
      default: 'Aadhaar Card',
    },
    idNumber: {
      type: String,
      default: '',
    },
    idProofUploaded: {
      type: Boolean,
      default: true,
    },
    payoutUpiId: {
      type: String,
      default: '',
    },
    bankAccountNumber: {
      type: String,
      default: '',
    },
    bankIfscCode: {
      type: String,
      default: '',
    },
    accountHolder: {
      type: String,
      default: '',
    },
    pricing: {
      chatRate: { type: Number, default: 25 },
      callRate: { type: Number, default: 35 },
      videoRate: { type: Number, default: 50 },
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    kycStatus: {
      type: String,
      enum: ['Uploaded', 'Verified', 'Correction', 'Rejected', 'Pending'],
      default: 'Uploaded',
    },
    status: {
      type: String,
      enum: [
        'submitted',
        'pending_verification',
        'action_required',
        'approved',
        'rejected',
        'suspended',
        'active',
      ],
      default: 'submitted',
    },
    lastLoginAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

export const AstrologerAccount = mongoose.model<IAstrologerAccount>(
  'AstrologerAccount',
  astrologerAccountSchema
);
export default AstrologerAccount;
