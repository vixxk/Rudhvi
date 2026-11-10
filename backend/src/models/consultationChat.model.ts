import mongoose, { Schema, Document } from 'mongoose';

export interface IConsultationMessage {
  id: string;
  senderId: string;
  senderRole: 'user' | 'astrologer';
  senderName: string;
  text: string;
  time: string;
  timestamp: Date;
}

export interface IConsultationSession extends Document {
  consultationId: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  astrologerId: string;
  astrologerName: string;
  astrologerAvatar?: string;
  channel: 'chat' | 'audio' | 'video';
  status: 'active' | 'completed' | 'pending';
  ratePerMin: number;
  messages: IConsultationMessage[];
  startedAt: Date;
  endedAt?: Date;
  totalMinutes?: number;
  totalBilled?: number;
  createdAt: Date;
  updatedAt: Date;
}

const consultationMessageSchema = new Schema<IConsultationMessage>({
  id: { type: String, required: true },
  senderId: { type: String, required: true },
  senderRole: { type: String, enum: ['user', 'astrologer'], required: true },
  senderName: { type: String, required: true },
  text: { type: String, required: true },
  time: { type: String, default: '10:00 AM' },
  timestamp: { type: Date, default: Date.now },
});

const consultationSessionSchema = new Schema<IConsultationSession>(
  {
    consultationId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: String,
      required: true,
      index: true,
    },
    userName: {
      type: String,
      default: 'Devotee',
    },
    userAvatar: {
      type: String,
      default: '',
    },
    astrologerId: {
      type: String,
      required: true,
      index: true,
    },
    astrologerName: {
      type: String,
      required: true,
    },
    astrologerAvatar: {
      type: String,
      default: '/assets/astrologers/verified_acharya.jpg',
    },
    channel: {
      type: String,
      enum: ['chat', 'audio', 'video'],
      default: 'chat',
    },
    status: {
      type: String,
      enum: ['active', 'completed', 'pending'],
      default: 'active',
      index: true,
    },
    ratePerMin: {
      type: Number,
      default: 25,
    },
    messages: [consultationMessageSchema],
    startedAt: {
      type: Date,
      default: Date.now,
    },
    endedAt: {
      type: Date,
    },
    totalMinutes: {
      type: Number,
      default: 0,
    },
    totalBilled: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

export const ConsultationSession = mongoose.model<IConsultationSession>(
  'ConsultationSession',
  consultationSessionSchema
);
export default ConsultationSession;

