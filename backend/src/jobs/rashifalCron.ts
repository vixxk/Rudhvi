import cron from 'node-cron';
import mongoose from 'mongoose';
import { DailyRashifal } from '../models/dailyRashifal.model';
import { RashifalLlmService, LlmRashifalSignData } from '../services/rashifalLlm.service';
import { getISTDateKey } from '../utils/timeUtils';

export const LIVE_RASHIFAL_SOURCE = 'fireworks_ai_live';
export const FALLBACK_RASHIFAL_SOURCE = 'fireworks_vedic_fallback';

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

export function findSignDefinition(signInput?: string): ZodiacSignDef {
  const raw = (signInput || 'aries').toLowerCase().trim();
  const firstWord = raw.split(/[\s(]/)[0];
  return (
    ALL_ZODIAC_SIGNS.find(
      (s) => s.id === firstWord || s.id === raw || s.name.toLowerCase().includes(firstWord)
    ) || ALL_ZODIAC_SIGNS[0]
  );
}

export function getFormattedDate(offsetDays = 0): string {
  const d = new Date(Date.now() + offsetDays * 86400000);
  return getISTDateKey(d);
}

function buildRashifalPayload(
  signDef: ZodiacSignDef,
  dateStr: string,
  dayOffset: number,
  llmData?: LlmRashifalSignData | null,
  source = FALLBACK_RASHIFAL_SOURCE
) {
  const dateHash = dateStr.split('-').reduce((acc, part) => acc + (parseInt(part, 10) || 0), 0);
  const signIndex = Math.max(0, ALL_ZODIAC_SIGNS.findIndex((s) => s.id === signDef.id));
  const seed = Math.abs(dateHash * 17 + signIndex * 31 + (dayOffset + 2) * 13) % 1000;

  const financeScore = llmData?.scores?.finance ?? 70 + (seed % 28);
  const loveScore = llmData?.scores?.love ?? 72 + ((seed * 3) % 26);
  const healthScore = llmData?.scores?.health ?? 74 + ((seed * 7) % 24);
  const overallScore =
    llmData?.scores?.overall ?? Math.round(financeScore * 0.35 + loveScore * 0.3 + healthScore * 0.35);

  const luckyNumbers = [signDef.luckyNumberBase, ((signDef.luckyNumberBase + (seed % 5) + 1) % 9) + 1];
  const chosenLuckyNumber = luckyNumbers[seed % luckyNumbers.length];

  const tips = [
    `Offer morning arghya with sacred water to Lord Surya to dissolve karmic friction and energize your aura.`,
    `Chant '${signDef.mantra}' 11 times during twilight for peace of mind and success in pending negotiations.`,
    `Feed jaggery and roti to a sacred cow to enhance the benefic rays of your ruling planet ${signDef.lord}.`,
    `Avoid impulsive financial commitments after sunset today; practice 10 minutes of silent meditation instead.`,
    `Wear your lucky color ${signDef.luckyColor} for meetings or auspicious beginnings to invite positive planetary resonance.`,
  ];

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
    luckyNumber: llmData?.luckyNumber || chosenLuckyNumber,
    luckyColor: llmData?.luckyColor || signDef.luckyColor,
    tipOfTheDay: llmData?.tipOfTheDay || tips[seed % tips.length],
    overview:
      llmData?.overview ||
      `Favorable planetary transits in ${signDef.name} illuminate your primary houses today with calm clarity.`,
    career:
      llmData?.career ||
      `Brihaspati and ${signDef.lord} support steady progress in your work and measured financial decisions.`,
    love:
      llmData?.love ||
      `Venus radiates soothing warmth and sincere understanding into your personal relationships today.`,
    health:
      llmData?.health ||
      `Pranic vitality remains balanced throughout the day with mindful hydration and rest.`,
    emotions: llmData?.emotions || '',
    travel: llmData?.travel || '',
    luck: llmData?.luck || '',
    remedy: llmData?.remedy || `Chant '${signDef.mantra}' 21 times while lighting a pure ghee diya.`,
    mantra: signDef.mantra,
    source,
  };
}

/**
 * Generates or reuses daily Rashifal predictions for all 12 signs for a given IST date + offset.
 */
