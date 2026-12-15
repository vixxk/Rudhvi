import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { DailyRashifal } from '../models/dailyRashifal.model';
import { Rashifal } from '../models/rashifal.model';
import { Kundli } from '../models/kundli.model';
import { KundliMatch } from '../models/kundliMatch.model';
import { AiChatSession } from '../models/aiChatSession.model';
import { PalmReading } from '../models/palmReading.model';
import { runDailyRashifalJob, ALL_ZODIAC_SIGNS, LIVE_RASHIFAL_SOURCE } from '../jobs/rashifalCron';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { getISTDateKey } from '../utils/timeUtils';
import { buildDateFieldFilter, parseDateRangeQuery } from '../utils/dateQuery';

export async function getAdminRashifalCronStatus(req: Request, res: Response): Promise<void> {
  try {
    const todayStr = getISTDateKey();
    let totalCached = 0;
    let todayCached = 0;
    let totalPersonalRashifals = 0;
    let lastRecord: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        [totalCached, todayCached, totalPersonalRashifals, lastRecord] = await Promise.all([
          DailyRashifal.countDocuments(),
          DailyRashifal.countDocuments({ date: todayStr, dayOffset: 0, source: LIVE_RASHIFAL_SOURCE }),
          Rashifal.countDocuments(),
          DailyRashifal.findOne().sort({ updatedAt: -1 }).lean(),
        ]);
      } catch {}
    }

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
      totalPersonalRashifals,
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
    const dateRange = parseDateRangeQuery(req.query);
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
    const limit = Math.max(1, Math.min(100, parseInt((req.query.limit as string) || '24', 10)));
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (date && date.trim()) {
      filter.date = date.trim();
    } else if (dateRange.fromYmd || dateRange.toYmd) {
      filter.date = {};
      if (dateRange.fromYmd) filter.date.$gte = dateRange.fromYmd;
      if (dateRange.toYmd) filter.date.$lte = dateRange.toYmd;
    }
    if (sign && sign.trim() && sign !== 'all') {
      filter.sign = sign.trim().toLowerCase();
    }
    if (offsetStr !== undefined && offsetStr !== '' && offsetStr !== 'all') {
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

export async function getAdminUserRashifalList(req: Request, res: Response): Promise<void> {
  try {
    const search = ((req.query.search as string) || '').trim();
    const dateRange = parseDateRangeQuery(req.query);
    const createdAtFilter = buildDateFieldFilter(dateRange);
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
    const limit = Math.max(1, Math.min(100, parseInt((req.query.limit as string) || '30', 10)));
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (createdAtFilter) filter.createdAt = createdAtFilter;
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [
        { name: regex },
        { userId: regex },
        { userPhone: regex },
        { rashi: regex },
        { 'birthPlace.city': regex },
      ];
    }

    let items: any[] = [];
    let total = 0;
    if (mongoose.connection.readyState === 1) {
      total = await Rashifal.countDocuments(filter);
      items = await Rashifal.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();
    }

    sendSuccess(res, 200, 'User personal Rashifal requests retrieved', {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit) || 1,
      items,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch personal Rashifal list');
  }
}

export async function deleteAdminUserRashifal(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      await Rashifal.findByIdAndDelete(id);
    }
    sendSuccess(res, 200, 'Personal Rashifal record deleted', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete personal Rashifal');
  }
}

export async function triggerAdminRashifalCron(req: Request, res: Response): Promise<void> {
  try {
    console.log('⚡ [Admin] Manual trigger initiated for Daily Rashifal cron job...');
    const force = req.body?.force === true || req.query?.force === 'true';
    const result = await runDailyRashifalJob(force);
    sendSuccess(res, 200, 'Daily Rashifal batch executed successfully', result);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to trigger Rashifal cron job');
  }
}

