import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
  BackHandler,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useResponsive } from '../../../theme/useResponsive';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { getAstrologerPortalTranslation } from '../../../i18n/astrologerPortalTranslations';
import SunLogo from '../../user/UserDashboard/components/SunLogo';
import DivineConfirmModal from '../../user/common/DivineConfirmModal';
import { NotificationListSkeleton } from '../../user/common/Skeleton';
import {
  fetchNotificationsApi,
  markNotificationReadApi,
  markAllNotificationsReadApi,
  deleteNotificationApi,
} from '../../../api/apiClient';

export interface AstrologerNotification {
  notificationId: string;
  title: string;
  message: string;
  type: 'consultation' | 'payout' | 'council' | 'system';
  isRead: boolean;
  createdAt: string;
  actionRoute?: 'chat' | 'sessions' | 'earnings' | 'profile';
  actionParams?: {
    sessionId?: string;
    devoteeName?: string;
  };
}

interface AstrologerNotificationsScreenProps {
  onBackPress: () => void;
  currentLanguage?: string;
  astrologerId?: string;
  onNavigateConsultationChat?: (sessionId?: string, devoteeName?: string) => void;
  onNavigateSessions?: () => void;
  onNavigateEarnings?: () => void;
  onNavigateProfile?: () => void;
}

const STORAGE_KEY_ASTRO_NOTIFS = '@rudhvi_astrologer_notifications';

