import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Rashifal } from '../models/rashifal.model';
import { DailyRashifal } from '../models/dailyRashifal.model';
import { AstrologyApiService } from '../services/astrologyApi.service';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { getISTDateKey } from '../utils/timeUtils';
import { ALL_ZODIAC_SIGNS, generatePredictionForSign, runDailyRashifalJob } from '../jobs/rashifalCron';

export async function generateRashifal(req: Request, res: Response): Promise<void> {
  try {
    const { name, dateOfBirth, birthTime, birthPeriod, birthPlace, userId } = req.body;

    if (!name || !dateOfBirth) {
      sendError(res, 400, 'Name and Date of Birth are required');
      return;
    }

    const birthParams = AstrologyApiService.parseBirthInput(
      dateOfBirth,
      birthTime,
      birthPeriod,
      birthPlace
    );

    // Get astro details to determine Moon sign
    const astroDetails = await AstrologyApiService.getAstroDetails(birthParams);
    const rashiName = astroDetails.sign;

    // Get daily prediction via Astrology API
    const dailyPrediction = await AstrologyApiService.getDailyRashifal(rashiName);

    const rashifalData = {
      userId: userId || 'default_user',
      name,
      dateOfBirth,
      birthTime: birthTime || '10:30',
      birthPeriod: birthPeriod || 'AM',
      birthPlace: birthPlace || {
        city: 'Varanasi',
        district: 'Varanasi',
        state: 'Uttar Pradesh',
        pincode: '221001',
        country: 'India',
      },
      rashi: rashiName,
      guidance: {
        love: dailyPrediction.love,
        career: dailyPrediction.career,
        wellbeing: `${dailyPrediction.health} • Finance: ${dailyPrediction.finance}`,
      },
      luckyNumber: dailyPrediction.luckyNumber,
      luckyColor: dailyPrediction.luckyColor,
      apiSource: dailyPrediction.source,
    };

    let saved: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        saved = await Rashifal.create(rashifalData);
      } catch {
        saved = { _id: 'rashifal_' + Date.now(), ...rashifalData, createdAt: new Date() };
      }
    } else {
      saved = { _id: 'rashifal_' + Date.now(), ...rashifalData, createdAt: new Date() };
    }

    sendSuccess(res, 201, 'Personal Rashifal generated successfully via Astrology API', saved);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to generate Rashifal');
  }
}

export async function getLatestRashifal(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    let data: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        data = await Rashifal.findOne({ userId }).sort({ createdAt: -1 }).lean();
      } catch {
        data = null;
      }
    }

    if (!data) {
      const dailyPrediction = await AstrologyApiService.getDailyRashifal('Mesha (Aries)');
      data = {
        _id: 'sample_rashifal_default',
        userId,
        name: 'Devotee',
        dateOfBirth: '1995-10-15',
        birthTime: '10:30',
        birthPeriod: 'AM',
        birthPlace: {
          city: 'Varanasi',
          district: 'Varanasi',
          state: 'Uttar Pradesh',
          pincode: '221001',
          country: 'India',
        },
        rashi: 'Mesha (Aries)',
        guidance: {
          love: dailyPrediction.love,
          career: dailyPrediction.career,
          wellbeing: `${dailyPrediction.health} • Finance: ${dailyPrediction.finance}`,
        },
        luckyNumber: dailyPrediction.luckyNumber,
        luckyColor: dailyPrediction.luckyColor,
        apiSource: dailyPrediction.source,
        createdAt: new Date(),
      };
    }

    sendSuccess(res, 200, 'Latest Rashifal retrieved', data);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch latest Rashifal');
  }
}

export async function getRashifalBySign(req: Request, res: Response): Promise<void> {
  try {
    const { sign } = req.params;
    const signStr = Array.isArray(sign) ? sign[0] : (sign as string);
    if (!signStr) {
      sendError(res, 400, 'Zodiac sign is required');
      return;
    }

    const normalizedSlug = signStr.toLowerCase().split(/[\s(]/)[0];
    const signDef = ALL_ZODIAC_SIGNS.find(
      (s) => s.id === normalizedSlug || s.name.toLowerCase().includes(normalizedSlug)
    ) || ALL_ZODIAC_SIGNS[0];

    const targetDate = (req.query.date as string) || getISTDateKey();
    const offset = parseInt((req.query.offset as string) || '0', 10);

    // 1. Check if DailyRashifal exists in MongoDB (seeded by midnight cron)
    let cachedPrediction: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        cachedPrediction = await DailyRashifal.findOne({
          sign: signDef.id,
          date: targetDate,
          dayOffset: offset,
        }).lean();

        if (!cachedPrediction) {
          // Check by date & sign regardless of offset
          cachedPrediction = await DailyRashifal.findOne({
            sign: signDef.id,
            date: targetDate,
          }).lean();
        }
      } catch {
        cachedPrediction = null;
      }
    }

    if (cachedPrediction) {
      sendSuccess(res, 200, `Daily Rashifal for ${signDef.name} (cached cron)`, cachedPrediction);
      return;
    }

    // 2. If not found in DB cache, generate on-demand, persist to DB, and return
    const generated = await generatePredictionForSign(signDef, targetDate, offset);
    if (mongoose.connection.readyState === 1) {
      try {
        await DailyRashifal.findOneAndUpdate(
          { sign: signDef.id, date: targetDate, dayOffset: offset },
          { $set: generated },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        );
      } catch {}
    }

    sendSuccess(res, 200, `Daily Rashifal for ${signDef.name} (on-demand generated)`, generated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch sign horoscope');
  }
}

export async function triggerDailyRashifalCron(req: Request, res: Response): Promise<void> {
  try {
    const result = await runDailyRashifalJob();
    sendSuccess(res, 200, 'Daily Rashifal cron triggered successfully', result);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to trigger Rashifal cron job');
  }
}
