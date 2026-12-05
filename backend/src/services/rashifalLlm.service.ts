import { env } from '../config/env';

export interface LlmRashifalSignData {
  overview: string;
  career: string;
  love: string;
  health: string;
  emotions: string;
  travel: string;
  luck: string;
  tipOfTheDay: string;
  remedy: string;
  luckyNumber: number;
  luckyColor: string;
  scores: {
    finance: number;
    love: number;
    health: number;
    overall: number;
  };
}

export interface TranslatedRashifalEntry {
  overview: string;
  career: string;
  love: string;
  health: string;
  tipOfTheDay?: string;
  luckyColor?: string;
  remedy?: string;
}

const FIREWORKS_CHAT_URL = 'https://api.fireworks.ai/inference/v1/chat/completions';
const FIREWORKS_RASHIFAL_MODEL = 'accounts/fireworks/models/deepseek-v4p1-flash';

const ZODIAC_CATALOG: Array<{ id: string; rashi: string; lord: string; element: string }> = [
  { id: 'aries', rashi: 'Mesha (Aries)', lord: 'Mars', element: 'Fire' },
  { id: 'taurus', rashi: 'Vrishabha (Taurus)', lord: 'Venus', element: 'Earth' },
  { id: 'gemini', rashi: 'Mithuna (Gemini)', lord: 'Mercury', element: 'Air' },
  { id: 'cancer', rashi: 'Karka (Cancer)', lord: 'Moon', element: 'Water' },
  { id: 'leo', rashi: 'Simha (Leo)', lord: 'Sun', element: 'Fire' },
  { id: 'virgo', rashi: 'Kanya (Virgo)', lord: 'Mercury', element: 'Earth' },
  { id: 'libra', rashi: 'Tula (Libra)', lord: 'Venus', element: 'Air' },
  { id: 'scorpio', rashi: 'Vrishchika (Scorpio)', lord: 'Mars', element: 'Water' },
  { id: 'sagittarius', rashi: 'Dhanu (Sagittarius)', lord: 'Jupiter', element: 'Fire' },
  { id: 'capricorn', rashi: 'Makara (Capricorn)', lord: 'Saturn', element: 'Earth' },
  { id: 'aquarius', rashi: 'Kumbha (Aquarius)', lord: 'Saturn', element: 'Air' },
  { id: 'pisces', rashi: 'Meena (Pisces)', lord: 'Jupiter', element: 'Water' },
];

const LANGUAGE_LABELS: Record<string, string> = {
  en: 'English',
  hi: 'Hindi (हिन्दी, Devanagari script)',
  bn: 'Bengali (বাংলা, Bengali script)',
  te: 'Telugu (తెలుగు, Telugu script)',
  mr: 'Marathi (मराठी, Devanagari script)',
  ta: 'Tamil (தமிழ், Tamil script)',
  gu: 'Gujarati (ગુજરાતી, Gujarati script)',
  kn: 'Kannada (ಕನ್ನಡ, Kannada script)',
  ml: 'Malayalam (മലയാളം, Malayalam script)',
  pa: 'Punjabi (ਪੰਜਾਬੀ, Gurmukhi script)',
  or: 'Odia (ଓଡ଼ିଆ, Odia script)',
};

const inFlightBatchByDate = new Map<string, Promise<Record<string, LlmRashifalSignData> | null>>();
const inFlightTranslations = new Map<string, Promise<TranslatedRashifalEntry | null>>();

function clampScore(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(65, Math.min(98, Math.round(n)));
}

function clampLuckyNumber(value: unknown, fallback: number): number {
  const n = Number(value);
  if (!Number.isFinite(n)) return fallback;
  const rounded = Math.round(n);
  if (rounded >= 1 && rounded <= 9) return rounded;
  return ((Math.abs(rounded) - 1) % 9) + 1;
}

function cleanText(val: unknown, fallback = ''): string {
  if (typeof val !== 'string') return fallback;
  return val.trim() || fallback;
}

function parseJsonSafe(raw: string): any {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  try {
    return JSON.parse(trimmed);
  } catch {
    const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
    if (fenced?.[1]) {
      try {
        return JSON.parse(fenced[1].trim());
      } catch {}
    }
    const firstBrace = trimmed.indexOf('{');
    const lastBrace = trimmed.lastIndexOf('}');
    if (firstBrace !== -1 && lastBrace > firstBrace) {
      try {
        return JSON.parse(trimmed.slice(firstBrace, lastBrace + 1));
      } catch {}
    }
    return null;
  }
}

