import { Request, Response } from 'express';
import { PujaBooking, IPujaBooking } from '../models/pujaBooking.model';
import { PujaConfig } from '../models/pujaConfig.model';
import { isBookingDeadlinePassed } from './pujaCatalog.controller';
import { createSubscriptionRecord } from './chadhavaSubscription.controller';
import { evaluateCoupon, recordCouponRedemption } from '../services/couponEngine.service';
import Notification from '../models/notification.model';
import PushService from '../services/pushService';
import sseService from '../services/sseService';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { sanitizeAndValidateDevotees } from '../utils/devoteeValidation';

export const inMemoryPujaBookings = new Map<string, any>();

export async function createPujaBooking(req: Request, res: Response): Promise<void> {
  try {
    const bookingData = req.body || {};

    const devoteeCheck = sanitizeAndValidateDevotees(bookingData.devotees);
    if (!devoteeCheck.valid) {
      sendError(res, 400, devoteeCheck.errorMessage || "Minimum 1 devotee's details are required.");
      return;
    }
    bookingData.devotees = devoteeCheck.devotees;

    // Enforce booking deadline if pujaId is provided
    if (bookingData.pujaId) {
      const targetPuja = await PujaConfig.findOne({ pujaId: String(bookingData.pujaId) }).lean();
      if (targetPuja && (isBookingDeadlinePassed(targetPuja.bookingDeadline) || targetPuja.publishing?.acceptBookings === false)) {
        sendError(res, 400, 'Booking closed');
        return;
      }
    }

    // Validate coupon if provided
    const couponCode = String(bookingData.couponCode || '').trim().toUpperCase();
    if (couponCode) {
      const subtotal = Number(bookingData.totalAmount || 0) + Number(bookingData.discountAmount || 0);
      const couponEval = await evaluateCoupon({
        code: couponCode,
        contextType: bookingData.moduleType === 'chadhava' ? 'chadhava' : 'puja',
        items: [
          {
            id: String(bookingData.pujaId || bookingData.selectedPackage?.id || 'puja'),
            title: bookingData.pujaTitle,
            price: subtotal,
            quantity: 1,
          },
        ],
        subtotal,
        userId: bookingData.userId,
        userPhone: bookingData.contactDetails?.phone,
      });
      if (!couponEval.valid) {
        sendError(res, 400, couponEval.reasonMessage || 'Coupon is invalid');
        return;
      }
      bookingData.discountAmount = couponEval.discountAmount;
      bookingData.totalAmount = Math.max(0, subtotal - couponEval.discountAmount);
      bookingData.couponCode = couponCode;
    }

    const isChadhava = bookingData.moduleType === 'chadhava';
    if (!bookingData.fulfilmentStatus) {
      bookingData.fulfilmentStatus = 'Confirmed';
    }
    if (!Array.isArray(bookingData.auditActivity) || bookingData.auditActivity.length === 0) {
      bookingData.auditActivity = [
        {
          action: isChadhava ? 'Chadhava offering confirmed' : 'Puja booking confirmed',
          actor: 'System',
          timestamp: new Date(),
        },
      ];
    }

    let saved: any = null;

    try {
      saved = await PujaBooking.create(bookingData);
    } catch {
      // Fallback
      saved = {
        _id: 'mock_booking_' + Date.now(),
        ...bookingData,
        status: 'confirmed',
        fulfilmentStatus: 'Confirmed',
        createdAt: new Date(),
      };
    }

    if (couponCode) {
      await recordCouponRedemption({
        code: couponCode,
        userId: bookingData.userId,
        userPhone: bookingData.contactDetails?.phone,
        orderId: String(saved._id),
      });
    }

    // Create Chadhava subscriptions for any recurring Chadhava lines
    if (bookingData.moduleType === 'chadhava' && Array.isArray(bookingData.selectedPackages)) {
      const subLines = bookingData.selectedPackages.filter((line: any) => line?.purchaseType === 'subscription');
      for (const line of subLines) {
        const lineCycle = line.billingCycle || 'Monthly';
        await createSubscriptionRecord({
          userId: String(bookingData.userId || 'default_user'),
          customerPhone: bookingData.contactDetails?.phone,
          customerName: bookingData.devotees?.[0]?.name,
          chadhavaId: String(line.id || bookingData.pujaId || bookingData.pujaTitle || 'chadhava'),
          chadhavaTitle: String(line.name || bookingData.pujaTitle || 'Chadhava'),
          chadhavaImage: String(line.image || bookingData.chadhavaImage || ''),
          packageId: String(line.id || bookingData.pujaId || 'chadhava'),
          packageName: `${lineCycle} Chadhava`,
          quantity: Number(line.quantity || 1),
          unitPrice: Number(line.price || 0),
          billingCycle: lineCycle,
        }).catch(() => null);
      }
    }

    inMemoryPujaBookings.set(saved._id.toString(), saved);

    const result = {
      ...(saved.toObject ? saved.toObject() : saved),
      bookingId: `${isChadhava ? 'CHD' : 'RPU'}-${saved._id.toString().slice(-6)}`,
    };

    if (bookingData?.userId && bookingData.userId !== 'default_user') {
      const pujaTitle = bookingData.pujaTitle || (isChadhava ? 'Temple Chadhava' : 'Online Puja');
      const notifTitle = isChadhava ? 'Sacred Chadhava Confirmed 🙏' : 'Sacred Puja Booked 🙏';
      const notifMsg = isChadhava
        ? `Your ${pujaTitle} offering (#${result.bookingId}) has been received. Track Sankalp & darshan updates anytime in My Chadhavas.`
        : `Your ${pujaTitle} booking (#${result.bookingId}) is confirmed. Verified temple priests will perform your Sankalp on the scheduled date.`;

      await Notification.create({
        notificationId: `NOTIF_${isChadhava ? 'CHAD' : 'PUJA'}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        userId: bookingData.userId,
        title: notifTitle,
        message: notifMsg,
        type: 'puja',
        isRead: false,
        actionRoute: isChadhava ? 'my_offerings' : 'puja_booking',
        actionParams: {
          bookingId: saved._id?.toString(),
          moduleType: isChadhava ? 'chadhava' : 'puja',
        },
        iconName: isChadhava ? 'flower-outline' : 'sparkles-outline',
        iconColor: '#9E1B22',
      }).catch(() => null);

      sseService.notifyUser(bookingData.userId, {
        type: isChadhava ? 'chadhava_status_update' : 'puja_status_update',
        bookingId: saved._id?.toString(),
        status: 'Confirmed',
        title: notifTitle,
        message: notifMsg,
      }).catch(() => null);

      PushService.sendPushNotification(bookingData.userId, {
        title: notifTitle,
        body: notifMsg,
        data: {
          type: isChadhava ? 'chadhava_booking_confirmed' : 'puja_booking_confirmed',
          actionRoute: isChadhava ? 'my_offerings' : 'puja_booking',
          bookingId: saved._id?.toString(),
          moduleType: isChadhava ? 'chadhava' : 'puja',
        },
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
