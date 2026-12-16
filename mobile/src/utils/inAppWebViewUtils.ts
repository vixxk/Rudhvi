import { Linking } from 'react-native';

const UPI_APP_SCHEMES = [
  'upi://',
  'tez://',
  'gpay://',
  'phonepe://',
  'paytmmp://',
  'bhim://',
  'credpay://',
  'amazonpay://',
];

const IN_APP_WEB_SCHEMES = [
  'https://',
  'http://',
  'about:',
  'data:',
  'blob:',
  'javascript:',
];

export interface InAppNavHandlerOptions {
  url: string;
  onPaymentCallbackDeepLink?: (url: string) => void;
  onFallbackHttpUrl?: (fallbackUrl: string) => void;
}

/**
 * Keeps all http(s) web navigation inside the in-app WebView while safely handling
 * payment callback deep links and native UPI app intents (never launching an external web browser).
 */
export function handleInAppWebViewNavigationRequest({
  url,
  onPaymentCallbackDeepLink,
  onFallbackHttpUrl,
}: InAppNavHandlerOptions): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  const lower = trimmed.toLowerCase();

  // 1. App callback deep links (stay inside the app, never hand off to external browser)
  if (
    lower.startsWith('rudhvi://') ||
    lower.startsWith('exp://') ||
    lower.startsWith('exps://')
  ) {
    if (lower.includes('payment/callback')) {
      onPaymentCallbackDeepLink?.(trimmed);
    }
    return false;
  }

  // 2. Keep all standard web URLs inside the in-app WebView
  if (IN_APP_WEB_SCHEMES.some((prefix) => lower.startsWith(prefix))) {
    return true;
  }

  // 3. Android UPI intent:// URLs -> invoke UPI app (fallback to in-app WebView if http(s))
  if (lower.startsWith('intent://')) {
    const fallbackMatch = trimmed.match(/S\.browser_fallback_url=([^;]+)/i);
    const schemeMatch = trimmed.match(/scheme=([^;]+)/i);
    const converted = schemeMatch
      ? trimmed.replace(/^intent:\/\//i, `${schemeMatch[1]}://`).split('#Intent')[0]
      : '';
    const target = converted || trimmed;

    Linking.openURL(target).catch(() => {
      if (fallbackMatch?.[1]) {
        try {
          const decodedFallback = decodeURIComponent(fallbackMatch[1]);
          if (/^https?:\/\//i.test(decodedFallback)) {
            onFallbackHttpUrl?.(decodedFallback);
          }
        } catch {}
      }
    });
    return false;
  }

  // 4. Direct UPI app deep links (GPay, PhonePe, Paytm, BHIM, etc.)
  if (UPI_APP_SCHEMES.some((scheme) => lower.startsWith(scheme))) {
    Linking.openURL(trimmed).catch(() => {});
    return false;
  }

  return false;
}

