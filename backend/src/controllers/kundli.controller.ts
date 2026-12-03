import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Kundli } from '../models/kundli.model';
import { KundliMatch } from '../models/kundliMatch.model';
import UserProfile from '../models/userProfile.model';
import { AstrologyApiService } from '../services/astrologyApi.service';
import { sendSuccess, sendError } from '../utils/apiResponse';

const SIGN_ORDER = [
  'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo',
  'Libra', 'Scorpio', 'Sagittarius', 'Capricorn', 'Aquarius', 'Pisces',
];

function buildFallbackHouses(ascendant: string, planetPositions: any[]) {
  const cleanAsc = (ascendant || '').toLowerCase();
  const startIdx = Math.max(
    0,
    SIGN_ORDER.findIndex((s) => cleanAsc.includes(s.toLowerCase()))
  );

  return Array.from({ length: 12 }, (_, i) => {
    const houseNumber = i + 1;
    const signIndex = (startIdx + i) % 12;
    const occupyingPlanets = planetPositions
      .filter((p) => p.house === houseNumber)
      .map((p) => p.name);

    return {
      houseNumber,
      signNumber: signIndex + 1,
      sign: SIGN_ORDER[signIndex],
      planets: occupyingPlanets,
    };
  });
}

export async function generateKundli(req: Request, res: Response): Promise<void> {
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

    const [
      astroDetails,
      planetPositions,
      manglikData,
      horoChartD1,
      chartSvg,
      panchang,
      currentDasha,
      majorDasha,
      ascendantReport,
    ] = await Promise.all([
      AstrologyApiService.getAstroDetails(birthParams, langCode),
      AstrologyApiService.getPlanets(birthParams, langCode),
      AstrologyApiService.getManglikDosha(birthParams, langCode),
      AstrologyApiService.getHoroChartD1(birthParams, langCode),
      AstrologyApiService.getHoroChartSvg(birthParams, langCode),
      AstrologyApiService.getBasicPanchang(birthParams, langCode),
      AstrologyApiService.getCurrentDasha(birthParams, langCode),
      AstrologyApiService.getMajorDasha(birthParams, langCode),
      AstrologyApiService.getAscendantReport(birthParams, langCode),
    ]);

    const houses =
      horoChartD1 && horoChartD1.length === 12
        ? horoChartD1
        : buildFallbackHouses(astroDetails.ascendant, planetPositions);

    let resolvedPhone = userPhone || '';
    if (!resolvedPhone && mongoose.connection.readyState === 1 && userId) {
      try {
        const profile = await UserProfile.findOne({ userId }).lean();
        if (profile?.mobileNumber) resolvedPhone = profile.mobileNumber;
      } catch {}
    }

    const kundliData = {
      userId,
      userPhone: resolvedPhone,
      name,
      dateOfBirth,
      birthTime: birthTime || '10:30',
      birthPeriod: birthPeriod || 'AM',
      birthPlace: {
        city: birthPlace?.city || 'Varanasi',
        district: birthPlace?.district || '',
        state: birthPlace?.state || '',
        pincode: birthPlace?.pincode || '',
        country: birthPlace?.country || 'India',
        lat: birthParams.lat,
        lon: birthParams.lon,
      },
      language,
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
      tithi: astroDetails.tithi,
      yog: astroDetails.yog,
      karan: astroDetails.karan,
      tatva: astroDetails.tatva,
      nameAlphabet: astroDetails.nameAlphabet,
      paya: astroDetails.paya,
      manglik: {
        isManglik: manglikData.isManglik,
        percentage: manglikData.percentage,
        report: manglikData.report,
        cancelled: manglikData.cancelled,
        statusLabel: manglikData.statusLabel,
      },
      panchang: panchang || undefined,
      ascendantReport: ascendantReport?.report || '',
      currentDasha: currentDasha || undefined,
      majorDasha: majorDasha || [],
      chartSvg: chartSvg || '',
      houses,
      planets: planetPositions,
      apiSource: astroDetails.source,
    };

    let saved: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        saved = await Kundli.create(kundliData);
        // Sync user's astrological summary on their profile if present
        if (userId && userId !== 'default_user') {
          await UserProfile.findOneAndUpdate(
            { userId },
            {
              $set: {
                rashi: astroDetails.sign,
                nakshatra: astroDetails.nakshatra,
                lagna: astroDetails.ascendant,
                manglikStatus: manglikData.isManglik ? 'Manglik' : 'Non-Manglik',
              },
            }
          ).catch(() => null);
        }
      } catch {
        saved = { _id: 'kundli_' + Date.now(), ...kundliData, createdAt: new Date() };
      }
    } else {
      saved = { _id: 'kundli_' + Date.now(), ...kundliData, createdAt: new Date() };
    }

    sendSuccess(res, 201, 'Kundli generated successfully via Astrology API', saved);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to generate Kundli');
  }
}

