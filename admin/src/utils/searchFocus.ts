import { useEffect, useRef, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';

export function normalizeFocusToken(value?: string | number | null): string {
  return String(value ?? '')
    .trim()
    .replace(/^#+/, '')
    .toLowerCase();
}

export function matchesFocusId(
  focusId: string,
  ...candidates: Array<string | number | undefined | null>
): boolean {
  const target = normalizeFocusToken(focusId);
  if (!target) return false;
  const compactTarget = target.replace(/[^a-z0-9]/g, '');

  for (const cand of candidates) {
    const clean = normalizeFocusToken(cand);
    if (!clean) continue;
    if (clean === target) return true;
    const compactClean = clean.replace(/[^a-z0-9]/g, '');
    if (compactTarget.length >= 4 && compactClean === compactTarget) return true;
    // Match short derived suffix IDs (e.g. RPU-abc123 / abc123) against 24-char ObjectId
    if (clean.length === 24 && target.endsWith(clean.slice(-6))) return true;
    if (target.length === 24 && clean.endsWith(target.slice(-6))) return true;
  }
  return false;
}

export function useSearchFocusTarget() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const state = (location.state as any) || {};
  const focusId = String(state.focusId || searchParams.get('focus') || '').trim();
  const focusSubType = String(state.focusSubType || searchParams.get('focusType') || '').trim();
  const focusTs = Number(state.focusTs || 0);
  return { focusId, focusSubType, focusTs, state };
}

/**
 * Scrolls to, focuses, and briefly highlights the DOM element marked with
 * `data-focus-match="true"` once data is ready.
 */
export function useAutoScrollToFocusedElement(
  focusId: string,
  ready: boolean,
  focusTs = 0,
  extraDep: string | number = ''
) {
  const [pulseActive, setPulseActive] = useState(false);
  const lastHandledRef = useRef<string>('');

  useEffect(() => {
    if (!focusId || !ready) return;
    const signature = `${focusId}:${focusTs}:${extraDep}`;

    const timer = window.setTimeout(() => {
      const target = document.querySelector<HTMLElement>('[data-focus-match="true"]');
      if (!target) return;

      if (lastHandledRef.current !== signature) {
        lastHandledRef.current = signature;
        target.scrollIntoView({ behavior: 'smooth', block: 'center' });
        if (!target.hasAttribute('tabindex')) {
          target.setAttribute('tabindex', '-1');
        }
        try {
          target.focus({ preventScroll: true });
        } catch {
          // Non-focusable fallback ignored
        }
      }

      setPulseActive(true);
    }, 80);

    const clearTimer = window.setTimeout(() => {
      setPulseActive(false);
    }, 5000);

    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(clearTimer);
    };
  }, [focusId, ready, focusTs, extraDep]);

  return pulseActive;
}

