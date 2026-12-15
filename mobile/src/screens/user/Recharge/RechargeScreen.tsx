import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  TextInput,
  StyleSheet,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../../theme/useResponsive';
import { colors } from '../../../theme/colors';
import { typography } from '../../../theme/typography';
import { getTranslation } from '../../../i18n/translations';
import { getPaymentTranslation } from '../../../i18n/paymentTranslations';
import { useAuth } from '../../../context/AuthContext';
import { useWallet, WalletPlan } from '../../../context/WalletContext';
import { useNotifications } from '../../../context/NotificationContext';
import {
  fetchPaymentConfigApi,
  initiatePaymentApi,
  PaymentGatewayConfigResponse,
} from '../../../api/apiClient';
import SunLogo from '../UserDashboard/components/SunLogo';
import DivineConfirmModal from '../common/DivineConfirmModal';
import CashfreeCheckoutModal from '../../common/CashfreeCheckoutModal';
import HeaderWalletBadge from '../common/HeaderWalletBadge';
import { RechargeSkeleton } from '../common/Skeleton';

interface RechargeScreenProps {
  onBackPress: () => void;
  currentLanguage?: string;
  onNavigateHome?: () => void;
  onNavigateTransactions?: () => void;
}

export default function RechargeScreen({
  onBackPress,
  currentLanguage = 'English',
  onNavigateHome,
  onNavigateTransactions,
}: RechargeScreenProps): React.JSX.Element {
  const insets = useSafeAreaInsets();
  const { scaleFont, scaleWidth, scaleHeight, width, height } = useResponsive();
  const strings = useMemo(() => getTranslation(currentLanguage), [currentLanguage]);
  const pt = useMemo(() => getPaymentTranslation(currentLanguage), [currentLanguage]);

  const { user } = useAuth();
  const userId = user?.userId || 'default_user';
  const { balance, plans, transactions, refreshBalance, isLoading } = useWallet();
  const { addNotification } = useNotifications();

  // Scroll and layout refs for smooth auto-slide to center the proceed button
  const scrollViewRef = useRef<React.ComponentRef<typeof ScrollView> | null>(null);
  const scrollViewHeightRef = useRef<number>(0);
  const proceedButtonYRef = useRef<number>(0);
  const proceedButtonHeightRef = useRef<number>(0);
  const belowProceedHeightRef = useRef<number>(0);
  const belowProceedMeasuredRef = useRef<boolean>(false);
  const scrollTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [centeringBottomPadding, setCenteringBottomPadding] = useState<number>(0);

  // Selected plan or custom amount
  const [selectedPlanId, setSelectedPlanId] = useState<string>('plan_500');
  const [customAmountText, setCustomAmountText] = useState<string>('');
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [paymentConfig, setPaymentConfig] = useState<PaymentGatewayConfigResponse | null>(null);
  const [gatewaySession, setGatewaySession] = useState<{
    visible: boolean;
    paymentOrderId: string | null;
    checkoutUrl?: string | null;
    environment?: 'sandbox' | 'production';
    gatewayAmount: number;
    creditedAmount: number;
    rechargeAmount: number;
    bonusAmount: number;
  }>({
    visible: false,
    paymentOrderId: null,
    gatewayAmount: 0,
    creditedAmount: 0,
    rechargeAmount: 0,
    bonusAmount: 0,
  });
  const [errorModalMessage, setErrorModalMessage] = useState<string>('');

  useEffect(() => {
    fetchPaymentConfigApi()
      .then((res) => {
        if (res?.success && res?.data) setPaymentConfig(res.data);
      })
      .catch(() => {});
  }, []);

  const minRecharge = paymentConfig?.minRechargeAmount || 50;
  const maxRecharge = paymentConfig?.maxRechargeAmount || 50000;

  // Custom modals state to eliminate default alerts
  const [minAmountModalVisible, setMinAmountModalVisible] = useState<boolean>(false);
  const [successModalData, setSuccessModalData] = useState<{
    credited: number;
    recharge: number;
    bonus: number;
    newBalance: number;
    gatewayRef?: string;
  } | null>(null);

  // Active plan calculation
  const activePlan = useMemo(() => {
    return plans.find((p) => p.planId === selectedPlanId);
  }, [plans, selectedPlanId]);

  const rechargeAmount = useMemo(() => {
    if (customAmountText) {
      const parsed = parseInt(customAmountText, 10);
      return isNaN(parsed) ? 0 : parsed;
    }
    return activePlan ? activePlan.amount : 500;
  }, [customAmountText, activePlan]);

  const bonusAmount = useMemo(() => {
    if (customAmountText) {
      // Automatic scaling bonus for custom amounts
      if (rechargeAmount >= 5000) return Math.round(rechargeAmount * 0.4);
      if (rechargeAmount >= 2500) return Math.round(rechargeAmount * 0.3);
      if (rechargeAmount >= 1000) return Math.round(rechargeAmount * 0.25);
      if (rechargeAmount >= 500) return Math.round(rechargeAmount * 0.2);
      if (rechargeAmount >= 250) return Math.round(rechargeAmount * 0.1);
      return 0;
    }
    return activePlan ? activePlan.bonusAmount : 100;
  }, [customAmountText, rechargeAmount, activePlan]);

  const totalCredit = rechargeAmount + bonusAmount;

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const updateCenteringBottomPadding = () => {
    const viewportH =
      scrollViewHeightRef.current > 0
        ? scrollViewHeightRef.current
        : Math.max(0, height - insets.top - scaleHeight(56));
    const buttonY = proceedButtonYRef.current;
    const buttonH = proceedButtonHeightRef.current || scaleHeight(52);
    const belowProceedH = belowProceedHeightRef.current;

    if (viewportH <= 0 || buttonY <= 0 || !belowProceedMeasuredRef.current) {
      return;
    }

    const usableViewportH = Math.max(0, viewportH - insets.bottom);
    const buttonCenterY = buttonY + buttonH / 2;
    if (buttonCenterY <= usableViewportH / 2) {
      setCenteringBottomPadding((prev) => (prev !== 0 ? 0 : prev));
      return;
    }

    const realContentBelowCenter = buttonH / 2 + belowProceedH;
    const requiredBelowCenter = Math.ceil(usableViewportH / 2 + insets.bottom);
    const nextPadding = Math.max(0, requiredBelowCenter - realContentBelowCenter);

    setCenteringBottomPadding((prev) => (Math.abs(prev - nextPadding) > 1 ? nextPadding : prev));
  };

  const scrollProceedToCenter = () => {
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = setTimeout(() => {
      requestAnimationFrame(() => {
        const buttonY = proceedButtonYRef.current;
        const buttonH = proceedButtonHeightRef.current || scaleHeight(52);
        const viewportH =
          scrollViewHeightRef.current > 0
            ? scrollViewHeightRef.current
            : Math.max(0, height - insets.top - scaleHeight(56));
        const usableViewportH = Math.max(0, viewportH - insets.bottom);

        if (buttonY > 0 && usableViewportH > 0) {
          const buttonCenterY = buttonY + buttonH / 2;
          const targetY = Math.max(0, buttonCenterY - usableViewportH / 2);
          scrollViewRef.current?.scrollTo({
            y: targetY,
            animated: true,
          });
        } else {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }
      });
    }, 90);
  };

  // On clicking any pack card: select and automatically slide down so proceed button sits in middle
  const handleSelectPlan = (plan: WalletPlan) => {
    setSelectedPlanId(plan.planId);
    setCustomAmountText('');
    scrollProceedToCenter();
  };

  const handleQuickChip = (addVal: number) => {
    const current = customAmountText ? parseInt(customAmountText, 10) || 0 : 0;
    const nextVal = current + addVal;
    setCustomAmountText(String(nextVal));
    setSelectedPlanId('');
    scrollProceedToCenter();
  };

  const handleProceedPay = async () => {
    if (rechargeAmount < minRecharge || rechargeAmount > maxRecharge) {
      setMinAmountModalVisible(true);
      return;
    }

    try {
      setIsProcessing(true);
      const planTitle = activePlan ? activePlan.title : `Custom Pack ₹${rechargeAmount}`;

      const initRes = await initiatePaymentApi({
        purpose: 'wallet_recharge',
        userId,
        paymentMode: 'cashfree_gateway',
        planId: activePlan?.planId || '',
        amount: rechargeAmount,
        planTitle,
        customerName: user?.fullName || 'Devotee',
        customerPhone: user?.mobileNumber || '9999999999',
        customerEmail: user?.email || undefined,
      });

      if (!initRes?.success || !initRes?.data) {
        setErrorModalMessage(initRes?.message || 'Unable to initiate Cashfree payment. Please try again.');
        return;
      }

      const initData = initRes.data;
      if (initData.requiresGatewayCheckout && initData.paymentOrderId) {
        setGatewaySession({
          visible: true,
          paymentOrderId: initData.paymentOrderId,
          checkoutUrl: initData.checkoutUrl,
          environment: initData.environment || 'sandbox',
          gatewayAmount: initData.gatewayAmount || rechargeAmount,
          creditedAmount: rechargeAmount + (initData.bonusAmount ?? bonusAmount),
          rechargeAmount,
          bonusAmount: initData.bonusAmount ?? bonusAmount,
        });
        return;
      }

      // Immediate fulfillment edge case
      if (initData.status === 'PAID' || initData.fulfilled) {
        await refreshBalance().catch(() => {});
        const newBal = initData.newWalletBalance ?? balance + totalCredit;
        setSuccessModalData({
          credited: rechargeAmount + (initData.bonusAmount ?? bonusAmount),
          recharge: rechargeAmount,
          bonus: initData.bonusAmount ?? bonusAmount,
          newBalance: newBal,
          gatewayRef: initData.cfOrderId || initData.paymentOrderId,
        });
      }
    } catch (err: any) {
      setErrorModalMessage(err?.message || 'Network error while connecting to payment gateway.');
    } finally {
      setIsProcessing(false);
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

        <HeaderWalletBadge balance={balance} />
      </View>

      <ScrollView
        ref={scrollViewRef}
        onLayout={(e) => {
          scrollViewHeightRef.current = e.nativeEvent.layout.height;
          updateCenteringBottomPadding();
        }}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          {
            width: '100%',
            maxWidth: width,
            alignSelf: 'center',
            paddingHorizontal: scaleWidth(16),
            paddingBottom: Math.max(
              Math.max(insets.bottom, 20) + scaleHeight(36),
              centeringBottomPadding
            ),
          },
        ]}
      >
        {/* Screen Title */}
        <View style={[styles.titleSection, { marginTop: scaleHeight(8), marginBottom: scaleHeight(16) }]}>
          <Text style={[styles.mainTitle, { fontSize: scaleFont(24) }]}>
            {strings.rechargeTitle}
          </Text>
          <Text style={[styles.subtitle, { fontSize: scaleFont(13), marginTop: scaleHeight(4) }]}>
            {strings.rechargeSubtitle}
          </Text>
        </View>

        {isLoading && !isProcessing ? (
          <RechargeSkeleton />
        ) : (
          <>
        {/* Current Balance Card */}
        <View
          style={[
            styles.balanceCard,
            {
              padding: scaleWidth(18),
              borderRadius: scaleWidth(16),
              marginBottom: scaleHeight(20),
            },
          ]}
        >
          <View style={styles.balanceHeader}>
            <View style={styles.balanceTagRow}>
              <View style={[styles.purseIconCircle, { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) }]}>
                <Ionicons name="wallet-outline" size={scaleFont(20)} color="#FFFFFF" />
              </View>
              <View style={{ marginLeft: scaleWidth(10) }}>
                <Text style={[styles.walletTitle, { fontSize: scaleFont(12) }]}>
                  {strings.rudhviWallet}
                </Text>
                <Text style={[styles.balanceSubtext, { fontSize: scaleFont(11) }]}>
                  {strings.currentBalance}
                </Text>
              </View>
            </View>
          </View>

          <View style={[styles.balanceMidRow, { marginTop: scaleHeight(14) }]}>
            <View style={styles.balanceAmountRow}>
              <Text style={[styles.currencySymbol, { fontSize: scaleFont(26) }]}>₹</Text>
              <Text style={[styles.balanceValue, { fontSize: scaleFont(36), marginLeft: scaleWidth(4) }]}>
                {balance}
              </Text>
            </View>

            {/* Refined Translucent/Amber Gold 100% Secured Badge (Positioned Lower in Hero Section) */}
            <View
              style={[
                styles.divineSecureBadge,
                {
                  paddingHorizontal: scaleWidth(9),
                  paddingVertical: scaleHeight(4.5),
                  borderRadius: scaleWidth(12),
                  marginBottom: scaleHeight(4),
                },
              ]}
            >
              <Ionicons name="shield-checkmark" size={scaleFont(12)} color="#FFD700" />
              <Text style={[styles.divineSecureText, { fontSize: scaleFont(10.5), marginLeft: scaleWidth(4) }]}>
                {strings.secured100 || '100% Secured'}
              </Text>
            </View>
          </View>

          <View style={[styles.balanceFooterNotice, { marginTop: scaleHeight(12) }]}>
            <Ionicons name="sparkles" size={scaleFont(13)} color={colors.gold} />
            <Text style={[styles.balanceFooterText, { fontSize: scaleFont(11), marginLeft: scaleWidth(6) }]}>
              Usable for Verified Astrologers, AI Chat & Temple Sevas
            </Text>
          </View>
        </View>

        {/* Section: Popular Plans */}
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFont(16) }]}>
            {strings.popularPlans}
          </Text>
        </View>

        <View style={[styles.plansGrid, { marginTop: scaleHeight(10) }]}>
          {plans.map((plan) => {
            const isSelected = selectedPlanId === plan.planId && !customAmountText;
            return (
              <TouchableOpacity
                key={plan.planId}
                activeOpacity={0.85}
                onPress={() => handleSelectPlan(plan)}
                style={[
                  styles.planCard,
                  {
                    width: (width - scaleWidth(42)) / 2,
                    padding: scaleWidth(14),
                    borderRadius: scaleWidth(14),
                    marginBottom: scaleHeight(12),
                  },
                  isSelected && styles.planCardSelected,
                ]}
              >
                {/* Popular / Best Value Tag */}
                {plan.popularTag ? (
                  <View
                    style={[
                      styles.planBadge,
                      {
                        backgroundColor: plan.badgeColor || colors.gold,
                        paddingHorizontal: scaleWidth(8),
                        paddingVertical: scaleHeight(2),
                        borderRadius: scaleWidth(6),
                      },
                    ]}
                  >
                    <Text style={[styles.planBadgeText, { fontSize: scaleFont(9.5) }]}>
                      {plan.popularTag}
                    </Text>
                  </View>
                ) : (
                  <View style={{ height: scaleHeight(18) }} />
                )}

                <Text style={[styles.planAmount, { fontSize: scaleFont(22), marginTop: scaleHeight(4) }]}>
                  ₹{plan.amount}
                </Text>

                {plan.bonusAmount > 0 ? (
                  <View style={[styles.bonusPill, { marginTop: scaleHeight(6), paddingHorizontal: scaleWidth(6), paddingVertical: scaleHeight(2) }]}>
                    <Ionicons name="gift-outline" size={scaleFont(11)} color="#2E7D32" />
                    <Text style={[styles.bonusPillText, { fontSize: scaleFont(11), marginLeft: scaleWidth(3) }]}>
                      +₹{plan.bonusAmount} Extra
                    </Text>
                  </View>
                ) : (
                  <Text style={[styles.planSubtitle, { fontSize: scaleFont(11), marginTop: scaleHeight(6) }]}>
                    {plan.subtitle}
                  </Text>
                )}

                <View style={[styles.planTotalRow, { marginTop: scaleHeight(8) }]}>
                  <Text style={[styles.planTotalLabel, { fontSize: scaleFont(10.5) }]}>
                    Credit:
                  </Text>
                  <Text style={[styles.planTotalValue, { fontSize: scaleFont(12.5), marginLeft: scaleWidth(4) }]}>
                    ₹{plan.totalCredit}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Section: Custom Amount */}
        <View style={[styles.customSection, { marginTop: scaleHeight(10), padding: scaleWidth(16), borderRadius: scaleWidth(14) }]}>
          <Text style={[styles.sectionTitle, { fontSize: scaleFont(15) }]}>
            {strings.customAmount}
          </Text>

          <View style={[styles.customInputRow, { marginTop: scaleHeight(10) }]}>
            <View style={[styles.inputPrefix, { width: scaleWidth(44), height: scaleHeight(46) }]}>
              <Text style={[styles.inputPrefixText, { fontSize: scaleFont(18) }]}>₹</Text>
            </View>
            <TextInput
              style={[
                styles.customTextInput,
                {
                  height: scaleHeight(46),
                  fontSize: scaleFont(16),
                  paddingHorizontal: scaleWidth(12),
                },
              ]}
              placeholder={strings.enterAmount}
              placeholderTextColor="#9E9E9E"
              keyboardType="number-pad"
              value={customAmountText}
              onChangeText={(txt) => {
                const cleaned = txt.replace(/[^0-9]/g, '');
                setCustomAmountText(cleaned);
                if (cleaned) setSelectedPlanId('');
              }}
            />
          </View>

          {/* Quick chips */}
          <View style={[styles.quickChipsRow, { marginTop: scaleHeight(10) }]}>
            {[100, 500, 1000, 2000].map((chip) => (
              <TouchableOpacity
                key={chip}
                activeOpacity={0.75}
                onPress={() => handleQuickChip(chip)}
                style={[
                  styles.chipButton,
                  {
                    paddingHorizontal: scaleWidth(10),
                    paddingVertical: scaleHeight(6),
                    borderRadius: scaleWidth(20),
                  },
                ]}
              >
                <Text style={[styles.chipText, { fontSize: scaleFont(11.5) }]}>
                  +₹{chip}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Breakdown Card */}
        <View
          style={[
            styles.breakdownCard,
            {
              marginTop: scaleHeight(16),
              padding: scaleWidth(16),
              borderRadius: scaleWidth(14),
            },
          ]}
        >
          <View style={styles.breakdownRow}>
            <Text style={[styles.breakdownLabel, { fontSize: scaleFont(13) }]}>
              Recharge Base Amount
            </Text>
            <Text style={[styles.breakdownVal, { fontSize: scaleFont(13) }]}>
              ₹{rechargeAmount}
            </Text>
          </View>

          {bonusAmount > 0 && (
            <View style={[styles.breakdownRow, { marginTop: scaleHeight(8) }]}>
              <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                <Ionicons name="sparkles" size={scaleFont(12)} color="#2E7D32" />
                <Text style={[styles.breakdownBonusLabel, { fontSize: scaleFont(13), marginLeft: scaleWidth(4) }]}>
                  Complimentary Divine Bonus
                </Text>
              </View>
              <Text style={[styles.breakdownBonusVal, { fontSize: scaleFont(13) }]}>
                +₹{bonusAmount}
              </Text>
            </View>
          )}

          <View style={[styles.divider, { marginVertical: scaleHeight(10) }]} />

          <View style={styles.breakdownRow}>
            <Text style={[styles.totalCreditLabel, { fontSize: scaleFont(15) }]}>
              {strings.totalCredit}
            </Text>
            <Text style={[styles.totalCreditVal, { fontSize: scaleFont(18) }]}>
              ₹{totalCredit}
            </Text>
          </View>
        </View>

        {/* Primary Proceed CTA Button (Auto-scrolled to middle on pack selection) */}
        <View
          onLayout={(e) => {
            proceedButtonYRef.current = e.nativeEvent.layout.y;
            proceedButtonHeightRef.current = e.nativeEvent.layout.height;
            updateCenteringBottomPadding();
          }}
          style={{ marginTop: scaleHeight(16) }}
        >
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={isProcessing || rechargeAmount < minRecharge || rechargeAmount > maxRecharge}
            onPress={handleProceedPay}
            style={[
              styles.proceedButton,
              {
                minHeight: scaleHeight(52),
                paddingHorizontal: scaleWidth(14),
                paddingVertical: scaleHeight(10),
                borderRadius: scaleWidth(14),
              },
              (isProcessing || rechargeAmount < minRecharge || rechargeAmount > maxRecharge) && styles.proceedButtonDisabled,
            ]}
          >
            {isProcessing ? (
              <ActivityIndicator size="small" color="#FFFFFF" />
            ) : (
              <View style={styles.proceedButtonContent}>
                <Ionicons name="lock-closed" size={scaleFont(16)} color="#FFFFFF" />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.78}
                  style={[styles.proceedButtonText, { fontSize: scaleFont(16), marginLeft: scaleWidth(8) }]}
                >
                  {strings.proceedToPay} • ₹{rechargeAmount}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        </View>

        <View
          onLayout={(e) => {
            belowProceedHeightRef.current = e.nativeEvent.layout.height;
            belowProceedMeasuredRef.current = true;
            updateCenteringBottomPadding();
          }}
        >
        {/* Trust Badges */}
        <View style={[styles.trustSection, { marginTop: scaleHeight(14) }]}>
          <View style={styles.trustItem}>
            <Ionicons name="shield-checkmark-outline" size={scaleFont(14)} color="#2E7D32" />
            <Text style={[styles.trustText, { fontSize: scaleFont(11), marginLeft: scaleWidth(4) }]}>
              256-Bit SSL Secured
            </Text>
          </View>
          <View style={[styles.trustItem, { marginLeft: scaleWidth(16) }]}>
            <Ionicons name="flash-outline" size={scaleFont(14)} color={colors.gold} />
            <Text style={[styles.trustText, { fontSize: scaleFont(11), marginLeft: scaleWidth(4) }]}>
              Instant Wallet Activation
            </Text>
          </View>
        </View>

        {/* Recent Transactions Section */}
        <View style={[styles.historySection, { marginTop: scaleHeight(26) }]}>
          <View style={styles.historySectionHeader}>
            <Text style={[styles.sectionTitle, { fontSize: scaleFont(15) }]}>
              {strings.recentTransactions}
            </Text>
            <TouchableOpacity
              onPress={onNavigateTransactions}
              disabled={!onNavigateTransactions}
              activeOpacity={0.7}
            >
              <Text style={[styles.historyCount, { fontSize: scaleFont(12), color: colors.primary, fontWeight: '700' }]}>
                {transactions.length} Records {onNavigateTransactions ? '• View All →' : ''}
              </Text>
            </TouchableOpacity>
          </View>

          {transactions.length === 0 ? (
            <View style={[styles.emptyHistory, { padding: scaleHeight(24) }]}>
              <Ionicons name="receipt-outline" size={scaleFont(32)} color="#BDBDBD" />
              <Text style={[styles.emptyHistoryText, { fontSize: scaleFont(13), marginTop: scaleHeight(8) }]}>
                {strings.noTransactions}
              </Text>
            </View>
          ) : (
            <View style={[styles.transactionsList, { marginTop: scaleHeight(10) }]}>
              {transactions.slice(0, 10).map((tx, idx) => {
                const isCredit = tx.type === 'credit';
                return (
                  <View
                    key={tx.transactionId || `tx_${idx}`}
                    style={[
                      styles.transactionItem,
                      {
                        padding: scaleWidth(12),
                        borderRadius: scaleWidth(10),
                        marginBottom: scaleHeight(8),
                      },
                    ]}
                  >
                    <View style={styles.txLeft}>
                      <View
                        style={[
                          styles.txIconBox,
                          {
                            width: scaleWidth(36),
                            height: scaleWidth(36),
                            borderRadius: scaleWidth(18),
                            backgroundColor: isCredit ? '#E8F5E9' : '#FFEBEE',
                          },
                        ]}
                      >
                        <Ionicons
                          name={isCredit ? 'arrow-down' : 'arrow-up'}
                          size={scaleFont(16)}
                          color={isCredit ? '#2E7D32' : '#C62828'}
                        />
                      </View>
                      <View style={{ marginLeft: scaleWidth(10), flex: 1 }}>
                        <Text style={[styles.txTitle, { fontSize: scaleFont(13) }]} numberOfLines={1}>
                          {tx.title || (isCredit ? 'Wallet Credit' : 'Consultation Charge')}
                        </Text>
                        <Text style={[styles.txDesc, { fontSize: scaleFont(11), marginTop: scaleHeight(2) }]} numberOfLines={1}>
                          {tx.description || tx.category}
                        </Text>
                        <Text style={[styles.txTime, { fontSize: scaleFont(10), marginTop: scaleHeight(2) }]}>
                          {tx.createdAt ? new Date(tx.createdAt).toLocaleDateString() : 'Recent'}
                        </Text>
                      </View>
                    </View>

                    <View style={styles.txRight}>
                      <Text
                        style={[
                          styles.txAmount,
                          {
                            fontSize: scaleFont(14),
                            color: isCredit ? '#2E7D32' : '#C62828',
                          },
                        ]}
                      >
                        {isCredit ? `+₹${tx.amount}` : `-₹${tx.amount}`}
                      </Text>
                      <Text style={[styles.txStatus, { fontSize: scaleFont(10), marginTop: scaleHeight(2) }]}>
                        {tx.status || 'Success'}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          )}
        </View>
        </View>
          </>
        )}
      </ScrollView>

      {/* Minimum Recharge Alert Modal (Branded, No OS popup) */}
      <DivineConfirmModal
        visible={minAmountModalVisible}
        onClose={() => setMinAmountModalVisible(false)}
        title={strings.minRechargeAlertTitle || 'Minimum Recharge'}
        message={strings.minRechargeAlertMsg || 'Please select or enter at least ₹50 to recharge your Rudhvi Wallet.'}
        iconName="alert-circle-outline"
        iconColor="#D99426"
        iconBg="#FFF8E7"
        confirmText={strings.gotIt || 'Got It'}
        singleButton={true}
        badgeText="RUDHVI WALLET"
      />

      {/* Successful Recharge Modal (Branded, No OS popup) */}
      <DivineConfirmModal
        visible={!!successModalData}
        onClose={() => setSuccessModalData(null)}
        title={strings.rechargeSuccess || 'Recharge Successful! ✨'}
        message={`₹${successModalData?.credited || 0} ${strings.rechargeSuccessMsg || 'has been added to your Rudhvi Wallet'}.`}
        iconName="checkmark-circle-outline"
        iconColor="#2E7D32"
        iconBg="#E8F5E9"
        confirmText={strings.done || 'Done'}
        singleButton={true}
        badgeText="DIVINE BLESSINGS"
        extraContent={
          <View
            style={[
              styles.successModalCard,
              {
                padding: scaleWidth(12),
                borderRadius: scaleWidth(10),
                marginTop: scaleHeight(10),
              },
            ]}
          >
            <View style={styles.successModalRow}>
              <Text style={[styles.successModalLabel, { fontSize: scaleFont(12) }]}>Recharge Pack:</Text>
              <Text style={[styles.successModalVal, { fontSize: scaleFont(12) }]}>₹{successModalData?.recharge}</Text>
            </View>
            {(successModalData?.bonus ?? 0) > 0 && (
              <View style={[styles.successModalRow, { marginTop: scaleHeight(4) }]}>
                <Text style={[styles.successModalBonusLabel, { fontSize: scaleFont(12) }]}>Complimentary Bonus:</Text>
                <Text style={[styles.successModalBonusVal, { fontSize: scaleFont(12) }]}>+₹{successModalData?.bonus}</Text>
              </View>
            )}
            <View style={[styles.successModalDivider, { marginVertical: scaleHeight(6) }]} />
            <View style={styles.successModalRow}>
              <Text style={[styles.successModalNewBalLabel, { fontSize: scaleFont(13) }]}>New Wallet Balance:</Text>
              <Text style={[styles.successModalNewBalVal, { fontSize: scaleFont(14) }]}>₹{successModalData?.newBalance}</Text>
            </View>
            {successModalData?.gatewayRef ? (
              <Text style={{ fontSize: scaleFont(11), color: '#64748B', marginTop: scaleHeight(6) }}>
                {pt.gatewayRefLabel}: {successModalData.gatewayRef}
              </Text>
            ) : null}
          </View>
        }
      />

      {/* Payment Error Modal */}
      <DivineConfirmModal
        visible={Boolean(errorModalMessage)}
        onClose={() => setErrorModalMessage('')}
        onConfirm={() => setErrorModalMessage('')}
        title={pt.cfFailedTitle}
        message={errorModalMessage}
        iconName="alert-circle-outline"
        iconColor="#C62828"
        iconBg="#FFEBEE"
        confirmText={pt.cfCloseModal}
        singleButton
      />

      {/* Cashfree Hosted Checkout Modal */}
      <CashfreeCheckoutModal
        visible={gatewaySession.visible}
        paymentOrderId={gatewaySession.paymentOrderId}
        checkoutUrl={gatewaySession.checkoutUrl}
        environment={gatewaySession.environment}
        totalAmount={gatewaySession.rechargeAmount}
        gatewayAmount={gatewaySession.gatewayAmount}
        currentLanguage={currentLanguage}
        onSuccess={async (verifyData) => {
          setGatewaySession((prev) => ({ ...prev, visible: false }));
          await refreshBalance().catch(() => {});
          const finalBalance = verifyData?.newWalletBalance ?? verifyData?.fulfillment?.newWalletBalance ?? balance + gatewaySession.creditedAmount;
          const notifTitle = strings.rechargeSuccess || 'Wallet Recharged Successfully! ✨';
          const notifMessage = `₹${gatewaySession.creditedAmount} ${strings.rechargeSuccessMsg || 'has been added to your Rudhvi Wallet'}. ${strings.currentBalance || 'Current Balance'}: ₹${finalBalance}.`;
          addNotification(
            {
              title: notifTitle,
              message: notifMessage,
              type: 'recharge',
              actionRoute: 'recharge',
              iconName: 'wallet-outline',
              iconColor: '#2E7D32',
            },
            { skipRemoteCreate: true }
          ).catch(() => {});
          setSuccessModalData({
            credited: gatewaySession.creditedAmount,
            recharge: gatewaySession.rechargeAmount,
            bonus: gatewaySession.bonusAmount,
            newBalance: finalBalance,
            gatewayRef: verifyData?.cfPaymentId || verifyData?.paymentOrderId,
          });
        }}
        onCancelOrClose={(reason) => {
          setGatewaySession((prev) => ({ ...prev, visible: false }));
          if (reason && reason !== 'Cancelled') {
            setErrorModalMessage(reason);
          }
        }}
        onRetry={() => {
          setGatewaySession((prev) => ({ ...prev, visible: false }));
          handleProceedPay();
        }}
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
  scrollContent: {
    paddingTop: 8,
  },
  titleSection: {},
  mainTitle: {
    fontFamily: typography.serifBold,
    color: colors.textDark,
  },
  subtitle: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
  },
  balanceCard: {
    backgroundColor: '#9E1B22',
    shadowColor: '#9E1B22',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 5,
  },
  balanceHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  balanceTagRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceMidRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  purseIconCircle: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  walletTitle: {
    fontFamily: typography.sansBold,
    color: '#FFE4E6',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  balanceSubtext: {
    fontFamily: typography.sansRegular,
    color: 'rgba(255, 255, 255, 0.85)',
  },
  divineSecureBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    borderWidth: 1,
    borderColor: 'rgba(255, 215, 0, 0.45)',
  },
  divineSecureText: {
    fontFamily: typography.sansBold,
    color: '#FEF3C7',
    letterSpacing: 0.3,
  },
  balanceAmountRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  currencySymbol: {
    fontFamily: typography.sansBold,
    color: '#D99426',
  },
  balanceValue: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  balanceFooterNotice: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(0, 0, 0, 0.15)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  balanceFooterText: {
    fontFamily: typography.sansMedium,
    color: '#FFF8E7',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
  },
  plansGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  planCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1.5,
    borderColor: '#ECECEC',
    alignItems: 'center',
    position: 'relative',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  planCardSelected: {
    borderColor: colors.primary,
    backgroundColor: '#FFFBFB',
    borderWidth: 2,
  },
  planBadge: {
    alignSelf: 'center',
  },
  planBadgeText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },
  planAmount: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.textDark,
  },
  bonusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#E8F5E9',
    borderRadius: 10,
  },
  bonusPillText: {
    fontFamily: typography.sansBold,
    color: '#2E7D32',
  },
  planSubtitle: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
    textAlign: 'center',
  },
  planTotalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
  },
  planTotalLabel: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
  },
  planTotalValue: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  customSection: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#ECECEC',
  },
  customInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  inputPrefix: {
    backgroundColor: '#F3F4F6',
    borderTopLeftRadius: 10,
    borderBottomLeftRadius: 10,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
  },
  inputPrefixText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  customTextInput: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopRightRadius: 10,
    borderBottomRightRadius: 10,
    borderWidth: 1,
    borderLeftWidth: 0,
    borderColor: '#E5E7EB',
    fontFamily: typography.sansMedium,
    color: colors.textDark,
  },
  quickChipsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  chipButton: {
    backgroundColor: '#FFF5F5',
    borderWidth: 1,
    borderColor: '#FED7D7',
  },
  chipText: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  breakdownCard: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFEFEF',
  },
  breakdownRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownLabel: {
    fontFamily: typography.sansRegular,
    color: colors.textMedium,
  },
  breakdownVal: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
  },
  breakdownBonusLabel: {
    fontFamily: typography.sansMedium,
    color: '#2E7D32',
  },
  breakdownBonusVal: {
    fontFamily: typography.sansBold,
    color: '#2E7D32',
  },
  divider: {
    height: 1,
    backgroundColor: '#F0F0F0',
  },
  totalCreditLabel: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
  },
  totalCreditVal: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.primary,
  },
  proceedButton: {
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 4,
  },
  proceedButtonDisabled: {
    backgroundColor: '#D1D5DB',
    shadowOpacity: 0,
    elevation: 0,
  },
  proceedButtonContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    maxWidth: '100%',
  },
  proceedButtonText: {
    fontFamily: typography.sansBold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
    flexShrink: 1,
    textAlign: 'center',
  },
  trustSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  trustItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  trustText: {
    fontFamily: typography.sansMedium,
    color: colors.textMuted,
  },
  historySection: {},
  historySectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyCount: {
    fontFamily: typography.sansMedium,
    color: colors.textMuted,
  },
  emptyHistory: {
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#F0F0F0',
    marginTop: 10,
  },
  emptyHistoryText: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
  },
  transactionsList: {},
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#ECECEC',
  },
  txLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  txIconBox: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  txTitle: {
    fontFamily: typography.sansBold,
    color: colors.textDark,
  },
  txDesc: {
    fontFamily: typography.sansRegular,
    color: colors.textMuted,
  },
  txTime: {
    fontFamily: typography.sansRegular,
    color: '#9E9E9E',
  },
  txRight: {
    alignItems: 'flex-end',
    marginLeft: 8,
  },
  txAmount: {
    fontFamily: typography.sansBold,
  },
  txStatus: {
    fontFamily: typography.sansMedium,
    color: '#757575',
    textTransform: 'capitalize',
  },
  successModalCard: {
    backgroundColor: '#F9FAFB',
    borderWidth: 1,
    borderColor: '#E5E7EB',
    width: '100%',
  },
  successModalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  successModalLabel: {
    fontFamily: typography.sansRegular,
    color: '#6B7280',
  },
  successModalVal: {
    fontFamily: typography.sansBold,
    color: '#111827',
  },
  successModalBonusLabel: {
    fontFamily: typography.sansMedium,
    color: '#2E7D32',
  },
  successModalBonusVal: {
    fontFamily: typography.sansBold,
    color: '#2E7D32',
  },
  successModalDivider: {
    height: 1,
    backgroundColor: '#E5E7EB',
  },
  successModalNewBalLabel: {
    fontFamily: typography.sansBold,
    color: colors.primary,
  },
  successModalNewBalVal: {
    fontFamily: typography.sansBold,
    fontVariant: ['tabular-nums'],
    color: colors.primary,
  },
});
