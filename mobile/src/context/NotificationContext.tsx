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

export interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  addNotification: (item: {
    title: string;
    message: string;
    type?: 'recharge' | 'puja' | 'order' | 'consultation' | 'daily' | 'system';
    actionRoute?: string;
    actionParams?: Record<string, any>;
    iconName?: string;
    iconColor?: string;
  }) => Promise<void>;
  markAsRead: (notificationId: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (notificationId: string) => Promise<void>;
  clearAll: () => Promise<void>;
  refreshNotifications: () => Promise<void>;
}

const STORAGE_KEY_NOTIFICATIONS = '@rudhvi_devotee_notifications';

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    notificationId: 'notif_welcome',
    userId: 'default_user',
    title: 'Welcome to Rudhvi Divine Services! 🙏',
    message: 'Your portal for authentic Vedic pujas, verified astrologers, and sacred store essentials.',
    type: 'system',
    isRead: false,
    actionRoute: 'dashboard',
    iconName: 'sparkles',
    iconColor: '#D99426',
    createdAt: new Date(Date.now() - 3600000).toISOString(),
  },
  {
    notificationId: 'notif_recharge_promo',
    userId: 'default_user',
    title: 'Special Recharge Offer: Up to 40% Bonus Credit ✨',
    message: 'Recharge your Rudhvi Wallet now and get complimentary talktime for verified astrologers.',
    type: 'recharge',
    isRead: false,
    actionRoute: 'recharge',
    iconName: 'wallet-outline',
    iconColor: '#2E7D32',
    createdAt: new Date(Date.now() - 7200000).toISOString(),
  },
  {
    notificationId: 'notif_daily_panchang',
    userId: 'default_user',
    title: 'Daily Shubh Muhurat & Rashifal 🌟',
    message: 'Today Abhijit Muhurat is at 11:45 AM. Rahu Kaal begins at 04:30 PM.',
    type: 'daily',
    isRead: false,
    actionRoute: 'rashifal',
    iconName: 'sunny-outline',
    iconColor: '#E65100',
    createdAt: new Date(Date.now() - 14400000).toISOString(),
  },
  {
    notificationId: 'notif_puja_alert',
    userId: 'default_user',
    title: 'Maa Tara Special Blessings Puja Scheduled 🔱',
    message: 'Your family sankalp has been assigned to Senior Pandit Vidyadhar Sharma at Tarapith Temple.',
    type: 'puja',
    isRead: true,
    actionRoute: 'puja_booking',
    iconName: 'flame-outline',
    iconColor: '#9E1B22',
    createdAt: new Date(Date.now() - 86400000).toISOString(),
  },
  {
    notificationId: 'notif_order_dispatched',
    userId: 'default_user',
    title: 'Order Dispatched: Pure Gangajal & Rudraksha Mala 📦',
    message: 'Your sanctified package #ORD-9821 has been packed with sacred Vibhuti and dispatched via BlueDart Express.',
    type: 'order',
    isRead: true,
    actionRoute: 'shop',
    iconName: 'cube-outline',
    iconColor: '#1976D2',
    createdAt: new Date(Date.now() - 172800000).toISOString(),
  },
];

const NotificationContext = createContext<NotificationContextType>({
  notifications: DEFAULT_NOTIFICATIONS,
  unreadCount: 3,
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

  const [notifications, setNotifications] = useState<AppNotification[]>(DEFAULT_NOTIFICATIONS);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Restore cached notifications
  useEffect(() => {
    let isMounted = true;
    const loadCache = async () => {
      try {
        const cached = await AsyncStorage.getItem(`${STORAGE_KEY_NOTIFICATIONS}_${userId}`);
        if (isMounted && cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setNotifications(parsed);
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
  const refreshNotifications = useCallback(async () => {
    try {
      setIsLoading(true);
      const res = await fetchNotificationsApi(userId).catch(() => null);
      if (res?.data?.notifications && Array.isArray(res.data.notifications) && res.data.notifications.length > 0) {
        setNotifications(res.data.notifications);
        await AsyncStorage.setItem(
          `${STORAGE_KEY_NOTIFICATIONS}_${userId}`,
          JSON.stringify(res.data.notifications)
        );
      }
    } catch (err) {
      console.warn('Failed syncing notifications:', err);
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const addNotification = useCallback(
    async (item: {
      title: string;
      message: string;
      type?: 'recharge' | 'puja' | 'order' | 'consultation' | 'daily' | 'system';
      actionRoute?: string;
      actionParams?: Record<string, any>;
      iconName?: string;
      iconColor?: string;
    }) => {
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

      // Also dispatch to backend asynchronously
      createNotificationApi({ ...newNotif, userId }).catch(() => {});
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

