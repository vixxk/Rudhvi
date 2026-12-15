export interface ParsedDateRange {
  from?: Date;
  to?: Date;
  fromYmd?: string;
  toYmd?: string;
  hasFilter: boolean;
}

const pad2 = (n: number): string => String(n).padStart(2, '0');

export const toLocalYmd = (date: Date): string =>
  `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;

export function parseDateRangeQuery(query: Record<string, any>): ParsedDateRange {
  const rawFrom = typeof query?.from === 'string' ? query.from.trim() : '';
  const rawTo = typeof query?.to === 'string' ? query.to.trim() : '';
  const fromDate = rawFrom ? new Date(rawFrom) : undefined;
  const toDate = rawTo ? new Date(rawTo) : undefined;
  let validFrom = fromDate && !Number.isNaN(fromDate.getTime()) ? fromDate : undefined;
  let validTo = toDate && !Number.isNaN(toDate.getTime()) ? toDate : undefined;

  if (validFrom && validTo && validFrom.getTime() > validTo.getTime()) {
    const swap = validFrom;
    validFrom = validTo;
    validTo = swap;
  }

  let fromYmd =
    typeof query?.fromYmd === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.fromYmd.trim())
      ? query.fromYmd.trim()
      : validFrom
      ? toLocalYmd(validFrom)
      : undefined;
  let toYmd =
    typeof query?.toYmd === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(query.toYmd.trim())
      ? query.toYmd.trim()
      : validTo
      ? toLocalYmd(validTo)
      : undefined;

  if (fromYmd && toYmd && fromYmd > toYmd) {
    const swap = fromYmd;
    fromYmd = toYmd;
    toYmd = swap;
  }

  return {
    from: validFrom,
    to: validTo,
    fromYmd,
    toYmd,
    hasFilter: Boolean(validFrom || validTo || fromYmd || toYmd),
  };
}

export function buildDateFieldFilter(range: ParsedDateRange): Record<string, Date> | undefined {
  if (!range.from && !range.to) return undefined;
  const cond: Record<string, Date> = {};
  if (range.from) cond.$gte = range.from;
  if (range.to) cond.$lte = range.to;
  return cond;
}

export function matchesDateRange(value: any, range: ParsedDateRange): boolean {
  if (!range.from && !range.to) return true;
  if (!value) return false;
  const ms = new Date(value).getTime();
  if (Number.isNaN(ms)) return false;
  if (range.from && ms < range.from.getTime()) return false;
  if (range.to && ms > range.to.getTime()) return false;
  return true;
}

