import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  DeviceEventEmitter,
  Modal,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  WebView,
  WebViewMessageEvent,
  WebViewNavigation,
} from 'react-native-webview';
import { useResponsive } from '../../theme/useResponsive';
import { useWallet } from '../../context/WalletContext';
import { cancelPaymentApi, verifyPaymentApi } from '../../api/apiClient';
import { getPaymentTranslation } from '../../i18n/paymentTranslations';
import { handleInAppWebViewNavigationRequest } from '../../utils/inAppWebViewUtils';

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
  const insets = useSafeAreaInsets();
  const { scaleWidth, scaleHeight, scaleFont } = useResponsive();
  const { refreshBalance } = useWallet();
  const pt = useMemo(() => getPaymentTranslation(currentLanguage), [currentLanguage]);

  const [status, setStatus] = useState<ModalStatus>('waiting');
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [verifiedData, setVerifiedData] = useState<any>(null);
  const [isChecking, setIsChecking] = useState(false);

  // In-app WebView state (keeps all Cashfree checkout steps inside the app)
  const [showWebView, setShowWebView] = useState(false);
  const [webViewUrl, setWebViewUrl] = useState<string>('');
  const [webViewLoading, setWebViewLoading] = useState(true);
  const [webViewCanGoBack, setWebViewCanGoBack] = useState(false);

  const webViewRef = useRef<React.ElementRef<typeof WebView> | null>(null);
  const openedOrderRef = useRef<string | null>(null);
  const callbackHandledRef = useRef(false);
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
    return `${checkoutUrl}${sep}app_return_url=${encodeURIComponent(base)}&in_app=1`;
  }, [checkoutUrl]);

  const handleContinueSuccess = useCallback(
    (dataOverride?: any) => {
      if (hasNotifiedSuccessRef.current) return;
      hasNotifiedSuccessRef.current = true;
      setShowWebView(false);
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
          setShowWebView(false);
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
          setShowWebView(false);
          await refreshBalance().catch(() => {});
          return;
        }

        if (data?.status === 'CANCELLED') {
          completedRef.current = true;
          pendingExplicitCheckRef.current = false;
          autoContinueOnPaidRef.current = false;
          setStatus('cancelled');
          setErrorMsg(data?.failureReason || pt.cfCancelledTitle);
          setShowWebView(false);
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

  // Reset state whenever a new order opens & launch in-app Cashfree checkout WebView
  useEffect(() => {
    if (!visible || !paymentOrderId) {
      openedOrderRef.current = null;
      callbackHandledRef.current = false;
      completedRef.current = false;
      pendingExplicitCheckRef.current = false;
      hasNotifiedSuccessRef.current = false;
      autoContinueOnPaidRef.current = false;
      verifiedDataRef.current = null;
      setShowWebView(false);
      setWebViewUrl('');
      setWebViewLoading(true);
      setWebViewCanGoBack(false);
      setStatus('waiting');
      setErrorMsg('');
      setVerifiedData(null);
      return;
    }

    callbackHandledRef.current = false;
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
      setWebViewUrl(effectiveCheckoutUrl);
      setWebViewLoading(true);
      setWebViewCanGoBack(false);
      setShowWebView(true);
    }
  }, [visible, paymentOrderId, effectiveCheckoutUrl]);

  // Listen for app return (e.g. from UPI app), deep link callback, SSE push & periodic background polling
  useEffect(() => {
    if (!visible || !paymentOrderId) return;

    const appStateSub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && !completedRef.current) {
        checkPaymentNow(false);
      }
    });

    const eventSub = DeviceEventEmitter.addListener('RUDHVI_PAYMENT_CALLBACK', (payload: any) => {
      if (!payload?.paymentOrderId || payload.paymentOrderId === paymentOrderId) {
        if (payload?.source === 'deep_link' || payload?.source === 'in_app_webview') {
          autoContinueOnPaidRef.current = true;
        }
        if (
          completedRef.current &&
          (verifiedDataRef.current?.status === 'PAID' || verifiedDataRef.current?.fulfilled)
        ) {
          setShowWebView(false);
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

  const handleInAppCallbackDetected = useCallback(() => {
    if (callbackHandledRef.current) return;
    callbackHandledRef.current = true;
    autoContinueOnPaidRef.current = true;
    setShowWebView(false);
    checkPaymentNow(true);
  }, [checkPaymentNow]);

  const handleOpenGateway = () => {
    if (!effectiveCheckoutUrl) return;
    callbackHandledRef.current = false;
    setWebViewUrl(effectiveCheckoutUrl);
    setWebViewLoading(true);
    setWebViewCanGoBack(false);
    setShowWebView(true);
  };

  const handleMinimizeWebView = () => {
    setShowWebView(false);
    if (!completedRef.current) {
      checkPaymentNow(true);
    }
  };

  const handleWebViewBack = () => {
    if (webViewCanGoBack) {
      webViewRef.current?.goBack();
    } else {
      handleMinimizeWebView();
    }
  };

  const handleCancelOrder = async () => {
    setShowWebView(false);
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

  const handleWebViewNavigationStateChange = (navState: WebViewNavigation) => {
    setWebViewCanGoBack(Boolean(navState.canGoBack));
    const currentUrl = String(navState.url || '');
    if (currentUrl.includes('/payments/callback') && !navState.loading) {
      handleInAppCallbackDetected();
    }
  };

  const handleWebViewMessage = (event: WebViewMessageEvent) => {
    try {
      const data = JSON.parse(event?.nativeEvent?.data || '{}');
      if (data?.type === 'RUDHVI_PAYMENT_CALLBACK') {
        handleInAppCallbackDetected();
      } else if (data?.type === 'RUDHVI_PAYMENT_SDK_RESULT' && data?.error) {
        setErrorMsg(String(data.error));
      }
    } catch {}
  };

  const isTerminalFail = status === 'failed' || status === 'cancelled';
  const payableNow = gatewayAmount || totalAmount;

  return (
    <Modal
      visible={visible}
      transparent={!showWebView}
      statusBarTranslucent
      navigationBarTranslucent
      animationType="fade"
      onRequestClose={() => {
        if (showWebView) {
          handleWebViewBack();
          return;
        }
        if (status === 'paid') handleContinueSuccess();
        else if (isTerminalFail) onCancelOrClose(errorMsg);
      }}
    >
      {showWebView && Boolean(webViewUrl) ? (
        <View
          style={[
            styles.webViewModalRoot,
            {
              paddingTop: insets.top,
              paddingBottom: insets.bottom,
            },
          ]}
        >
          {/* In-App Checkout Top Bar */}
          <View
            style={[
              styles.webViewHeader,
              {
                paddingHorizontal: scaleWidth(14),
                paddingVertical: scaleHeight(10),
              },
            ]}
          >
            <TouchableOpacity
              onPress={handleWebViewBack}
              style={[
                styles.webHeaderBtn,
                { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) },
              ]}
              activeOpacity={0.75}
            >
              <Ionicons
                name={webViewCanGoBack ? 'chevron-back' : 'shield-checkmark'}
                size={scaleFont(19)}
                color="#800000"
              />
            </TouchableOpacity>

            <View style={[styles.webHeaderCenter, { marginHorizontal: scaleWidth(10) }]}>
              <View style={styles.webHeaderTitleRow}>
                <Text style={[styles.webHeaderTitle, { fontSize: scaleFont(14.5) }]} numberOfLines={1}>
                  {pt.cfModalTitle}
                </Text>
                {environment === 'sandbox' && (
                  <View style={[styles.sandboxBadge, { marginLeft: scaleWidth(6) }]}>
                    <Text style={[styles.sandboxText, { fontSize: scaleFont(8.5) }]}>
                      {pt.sandboxModeBadge}
                    </Text>
                  </View>
                )}
              </View>
              <Text style={[styles.webHeaderSub, { fontSize: scaleFont(11) }]} numberOfLines={1}>
                ₹{payableNow.toLocaleString('en-IN')} • {paymentOrderId || ''}
              </Text>
            </View>

            <TouchableOpacity
              onPress={handleMinimizeWebView}
              style={[
                styles.webHeaderBtn,
                { width: scaleWidth(36), height: scaleWidth(36), borderRadius: scaleWidth(18) },
              ]}
              activeOpacity={0.75}
            >
              <Ionicons name="close" size={scaleFont(20)} color="#800000" />
            </TouchableOpacity>
          </View>

          {/* Embedded Cashfree WebView */}
          <View style={styles.webViewContainer}>
            <WebView
              ref={webViewRef}
              source={{ uri: webViewUrl }}
              javaScriptEnabled
              domStorageEnabled
              thirdPartyCookiesEnabled
              sharedCookiesEnabled
              setSupportMultipleWindows={false}
              javaScriptCanOpenWindowsAutomatically
              mixedContentMode="compatibility"
              originWhitelist={['*']}
              onShouldStartLoadWithRequest={(request) =>
                handleInAppWebViewNavigationRequest({
                  url: request.url,
                  onPaymentCallbackDeepLink: handleInAppCallbackDetected,
                  onFallbackHttpUrl: (fb) => setWebViewUrl(fb),
                })
              }
              onOpenWindow={(event) => {
                const targetUrl = String(event?.nativeEvent?.targetUrl || '').trim();
                if (/^https?:\/\//i.test(targetUrl)) {
                  setWebViewUrl(targetUrl);
                }
              }}
              onNavigationStateChange={handleWebViewNavigationStateChange}
              onMessage={handleWebViewMessage}
              onLoadProgress={({ nativeEvent }) => {
                if (nativeEvent.progress >= 0.85) setWebViewLoading(false);
              }}
              onLoadEnd={() => setWebViewLoading(false)}
              renderError={() => (
                <View style={[styles.webErrorBox, { padding: scaleWidth(24) }]}>
                  <Ionicons name="cloud-offline-outline" size={scaleFont(42)} color="#9E1B22" />
                  <Text style={[styles.statusText, { fontSize: scaleFont(13.5), marginTop: scaleHeight(10) }]}>
                    {pt.cfWaitingPayment}
                  </Text>
                  <TouchableOpacity
                    style={[
                      styles.primaryBtn,
                      {
                        marginTop: scaleHeight(16),
                        paddingHorizontal: scaleWidth(22),
                        paddingVertical: scaleHeight(11),
                        borderRadius: scaleWidth(10),
                      },
                    ]}
                    onPress={() => {
                      setWebViewLoading(true);
                      webViewRef.current?.reload();
                    }}
                  >
                    <Text style={[styles.primaryBtnText, { fontSize: scaleFont(13.5) }]}>
                      {pt.cfRetryPayment}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[
                      styles.verifyBtn,
                      {
                        marginTop: scaleHeight(10),
                        paddingHorizontal: scaleWidth(22),
                        paddingVertical: scaleHeight(10),
                        borderRadius: scaleWidth(10),
                      },
                    ]}
                    onPress={handleMinimizeWebView}
                  >
                    <Text style={[styles.verifyBtnText, { fontSize: scaleFont(13) }]}>
                      {pt.cfVerifyStatusNow}
                    </Text>
                  </TouchableOpacity>
                </View>
              )}
            />

            {webViewLoading && (
              <View style={styles.webLoadingOverlay} pointerEvents="none">
                <ActivityIndicator size="large" color="#9E1B22" />
                <Text style={[styles.statusText, { fontSize: scaleFont(12.5), marginTop: scaleHeight(10) }]}>
                  {pt.cfOpeningCheckout}
                </Text>
              </View>
            )}
          </View>
        </View>
      ) : (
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
                  ₹{payableNow.toLocaleString('en-IN')}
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
      )}
    </Modal>
  );
};

const styles = StyleSheet.create({
  webViewModalRoot: {
    flex: 1,
    backgroundColor: '#FCFAF7',
  },
  webViewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#FCFAF7',
    borderBottomWidth: 1,
    borderBottomColor: '#EFE4D8',
  },
  webHeaderBtn: {
    backgroundColor: '#FAF5EA',
    borderWidth: 1,
    borderColor: '#EADCCF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  webHeaderCenter: {
    flex: 1,
  },
  webHeaderTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  webHeaderTitle: {
    fontWeight: '700',
    color: '#2E1A1A',
    flexShrink: 1,
  },
  webHeaderSub: {
    color: '#6E5A5A',
    marginTop: 1,
  },
  webViewContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  webLoadingOverlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(252, 250, 247, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  webErrorBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FCFAF7',
  },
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
