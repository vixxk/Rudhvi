/**
 * Formats a timestamp (ISO string, Date, or epoch ms) into the device's local time string.
 * Falls back to `fallbackTime` when no valid timestamp is available.
 */
export function formatLocalTime(
  timestamp?: string | Date | number | null,
  fallbackTime: string = ''
): string {
  if (timestamp !== undefined && timestamp !== null && timestamp !== '') {
    const parsed = timestamp instanceof Date ? timestamp : new Date(timestamp);
    if (!Number.isNaN(parsed.getTime())) {
      return parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
  }
  return fallbackTime;
}

