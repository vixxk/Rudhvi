import mongoose, { Schema, Document } from 'mongoose';

export interface IMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  time: string;
  timestamp: Date;
  source?: string;
  externalMessageId?: string;
}

export interface IAiChatSession extends Document {
  userId: string;
  userName?: string;
  userPhone?: string;
  astrologerName: string;
  astrologerSpecialty?: string;
  language: string;
  externalSid?: string;
  birthDetails?: {
    name?: string;
    dateOfBirth?: string;
    birthTime?: string;
    birthPeriod?: string;
    city?: string;
    state?: string;
    country?: string;
    gender?: string;
  };
  apiSource: string;
  freeTrialDurationSeconds: number;
  secondsUsed: number;
  ratePerMin: number;
  paidSecondsUsed: number;
  billedMinutes: number;
  totalBilled: number;
  paidCycle: number;
  currentCycleMinutes: number;
  currentCycleBilled: number;
  billingStatus: 'free_trial' | 'active_paid' | 'paused_low_balance' | 'ended';
  paidStartedAt?: Date;
  isUnlocked: boolean;
  unlockPrice: number;
  totalMessagesCount: number;
  lastMessageAt?: Date;
  messages: IMessage[];
  createdAt: Date;
  updatedAt: Date;
}

const messageSchema = new Schema<IMessage>({
  id: { type: String, required: true },
  sender: { type: String, enum: ['user', 'ai'], required: true },
  text: { type: String, required: true },
  time: { type: String, default: '09:40' },
  timestamp: { type: Date, default: Date.now },
  source: { type: String, default: 'astrologyapi_chat_live' },
  externalMessageId: { type: String, default: '' },
});

const aiChatSessionSchema = new Schema<IAiChatSession>(
  {
    userId: {
      type: String,
      default: 'default_user',
      index: true,
    },
    userName: {
      type: String,
      default: 'Devotee',
    },
    userPhone: {
      type: String,
      default: '',
    },
    astrologerName: {
      type: String,
      default: 'Rishi Vedant',
      index: true,
    },
    astrologerSpecialty: {
      type: String,
      default: 'Vedic Astrology & Kundli AI',
    },
    language: {
      type: String,
      default: 'English',
    },
    externalSid: {
      type: String,
      default: '',
    },
    birthDetails: {
      name: { type: String, default: '' },
      dateOfBirth: { type: String, default: '' },
      birthTime: { type: String, default: '' },
      birthPeriod: { type: String, default: 'AM' },
      city: { type: String, default: '' },
      state: { type: String, default: '' },
      country: { type: String, default: 'India' },
      gender: { type: String, default: '' },
    },
    apiSource: {
      type: String,
      default: 'astrologyapi_chat_live',
    },
    freeTrialDurationSeconds: {
      type: Number,
      default: 120,
    },
    secondsUsed: {
      type: Number,
      default: 0,
    },
    ratePerMin: {
      type: Number,
      default: 15,
    },
    paidSecondsUsed: {
      type: Number,
      default: 0,
    },
    billedMinutes: {
      type: Number,
      default: 0,
    },
    totalBilled: {
      type: Number,
      default: 0,
    },
    paidCycle: {
      type: Number,
      default: 1,
    },
    currentCycleMinutes: {
      type: Number,
      default: 0,
    },
    currentCycleBilled: {
      type: Number,
      default: 0,
    },
    billingStatus: {
      type: String,
      enum: ['free_trial', 'active_paid', 'paused_low_balance', 'ended'],
      default: 'free_trial',
    },
    paidStartedAt: {
      type: Date,
    },
    isUnlocked: {
      type: Boolean,
      default: false,
    },
    unlockPrice: {
      type: Number,
      default: 19,
    },
    totalMessagesCount: {
      type: Number,
      default: 0,
    },
    lastMessageAt: {
      type: Date,
      default: Date.now,
    },
    messages: [messageSchema],
  },
  {
    timestamps: true,
  }
);

aiChatSessionSchema.index({ userId: 1, astrologerName: 1 });

export const AiChatSession = mongoose.model<IAiChatSession>('AiChatSession', aiChatSessionSchema);
export default AiChatSession;
