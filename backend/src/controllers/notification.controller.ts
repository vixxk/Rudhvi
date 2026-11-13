import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import Notification from '../models/notification.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

export const getUserNotifications = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req.query.userId as string) || 'default_user';

    let notifications: any[] = [];
    if (mongoose.connection.readyState === 1) {
      notifications = await Notification.find({ userId })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean();
    }

    const unreadCount = (notifications || []).filter((n: any) => !n.isRead).length;

    return sendSuccess(res, 200, 'Notifications fetched successfully', {
      notifications: notifications || [],
      unreadCount,
    });
  } catch (error) {
    next(error);
  }
};

export const markNotificationRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      await Notification.findOneAndUpdate(
        { notificationId: id },
        { $set: { isRead: true } }
      );
    }
    return sendSuccess(res, 200, 'Notification marked as read');
  } catch (error) {
    next(error);
  }
};

export const markAllNotificationsRead = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId = 'default_user' } = req.body;
    if (mongoose.connection.readyState === 1) {
      await Notification.updateMany(
        { userId, isRead: false },
        { $set: { isRead: true } }
      );
    }
    return sendSuccess(res, 200, 'All notifications marked as read');
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      await Notification.findOneAndDelete({ notificationId: id });
    }
    return sendSuccess(res, 200, 'Notification deleted successfully');
  } catch (error) {
    next(error);
  }
};

export const createNotification = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId = 'default_user', title, message, type = 'system', actionRoute = '', actionParams = {}, iconName = 'notifications', iconColor = '#9E1B22' } = req.body;
    if (!title || !message) {
      return sendError(res, 400, 'Title and message are required');
    }

    const notificationId = `NOTIF_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
    let created = null;

    if (mongoose.connection.readyState === 1) {
      created = await Notification.create({
        notificationId,
        userId,
        title,
        message,
        type,
        actionRoute,
        actionParams,
        iconName,
        iconColor,
        isRead: false,
      });
    }

    return sendSuccess(res, 201, 'Notification created successfully', created || { notificationId, title, message });
  } catch (error) {
    next(error);
  }
};