export const AstrologerNotificationsScreen: React.FC<AstrologerNotificationsScreenProps> = ({
  onBackPress,
  currentLanguage = 'English',
  astrologerId = 'astro_partner_default',
  onNavigateConsultationChat,
  onNavigateSessions,
  onNavigateEarnings,
  onNavigateProfile,
}) => {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight } = useResponsive();
  const strings = useMemo(
    () => getAstrologerPortalTranslation(currentLanguage),
    [currentLanguage]
  );

  const storageKey = `${STORAGE_KEY_ASTRO_NOTIFS}_${astrologerId}`;

  const [notifications, setNotifications] = useState<AstrologerNotification[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [activeFilter, setActiveFilter] = useState<'all' | 'consultation' | 'payout' | 'council'>('all');
  const [isClearModalVisible, setIsClearModalVisible] = useState<boolean>(false);

  // Restore notifications from storage and sync with live backend
  useEffect(() => {
    let isMounted = true;
    const loadNotifications = async () => {
      try {
        let localList: AstrologerNotification[] = [];
        const stored = await AsyncStorage.getItem(storageKey);
        if (stored) {
          const parsed = JSON.parse(stored);
          if (Array.isArray(parsed)) {
            localList = parsed;
            if (isMounted) setNotifications(parsed);
          }
        }

        const res = await fetchNotificationsApi(astrologerId).catch(() => null);
        if (res?.data?.notifications && Array.isArray(res.data.notifications) && isMounted) {
          const remoteList: AstrologerNotification[] = res.data.notifications.map((n: any) => ({
            notificationId: n.notificationId,
            title: n.title,
            message: n.message,
            type: n.type === 'payout' || n.type === 'council' || n.type === 'system' ? n.type : 'consultation',
            isRead: Boolean(n.isRead),
            createdAt: n.createdAt || new Date().toISOString(),
            actionRoute:
              n.actionRoute === 'chat' ||
              n.actionRoute === 'consultation_chat' ||
              n.actionRoute === 'sessions' ||
              n.actionRoute === 'earnings' ||
              n.actionRoute === 'profile'
                ? n.actionRoute === 'consultation_chat'
                  ? 'chat'
                  : n.actionRoute
                : n.type === 'payout'
                ? 'earnings'
                : 'sessions',
            actionParams: n.actionParams || {},
          }));
          const seen = new Set(remoteList.map((r) => r.notificationId));
          const merged = [...remoteList, ...localList.filter((l) => !seen.has(l.notificationId))].sort(
            (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
          setNotifications(merged);
          await AsyncStorage.setItem(storageKey, JSON.stringify(merged));
        } else if (!stored && isMounted) {
          setNotifications([]);
        }
      } catch (err) {
        console.warn('Failed loading partner notifications:', err);
        if (isMounted) setNotifications([]);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadNotifications();
    return () => {
      isMounted = false;
    };
  }, [storageKey, astrologerId]);

  // Hardware Back button handling
  useEffect(() => {
    const handleBack = () => {
      if (isClearModalVisible) {
        setIsClearModalVisible(false);
        return true;
      }
      onBackPress();
      return true;
    };

    const sub = BackHandler.addEventListener('hardwareBackPress', handleBack);
    return () => sub.remove();
  }, [isClearModalVisible, onBackPress]);

  const saveNotifications = useCallback(
    async (items: AstrologerNotification[]) => {
      try {
        setNotifications(items);
        await AsyncStorage.setItem(storageKey, JSON.stringify(items));
      } catch (err) {
        console.warn('Failed saving partner notifications:', err);
      }
    },
    [storageKey]
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.isRead).length,
    [notifications]
  );

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'all') return notifications;
    if (activeFilter === 'consultation') return notifications.filter((n) => n.type === 'consultation');
    if (activeFilter === 'payout') return notifications.filter((n) => n.type === 'payout');
    if (activeFilter === 'council') return notifications.filter((n) => n.type === 'council' || n.type === 'system');
    return notifications;
  }, [notifications, activeFilter]);

  const markAsRead = async (id: string) => {
    const updated = notifications.map((n) =>
      n.notificationId === id ? { ...n, isRead: true } : n
    );
    await saveNotifications(updated);
    markNotificationReadApi(id).catch(() => {});
  };

  const markAllAsRead = async () => {
    const updated = notifications.map((n) => ({ ...n, isRead: true }));
    await saveNotifications(updated);
    markAllNotificationsReadApi(astrologerId).catch(() => {});
  };

  const deleteNotification = async (id: string) => {
    const updated = notifications.filter((n) => n.notificationId !== id);
    await saveNotifications(updated);
    deleteNotificationApi(id).catch(() => {});
  };

  const clearAllNotifications = async () => {
    await saveNotifications([]);
  };

  const handleNotificationPress = async (item: AstrologerNotification) => {
    if (!item.isRead) {
      await markAsRead(item.notificationId);
    }

    if (item.actionRoute === 'chat') {
      if (onNavigateConsultationChat) {
        onNavigateConsultationChat(
          item.actionParams?.sessionId || 'sess_priya_101',
          item.actionParams?.devoteeName || 'Priya Sharma'
        );
      }
    } else if (item.actionRoute === 'sessions') {
      if (onNavigateSessions) onNavigateSessions();
    } else if (item.actionRoute === 'earnings') {
      if (onNavigateEarnings) onNavigateEarnings();
    } else if (item.actionRoute === 'profile') {
      if (onNavigateProfile) onNavigateProfile();
    }
  };

  const getRelativeTime = (isoString: string): string => {
    try {
      const now = Date.now();
      const past = new Date(isoString).getTime();
      const diffMinutes = Math.floor((now - past) / (1000 * 60));

      if (diffMinutes < 1) return 'Just now';
      if (diffMinutes < 60) return `${diffMinutes}m ago`;
      const diffHours = Math.floor(diffMinutes / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.floor(diffHours / 24);
      if (diffDays === 1) return 'Yesterday';
      if (diffDays < 7) return `${diffDays}d ago`;
      return new Date(isoString).toLocaleDateString('en-US', { day: 'numeric', month: 'short' });
    } catch {
      return 'Recently';
    }
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'consultation':
        return { name: 'chatbubbles', color: '#7B1FA2', bg: '#F3E5F5' };
      case 'payout':
        return { name: 'wallet', color: '#15803D', bg: '#DCFCE7' };
      case 'council':
        return { name: 'shield-checkmark', color: '#B45309', bg: '#FEF3C7' };
      case 'system':
      default:
        return { name: 'sunny', color: '#800000', bg: '#FAF5ED' };
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header matching Devotee Notifications Bar */}
      <View style={[styles.header, { paddingHorizontal: scaleWidth(16), height: scaleHeight(56) }]}>
        <TouchableOpacity
          accessibilityRole="button"
          accessibilityLabel="Back"
          activeOpacity={0.7}
          onPress={onBackPress}
          style={styles.iconButton}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons name="arrow-back" size={scaleFont(22)} color={colors.primary} />
        </TouchableOpacity>

        <View style={styles.brandRow}>
          <SunLogo size={scaleFont(24)} color={colors.gold} />
          <Text style={[styles.brandText, { fontSize: scaleFont(20), marginLeft: scaleWidth(6) }]}>
            Rudhvi
          </Text>
        </View>

        {unreadCount > 0 ? (
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={markAllAsRead}
            style={styles.markReadButton}
          >
            <Text style={[styles.markReadText, { fontSize: scaleFont(12) }]}>
              Mark all read
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {/* Screen Title & Unread Badge Row matching Devotee UI */}
      <View style={[styles.titleRow, { paddingHorizontal: scaleWidth(16), marginTop: scaleHeight(14) }]}>
        <View style={styles.titleWithCountGroup}>
          <Text style={[styles.mainTitle, { fontSize: scaleFont(23), flexShrink: 1 }]} numberOfLines={1}>
            Partner Notifications
          </Text>
          {unreadCount > 0 && (
            <View
              style={[
                styles.unreadPill,
                {
                  marginLeft: scaleWidth(10),
                  paddingHorizontal: scaleWidth(9),
                  paddingVertical: scaleHeight(3),
                  borderRadius: scaleWidth(12),
                },
              ]}
            >
              <View
                style={[
                  styles.unreadPulseDot,
                  {
                    width: scaleWidth(6.5),
                    height: scaleWidth(6.5),
                    borderRadius: scaleWidth(3.25),
                    marginRight: scaleWidth(5),
                  },
                ]}
              />
              <Text style={[styles.unreadPillNumber, { fontSize: scaleFont(11.5) }]}>
                {unreadCount}
              </Text>
              <Text style={[styles.unreadPillLabel, { fontSize: scaleFont(11), marginLeft: scaleWidth(3) }]}>
                unread
              </Text>
            </View>
          )}
        </View>

        {notifications.length > 0 && (
          <TouchableOpacity
            accessibilityRole="button"
            accessibilityLabel="Clear all"
            activeOpacity={0.75}
            onPress={() => setIsClearModalVisible(true)}
            style={[
              styles.clearAllButton,
              {
                paddingHorizontal: scaleWidth(10),
                paddingVertical: scaleHeight(5),
                borderRadius: scaleWidth(8),
              },
            ]}
          >
            <Ionicons name="trash-outline" size={scaleFont(13)} color="#8E8E93" style={{ marginRight: scaleWidth(4) }} />
            <Text style={[styles.clearAllButtonText, { fontSize: scaleFont(11.5) }]}>
              Clear all
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs matching Devotee UI */}
      <View style={[styles.filtersContainer, { marginTop: scaleHeight(12) }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: scaleWidth(16) }}
        >
          {[
            { id: 'all', label: `All (${notifications.length})` },
            { id: 'consultation', label: 'Consultations' },
            { id: 'payout', label: 'Payouts & Wallet' },
            { id: 'council', label: 'Council & KYC' },
          ].map((f) => {
            const isSelected = activeFilter === f.id;
            return (
              <TouchableOpacity
                key={f.id}
                activeOpacity={0.8}
                onPress={() => setActiveFilter(f.id as any)}
                style={[
                  styles.filterChip,
                  {
                    paddingHorizontal: scaleWidth(14),
                    paddingVertical: scaleHeight(7),
                    borderRadius: scaleWidth(20),
                    marginRight: scaleWidth(8),
                  },
                  isSelected && styles.filterChipSelected,
                ]}
              >
                <Text
                  style={[
                    styles.filterChipText,
                    { fontSize: scaleFont(12) },
                    isSelected && styles.filterChipTextSelected,
                  ]}
                >
                  {f.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Notifications List matching Devotee UI Cards */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.listContent,
          {
            paddingHorizontal: scaleWidth(16),
            paddingTop: scaleHeight(12),
            paddingBottom: Math.max(insets.bottom, 20) + scaleHeight(30),
          },
        ]}
      >
        {isLoading ? (
          <NotificationListSkeleton />
        ) : filteredNotifications.length === 0 ? (
          <View style={[styles.emptyContainer, { paddingVertical: scaleHeight(60) }]}>
            <View style={[styles.emptyIconCircle, { width: scaleWidth(68), height: scaleWidth(68), borderRadius: scaleWidth(34) }]}>
              <Ionicons name="notifications-off-outline" size={scaleFont(32)} color={colors.textLight} />
            </View>
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(16), marginTop: scaleHeight(16) }]}>
              No Partner Notifications
            </Text>
            <Text style={[styles.emptySubtitle, { fontSize: scaleFont(12.5), marginTop: scaleHeight(6) }]}>
              You are all caught up! New consultation requests, payout alerts, and council updates will appear here.
            </Text>
          </View>
        ) : (
          filteredNotifications.map((notif) => {
            const iconConfig = getIconForType(notif.type);
            return (
              <TouchableOpacity
                key={notif.notificationId}
                activeOpacity={0.85}
                onPress={() => handleNotificationPress(notif)}
                style={[
                  styles.notifCard,
                  {
                    padding: scaleWidth(14),
                    borderRadius: scaleWidth(14),
                    marginBottom: scaleHeight(10),
                  },
                  !notif.isRead && styles.notifCardUnread,
                ]}
              >
                <View style={styles.cardHeaderRow}>
                  <View style={styles.iconWithTitle}>
                    <View
                      style={[
                        styles.iconCircle,
                        {
                          width: scaleWidth(38),
                          height: scaleWidth(38),
                          borderRadius: scaleWidth(19),
                          backgroundColor: iconConfig.bg,
                        },
                      ]}
                    >
                      <Ionicons
                        name={iconConfig.name as any}
                        size={scaleFont(18)}
                        color={iconConfig.color}
                      />
                    </View>

                    <View style={{ marginLeft: scaleWidth(10), flex: 1 }}>
                      <View style={styles.titleTopRow}>
                        <Text
                          style={[
                            styles.notifTitle,
                            { fontSize: scaleFont(13.5) },
                            !notif.isRead && styles.notifTitleUnread,
                          ]}
                          numberOfLines={1}
                        >
                          {notif.title}
                        </Text>
                        {!notif.isRead && (
                          <View
                            style={[
                              styles.unreadDot,
                              {
                                width: scaleWidth(7),
                                height: scaleWidth(7),
                                borderRadius: scaleWidth(3.5),
                                marginLeft: scaleWidth(6),
                              },
                            ]}
                          />
                        )}
                      </View>
                      <Text style={[styles.notifTime, { fontSize: scaleFont(11), marginTop: scaleHeight(2) }]}>
                        {getRelativeTime(notif.createdAt)}
                      </Text>
                    </View>
                  </View>

                  <TouchableOpacity
                    onPress={() => deleteNotification(notif.notificationId)}
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    style={{ padding: 4 }}
                  >
                    <Ionicons name="trash-outline" size={scaleFont(15)} color="#94A3B8" />
                  </TouchableOpacity>
                </View>

                {/* Message Body */}
                <Text style={[styles.notifMessage, { fontSize: scaleFont(12.5), marginTop: scaleHeight(8) }]}>
                  {notif.message}
                </Text>

                {/* Direct Action Link */}
                {notif.actionRoute ? (
                  <View style={[styles.actionRow, { marginTop: scaleHeight(10) }]}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => handleNotificationPress(notif)}
                      style={styles.actionPill}
                    >
                      <Text style={[styles.actionPillText, { fontSize: scaleFont(11.5) }]}>
                        {notif.actionRoute === 'chat'
                          ? 'Open Consultation Room →'
                          : notif.actionRoute === 'earnings' || notif.type === 'payout'
                          ? 'View Payout Wallet →'
                          : notif.actionRoute === 'profile'
                          ? 'View Partner Accreditation →'
                          : notif.type === 'consultation'
                          ? 'View Consultations →'
                          : notif.type === 'council'
                          ? 'View Council Updates →'
                          : 'Open Dashboard →'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* Divine Confirm Modal matching Devotee UI */}
      <DivineConfirmModal
        visible={isClearModalVisible}
        onClose={() => setIsClearModalVisible(false)}
        onConfirm={async () => {
          setIsClearModalVisible(false);
          await clearAllNotifications();
        }}
        title="Clear All Notifications?"
        message="Are you sure you want to remove all partner notifications? This action cannot be undone."
        iconName="trash-outline"
        iconColor="#C62828"
        iconBg="#FFEBEE"
        confirmText="Clear all"
        cancelText="Cancel"
        isDestructive={true}
        badgeText="PARTNER NOTIFICATIONS"
      />
    </View>
  );
};

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#FAF8F5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0EBE4',
  },
  iconButton: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandText: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    letterSpacing: 0.5,
  },
  markReadButton: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 8,
    backgroundColor: '#FFF1F2',
  },
  markReadText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  titleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  mainTitle: {
    fontFamily: typography.serifBold,
    color: colors.textDark,
  },
  titleWithCountGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    flexShrink: 1,
    marginRight: 8,
  },
  unreadPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFF1F2',
    borderWidth: 1,
    borderColor: '#FED7D7',
  },
  unreadPulseDot: {
    backgroundColor: '#EF4444',
  },
  unreadPillNumber: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  unreadPillLabel: {
    fontFamily: typography.sansMedium,
    color: colors.primary,
  },
  clearAllButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F2EE',
    borderWidth: 1,
    borderColor: '#E8E4DC',
  },
  clearAllButtonText: {
    fontFamily: typography.sansMedium,
    color: '#6E6E73',
  },
  filtersContainer: {
    paddingBottom: 4,
  },
  filterChip: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#ECECEC',
  },
  filterChipSelected: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterChipText: {
    fontFamily: typography.sansMedium,
    color: colors.textMedium,
  },
  filterChipTextSelected: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
  },
  listContent: {},
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconCircle: {
    backgroundColor: '#EFEFEF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontFamily: typography.serifBold,
    color: colors.textDark,
  },
  emptySubtitle: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
    textAlign: 'center',
    paddingHorizontal: 30,
  },
  notifCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#F0ECE4',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1.5 },
    shadowOpacity: 0.04,
    shadowRadius: 4,
    elevation: 1,
  },
  notifCardUnread: {
    backgroundColor: '#FFFCF8',
    borderColor: '#FDE68A',
    borderLeftWidth: 3.5,
    borderLeftColor: colors.primary,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  iconWithTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    marginRight: 8,
  },
  iconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  notifTitle: {
    fontFamily: typography.sansSemiBold,
    color: colors.textDark,
    flex: 1,
  },
  notifTitleUnread: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  unreadDot: {
    backgroundColor: '#EF4444',
  },
  notifTime: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
  },
  notifMessage: {
    fontFamily: typography.sansRegular,
    color: '#4B5563',
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  actionPill: {
    paddingVertical: 4,
    paddingHorizontal: 10,
    backgroundColor: '#FAF5ED',
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  actionPillText: {
    fontFamily: typography.sansBold,
    color: '#800000',
  },
});

export default AstrologerNotificationsScreen;
