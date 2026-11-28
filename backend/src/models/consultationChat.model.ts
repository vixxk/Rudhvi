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
  status: 'active' | 'completed' | 'pending' | 'rejected' | 'scheduled' | 'cancelled';
  topic?: string;
  rejectionReason?: string;
  ratePerMin: number;
  messages: IConsultationMessage[];
  startedAt?: Date;
  endedAt?: Date;
  connectedAt?: Date;
  lastDeductionTime?: Date;
  isAccepted?: boolean;
  roomId?: string;
  agoraAppId?: string;
  agoraChannel?: string;
  callEndedReason?: string;
  totalMinutes?: number;
  totalBilled?: number;
  scheduledDate?: string;
  scheduledTimeSlot?: string;
  scheduledFor?: Date;
  reminder30MinSent?: boolean;
  reminder30MinSentAt?: Date;
  astrologerRepliedAt?: Date;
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
      enum: ['active', 'completed', 'pending', 'rejected', 'scheduled', 'cancelled'],
      default: 'pending',
      index: true,
    },
    topic: {
      type: String,
      default: 'General Janam Kundli Guidance',
    },
    rejectionReason: {
      type: String,
      default: '',
    },
    ratePerMin: {
      type: Number,
      default: 25,
    },
    messages: [consultationMessageSchema],
    startedAt: {
      type: Date,
    },
    endedAt: {
      type: Date,
    },
    connectedAt: {
      type: Date,
    },
    lastDeductionTime: {
      type: Date,
    },
    isAccepted: {
      type: Boolean,
      default: false,
    },
    roomId: {
      type: String,
      default: '',
    },
    agoraAppId: {
      type: String,
      default: '',
    },
    agoraChannel: {
      type: String,
      default: '',
    },
    callEndedReason: {
      type: String,
      default: '',
    },
    totalMinutes: {
      type: Number,
      default: 0,
    },
    totalBilled: {
      type: Number,
      default: 0,
    },
    scheduledDate: {
      type: String,
      default: '',
    },
    scheduledTimeSlot: {
      type: String,
      default: '',
    },
    scheduledFor: {
      type: Date,
    },
    reminder30MinSent: {
      type: Boolean,
      default: false,
      index: true,
    },
    reminder30MinSentAt: {
      type: Date,
    },
    astrologerRepliedAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

export const ConsultationSession = mongoose.model<IConsultationSession>(
  'ConsultationSession',
  consultationSessionSchema
);
export default ConsultationSession;

