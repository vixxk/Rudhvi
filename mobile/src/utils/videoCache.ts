import { File, Paths } from 'expo-file-system';
import { resolveServerMediaUrl } from './productImageUtils';
import { hashMediaKey } from './videoPlayerUtils';

const resolvedLocalCache = new Map<string, string>();
const inFlightDownloads = new Map<string, Promise<string>>();

export function normalizeVideoMediaUrl(rawUrl?: string): string {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return '';
  return resolveServerMediaUrl(trimmed);
}

function getCacheFileHandle(normalizedUrl: string): File {
  const extMatch = normalizedUrl.split('?')[0].match(/\.[a-zA-Z0-9]+$/);
  const ext = extMatch ? extMatch[0].toLowerCase() : '.mp4';
  return new File(Paths.cache, `pooja_vid_${hashMediaKey(normalizedUrl)}${ext}`);
}

/**
 * Returns local cached file:// URI synchronously if the video has already been
 * background-downloaded onto disk, otherwise returns empty string.
 */
export function getCachedVideoUriSync(rawUrl?: string): string {
  const normalized = normalizeVideoMediaUrl(rawUrl);
  if (!normalized) return '';
  if (normalized.startsWith('file://') || normalized.startsWith('data:')) {
    return normalized;
  }
  const mem = resolvedLocalCache.get(normalized);
  if (mem) return mem;

  try {
    const file = getCacheFileHandle(normalized);
    if (file.exists && (file.size || 0) > 0) {
      resolvedLocalCache.set(normalized, file.uri);
      return file.uri;
    }
  } catch {
    // Ignore file stat issues on unsupported platforms
  }
  return '';
}

/**
 * Returns the fastest playable URI immediately (local cache if already available,
 * otherwise normalized remote URL).
 */
export function getBestPlayableVideoUri(rawUrl?: string): string {
  const cached = getCachedVideoUriSync(rawUrl);
  if (cached) return cached;
  return normalizeVideoMediaUrl(rawUrl);
}

/**
 * Downloads a single remote video silently to the app cache directory,
 * deduplicating concurrent requests for the same URL.
 */
export function prefetchVideoToCache(rawUrl?: string): Promise<string> {
  const normalized = normalizeVideoMediaUrl(rawUrl);
  if (!normalized) return Promise.resolve('');
  if (normalized.startsWith('file://') || normalized.startsWith('data:')) {
    return Promise.resolve(normalized);
  }
  const existingLocal = getCachedVideoUriSync(normalized);
  if (existingLocal) return Promise.resolve(existingLocal);

  if (!(normalized.startsWith('http://') || normalized.startsWith('https://'))) {
    return Promise.resolve(normalized);
  }

  const existingPromise = inFlightDownloads.get(normalized);
  if (existingPromise) return existingPromise;

  const task = (async () => {
    try {
      const targetFile = getCacheFileHandle(normalized);
      const downloaded = await File.downloadFileAsync(normalized, targetFile, { idempotent: true });
      if (downloaded?.uri) {
        resolvedLocalCache.set(normalized, downloaded.uri);
        return downloaded.uri;
      }
    } catch {
      // Offline / slow network fallback: streaming still works cleanly
    } finally {
      inFlightDownloads.delete(normalized);
    }
    return normalized;
  })();

  inFlightDownloads.set(normalized, task);
  return task;
}

/**
 * Smartly preloads experience videos in the background with gentle concurrency
 * after a brief playback head-start so active streaming frames are never starved.
 */
export function preloadVideosInBackground(
  rawUrls: Array<string | undefined>,
  concurrency = 1,
  initialDelayMs = 900
): void {
  const uniqueUrls = Array.from(
    new Set(
      (rawUrls || [])
        .map((u) => normalizeVideoMediaUrl(u))
        .filter((u) => u.startsWith('http://') || u.startsWith('https://'))
    )
  );
  if (uniqueUrls.length === 0) return;

  const limit = Math.max(1, Math.min(concurrency, uniqueUrls.length));
  let cursor = 0;

  const startWorkers = () => {
    const worker = async () => {
      while (cursor < uniqueUrls.length) {
        const idx = cursor;
        cursor += 1;
        await prefetchVideoToCache(uniqueUrls[idx]);
      }
    };

    for (let i = 0; i < limit; i++) {
      worker().catch(() => {});
    }
  };

  if (initialDelayMs > 0) {
    setTimeout(startWorkers, initialDelayMs);
  } else {
    startWorkers();
  }
}

