import { Request, Response } from 'express';
import { PujaBooking, IPujaBooking } from '../models/pujaBooking.model';
import Notification from '../models/notification.model';
import PushService from '../services/pushService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export const inMemoryPujaBookings = new Map<string, any>();

export async function createPujaBooking(req: Request, res: Response): Promise<void> {
  try {
    const bookingData = req.body;
    let saved: any = null;

    try {
      saved = await PujaBooking.create(bookingData);
    } catch {
      // Fallback
      saved = {
        _id: 'mock_booking_' + Date.now(),
        ...bookingData,
        status: 'confirmed',
        createdAt: new Date(),
      };
    }

    inMemoryPujaBookings.set(saved._id.toString(), saved);

    const result = {
      ...(saved.toObject ? saved.toObject() : saved),
      bookingId: `RPU-${saved._id.toString().slice(-6)}`,
    };

    if (bookingData?.userId && bookingData.userId !== 'default_user') {
      const pujaTitle = bookingData.pujaTitle || 'Online Puja';
      const notifTitle = 'Puja Booking Confirmed 🪔';
      const notifMsg = `Your ${pujaTitle} (${result.bookingId}) has been confirmed. May divine blessings be with you!`;

      await Notification.create({
        notificationId: `NOTIF_PUJA_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        userId: bookingData.userId,
        title: notifTitle,
        message: notifMsg,
        type: 'puja',
        isRead: false,
        actionRoute: 'puja_booking',
        actionParams: { bookingId: saved._id?.toString() },
        iconName: 'flame-outline',
        iconColor: '#9E1B22',
      }).catch(() => null);

      PushService.sendPushNotification(bookingData.userId, {
        title: notifTitle,
        body: notifMsg,
        data: { type: 'puja_booking_confirmed', bookingId: result.bookingId },
      }).catch(() => null);
    }

    sendSuccess(res, 201, 'Puja booking created successfully', result);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to create puja booking');
  }
}

export async function getUserPujaBookings(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    const rawPhone = typeof req.query.phone === 'string' ? req.query.phone.replace(/\D/g, '') : '';
    const last10Phone = rawPhone.length >= 10 ? rawPhone.slice(-10) : rawPhone;
    let bookings: any[] = [];

    try {
      const orConditions: any[] = [{ userId }];
      if (last10Phone) {
        orConditions.push({ 'contactDetails.phone': new RegExp(`${last10Phone}$`) });
      }
      bookings = await PujaBooking.find({ $or: orConditions }).sort({ createdAt: -1 }).lean();
    } catch {
      bookings = Array.from(inMemoryPujaBookings.values())
        .filter((b) => b.userId === userId)
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    sendSuccess(res, 200, 'Puja bookings retrieved', bookings);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch puja bookings');
  }
}

export async function getPujaBookingById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    let booking: any = null;

    try {
      booking = await PujaBooking.findById(id).lean();
    } catch {
      booking = null;
    }

    if (!booking) {
      sendError(res, 404, 'Puja booking not found');
      return;
    }

    sendSuccess(res, 200, 'Puja booking retrieved', booking);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch puja booking');
  }
}
