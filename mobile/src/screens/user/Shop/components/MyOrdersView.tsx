import React, { useEffect, useState, useMemo, useRef } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  Modal,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../../theme/useResponsive';
import { useAuth } from '../../../../context/AuthContext';
import { useWallet } from '../../../../context/WalletContext';
import { fetchUserOrdersApi, requestRefundOrCancelApi } from '../../../../api/apiClient';
import { getTranslation } from '../../../../i18n/translations';
import { getPaymentTranslation } from '../../../../i18n/paymentTranslations';
import DivineConfirmModal from '../../common/DivineConfirmModal';
import InAppWebViewModal from '../../../common/InAppWebViewModal';
import { resolveStoreImage } from '../../../../utils/productImageUtils';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { OrderListSkeleton } from '../../common/Skeleton';
import { useSSE } from '../../../../utils/useSSE';

interface MyOrdersViewProps {
  onBackPress: () => void;
  onBrowseStore?: () => void;
  currentLanguage?: string;
  focusOrderId?: string;
}

const getOrderStatusTheme = (rawStatus: string) => {
  const s = (rawStatus || '').toLowerCase();
  if (s === 'delivered' || s === 'completed') {
    return {
      cardBg: '#F0FDF4',
      cardBorder: '#BBF7D0',
      badgeBg: '#DCFCE7',
      badgeText: '#15803D',
      dividerColor: '#DCFCE7',
    };
  }
  if (s === 'shipped' || s === 'out for delivery') {
    return {
      cardBg: '#EFF6FF',
      cardBorder: '#BFDBFE',
      badgeBg: '#DBEAFE',
      badgeText: '#1D4ED8',
      dividerColor: '#DBEAFE',
    };
  }
  if (s === 'packed') {
    return {
      cardBg: '#F5F3FF',
      cardBorder: '#DDD6FE',
      badgeBg: '#EDE9FE',
      badgeText: '#6D28D9',
      dividerColor: '#EDE9FE',
    };
  }
  if (s === 'cancelled' || s === 'rejected') {
    return {
      cardBg: '#FFF1F2',
      cardBorder: '#FECDD3',
      badgeBg: '#FFE4E6',
      badgeText: '#BE123C',
      dividerColor: '#FFE4E6',
    };
  }
  return {
    cardBg: '#FFFBEB',
    cardBorder: '#FDE68A',
    badgeBg: '#FFEDD5',
    badgeText: '#9A3412',
    dividerColor: '#FEF3C7',
  };
};

