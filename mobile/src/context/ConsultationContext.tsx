import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { endConsultationApi } from '../api/apiClient';

export interface ActiveConsultation {
  sessionId: string;
  role: 'user' | 'astrologer';
  partnerId: string;
  partnerName: string;
  partnerAvatar?: any;
  ratePerMin: number;
  channel: 'chat' | 'audio' | 'video';
  startedAt: number; // Date.now()
  timerStartedAt?: number; // when billing/timing begins (e.g. after astrologer first reply)
  hasReplied?: boolean;
}

interface ConsultationContextType {
  activeSession: ActiveConsultation | null;
  timerSeconds: number;
  startSession: (session: ActiveConsultation) => void;
  setHasReplied: (hasReplied: boolean, customStartedAt?: number) => void;
  syncTimerSeconds: (seconds: number) => void;
  concludeSession: () => Promise<{ mins: number; billed: number }>;
  clearSession: () => void;
  formatTimer: (seconds?: number) => string;
}

const STORAGE_KEY_ACTIVE_CONSULTATION = '@rudhvi_active_consultation';

const ConsultationContext = createContext<ConsultationContextType>({
  activeSession: null,
  timerSeconds: 0,
  startSession: () => {},
  setHasReplied: () => {},
  syncTimerSeconds: () => {},
  concludeSession: async () => ({ mins: 0, billed: 0 }),
  clearSession: () => {},
  formatTimer: () => '00:00',
});

export const ConsultationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeSession, setActiveSession] = useState<ActiveConsultation | null>(null);
  const [timerSeconds, setTimerSeconds] = useState<number>(0);
  const timerRef = useRef<any>(null);

  // Restore ongoing consultation on app launch if any
  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY_ACTIVE_CONSULTATION).then((cached) => {
      if (cached) {
        try {
          const parsed: ActiveConsultation = JSON.parse(cached);
          if (parsed && parsed.sessionId && parsed.startedAt) {
            const now = Date.now();
            const elapsedSinceStart = Math.floor((now - parsed.startedAt) / 1000);
            if (elapsedSinceStart < 3600) { // Keep if within 1 hour
              setActiveSession(parsed);
              if (parsed.channel !== 'chat' || parsed.hasReplied) {
                const effectiveStart = parsed.timerStartedAt || parsed.startedAt;
                const elapsed = Math.max(0, Math.floor((now - effectiveStart) / 1000));
                setTimerSeconds(elapsed);
              } else {
                setTimerSeconds(0);
              }
            } else {
              AsyncStorage.removeItem(STORAGE_KEY_ACTIVE_CONSULTATION).catch(() => {});
            }
          }
        } catch {}
      }
    }).catch(() => {});
  }, []);

  // Timer interval effect: wall-clock computed every second to prevent drift
  useEffect(() => {
    const shouldTick = Boolean(
      activeSession && (activeSession.channel !== 'chat' || activeSession.hasReplied)
    );

    if (shouldTick && activeSession) {
      const effectiveStart = activeSession.timerStartedAt || activeSession.startedAt || Date.now();
      const calcElapsed = () => Math.max(0, Math.floor((Date.now() - effectiveStart) / 1000));

      setTimerSeconds(calcElapsed());

      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setTimerSeconds(calcElapsed());
      }, 1000);
    } else {
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = null;
      setTimerSeconds(0);
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [activeSession?.sessionId, activeSession?.channel, activeSession?.hasReplied, activeSession?.timerStartedAt]);

  const startSession = (session: ActiveConsultation) => {
    const now = Date.now();
    const finalSession: ActiveConsultation = {
      ...session,
      startedAt: session.startedAt || now,
      timerStartedAt: session.hasReplied ? (session.timerStartedAt || now) : undefined,
    };
    setActiveSession(finalSession);
    if (finalSession.channel !== 'chat' || finalSession.hasReplied) {
      setTimerSeconds(0);
    } else {
      setTimerSeconds(0);
    }
    AsyncStorage.setItem(STORAGE_KEY_ACTIVE_CONSULTATION, JSON.stringify(finalSession)).catch(() => {});
  };

  const setHasReplied = (hasReplied: boolean, customStartedAt?: number) => {
    setActiveSession((prev) => {
      if (!prev) return null;
      if (prev.hasReplied === hasReplied && prev.timerStartedAt) return prev;
      const now = Date.now();
      const updated: ActiveConsultation = {
        ...prev,
        hasReplied,
        timerStartedAt: hasReplied ? (customStartedAt || prev.timerStartedAt || now) : undefined,
      };
      AsyncStorage.setItem(STORAGE_KEY_ACTIVE_CONSULTATION, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
  };

  const syncTimerSeconds = (seconds: number) => {
    setTimerSeconds(seconds);
  };

  const concludeSession = async (): Promise<{ mins: number; billed: number }> => {
    const session = activeSession;
    const currentTimer = timerSeconds;

    if (session) {
      let mins = 0;
      let billed = 0;
      // Only bill if channel is not chat, or if chat and astrologer has replied
      if (session.channel === 'chat' && !session.hasReplied) {
        mins = 0;
        billed = 0;
      } else {
        mins = Math.max(1, Math.ceil(currentTimer / 60));
        billed = mins * (session.ratePerMin || 25);
      }

      try {
        await endConsultationApi(session.sessionId);
      } catch (e) {
        console.warn('endConsultationApi error:', e);
      }

      setActiveSession(null);
      setTimerSeconds(0);
      AsyncStorage.removeItem(STORAGE_KEY_ACTIVE_CONSULTATION).catch(() => {});
      return { mins, billed };
    }

    return { mins: 0, billed: 0 };
  };

  const clearSession = () => {
    setActiveSession(null);
    setTimerSeconds(0);
    AsyncStorage.removeItem(STORAGE_KEY_ACTIVE_CONSULTATION).catch(() => {});
  };

  const formatTimer = (seconds?: number): string => {
    const total = seconds !== undefined ? seconds : timerSeconds;
    const mins = Math.floor(total / 60);
    const secs = total % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <ConsultationContext.Provider
      value={{
        activeSession,
        timerSeconds,
        startSession,
        setHasReplied,
        syncTimerSeconds,
        concludeSession,
        clearSession,
        formatTimer,
      }}
    >
      {children}
    </ConsultationContext.Provider>
  );
};

export const useConsultation = () => useContext(ConsultationContext);
export default ConsultationContext;
