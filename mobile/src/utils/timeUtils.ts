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

export type ScheduleWindowState = 'upcoming' | 'active_window' | 'expired';

export interface ScheduleWindowInfo {
  state: ScheduleWindowState;
  startMs: number;
  endMs: number;
  formattedDate: string;
  formattedSlot: string;
  formattedWindow: string;
}

const DEFAULT_SLOT_DURATION_MS = 30 * 60 * 1000;

function parseTime12hToHoursMinutes(timeStr: string): { hours: number; mins: number } | null {
  const match = String(timeStr || '')
    .trim()
    .match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return null;
  let hours = parseInt(match[1], 10);
  const mins = parseInt(match[2], 10);
  const meridiem = match[3].toUpperCase();
  if (meridiem === 'PM' && hours < 12) hours += 12;
  if (meridiem === 'AM' && hours === 12) hours = 0;
  return { hours, mins };
}

export function formatScheduledDateLabel(
  scheduledDate?: string,
  scheduledFor?: string | Date
): string {
  let d: Date | null = null;
  if (scheduledDate) {
    const [y, m, day] = String(scheduledDate).split('-').map(Number);
    if (y && m && day) {
      d = new Date(y, m - 1, day);
    }
  }
  if (!d && scheduledFor) {
    const parsed = new Date(scheduledFor);
    if (!Number.isNaN(parsed.getTime())) d = parsed;
  }
  if (!d) return scheduledDate || '';

  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const targetStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((targetStart - todayStart) / 86400000);

  if (diffDays === 0) return 'Today';
  if (diffDays === 1) return 'Tomorrow';
  return d.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatScheduledDisplay(
  scheduledDate?: string,
  scheduledTimeSlot?: string,
  scheduledFor?: string | Date
): string {
  const dateLabel = formatScheduledDateLabel(scheduledDate, scheduledFor);
  const slotLabel = String(scheduledTimeSlot || '')
    .replace(/\s*-\s*/g, ' – ')
    .trim();
  if (dateLabel && slotLabel) return `${dateLabel} • ${slotLabel}`;
  return dateLabel || slotLabel || 'Scheduled';
}

/**
 * Evaluates whether a scheduled consultation is currently upcoming, inside its
 * active consultation time window, or expired.
 */
export function getScheduleWindow(
  item: {
    scheduledDate?: string;
    scheduledTimeSlot?: string;
    scheduledFor?: string | Date;
    createdAt?: string | Date;
  } | null | undefined,
  nowMs: number = Date.now()
): ScheduleWindowInfo {
  let startMs = 0;
  let endMs = 0;

  if (item?.scheduledDate) {
    const [y, m, d] = String(item.scheduledDate).split('-').map(Number);
    if (y && m && d) {
      const slotParts = String(item.scheduledTimeSlot || '').split('-');
      const startParsed = parseTime12hToHoursMinutes(slotParts[0] || '');
      const endParsed = slotParts[1] ? parseTime12hToHoursMinutes(slotParts[1]) : null;

      if (startParsed) {
        startMs = new Date(y, m - 1, d, startParsed.hours, startParsed.mins, 0, 0).getTime();
      } else {
        startMs = new Date(y, m - 1, d, 0, 0, 0, 0).getTime();
      }

      if (endParsed) {
        endMs = new Date(y, m - 1, d, endParsed.hours, endParsed.mins, 0, 0).getTime();
      }
      if (!endMs || endMs <= startMs) {
        endMs = startMs + DEFAULT_SLOT_DURATION_MS;
      }
    }
  }

  if (!startMs && item?.scheduledFor) {
    const t = new Date(item.scheduledFor).getTime();
    if (!Number.isNaN(t)) {
      startMs = t;
      endMs = t + DEFAULT_SLOT_DURATION_MS;
    }
  }

  let state: ScheduleWindowState = 'upcoming';
  if (startMs > 0 && endMs > 0) {
    if (nowMs > endMs) {
      state = 'expired';
    } else if (nowMs >= startMs && nowMs <= endMs) {
      state = 'active_window';
    } else {
      state = 'upcoming';
    }
  }

  const formattedDate = formatScheduledDateLabel(item?.scheduledDate, item?.scheduledFor);
  const formattedSlot = String(item?.scheduledTimeSlot || '')
    .replace(/\s*-\s*/g, ' – ')
    .trim();
  const formattedWindow = formatScheduledDisplay(
    item?.scheduledDate,
    item?.scheduledTimeSlot,
    item?.scheduledFor
  );

  return {
    state,
    startMs,
    endMs,
    formattedDate,
    formattedSlot,
    formattedWindow,
  };
}