export class RashifalLlmService {
  private static async callFireworksJson(
    messages: Array<{ role: 'system' | 'user'; content: string }>,
    maxTokens = 4500,
    temperature = 0.7,
    timeoutMs = 45000
  ): Promise<any | null> {
    const apiKey = (env.FIREWORKS_API_KEY || '').trim();
    if (!apiKey) {
      console.warn('⚠️ [RashifalLlmService] FIREWORKS_API_KEY is not configured.');
      return null;
    }

    const model = FIREWORKS_RASHIFAL_MODEL;

    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(FIREWORKS_CHAT_URL, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${apiKey}`,
          },
          body: JSON.stringify({
            model,
            messages,
            reasoning_effort: 'none',
            response_format: { type: 'json_object' },
            max_tokens: maxTokens,
            temperature,
          }),
          signal: AbortSignal.timeout(timeoutMs),
        });

        const rawBody = await res.text();
        if (res.status === 429 || res.status >= 500) {
          console.warn(`⚠️ [RashifalLlmService] Fireworks HTTP ${res.status} on attempt ${attempt + 1}`);
          if (attempt === 0) {
            await new Promise((resolve) => setTimeout(resolve, 1200));
            continue;
          }
          return null;
        }

        if (!res.ok) {
          console.warn(`⚠️ [RashifalLlmService] Fireworks HTTP ${res.status}:`, rawBody.slice(0, 240));
          return null;
        }

        const parsedEnvelope = parseJsonSafe(rawBody);
        const content = parsedEnvelope?.choices?.[0]?.message?.content;
        if (!content || typeof content !== 'string') {
          console.warn('⚠️ [RashifalLlmService] Fireworks returned empty completion content.');
          return null;
        }

        const jsonContent = parseJsonSafe(content);
        if (!jsonContent || typeof jsonContent !== 'object') {
          console.warn('⚠️ [RashifalLlmService] Failed to parse JSON from Fireworks completion.');
          if (attempt === 0) continue;
          return null;
        }

        return jsonContent;
      } catch (err: any) {
        console.warn(`⚠️ [RashifalLlmService] Request error (attempt ${attempt + 1}):`, err?.message || err);
        if (attempt === 0) {
          await new Promise((resolve) => setTimeout(resolve, 800));
          continue;
        }
        return null;
      }
    }

    return null;
  }

  private static normalizeSignEntry(raw: any, dateStr: string, signIdx: number): LlmRashifalSignData | null {
    if (!raw || typeof raw !== 'object') return null;

    const overview = cleanText(raw.overview);
    const career = cleanText(raw.career);
    const love = cleanText(raw.love);
    const health = cleanText(raw.health);

    if (!overview || !career || !love || !health) {
      return null;
    }

    const dateSeed = dateStr.split('-').reduce((acc, part) => acc + (parseInt(part, 10) || 0), 0);
    const seed = Math.abs(dateSeed * 17 + signIdx * 31) % 1000;

    const financeScore = clampScore(raw.scores?.finance, 72 + (seed % 24));
    const loveScore = clampScore(raw.scores?.love, 73 + ((seed * 3) % 23));
    const healthScore = clampScore(raw.scores?.health, 74 + ((seed * 7) % 22));
    const overallScore = clampScore(
      raw.scores?.overall,
      Math.round(financeScore * 0.35 + loveScore * 0.3 + healthScore * 0.35)
    );

    const luckText = cleanText(raw.luck, cleanText(raw.tipOfTheDay, 'Favorable planetary alignment brings steady clarity.'));
    const tipText = cleanText(raw.tipOfTheDay, luckText);

    return {
      overview,
      career,
      love,
      health,
      emotions: cleanText(raw.emotions, 'Maintain calm discernment in interactions.'),
      travel: cleanText(raw.travel, 'Short planned journeys run smoothly with timely preparation.'),
      luck: luckText,
      tipOfTheDay: tipText,
      remedy: cleanText(raw.remedy),
      luckyNumber: clampLuckyNumber(raw.luckyNumber, (seed % 9) + 1),
      luckyColor: cleanText(raw.luckyColor, 'Saffron Gold'),
      scores: {
        finance: financeScore,
        love: loveScore,
        health: healthScore,
        overall: overallScore,
      },
    };
  }

  /**
   * Generates daily Vedic Rashifal predictions for all 12 Rashis for a specific IST date.
   * Deduplicates concurrent calls for the same date in-flight.
   */
  public static async generateAllSignsForDate(
    dateStr: string
  ): Promise<Record<string, LlmRashifalSignData> | null> {
    const existingFlight = inFlightBatchByDate.get(dateStr);
    if (existingFlight) {
      return existingFlight;
    }

    const run = async (): Promise<Record<string, LlmRashifalSignData> | null> => {
      const targetDateObj = new Date(`${dateStr}T06:00:00+05:30`);
      const weekday = Number.isNaN(targetDateObj.getTime())
        ? ''
        : targetDateObj.toLocaleDateString('en-US', { weekday: 'long', timeZone: 'Asia/Kolkata' });

      const signListPrompt = ZODIAC_CATALOG.map(
        (z) => `- "${z.id}": ${z.rashi} (Ruling planet: ${z.lord}, Element: ${z.element})`
      ).join('\n');

      const systemPrompt =
        'You are an experienced Vedic Jyotish scholar writing daily Rashifal predictions for an Indian spiritual app. ' +
        'Output ONLY valid JSON with no markdown or extra commentary. Keep tone warm, dignified, specific, and practical. ' +
        'Make predictions distinct for each sign and varied for the exact date and weekday.';

      const userPrompt =
        `Generate the daily Vedic Rashifal in English for date ${dateStr}${weekday ? ` (${weekday})` : ''} for all 12 signs:\n` +
        `${signListPrompt}\n\n` +
        'Return a JSON object whose top-level keys are the exact 12 lowercase sign IDs ("aries" through "pisces").\n' +
        'Each sign value must be an object with these exact keys:\n' +
        '{\n' +
        '  "overview": "2-3 concise sentences on overall planetary energy and day outlook",\n' +
        '  "career": "2 sentences on work, career, and financial decisions",\n' +
        '  "love": "2 sentences on family, partner harmony, and relationships",\n' +
        '  "health": "2 sentences on physical vitality, rest, and mental balance",\n' +
        '  "emotions": "1 short sentence on emotional mindset",\n' +
        '  "travel": "1 short sentence on travel or movement",\n' +
        '  "luck": "1 short sentence on auspicious timing or fortune",\n' +
        '  "tipOfTheDay": "1 actionable daily guidance or spiritual habit",\n' +
        '  "remedy": "1 simple traditional Vedic remedy",\n' +
        '  "luckyNumber": integer between 1 and 9,\n' +
        '  "luckyColor": "1-2 word auspicious color name",\n' +
        '  "scores": { "finance": integer 70-96, "love": integer 70-96, "health": integer 72-97, "overall": integer 72-96 }\n' +
        '}';

      const parsed = await this.callFireworksJson(
        [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: userPrompt },
        ],
        5000,
        0.75,
        55000
      );

      if (!parsed || typeof parsed !== 'object') {
        return null;
      }

      // Support either { aries: {...}, ... } or { signs: { aries: {...} } }
      const container =
        parsed.signs && typeof parsed.signs === 'object' && !Array.isArray(parsed.signs)
          ? parsed.signs
          : parsed.predictions && typeof parsed.predictions === 'object' && !Array.isArray(parsed.predictions)
          ? parsed.predictions
          : parsed;

      const normalizedContainer: Record<string, any> = {};
      for (const [k, v] of Object.entries(container)) {
        const cleanKey = k.toLowerCase().trim();
        normalizedContainer[cleanKey] = v;
        const matched = ZODIAC_CATALOG.find(
          (z) => cleanKey === z.id || cleanKey.includes(z.id) || cleanKey.includes(z.rashi.split(' ')[0].toLowerCase())
        );
        if (matched && !normalizedContainer[matched.id]) {
          normalizedContainer[matched.id] = v;
        }
      }

      const result: Record<string, LlmRashifalSignData> = {};
      ZODIAC_CATALOG.forEach((z, idx) => {
        const entry = this.normalizeSignEntry(normalizedContainer[z.id], dateStr, idx);
        if (entry) {
          result[z.id] = entry;
        }
      });

      if (Object.keys(result).length === 0) {
        return null;
      }

      // Backfill any rare missing sign individually so all 12 signs succeed
      const missingSigns = ZODIAC_CATALOG.filter((z) => !result[z.id]);
      for (const z of missingSigns) {
        const single = await this.generateSingleSignForDate(z.id, dateStr);
        if (single) {
          result[z.id] = single;
        }
      }

      return result;
    };

    const promise = run().finally(() => {
      inFlightBatchByDate.delete(dateStr);
    });
    inFlightBatchByDate.set(dateStr, promise);
    return promise;
  }

  /**
   * Fallback generator for a single sign if a batch omitted one sign or single sign refresh is requested.
   */
  public static async generateSingleSignForDate(
    signId: string,
    dateStr: string
  ): Promise<LlmRashifalSignData | null> {
    const idx = Math.max(0, ZODIAC_CATALOG.findIndex((z) => z.id === signId));
    const signMeta = ZODIAC_CATALOG[idx] || ZODIAC_CATALOG[0];

    const parsed = await this.callFireworksJson(
      [
        {
          role: 'system',
          content: 'You are an experienced Vedic Jyotish scholar. Output ONLY valid JSON.',
        },
        {
          role: 'user',
          content:
            `Generate the daily Vedic Rashifal in English for ${signMeta.rashi} (lord ${signMeta.lord}, ${signMeta.element}) on ${dateStr}. ` +
            'Return JSON with keys: overview, career, love, health, emotions, travel, luck, tipOfTheDay, remedy, luckyNumber (1-9), luckyColor, scores ({ finance, love, health, overall } 70-96).',
        },
      ],
      900,
      0.7,
      25000
    );

    return this.normalizeSignEntry(parsed, dateStr, idx);
  }

  /**
   * Translates an English Rashifal entry into any of the 10 supported Indian app languages.
   * Deduplicates concurrent translation requests for the same sign/date/language.
   */
  public static async translateRashifal(
    cacheKey: string,
    source: TranslatedRashifalEntry,
    langCode: string
  ): Promise<TranslatedRashifalEntry | null> {
    const cleanCode = (langCode || 'en').toLowerCase().trim();
    if (cleanCode === 'en') {
      return source;
    }

    const flightKey = `${cacheKey}:${cleanCode}`;
    const existing = inFlightTranslations.get(flightKey);
    if (existing) {
      return existing;
    }

    const targetLanguage = LANGUAGE_LABELS[cleanCode];
    if (!targetLanguage) {
      return null;
    }

    const run = async (): Promise<TranslatedRashifalEntry | null> => {
      const payloadToTranslate = {
        overview: source.overview || '',
        career: source.career || '',
        love: source.love || '',
        health: source.health || '',
        tipOfTheDay: source.tipOfTheDay || '',
        luckyColor: source.luckyColor || '',
        remedy: source.remedy || '',
      };

      const parsed = await this.callFireworksJson(
        [
          {
            role: 'system',
            content:
              'You are a native Indian astrological translator. Output ONLY valid JSON preserving exact keys. ' +
              `Translate naturally and accurately into ${targetLanguage}.`,
          },
          {
            role: 'user',
            content:
              `Translate every value of this JSON into ${targetLanguage}, keeping the exact JSON keys:\n` +
              JSON.stringify(payloadToTranslate),
          },
        ],
        1400,
        0.25,
        25000
      );

      if (!parsed || typeof parsed !== 'object') {
        return null;
      }

      const overview = cleanText(parsed.overview);
      const career = cleanText(parsed.career);
      const love = cleanText(parsed.love);
      const health = cleanText(parsed.health);
      if (!overview || !career || !love || !health) {
        return null;
      }

      return {
        overview,
        career,
        love,
        health,
        tipOfTheDay: cleanText(parsed.tipOfTheDay, source.tipOfTheDay || ''),
        luckyColor: cleanText(parsed.luckyColor, source.luckyColor || ''),
        remedy: cleanText(parsed.remedy, source.remedy || ''),
      };
    };

    const promise = run().finally(() => {
      inFlightTranslations.delete(flightKey);
    });
    inFlightTranslations.set(flightKey, promise);
    return promise;
  }
}

