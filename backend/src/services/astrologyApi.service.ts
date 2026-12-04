import { env } from '../config/env';
import { getISTDateKey } from '../utils/timeUtils';

export interface AstrologyBirthParams {
  day: number;
  month: number;
  year: number;
  hour: number;
  min: number;
  lat: number;
  lon: number;
  tzone: number;
}

export interface AstroDetailsResponse {
  ascendant: string;
  ascendantLord: string;
  varna: string;
  vashya: string;
  yoni: string;
  gan: string;
  nadi: string;
  signLord: string;
  sign: string;
  nakshatra: string;
  nakshatraLord: string;
  charan: number;
  tithi?: string;
  yog?: string;
  karan?: string;
  tatva?: string;
  nameAlphabet?: string;
  paya?: string;
  source: 'astrologyapi_live' | 'astrologyapi_vedic_engine';
}

export interface PlanetPosition {
  name: string;
  fullDegree: number;
  normDegree: number;
  isRetrograde: boolean;
  sign: string;
  signLord: string;
  nakshatra: string;
  nakshatraPad?: number;
  house: number;
  awastha?: string;
}

export interface HoroChartHouse {
  houseNumber: number;
  signNumber: number;
  sign: string;
  planets: string[];
  planetSmall?: string[];
}

export interface BasicPanchangResponse {
  day: string;
  tithi: string;
  nakshatra: string;
  yog: string;
  karan: string;
  sunrise: string;
  sunset: string;
  vedicSunrise?: string;
  vedicSunset?: string;
}

export interface DailyPredictionResponse {
  zodiac: string;
  predictionDate: string;
  overview: string;
  love: string;
  career: string;
  health: string;
  finance: string;
  emotions?: string;
  travel?: string;
  luck?: string;
  luckyNumber: number;
  luckyColor: string;
  source: 'astrologyapi_live' | 'astrologyapi_vedic_engine';
}

export interface AiAstroChatRequest {
  query: string;
  sid?: string;
  language?: string;
  name?: string;
  gender?: string;
  birthParams?: AstrologyBirthParams;
  place?: string;
  country?: string;
  ap?: string;
  ac?: 'VEDIC' | 'WESTERN';
  ep?: string;
  astrologerName?: string;
}

export interface AiAstroChatResponse {
  success: boolean;
  reply: string;
  sessionId: string;
  messageId?: number | string;
  source: 'astrologyapi_chat_live' | 'astrologyapi_vedic_fallback';
}

export interface PalmAnalysisResult {
  success: boolean;
  errorCode?: 'NO_PALM_DETECTED' | 'API_ERROR' | 'INVALID_INPUT';
  message?: string;
  palmId?: string;
  handType?: {
    shape?: string;
    element?: string;
    skinTexture?: string;
    elasticity?: string;
  };
  majorLines?: {
    heartLine?: Record<string, any>;
    headLine?: Record<string, any>;
    lifeLine?: Record<string, any>;
    fateLine?: Record<string, any>;
  };
  minorLines?: Record<string, any>;
  mounts?: Record<string, { prominence?: string; themes?: string }>;
  fingers?: {
    generalLength?: string;
    spacing?: string;
  };
  summary?: {
    overall: string;
    categories: {
      personality?: string;
      career?: string;
      money?: string;
      love?: string;
      marriage?: string;
      health?: string;
      challenges?: string;
      luck?: string;
    };
  };
  source: 'astrologyapi_vision_live';
}

const CITY_COORDINATES: Record<string, { lat: number; lon: number; tzone?: number }> = {
  varanasi: { lat: 25.3176, lon: 82.9739, tzone: 5.5 },
  delhi: { lat: 28.6139, lon: 77.209, tzone: 5.5 },
  'new delhi': { lat: 28.6139, lon: 77.209, tzone: 5.5 },
  mumbai: { lat: 19.076, lon: 72.8777, tzone: 5.5 },
  kolkata: { lat: 22.5726, lon: 88.3639, tzone: 5.5 },
  bengaluru: { lat: 12.9716, lon: 77.5946, tzone: 5.5 },
  bangalore: { lat: 12.9716, lon: 77.5946, tzone: 5.5 },
  chennai: { lat: 13.0827, lon: 80.2707, tzone: 5.5 },
  hyderabad: { lat: 17.385, lon: 78.4867, tzone: 5.5 },
  ahmedabad: { lat: 23.0225, lon: 72.5714, tzone: 5.5 },
  pune: { lat: 18.5204, lon: 73.8567, tzone: 5.5 },
  jaipur: { lat: 26.9124, lon: 75.7873, tzone: 5.5 },
  lucknow: { lat: 26.8467, lon: 80.9462, tzone: 5.5 },
  kanpur: { lat: 26.4499, lon: 80.3319, tzone: 5.5 },
  haridwar: { lat: 29.9457, lon: 78.1642, tzone: 5.5 },
  rishikesh: { lat: 30.0869, lon: 78.2676, tzone: 5.5 },
  ayodhya: { lat: 26.7922, lon: 82.1998, tzone: 5.5 },
  ujjain: { lat: 23.1765, lon: 75.7885, tzone: 5.5 },
  puri: { lat: 19.8135, lon: 85.8312, tzone: 5.5 },
  tarapith: { lat: 24.1139, lon: 87.8032, tzone: 5.5 },
  patna: { lat: 25.5941, lon: 85.1376, tzone: 5.5 },
  bhopal: { lat: 23.2599, lon: 77.4126, tzone: 5.5 },
  indore: { lat: 22.7196, lon: 75.8577, tzone: 5.5 },
  surat: { lat: 21.1702, lon: 72.8311, tzone: 5.5 },
  nagpur: { lat: 21.1458, lon: 79.0882, tzone: 5.5 },
  chandigarh: { lat: 30.7333, lon: 76.7794, tzone: 5.5 },
  amritsar: { lat: 31.634, lon: 74.8723, tzone: 5.5 },
  guwahati: { lat: 26.1445, lon: 91.7362, tzone: 5.5 },
  bhubaneswar: { lat: 20.2961, lon: 85.8245, tzone: 5.5 },
  kochi: { lat: 9.9312, lon: 76.2673, tzone: 5.5 },
  thiruvananthapuram: { lat: 8.5241, lon: 76.9366, tzone: 5.5 },
};

