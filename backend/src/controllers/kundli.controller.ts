import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Kundli } from '../models/kundli.model';
import { AstrologyApiService } from '../services/astrologyApi.service';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function generateKundli(req: Request, res: Response): Promise<void> {
  try {
    const { name, dateOfBirth, birthTime, birthPeriod, birthPlace, userId } = req.body;

    if (!name || !dateOfBirth) {
      sendError(res, 400, 'Name and Date of Birth are required');
      return;
    }

    // Convert input to AstrologyAPI birth parameters
    const birthParams = AstrologyApiService.parseBirthInput(
      dateOfBirth,
      birthTime,
      birthPeriod,
      birthPlace
    );

    // Call AstrologyAPI / Vedic calculations concurrently
    const [astroDetails, planetPositions, manglikData] = await Promise.all([
      AstrologyApiService.getAstroDetails(birthParams),
      AstrologyApiService.getPlanets(birthParams),
      AstrologyApiService.getManglikDosha(birthParams),
    ]);

    // Construct 12 houses with planets placed in their respective houses
    const houses = Array.from({ length: 12 }, (_, i) => {
      const houseNumber = i + 1;
      const occupyingPlanets = planetPositions
        .filter((p) => p.house === houseNumber)
        .map((p) => p.name);

      return {
        houseNumber,
        sign: astroDetails.ascendant,
        planets: occupyingPlanets,
      };
    });

    const kundliData = {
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
      lagna: astroDetails.ascendant,
      lagnaLord: astroDetails.ascendantLord,
      rashi: astroDetails.sign,
      rashiLord: astroDetails.signLord,
      nakshatra: astroDetails.nakshatra,
      nakshatraLord: astroDetails.nakshatraLord,
      varna: astroDetails.varna,
      vashya: astroDetails.vashya,
      yoni: astroDetails.yoni,
      gan: astroDetails.gan,
      nadi: astroDetails.nadi,
      charan: astroDetails.charan,
      manglik: {
        isManglik: manglikData.isManglik,
        percentage: manglikData.percentage,
        report: manglikData.report,
      },
      houses,
      planets: planetPositions,
      apiSource: astroDetails.source,
    };

    let saved: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        saved = await Kundli.create(kundliData);
      } catch (dbErr) {
        saved = {
          _id: 'kundli_' + Date.now(),
          ...kundliData,
          createdAt: new Date(),
        };
      }
    } else {
      saved = {
        _id: 'kundli_' + Date.now(),
        ...kundliData,
        createdAt: new Date(),
      };
    }

    sendSuccess(res, 201, 'Kundli generated successfully via Astrology API', saved);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to generate Kundli');
  }
}

export async function getLatestKundli(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    let chart: any = null;

    if (mongoose.connection.readyState === 1) {
      try {
        chart = await Kundli.findOne({ userId }).sort({ createdAt: -1 }).lean();
      } catch {
        chart = null;
      }
    }

    if (!chart) {
      // Generate standard baseline Kundli for instant load
      const defaultParams = AstrologyApiService.parseBirthInput('1995-10-15', '10:30', 'AM', {
        city: 'Varanasi',
      });
      const [details, planets, manglik] = await Promise.all([
        AstrologyApiService.getAstroDetails(defaultParams),
        AstrologyApiService.getPlanets(defaultParams),
        AstrologyApiService.getManglikDosha(defaultParams),
      ]);

      chart = {
        _id: 'sample_kundli_default',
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
        lagna: details.ascendant,
        lagnaLord: details.ascendantLord,
        rashi: details.sign,
        rashiLord: details.signLord,
        nakshatra: details.nakshatra,
        nakshatraLord: details.nakshatraLord,
        varna: details.varna,
        vashya: details.vashya,
        yoni: details.yoni,
        gan: details.gan,
        nadi: details.nadi,
        manglik: {
          isManglik: manglik.isManglik,
          percentage: manglik.percentage,
          report: manglik.report,
        },
        houses: Array.from({ length: 12 }, (_, i) => ({
          houseNumber: i + 1,
          sign: details.ascendant,
          planets: planets.filter((p) => p.house === i + 1).map((p) => p.name),
        })),
        planets,
        apiSource: details.source,
        createdAt: new Date(),
      };
    }

    sendSuccess(res, 200, 'Latest Kundli retrieved', chart);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch latest Kundli');
  }
}

export async function matchKundli(req: Request, res: Response): Promise<void> {
  try {
    const { male, female } = req.body;
    if (!male || !female) {
      sendError(res, 400, 'Both male and female birth details are required');
      return;
    }

    const maleParams = AstrologyApiService.parseBirthInput(
      male.dateOfBirth,
      male.birthTime,
      male.birthPeriod,
      male.birthPlace
    );
    const femaleParams = AstrologyApiService.parseBirthInput(
      female.dateOfBirth,
      female.birthTime,
      female.birthPeriod,
      female.birthPlace
    );

    const matchResult = await AstrologyApiService.getKundliMatching(maleParams, femaleParams);
    sendSuccess(res, 200, 'Kundli matching completed successfully', matchResult);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to match Kundlis');
  }
}
