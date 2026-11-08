import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: 'recharge' | 'puja' | 'order' | 'consultation' | 'daily' | 'system';
  isRead: boolean;
  actionRoute?: string;
  actionParams?: Record<string, any>;
  iconName?: string;
  iconColor?: string;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    notificationId: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: {
      type: String,
      enum: ['recharge', 'puja', 'order', 'consultation', 'daily', 'system'],
      default: 'system',
      index: true,
    },
    isRead: { type: Boolean, default: false, index: true },
    actionRoute: { type: String, default: '' },
    actionParams: { type: Schema.Types.Mixed, default: {} },
    iconName: { type: String, default: 'notifications' },
    iconColor: { type: String, default: '#9E1B22' },
  },
  { timestamps: true }
);

export const Notification = mongoose.model<INotification>('Notification', notificationSchema);
export default Notification;