export async function ensureDailyBatchForDate(
  dateStr: string,
  dayOffset: number,
  forceRefresh = false
): Promise<{ count: number; records: Record<string, any> }> {
  const isDbReady = mongoose.connection.readyState === 1;

  if (isDbReady && !forceRefresh) {
    const existingExact = await DailyRashifal.find({
      date: dateStr,
      dayOffset,
      source: LIVE_RASHIFAL_SOURCE,
    }).lean();

    if (existingExact.length >= ALL_ZODIAC_SIGNS.length) {
      const map: Record<string, any> = {};
      for (const doc of existingExact) map[doc.sign] = doc;
      return { count: existingExact.length, records: map };
    }

    // Reuse any already-generated live Fireworks predictions for the same IST date (e.g. yesterday's Today -> Yesterday)
    const existingByDate = await DailyRashifal.find({
      date: dateStr,
      source: LIVE_RASHIFAL_SOURCE,
    }).lean();

    if (existingByDate.length >= ALL_ZODIAC_SIGNS.length) {
      const bySign = new Map<string, any>();
      for (const doc of existingByDate) {
        if (!bySign.has(doc.sign)) bySign.set(doc.sign, doc);
      }
      if (bySign.size >= ALL_ZODIAC_SIGNS.length) {
        const clonedRecords: Record<string, any> = {};
        for (const signDef of ALL_ZODIAC_SIGNS) {
          const src = bySign.get(signDef.id);
          if (!src) continue;
          const clonedPayload = {
            sign: src.sign,
            rashiName: src.rashiName,
            date: dateStr,
            dayOffset,
            scores: src.scores,
            luckyNumber: src.luckyNumber,
            luckyColor: src.luckyColor,
            tipOfTheDay: src.tipOfTheDay,
            overview: src.overview,
            career: src.career,
            love: src.love,
            health: src.health,
            emotions: src.emotions || '',
            travel: src.travel || '',
            luck: src.luck || '',
            remedy: src.remedy || '',
            mantra: src.mantra || signDef.mantra,
            translations: src.translations || {},
            source: LIVE_RASHIFAL_SOURCE,
          };
          const saved = await DailyRashifal.findOneAndUpdate(
            { sign: signDef.id, date: dateStr, dayOffset },
            { $set: clonedPayload },
            { upsert: true, new: true, setDefaultsOnInsert: true }
          ).lean();
          clonedRecords[signDef.id] = saved || clonedPayload;
        }
        return { count: Object.keys(clonedRecords).length, records: clonedRecords };
      }
    }
  }

  // Generate all 12 signs in a single batched Fireworks AI call
  const llmBatch = await RashifalLlmService.generateAllSignsForDate(dateStr);
  const records: Record<string, any> = {};
  let upserted = 0;

  for (const signDef of ALL_ZODIAC_SIGNS) {
    const llmEntry = llmBatch?.[signDef.id] || null;
    const source = llmEntry ? LIVE_RASHIFAL_SOURCE : FALLBACK_RASHIFAL_SOURCE;
    const payload = buildRashifalPayload(signDef, dateStr, dayOffset, llmEntry, source);

    if (isDbReady) {
      try {
        const updateDoc: any = { $set: forceRefresh ? { ...payload, translations: {} } : payload };
        const saved = await DailyRashifal.findOneAndUpdate(
          { sign: signDef.id, date: dateStr, dayOffset },
          updateDoc,
          { upsert: true, new: true, setDefaultsOnInsert: true }
        ).lean();
        records[signDef.id] = saved || payload;
        upserted++;
      } catch (itemErr: any) {
        console.warn(`⚠️ [DailyRashifalCron] Error upserting ${signDef.id} for ${dateStr}:`, itemErr.message);
        records[signDef.id] = payload;
      }
    } else {
      records[signDef.id] = payload;
      upserted++;
    }
  }

  return { count: upserted, records };
}

/**
 * Fetches cached Fireworks AI Rashifal for (sign, date, dayOffset) and translates on demand for any app language.
 */