export async function getUserKundliList(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    let kundlis: any[] = [];
    if (mongoose.connection.readyState === 1) {
      kundlis = await Kundli.find({ userId }).sort({ createdAt: -1 }).limit(30).lean();
    }
    sendSuccess(res, 200, 'Saved Kundlis retrieved', kundlis);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch saved Kundlis');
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
      const defaultParams = AstrologyApiService.parseBirthInput('1995-10-15', '10:30', 'AM', {
        city: 'Varanasi',
      });
      const [details, planets, manglik, d1] = await Promise.all([
        AstrologyApiService.getAstroDetails(defaultParams),
        AstrologyApiService.getPlanets(defaultParams),
        AstrologyApiService.getManglikDosha(defaultParams),
        AstrologyApiService.getHoroChartD1(defaultParams),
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
        houses: d1 && d1.length === 12 ? d1 : buildFallbackHouses(details.ascendant, planets),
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
    const { male, female, userId = 'default_user', userName = 'Devotee', language = 'English' } = req.body;
    if (!male || !female) {
      sendError(res, 400, 'Both male and female birth details are required');
      return;
    }

    const langCode = AstrologyApiService.mapLanguageCode(language);
    const [maleParams, femaleParams] = await Promise.all([
      AstrologyApiService.resolveBirthInput(
        male.dateOfBirth,
        male.birthTime,
        male.birthPeriod,
        male.birthPlace
      ),
      AstrologyApiService.resolveBirthInput(
        female.dateOfBirth,
        female.birthTime,
        female.birthPeriod,
        female.birthPlace
      ),
    ]);

    const matchResult = await AstrologyApiService.getKundliMatching(maleParams, femaleParams, langCode);

    let savedMatch: any = null;
    if (mongoose.connection.readyState === 1) {
      try {
        savedMatch = await KundliMatch.create({
          userId,
          userName,
          male: {
            name: male.name || 'Groom',
            dateOfBirth: male.dateOfBirth,
            birthTime: male.birthTime || '10:30',
            birthPeriod: male.birthPeriod || 'AM',
            city: male.birthPlace?.city || '',
            state: male.birthPlace?.state || '',
            country: male.birthPlace?.country || 'India',
          },
          female: {
            name: female.name || 'Bride',
            dateOfBirth: female.dateOfBirth,
            birthTime: female.birthTime || '10:30',
            birthPeriod: female.birthPeriod || 'AM',
            city: female.birthPlace?.city || '',
            state: female.birthPlace?.state || '',
            country: female.birthPlace?.country || 'India',
          },
          totalPoints: matchResult.totalPoints,
          maxPoints: matchResult.maxPoints,
          minimumRequired: matchResult.minimumRequired,
          isCompatible: matchResult.isCompatible,
          report: matchResult.report,
          gunas: matchResult.gunas,
          language,
          apiSource: matchResult.source,
        });
      } catch {}
    }

    sendSuccess(res, 200, 'Kundli matching completed successfully', {
      ...matchResult,
      _id: savedMatch?._id,
      male: savedMatch?.male || male,
      female: savedMatch?.female || female,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to match Kundlis');
  }
}

export async function getUserKundliMatches(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || 'default_user';
    let matches: any[] = [];
    if (mongoose.connection.readyState === 1) {
      matches = await KundliMatch.find({ userId }).sort({ createdAt: -1 }).limit(20).lean();
    }
    sendSuccess(res, 200, 'Kundli match history retrieved', matches);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch Kundli matches');
  }
}

export async function deleteUserKundli(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    if (mongoose.connection.readyState === 1) {
      await Kundli.findByIdAndDelete(id);
    }
    sendSuccess(res, 200, 'Kundli deleted', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete Kundli');
  }
}
