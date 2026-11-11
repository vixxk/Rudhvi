import mongoose, { Schema, Document } from 'mongoose';

export interface IPandit extends Document {
  panditId: string;
  initials: string;
  name: string;
  phone: string;
  whatsapp: string;
  email: string;
  experienceYears: number;
  linkedTemples: string[];
  activeServices: string[];
  kycStatus: 'Approved' | 'Pending KYC' | 'Correction' | 'Rejected';
  kycStatusClass: string;
  assignments: string;
  aadhaarVerified: boolean;
  panVerified: boolean;
  policeVerificationDone: boolean;
  bankAccountVerified: boolean;
  allowedToReceiveBooking: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const panditSchema = new Schema<IPandit>(
  {
    panditId: { type: String, required: true, unique: true, index: true },
    initials: { type: String, default: 'PS' },
    name: { type: String, required: true, trim: true },
    phone: { type: String, default: '' },
    whatsapp: { type: String, default: '' },
    email: { type: String, default: '' },
    experienceYears: { type: Number, default: 5 },
    linkedTemples: { type: [String], default: [] },
    activeServices: { type: [String], default: [] },
    kycStatus: {
      type: String,
      enum: ['Approved', 'Pending KYC', 'Correction', 'Rejected'],
      default: 'Approved',
    },
    kycStatusClass: { type: String, default: 'status-ready' },
    assignments: { type: String, default: '0 this month' },
    aadhaarVerified: { type: Boolean, default: true },
    panVerified: { type: Boolean, default: true },
    policeVerificationDone: { type: Boolean, default: true },
    bankAccountVerified: { type: Boolean, default: true },
    allowedToReceiveBooking: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const Pandit = mongoose.model<IPandit>('Pandit', panditSchema);
export default Pandit;

