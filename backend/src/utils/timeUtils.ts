const IST_TIMEZONE = 'Asia/Kolkata';

/**
 * Formats a Date into an IST 12-hour time string (e.g. "05:09 PM") regardless of server timezone.
 */
export function formatISTTime(date: Date = new Date()): string {
  return date.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
    timeZone: IST_TIMEZONE,
  });
}

/**
 * Returns the YYYY-MM-DD calendar date in IST regardless of server UTC offset.
 */
export function getISTDateKey(date: Date = new Date()): string {
  return date.toLocaleDateString('en-CA', { timeZone: IST_TIMEZONE });
}

