export type DateFilterMode =
  | 'all'
  | 'today'
  | 'yesterday'
  | '7days'
  | '30days'
  | 'this_month'
  | 'next_7'
  | 'next_30'
  | 'specific'
  | 'range';

export interface DateFilterState {
  mode: DateFilterMode;
  specificDate: string;
  fromDate: string;
  toDate: string;
}

export const DEFAULT_DATE_FILTER: DateFilterState = {
  mode: 'all',
  specificDate: '',
  fromDate: '',
  toDate: '',
};

const pad2 = (n: number): string => String(n).padStart(2, '0');

export const toLocalYmd = (date: Date): string =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

export const getTodayYmd = (): string => toLocalYmd(new Date());

export const offsetDaysYmd = (deltaDays: number, baseDate: Date = new Date()): string => {
  const next = new Date(baseDate.getFullYear(), baseDate.getMonth(), baseDate.getDate() + deltaDays);
  return toLocalYmd(next);
};

export const parseLocalYmdStart = (ymd: string): number | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day, 0, 0, 0, 0);
  return Number.isNaN(d.getTime()) ? null : d.getTime();
};

export const parseLocalYmdEnd = (ymd: string): number | null => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const d = new Date(year, month, day, 23, 59, 59, 999);
  return Number.isNaN(d.getTime()) ? null : d.getTime();
};

export interface ResolvedDateBounds {
  startMs: number | null;
  endMs: number | null;
  fromIso?: string;
  toIso?: string;
  fromYmd?: string;
  toYmd?: string;
}

export const resolveDateBounds = (filter: DateFilterState): ResolvedDateBounds => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const todayEnd = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);

  let startMs: number | null = null;
  let endMs: number | null = null;

  switch (filter.mode) {
    case 'today': {
      startMs = todayStart.getTime();
      endMs = todayEnd.getTime();
      break;
    }
    case 'yesterday': {
      const yStart = new Date(todayStart);
      yStart.setDate(yStart.getDate() - 1);
      const yEnd = new Date(todayEnd);
      yEnd.setDate(yEnd.getDate() - 1);
      startMs = yStart.getTime();
      endMs = yEnd.getTime();
      break;
    }
    case '7days': {
      const start = new Date(todayStart);
      start.setDate(start.getDate() - 6);
      startMs = start.getTime();
      endMs = todayEnd.getTime();
      break;
    }
    case '30days': {
      const start = new Date(todayStart);
      start.setDate(start.getDate() - 29);
      startMs = start.getTime();
      endMs = todayEnd.getTime();
      break;
    }
    case 'this_month': {
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1, 0, 0, 0, 0);
      startMs = monthStart.getTime();
      endMs = todayEnd.getTime();
      break;
    }
    case 'next_7': {
      const end = new Date(todayEnd);
      end.setDate(end.getDate() + 7);
      startMs = todayStart.getTime();
      endMs = end.getTime();
      break;
    }
    case 'next_30': {
      const end = new Date(todayEnd);
      end.setDate(end.getDate() + 30);
      startMs = todayStart.getTime();
      endMs = end.getTime();
      break;
    }
    case 'specific': {
      if (filter.specificDate) {
        startMs = parseLocalYmdStart(filter.specificDate);
        endMs = parseLocalYmdEnd(filter.specificDate);
      }
      break;
    }
    case 'range': {
      startMs = filter.fromDate ? parseLocalYmdStart(filter.fromDate) : null;
      endMs = filter.toDate ? parseLocalYmdEnd(filter.toDate) : null;
      if (startMs !== null && endMs !== null && startMs > endMs && filter.fromDate && filter.toDate) {
        startMs = parseLocalYmdStart(filter.toDate);
        endMs = parseLocalYmdEnd(filter.fromDate);
      }
      break;
    }
    case 'all':
    default:
      break;
  }

  return {
    startMs,
    endMs,
    fromIso: startMs !== null ? new Date(startMs).toISOString() : undefined,
    toIso: endMs !== null ? new Date(endMs).toISOString() : undefined,
    fromYmd: startMs !== null ? toLocalYmd(new Date(startMs)) : undefined,
    toYmd: endMs !== null ? toLocalYmd(new Date(endMs)) : undefined,
  };
};

export const isDateFilterActive = (filter: DateFilterState): boolean => {
  if (filter.mode === 'all') return false;
  if (filter.mode === 'specific') return Boolean(filter.specificDate);
  if (filter.mode === 'range') return Boolean(filter.fromDate || filter.toDate);
  return true;
};

/**
 * Matches either an ISO timestamp / Date object / epoch millis OR a YYYY-MM-DD calendar string
 * against the active DateFilterState using local calendar day boundaries.
 */
export const matchesDateFilter = (
  dateInput: string | number | Date | null | undefined,
  filter: DateFilterState
): boolean => {
  if (!isDateFilterActive(filter)) return true;
  if (dateInput === null || dateInput === undefined || dateInput === '') return false;

  const { startMs, endMs } = resolveDateBounds(filter);
  if (startMs === null && endMs === null) return true;

  let valueMs: number;
  if (typeof dateInput === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(dateInput.trim())) {
    const parsed = parseLocalYmdStart(dateInput.trim());
    if (parsed === null) return false;
    valueMs = parsed + 12 * 3600 * 1000;
  } else {
    valueMs = new Date(dateInput).getTime();
  }

  if (Number.isNaN(valueMs)) return false;
  if (startMs !== null && valueMs < startMs) return false;
  if (endMs !== null && valueMs > endMs) return false;
  return true;
};

const formatDisplayDate = (ymd: string): string => {
  const start = parseLocalYmdStart(ymd);
  if (start === null) return ymd;
  return new Date(start).toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
};

export const formatDateFilterLabel = (filter: DateFilterState): string => {
  switch (filter.mode) {
    case 'today':
      return 'Today';
    case 'yesterday':
      return 'Yesterday';
    case '7days':
      return 'Last 7 Days';
    case '30days':
      return 'Last 30 Days';
    case 'this_month':
      return 'This Month';
    case 'next_7':
      return 'Next 7 Days';
    case 'next_30':
      return 'Next 30 Days';
    case 'specific':
      return filter.specificDate ? formatDisplayDate(filter.specificDate) : 'Specific Date';
    case 'range': {
      if (filter.fromDate && filter.toDate) {
        const [startYmd, endYmd] =
          filter.fromDate <= filter.toDate
            ? [filter.fromDate, filter.toDate]
            : [filter.toDate, filter.fromDate];
        return `${formatDisplayDate(startYmd)} – ${formatDisplayDate(endYmd)}`;
      }
      if (filter.fromDate) return `From ${formatDisplayDate(filter.fromDate)}`;
      if (filter.toDate) return `Until ${formatDisplayDate(filter.toDate)}`;
      return 'Custom Date Range';
    }
    case 'all':
    default:
      return 'All Dates';
  }
};

