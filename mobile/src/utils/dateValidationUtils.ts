/**
 * Sacred Vedic Date Validation & Formatting Utilities
 * Ensures no day > 31, no month > 12, handles calendar constraints
 * (February leap/non-leap, 30-day months), forbids future birth dates,
 * and maintains consistent formatting across all DOB/date input boxes.
 */

export interface FormatDateOptions {
  maxYear?: number;
  minYear?: number;
  forbidFuture?: boolean;
}

export interface ValidateDateOptions {
  minAge?: number;
  minYear?: number;
  maxYear?: number;
  forbidFuture?: boolean;
}

export interface DateValidationResult {
  isValid: boolean;
  error?: string;
  day?: number;
  month?: number;
  year?: number;
}

/**
 * Real-time input formatter for DD/MM/YYYY text fields.
 * Intercepts numeric input and prevents invalid dates from ever being entered:
 * - Day is strictly clamped to 1..31 (and dynamically to 28/29/30 based on month).
 * - Month is strictly clamped to 1..12.
 * - Handles February leap years (29 days) and 30-day months (Apr, Jun, Sep, Nov).
 * - Clamps future years and future dates for current year.
 * - Smoothly handles backspace deletion without getting trapped by slashes.
 */
export function formatDateInput(raw: string, options: FormatDateOptions = {}): string {
  if (!raw) return '';

  const digits = raw.replace(/[^0-9]/g, '').slice(0, 8);
  if (!digits) return '';

  // 1. Process Day (1-31)
  let dStr = '';
  if (digits.length === 1) {
    const d1 = parseInt(digits[0], 10);
    // If user types 4..9, auto-convert to '04'..'09' for fast typing
    if (d1 > 3) {
      dStr = `0${d1}`;
    } else {
      dStr = digits[0];
    }
  } else {
    let d = parseInt(digits.slice(0, 2), 10);
    if (d > 31) d = 31;
    if (d === 0) d = 1;
    dStr = d < 10 ? `0${d}` : String(d);
  }

  // If user only typed 1 digit and it was 0..3, allow them to type the second digit
  if (digits.length === 1 && dStr.length === 1) {
    return dStr;
  }

  const rest = digits.length === 1 ? '' : digits.slice(2);
  if (rest.length === 0) {
    return raw.endsWith('/') ? `${dStr}/` : dStr;
  }

  // 2. Process Month (1-12)
  let mStr = '';
  if (rest.length === 1) {
    const m1 = parseInt(rest[0], 10);
    // If user types 2..9, auto-convert to '02'..'09'
    if (m1 > 1) {
      mStr = `0${m1}`;
    } else {
      mStr = rest[0];
    }
  } else {
    let m = parseInt(rest.slice(0, 2), 10);
    if (m > 12) m = 12;
    if (m === 0) m = 1;
    mStr = m < 10 ? `0${m}` : String(m);
  }

  // Check month days constraint if month is 2 digits
  if (mStr.length === 2) {
    const mNum = parseInt(mStr, 10);
    const dNum = parseInt(dStr, 10);
    const monthsWith30Days = [4, 6, 9, 11]; // Apr, Jun, Sep, Nov
    if (monthsWith30Days.includes(mNum) && dNum > 30) {
      dStr = '30';
    } else if (mNum === 2 && dNum > 29) {
      dStr = '29';
    }
  }

  // If month is only 1 digit and <= 1, allow user to type second digit
  if (rest.length === 1 && mStr.length === 1) {
    return `${dStr}/${mStr}`;
  }

  const yearRest = rest.length === 1 ? '' : rest.slice(2);
  if (yearRest.length === 0) {
    return raw.endsWith('/') ? `${dStr}/${mStr}/` : `${dStr}/${mStr}`;
  }

  // 3. Process Year (up to 4 digits)
  let yStr = yearRest.slice(0, 4);
  if (yStr.length === 4) {
    let yNum = parseInt(yStr, 10);
    const today = new Date();
    const currentYear = options.maxYear ?? today.getFullYear();
    const forbidFuture = options.forbidFuture ?? true;

    if (forbidFuture && yNum > currentYear) {
      yNum = currentYear;
      yStr = String(yNum);
    }

    // Accurate leap year verification for February
    const mNum = parseInt(mStr, 10);
    if (mNum === 2) {
      const isLeap = (yNum % 4 === 0 && yNum % 100 !== 0) || (yNum % 400 === 0);
      const maxFeb = isLeap ? 29 : 28;
      if (parseInt(dStr, 10) > maxFeb) {
        dStr = String(maxFeb);
      }
    }

    // Future date check for current year
    if (forbidFuture && yNum === today.getFullYear()) {
      const curMonth = today.getMonth() + 1;
      const curDay = today.getDate();
      if (mNum > curMonth) {
        mStr = curMonth < 10 ? `0${curMonth}` : String(curMonth);
      }
      if (parseInt(mStr, 10) === curMonth && parseInt(dStr, 10) > curDay) {
        dStr = curDay < 10 ? `0${curDay}` : String(curDay);
      }
    }
  }

  return `${dStr}/${mStr}/${yStr}`;
}

/**
 * Validates a complete Date of Birth string in DD/MM/YYYY format.
 */
export function isValidDateOfBirth(dateStr: string, options: ValidateDateOptions = {}): DateValidationResult {
  if (!dateStr || typeof dateStr !== 'string') {
    return { isValid: false, error: 'Date of birth is required' };
  }

  const trimmed = dateStr.trim();
  const match = trimmed.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) {
    return { isValid: false, error: 'Please enter date in DD/MM/YYYY format' };
  }

  const day = parseInt(match[1], 10);
  const month = parseInt(match[2], 10);
  const year = parseInt(match[3], 10);

  if (month < 1 || month > 12) {
    return { isValid: false, error: 'Month must be between 01 and 12' };
  }

  const daysInMonth = new Date(year, month, 0).getDate();
  if (day < 1 || day > daysInMonth) {
    return { isValid: false, error: `Day must be between 01 and ${daysInMonth} for this month` };
  }

  const today = new Date();
  const currentYear = today.getFullYear();
  const minYear = options.minYear ?? 1900;
  const maxYear = options.maxYear ?? currentYear;

  if (year < minYear || year > maxYear) {
    return { isValid: false, error: `Year must be between ${minYear} and ${maxYear}` };
  }

  const dateObj = new Date(year, month - 1, day);
  today.setHours(23, 59, 59, 999);
  const forbidFuture = options.forbidFuture ?? true;

  if (forbidFuture && dateObj > today) {
    return { isValid: false, error: 'Date of birth cannot be in the future' };
  }

  if (options.minAge) {
    let age = today.getFullYear() - year;
    const mDiff = today.getMonth() - (month - 1);
    if (mDiff < 0 || (mDiff === 0 && today.getDate() < day)) {
      age--;
    }
    if (age < options.minAge) {
      return { isValid: false, error: `Must be at least ${options.minAge} years old` };
    }
  }

  return { isValid: true, day, month, year };
}

