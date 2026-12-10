/**
 * Formats playback time in seconds into m:ss (or h:mm:ss when >= 1 hour).
 */
export function formatVideoTime(rawSeconds: number): string {
  if (!Number.isFinite(rawSeconds) || rawSeconds <= 0) {
    return '0:00';
  }
  const total = Math.floor(rawSeconds);
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  const pad2 = (n: number) => (n < 10 ? `0${n}` : String(n));

  if (hours > 0) {
    return `${hours}:${pad2(minutes)}:${pad2(seconds)}`;
  }
  return `${minutes}:${pad2(seconds)}`;
}

/**
 * Clamps a seek position cleanly within [0, durationSeconds] when duration > 0,
 * or >= 0 when duration has not yet resolved.
 */
export function clampSeekTarget(targetSeconds: number, durationSeconds = 0): number {
  const safeTarget = Number.isFinite(targetSeconds) ? targetSeconds : 0;
  if (Number.isFinite(durationSeconds) && durationSeconds > 0) {
    return Math.min(durationSeconds, Math.max(0, safeTarget));
  }
  return Math.max(0, safeTarget);
}

/**
 * Computes a relative seek target (e.g. -10s or +10s) clamped to media bounds.
 */
export function computeSkipTarget(
  currentSeconds: number,
  durationSeconds: number,
  deltaSeconds: number
): number {
  const safeCurrent = Number.isFinite(currentSeconds) ? currentSeconds : 0;
  return clampSeekTarget(safeCurrent + deltaSeconds, durationSeconds);
}

/**
 * Converts a horizontal touch coordinate on the timeline track into a [0, 1] progress ratio.
 */
export function computeTimelineRatio(touchX: number, trackWidth: number): number {
  if (!Number.isFinite(touchX) || !Number.isFinite(trackWidth) || trackWidth <= 0) {
    return 0;
  }
  return Math.min(1, Math.max(0, touchX / trackWidth));
}

/**
 * Computes a deterministic short filename-safe cache key for remote video URLs.
 */
export function hashMediaKey(value: string): string {
  let hash = 2166136261;
  for (let i = 0; i < value.length; i++) {
    hash ^= value.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0).toString(36);
}

/**
 * Builds backend seekable stream proxy URL for remote HTTP/HTTPS video assets.
 */
export function buildSeekableStreamUrl(apiBaseUrl: string, rawVideoUrl: string): string {
  const base = String(apiBaseUrl || '').replace(/\/+$/, '');
  return `${base}/media/stream-video?url=${encodeURIComponent(rawVideoUrl)}`;
}


