import mongoose, { Schema, Document } from 'mongoose';

export interface ITemple extends Document {
  templeId: string;
  name: string;
  location: string;
  state: string;
  presidingDeity: string;
  description: string;
  imageUrl: string;
  linkedPandits: string[];
  activeServices: string[];
  rating: number;
  createdAt: Date;
  updatedAt: Date;
}

const templeSchema = new Schema<ITemple>(
  {
    templeId: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    location: { type: String, required: true },
    state: { type: String, default: 'India' },
    presidingDeity: { type: String, default: 'Lord Shiva' },
    description: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    linkedPandits: { type: [String], default: [] },
    activeServices: { type: [String], default: [] },
    rating: { type: Number, default: 4.9 },
  },
  { timestamps: true }
);

export const Temple = mongoose.model<ITemple>('Temple', templeSchema);
export default Temple;

