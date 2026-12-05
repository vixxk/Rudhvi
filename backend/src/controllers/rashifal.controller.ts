import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Rashifal } from '../models/rashifal.model';
import { Kundli } from '../models/kundli.model';
import UserProfile from '../models/userProfile.model';
import { AstrologyApiService } from '../services/astrologyApi.service';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { getISTDateKey } from '../utils/timeUtils';
import {
  ALL_ZODIAC_SIGNS,
  findSignDefinition,
  getOrCreateDailySignPrediction,
  runDailyRashifalJob,
} from '../jobs/rashifalCron';

function sameBirthInputs(saved: any, incoming: { dateOfBirth: string; birthTime: string; birthPeriod: string; city: string }): boolean {
  if (!saved) return false;
  const norm = (v?: string) => String(v || '').trim().toLowerCase();
  return (
    norm(saved.dateOfBirth) === norm(incoming.dateOfBirth) &&
    norm(saved.birthTime || '10:30') === norm(incoming.birthTime || '10:30') &&
    norm(saved.birthPeriod || 'AM') === norm(incoming.birthPeriod || 'AM') &&
    norm(saved.birthPlace?.city) === norm(incoming.city)
  );
}

export async function generateRashifal(req: Request, res: Response): Promise<void> {
  try {
    const {
      name,
      dateOfBirth,
      birthTime,
      birthPeriod,
      birthPlace,
      userId = 'default_user',
      userPhone,
      language = 'English',
    } = req.body;

    if (!name || !dateOfBirth) {
      sendError(res, 400, 'Name and Date of Birth are required');
      return;
    }

    const langCode = AstrologyApiService.mapLanguageCode(language);
    const normalizedTime = birthTime || '10:30';
    const normalizedPeriod = birthPeriod || 'AM';
    const normalizedCity = birthPlace?.city || 'Varanasi';

    let resolvedPhone = userPhone || '';
    let rashiName = '';
    let nakshatraName = '';
    let lagnaName = '';

    if (mongoose.connection.readyState === 1 && userId) {
      try {
        const profile = await UserProfile.findOne({ userId }).lean();
        if (profile) {
          if (!resolvedPhone && profile.mobileNumber) resolvedPhone = profile.mobileNumber;
          if (
            profile.rashi &&
            sameBirthInputs(profile, {
              dateOfBirth,
              birthTime: normalizedTime,
              birthPeriod: normalizedPeriod,
              city: normalizedCity,
            })
          ) {
            rashiName = profile.rashi;
            nakshatraName = profile.nakshatra || '';
            lagnaName = profile.lagna || '';
          }
        }
        if (!rashiName) {
          const savedKundli = await Kundli.findOne({ userId }).sort({ createdAt: -1 }).lean();
          if (
            savedKundli?.rashi &&
            sameBirthInputs(savedKundli, {
              dateOfBirth,
              birthTime: normalizedTime,
              birthPeriod: normalizedPeriod,
              city: normalizedCity,
            })
          ) {
            rashiName = savedKundli.rashi;
            nakshatraName = savedKundli.nakshatra || '';
            lagnaName = savedKundli.lagna || '';
          }
        }
      } catch {}
    }

    if (!rashiName) {
      const birthParams = await AstrologyApiService.resolveBirthInput(
        dateOfBirth,
        normalizedTime,
        normalizedPeriod,
        birthPlace
      );
      const astroDetails = await AstrologyApiService.getAstroDetails(birthParams, langCode);
      rashiName = astroDetails.sign;
      nakshatraName = astroDetails.nakshatra;
      lagnaName = astroDetails.ascendant;
    }

    const signDef = findSignDefinition(rashiName);
    const todayStr = getISTDateKey();
    const dailyPrediction = await getOrCreateDailySignPrediction(signDef, todayStr, 0, langCode);

    const rashifalData = {
      userId,
      userPhone: resolvedPhone,
      name,
      dateOfBirth,
      birthTime: normalizedTime,
      birthPeriod: normalizedPeriod,
      birthPlace: birthPlace || {
        city: 'Varanasi',
        district: 'Varanasi',
        state: 'Uttar Pradesh',
        pincode: '221001',
        country: 'India',
      },
      language,
      rashi: rashiName,
      guidance: {
        overview: dailyPrediction.overview,
        love: dailyPrediction.love,
        career: dailyPrediction.career,
        wellbeing: dailyPrediction.health,
        emotions: dailyPrediction.emotions || '',
        travel: dailyPrediction.travel || '',
        luck: dailyPrediction.luck || dailyPrediction.tipOfTheDay || '',
      },
      luckyNumber: dailyPrediction.luckyNumber,
      luckyColor: dailyPrediction.luckyColor,
      apiSource: dailyPrediction.source || 'fireworks_ai_live',
    };

    let saved: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        saved = await Rashifal.create(rashifalData);
        if (userId && userId !== 'default_user') {
          await UserProfile.findOneAndUpdate(
            { userId },
            { $set: { rashi: rashiName, nakshatra: nakshatraName, lagna: lagnaName } }
          ).catch(() => null);
        }
      } catch {
        saved = { _id: 'rashifal_' + Date.now(), ...rashifalData, createdAt: new Date() };
      }
    } else {
      saved = { _id: 'rashifal_' + Date.now(), ...rashifalData, createdAt: new Date() };
    }

    sendSuccess(res, 201, 'Personal Rashifal generated successfully', saved);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to generate Rashifal');
  }
}

export async function getUserRashifalList(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    let list: any[] = [];
    if (mongoose.connection.readyState === 1) {
      list = await Rashifal.find({ userId }).sort({ createdAt: -1 }).limit(20).lean();
    }
    sendSuccess(res, 200, 'Personal Rashifal history retrieved', list);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch Rashifal history');
  }
}

export async function getLatestRashifal(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    const language = (req.query.language as string) || 'English';
    const langCode = AstrologyApiService.mapLanguageCode(language);
    let data: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        data = await Rashifal.findOne({ userId }).sort({ createdAt: -1 }).lean();
      } catch {
        data = null;
      }
    }

    if (!data) {
      const todayStr = getISTDateKey();
      const dailyPrediction = await getOrCreateDailySignPrediction(ALL_ZODIAC_SIGNS[0], todayStr, 0, langCode);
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
        language,
        rashi: 'Mesha (Aries)',
        guidance: {
          overview: dailyPrediction.overview,
          love: dailyPrediction.love,
          career: dailyPrediction.career,
          wellbeing: dailyPrediction.health,
        },
        luckyNumber: dailyPrediction.luckyNumber,
        luckyColor: dailyPrediction.luckyColor,
        apiSource: dailyPrediction.source || 'fireworks_ai_live',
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

    const signDef = findSignDefinition(signStr);
    const offset = parseInt((req.query.offset as string) || '0', 10);
    const targetDate = (req.query.date as string) || getISTDateKey(new Date(Date.now() + offset * 86400000));
    const language = (req.query.language as string) || (req.query.lang as string) || 'English';
    const langCode = AstrologyApiService.mapLanguageCode(language);

    const payload = await getOrCreateDailySignPrediction(signDef, targetDate, offset, langCode);

    sendSuccess(res, 200, `Daily Rashifal for ${signDef.name} (${langCode})`, payload);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch sign horoscope');
  }
}

export async function triggerDailyRashifalCron(req: Request, res: Response): Promise<void> {
  try {
    const force = req.body?.force === true || req.query?.force === 'true';
    const result = await runDailyRashifalJob(force);
    sendSuccess(res, 200, 'Daily Rashifal cron triggered successfully', result);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to trigger Rashifal cron job');
  }
}
