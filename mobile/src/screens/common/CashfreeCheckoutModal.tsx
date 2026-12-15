import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  DeviceEventEmitter,
  Linking,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useResponsive } from '../../theme/useResponsive';
import { useWallet } from '../../context/WalletContext';
import { cancelPaymentApi, verifyPaymentApi } from '../../api/apiClient';
import { getPaymentTranslation } from '../../i18n/paymentTranslations';

interface CashfreeCheckoutModalProps {
  visible: boolean;
  paymentOrderId: string | null;
  checkoutUrl?: string | null;
  environment?: 'sandbox' | 'production';
  totalAmount: number;
  walletUsedAmount?: number;
  gatewayAmount: number;
  currentLanguage?: string;
  onSuccess: (verifyData: any) => void;
  onCancelOrClose: (reason?: string) => void;
  onRetry?: () => void;
}

type ModalStatus = 'waiting' | 'verifying' | 'paid' | 'failed' | 'cancelled' | 'pending';

function getAppCallbackDeepLinkBase(): string {
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const Constants = require('expo-constants')?.default || require('expo-constants');
    const isExpoGo =
      Constants?.appOwnership === 'expo' || Constants?.executionEnvironment === 'storeClient';
    if (isExpoGo) {
      const rawLinkingUri = String(Constants?.linkingUri || '').trim();
      if (/^exps?:\/\//i.test(rawLinkingUri)) {
        const cleaned = rawLinkingUri.replace(/\/+$/, '');
        return cleaned.endsWith('/--')
          ? `${cleaned}/payment/callback`
          : `${cleaned}/--/payment/callback`;
      }
      const hostUri = String(
        Constants?.expoConfig?.hostUri || Constants?.expoGoConfig?.debuggerHost || ''
      ).trim();
      if (hostUri) {
        return `exp://${hostUri.replace(/\/+$/, '')}/--/payment/callback`;
      }
    }
  } catch {}
  return 'rudhvi://payment/callback';
}