export default function MyOrdersView({
  onBackPress,
  onBrowseStore,
  currentLanguage = 'English',
  focusOrderId,
}: MyOrdersViewProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  const { refreshBalance } = useWallet();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding } = useResponsive();
  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);
  const pt = useMemo(() => getPaymentTranslation(currentLanguage), [currentLanguage]);
  const userId = user?.userId || 'default_user';

  const { latestMessage } = useSSE(userId);
  const [orders, setOrders] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [fullscreenImage, setFullscreenImage] = useState<{ source: any; title: string } | null>(null);
  const [highlightedOrderKey, setHighlightedOrderKey] = useState<string>('');
  const [refundTargetOrder, setRefundTargetOrder] = useState<any | null>(null);
  const [isRefunding, setIsRefunding] = useState(false);
  const [refundFeedback, setRefundFeedback] = useState<{ title: string; message: string; isError?: boolean } | null>(null);
  const [trackingWebModal, setTrackingWebModal] = useState<{ visible: boolean; url: string; title: string }>({
    visible: false,
    url: '',
    title: '',
  });
  const scrollViewRef = useRef<React.ElementRef<typeof ScrollView> | null>(null);
  const cardOffsetsRef = useRef<Record<string, number>>({});
  const focusedTargetRef = useRef<string>('');

  const loadOrders = async (isRefresh = false) => {
    try {
      if (isRefresh) setRefreshing(true);
      else setIsLoading(true);

      const res = await fetchUserOrdersApi(userId, user?.mobileNumber);
      let list = res?.data?.orders || res?.data || [];
      if (!Array.isArray(list) || list.length === 0) {
        if (userId !== 'default_user') {
          try {
            const fallback = await fetchUserOrdersApi('default_user', user?.mobileNumber);
            const fList = fallback?.data?.orders || fallback?.data || [];
            if (Array.isArray(fList) && fList.length > 0) {
              list = fList;
            }
          } catch {}
        }
      }
      if (!Array.isArray(list) || list.length === 0) {
        try {
          const localKeys = [`@rudhvi_orders_${userId}`, '@rudhvi_orders_default_user', '@rudhvi_orders'];
          for (const k of localKeys) {
            const stored = await AsyncStorage.getItem(k);
            if (stored) {
              const parsed = JSON.parse(stored);
              if (Array.isArray(parsed) && parsed.length > 0) {
                list = parsed;
                break;
              }
            }
          }
        } catch {}
      }
      setOrders(Array.isArray(list) ? list : []);
    } catch {
      setOrders([]);
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const handleConfirmRefundOrder = async () => {
    if (!refundTargetOrder || isRefunding) return;
    setIsRefunding(true);
    try {
      const refId = String(refundTargetOrder.orderId || refundTargetOrder._id);
      const res = await requestRefundOrCancelApi({
        userId,
        referenceType: 'Order',
        referenceId: refId,
        reason: 'Cancelled by devotee from My Orders',
      });
      setRefundTargetOrder(null);
      if (res?.success) {
        await Promise.all([loadOrders(true), refreshBalance()]).catch(() => {});
        setRefundFeedback({
          title: pt.refundSuccessTitle,
          message: res?.message || 'Your order has been cancelled and refund initiated.',
        });
      } else {
        setRefundFeedback({
          title: pt.cfFailedTitle,
          message: res?.message || 'Unable to process cancellation right now.',
          isError: true,
        });
      }
    } catch (err: any) {
      setRefundTargetOrder(null);
      setRefundFeedback({
        title: pt.cfFailedTitle,
        message: err?.message || 'Unable to process cancellation right now.',
        isError: true,
      });
    } finally {
      setIsRefunding(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [userId]);

  useEffect(() => {
    if (latestMessage?.type === 'order_status_update') {
      loadOrders(true);
    }
  }, [latestMessage]);

  useEffect(() => {
    if (!focusOrderId || isLoading || orders.length === 0) return;
    const cleanTarget = String(focusOrderId).replace(/^#/, '').toLowerCase();
    if (!cleanTarget || focusedTargetRef.current === cleanTarget) return;

    const matched = orders.find((o) => {
      const oid = String(o.orderId || '').replace(/^#/, '').toLowerCase();
      const rawId = String(o._id || '').toLowerCase();
      return (
        oid === cleanTarget ||
        rawId === cleanTarget ||
        (cleanTarget.length >= 4 && rawId.endsWith(cleanTarget))
      );
    });
    if (!matched) return;
    const key = String(matched._id || matched.orderId || '');
    focusedTargetRef.current = cleanTarget;
    setHighlightedOrderKey(key);

    const scrollTimer = setTimeout(() => {
      const y = cardOffsetsRef.current[key];
      if (typeof y === 'number') {
        scrollViewRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
      }
    }, 180);
    const clearTimer = setTimeout(() => setHighlightedOrderKey(''), 3600);
    return () => {
      clearTimeout(scrollTimer);
      clearTimeout(clearTimer);
    };
  }, [focusOrderId, isLoading, orders]);

  const filteredOrders = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orders;
    return orders.filter((order) => {
      const idMatch = String(order.orderId || '').toLowerCase().includes(q);
      const statusMatch = String(order.fulfilmentStatus || '').toLowerCase().includes(q);
      const courierMatch = String(order.courierPartner || '').toLowerCase().includes(q);
      const awbMatch = String(order.awbTracking || '').toLowerCase().includes(q);
      const itemMatch = Array.isArray(order.items)
        ? order.items.some((it: any) => String(it.title || '').toLowerCase().includes(q))
        : false;
      return idMatch || statusMatch || courierMatch || awbMatch || itemMatch;
    });
  }, [orders, searchQuery]);

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <View
        style={[
          styles.header,
          { paddingHorizontal: horizontalPadding, height: scaleHeight(54) },
        ]}
      >
        <TouchableOpacity
          onPress={onBackPress}
          style={[styles.backBtn, { width: scaleWidth(36), height: scaleWidth(36) }]}
          activeOpacity={0.7}
        >
          <Ionicons name="chevron-back" size={scaleFont(24)} color="#800000" />
        </TouchableOpacity>
        <Text style={[styles.headerTitle, { fontSize: scaleFont(18) }]}>
          {strings.myOrders || 'My Orders'}
        </Text>
        <View style={{ width: scaleWidth(36) }} />
      </View>

      {/* Top Search Bar */}
      <View
        style={[
          styles.searchWrapper,
          {
            paddingHorizontal: horizontalPadding,
            paddingTop: scaleHeight(10),
            paddingBottom: scaleHeight(6),
          },
        ]}
      >
        <View
          style={[
            styles.searchBox,
            {
              height: scaleHeight(42),
              borderRadius: scaleWidth(12),
              paddingHorizontal: scaleWidth(12),
            },
          ]}
        >
          <Ionicons name="search" size={scaleFont(17)} color="#8E8E93" />
          <TextInput
            value={searchQuery}
            onChangeText={setSearchQuery}
            placeholder={strings.searchPlaceholder || 'Search orders, items, status...'}
            placeholderTextColor="#A09E9B"
            style={[
              styles.searchInput,
              { fontSize: scaleFont(13), marginLeft: scaleWidth(8) },
            ]}
          />
          {searchQuery.length > 0 && (
            <TouchableOpacity
              onPress={() => setSearchQuery('')}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="close-circle" size={scaleFont(17)} color="#8E8E93" />
            </TouchableOpacity>
          )}
        </View>
      </View>

      <ScrollView
        ref={scrollViewRef}
        contentContainerStyle={{
          paddingHorizontal: horizontalPadding,
          paddingTop: scaleHeight(8),
          paddingBottom: Math.max(insets.bottom, scaleHeight(24)),
        }}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={() => loadOrders(true)}
            tintColor="#800000"
          />
        }
      >
        {isLoading ? (
          <OrderListSkeleton />
        ) : filteredOrders.length === 0 ? (
          <View style={[styles.emptyCard, { padding: scaleWidth(24), borderRadius: scaleWidth(16) }]}>
            <Ionicons name="cube-outline" size={scaleFont(40)} color="#D99426" />
            <Text style={[styles.emptyTitle, { fontSize: scaleFont(17), marginTop: scaleHeight(12) }]}>
              {searchQuery.trim() ? 'No Matching Orders' : 'No Orders Yet'}
            </Text>
            <Text style={[styles.emptySubtitle, { fontSize: scaleFont(13), marginTop: scaleHeight(6) }]}>
              {searchQuery.trim()
                ? 'Try searching with a different order ID, item name, or status.'
                : 'Your Puja Samagri and Spiritual Store orders will appear here.'}
            </Text>
            {!searchQuery.trim() && (
              <TouchableOpacity
                style={[
                  styles.shopBtn,
                  {
                    marginTop: scaleHeight(16),
                    paddingVertical: scaleHeight(11),
                    paddingHorizontal: scaleWidth(22),
                    borderRadius: scaleWidth(10),
                  },
                ]}
                onPress={onBrowseStore || onBackPress}
                activeOpacity={0.85}
              >
                <Text style={[styles.shopBtnText, { fontSize: scaleFont(14) }]}>
                  Browse Store
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          filteredOrders.map((order) => {
            const dateStr = order.createdAt
              ? new Date(order.createdAt).toLocaleDateString('en-IN', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })
              : '';
            const status = order.fulfilmentStatus || 'Packing';
            const statusTheme = getOrderStatusTheme(status);
            const orderKey = String(order._id || order.orderId);
            const isHighlighted = Boolean(highlightedOrderKey && highlightedOrderKey === orderKey);

            return (
              <View
                key={orderKey}
                onLayout={(e) => {
                  cardOffsetsRef.current[orderKey] = e.nativeEvent.layout.y;
                }}
                style={[
                  styles.orderCard,
                  {
                    backgroundColor: statusTheme.cardBg,
                    borderColor: isHighlighted ? '#800000' : statusTheme.cardBorder,
                    borderWidth: isHighlighted ? 2 : 1,
                    padding: scaleWidth(16),
                    borderRadius: scaleWidth(16),
                    marginBottom: scaleHeight(14),
                  },
                ]}
              >
                <View style={styles.cardTopRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={[styles.orderIdText, { fontSize: scaleFont(12) }]}>
                      #{order.orderId} {dateStr ? `• ${dateStr}` : ''}
                    </Text>
                    <Text style={[styles.itemsCount, { fontSize: scaleFont(14), marginTop: scaleHeight(3) }]}>
                      {(order.items || []).length} Item{(order.items || []).length === 1 ? '' : 's'}
                    </Text>
                  </View>

                  <View
                    style={[
                      styles.statusBadge,
                      {
                        backgroundColor: statusTheme.badgeBg,
                        paddingHorizontal: scaleWidth(10),
                        paddingVertical: scaleHeight(4),
                        borderRadius: scaleWidth(12),
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.statusText,
                        { fontSize: scaleFont(11), color: statusTheme.badgeText },
                      ]}
                    >
                      {status}
                    </Text>
                  </View>
                </View>

                <View style={[styles.divider, { backgroundColor: statusTheme.dividerColor, marginVertical: scaleHeight(10) }]} />

                {(order.items || []).map((it: any, idx: number) => {
                  const itemImgSource = resolveStoreImage(it.imageUrl, it.title, it.category);
                  return (
                    <View key={idx} style={[styles.itemRow, { marginBottom: scaleHeight(8) }]}>
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() =>
                          setFullscreenImage({
                            source: itemImgSource,
                            title: it.title || 'Ordered Item',
                          })
                        }
                        style={[
                          styles.itemThumbWrapper,
                          {
                            width: scaleWidth(42),
                            height: scaleWidth(42),
                            borderRadius: scaleWidth(8),
                            marginRight: scaleWidth(10),
                          },
                        ]}
                      >
                        <Image
                          source={itemImgSource}
                          style={styles.itemThumbImage}
                          resizeMode="stretch"
                        />
                      </TouchableOpacity>
                      <Text style={[styles.itemTitle, { fontSize: scaleFont(13) }]} numberOfLines={2}>
                        {it.title} × {it.quantity}
                      </Text>
                      <Text style={[styles.itemPrice, { fontSize: scaleFont(13) }]}>
                        ₹{(it.price || 0) * (it.quantity || 1)}
                      </Text>
                    </View>
                  );
                })}

                <View style={[styles.divider, { backgroundColor: statusTheme.dividerColor, marginVertical: scaleHeight(10) }]} />

                {(Boolean(order.courierPartner) || Boolean(order.awbTracking) || Boolean(order.trackingLink)) && (
                  <View
                    style={[
                      styles.trackingInfoBox,
                      {
                        borderRadius: scaleWidth(10),
                        padding: scaleWidth(10),
                        marginBottom: scaleHeight(10),
                        borderColor: statusTheme.cardBorder,
                      },
                    ]}
                  >
                    <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: scaleWidth(6) }}>
                      <Ionicons name="airplane-outline" size={scaleFont(13)} color={statusTheme.badgeText} />
                      <Text style={[styles.trackingInfoText, { fontSize: scaleFont(12), color: '#1C1917' }]}>
                        {[
                          order.courierPartner ? `Courier: ${order.courierPartner}` : '',
                          order.awbTracking ? `ID: ${order.awbTracking}` : '',
                        ]
                          .filter(Boolean)
                          .join('  •  ') || 'Tracking Available'}
                      </Text>
                    </View>
                    {Boolean(order.trackingLink) && (
                      <TouchableOpacity
                        activeOpacity={0.75}
                        onPress={() => {
                          const raw = String(order.trackingLink || '').trim();
                          const url = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
                          setTrackingWebModal({
                            visible: true,
                            url,
                            title: order.courierPartner || 'Order Tracking',
                          });
                        }}
                        style={{ flexDirection: 'row', alignItems: 'center', marginTop: scaleHeight(5) }}
                      >
                        <Ionicons name="open-outline" size={scaleFont(13)} color="#1D4ED8" />
                        <Text
                          style={{
                            fontSize: scaleFont(12),
                            color: '#1D4ED8',
                            fontFamily: 'PlusJakartaSans_600SemiBold',
                            marginLeft: scaleWidth(4),
                            textDecorationLine: 'underline',
                          }}
                          numberOfLines={1}
                        >
                          {order.trackingLink}
                        </Text>
                      </TouchableOpacity>
                    )}
                  </View>
                )}

                <View style={styles.footerRow}>
                  <Text style={[styles.orderTotalLabel, { fontSize: scaleFont(12) }]}>
                    Total Amount
                  </Text>
                  <Text style={[styles.totalText, { fontSize: scaleFont(15) }]}>
                    ₹{order.totalAmount}
                  </Text>
                </View>

                {/* Payment Metadata & Refund/Cancel Action */}
                <View
                  style={{
                    marginTop: scaleHeight(8),
                    paddingTop: scaleHeight(8),
                    borderTopWidth: 1,
                    borderTopColor: statusTheme.dividerColor,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: scaleWidth(6),
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: scaleFont(11), color: '#57534E', fontWeight: '600' }}>
                      {(order.paymentStatus || 'Paid')} • {order.paymentMethod || 'Online'}
                      {Number(order.refundedAmount || 0) > 0 ? ` • Refunded ₹${order.refundedAmount}` : ''}
                    </Text>
                    {(order.cfPaymentId || order.gatewayRef || order.paymentOrderId) ? (
                      <Text style={{ fontSize: scaleFont(10), color: '#78716C', marginTop: 2 }} numberOfLines={1}>
                        Ref: {order.cfPaymentId || order.gatewayRef || order.paymentOrderId}
                      </Text>
                    ) : null}
                  </View>

                  {status !== 'Cancelled' &&
                    status !== 'Delivered' &&
                    status !== 'Completed' &&
                    order.paymentStatus !== 'Refunded' && (
                      <TouchableOpacity
                        activeOpacity={0.8}
                        onPress={() => setRefundTargetOrder(order)}
                        style={{
                          paddingHorizontal: scaleWidth(10),
                          paddingVertical: scaleHeight(6),
                          borderRadius: scaleWidth(8),
                          borderWidth: 1,
                          borderColor: '#DC2626',
                          backgroundColor: '#FEF2F2',
                        }}
                      >
                        <Text style={{ fontSize: scaleFont(11), fontWeight: '700', color: '#B91C1C' }}>
                          {pt.cancelAndRefundBtn}
                        </Text>
                      </TouchableOpacity>
                    )}
                </View>
              </View>
            );
          })
        )}
      </ScrollView>

      <DivineConfirmModal
        visible={Boolean(refundTargetOrder)}
        onClose={() => (isRefunding ? undefined : setRefundTargetOrder(null))}
        onConfirm={handleConfirmRefundOrder}
        title={pt.confirmCancelRefundTitle}
        message={pt.confirmCancelRefundMsg}
        confirmText={pt.confirmCancelYes}
        cancelText={pt.confirmCancelNo}
        iconName="refresh-circle-outline"
        iconColor="#DC2626"
        iconBg="#FEF2F2"
        isDestructive
      />

      <DivineConfirmModal
        visible={Boolean(refundFeedback)}
        onClose={() => setRefundFeedback(null)}
        onConfirm={() => setRefundFeedback(null)}
        title={refundFeedback?.title || pt.refundSuccessTitle}
        message={refundFeedback?.message || ''}
        iconName={refundFeedback?.isError ? 'alert-circle-outline' : 'checkmark-circle-outline'}
        iconColor={refundFeedback?.isError ? '#C62828' : '#2E7D32'}
        iconBg={refundFeedback?.isError ? '#FFEBEE' : '#E8F5E9'}
        confirmText={pt.cfDoneContinue}
        singleButton
      />

      {/* Fullscreen Item Image Viewer Modal */}
      <Modal
        visible={!!fullscreenImage}
        transparent
        statusBarTranslucent={true}
        navigationBarTranslucent={true}
        animationType="fade"
        onRequestClose={() => setFullscreenImage(null)}
      >
        <View style={styles.fullscreenOverlay}>
          <View
            style={[
              styles.fullscreenHeader,
              { paddingTop: insets.top + scaleHeight(10), paddingHorizontal: horizontalPadding },
            ]}
          >
            <Text style={[styles.fullscreenTitle, { fontSize: scaleFont(15) }]} numberOfLines={1}>
              {fullscreenImage?.title || ''}
            </Text>
            <TouchableOpacity
              onPress={() => setFullscreenImage(null)}
              style={[
                styles.fullscreenCloseBtn,
                { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) },
              ]}
              activeOpacity={0.8}
              accessibilityLabel="Close image"
            >
              <Ionicons name="close" size={scaleFont(22)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
          {fullscreenImage && (
            <Image
              source={fullscreenImage.source}
              style={styles.fullscreenImg}
              resizeMode="contain"
            />
          )}
        </View>
      </Modal>

      <InAppWebViewModal
        visible={trackingWebModal.visible}
        url={trackingWebModal.url}
        title={trackingWebModal.title}
        onClose={() => setTrackingWebModal({ visible: false, url: '', title: '' })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FAF7F2',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FAF7F2',
    borderBottomWidth: 1,
    borderBottomColor: '#EFEBE4',
  },
  backBtn: {
    justifyContent: 'center',
    alignItems: 'flex-start',
  },
  headerTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
  searchWrapper: {
    backgroundColor: '#FAF7F2',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E0D5',
  },
  searchInput: {
    flex: 1,
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#1C1917',
    paddingVertical: 0,
  },
  emptyCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE4',
    alignItems: 'center',
    marginTop: 24,
  },
  emptyTitle: {
    fontFamily: 'PlayfairDisplay_700Bold',
    fontWeight: '700',
    color: '#1C1917',
  },
  emptySubtitle: {
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#57534E',
    textAlign: 'center',
    lineHeight: 19,
  },
  shopBtn: {
    backgroundColor: '#800000',
  },
  shopBtnText: {
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEBE4',
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  orderIdText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#A16207',
  },
  itemsCount: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#1C1917',
  },
  statusBadge: {
    alignSelf: 'flex-start',
  },
  statusDelivered: {
    backgroundColor: '#DCFCE7',
  },
  statusPacking: {
    backgroundColor: '#FFEDD5',
  },
  statusText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
  },
  divider: {
    height: 1,
    backgroundColor: '#F3EFE9',
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemThumbWrapper: {
    overflow: 'hidden',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E8E0D5',
  },
  itemThumbImage: {
    width: '100%',
    height: '100%',
  },
  trackingInfoBox: {
    backgroundColor: 'rgba(255, 255, 255, 0.72)',
    borderWidth: 1,
  },
  trackingInfoText: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
  },
  fullscreenOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.94)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  fullscreenHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 12,
  },
  fullscreenTitle: {
    flex: 1,
    color: '#FFFFFF',
    fontFamily: 'PlusJakartaSans_600SemiBold',
    marginRight: 12,
  },
  fullscreenCloseBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullscreenImg: {
    width: '92%',
    height: '75%',
  },
  itemTitle: {
    flex: 1,
    marginRight: 8,
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#44403C',
  },
  itemPrice: {
    fontFamily: 'PlusJakartaSans_600SemiBold',
    color: '#1C1917',
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  trackingText: {
    flex: 1,
    marginRight: 8,
    fontFamily: 'PlusJakartaSans_400Regular',
    color: '#78716C',
  },
  orderTotalLabel: {
    fontFamily: 'PlusJakartaSans_500Medium',
    color: '#78716C',
  },
  totalText: {
    fontFamily: 'PlusJakartaSans_700Bold',
    fontWeight: '700',
    color: '#800000',
  },
});

