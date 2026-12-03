import cron from 'node-cron';
import { DailyRashifal } from '../models/dailyRashifal.model';
import { AstrologyApiService } from '../services/astrologyApi.service';
import { getISTDateKey } from '../utils/timeUtils';

export interface ZodiacSignDef {
  id: string;
  name: string;
  lord: string;
  element: string;
  luckyNumberBase: number;
  luckyColor: string;
  mantra: string;
}

export const ALL_ZODIAC_SIGNS: ZodiacSignDef[] = [
  { id: 'aries', name: 'Mesha (Aries)', lord: 'Mars', element: 'Fire', luckyNumberBase: 9, luckyColor: 'Saffron Red', mantra: 'Om Kram Kreem Kroum Sah Bhaumaya Namah' },
  { id: 'taurus', name: 'Vrishabha (Taurus)', lord: 'Venus', element: 'Earth', luckyNumberBase: 6, luckyColor: 'Silken White', mantra: 'Om Dram Dreem Droum Sah Shukraya Namah' },
  { id: 'gemini', name: 'Mithuna (Gemini)', lord: 'Mercury', element: 'Air', luckyNumberBase: 5, luckyColor: 'Emerald Green', mantra: 'Om Bram Breem Broum Sah Budhaya Namah' },
  { id: 'cancer', name: 'Karka (Cancer)', lord: 'Moon', element: 'Water', luckyNumberBase: 2, luckyColor: 'Pearlescent Silver', mantra: 'Om Shram Shreem Shroum Sah Chandraya Namah' },
  { id: 'leo', name: 'Simha (Leo)', lord: 'Sun', element: 'Fire', luckyNumberBase: 1, luckyColor: 'Radiant Gold', mantra: 'Om Hram Hreem Hroum Sah Suryaya Namah' },
  { id: 'virgo', name: 'Kanya (Virgo)', lord: 'Mercury', element: 'Earth', luckyNumberBase: 5, luckyColor: 'Forest Green', mantra: 'Om Bram Breem Broum Sah Budhaya Namah' },
  { id: 'libra', name: 'Tula (Libra)', lord: 'Venus', element: 'Air', luckyNumberBase: 6, luckyColor: 'Rose Quartz', mantra: 'Om Dram Dreem Droum Sah Shukraya Namah' },
  { id: 'scorpio', name: 'Vrishchika (Scorpio)', lord: 'Mars', element: 'Water', luckyNumberBase: 9, luckyColor: 'Deep Crimson', mantra: 'Om Kram Kreem Kroum Sah Bhaumaya Namah' },
  { id: 'sagittarius', name: 'Dhanu (Sagittarius)', lord: 'Jupiter', element: 'Fire', luckyNumberBase: 3, luckyColor: 'Turmeric Yellow', mantra: 'Om Gram Greem Groum Sah Gurave Namah' },
  { id: 'capricorn', name: 'Makara (Capricorn)', lord: 'Saturn', element: 'Earth', luckyNumberBase: 8, luckyColor: 'Midnight Blue', mantra: 'Om Pram Preem Proum Sah Shanaishcharaya Namah' },
  { id: 'aquarius', name: 'Kumbha (Aquarius)', lord: 'Saturn', element: 'Air', luckyNumberBase: 8, luckyColor: 'Electric Cyan', mantra: 'Om Sham Shanaishcharaya Namah' },
  { id: 'pisces', name: 'Meena (Pisces)', lord: 'Jupiter', element: 'Water', luckyNumberBase: 3, luckyColor: 'Sacred Ochre', mantra: 'Om Brim Brihaspataye Namah' },
];

function getFormattedDate(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return getISTDateKey(d);
}

/**
 * Generates Vedic & Sun-sign daily Rashifal predictions using live AstrologyAPI
 * with deterministic scoring and sacred Vedic remedies.
 */
