import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { DailyRashifal } from '../models/dailyRashifal.model';
import { Kundli } from '../models/kundli.model';
import { runDailyRashifalJob, ALL_ZODIAC_SIGNS } from '../jobs/rashifalCron';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { getISTDateKey } from '../utils/timeUtils';

export async function getAdminRashifalCronStatus(req: Request, res: Response): Promise<void> {
  try {
    const todayStr = getISTDateKey();
    let totalCached = 0;
    let todayCached = 0;
    let lastRecord: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        totalCached = await DailyRashifal.countDocuments();
        todayCached = await DailyRashifal.countDocuments({ date: todayStr, dayOffset: 0 });
        lastRecord = await DailyRashifal.findOne().sort({ updatedAt: -1 }).lean();
      } catch {}
    }

    // Compute next scheduled run: 00:05 AM IST
    const now = new Date();
    const nextRun = new Date(now);
    nextRun.setDate(nextRun.getDate() + 1);
    nextRun.setHours(0, 5, 0, 0);

    const statusData = {
      jobName: 'Daily Vedic Rashifal Batch Generator',
      cronExpression: '5 0 * * *',
      scheduleDescription: 'Every night at 00:05 AM IST',
      timezone: 'Asia/Kolkata (IST)',
      status: 'active',
      isHealthy: todayCached >= ALL_ZODIAC_SIGNS.length,
      todayDate: todayStr,
      todayCachedSigns: todayCached,
      expectedSignsPerDay: ALL_ZODIAC_SIGNS.length,
      totalCachedRecords: totalCached,
      lastRunTimestamp: lastRecord?.updatedAt || lastRecord?.createdAt || new Date(),
      nextScheduledRun: nextRun.toISOString(),
      coveredSigns: ALL_ZODIAC_SIGNS.map((s) => ({ id: s.id, name: s.name, lord: s.lord })),
    };

    sendSuccess(res, 200, 'Rashifal cron job status retrieved', statusData);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch cron status');
  }
}

export async function getAdminDailyRashifalList(req: Request, res: Response): Promise<void> {
  try {
    const date = req.query.date as string;
    const sign = req.query.sign as string;
    const offsetStr = req.query.offset as string;
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
    const limit = Math.max(1, Math.min(100, parseInt((req.query.limit as string) || '24', 10)));
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (date && date.trim()) {
      filter.date = date.trim();
    }
    if (sign && sign.trim() && sign !== 'all') {
      filter.sign = sign.trim().toLowerCase();
    }
    if (offsetStr !== undefined && offsetStr !== '') {
      filter.dayOffset = parseInt(offsetStr, 10);
    }

    let items: any[] = [];
    let total = 0;

    if (mongoose.connection.readyState === 1) {
      try {
        total = await DailyRashifal.countDocuments(filter);
        items = await DailyRashifal.find(filter)
          .sort({ date: -1, dayOffset: 1, sign: 1 })
          .skip(skip)
          .limit(limit)
          .lean();
      } catch {
        items = [];
      }
    }

    sendSuccess(res, 200, 'Daily Rashifal records retrieved', {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      items,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch Rashifal list');
  }
}

export async function triggerAdminRashifalCron(req: Request, res: Response): Promise<void> {
  try {
    console.log('⚡ [Admin] Manual trigger initiated for Daily Rashifal cron job...');
    const result = await runDailyRashifalJob();
    sendSuccess(res, 200, 'Daily Rashifal batch executed successfully', result);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to trigger Rashifal cron job');
  }
}

export async function getAdminKundliList(req: Request, res: Response): Promise<void> {
  try {
    const search = ((req.query.search as string) || '').trim();
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
    const limit = Math.max(1, Math.min(100, parseInt((req.query.limit as string) || '20', 10)));
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [
        { name: regex },
        { 'birthPlace.city': regex },
        { 'birthPlace.state': regex },
        { rashi: regex },
        { nakshatra: regex },
        { lagna: regex },
      ];
    }

    let kundlis: any[] = [];
    let total = 0;

    if (mongoose.connection.readyState === 1) {
      try {
        total = await Kundli.countDocuments(filter);
        kundlis = await Kundli.find(filter)
          .sort({ createdAt: -1 })
          .skip(skip)
          .limit(limit)
          .lean();
      } catch {
        kundlis = [];
      }
    }

    sendSuccess(res, 200, 'User generated kundli requests retrieved', {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      kundlis,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch user kundlis');
  }
}

export async function getAdminKundliById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    let kundli: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        kundli = await Kundli.findById(id).lean();
      } catch {
        kundli = null;
      }
    }

    if (!kundli) {
      sendError(res, 404, 'Kundli record not found');
      return;
    }

    sendSuccess(res, 200, 'Kundli details retrieved successfully', kundli);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch kundli');
  }
}

export async function deleteAdminKundli(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      await Kundli.findByIdAndDelete(id);
    }
    sendSuccess(res, 200, 'Kundli request deleted successfully', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete kundli');
  }
}

