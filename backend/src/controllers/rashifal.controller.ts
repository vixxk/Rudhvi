import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Rashifal } from '../models/rashifal.model';
import { DailyRashifal } from '../models/dailyRashifal.model';
import UserProfile from '../models/userProfile.model';
import { AstrologyApiService } from '../services/astrologyApi.service';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { getISTDateKey } from '../utils/timeUtils';
import { ALL_ZODIAC_SIGNS, generatePredictionForSign, runDailyRashifalJob } from '../jobs/rashifalCron';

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
    const birthParams = await AstrologyApiService.resolveBirthInput(
      dateOfBirth,
      birthTime,
      birthPeriod,
      birthPlace
    );

    const astroDetails = await AstrologyApiService.getAstroDetails(birthParams, langCode);
    const rashiName = astroDetails.sign;

    const dailyPrediction = await AstrologyApiService.getDailyRashifal(rashiName, 0, langCode);

    let resolvedPhone = userPhone || '';
    if (!resolvedPhone && mongoose.connection.readyState === 1 && userId) {
      try {
        const profile = await UserProfile.findOne({ userId }).lean();
        if (profile?.mobileNumber) resolvedPhone = profile.mobileNumber;
      } catch {}
    }

    const rashifalData = {
      userId,
      userPhone: resolvedPhone,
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
      language,
      rashi: rashiName,
      guidance: {
        overview: dailyPrediction.overview,
        love: dailyPrediction.love,
        career: dailyPrediction.career,
        wellbeing: `${dailyPrediction.health}${dailyPrediction.finance ? ` • Finance: ${dailyPrediction.finance}` : ''}`,
        emotions: dailyPrediction.emotions,
        travel: dailyPrediction.travel,
        luck: dailyPrediction.luck,
      },
      luckyNumber: dailyPrediction.luckyNumber,
      luckyColor: dailyPrediction.luckyColor,
      apiSource: dailyPrediction.source,
    };

    let saved: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        saved = await Rashifal.create(rashifalData);
        if (userId && userId !== 'default_user') {
          await UserProfile.findOneAndUpdate(
            { userId },
            { $set: { rashi: rashiName, nakshatra: astroDetails.nakshatra, lagna: astroDetails.ascendant } }
          ).catch(() => null);
        }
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
      const dailyPrediction = await AstrologyApiService.getDailyRashifal('Mesha (Aries)', 0, langCode);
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
    const signDef =
      ALL_ZODIAC_SIGNS.find(
        (s) => s.id === normalizedSlug || s.name.toLowerCase().includes(normalizedSlug)
      ) || ALL_ZODIAC_SIGNS[0];

    const offset = parseInt((req.query.offset as string) || '0', 10);
    const targetDate = (req.query.date as string) || getISTDateKey(new Date(Date.now() + offset * 86400000));
    const language = (req.query.language as string) || (req.query.lang as string) || 'English';
    const langCode = AstrologyApiService.mapLanguageCode(language);

    // 1. Check DB cache for this sign/date/offset
    let cachedPrediction: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        cachedPrediction = await DailyRashifal.findOne({
          sign: signDef.id,
          date: targetDate,
          dayOffset: offset,
        }).lean();
      } catch {
        cachedPrediction = null;
      }
    }

    if (cachedPrediction && cachedPrediction.source === 'astrologyapi_live') {
      // If requesting a non-English language, serve cached translation or fetch localized from AstrologyAPI
      if (langCode !== 'en') {
        const localized = cachedPrediction.translations?.[langCode];
        if (localized) {
          sendSuccess(res, 200, `Daily Rashifal for ${signDef.name} (${langCode})`, {
            ...cachedPrediction,
            ...localized,
          });
          return;
        }
        const generatedLoc = await generatePredictionForSign(signDef, targetDate, offset, langCode);
        const translationEntry = {
          overview: generatedLoc.overview,
          career: generatedLoc.career,
          love: generatedLoc.love,
          health: generatedLoc.health,
          tipOfTheDay: generatedLoc.tipOfTheDay,
          luckyColor: generatedLoc.luckyColor,
        };
        if (mongoose.connection.readyState === 1) {
          await DailyRashifal.findOneAndUpdate(
            { sign: signDef.id, date: targetDate, dayOffset: offset },
            { $set: { [`translations.${langCode}`]: translationEntry } }
          ).catch(() => null);
        }
        sendSuccess(res, 200, `Daily Rashifal for ${signDef.name} (${langCode})`, {
          ...cachedPrediction,
          ...translationEntry,
        });
        return;
      }

      sendSuccess(res, 200, `Daily Rashifal for ${signDef.name} (cached)`, cachedPrediction);
      return;
    }

    // 2. Fetch live from AstrologyAPI and cache
    const generatedEn = await generatePredictionForSign(signDef, targetDate, offset, 'en');
    let finalPayload: any = { ...generatedEn };

    if (langCode !== 'en') {
      const generatedLoc = await generatePredictionForSign(signDef, targetDate, offset, langCode);
      const translationEntry = {
        overview: generatedLoc.overview,
        career: generatedLoc.career,
        love: generatedLoc.love,
        health: generatedLoc.health,
        tipOfTheDay: generatedLoc.tipOfTheDay,
        luckyColor: generatedLoc.luckyColor,
      };
      finalPayload.translations = { [langCode]: translationEntry };
      if (mongoose.connection.readyState === 1) {
        await DailyRashifal.findOneAndUpdate(
          { sign: signDef.id, date: targetDate, dayOffset: offset },
          { $set: finalPayload },
          { upsert: true, new: true, setDefaultsOnInsert: true }
        ).catch(() => null);
      }
      sendSuccess(res, 200, `Daily Rashifal for ${signDef.name} (${langCode})`, {
        ...finalPayload,
        ...translationEntry,
      });
      return;
    }

    if (mongoose.connection.readyState === 1) {
      await DailyRashifal.findOneAndUpdate(
        { sign: signDef.id, date: targetDate, dayOffset: offset },
        { $set: finalPayload },
        { upsert: true, new: true, setDefaultsOnInsert: true }
      ).catch(() => null);
    }

    sendSuccess(res, 200, `Daily Rashifal for ${signDef.name} (live)`, finalPayload);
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
