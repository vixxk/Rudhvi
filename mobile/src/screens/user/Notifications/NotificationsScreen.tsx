import React, { useState, useMemo, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../theme/useResponsive';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { getTranslation } from '../../../i18n/translations';
import { getRevisionTranslation } from '../../../i18n/revisionTranslations';
import { useNotifications, AppNotification } from '../../../context/NotificationContext';
import SunLogo from '../UserDashboard/components/SunLogo';
import DivineConfirmModal from '../common/DivineConfirmModal';
import { NotificationListSkeleton } from '../common/Skeleton';

interface NotificationsScreenProps {
  onBackPress: () => void;
  currentLanguage?: string;
  onNavigateRecharge?: () => void;
  onNavigatePuja?: (params?: Record<string, any>) => void;
  onNavigateChadhava?: (params?: Record<string, any>) => void;
  onNavigateShop?: (params?: Record<string, any>) => void;
  onNavigateCart?: () => void;
  onNavigateOrders?: (params?: Record<string, any>) => void;
  onNavigateSubscriptions?: (params?: Record<string, any>) => void;
  onNavigateAstrologers?: (params?: Record<string, any>) => void;
  onNavigateConsultationChat?: (params?: Record<string, any>) => void;
  onNavigateRashifal?: () => void;
  onNavigateProfile?: () => void;
}

export default function NotificationsScreen({
  onBackPress,
  currentLanguage = 'English',
  onNavigateRecharge,
  onNavigatePuja,
  onNavigateChadhava,
  onNavigateShop,
  onNavigateCart,
  onNavigateOrders,
  onNavigateSubscriptions,
  onNavigateAstrologers,
  onNavigateConsultationChat,
  onNavigateRashifal,
  onNavigateProfile,
}: NotificationsScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, width } = useResponsive();
  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);

  const {
    notifications,
    unreadCount,
    isLoading,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    clearAll,
    refreshNotifications,
  } = useNotifications();

  useEffect(() => {
    refreshNotifications();
  }, [refreshNotifications]);

  const [activeFilter, setActiveFilter] = useState<'all' | 'puja' | 'consultation' | 'recharge' | 'offers'>('all');
  const [isClearModalVisible, setIsClearModalVisible] = useState<boolean>(false);

  const filteredNotifications = useMemo(() => {
    if (activeFilter === 'all') return notifications;
    if (activeFilter === 'puja') return notifications.filter((n) => n.type === 'puja' || n.type === 'order');
    if (activeFilter === 'consultation') return notifications.filter((n) => n.type === 'consultation');
    if (activeFilter === 'recharge') return notifications.filter((n) => n.type === 'recharge');
    if (activeFilter === 'offers') return notifications.filter((n) => n.type === 'daily' || n.type === 'system');
    return notifications;
  }, [notifications, activeFilter]);

  const handleNotificationPress = async (item: AppNotification) => {
    if (!item.isRead) {
      await markAsRead(item.notificationId);
    }

    const params = item.actionParams || {};
    const route = item.actionRoute || '';

    if (route === 'recharge' && onNavigateRecharge) {
      onNavigateRecharge();
    } else if ((route === 'cart' || route === 'shop_cart') && (onNavigateCart || onNavigateShop)) {
      if (onNavigateCart) onNavigateCart();
      else if (onNavigateShop) onNavigateShop(params);
    } else if (route === 'subscriptions' && (onNavigateSubscriptions || onNavigateChadhava)) {
      if (onNavigateSubscriptions) onNavigateSubscriptions(params);
      else onNavigateChadhava?.(params);
    } else if (
      (route === 'my_offerings' ||
        route === 'chadhava' ||
        params?.moduleType === 'chadhava') &&
      (onNavigateChadhava || onNavigatePuja)
    ) {
      if (onNavigateChadhava) onNavigateChadhava(params);
      else onNavigatePuja?.(params);
    } else if ((route === 'puja_booking' || route === 'my_puja_bookings') && onNavigatePuja) {
      onNavigatePuja(params);
    } else if (route === 'shop' && onNavigateShop) {
      onNavigateShop(params);
    } else if ((route === 'orders' || route === 'my_orders' || item.type === 'order') && onNavigateOrders) {
      onNavigateOrders(params);
    } else if (route === 'consultation_chat' && (onNavigateConsultationChat || onNavigateAstrologers)) {
      if (onNavigateConsultationChat) onNavigateConsultationChat(params);
      else onNavigateAstrologers?.(params);
    } else if (route === 'verified_astrologers' && onNavigateAstrologers) {
      onNavigateAstrologers(params);
    } else if (route === 'rashifal' && onNavigateRashifal) {
      onNavigateRashifal();
    } else if (route === 'profile' && onNavigateProfile) {
      onNavigateProfile();
    }
  };

  const handleClearAllConfirm = () => {
    setIsClearModalVisible(true);
  };

  const getRelativeTime = (isoString: string): string => {
    try {
      const now = Date.now();
      const past = new Date(isoString).getTime();
      const diffMin = Math.round((now - past) / 60000);

      if (diffMin < 2) return 'Just now';
      if (diffMin < 60) return `${diffMin}m ago`;
      const diffHours = Math.round(diffMin / 60);
      if (diffHours < 24) return `${diffHours}h ago`;
      const diffDays = Math.round(diffHours / 24);
      if (diffDays === 1) return 'Yesterday';
      return `${diffDays}d ago`;
    } catch {
      return 'Recent';
    }
  };

  const getIconForType = (type: string) => {
    switch (type) {
      case 'recharge':
        return { name: 'wallet', color: '#2E7D32', bg: '#E8F5E9' };
      case 'puja':
        return { name: 'flower', color: '#9E1B22', bg: '#FFF1F2' };
      case 'order':
        return { name: 'cube', color: '#1976D2', bg: '#E3F2FD' };
      case 'consultation':
        return { name: 'chatbubbles', color: '#7B1FA2', bg: '#F3E5F5' };
      case 'daily':
        return { name: 'sunny', color: '#E65100', bg: '#FFF3E0' };
      default:
        return { name: 'sparkles', color: colors.gold, bg: '#FFF8E7' };
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />

      {/* Top Header */}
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
              {strings.markAllRead}
            </Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
      </View>

      {/* Screen Title & Unread Badge */}
      <View style={[styles.titleRow, { paddingHorizontal: scaleWidth(16), marginTop: scaleHeight(14) }]}>
        <View style={styles.titleWithCountGroup}>
          <Text style={[styles.mainTitle, { fontSize: scaleFont(23) }]}>
            {strings.notificationsTitle}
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
            accessibilityLabel={strings.clearAll}
            activeOpacity={0.75}
            onPress={handleClearAllConfirm}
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
              {strings.clearAll}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Filter Tabs */}
      <View style={[styles.filtersContainer, { marginTop: scaleHeight(12) }]}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: scaleWidth(16) }}
        >
          {[
            { id: 'all', label: strings.filterAllNotifs },
            { id: 'puja', label: strings.filterPujas },
            { id: 'consultation', label: strings.filterConsultations },
            { id: 'recharge', label: strings.filterWallet },
            { id: 'offers', label: strings.filterOffers },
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

      {/* Notifications List */}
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
              {strings.noNotifications}
            </Text>
            <Text style={[styles.emptySubtitle, { fontSize: scaleFont(12.5), marginTop: scaleHeight(6) }]}>
              {strings.noNotificationsSub}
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

                      <Text style={[styles.timeText, { fontSize: scaleFont(10.5), marginTop: scaleHeight(2) }]}>
                        {getRelativeTime(notif.createdAt)}
                      </Text>
                    </View>
                  </View>

                  <View style={styles.cardActionsRow}>
                    <TouchableOpacity
                      activeOpacity={0.7}
                      onPress={(e) => {
                        e?.stopPropagation?.();
                        if (!notif.isRead) {
                          markAsRead(notif.notificationId);
                        }
                      }}
                      style={[
                        styles.cardActionButton,
                        notif.isRead ? styles.cardActionRead : styles.cardActionUnread,
                        {
                          width: scaleWidth(28),
                          height: scaleWidth(28),
                          borderRadius: scaleWidth(14),
                        },
                      ]}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel={notif.isRead ? 'Marked as read' : 'Mark as read'}
                    >
                      <Ionicons
                        name={notif.isRead ? 'checkmark-done-circle' : 'checkmark-circle-outline'}
                        size={scaleFont(18)}
                        color={notif.isRead ? '#2E7D32' : colors.primary}
                      />
                    </TouchableOpacity>

                    <TouchableOpacity
                      activeOpacity={0.6}
                      onPress={(e) => {
                        e?.stopPropagation?.();
                        deleteNotification(notif.notificationId);
                      }}
                      style={[
                        styles.cardActionButton,
                        styles.cardActionDelete,
                        {
                          width: scaleWidth(28),
                          height: scaleWidth(28),
                          borderRadius: scaleWidth(14),
                          marginLeft: scaleWidth(6),
                        },
                      ]}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                      accessibilityRole="button"
                      accessibilityLabel="Delete notification"
                    >
                      <Ionicons name="close" size={scaleFont(16)} color="#8E8E93" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Message Body */}
                <Text style={[styles.notifMessage, { fontSize: scaleFont(12.5), marginTop: scaleHeight(8) }]}>
                  {notif.message}
                </Text>

                {/* Action Button if action exists */}
                {notif.actionRoute || notif.type === 'order' ? (
                  <View style={[styles.actionRow, { marginTop: scaleHeight(10) }]}>
                    <TouchableOpacity
                      activeOpacity={0.85}
                      onPress={() => handleNotificationPress(notif)}
                      style={styles.actionPill}
                    >
                      <Text style={[styles.actionPillText, { fontSize: scaleFont(11) }]}>
                        {notif.actionRoute === 'recharge'
                          ? 'Recharge Wallet →'
                          : notif.actionRoute === 'cart' || notif.actionRoute === 'shop_cart'
                          ? 'Complete Order →'
                          : notif.actionRoute === 'subscriptions'
                          ? 'View Subscriptions →'
                          : notif.actionRoute === 'my_offerings' ||
                            notif.actionRoute === 'chadhava' ||
                            notif.actionParams?.moduleType === 'chadhava'
                          ? revStrings.notifActionViewOffering
                          : notif.actionRoute === 'puja_booking' || notif.actionRoute === 'my_puja_bookings'
                          ? 'View Puja Details →'
                          : notif.actionRoute === 'shop'
                          ? notif.actionParams?.productId
                            ? 'View Store Item →'
                            : 'Explore Store →'
                          : notif.actionRoute === 'orders' || notif.actionRoute === 'my_orders' || notif.type === 'order'
                          ? 'Track Order →'
                          : notif.actionRoute === 'consultation_chat'
                          ? 'Open Consultation →'
                          : notif.actionRoute === 'verified_astrologers'
                          ? 'View Astrologers →'
                          : notif.actionRoute === 'rashifal'
                          ? 'View Rashifal →'
                          : notif.actionRoute === 'profile'
                          ? 'View Profile →'
                          : 'Open →'}
                      </Text>
                    </TouchableOpacity>
                  </View>
                ) : null}
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      {/* App-Relevant Divine Clear All Confirmation Modal */}
      <DivineConfirmModal
        visible={isClearModalVisible}
        onClose={() => setIsClearModalVisible(false)}
        onConfirm={async () => {
          setIsClearModalVisible(false);
          await clearAll();
        }}
        title={strings.clearAllConfirmTitle || strings.clearAll}
        message={strings.clearAllConfirmMessage || 'Are you sure you want to remove all divine updates? This action cannot be undone.'}
        iconName="trash-outline"
        iconColor="#C62828"
        iconBg="#FFEBEE"
        confirmText={strings.clearAll}
        cancelText={strings.cancelAction || 'Cancel'}
        isDestructive={true}
        badgeText="DEVOTEE NOTIFICATIONS"
      />
    </View>
  );
}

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
    borderColor: '#EFEFEF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.04,
    shadowRadius: 3,
    elevation: 1,
  },
  notifCardUnread: {
    borderColor: '#FED7D7',
    backgroundColor: '#FFFDFD',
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
    fontFamily: typography.sansMedium,
    color: colors.textDark,
    flex: 1,
  },
  notifTitleUnread: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  unreadDot: {
    backgroundColor: '#E53935',
  },
  timeText: {
    fontFamily: typography.sansRegular,
    color: '#9E9E9E',
  },
  cardActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginLeft: 6,
  },
  cardActionButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardActionUnread: {
    backgroundColor: '#FFF1F2',
  },
  cardActionRead: {
    backgroundColor: '#E8F5E9',
  },
  cardActionDelete: {
    backgroundColor: '#F5F5F7',
  },
  deleteButton: {
    padding: 2,
    marginLeft: 6,
  },
  notifMessage: {
    fontFamily: typography.sansRegular,
    color: colors.textMedium,
    lineHeight: 18,
  },
  actionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-start',
  },
  actionPill: {
    backgroundColor: '#FFF1F2',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
  },
  actionPillText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
});

