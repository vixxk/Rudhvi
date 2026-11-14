import mongoose, { Schema, Document } from 'mongoose';

export interface IAstrologerAccount extends Document {
  email: string;
  passwordHash?: string;
  name: string;
  displayName?: string;
  phone: string;
  whatsappNumber?: string;
  avatarUrl?: string;
  profilePhoto?: string;
  dob?: string;
  gender?: string;
  experience?: number;
  city?: string;
  district?: string;
  state?: string;
  country?: string;
  pincode?: string;
  specializations: string[];
  languages: string[];
  consultationCategories: string[];
  primarySpecialization?: string;
  primaryLanguage?: string;
  learningBackground?: string;
  guruInstitute?: string;
  educationQualification?: string;
  workedOnOtherPlatform?: boolean;
  platformName?: string;
  certificateName?: string;
  certificateUrl?: string;
  idDocumentName?: string;
  idDocumentUrl?: string;
  idDocumentBackName?: string;
  idDocumentBackUrl?: string;
  aadhaarFrontUrl?: string;
  aadhaarBackUrl?: string;
  bio?: string;
  idType?: string;
  idNumber?: string;
  idProofUploaded?: boolean;
  payoutUpiId?: string;
  bankAccountNumber?: string;
  bankIfscCode?: string;
  accountHolder?: string;
  selectedSlots?: string[];
  maxHoursPerDay?: string;
  pricing: {
    chatRate: number;
    callRate: number;
    videoRate: number;
  };
  totalEarnings?: number;
  walletBalance?: number;
  completedConsultations?: number;
  isVerified: boolean;
  isOnline: boolean;
  isBusy?: boolean;
  busySince?: Date | null;
  pushToken?: string;
  isBanned?: boolean;
  kycStatus: 'Uploaded' | 'Verified' | 'Correction' | 'Rejected' | 'Pending' | 'Banned';
  status: 'submitted' | 'pending_verification' | 'action_required' | 'approved' | 'rejected' | 'suspended' | 'active' | 'banned';
  lastLoginAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const astrologerAccountSchema = new Schema<IAstrologerAccount>(
  {
    email: {
      type: String,
      required: false,
      default: '',
      lowercase: true,
      trim: true,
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
    whatsappNumber: {
      type: String,
      default: '',
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    profilePhoto: {
      type: String,
      default: '',
    },
    dob: {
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
    district: {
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
      default: '',
    },
    guruInstitute: {
      type: String,
      default: '',
    },
    educationQualification: {
      type: String,
      default: '',
    },
    workedOnOtherPlatform: {
      type: Boolean,
      default: false,
    },
    platformName: {
      type: String,
      default: '',
    },
    certificateName: {
      type: String,
      default: '',
    },
    certificateUrl: {
      type: String,
      default: '',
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
      default: false,
    },
    idDocumentName: {
      type: String,
      default: '',
    },
    idDocumentUrl: {
      type: String,
      default: '',
    },
    idDocumentBackName: {
      type: String,
      default: '',
    },
    idDocumentBackUrl: {
      type: String,
      default: '',
    },
    aadhaarFrontUrl: {
      type: String,
      default: '',
    },
    aadhaarBackUrl: {
      type: String,
      default: '',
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
    selectedSlots: {
      type: [String],
      default: [],
    },
    maxHoursPerDay: {
      type: String,
      default: '',
    },
    pricing: {
      chatRate: { type: Number, default: 25 },
      callRate: { type: Number, default: 35 },
      videoRate: { type: Number, default: 50 },
    },
    totalEarnings: {
      type: Number,
      default: 0,
    },
    walletBalance: {
      type: Number,
      default: 0,
    },
    completedConsultations: {
      type: Number,
      default: 0,
    },
    isVerified: {
      type: Boolean,
      default: false,
    },
    isOnline: {
      type: Boolean,
      default: false,
    },
    isBusy: {
      type: Boolean,
      default: false,
    },
    busySince: {
      type: Date,
      default: null,
    },
    pushToken: {
      type: String,
      default: '',
    },
    isBanned: {
      type: Boolean,
      default: false,
    },
    kycStatus: {
      type: String,
      enum: ['Uploaded', 'Verified', 'Correction', 'Rejected', 'Pending', 'Banned'],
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
        'banned',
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
