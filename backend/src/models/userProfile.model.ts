import mongoose, { Schema, Document } from 'mongoose';

export interface IBirthPlace {
  city: string;
  district: string;
  state: string;
  pincode: string;
  country: string;
}

export interface IDeliveryAddress {
  fullName: string;
  addressLine1: string;
  addressLine2: string;
  city: string;
  district: string;
  state: string;
  pincode: string;
  country: string;
  phoneNumber: string;
}

export interface IUserProfile extends Document {
  userId: string;
  fullName: string;
  countryCode: string;
  mobileNumber: string;
  isMobileVerified: boolean;
  email: string;
  whatsAppCountryCode: string;
  whatsAppNumber: string;
  isSameAsMobile: boolean;
  gender: string;
  preferredLanguage: string;
  avatarUrl: string;
  dateOfBirth: string;
  birthTime: string;
  birthPeriod: 'AM' | 'PM';
  birthPlace: IBirthPlace;
  gotra: string;
  maritalStatus?: string;
  occupation?: string;
  rashi?: string;
  nakshatra?: string;
  lagna?: string;
  manglikStatus?: string;
  primaryConcern?: string;
  deliveryAddress: IDeliveryAddress;
  walletBalance: number;
  pushToken?: string;
  createdAt: Date;
  updatedAt: Date;
}

const userProfileSchema = new Schema<IUserProfile>(
  {
    userId: {
      type: String,
      default: 'default_user',
      index: true,
    },
    fullName: {
      type: String,
      trim: true,
      default: '',
    },
    countryCode: {
      type: String,
      default: '+91',
    },
    mobileNumber: {
      type: String,
      trim: true,
      default: '',
    },
    isMobileVerified: {
      type: Boolean,
      default: false,
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      default: '',
    },
    whatsAppCountryCode: {
      type: String,
      default: '+91',
    },
    whatsAppNumber: {
      type: String,
      trim: true,
      default: '',
    },
    isSameAsMobile: {
      type: Boolean,
      default: false,
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other', 'Prefer not to say', ''],
      default: '',
    },
    preferredLanguage: {
      type: String,
      default: 'English',
    },
    avatarUrl: {
      type: String,
      default: '',
    },
    dateOfBirth: {
      type: String,
      default: '',
    },
    birthTime: {
      type: String,
      default: '',
    },
    birthPeriod: {
      type: String,
      enum: ['AM', 'PM'],
      default: 'AM',
    },
    birthPlace: {
      city: { type: String, default: '' },
      district: { type: String, default: '' },
      state: { type: String, default: '' },
      pincode: { type: String, default: '' },
      country: { type: String, default: 'India' },
    },
    gotra: {
      type: String,
      trim: true,
      default: '',
    },
    maritalStatus: {
      type: String,
      default: '',
    },
    occupation: {
      type: String,
      default: '',
    },
    rashi: {
      type: String,
      default: '',
    },
    nakshatra: {
      type: String,
      default: '',
    },
    lagna: {
      type: String,
      default: '',
    },
    manglikStatus: {
      type: String,
      default: '',
    },
    primaryConcern: {
      type: String,
      default: '',
    },
    deliveryAddress: {
      fullName: { type: String, default: '' },
      addressLine1: { type: String, default: '' },
      addressLine2: { type: String, default: '' },
      city: { type: String, default: '' },
      district: { type: String, default: '' },
      state: { type: String, default: '' },
      pincode: { type: String, default: '' },
      country: { type: String, default: 'India' },
      phoneNumber: { type: String, default: '' },
    },
    walletBalance: {
      type: Number,
      default: 0,
    },
    pushToken: {
      type: String,
      default: '',
    },
  },
  {
    timestamps: true,
  }
);

export const UserProfile = mongoose.model<IUserProfile>('UserProfile', userProfileSchema);
export default UserProfile;
