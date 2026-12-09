import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation } from 'react-router-dom';

export interface DirtyEntry {
  id: string;
  count: number;
  saveLabel?: string;
  isSaving?: boolean;
  onSave?: () => void | Promise<void>;
  onDiscard?: () => void;
}

interface UnsavedChangesContextValue {
  reportDirty: (entry: DirtyEntry) => void;
  clearDirty: (id: string) => void;
  totalDirtyCount: number;
}

const UnsavedChangesContext = createContext<UnsavedChangesContextValue>({
  reportDirty: () => {},
  clearDirty: () => {},
  totalDirtyCount: 0,
});

function isPlainObject(val: unknown): val is Record<string, any> {
  return Boolean(val) && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date);
}

export function cloneSnapshot<T>(value: T): T {
  try {
    return JSON.parse(JSON.stringify(value));
  } catch {
    return value;
  }
}

/**
 * Counts meaningful field-level differences between a saved/hydrated baseline and current form state.
 * Adding/removing array rows (e.g. FAQs, gallery images, PIN rules) counts per added/removed entry
 * rather than inflating by every empty sub-property.
 */
export function countSnapshotChanges(baseline: any, current: any): number {
  if (Object.is(baseline, current)) return 0;

  if (baseline === null || baseline === undefined || current === null || current === undefined) {
    const normA = baseline ?? '';
    const normB = current ?? '';
    return normA === normB ? 0 : 1;
  }

  if (Array.isArray(baseline) && Array.isArray(current)) {
    const minLen = Math.min(baseline.length, current.length);
    let diffs = Math.abs(baseline.length - current.length);
    for (let i = 0; i < minLen; i++) {
      diffs += countSnapshotChanges(baseline[i], current[i]);
    }
    return diffs;
  }

  if (isPlainObject(baseline) && isPlainObject(current)) {
    const keys = new Set([...Object.keys(baseline), ...Object.keys(current)]);
    let diffs = 0;
    keys.forEach((key) => {
      diffs += countSnapshotChanges(baseline[key], current[key]);
    });
    return diffs;
  }

  if (typeof baseline === 'number' && typeof current === 'number') {
    if (Number.isNaN(baseline) && Number.isNaN(current)) return 0;
  }

  return baseline === current ? 0 : 1;
}

