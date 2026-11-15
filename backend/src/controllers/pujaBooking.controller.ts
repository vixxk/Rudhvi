import { Request, Response } from 'express';
import { PujaBooking, IPujaBooking } from '../models/pujaBooking.model';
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