export const CashfreeCheckoutModal: React.FC<CashfreeCheckoutModalProps> = ({
  visible,
  paymentOrderId,
  checkoutUrl,
  environment = 'sandbox',
  totalAmount,
  walletUsedAmount = 0,
  gatewayAmount,
  currentLanguage = 'English',
  onSuccess,
  onCancelOrClose,
  onRetry,
}) => {
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const { refreshBalance } = useWallet();
  const pt = useMemo(() => getPaymentTranslation(currentLanguage), [currentLanguage]);

  const [status, setStatus] = useState<ModalStatus>('waiting');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [verifiedData, setVerifiedData] = useState<any>(null);
  const [isChecking, setIsChecking] = useState(false);

  const openedOrderRef = useRef<string | null>(null);
  const isCheckingRef = useRef(false);
  const pendingExplicitCheckRef = useRef(false);
  const completedRef = useRef(false);
  const hasNotifiedSuccessRef = useRef(false);
  const autoContinueOnPaidRef = useRef(false);
  const verifiedDataRef = useRef<any>(null);
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;

  const effectiveCheckoutUrl = useMemo(() => {
    if (!checkoutUrl) return null;
    const base = getAppCallbackDeepLinkBase();
    const sep = checkoutUrl.includes('?') ? '&' : '?';
    return `${checkoutUrl}${sep}app_return_url=${encodeURIComponent(base)}`;
  }, [checkoutUrl]);

  const handleContinueSuccess = useCallback(
    (dataOverride?: any) => {
      if (hasNotifiedSuccessRef.current) return;
      hasNotifiedSuccessRef.current = true;
      onSuccessRef.current(
        dataOverride || verifiedDataRef.current || { paymentOrderId, status: 'PAID' }
      );
    },
    [paymentOrderId]
  );

  const checkPaymentNow = useCallback(
    async (explicit = false, allowRetry = true) => {
      if (!paymentOrderId || completedRef.current) return;
      if (isCheckingRef.current) {
        if (explicit) {
          pendingExplicitCheckRef.current = true;
          setIsChecking(true);
        }
        return;
      }

      isCheckingRef.current = true;
      let scheduledRetry = false;
      if (explicit) {
        setIsChecking(true);
        setStatus('verifying');
      }

      try {
        const res = await verifyPaymentApi(paymentOrderId);
        const data = res?.data;
        if (data?.status === 'PAID' || data?.fulfilled) {
          completedRef.current = true;
          pendingExplicitCheckRef.current = false;
          verifiedDataRef.current = data;
          setVerifiedData(data);
          setStatus('paid');
          setErrorMsg('');
          await refreshBalance().catch(() => {});
          if (autoContinueOnPaidRef.current) {
            setTimeout(() => handleContinueSuccess(data), 120);
          }
          return;
        }

        if (
          data?.status === 'FAILED' ||
          data?.status === 'EXPIRED' ||
          data?.status === 'USER_DROPPED'
        ) {
          completedRef.current = true;
          pendingExplicitCheckRef.current = false;
          autoContinueOnPaidRef.current = false;
          verifiedDataRef.current = data;
          setVerifiedData(data);
          setStatus('failed');
          setErrorMsg(data?.failureReason || res?.message || pt.cfFailedTitle);
          await refreshBalance().catch(() => {});
          return;
        }

        if (data?.status === 'CANCELLED') {
          completedRef.current = true;
          pendingExplicitCheckRef.current = false;
          autoContinueOnPaidRef.current = false;
          setStatus('cancelled');
          setErrorMsg(data?.failureReason || pt.cfCancelledTitle);
          await refreshBalance().catch(() => {});
          return;
        }

        if (explicit) {
          setStatus('pending');
        }
      } catch (err: any) {
        if (explicit && allowRetry) {
          scheduledRetry = true;
          setTimeout(() => {
            isCheckingRef.current = false;
            checkPaymentNow(true, false);
          }, 600);
          return;
        }
        if (explicit) {
          setStatus('pending');
          setErrorMsg(err?.message || '');
        }
      } finally {
        if (!scheduledRetry) {
          isCheckingRef.current = false;
          if (pendingExplicitCheckRef.current && !completedRef.current) {
            pendingExplicitCheckRef.current = false;
            checkPaymentNow(true, true);
          } else {
            setIsChecking(false);
          }
        }
      }
    },
    [handleContinueSuccess, paymentOrderId, pt.cfCancelledTitle, pt.cfFailedTitle, refreshBalance]
  );

  // Reset state whenever a new order opens & launch hosted Cashfree checkout
  useEffect(() => {
    if (!visible || !paymentOrderId) {
      openedOrderRef.current = null;
      completedRef.current = false;
      pendingExplicitCheckRef.current = false;
      hasNotifiedSuccessRef.current = false;
      autoContinueOnPaidRef.current = false;
      verifiedDataRef.current = null;
      setStatus('waiting');
      setErrorMsg('');
      setVerifiedData(null);
      return;
    }

    completedRef.current = false;
    pendingExplicitCheckRef.current = false;
    hasNotifiedSuccessRef.current = false;
    autoContinueOnPaidRef.current = false;
    verifiedDataRef.current = null;
    setStatus('waiting');
    setErrorMsg('');
    setVerifiedData(null);

    if (effectiveCheckoutUrl && openedOrderRef.current !== paymentOrderId) {
      openedOrderRef.current = paymentOrderId;
      Linking.openURL(effectiveCheckoutUrl).catch(() => {});
    }
  }, [visible, paymentOrderId, effectiveCheckoutUrl]);

  // Listen for app return, deep link callback, SSE push & periodic background polling
  useEffect(() => {
    if (!visible || !paymentOrderId) return;

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && !completedRef.current) {
        checkPaymentNow(true);
      }
    });

    const eventSub = DeviceEventEmitter.addListener('RUDHVI_PAYMENT_CALLBACK', (payload: any) => {
      if (!payload?.paymentOrderId || payload.paymentOrderId === paymentOrderId) {
        if (payload?.source === 'deep_link') {
          autoContinueOnPaidRef.current = true;
        }
        if (
          completedRef.current &&
          (verifiedDataRef.current?.status === 'PAID' || verifiedDataRef.current?.fulfilled)
        ) {
          if (autoContinueOnPaidRef.current) {
            setTimeout(() => handleContinueSuccess(verifiedDataRef.current), 120);
          }
          return;
        }
        checkPaymentNow(true);
      }
    });

    const interval = setInterval(() => {
      if (!completedRef.current) {
        checkPaymentNow(false);
      }
    }, 2800);

    return () => {
      appStateSub.remove();
      eventSub.remove();
      clearInterval(interval);
    };
  }, [visible, paymentOrderId, checkPaymentNow, handleContinueSuccess]);

  const handleOpenGateway = () => {
    if (!effectiveCheckoutUrl) return;
    Linking.openURL(effectiveCheckoutUrl).catch(() => {});
  };

  const handleCancelOrder = async () => {
    if (!paymentOrderId) {
      onCancelOrClose('Cancelled');
      return;
    }
    setIsChecking(true);
    try {
      await cancelPaymentApi(paymentOrderId, 'Cancelled by user in app');
      await refreshBalance().catch(() => {});
    } catch {}
    completedRef.current = true;
    setIsChecking(false);
    onCancelOrClose('Cancelled');
  };

  const isTerminalFail = status === 'failed' || status === 'cancelled';

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={() => {
      if (status === 'paid') handleContinueSuccess();
      else if (isTerminalFail) onCancelOrClose(errorMsg);
    }}>
      <View style={styles.backdrop}>
        <View
          style={[
            styles.card,
            {
              padding: scaleWidth(20),
              borderRadius: scaleWidth(20),
              width: '90%',
              maxWidth: 420,
            },
          ]}
        >
          {/* Header */}
          <View style={styles.headerRow}>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}>
              <View style={[styles.iconBadge, { width: scaleWidth(34), height: scaleWidth(34) }]}>
                <Ionicons
                  name={
                    status === 'paid'
                      ? 'checkmark-circle'
                      : isTerminalFail
                      ? 'close-circle'
                      : 'shield-checkmark'
                  }
                  size={scaleFont(20)}
                  color={status === 'paid' ? '#2E7D32' : isTerminalFail ? '#C62828' : '#800000'}
                />
              </View>
              <Text
                style={[styles.title, { fontSize: scaleFont(16), marginLeft: scaleWidth(10) }]}
                numberOfLines={1}
              >
                {status === 'paid'
                  ? pt.cfSuccessTitle
                  : status === 'failed'
                  ? pt.cfFailedTitle
                  : status === 'cancelled'
                  ? pt.cfCancelledTitle
                  : status === 'pending'
                  ? pt.cfPendingTitle
                  : pt.cfModalTitle}
              </Text>
            </View>
            {environment === 'sandbox' && (
              <View style={styles.sandboxBadge}>
                <Text style={[styles.sandboxText, { fontSize: scaleFont(9.5) }]}>
                  {pt.sandboxModeBadge}
                </Text>
              </View>
            )}
          </View>

          {/* Amount Breakdown Box */}
          <View
            style={[
              styles.summaryBox,
              {
                marginTop: scaleHeight(14),
                padding: scaleWidth(14),
                borderRadius: scaleWidth(14),
              },
            ]}
          >
            <View style={styles.summaryRow}>
              <Text style={[styles.summaryLabel, { fontSize: scaleFont(12) }]}>
                {pt.cfOrderRef}
              </Text>
              <Text style={[styles.summaryRef, { fontSize: scaleFont(11.5) }]} numberOfLines={1}>
                {paymentOrderId || '—'}
              </Text>
            </View>

            {walletUsedAmount > 0 && (
              <View style={[styles.summaryRow, { marginTop: scaleHeight(6) }]}>
                <Text style={[styles.summaryLabel, { fontSize: scaleFont(12) }]}>
                  {pt.walletPortion}
                </Text>
                <Text style={[styles.summaryVal, { fontSize: scaleFont(12.5) }]}>
                  ₹{walletUsedAmount.toLocaleString('en-IN')}
                </Text>
              </View>
            )}

            <View style={[styles.summaryRow, { marginTop: scaleHeight(6) }]}>
              <Text style={[styles.summaryLabel, { fontSize: scaleFont(13), fontWeight: '700', color: '#2E1A1A' }]}>
                {pt.cfAmountToPay}
              </Text>
              <Text style={[styles.amountHighlight, { fontSize: scaleFont(18) }]}>
                ₹{(gatewayAmount || totalAmount).toLocaleString('en-IN')}
              </Text>
            </View>
          </View>

          {walletUsedAmount > 0 && status !== 'paid' && (
            <Text style={[styles.holdNote, { fontSize: scaleFont(11.5), marginTop: scaleHeight(8) }]}>
              {pt.cfWalletHoldNote}
            </Text>
          )}

          {/* Status Body */}
          <View style={{ alignItems: 'center', marginVertical: scaleHeight(18) }}>
            {(status === 'waiting' || status === 'verifying' || isChecking) && (
              <>
                <ActivityIndicator size="large" color="#9E1B22" />
                <Text
                  style={[
                    styles.statusText,
                    { fontSize: scaleFont(13), marginTop: scaleHeight(10) },
                  ]}
                >
                  {status === 'verifying' || isChecking
                    ? pt.cfVerifyingPayment
                    : pt.cfWaitingPayment}
                </Text>
              </>
            )}

            {status === 'pending' && !isChecking && (
              <Text style={[styles.statusText, { fontSize: scaleFont(13), color: '#B45309' }]}>
                {errorMsg || pt.cfWaitingPayment}
              </Text>
            )}

            {status === 'paid' && (
              <>
                <Ionicons name="checkmark-circle" size={scaleFont(48)} color="#2E7D32" />
                <Text
                  style={[
                    styles.statusText,
                    { fontSize: scaleFont(13.5), marginTop: scaleHeight(8), color: '#1B5E20' },
                  ]}
                >
                  {pt.cfSuccessMsg}
                </Text>
                {verifiedData?.cfPaymentId ? (
                  <Text style={[styles.refChip, { fontSize: scaleFont(11), marginTop: scaleHeight(6) }]}>
                    {pt.gatewayRefLabel}: {verifiedData.cfPaymentId}
                  </Text>
                ) : null}
              </>
            )}

            {isTerminalFail && (
              <>
                <Ionicons name="alert-circle" size={scaleFont(46)} color="#C62828" />
                <Text
                  style={[
                    styles.statusText,
                    { fontSize: scaleFont(13), marginTop: scaleHeight(8), color: '#B71C1C' },
                  ]}
                >
                  {errorMsg || pt.cfFailedTitle}
                </Text>
              </>
            )}
          </View>

          {/* Actions */}
          {status === 'paid' ? (
            <TouchableOpacity
              style={[styles.primaryBtn, { paddingVertical: scaleHeight(13), borderRadius: scaleWidth(12) }]}
              onPress={() => handleContinueSuccess()}
            >
              <Text style={[styles.primaryBtnText, { fontSize: scaleFont(14.5) }]}>
                {pt.cfDoneContinue}
              </Text>
            </TouchableOpacity>
          ) : isTerminalFail ? (
            <View style={{ gap: scaleHeight(8) }}>
              {onRetry && (
                <TouchableOpacity
                  style={[styles.primaryBtn, { paddingVertical: scaleHeight(13), borderRadius: scaleWidth(12) }]}
                  onPress={onRetry}
                >
                  <Text style={[styles.primaryBtnText, { fontSize: scaleFont(14.5) }]}>
                    {pt.cfRetryPayment}
                  </Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.secondaryBtn, { paddingVertical: scaleHeight(11), borderRadius: scaleWidth(12) }]}
                onPress={() => onCancelOrClose(errorMsg)}
              >
                <Text style={[styles.secondaryBtnText, { fontSize: scaleFont(13.5) }]}>
                  {pt.cfCloseModal}
                </Text>
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ gap: scaleHeight(8) }}>
              {checkoutUrl ? (
                <TouchableOpacity
                  style={[styles.primaryBtn, { paddingVertical: scaleHeight(13), borderRadius: scaleWidth(12) }]}
                  onPress={handleOpenGateway}
                >
                  <Text style={[styles.primaryBtnText, { fontSize: scaleFont(14) }]}>
                    {pt.cfOpenGatewayAgain}
                  </Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                style={[styles.verifyBtn, { paddingVertical: scaleHeight(11), borderRadius: scaleWidth(12) }]}
                onPress={() => checkPaymentNow(true)}
                disabled={isChecking}
              >
                <Text style={[styles.verifyBtnText, { fontSize: scaleFont(13.5) }]}>
                  {pt.cfVerifyStatusNow}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.secondaryBtn, { paddingVertical: scaleHeight(10), borderRadius: scaleWidth(12) }]}
                onPress={handleCancelOrder}
                disabled={isChecking}
              >
                <Text style={[styles.secondaryBtnText, { fontSize: scaleFont(13) }]}>
                  {pt.cfCancelAndRollback}
                </Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(20, 8, 8, 0.65)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  card: {
    backgroundColor: '#FCFAF7',
    borderWidth: 1,
    borderColor: '#EADCCF',
    elevation: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  iconBadge: {
    borderRadius: 18,
    backgroundColor: '#FFF0EC',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontWeight: '700',
    color: '#2E1A1A',
    flexShrink: 1,
  },
  sandboxBadge: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
    marginLeft: 6,
  },
  sandboxText: {
    fontWeight: '700',
    color: '#B45309',
  },
  summaryBox: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#EFE4D8',
  },
  summaryRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  summaryLabel: {
    color: '#6E5A5A',
  },
  summaryRef: {
    color: '#2E1A1A',
    fontWeight: '600',
    maxWidth: '58%',
  },
  summaryVal: {
    color: '#2E7D32',
    fontWeight: '700',
  },
  amountHighlight: {
    color: '#800000',
    fontWeight: '800',
  },
  holdNote: {
    color: '#6E5A5A',
    textAlign: 'center',
  },
  statusText: {
    color: '#4A3636',
    textAlign: 'center',
    lineHeight: 19,
  },
  refChip: {
    backgroundColor: '#E8F5E9',
    color: '#1B5E20',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    fontWeight: '600',
  },
  primaryBtn: {
    backgroundColor: '#9E1B22',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: {
    color: '#FFFFFF',
    fontWeight: '700',
  },
  verifyBtn: {
    backgroundColor: '#FFF5EB',
    borderWidth: 1,
    borderColor: '#D99426',
    alignItems: 'center',
    justifyContent: 'center',
  },
  verifyBtnText: {
    color: '#8B5A00',
    fontWeight: '700',
  },
  secondaryBtn: {
    backgroundColor: '#F5EFEA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryBtnText: {
    color: '#6E5A5A',
    fontWeight: '600',
  },
});

export default CashfreeCheckoutModal;