export async function getAdminKundliList(req: Request, res: Response): Promise<void> {
  try {
    const search = ((req.query.search as string) || '').trim();
    const dateRange = parseDateRangeQuery(req.query);
    const createdAtFilter = buildDateFieldFilter(dateRange);
    const page = Math.max(1, parseInt((req.query.page as string) || '1', 10));
    const limit = Math.max(1, Math.min(100, parseInt((req.query.limit as string) || '20', 10)));
    const skip = (page - 1) * limit;

    const filter: any = {};
    if (createdAtFilter) filter.createdAt = createdAtFilter;
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [
        { name: regex },
        { userId: regex },
        { userPhone: regex },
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

export async function getAdminKundliMatchList(req: Request, res: Response): Promise<void> {
  try {
    const search = ((req.query.search as string) || '').trim();
    const dateRange = parseDateRangeQuery(req.query);
    const createdAtFilter = buildDateFieldFilter(dateRange);
    const filter: any = {};
    if (createdAtFilter) filter.createdAt = createdAtFilter;
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [
        { userName: regex },
        { userId: regex },
        { 'male.name': regex },
        { 'female.name': regex },
      ];
    }

    let matches: any[] = [];
    if (mongoose.connection.readyState === 1) {
      matches = await KundliMatch.find(filter).sort({ createdAt: -1 }).limit(100).lean();
    }

    sendSuccess(res, 200, 'Kundli match records retrieved', {
      total: matches.length,
      matches,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch Kundli matches');
  }
}

export async function deleteAdminKundliMatch(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      await KundliMatch.findByIdAndDelete(id);
    }
    sendSuccess(res, 200, 'Kundli match deleted', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete Kundli match');
  }
}

// ==================== AI ASTROLOGY CHAT ADMIN ====================
export async function getAdminAiChatsList(req: Request, res: Response): Promise<void> {
  try {
    const search = ((req.query.search as string) || '').trim();
    const status = ((req.query.status as string) || 'all').toLowerCase();
    const astrologer = ((req.query.astrologer as string) || 'all').trim();
    const dateRange = parseDateRangeQuery(req.query);
    const createdAtFilter = buildDateFieldFilter(dateRange);

    const andClauses: any[] = [];
    if (status === 'unlocked') {
      andClauses.push({ $or: [{ isUnlocked: true }, { totalBilled: { $gt: 0 } }] });
    } else if (status === 'trial') {
      andClauses.push({ isUnlocked: false, totalBilled: { $not: { $gt: 0 } } });
    }

    if (astrologer && astrologer !== 'all') {
      andClauses.push({ astrologerName: new RegExp(astrologer, 'i') });
    }

    if (createdAtFilter) {
      andClauses.push({
        $or: [{ lastMessageAt: createdAtFilter }, { createdAt: createdAtFilter }],
      });
    }

    if (search) {
      const regex = new RegExp(search, 'i');
      andClauses.push({
        $or: [
          { userName: regex },
          { userId: regex },
          { userPhone: regex },
          { astrologerName: regex },
          { language: regex },
          { 'messages.text': regex },
        ],
      });
    }

    const filter: any = andClauses.length > 0 ? { $and: andClauses } : {};
    const summaryQuery: any = createdAtFilter
      ? { $or: [{ lastMessageAt: createdAtFilter }, { createdAt: createdAtFilter }] }
      : {};

    let sessions: any[] = [];
    let summary = {
      totalSessions: 0,
      unlockedSessions: 0,
      totalMessages: 0,
      totalRevenue: 0,
    };

    if (mongoose.connection.readyState === 1) {
      sessions = await AiChatSession.find(filter)
        .sort({ lastMessageAt: -1, updatedAt: -1 })
        .limit(150)
        .lean();

      const allSessions = await AiChatSession.find(
        summaryQuery,
        'isUnlocked unlockPrice totalBilled messages'
      ).lean();
      summary = {
        totalSessions: allSessions.length,
        unlockedSessions: allSessions.filter((s: any) => s.isUnlocked || (Number(s.totalBilled) || 0) > 0).length,
        totalMessages: allSessions.reduce(
          (acc: number, s: any) => acc + (Array.isArray(s.messages) ? s.messages.length : 0),
          0
        ),
        totalRevenue: allSessions.reduce((acc: number, s: any) => {
          const billed = Number(s.totalBilled) || 0;
          if (billed > 0) return acc + billed;
          if (s.isUnlocked) return acc + (Number(s.unlockPrice) || 19);
          return acc;
        }, 0),
      };
    }

    sendSuccess(res, 200, 'AI Astrology chat sessions retrieved', {
      summary,
      sessions,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch AI chat sessions');
  }
}

export async function getAdminAiChatById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    let session: any = null;
    if (mongoose.connection.readyState === 1) {
      session = await AiChatSession.findById(id).lean();
    }
    if (!session) {
      sendError(res, 404, 'AI chat session not found');
      return;
    }
    sendSuccess(res, 200, 'AI chat session retrieved', session);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch AI chat session');
  }
}

export async function deleteAdminAiChat(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      await AiChatSession.findByIdAndDelete(id);
    }
    sendSuccess(res, 200, 'AI chat session deleted', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete AI chat session');
  }
}

// ==================== PALM READING ADMIN ====================
export async function getAdminPalmReadingsList(req: Request, res: Response): Promise<void> {
  try {
    const search = ((req.query.search as string) || '').trim();
    const handSide = ((req.query.handSide as string) || 'all').toLowerCase();
    const dateRange = parseDateRangeQuery(req.query);
    const createdAtFilter = buildDateFieldFilter(dateRange);

    const filter: any = {};
    if (createdAtFilter) filter.createdAt = createdAtFilter;
    if (handSide === 'left' || handSide === 'right') {
      filter.handSide = handSide;
    }
    if (search) {
      const regex = new RegExp(search, 'i');
      filter.$or = [
        { userName: regex },
        { userId: regex },
        { userPhone: regex },
        { externalPalmId: regex },
        { 'handType.element': regex },
        { 'handType.shape': regex },
      ];
    }

    let readings: any[] = [];
    let summary = {
      totalScans: 0,
      leftHandCount: 0,
      rightHandCount: 0,
      uniqueUsers: 0,
    };

    if (mongoose.connection.readyState === 1) {
      readings = await PalmReading.find(filter).sort({ createdAt: -1 }).limit(150).lean();
      const summaryFilter = createdAtFilter ? { createdAt: createdAtFilter } : {};
      const all = await PalmReading.find(summaryFilter, 'userId handSide').lean();
      summary = {
        totalScans: all.length,
        leftHandCount: all.filter((r: any) => r.handSide === 'left').length,
        rightHandCount: all.filter((r: any) => r.handSide === 'right').length,
        uniqueUsers: new Set(all.map((r: any) => r.userId)).size,
      };
    }

    sendSuccess(res, 200, 'Palm readings retrieved', {
      summary,
      readings,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch palm readings');
  }
}

export async function getAdminPalmReadingById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    let reading: any = null;
    if (mongoose.connection.readyState === 1) {
      reading = await PalmReading.findById(id).lean();
    }
    if (!reading) {
      sendError(res, 404, 'Palm reading not found');
      return;
    }
    sendSuccess(res, 200, 'Palm reading retrieved', reading);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch palm reading');
  }
}

export async function deleteAdminPalmReading(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      await PalmReading.findByIdAndDelete(id);
    }
    sendSuccess(res, 200, 'Palm reading deleted', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete palm reading');
  }
}