export const UnsavedChangesProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const [entries, setEntries] = useState<Record<string, DirtyEntry>>({});
  const [minimized, setMinimized] = useState(false);

  const reportDirty = useCallback((entry: DirtyEntry) => {
    setEntries((prev) => {
      const existing = prev[entry.id];
      if (
        existing &&
        existing.count === entry.count &&
        existing.saveLabel === entry.saveLabel &&
        existing.isSaving === entry.isSaving &&
        existing.onSave === entry.onSave &&
        existing.onDiscard === entry.onDiscard
      ) {
        return prev;
      }
      if (entry.count <= 0 && !existing) return prev;
      if (entry.count <= 0) {
        const next = { ...prev };
        delete next[entry.id];
        return next;
      }
      return { ...prev, [entry.id]: entry };
    });
  }, []);

  const clearDirty = useCallback((id: string) => {
    setEntries((prev) => {
      if (!prev[id]) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  }, []);

  // Reset minimized state and stale route entries whenever path changes
  useEffect(() => {
    setMinimized(false);
    setEntries({});
  }, [location.pathname]);

  const activeEntries = useMemo(
    () => Object.values(entries).filter((e) => e.count > 0),
    [entries]
  );

  const totalDirtyCount = useMemo(
    () => activeEntries.reduce((sum, e) => sum + e.count, 0),
    [activeEntries]
  );

  // Re-expand automatically when new edits are made after minimizing
  const prevCountRef = useRef(0);
  useEffect(() => {
    if (totalDirtyCount > prevCountRef.current && minimized) {
      setMinimized(false);
    }
    prevCountRef.current = totalDirtyCount;
  }, [totalDirtyCount, minimized]);

  // Warn on tab close/reload if unsaved changes exist
  useEffect(() => {
    if (totalDirtyCount <= 0) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [totalDirtyCount]);

  const primaryEntry = activeEntries[0];
  const anySaving = activeEntries.some((e) => Boolean(e.isSaving));
  const hasDiscard = activeEntries.some((e) => Boolean(e.onDiscard));

  const handleSaveAll = async () => {
    const saveHandlers = activeEntries
      .map((e) => e.onSave)
      .filter((fn): fn is () => void | Promise<void> => typeof fn === 'function');

    if (saveHandlers.length > 0) {
      for (const fn of saveHandlers) {
        await fn();
      }
      return;
    }

    const fallbackBtn = document.querySelector<HTMLButtonElement>(
      '.admin-main-content .primary-publish-btn:not(:disabled)'
    );
    if (fallbackBtn) {
      fallbackBtn.scrollIntoView({ behavior: 'smooth', block: 'center' });
      fallbackBtn.click();
    }
  };

  const handleDiscardAll = () => {
    activeEntries.forEach((e) => {
      if (e.onDiscard) e.onDiscard();
    });
  };

  const ctxValue = useMemo(
    () => ({ reportDirty, clearDirty, totalDirtyCount }),
    [reportDirty, clearDirty, totalDirtyCount]
  );

  const changeWord = totalDirtyCount === 1 ? 'Unsaved Change' : 'Unsaved Changes';

  return (
    <UnsavedChangesContext.Provider value={ctxValue}>
      {children}

      {totalDirtyCount > 0 && (
        <div className="unsaved-changes-portal" role="status" aria-live="polite">
          {minimized ? (
            <button
              type="button"
              className="unsaved-changes-minimized-pill"
              onClick={() => setMinimized(false)}
              title="Expand unsaved changes notifier"
            >
              <span className="unsaved-pulse-dot" />
              <span>
                {totalDirtyCount} {changeWord}
              </span>
              <span className="unsaved-expand-arrow">▲</span>
            </button>
          ) : (
            <div className="unsaved-changes-floating-card">
              <div className="unsaved-card-header">
                <div className="unsaved-badge-row">
                  <span className="unsaved-pulse-dot" />
                  <span className="unsaved-title-text">
                    {totalDirtyCount} {changeWord}
                  </span>
                </div>
                <button
                  type="button"
                  className="unsaved-minimize-btn"
                  onClick={() => setMinimized(true)}
                  aria-label="Minimize notifier"
                  title="Minimize"
                >
                  −
                </button>
              </div>

              <p className="unsaved-subtitle-text">
                Please save it before leaving this page.
              </p>

              <div className="unsaved-actions-row">
                <button
                  type="button"
                  className="unsaved-save-btn"
                  disabled={anySaving}
                  onClick={handleSaveAll}
                >
                  {anySaving
                    ? 'Saving...'
                    : primaryEntry?.saveLabel || 'Save Changes'}
                </button>
                {hasDiscard && (
                  <button
                    type="button"
                    className="unsaved-discard-btn"
                    disabled={anySaving}
                    onClick={handleDiscardAll}
                  >
                    Discard
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </UnsavedChangesContext.Provider>
  );
};

export interface UseUnsavedChangesReporterOptions<T> {
  id: string;
  ready: boolean;
  snapshot: T;
  resetKey?: string | number;
  saveLabel?: string;
  isSaving?: boolean;
  onSave?: () => void | Promise<void>;
  onDiscard?: (baseline: T) => void;
}

export function useUnsavedChangesReporter<T>({
  id,
  ready,
  snapshot,
  resetKey = 'default',
  saveLabel,
  isSaving = false,
  onSave,
  onDiscard,
}: UseUnsavedChangesReporterOptions<T>) {
  const { reportDirty, clearDirty } = useContext(UnsavedChangesContext);
  const [baselineState, setBaselineState] = useState<{ key: string; value: T } | null>(null);

  const snapshotRef = useRef<T>(snapshot);
  snapshotRef.current = snapshot;
  const onSaveRef = useRef(onSave);
  onSaveRef.current = onSave;
  const onDiscardRef = useRef(onDiscard);
  onDiscardRef.current = onDiscard;

  const resolvedKey = String(resetKey ?? 'default');

  useEffect(() => {
    if (!ready) {
      setBaselineState(null);
      clearDirty(id);
      return;
    }
    setBaselineState((prev) => {
      if (prev && prev.key === resolvedKey) return prev;
      return { key: resolvedKey, value: cloneSnapshot(snapshotRef.current) };
    });
  }, [ready, resolvedKey, id, clearDirty]);

  const markSaved = useCallback(
    (nextSnapshot?: T) => {
      const value = cloneSnapshot(nextSnapshot !== undefined ? nextSnapshot : snapshotRef.current);
      setBaselineState({ key: resolvedKey, value });
      clearDirty(id);
    },
    [id, resolvedKey, clearDirty]
  );

  const dirtyCount = useMemo(() => {
    if (!ready || !baselineState || baselineState.key !== resolvedKey) return 0;
    return countSnapshotChanges(baselineState.value, snapshot);
  }, [ready, baselineState, resolvedKey, snapshot]);

  const stableOnSave = useCallback(() => {
    if (onSaveRef.current) return onSaveRef.current();
  }, []);

  const stableOnDiscard = useCallback(() => {
    if (!baselineState || !onDiscardRef.current) return;
    onDiscardRef.current(cloneSnapshot(baselineState.value));
  }, [baselineState]);

  useEffect(() => {
    if (!ready) {
      clearDirty(id);
      return;
    }
    reportDirty({
      id,
      count: dirtyCount,
      saveLabel,
      isSaving,
      onSave: onSaveRef.current ? stableOnSave : undefined,
      onDiscard: onDiscardRef.current && baselineState ? stableOnDiscard : undefined,
    });
  }, [
    id,
    ready,
    dirtyCount,
    saveLabel,
    isSaving,
    baselineState,
    reportDirty,
    clearDirty,
    stableOnSave,
    stableOnDiscard,
  ]);

  useEffect(() => {
    return () => clearDirty(id);
  }, [id, clearDirty]);

  return {
    dirtyCount,
    markSaved,
    baseline: baselineState?.value ?? null,
  };
}

