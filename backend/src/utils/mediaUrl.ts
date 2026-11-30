/**
 * Helpers for validating and sanitizing user/astrologer avatar URLs across devices.
 * Prevents device-local paths (e.g. file://, content://, /data/...) from leaking across devices.
 */

export function isPortableMediaUrl(url?: unknown): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  return (
    trimmed.startsWith('http://') ||
    trimmed.startsWith('https://') ||
    trimmed.startsWith('data:image/') ||
    trimmed.startsWith('/assets/')
  );
}

export function sanitizeCrossDeviceAvatar(url?: unknown, fallback = ''): string {
  if (!isPortableMediaUrl(url)) return fallback;
  return String(url).trim();
}

