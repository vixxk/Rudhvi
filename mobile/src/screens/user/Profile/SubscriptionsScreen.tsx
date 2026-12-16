import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Image,
  StyleSheet,
  StatusBar,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useResponsive } from '../../../theme/useResponsive';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { useAuth } from '../../../context/AuthContext';
import { useWallet } from '../../../context/WalletContext';
import { getRevisionTranslation } from '../../../i18n/revisionTranslations';
import { getPaymentTranslation } from '../../../i18n/paymentTranslations';
import {
  fetchUserSubscriptionsApi,
  cancelSubscriptionApi,
  renewSubscriptionApi,
} from '../../../api/apiClient';
import { ChadhavaSubscriptionRecord } from '../../../types/pujaBooking';
import { RitualImage } from '../PujaBooking/components/PujaDetailsView';
import DivineConfirmModal from '../common/DivineConfirmModal';
import { SubscriptionListSkeleton } from '../common/Skeleton';

interface SubscriptionsScreenProps {
  onBackPress: () => void;
  onExploreChadhava?: () => void;
  currentLanguage?: string;
  focusSubscriptionId?: string;
}

export default function SubscriptionsScreen({
  onBackPress,
  onExploreChadhava,
  currentLanguage = 'English',
  focusSubscriptionId,
}: SubscriptionsScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont, horizontalPadding, width } = useResponsive();
  const { user } = useAuth();
  const { refreshBalance } = useWallet();
  const revStrings = useMemo(() => getRevisionTranslation(currentLanguage), [currentLanguage]);
  const pt = useMemo(() => getPaymentTranslation(currentLanguage), [currentLanguage]);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [subscriptions, setSubscriptions] = useState<ChadhavaSubscriptionRecord[]>([]);
  const [cancelTarget, setCancelTarget] = useState<ChadhavaSubscriptionRecord | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [renewTarget, setRenewTarget] = useState<ChadhavaSubscriptionRecord | null>(null);
  const [renewingId, setRenewingId] = useState<string | null>(null);
  const [renewFeedback, setRenewFeedback] = useState<{ title: string; message: string; isError?: boolean } | null>(null);
  const [highlightedSubKey, setHighlightedSubKey] = useState<string>('');
  const scrollViewRef = useRef<React.ElementRef<typeof ScrollView> | null>(null);
  const cardOffsetsRef = useRef<Record<string, number>>({});
  const appliedFocusRef = useRef<string>('');

  const loadSubscriptions = useCallback(
    async (isPull = false) => {
      try {
        if (isPull) setRefreshing(true);
        else setLoading(true);
        const res = await fetchUserSubscriptionsApi(
          user?.userId || 'default_user',
          user?.mobileNumber
        );
        setSubscriptions(Array.isArray(res?.data) ? res.data : []);
      } catch (err) {
        console.warn('Load subscriptions failed:', err);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [user?.userId, user?.mobileNumber]
  );

  useEffect(() => {
    loadSubscriptions(false);
  }, [loadSubscriptions]);

  useEffect(() => {
    if (!focusSubscriptionId || loading || subscriptions.length === 0) return;
    const cleanTarget = String(focusSubscriptionId).trim().toLowerCase();
    if (!cleanTarget || appliedFocusRef.current === cleanTarget) return;
    const matched = subscriptions.find(
      (s) =>
        String(s.subscriptionId || '').toLowerCase() === cleanTarget ||
        String(s._id || '').toLowerCase() === cleanTarget ||
        String(s.chadhavaId || '').toLowerCase() === cleanTarget
    );
    if (!matched) return;
    const subKey = String(matched.subscriptionId || matched._id);
    appliedFocusRef.current = cleanTarget;
    setHighlightedSubKey(subKey);
    const t1 = setTimeout(() => {
      const y = cardOffsetsRef.current[subKey];
      if (typeof y === 'number') {
        scrollViewRef.current?.scrollTo({ y: Math.max(0, y - 12), animated: true });
      }
    }, 180);
    const t2 = setTimeout(() => setHighlightedSubKey(''), 3600);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [focusSubscriptionId, loading, subscriptions]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    const id = cancelTarget.subscriptionId || cancelTarget._id;
    try {
      setCancellingId(id);
      await cancelSubscriptionApi(id);
      setSubscriptions((prev) =>
        prev.map((s) =>
          (s.subscriptionId || s._id) === id
            ? { ...s, status: 'cancelled', cancelledAt: new Date().toISOString() }
            : s
        )
      );
      setCancelTarget(null);
    } catch (err) {
      console.warn('Cancel subscription failed:', err);
    } finally {
      setCancellingId(null);
    }
  };

  const handleConfirmRenew = async () => {
    if (!renewTarget) return;
    const id = renewTarget.subscriptionId || renewTarget._id;
    try {
      setRenewingId(id);
      const res = await renewSubscriptionApi(id, user?.userId || renewTarget.userId);
      setRenewTarget(null);
      if (res?.success) {
        const updatedSub = res?.data?.subscription;
        if (updatedSub) {
          setSubscriptions((prev) =>
            prev.map((s) => ((s.subscriptionId || s._id) === id ? updatedSub : s))
          );
        }
        await refreshBalance().catch(() => {});
        setRenewFeedback({
          title: pt.cfSuccessTitle,
          message: pt.renewSuccessMsg,
        });
      } else {
        setRenewFeedback({
          title: pt.cfFailedTitle,
          message: res?.message || 'Unable to renew cycle. Check wallet balance.',
          isError: true,
        });
      }
    } catch (err: any) {
      setRenewTarget(null);
      setRenewFeedback({
        title: pt.cfFailedTitle,
        message: err?.message || 'Unable to renew subscription right now.',
        isError: true,
      });
    } finally {
      setRenewingId(null);
    }
  };

  const activeSubs = subscriptions.filter((s) => s.status === 'active' || s.status === 'past_due');
  const pastSubs = subscriptions.filter((s) => s.status !== 'active' && s.status !== 'past_due');

  const renderSubCard = (sub: ChadhavaSubscriptionRecord) => {
    const isActive = sub.status === 'active';
    const nextDate = sub.nextBillingDate
      ? new Date(sub.nextBillingDate).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })
      : '';

    const subKey = String(sub.subscriptionId || sub._id);
    const isHighlighted = Boolean(highlightedSubKey && highlightedSubKey === subKey);

    return (
      <View
        key={subKey}
        onLayout={(e) => {
          cardOffsetsRef.current[subKey] = e.nativeEvent.layout.y;
        }}
        style={[
          styles.card,
          {
            borderRadius: scaleWidth(14),
            padding: scaleWidth(14),
            marginBottom: scaleHeight(12),
            borderColor: isHighlighted ? '#D97706' : '#EFE7D6',
            borderWidth: isHighlighted ? 2 : 1,
          },
        ]}
      >
        <View style={styles.cardTopRow}>
          <RitualImage
            source={sub.chadhavaImage}
            style={{
              width: scaleWidth(56),
              height: scaleWidth(56),
              borderRadius: scaleWidth(10),
              backgroundColor: '#F3EFE6',
            }}
            resizeMode="stretch"
          />
          <View style={{ flex: 1, marginLeft: scaleWidth(12) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6 }}>
              <Text numberOfLines={1} style={[styles.cardTitle, { fontSize: scaleFont(14.5), flex: 1 }]}>
                {sub.chadhavaTitle}
              </Text>
              <View
                style={[
                  styles.statusBadge,
                  {
                    backgroundColor: isActive ? '#DCFCE7' : '#F1F5F9',
                    borderRadius: scaleWidth(8),
                    paddingHorizontal: scaleWidth(8),
                    paddingVertical: scaleHeight(2),
                  },
                ]}
              >
                <Text
                  style={{
                    fontSize: scaleFont(10),
                    fontWeight: '700',
                    color: isActive ? '#166534' : '#64748B',
                  }}
                >
                  {isActive ? revStrings.activeBadge : revStrings.cancelledBadge}
                </Text>
              </View>
            </View>
            <Text style={[styles.pkgText, { fontSize: scaleFont(12.5), marginTop: scaleHeight(3) }]}>
              {sub.packageName} × {sub.quantity}
            </Text>
            <Text style={[styles.priceText, { fontSize: scaleFont(13), marginTop: scaleHeight(2) }]}>
              ₹{Number(sub.totalPerCycle || sub.unitPrice).toLocaleString('en-IN')} / {sub.billingCycle}
            </Text>
            {isActive && Boolean(nextDate) && (
              <Text style={[styles.metaText, { fontSize: scaleFont(11), marginTop: scaleHeight(3) }]}>
                {revStrings.nextBillingLabel}: {nextDate}
              </Text>
            )}
          </View>
        </View>

        {(isActive || sub.status === 'past_due') && (
          <View style={{ flexDirection: 'row', gap: scaleWidth(8), marginTop: scaleHeight(12) }}>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setRenewTarget(sub)}
              style={[
                styles.cancelBtn,
                {
                  flex: 1,
                  height: scaleHeight(38),
                  borderRadius: scaleWidth(10),
                  borderColor: '#15803D',
                  backgroundColor: '#F0FDF4',
                },
              ]}
            >
              <Ionicons name="refresh-outline" size={scaleFont(15)} color="#15803D" style={{ marginRight: 5 }} />
              <Text style={[styles.cancelBtnText, { fontSize: scaleFont(12), color: '#15803D' }]}>
                {pt.renewNowBtn}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              activeOpacity={0.85}
              onPress={() => setCancelTarget(sub)}
              style={[
                styles.cancelBtn,
                {
                  flex: 1,
                  height: scaleHeight(38),
                  borderRadius: scaleWidth(10),
                },
              ]}
            >
              <Ionicons name="close-circle-outline" size={scaleFont(16)} color="#DC2626" style={{ marginRight: 5 }} />
              <Text style={[styles.cancelBtnText, { fontSize: scaleFont(12) }]}>
                {revStrings.cancelSubscription}
              </Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <StatusBar barStyle="dark-content" />
      <View style={[styles.container, { maxWidth: width }]}>
        <View style={[styles.header, { paddingHorizontal: horizontalPadding, height: scaleHeight(54) }]}>
          <TouchableOpacity
            onPress={onBackPress}
            style={[styles.backBtn, { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) }]}
            activeOpacity={0.75}
          >
            <Ionicons name="chevron-back" size={scaleFont(22)} color={colors.primary} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { fontSize: scaleFont(18) }]}>
            {revStrings.mySubscriptions}
          </Text>
          <View style={{ width: scaleWidth(36) }} />
        </View>

        <ScrollView
          ref={scrollViewRef}
          contentContainerStyle={{
            paddingHorizontal: horizontalPadding,
            paddingTop: scaleHeight(12),
            paddingBottom: Math.max(insets.bottom, 20) + scaleHeight(24),
          }}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => loadSubscriptions(true)}
              tintColor={colors.primary}
              colors={[colors.primary]}
            />
          }
        >
          {loading ? (
            <SubscriptionListSkeleton />
          ) : subscriptions.length === 0 ? (
            <View style={{ paddingVertical: scaleHeight(54), alignItems: 'center' }}>
              <Ionicons name="repeat-outline" size={scaleFont(42)} color="#D99426" />
              <Text style={[styles.emptyTitle, { fontSize: scaleFont(16), marginTop: scaleHeight(12) }]}>
                {revStrings.noSubscriptions}
              </Text>
              {onExploreChadhava && (
                <TouchableOpacity
                  onPress={onExploreChadhava}
                  activeOpacity={0.85}
                  style={[
                    styles.exploreBtn,
                    {
                      marginTop: scaleHeight(18),
                      height: scaleHeight(42),
                      paddingHorizontal: scaleWidth(22),
                      borderRadius: scaleWidth(21),
                    },
                  ]}
                >
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: scaleFont(13) }}>
                    {revStrings.chadhavaTitle} →
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <>
              {activeSubs.length > 0 && (
                <View style={{ marginBottom: scaleHeight(14) }}>
                  <Text style={[styles.sectionHeading, { fontSize: scaleFont(14), marginBottom: scaleHeight(8) }]}>
                    {revStrings.activeSubscriptions} ({activeSubs.length})
                  </Text>
                  {activeSubs.map(renderSubCard)}
                </View>
              )}

              {pastSubs.length > 0 && (
                <View>
                  <Text style={[styles.sectionHeading, { fontSize: scaleFont(14), marginBottom: scaleHeight(8), color: '#64748B' }]}>
                    {revStrings.pastSubscriptions} ({pastSubs.length})
                  </Text>
                  {pastSubs.map(renderSubCard)}
                </View>
              )}
            </>
          )}
        </ScrollView>
      </View>

      <DivineConfirmModal
        visible={Boolean(cancelTarget)}
        onClose={() => (cancellingId ? undefined : setCancelTarget(null))}
        onConfirm={handleConfirmCancel}
        title={revStrings.cancelConfirmTitle}
        message={revStrings.cancelConfirmMessage}
        confirmText={revStrings.cancelSubscription}
        cancelText={revStrings.keepSubscription}
        iconName="alert-circle-outline"
        iconColor="#DC2626"
        iconBg="#FEF2F2"
      />

      <DivineConfirmModal
        visible={Boolean(renewTarget)}
        onClose={() => (renewingId ? undefined : setRenewTarget(null))}
        onConfirm={handleConfirmRenew}
        title={pt.renewNowBtn}
        message={`${renewTarget?.chadhavaTitle || 'Seva'} • ₹${Number(
          renewTarget?.totalPerCycle || renewTarget?.unitPrice || 0
        ).toLocaleString('en-IN')}`}
        confirmText={pt.renewNowBtn}
        cancelText={pt.cfCloseModal}
        iconName="repeat-outline"
        iconColor="#15803D"
        iconBg="#F0FDF4"
      />

      <DivineConfirmModal
        visible={Boolean(renewFeedback)}
        onClose={() => setRenewFeedback(null)}
        onConfirm={() => setRenewFeedback(null)}
        title={renewFeedback?.title || pt.cfSuccessTitle}
        message={renewFeedback?.message || ''}
        iconName={renewFeedback?.isError ? 'alert-circle-outline' : 'checkmark-circle-outline'}
        iconColor={renewFeedback?.isError ? '#C62828' : '#2E7D32'}
        iconBg={renewFeedback?.isError ? '#FFEBEE' : '#E8F5E9'}
        confirmText={pt.cfDoneContinue}
        singleButton
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#FCFAF7', alignItems: 'center' },
  container: { flex: 1, width: '100%' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#F0EBE1',
  },
  backBtn: {
    backgroundColor: '#FAF5EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: typography.serifBold,
    color: colors.primary,
    fontWeight: '700',
  },
  sectionHeading: {
    fontFamily: typography.sansBold,
    color: '#800000',
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EDE5D5',
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  cardTitle: {
    fontFamily: typography.serifBold,
    color: '#1F2937',
    fontWeight: '700',
  },
  statusBadge: {},
  pkgText: {
    fontFamily: typography.sansSemiBold,
    color: '#374151',
  },
  priceText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  metaText: {
    fontFamily: typography.sansRegular,
    color: '#64748B',
  },
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  cancelBtnText: {
    fontFamily: typography.sansBold,
    color: '#DC2626',
  },
  emptyTitle: {
    fontFamily: typography.sansSemiBold,
    color: '#4B5563',
    textAlign: 'center',
  },
  exploreBtn: {
    backgroundColor: '#8B0D18',
    alignItems: 'center',
    justifyContent: 'center',
  },
});

