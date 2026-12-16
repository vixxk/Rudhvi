export interface SanitizedDevotee {
  name: string;
  gender: string;
  gotra: string;
}

/**
 * Validates and sanitizes devotee entries for Online Puja / Chadhava bookings.
 * At least 1 devotee must have both name and gender; empty optional slots are omitted.
 */
export function sanitizeAndValidateDevotees(rawDevotees: unknown): {
  valid: boolean;
  devotees: SanitizedDevotee[];
  errorMessage?: string;
} {
  if (!Array.isArray(rawDevotees)) {
    return {
      valid: false,
      devotees: [],
      errorMessage: "Minimum 1 devotee's details (name and gender) are required.",
    };
  }

  const sanitized: SanitizedDevotee[] = [];

  for (let i = 0; i < rawDevotees.length; i++) {
    const entry = (rawDevotees[i] || {}) as Record<string, unknown>;
    const name = String(entry.name || '').trim();
    const gender = String(entry.gender || '').trim();
    const gotra = String(entry.gotra || '').trim();

    if (!name && !gender) {
      if (i > 0 && gotra) {
        return {
          valid: false,
          devotees: [],
          errorMessage: `Please enter full name and gender for Devotee ${i + 1}.`,
        };
      }
      continue;
    }

    if (name && !gender) {
      return {
        valid: false,
        devotees: [],
        errorMessage: `Please select gender for Devotee ${i + 1}.`,
      };
    }

    if (!name && gender) {
      return {
        valid: false,
        devotees: [],
        errorMessage: `Please enter full name for Devotee ${i + 1}.`,
      };
    }

    sanitized.push({ name, gender, gotra });
  }

  if (sanitized.length === 0) {
    return {
      valid: false,
      devotees: [],
      errorMessage: "Minimum 1 devotee's details (name and gender) are required.",
    };
  }

  return { valid: true, devotees: sanitized };
}

