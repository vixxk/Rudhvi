import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  fetchNotificationsApi,
  markNotificationReadApi,
  markAllNotificationsReadApi,
  deleteNotificationApi,
  createNotificationApi,
} from '../api/apiClient';
import { useAuth } from './AuthContext';

export interface AppNotification {
  notificationId: string;
  userId: string;
  title: string;
  message: string;
  type: 'recharge' | 'puja' | 'order' | 'consultation' | 'daily' | 'system';
  isRead: boolean;
  actionRoute?: string;
  actionParams?: Record<string, any>;
  iconName?: string;
  iconColor?: string;
  createdAt: string;
}

export interface AddNotificationOptions {
  skipRemoteCreate?: boolean;
}

export interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  addNotification: (
    item: {
      title: string;
      message: string;
      type?: 'recharge' | 'puja' | 'order' | 'consultation' | 'daily' | 'system';
      actionRoute?: string;
      actionParams?: Record<string, any>;
      iconName?: string;
      iconColor?: string;
    },
    options?: AddNotificationOptions
  ) => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  clearAll: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const STORAGE_KEY_NOTIFICATIONS = '@rudhvi_devotee_notifications';

const HARDCODED_MOCK_IDS = new Set([
  'notif_welcome',
  'notif_recharge_promo',
  'notif_daily_panchang',
  'notif_puja_alert',
  'notif_order_dispatched',
  'notif_daily_muhurat',
  'notif_special_puja',
]);

const isRealNotification = (item: any): boolean => {
  if (!item || !item.notificationId) return false;
  if (HARDCODED_MOCK_IDS.has(item.notificationId)) return false;
  if (typeof item.notificationId === 'string' && item.notificationId.startsWith('notif_')) return false;
  return true;
};

const NotificationContext = createContext<NotificationContextType>({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  addNotification: async () => {},
  markAsRead: async () => {},
  markAllAsRead: async () => {},
  deleteNotification: async () => {},
  clearAll: async () => {},
  refreshNotifications: async () => {},
});

export function NotificationProvider({ children }: { children: React.ReactNode }): React.JSX.Element {
  const { user } = useAuth();
  const userId = user?.userId || 'default_user';

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Restore cached notifications (purging any legacy mock items)
  useEffect(() => {
    let isMounted = true;
    const loadCache = async () => {
      try {
        const cached = await AsyncStorage.getItem(`${STORAGE_KEY_NOTIFICATIONS}_${userId}`);
        if (isMounted && cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed)) {
            const realOnly = parsed.filter(isRealNotification);
            setNotifications(realOnly);
            if (realOnly.length !== parsed.length) {
              await AsyncStorage.setItem(
                `${STORAGE_KEY_NOTIFICATIONS}_${userId}`,
                JSON.stringify(realOnly)
              );
            }
          }
        }
      } catch (err) {
        console.warn('Failed loading cached notifications:', err);
      }
    };
    loadCache();
    return () => { isMounted = false; };
  }, [userId]);

  // Sync with live backend
  const refreshNotifications = useCallback(async (silent = false) => {
    try {
      if (!silent) setIsLoading(true);
      const res = await fetchNotificationsApi(userId).catch(() => null);
      if (res?.data?.notifications && Array.isArray(res.data.notifications)) {
        const realOnly = res.data.notifications.filter(isRealNotification);
        setNotifications(realOnly);
        await AsyncStorage.setItem(
          `${STORAGE_KEY_NOTIFICATIONS}_${userId}`,
          JSON.stringify(realOnly)
        );
      }
    } catch (err) {
      console.warn('Failed syncing notifications:', err);
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refreshNotifications(false);
    const intervalId = setInterval(() => {
      refreshNotifications(true);
    }, 15000);
    return () => clearInterval(intervalId);
  }, [refreshNotifications]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const addNotification = useCallback(
    async (
      item: {
        title: string;
        message: string;
        type?: 'recharge' | 'puja' | 'order' | 'consultation' | 'daily' | 'system';
        actionRoute?: string;
        actionParams?: Record<string, any>;
        iconName?: string;
        iconColor?: string;
      },
      options?: AddNotificationOptions
    ) => {
      const newNotif: AppNotification = {
        notificationId: `NOTIF_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        userId,
        title: item.title,
        message: item.message,
        type: item.type || 'system',
        isRead: false,
        actionRoute: item.actionRoute || '',
        actionParams: item.actionParams || {},
        iconName: item.iconName || 'notifications',
        iconColor: item.iconColor || '#9E1B22',
        createdAt: new Date().toISOString(),
      };

      setNotifications((prev) => {
        const updated = [newNotif, ...prev];
        AsyncStorage.setItem(`${STORAGE_KEY_NOTIFICATIONS}_${userId}`, JSON.stringify(updated)).catch(() => {});
        return updated;
      });

      // Also dispatch to backend asynchronously unless already created by the originating endpoint
      if (!options?.skipRemoteCreate) {
        createNotificationApi({ ...newNotif, userId }).catch(() => {});
      }
    },
    [userId]
  );

  const markAsRead = useCallback(
    async (notificationId: string) => {
      setNotifications((prev) => {
        const updated = prev.map((n) =>
          n.notificationId === notificationId ? { ...n, isRead: true } : n
        );
        AsyncStorage.setItem(`${STORAGE_KEY_NOTIFICATIONS}_${userId}`, JSON.stringify(updated)).catch(() => {});
        return updated;
      });
      markNotificationReadApi(notificationId).catch(() => {});
    },
    [userId]
  );

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, isRead: true }));
      AsyncStorage.setItem(`${STORAGE_KEY_NOTIFICATIONS}_${userId}`, JSON.stringify(updated)).catch(() => {});
      return updated;
    });
    markAllNotificationsReadApi(userId).catch(() => {});
  }, [userId]);

  const deleteNotification = useCallback(
    async (notificationId: string) => {
      setNotifications((prev) => {
        const updated = prev.filter((n) => n.notificationId !== notificationId);
        AsyncStorage.setItem(`${STORAGE_KEY_NOTIFICATIONS}_${userId}`, JSON.stringify(updated)).catch(() => {});
        return updated;
      });
      deleteNotificationApi(notificationId).catch(() => {});
    },
    [userId]
  );

  const clearAll = useCallback(async () => {
    setNotifications([]);
    await AsyncStorage.removeItem(`${STORAGE_KEY_NOTIFICATIONS}_${userId}`);
  }, [userId]);

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isLoading,
        addNotification,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        clearAll,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}

export function useNotifications(): NotificationContextType {
  return useContext(NotificationContext);
}

