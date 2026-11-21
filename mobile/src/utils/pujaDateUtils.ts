/**
 * Sacred Puja Date & Booking Ends Logic Utilities
 * Handles parsing, countdown calculations, deadline detection, and expiry validation.
 */

export interface PujaCountdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isExpired: boolean;
}

const MONTHS_MAP: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

/**
 * Parses diverse date & time strings into a JavaScript Date object.
 * Examples supported:
 *  - dateStr: "18 Nov 2026", timeStr: "10:30 AM"
 *  - dateStr: "18 November, 2026", timeStr: "10:00 AM"
 *  - dateStr: "2026-11-18", timeStr: "14:30"
 *  - dateStr: "18 Nov • 10:30 AM"
 */
export function parsePujaDateTime(dateStr?: string, timeStr?: string): Date | null {
  if (!dateStr || typeof dateStr !== 'string') return null;

  let rawDate = dateStr.trim();
  let rawTime = (timeStr || '').trim();

  // If date contains bullet separator like "18 Nov • 10:30 AM"
  if (rawDate.includes('•')) {
    const parts = rawDate.split('•');
    rawDate = parts[0].trim();
    if (!rawTime && parts[1]) {
      rawTime = parts[1].trim();
    }
  }

  // Remove commas
  rawDate = rawDate.replace(/,/g, '').trim();
  if (!rawDate) return null;

  let year: number | null = null;
  let month: number | null = null; // 0-indexed
  let day: number | null = null;

  // 1. Try ISO YYYY-MM-DD
  const isoMatch = rawDate.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoMatch) {
    year = parseInt(isoMatch[1], 10);
    month = parseInt(isoMatch[2], 10) - 1;
    day = parseInt(isoMatch[3], 10);
  } else {
    // 2. Try DD Month YYYY or Month DD YYYY
    const tokens = rawDate.split(/\s+/);
    if (tokens.length >= 3) {
      // Check if token 0 is day (e.g. 18 Nov 2026)
      const num0 = parseInt(tokens[0], 10);
      const mToken1 = tokens[1].toLowerCase();
      const num2 = parseInt(tokens[2], 10);

      if (!isNaN(num0) && MONTHS_MAP[mToken1] !== undefined && !isNaN(num2)) {
        day = num0;
        month = MONTHS_MAP[mToken1];
        year = num2;
      } else {
        // Check if token 0 is month (e.g. Nov 18 2026)
        const mToken0 = tokens[0].toLowerCase();
        const num1 = parseInt(tokens[1], 10);
        if (MONTHS_MAP[mToken0] !== undefined && !isNaN(num1) && !isNaN(num2)) {
          month = MONTHS_MAP[mToken0];
          day = num1;
          year = num2;
        }
      }
    } else if (tokens.length === 2) {
      // e.g. "18 Nov" without year: assume current/next relevant year
      const num0 = parseInt(tokens[0], 10);
      const mToken1 = tokens[1].toLowerCase();
      if (!isNaN(num0) && MONTHS_MAP[mToken1] !== undefined) {
        day = num0;
        month = MONTHS_MAP[mToken1];
        year = new Date().getFullYear();
      }
    }
  }

  if (year === null || month === null || day === null || isNaN(year) || isNaN(day)) {
    // Fallback standard Date parse
    const fallback = new Date(rawDate);
    if (!isNaN(fallback.getTime())) {
      return fallback;
    }
    return null;
  }

  // Parse time
  let hours = 23;
  let minutes = 59;
  let seconds = 59;

  if (rawTime) {
    const timeMatch = rawTime.match(/(\d{1,2}):(\d{2})(?:\s*(AM|PM))?/i);
    if (timeMatch) {
      let h = parseInt(timeMatch[1], 10);
      const m = parseInt(timeMatch[2], 10);
      const ampm = timeMatch[3] ? timeMatch[3].toUpperCase() : null;
      if (ampm === 'PM' && h < 12) h += 12;
      if (ampm === 'AM' && h === 12) h = 0;
      hours = h;
      minutes = m;
      seconds = 0;
    }
  }

  return new Date(year, month, day, hours, minutes, seconds);
}

/**
 * Returns whether a puja is expired (either its date/time has passed, or booking ends deadline has elapsed).
 */
export function isPujaDateExpired(dateStr?: string, timeStr?: string): boolean {
  if (!dateStr) return false;
  const parsed = parsePujaDateTime(dateStr, timeStr);
  if (!parsed) return false;
  return parsed.getTime() < Date.now();
}

/**
 * Calculates live remaining countdown until booking ends.
 */
export function calculateCountdown(targetDate: Date | null): PujaCountdown {
  if (!targetDate) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }

  const diff = targetDate.getTime() - Date.now();
  if (diff <= 0) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isExpired: true };
  }

  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
  const minutes = Math.floor((diff / (1000 * 60)) % 60);
  const seconds = Math.floor((diff / 1000) % 60);

  return { days, hours, minutes, seconds, isExpired: false };
}

/**
 * Formats a clean "Booking Ends: 18 Nov, 2026 • 10:00 AM" label
 */
export function formatBookingEndsDisplay(dateStr?: string, timeStr?: string): string {
  if (!dateStr) return 'Booking open';
  const parsed = parsePujaDateTime(dateStr, timeStr);
  if (!parsed) return `${dateStr}${timeStr ? ` • ${timeStr}` : ''}`;

  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const day = parsed.getDate();
  const month = months[parsed.getMonth()];
  const year = parsed.getFullYear();

  let h = parsed.getHours();
  const m = String(parsed.getMinutes()).padStart(2, '0');
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;

  return `${day} ${month}, ${year} • ${String(h).padStart(2, '0')}:${m} ${ampm}`;
}