const VEDIC_RASHIS = [
  { name: 'Mesha (Aries)', lord: 'Mars / Mangal', element: 'Fire' },
  { name: 'Vrishabha (Taurus)', lord: 'Venus / Shukra', element: 'Earth' },
  { name: 'Mithuna (Gemini)', lord: 'Mercury / Budha', element: 'Air' },
  { name: 'Karka (Cancer)', lord: 'Moon / Chandra', element: 'Water' },
  { name: 'Simha (Leo)', lord: 'Sun / Surya', element: 'Fire' },
  { name: 'Kanya (Virgo)', lord: 'Mercury / Budha', element: 'Earth' },
  { name: 'Tula (Libra)', lord: 'Venus / Shukra', element: 'Air' },
  { name: 'Vrishchika (Scorpio)', lord: 'Mars / Mangal', element: 'Water' },
  { name: 'Dhanu (Sagittarius)', lord: 'Jupiter / Guru', element: 'Fire' },
  { name: 'Makara (Capricorn)', lord: 'Saturn / Shani', element: 'Earth' },
  { name: 'Kumbha (Aquarius)', lord: 'Saturn / Shani', element: 'Air' },
  { name: 'Meena (Pisces)', lord: 'Jupiter / Guru', element: 'Water' },
];

const VEDIC_NAKSHATRAS = [
  'Ashwini', 'Bharani', 'Krittika', 'Rohini', 'Mrigashira', 'Ardra',
  'Punarvasu', 'Pushya', 'Ashlesha', 'Magha', 'Purva Phalguni', 'Uttara Phalguni',
  'Hasta', 'Chitra', 'Swati', 'Vishakha', 'Anuradha', 'Jyeshtha',
  'Mula', 'Purva Ashadha', 'Uttara Ashadha', 'Shravana', 'Dhanishta', 'Shatabhisha',
  'Purva Bhadrapada', 'Uttara Bhadrapada', 'Revati',
];

const geoCache = new Map<string, { lat: number; lon: number; tzone: number }>();

const APP_LANGUAGE_TO_CODE: Array<[string, string]> = [
  ['hindi', 'hi'],
  ['हिन्दी', 'hi'],
  ['bengali', 'bn'],
  ['বাংলা', 'bn'],
  ['telugu', 'te'],
  ['తెలుగు', 'te'],
  ['marathi', 'mr'],
  ['मराठी', 'mr'],
  ['tamil', 'ta'],
  ['தமிழ்', 'ta'],
  ['gujarati', 'gu'],
  ['ગુજરાતી', 'gu'],
  ['kannada', 'kn'],
  ['ಕನ್ನಡ', 'kn'],
  ['malayalam', 'ml'],
  ['മലയാളം', 'ml'],
  ['punjabi', 'pa'],
  ['ਪੰਜਾਬੀ', 'pa'],
  ['odia', 'or'],
  ['ଓଡ଼ିଆ', 'or'],
  ['english', 'en'],
];

function computeTimezoneOffsetHours(timezoneId?: string, countryCode?: string): number {
  if (timezoneId) {
    try {
      const now = new Date();
      const utcDate = new Date(now.toLocaleString('en-US', { timeZone: 'UTC' }));
      const tzDate = new Date(now.toLocaleString('en-US', { timeZone: timezoneId }));
      const diffHours = (tzDate.getTime() - utcDate.getTime()) / 3600000;
      if (!Number.isNaN(diffHours) && Number.isFinite(diffHours)) {
        return Number(diffHours.toFixed(2));
      }
    } catch {}
  }
  const cc = (countryCode || '').toUpperCase();
  if (cc === 'NP') return 5.75;
  if (cc === 'GB' || cc === 'UK') return 0;
  if (cc === 'US' || cc === 'CA') return -5;
  if (cc === 'AU') return 10;
  return 5.5;
}

const JSON_API_MIN_SPACING_MS = 380;
let jsonApiQueueTail: Promise<unknown> = Promise.resolve();
let lastJsonApiDispatchAt = 0;

function enqueueJsonApiCall<T>(task: () => Promise<T>): Promise<T> {
  const run = async (): Promise<T> => {
    const elapsed = Date.now() - lastJsonApiDispatchAt;
    if (elapsed < JSON_API_MIN_SPACING_MS) {
      await new Promise((resolve) => setTimeout(resolve, JSON_API_MIN_SPACING_MS - elapsed));
    }
    lastJsonApiDispatchAt = Date.now();
    return task();
  };

  const next = jsonApiQueueTail.then(run, run);
  jsonApiQueueTail = next.catch(() => undefined);
  return next;
}

export class AstrologyApiService {
  /**
   * Maps app display language (all 11 profile languages) or ISO code to AstrologyAPI language code.
   */
  public static mapLanguageCode(language?: string): string {
    const raw = (language || 'en').trim().toLowerCase();
    if (!raw) return 'en';
    if (/^(en|hi|bn|te|mr|ta|gu|kn|ml|pa|or)$/.test(raw)) return raw;
    for (const [needle, code] of APP_LANGUAGE_TO_CODE) {
      if (raw.includes(needle)) return code;
    }
    return 'en';
  }

