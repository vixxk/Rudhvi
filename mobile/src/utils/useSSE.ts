import { useState, useEffect, useRef } from 'react';
import { AppState, AppStateStatus } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { API_BASE_URL } from '../config/env';

export interface SSEUnreadState {
  unreadCount: number;
  unreadPeopleCount: number;
  hasIncoming: boolean;
  latestMessage?: any;
}

export function useSSE(targetUserId?: string): SSEUnreadState {
  const [unreadState, setUnreadState] = useState<SSEUnreadState>({
    unreadCount: 0,
    unreadPeopleCount: 0,
    hasIncoming: false,
    latestMessage: null,
  });

  const xhrRef = useRef<XMLHttpRequest | null>(null);
  const keepConnectingRef = useRef<boolean>(true);
  const reconnectTimeoutRef = useRef<any>(null);

  useEffect(() => {
    keepConnectingRef.current = true;

    const connectSSE = async () => {
      if (!keepConnectingRef.current) return;

      let resolvedUserId = targetUserId;
      if (!resolvedUserId) {
        try {
          const authUserStr =
            (await AsyncStorage.getItem('@rudhvi_auth_user_session')) ||
            (await AsyncStorage.getItem('@rudhvi_auth_astrologer_session'));
          if (authUserStr) {
            const parsed = JSON.parse(authUserStr);
            resolvedUserId = parsed.userId || parsed._id || parsed.phone;
          }
        } catch {}
      }

      if (!resolvedUserId) {
        resolvedUserId = 'astro_partner_default';
      }

      if (xhrRef.current) {
        try {
          xhrRef.current.abort();
        } catch {}
        xhrRef.current = null;
      }

      const baseUrl = (API_BASE_URL || 'http://localhost:5000/api').replace(/\/$/, '');
      const sseUrl = `${baseUrl}/consultations/unread-count/sse?userId=${encodeURIComponent(resolvedUserId)}`;

      const localXhr = new XMLHttpRequest();
      xhrRef.current = localXhr;

      localXhr.open('GET', sseUrl);
      localXhr.setRequestHeader('Accept', 'text/event-stream');
      localXhr.setRequestHeader('X-User-Id', resolvedUserId);

      let lastProcessedLength = 0;

      localXhr.onreadystatechange = () => {
        if (!keepConnectingRef.current || xhrRef.current !== localXhr) {
          try {
            localXhr.abort();
          } catch {}
          return;
        }

        if (localXhr.readyState === 3 || localXhr.readyState === 4) {
          try {
            const responseText = localXhr.responseText;
            if (responseText.length > lastProcessedLength) {
              const newChunk = responseText.substring(lastProcessedLength);
              lastProcessedLength = responseText.length;

              const lines = newChunk.split('\n');
              for (const line of lines) {
                const trimmed = line.trim();
                if (trimmed.startsWith('data:')) {
                  const dataStr = trimmed.substring(5).trim();
                  try {
                    const parsed = JSON.parse(dataStr);
                    const eventPayload = parsed?.type ? parsed : (parsed?.latestMessage || parsed);
                    setUnreadState({
                      unreadCount: typeof parsed.unreadCount === 'number' ? parsed.unreadCount : 0,
                      unreadPeopleCount: typeof parsed.unreadPeopleCount === 'number' ? parsed.unreadPeopleCount : 0,
                      hasIncoming: !!parsed.hasIncoming || (parsed.unreadCount || 0) > 0,
                      latestMessage: eventPayload ? { ...eventPayload, _sseSeq: Date.now() + Math.random() } : eventPayload,
                    });
                  } catch {}
                }
              }
            }
          } catch {}
        }

        if (localXhr.readyState === 4) {
          if (keepConnectingRef.current && xhrRef.current === localXhr) {
            if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
            reconnectTimeoutRef.current = setTimeout(connectSSE, 4000);
          }
        }
      };

      localXhr.onerror = () => {
        if (keepConnectingRef.current && xhrRef.current === localXhr) {
          if (reconnectTimeoutRef.current) clearTimeout(reconnectTimeoutRef.current);
          reconnectTimeoutRef.current = setTimeout(connectSSE, 5000);
        }
      };

      try {
        localXhr.send();
      } catch {}
    };

    const disconnectSSE = () => {
      if (xhrRef.current) {
        try {
          xhrRef.current.abort();
        } catch {}
        xhrRef.current = null;
      }
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
        reconnectTimeoutRef.current = null;
      }
    };

    connectSSE();

    const handleAppStateChange = (nextAppState: AppStateStatus) => {
      if (nextAppState === 'active') {
        keepConnectingRef.current = true;
        connectSSE();
      } else {
        keepConnectingRef.current = false;
        disconnectSSE();
      }
    };

    const subscription = AppState.addEventListener('change', handleAppStateChange);

    return () => {
      subscription.remove();
      keepConnectingRef.current = false;
      disconnectSSE();
    };
  }, [targetUserId]);

  return unreadState;
}

export default useSSE;
