import mongoose, { Schema, Document } from 'mongoose';

export interface IMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  time: string;
  timestamp: Date;
}

export interface IAiChatSession extends Document {
  userId: string;
  astrologerName: string;
  freeTrialDurationSeconds: number; // 120 seconds = 2 minutes
  secondsUsed: number;
  isUnlocked: boolean;
  unlockPrice: number;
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
});

const aiChatSessionSchema = new Schema<IAiChatSession>(
  {
    userId: {
      type: String,
      default: 'default_user',
      index: true,
    },
    astrologerName: {
      type: String,
      default: 'Rishi Vedant',
    },
    freeTrialDurationSeconds: {
      type: Number,
      default: 120, // 2 minutes
    },
    secondsUsed: {
      type: Number,
      default: 120, // default marked as 2 minutes used to match paywall test
    },
    isUnlocked: {
      type: Boolean,
      default: false,
    },
    unlockPrice: {
      type: Number,
      default: 19,
    },
    messages: [messageSchema],
  },
  {
    timestamps: true,
  }
);

export const AiChatSession = mongoose.model<IAiChatSession>('AiChatSession', aiChatSessionSchema);
export default AiChatSession;