export async function getOrCreateDailySignPrediction(
  signDef: ZodiacSignDef,
  targetDate: string,
  dayOffset: number,
  langCode = 'en'
): Promise<any> {
  const isDbReady = mongoose.connection.readyState === 1;
  let record: any = null;

  if (isDbReady) {
    try {
      record = await DailyRashifal.findOne({
        sign: signDef.id,
        date: targetDate,
        dayOffset,
        source: LIVE_RASHIFAL_SOURCE,
      }).lean();

      if (!record) {
        const sameDateLive = await DailyRashifal.findOne({
          sign: signDef.id,
          date: targetDate,
          source: LIVE_RASHIFAL_SOURCE,
        }).lean();

        if (sameDateLive) {
          const cloned = {
            sign: sameDateLive.sign,
            rashiName: sameDateLive.rashiName,
            date: targetDate,
            dayOffset,
            scores: sameDateLive.scores,
            luckyNumber: sameDateLive.luckyNumber,
            luckyColor: sameDateLive.luckyColor,
            tipOfTheDay: sameDateLive.tipOfTheDay,
            overview: sameDateLive.overview,
            career: sameDateLive.career,
            love: sameDateLive.love,
            health: sameDateLive.health,
            emotions: sameDateLive.emotions || '',
            travel: sameDateLive.travel || '',
            luck: sameDateLive.luck || '',
            remedy: sameDateLive.remedy || '',
            mantra: sameDateLive.mantra || signDef.mantra,
            translations: sameDateLive.translations || {},
            source: LIVE_RASHIFAL_SOURCE,
          };
          record =
            (await DailyRashifal.findOneAndUpdate(
              { sign: signDef.id, date: targetDate, dayOffset },
              { $set: cloned },
              { upsert: true, new: true, setDefaultsOnInsert: true }
            ).lean()) || cloned;
        }
      }
    } catch {
      record = null;
    }
  }

  if (!record || record.source !== LIVE_RASHIFAL_SOURCE) {
    const batch = await ensureDailyBatchForDate(targetDate, dayOffset, false);
    record = batch.records[signDef.id];
  }

  if (!record) {
    record = buildRashifalPayload(signDef, targetDate, dayOffset, null, FALLBACK_RASHIFAL_SOURCE);
  }

  const normalizedLang = (langCode || 'en').toLowerCase().trim();
  if (normalizedLang !== 'en') {
    const cachedTranslation = record.translations?.[normalizedLang];
    if (cachedTranslation?.overview) {
      return {
        ...record,
        ...cachedTranslation,
      };
    }

    const translated = await RashifalLlmService.translateRashifal(
      `${signDef.id}:${targetDate}`,
      {
        overview: record.overview,
        career: record.career,
        love: record.love,
        health: record.health,
        tipOfTheDay: record.tipOfTheDay,
        luckyColor: record.luckyColor,
        remedy: record.remedy,
      },
      normalizedLang
    );

    if (translated) {
      if (isDbReady && record.source === LIVE_RASHIFAL_SOURCE) {
        await DailyRashifal.updateMany(
          { sign: signDef.id, date: targetDate },
          { $set: { [`translations.${normalizedLang}`]: translated } }
        ).catch(() => null);
      }
      return {
        ...record,
        ...translated,
      };
    }
  }

  return record;
}

/**
 * Runs the daily batch cron job across all 12 signs for [today, tomorrow, yesterday].
 */
export async function runDailyRashifalJob(
  forceRefresh = false
): Promise<{ success: boolean; count: number; date: string }> {
  console.log('🔮 [DailyRashifalCron] Starting Fireworks AI Daily Rashifal batch...');
  const offsets = [0, 1, -1];
  let totalUpserted = 0;

  try {
    for (const offset of offsets) {
      const dateStr = getFormattedDate(offset);
      const { count } = await ensureDailyBatchForDate(dateStr, offset, forceRefresh);
      totalUpserted += count;
    }

    console.log(
      `✅ [DailyRashifalCron] Successfully cached ${totalUpserted} Fireworks AI predictions around ${getFormattedDate(0)}.`
    );
    return { success: true, count: totalUpserted, date: getFormattedDate(0) };
  } catch (err: any) {
    console.error('❌ [DailyRashifalCron] Failed running daily rashifal cron:', err);
    return { success: false, count: totalUpserted, date: getFormattedDate(0) };
  }
}

export function initRashifalCron(): void {
  cron.schedule(
    '5 0 * * *',
    async () => {
      console.log('⏰ [DailyRashifalCron] Midnight IST trigger activated!');
      await runDailyRashifalJob(false);
    },
    {
      timezone: 'Asia/Kolkata',
      noOverlap: true,
    }
  );

  console.log('🕒 [DailyRashifalCron] Scheduled daily midnight cron at 00:05 AM IST (Asia/Kolkata).');

  setTimeout(async () => {
    try {
      const todayStr = getFormattedDate(0);
      const tomorrowStr = getFormattedDate(1);
      const [todayLiveCount, tomorrowLiveCount] = await Promise.all([
        DailyRashifal.countDocuments({
          date: todayStr,
          dayOffset: 0,
          source: LIVE_RASHIFAL_SOURCE,
        }),
        DailyRashifal.countDocuments({
          date: tomorrowStr,
          dayOffset: 1,
          source: LIVE_RASHIFAL_SOURCE,
        }),
      ]);

      if (todayLiveCount < ALL_ZODIAC_SIGNS.length || tomorrowLiveCount < ALL_ZODIAC_SIGNS.length) {
        console.log(
          `📡 [DailyRashifalCron] Generating Fireworks AI rashifals (today=${todayLiveCount}/${ALL_ZODIAC_SIGNS.length}, tomorrow=${tomorrowLiveCount}/${ALL_ZODIAC_SIGNS.length})...`
        );
        await runDailyRashifalJob(false);
      } else {
        console.log(
          `✨ [DailyRashifalCron] Today's & tomorrow's Fireworks AI predictions already cached (${todayLiveCount}/${ALL_ZODIAC_SIGNS.length}).`
        );
      }
    } catch (e: any) {
      console.warn('⚠️ [DailyRashifalCron] Startup check error:', e.message);
    }
  }, 3000);
}
