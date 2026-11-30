import mongoose, { Document, Schema } from 'mongoose';

export interface IFeedback extends Document {
  userId?: string;
  userName?: string;
  userPhone?: string;
  userEmail?: string;
  userRole?: 'devotee' | 'astrologer';
  type: 'feedback' | 'suggestion';
  category: string;
  rating?: number;
  message: string;
  status: 'New' | 'Reviewed' | 'Resolved';
  adminNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const feedbackSchema = new Schema<IFeedback>(
  {
    userId: { type: String, default: 'anonymous' },
    userName: { type: String, default: 'Devotee Customer' },
    userPhone: { type: String, default: '' },
    userEmail: { type: String, default: '' },
    userRole: { type: String, enum: ['devotee', 'astrologer'], default: 'devotee' },
    type: { type: String, enum: ['feedback', 'suggestion'], default: 'suggestion' },
    category: { type: String, default: 'General Suggestion' },
    rating: { type: Number, default: 5 },
    message: { type: String, required: true },
    status: { type: String, enum: ['New', 'Reviewed', 'Resolved'], default: 'New' },
    adminNotes: { type: String, default: '' },
  },
  { timestamps: true }
);

export const Feedback = mongoose.model<IFeedback>('Feedback', feedbackSchema);
export default Feedback;

