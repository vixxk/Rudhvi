import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Rashifal } from '../models/rashifal.model';
import { AstrologyApiService } from '../services/astrologyApi.service';
import { sendSuccess, sendError } from '../utils/apiResponse';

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

    const prediction = await AstrologyApiService.getDailyRashifal(signStr);
    sendSuccess(res, 200, `Daily Rashifal for ${signStr} retrieved`, prediction);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch sign horoscope');
  }
}