export async function generatePredictionForSign(
  signDef: ZodiacSignDef,
  dateStr: string,
  dayOffset: number,
  langCode = 'en'
) {
  let apiPrediction: any = null;
  try {
    apiPrediction = await AstrologyApiService.getDailyRashifal(signDef.id, dayOffset, langCode);
  } catch {
    apiPrediction = null;
  }

  const dateHash = dateStr.split('-').reduce((acc, part) => acc + parseInt(part, 10), 0);
  const signIndex = ALL_ZODIAC_SIGNS.findIndex((s) => s.id === signDef.id);
  const seed = Math.abs(dateHash * 17 + signIndex * 31 + (dayOffset + 2) * 13) % 1000;

  const financeScore = 70 + (seed % 28);
  const loveScore = 72 + ((seed * 3) % 26);
  const healthScore = 74 + ((seed * 7) % 24);
  const overallScore = Math.round(financeScore * 0.35 + loveScore * 0.3 + healthScore * 0.35);

  const luckyNumbers = [signDef.luckyNumberBase, ((signDef.luckyNumberBase + (seed % 5) + 1) % 9) + 1];
  const chosenLuckyNumber = luckyNumbers[seed % luckyNumbers.length];

  const tips = [
    `Offer morning arghya with sacred water to Lord Surya to dissolve karmic friction and energize your aura.`,
    `Chant '${signDef.mantra}' 11 times during twilight for peace of mind and success in pending negotiations.`,
    `Feed jaggery and roti to a sacred cow to enhance the benefic rays of your ruling planet ${signDef.lord}.`,
    `Avoid impulsive financial commitments after sunset today; practice 10 minutes of silent meditation instead.`,
    `Wear your lucky color ${signDef.luckyColor} for meetings or auspicious beginnings to invite positive planetary resonance.`,
  ];

  const careerText = [apiPrediction?.career, apiPrediction?.finance].filter(Boolean).join(' ') ||
    `Brihaspati and ${signDef.lord} stimulate your sphere of action today.`;
  const loveText = apiPrediction?.love ||
    `Venus radiates soothing warmth into your relationship sphere today.`;
  const healthText = apiPrediction?.health ||
    `Pranic vitality remains strong throughout the day with mindful hydration.`;
  const overviewText = apiPrediction?.overview ||
    `Favorable planetary transits in ${signDef.name} illuminate your primary houses today.`;

  return {
    sign: signDef.id,
    rashiName: signDef.name,
    date: dateStr,
    dayOffset,
    scores: {
      finance: financeScore,
      love: loveScore,
      health: healthScore,
      overall: overallScore,
    },
    luckyNumber: apiPrediction?.luckyNumber || chosenLuckyNumber,
    luckyColor: apiPrediction?.luckyColor || signDef.luckyColor,
    tipOfTheDay: apiPrediction?.luck || tips[seed % tips.length],
    overview: overviewText,
    career: careerText,
    love: loveText,
    health: healthText,
    emotions: apiPrediction?.emotions || '',
    travel: apiPrediction?.travel || '',
    luck: apiPrediction?.luck || '',
    remedy: `Chant '${signDef.mantra}' 21 times while lighting a pure ghee diya.`,
    mantra: signDef.mantra,
    source: apiPrediction?.source || 'astrologyapi_vedic_engine',
  };
}

/**
 * Runs the daily batch cron job across all 12 signs for [yesterday, today, tomorrow]
 */
export async function runDailyRashifalJob(): Promise<{ success: boolean; count: number; date: string }> {
  console.log('🔮 [DailyRashifalCron] Starting Daily Rashifal generation batch...');
  const offsets = [-1, 0, 1];
  let totalUpserted = 0;

  try {
    for (const offset of offsets) {
      const dateStr = getFormattedDate(offset);
      for (const signDef of ALL_ZODIAC_SIGNS) {
        try {
          const payload = await generatePredictionForSign(signDef, dateStr, offset, 'en');
          await DailyRashifal.findOneAndUpdate(
            { sign: signDef.id, date: dateStr, dayOffset: offset },
            { $set: payload },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          );
          totalUpserted++;
        } catch (itemErr: any) {
          console.warn(`⚠️ [DailyRashifalCron] Error upserting ${signDef.id} for ${dateStr}:`, itemErr.message);
        }
      }
    }

    console.log(`✅ [DailyRashifalCron] Successfully generated & cached ${totalUpserted} daily predictions for today (${getFormattedDate(0)}).`);
    return { success: true, count: totalUpserted, date: getFormattedDate(0) };
  } catch (err: any) {
    console.error('❌ [DailyRashifalCron] Failed running daily rashifal cron:', err);
    return { success: false, count: totalUpserted, date: getFormattedDate(0) };
  }
}

export function initRashifalCron(): void {
  cron.schedule('5 0 * * *', async () => {
    console.log('⏰ [DailyRashifalCron] Midnight trigger activated!');
    await runDailyRashifalJob();
  });

  console.log('🕒 [DailyRashifalCron] Scheduled daily midnight cron at 00:05 AM IST.');

  setTimeout(async () => {
    try {
      const todayStr = getFormattedDate(0);
      const existingLiveCount = await DailyRashifal.countDocuments({
        date: todayStr,
        dayOffset: 0,
        source: 'astrologyapi_live',
      });
      if (existingLiveCount < ALL_ZODIAC_SIGNS.length) {
        console.log(`📡 [DailyRashifalCron] Refreshing today's live rashifals (${existingLiveCount}/${ALL_ZODIAC_SIGNS.length} live)...`);
        await runDailyRashifalJob();
      } else {
        console.log(`✨ [DailyRashifalCron] Today's live predictions already cached (${existingLiveCount} records).`);
      }
    } catch (e: any) {
      console.warn('⚠️ [DailyRashifalCron] Startup check error:', e.message);
    }
  }, 3000);
}