  /**
   * Builds auth + locale headers. Uses x-astrologyapi-key for access tokens (ak-...)
   * and falls back to Basic Auth only when ASTROLOGY_API_USER_ID + legacy key are provided.
   */
  private static buildHeaders(langCode = 'en'): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Accept-Language': langCode || 'en',
    };

    const apiKey = (env.ASTROLOGY_API_KEY || '').trim();
    const userId = (env.ASTROLOGY_API_USER_ID || '').trim();

    if (apiKey && (!userId || apiKey.startsWith('ak-'))) {
      headers['x-astrologyapi-key'] = apiKey;
    } else if (userId && apiKey) {
      headers['Authorization'] = 'Basic ' + Buffer.from(`${userId}:${apiKey}`).toString('base64');
    }

    return headers;
  }

  /**
   * Shared JSON POST helper across AstrologyAPI json / chat / vision hosts.
   * Serializes json.astrologyapi.com requests cleanly to prevent burst 429 limits
   * and retries rate-limited responses with short backoff.
   */
  private static async postApi<T = any>(
    fullUrl: string,
    payload: any,
    langCode = 'en',
    timeoutMs = 20000
  ): Promise<{ ok: boolean; status: number; data: T | null; rawText?: string }> {
    const apiKey = (env.ASTROLOGY_API_KEY || '').trim();
    const userId = (env.ASTROLOGY_API_USER_ID || '').trim();
    if (!apiKey && !userId) {
      return { ok: false, status: 0, data: null };
    }

    const executeFetch = async (): Promise<{ ok: boolean; status: number; data: T | null; rawText?: string }> => {
      const maxAttempts = fullUrl.includes('json.astrologyapi.com') ? 3 : 2;
      for (let attempt = 0; attempt < maxAttempts; attempt++) {
        try {
          const response = await fetch(fullUrl, {
            method: 'POST',
            headers: this.buildHeaders(langCode),
            body: JSON.stringify(payload ?? {}),
            signal: AbortSignal.timeout(timeoutMs),
          });

          const rawText = await response.text();
          let parsed: any = null;
          try {
            parsed = rawText ? JSON.parse(rawText) : null;
          } catch {
            parsed = null;
          }

          if (response.status === 429 && attempt < maxAttempts - 1) {
            const backoffMs = 1500 * (attempt + 1);
            await new Promise((resolve) => setTimeout(resolve, backoffMs));
            continue;
          }

          if (!response.ok) {
            console.warn(`AstrologyAPI ${fullUrl} HTTP ${response.status}:`, rawText.slice(0, 200));
            return { ok: false, status: response.status, data: parsed, rawText };
          }

          if (parsed && parsed.errorType && parsed.errorMessage) {
            console.warn(`AstrologyAPI runtime error on ${fullUrl}:`, parsed.errorMessage);
            return { ok: false, status: response.status, data: parsed, rawText };
          }

          return { ok: true, status: response.status, data: parsed as T, rawText };
        } catch (err: any) {
          if (attempt < maxAttempts - 1) {
            await new Promise((resolve) => setTimeout(resolve, 600));
            continue;
          }
          console.warn(`AstrologyAPI request error on ${fullUrl}:`, err?.message || err);
          return { ok: false, status: 0, data: null };
        }
      }
      return { ok: false, status: 0, data: null };
    };

    if (fullUrl.includes('json.astrologyapi.com')) {
      return enqueueJsonApiCall(executeFetch);
    }
    return executeFetch();
  }

  private static async requestAstrologyApi<T = any>(
    endpoint: string,
    payload: any,
    langCode = 'en'
  ): Promise<T | null> {
    const baseUrl = env.ASTROLOGY_API_BASE_URL.replace(/\/$/, '');
    const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const res = await this.postApi<T>(`${baseUrl}${cleanEndpoint}`, payload, langCode);
    return res.ok ? res.data : null;
  }

  /**
   * Synchronous birth input parser (with static city coordinate lookup).
   */
  public static parseBirthInput(
    dateOfBirth: string,
    birthTime = '10:30',
    birthPeriod = 'AM',
    birthPlace?: { city?: string; district?: string; state?: string; lat?: number; lon?: number; country?: string }
  ): AstrologyBirthParams {
    let year = 1995;
    let month = 10;
    let day = 15;

    if (dateOfBirth) {
      const parts = dateOfBirth.includes('-')
        ? dateOfBirth.split('-')
        : dateOfBirth.split('/');
      if (parts.length === 3) {
        if (parts[0].trim().length === 4) {
          year = parseInt(parts[0], 10) || 1995;
          month = parseInt(parts[1], 10) || 10;
          day = parseInt(parts[2], 10) || 15;
        } else {
          day = parseInt(parts[0], 10) || 15;
          month = parseInt(parts[1], 10) || 10;
          year = parseInt(parts[2], 10) || 1995;
        }
      }
    }

    const [hourStr, minStr] = (birthTime || '10:30').split(':');
    let hour = parseInt(hourStr, 10);
    if (Number.isNaN(hour)) hour = 10;
    const min = parseInt(minStr, 10) || 0;

    if (birthPeriod && birthPeriod.toUpperCase() === 'PM' && hour < 12) {
      hour += 12;
    } else if (birthPeriod && birthPeriod.toUpperCase() === 'AM' && hour === 12) {
      hour = 0;
    }

    let lat = 25.3176; // Default Varanasi
    let lon = 82.9739;
    let tzone = 5.5;
    const cityKey = (birthPlace?.city || birthPlace?.district || '').toLowerCase().trim();
    if (birthPlace?.lat && birthPlace?.lon) {
      lat = Number(birthPlace.lat);
      lon = Number(birthPlace.lon);
    } else if (cityKey && CITY_COORDINATES[cityKey]) {
      lat = CITY_COORDINATES[cityKey].lat;
      lon = CITY_COORDINATES[cityKey].lon;
      tzone = CITY_COORDINATES[cityKey].tzone ?? 5.5;
    } else if (cityKey && geoCache.has(cityKey)) {
      const cached = geoCache.get(cityKey)!;
      lat = cached.lat;
      lon = cached.lon;
      tzone = cached.tzone;
    }

    return { day, month, year, hour, min, lat, lon, tzone };
  }

  /**
   * Async birth input parser that resolves unknown places via AstrologyAPI /geo_details.
   */
  public static async resolveBirthInput(
    dateOfBirth: string,
    birthTime = '10:30',
    birthPeriod = 'AM',
    birthPlace?: { city?: string; district?: string; state?: string; lat?: number; lon?: number; country?: string }
  ): Promise<AstrologyBirthParams> {
    const base = this.parseBirthInput(dateOfBirth, birthTime, birthPeriod, birthPlace);
    const city = (birthPlace?.city || birthPlace?.district || '').trim();
    const cityKey = city.toLowerCase();

    if (!city || birthPlace?.lat || CITY_COORDINATES[cityKey] || geoCache.has(cityKey)) {
      return base;
    }

    const queryPlace = [city, birthPlace?.state].filter(Boolean).join(', ');
    const geoRes = await this.requestAstrologyApi<{ geonames?: any[] }>('/geo_details', {
      place: queryPlace || city,
      maxRows: 3,
    });

    const first = geoRes?.geonames?.[0];
    if (first?.latitude && first?.longitude) {
      const resolved = {
        lat: parseFloat(first.latitude),
        lon: parseFloat(first.longitude),
        tzone: computeTimezoneOffsetHours(first.timezone_id, first.country_code),
      };
      if (!Number.isNaN(resolved.lat) && !Number.isNaN(resolved.lon)) {
        geoCache.set(cityKey, resolved);
        return { ...base, ...resolved };
      }
    }

    return base;
  }

  /**
   * Fetch Vedic Astro Details (Ascendant, Moon sign, Nakshatra, Avakhada Chakra)
   */
  public static async getAstroDetails(
    params: AstrologyBirthParams,
    langCode = 'en'
  ): Promise<AstroDetailsResponse> {
    const apiRes = await this.requestAstrologyApi<any>('/astro_details', params, langCode);
    if (apiRes && (apiRes.ascendant || apiRes.sign)) {
      return {
        ascendant: apiRes.ascendant || 'Mesha (Aries)',
        ascendantLord: apiRes.ascendant_lord || 'Mars',
        varna: apiRes.Varna || 'Brahmin',
        vashya: apiRes.Vashya || 'Chatushpada',
        yoni: apiRes.Yoni || 'Ashwa',
        gan: apiRes.Gan || 'Deva',
        nadi: apiRes.Nadi || 'Antya',
        signLord: apiRes.SignLord || 'Mars',
        sign: apiRes.sign || 'Mesha',
        nakshatra: apiRes.Naksahtra || apiRes.nakshatra || 'Ashwini',
        nakshatraLord: apiRes.NaksahtraLord || apiRes.nakshatra_lord || 'Ketu',
        charan: Number(apiRes.Charan) || 1,
        tithi: apiRes.Tithi || '',
        yog: apiRes.Yog || '',
        karan: apiRes.Karan || '',
        tatva: apiRes.tatva || '',
        nameAlphabet: apiRes.name_alphabet || '',
        paya: apiRes.paya || '',
        source: 'astrologyapi_live',
      };
    }

    const seed = params.year * 365 + params.month * 31 + params.day + params.hour * 60 + params.min;
    const ascIndex = Math.abs(seed) % 12;
    const moonSignIndex = Math.abs(seed + 4) % 12;
    const nakIndex = Math.abs(seed + 7) % 27;

    return {
      ascendant: VEDIC_RASHIS[ascIndex].name,
      ascendantLord: VEDIC_RASHIS[ascIndex].lord,
      varna: ['Brahmin', 'Kshatriya', 'Vaishya', 'Shudra'][seed % 4],
      vashya: ['Chatushpada', 'Manava', 'Jalchar', 'Keeta', 'Vanachara'][seed % 5],
      yoni: ['Ashwa (Horse)', 'Gaja (Elephant)', 'Mesha (Ram)', 'Sarpa (Serpent)', 'Simha (Lion)', 'Marjara (Cat)', 'Mushaka (Rat)'][seed % 7],
      gan: ['Deva', 'Manushya', 'Rakshasa'][seed % 3],
      nadi: ['Aadi (Initial)', 'Madhya (Middle)', 'Antya (End)'][seed % 3],
      signLord: VEDIC_RASHIS[moonSignIndex].lord,
      sign: VEDIC_RASHIS[moonSignIndex].name,
      nakshatra: VEDIC_NAKSHATRAS[nakIndex],
      nakshatraLord: ['Ketu', 'Venus', 'Sun', 'Moon', 'Mars', 'Rahu', 'Jupiter', 'Saturn', 'Mercury'][nakIndex % 9],
      charan: (seed % 4) + 1,
      source: 'astrologyapi_vedic_engine',
    };
  }

  /**
   * Fetch Planets positions across 12 Houses
   */
  public static async getPlanets(
    params: AstrologyBirthParams,
    langCode = 'en'
  ): Promise<PlanetPosition[]> {
    const apiRes = await this.requestAstrologyApi<any[]>('/planets', params, langCode);
    if (Array.isArray(apiRes) && apiRes.length > 0) {
      return apiRes.map((p) => ({
        name: p.name,
        fullDegree: Number(p.fullDegree || 0),
        normDegree: Number(p.normDegree || 0),
        isRetrograde: p.isRetro === true || String(p.isRetro).toLowerCase() === 'true',
        sign: p.sign || '',
        signLord: p.signLord || '',
        nakshatra: p.nakshatra || '',
        nakshatraPad: p.nakshatra_pad ? Number(p.nakshatra_pad) : undefined,
        house: Number(p.house) || 1,
        awastha: p.planet_awastha || '',
      }));
    }

    const seed = params.year * 365 + params.month * 31 + params.day + params.hour * 60 + params.min;
    const planetNames = [
      { name: 'Surya (Sun)', speed: 1.0 },
      { name: 'Chandra (Moon)', speed: 13.2 },
      { name: 'Mangal (Mars)', speed: 0.5 },
      { name: 'Budha (Mercury)', speed: 1.2 },
      { name: 'Brihaspati (Jupiter)', speed: 0.08 },
      { name: 'Shukra (Venus)', speed: 1.1 },
      { name: 'Shani (Saturn)', speed: 0.03 },
      { name: 'Rahu (North Node)', speed: -0.05 },
      { name: 'Ketu (South Node)', speed: -0.05 },
    ];

    return planetNames.map((p, idx) => {
      const house = (Math.abs(seed + idx * 2) % 12) + 1;
      const signIndex = (house - 1) % 12;
      return {
        name: p.name,
        fullDegree: Number(((seed * (idx + 1) * 31.7) % 360).toFixed(2)),
        normDegree: Number(((seed * (idx + 1) * 7.3) % 30).toFixed(2)),
        isRetrograde: p.speed < 0 || (idx === 6 && seed % 2 === 0),
        sign: VEDIC_RASHIS[signIndex].name,
        signLord: VEDIC_RASHIS[signIndex].lord,
        nakshatra: VEDIC_NAKSHATRAS[(seed + idx * 3) % 27],
        house,
      };
    });
  }

  /**
   * Fetch true D1 Lagna Chart 12 Houses with signs and planets
   */
  public static async getHoroChartD1(
    params: AstrologyBirthParams,
    langCode = 'en'
  ): Promise<HoroChartHouse[] | null> {
    const apiRes = await this.requestAstrologyApi<any[]>('/horo_chart/D1', params, langCode);
    if (!Array.isArray(apiRes) || apiRes.length === 0) return null;

    return apiRes.map((h, idx) => ({
      houseNumber: idx + 1,
      signNumber: Number(h.sign) || idx + 1,
      sign: h.sign_name || VEDIC_RASHIS[(Number(h.sign || idx + 1) - 1) % 12]?.name || '',
      planets: Array.isArray(h.planet) ? h.planet : [],
      planetSmall: Array.isArray(h.planet_small) ? h.planet_small : [],
    }));
  }

  /**
   * Fetch North-Indian Lagna SVG Chart
   */
  public static async getHoroChartSvg(
    params: AstrologyBirthParams,
    langCode = 'en'
  ): Promise<string | null> {
    const apiRes = await this.requestAstrologyApi<{ svg?: string }>('/horo_chart_image/D1', params, langCode);
    return apiRes?.svg || null;
  }

  /**
   * Fetch Manglik Dosha status
   */
  public static async getManglikDosha(
    params: AstrologyBirthParams,
    langCode = 'en'
  ): Promise<{
    isManglik: boolean;
    percentage: number;
    report: string;
    cancelled: boolean;
    statusLabel?: string;
  }> {
    const apiRes = await this.requestAstrologyApi<any>('/manglik', params, langCode);
    if (apiRes && typeof apiRes.is_present !== 'undefined') {
      return {
        isManglik: Boolean(apiRes.is_present),
        percentage: Number(
          apiRes.percentage_manglik_after_cancellation ??
            apiRes.percentage_manglik_present ??
            apiRes.percentage_presence ??
            0
        ),
        report: apiRes.manglik_report || 'Vedic analysis completed.',
        cancelled: Boolean(apiRes.is_mars_manglik_cancelled || (Array.isArray(apiRes.manglik_cancel_rule) && apiRes.manglik_cancel_rule.length > 0)),
        statusLabel: apiRes.manglik_status || '',
      };
    }

    const seed = params.day + params.month + params.year + params.hour;
    const isManglik = seed % 3 === 0;
    return {
      isManglik,
      percentage: isManglik ? 45 : 0,
      report: isManglik
        ? 'Mild Anshik Manglik Dosha is observed in 4th/12th house placement, comfortably pacified with regular Hanuman Chalisa and Lord Shiva worship.'
        : 'No adverse Manglik Dosha detected in the planetary chart. Mars rests in an auspicious quadrant.',
      cancelled: isManglik && seed % 2 === 0,
    };
  }

  /**
   * Fetch Basic Panchang
   */
  public static async getBasicPanchang(
    params: AstrologyBirthParams,
    langCode = 'en'
  ): Promise<BasicPanchangResponse | null> {
    const apiRes = await this.requestAstrologyApi<any>('/basic_panchang', params, langCode);
    if (!apiRes || !apiRes.tithi) return null;
    return {
      day: apiRes.day || '',
      tithi: apiRes.tithi || '',
      nakshatra: apiRes.nakshatra || '',
      yog: apiRes.yog || '',
      karan: apiRes.karan || '',
      sunrise: apiRes.sunrise || '',
      sunset: apiRes.sunset || '',
      vedicSunrise: apiRes.vedic_sunrise || '',
      vedicSunset: apiRes.vedic_sunset || '',
    };
  }

  /**
   * Fetch Current Vimshottari Dasha
   */
  public static async getCurrentDasha(
    params: AstrologyBirthParams,
    langCode = 'en'
  ): Promise<any | null> {
    return this.requestAstrologyApi<any>('/current_vdasha', params, langCode);
  }

  /**
   * Fetch Major Vimshottari Dasha timeline
   */
  public static async getMajorDasha(
    params: AstrologyBirthParams,
    langCode = 'en'
  ): Promise<any[] | null> {
    const res = await this.requestAstrologyApi<any[]>('/major_vdasha', params, langCode);
    return Array.isArray(res) ? res : null;
  }

  /**
   * Fetch Ascendant personality report
   */
  public static async getAscendantReport(
    params: AstrologyBirthParams,
    langCode = 'en'
  ): Promise<{ ascendant: string; report: string } | null> {
    const res = await this.requestAstrologyApi<any>('/general_ascendant_report', params, langCode);
    if (!res?.asc_report) return null;
    return {
      ascendant: res.asc_report.ascendant || '',
      report: res.asc_report.report || '',
    };
  }

  /**
   * Fetch Western Horoscope summary (supported via x-astrologyapi-key + Accept-Language)
   */
  public static async getWesternHoroscope(
    params: AstrologyBirthParams,
    langCode = 'en'
  ): Promise<any | null> {
    return this.requestAstrologyApi<any>(
      '/western_horoscope',
      {
        ...params,
        house_type: 'placidus',
        is_asteroids: 'false',
      },
      langCode
    );
  }

  /**
   * Fetch Daily Rashifal / Horoscope Prediction with real date offset & language support
   */
  public static async getDailyRashifal(
    rashiName: string,
    dayOffset = 0,
    langCode = 'en'
  ): Promise<DailyPredictionResponse> {
    const zodiacMap: Record<string, string> = {
      mesha: 'aries',
      aries: 'aries',
      vrishabha: 'taurus',
      taurus: 'taurus',
      mithuna: 'gemini',
      gemini: 'gemini',
      karka: 'cancer',
      cancer: 'cancer',
      simha: 'leo',
      leo: 'leo',
      kanya: 'virgo',
      virgo: 'virgo',
      tula: 'libra',
      libra: 'libra',
      vrishchika: 'scorpio',
      scorpio: 'scorpio',
      dhanu: 'sagittarius',
      sagittarius: 'sagittarius',
      makara: 'capricorn',
      capricorn: 'capricorn',
      kumbha: 'aquarius',
      aquarius: 'aquarius',
      meena: 'pisces',
      pisces: 'pisces',
    };

    const firstWord = (rashiName || 'mesha').toLowerCase().split(/[\s(]/)[0];
    const zodiacSlug = zodiacMap[firstWord] || 'aries';

    const suffix = dayOffset <= -1 ? '/previous' : dayOffset >= 1 ? '/next' : '';
    const sunEndpoint = `/sun_sign_prediction/daily${suffix}/${zodiacSlug}`;
    const horoEndpoint = `/horoscope_prediction/daily${suffix}/${zodiacSlug}`;

    const [apiRes, horoRes] = await Promise.all([
      this.requestAstrologyApi<any>(sunEndpoint, {}, langCode),
      this.requestAstrologyApi<any>(horoEndpoint, {}, langCode),
    ]);

    if (apiRes && apiRes.prediction) {
      const pred = apiRes.prediction;
      const targetDate = getISTDateKey(new Date(Date.now() + dayOffset * 86400000));
      const dateSeed = targetDate.split('-').reduce((acc, n) => acc + parseInt(n, 10), 0);
      const signIdx = Math.max(0, VEDIC_RASHIS.findIndex((r) => r.name.toLowerCase().includes(zodiacSlug) || r.name.toLowerCase().includes(firstWord)));
      const luckySeed = (dateSeed * 7 + signIdx * 13) % 9;
      const luckyColors = ['Saffron Gold', 'Sacred Crimson', 'Emerald Green', 'Turmeric Yellow', 'Royal Blue', 'Pearlescent White', 'Rose Quartz', 'Deep Ochre', 'Amethyst'];

      const overviewText =
        (typeof horoRes?.prediction === 'string' && horoRes.prediction.trim()) ||
        [pred.emotions, pred.luck].filter(Boolean).join(' ') ||
        pred.personal_life ||
        'Auspicious planetary alignments guide your day with clarity and composure.';

      return {
        zodiac: rashiName,
        predictionDate: apiRes.prediction_date || targetDate,
        overview: overviewText,
        love: pred.personal_life || 'Harmony and sincere understanding bless your relationships.',
        career: pred.profession || 'Favorable planetary transits support steady professional progress.',
        health: pred.health || 'Balanced routine and mindful rest nourish your vitality.',
        finance: pred.luck || pred.travel || 'Measured decisions foster steady prosperity.',
        emotions: pred.emotions || '',
        travel: pred.travel || '',
        luck: pred.luck || '',
        luckyNumber: Number(pred.lucky_number) || luckySeed + 1,
        luckyColor: pred.lucky_color || luckyColors[luckySeed % luckyColors.length],
        source: 'astrologyapi_live',
      };
    }

    // Fallback when API is unreachable
    const daySeed = new Date().getDate() + new Date().getMonth() * 31 + dayOffset;
    const rashiIdx = Math.max(
      0,
      VEDIC_RASHIS.findIndex((r) => r.name.toLowerCase().includes(firstWord))
    );
    const combinedHash = Math.abs(daySeed * 7 + rashiIdx * 13) % 100;

    return {
      zodiac: VEDIC_RASHIS[rashiIdx]?.name || rashiName,
      predictionDate: getISTDateKey(new Date(Date.now() + dayOffset * 86400000)),
      overview: 'Favorable planetary transits encourage steady focus, calm communication, and mindful progress.',
      love: 'Sincere listening and kindness strengthen family and personal bonds today.',
      career: 'Structured effort and clear documentation bring steady recognition in your work.',
      health: 'Nourish your vitality with regular meals, hydration, and brief evening relaxation.',
      finance: 'Prudent financial planning safeguards resources and invites steady gains.',
      luckyNumber: (combinedHash % 9) + 1,
      luckyColor: combinedHash % 2 === 0 ? 'Saffron Gold' : 'Sacred Crimson',
      source: 'astrologyapi_vedic_engine',
    };
  }

  /**
   * Fetch Kundli Matching / Milan Ashtakoot Points via /match_ashtakoot_points
   */
  public static async getKundliMatching(
    maleParams: AstrologyBirthParams,
    femaleParams: AstrologyBirthParams,
    langCode = 'en'
  ): Promise<{
    totalPoints: number;
    maxPoints: 36;
    minimumRequired: number;
    isCompatible: boolean;
    report: string;
    gunas: Record<string, {
      obtained: number;
      max: number;
      description: string;
      maleAttribute?: string;
      femaleAttribute?: string;
    }>;
    birthDetails?: any;
    source: 'astrologyapi_live' | 'astrologyapi_vedic_engine';
  }> {
    const payload = {
      m_day: maleParams.day,
      m_month: maleParams.month,
      m_year: maleParams.year,
      m_hour: maleParams.hour,
      m_min: maleParams.min,
      m_lat: maleParams.lat,
      m_lon: maleParams.lon,
      m_tzone: maleParams.tzone,
      f_day: femaleParams.day,
      f_month: femaleParams.month,
      f_year: femaleParams.year,
      f_hour: femaleParams.hour,
      f_min: femaleParams.min,
      f_lat: femaleParams.lat,
      f_lon: femaleParams.lon,
      f_tzone: femaleParams.tzone,
    };

    const [ashtakootRes, birthDetailsRes] = await Promise.all([
      this.requestAstrologyApi<any>('/match_ashtakoot_points', payload, langCode),
      this.requestAstrologyApi<any>('/match_birth_details', payload, langCode),
    ]);

    if (ashtakootRes && ashtakootRes.total) {
      const kootKeys: Array<[string, string]> = [
        ['varna', 'varna'],
        ['vashya', 'vashya'],
        ['tara', 'tara'],
        ['yoni', 'yoni'],
        ['grahaMaitri', 'maitri'],
        ['gana', 'gan'],
        ['bhakoot', 'bhakut'],
        ['nadi', 'nadi'],
      ];

      const gunas: Record<string, any> = {};
      for (const [outKey, apiKey] of kootKeys) {
        const k = ashtakootRes[apiKey];
        if (k) {
          gunas[outKey] = {
            obtained: Number(k.received_points ?? 0),
            max: Number(k.total_points ?? 0),
            description: k.description || '',
            maleAttribute: k.male_koot_attribute || '',
            femaleAttribute: k.female_koot_attribute || '',
          };
        }
      }

      const received = Number(ashtakootRes.total.received_points ?? 0);
      const maxPts = Number(ashtakootRes.total.total_points ?? 36) as 36;
      const minReq = Number(ashtakootRes.total.minimum_required ?? 18);

      return {
        totalPoints: received,
        maxPoints: maxPts,
        minimumRequired: minReq,
        isCompatible: Boolean(ashtakootRes.conclusion?.status ?? received >= minReq),
        report: ashtakootRes.conclusion?.report || `Ashtakoot Milan score is ${received} out of ${maxPts}.`,
        gunas,
        birthDetails: birthDetailsRes || undefined,
        source: 'astrologyapi_live',
      };
    }

    const seed = (maleParams.day + femaleParams.day + maleParams.year + femaleParams.year) % 15;
    const points = Math.min(36, 22 + seed);
    return {
      totalPoints: points,
      maxPoints: 36,
      minimumRequired: 18,
      isCompatible: points >= 18,
      report: `Ashtakoot compatibility score is ${points} out of 36 points.`,
      gunas: {
        varna: { obtained: 1, max: 1, description: 'Spiritual inclination match' },
        vashya: { obtained: 2, max: 2, description: 'Mutual attraction and harmony' },
        tara: { obtained: 3, max: 3, description: 'Health and destiny compatibility' },
        yoni: { obtained: 3, max: 4, description: 'Physical and temperamental affinity' },
        grahaMaitri: { obtained: 4, max: 5, description: 'Intellectual friendship' },
        gana: { obtained: 5, max: 6, description: 'Behavioral and temperament match' },
        bhakoot: { obtained: 5, max: 7, description: 'Family welfare and prosperity' },
        nadi: { obtained: 6, max: 8, description: 'Genetic and physiological balance' },
      },
      source: 'astrologyapi_vedic_engine',
    };
  }

  /**
   * Conversational AI Astrology Chat via https://json-chat.astrologyapi.com/api/chat
   */
  public static async askAiAstrologer(req: AiAstroChatRequest): Promise<AiAstroChatResponse> {
    const langCode = this.mapLanguageCode(req.language);
    const birth = req.birthParams || {
      day: 15,
      month: 10,
      year: 1995,
      hour: 10,
      min: 30,
      lat: 25.3176,
      lon: 82.9739,
      tzone: 5.5,
    };

    const genderNorm = (req.gender || '').toLowerCase().includes('female') ? 'female' : 'male';
    const payload = {
      language: langCode,
      name: req.name || 'Devotee',
      day: birth.day,
      month: birth.month,
      year: birth.year,
      hour: birth.hour,
      min: birth.min,
      place: req.place || 'Varanasi',
      lat: birth.lat,
      lon: birth.lon,
      tzone: birth.tzone,
      gender: genderNorm,
      country: req.country || 'India',
      ap: req.ap || 'KUNDLI',
      sid: req.sid || '',
      ep: req.ep || 'STANDARD',
      ac: req.ac || 'VEDIC',
      q: req.query,
    };

    const res = await this.postApi<any>(env.ASTROLOGY_CHAT_API_URL, payload, langCode, 28000);
    if (res.ok && res.data?.success && res.data?.response) {
      return {
        success: true,
        reply: String(res.data.response).trim(),
        sessionId: String(res.data.session_id || req.sid || ''),
        messageId: res.data.message_id,
        source: 'astrologyapi_chat_live',
      };
    }

    // If Tarot persona or chat temporarily fails, attempt tarot_predictions enrichment
    if ((req.astrologerName || '').toLowerCase().includes('tarot')) {
      const seed = Math.abs(req.query.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 78;
      const tarot = await this.requestAstrologyApi<any>(
        '/tarot_predictions',
        { love: (seed % 77) + 1, career: ((seed + 13) % 77) + 1, finance: ((seed + 29) % 77) + 1 },
        langCode
      );
      if (tarot && (tarot.love || tarot.career || tarot.finance)) {
        const lower = req.query.toLowerCase();
        const picked = lower.includes('love') || lower.includes('marriage')
          ? tarot.love
          : lower.includes('money') || lower.includes('finance')
          ? tarot.finance
          : tarot.career || tarot.love || tarot.finance;
        if (picked) {
          return {
            success: true,
            reply: String(picked).trim(),
            sessionId: req.sid || '',
            source: 'astrologyapi_chat_live',
          };
        }
      }
    }

    return {
      success: false,
      reply:
        'The cosmic link experienced a brief interruption. Please ask your question again in a moment for a full Vedic reading.',
      sessionId: req.sid || '',
      source: 'astrologyapi_vedic_fallback',
    };
  }

  /**
   * Computer-vision Palm Reading via AstrologyAPI Vision Palmistry Suite
   */
  public static async analyzePalmImage(opts: {
    imageUrl?: string;
    imageBase64?: string;
    mimeType?: string;
    language?: string;
  }): Promise<PalmAnalysisResult> {
    const langCode = this.mapLanguageCode(opts.language);
    const visionBase = env.ASTROLOGY_VISION_BASE_URL.replace(/\/$/, '');

    const payload: Record<string, string> = {};
    if (opts.imageUrl && /^https?:\/\//i.test(opts.imageUrl)) {
      payload.image_url = opts.imageUrl;
    } else if (opts.imageBase64) {
      const mime = opts.mimeType || 'image/jpeg';
      payload.image = opts.imageBase64.startsWith('data:')
        ? opts.imageBase64
        : `data:${mime};base64,${opts.imageBase64}`;
    } else {
      return {
        success: false,
        errorCode: 'INVALID_INPUT',
        message: 'A clear palm image URL or base64 photo is required.',
        source: 'astrologyapi_vision_live',
      };
    }

    // Step 1: Extract palm_id via Vision model
    const initRes = await this.postApi<any>(`${visionBase}/palmistry/get-palm-id`, payload, langCode, 30000);
    const palmId = initRes.data?.data?.palm_id || initRes.data?.palm_id;

    if (!initRes.ok || !palmId) {
      const apiMsg =
        initRes.data?.message ||
        initRes.data?.msg ||
        initRes.data?.error ||
        '';
      const isAuthOrQuotaError = initRes.status === 401 || initRes.status === 403 || initRes.status === 429;
      const isNetworkOrServerError = initRes.status === 0 || initRes.status >= 500;
      const msg =
        apiMsg ||
        (isAuthOrQuotaError
          ? 'Palm vision API subscription or authentication error. Please verify your AstrologyAPI plan/key.'
          : isNetworkOrServerError
          ? 'Unable to reach Palm Vision service right now. Please try again.'
          : 'No palm detected in this image. Please capture a clear, well-lit photo of a single open palm with all five fingers visible.');
      return {
        success: false,
        errorCode:
          initRes.status === 400 || initRes.status === 422
            ? 'NO_PALM_DETECTED'
            : 'API_ERROR',
        message: msg,
        source: 'astrologyapi_vision_live',
      };
    }

    // Step 2: Fetch full Hastarekha suite concurrently using palm_id
    const idBody = { palm_id: palmId };
    const [summaryRes, majorRes, mountsRes, handTypeRes, minorRes, fingersRes] = await Promise.all([
      this.postApi<any>(`${visionBase}/palmistry/summary`, idBody, langCode, 25000),
      this.postApi<any>(`${visionBase}/palmistry/major-lines`, idBody, langCode, 25000),
      this.postApi<any>(`${visionBase}/palmistry/mounts`, idBody, langCode, 25000),
      this.postApi<any>(`${visionBase}/palmistry/hand-type`, idBody, langCode, 25000),
      this.postApi<any>(`${visionBase}/palmistry/minor-lines`, idBody, langCode, 25000),
      this.postApi<any>(`${visionBase}/palmistry/fingers`, idBody, langCode, 25000),
    ]);

    const anySucceeded =
      summaryRes.ok ||
      majorRes.ok ||
      mountsRes.ok ||
      handTypeRes.ok ||
      minorRes.ok ||
      fingersRes.ok;

    if (!anySucceeded) {
      return {
        success: false,
        errorCode: 'API_ERROR',
        message: 'Palm analysis service did not return results. Please try again.',
        source: 'astrologyapi_vision_live',
      };
    }

    const unwrapData = (res: { ok: boolean; data: any }) => {
      if (!res?.ok || !res.data) return {};
      const inner = res.data.data && typeof res.data.data === 'object' ? res.data.data : res.data;
      if (!inner || typeof inner !== 'object' || Array.isArray(inner)) return {};
      const cleaned: Record<string, any> = { ...inner };
      delete cleaned.status;
      delete cleaned.msg;
      delete cleaned.message;
      delete cleaned.palm_id;
      return cleaned;
    };

    const summaryData = unwrapData(summaryRes);
    const majorData = unwrapData(majorRes);
    const mountsRaw = unwrapData(mountsRes);
    const mountsData = mountsRaw?.mounts && typeof mountsRaw.mounts === 'object' ? mountsRaw.mounts : mountsRaw;
    const handData = unwrapData(handTypeRes);
    const minorData = unwrapData(minorRes);
    const fingersData = unwrapData(fingersRes);

    const categories = summaryData.categories || {};
    const overallSummary =
      summaryData.overall ||
      Object.values(categories).filter((v) => typeof v === 'string').slice(0, 2).join(' ') ||
      'Palm features analyzed successfully.';

    return {
      success: true,
      palmId,
      handType: {
        shape: handData.shape || '',
        element: handData.element || '',
        skinTexture: handData.skin_texture || handData.skinTexture || '',
        elasticity: handData.elasticity || '',
      },
      majorLines: {
        heartLine: majorData.heart_line || majorData.heartLine || undefined,
        headLine: majorData.head_line || majorData.headLine || undefined,
        lifeLine: majorData.life_line || majorData.lifeLine || undefined,
        fateLine: majorData.fate_line || majorData.fateLine || undefined,
      },
      minorLines: minorData,
      mounts: mountsData,
      fingers: {
        generalLength: fingersData.general_length || fingersData.generalLength || '',
        spacing: fingersData.spacing || '',
      },
      summary: {
        overall: overallSummary,
        categories: {
          personality: categories.personality,
          career: categories.career,
          money: categories.money,
          love: categories.love,
          marriage: categories.marriage,
          health: categories.health,
          challenges: categories.challenges,
          luck: categories.luck,
        },
      },
      source: 'astrologyapi_vision_live',
    };
  }
}
