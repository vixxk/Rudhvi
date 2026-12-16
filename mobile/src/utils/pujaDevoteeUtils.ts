import { Devotee } from '../types/pujaBooking';
import { PujaTranslationDictionary } from '../i18n/pujaTranslations';

export function isDevoteeComplete(devotee?: Devotee | null): boolean {
  if (!devotee) return false;
  return Boolean(devotee.name?.trim()) && Boolean(devotee.gender?.trim());
}

export function getCompletedDevotees(devotees: Devotee[] = []): Devotee[] {
  return (devotees || [])
    .filter(isDevoteeComplete)
    .map((d) => ({
      name: d.name.trim(),
      gender: d.gender.trim(),
      gotra: (d.gotra || '').trim(),
    }));
}

export function validatePujaDevotees(
  devotees: Devotee[] = [],
  strings: PujaTranslationDictionary
): string | null {
  if (!devotees || devotees.length === 0) {
    return strings.minOneDevoteeError;
  }

  for (let i = 0; i < devotees.length; i++) {
    const dev = devotees[i];
    const hasName = Boolean(dev?.name?.trim());
    const hasGender = Boolean(dev?.gender?.trim());
    const hasGotra = Boolean(dev?.gotra?.trim());
    const devLabel = `${strings.devoteeNumber} ${i + 1}`;

    if (hasName && !hasGender) {
      return strings.devoteeGenderRequired.replace('{devotee}', devLabel);
    }
    if (!hasName && hasGender) {
      return strings.devoteeNameRequired.replace('{devotee}', devLabel);
    }
    if (i > 0 && hasGotra && !hasName) {
      return strings.devoteeNameRequired.replace('{devotee}', devLabel);
    }
  }

  const completed = devotees.filter(isDevoteeComplete);
  if (completed.length === 0) {
    return strings.minOneDevoteeError;
  }

  return null;
}

export function getLocalizedGenderLabel(
  gender: string | undefined,
  strings: PujaTranslationDictionary
): string {
  const val = String(gender || '').trim();
  if (!val) return '';
  const lower = val.toLowerCase();
  if (lower === 'male') return strings.male;
  if (lower === 'female') return strings.female;
  if (lower === 'other') return strings.otherGender;
  return val;
}

