import { Platform } from 'react-native';
import * as FileSystem from 'expo-file-system/legacy';
import { API_BASE_URL } from '../config/env';

let currentSessionToken: string | null = null;

export const DEFAULT_API_TIMEOUT_MS = 12000;
export const LONG_API_TIMEOUT_MS = 60000;
export const VIDEO_UPLOAD_TIMEOUT_MS = 180000;

export function setSessionToken(token: string | null): void {
  currentSessionToken = token;
}

export function getSessionToken(): string | null {
  return currentSessionToken;
}

export function isApiConnectionError(err: any): boolean {
  if (!err) return false;
  if (err.isNetworkError) return true;
  if (err.name === 'AbortError') return true;
  if (typeof err.status === 'number') return false;
  const msg = String(err.message || err).toLowerCase();
  return (
    msg.includes('network request failed') ||
    msg.includes('failed to fetch') ||
    msg.includes('timed out') ||
    msg.includes('cleartext') ||
    msg.includes('unable to connect') ||
    msg.includes('econnrefused') ||
    msg.includes('etimedout') ||
    msg.includes('enotfound')
  );
}

export async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_API_TIMEOUT_MS
): Promise<Response> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  let timerId: ReturnType<typeof setTimeout> | null = null;

  const fetchPromise = fetch(url, {
    ...options,
    signal: options.signal ?? controller?.signal,
  });

  const timeoutPromise = new Promise<never>((_, reject) => {
    timerId = setTimeout(() => {
      if (controller && !options.signal) {
        try {
          controller.abort();
        } catch {}
      }
      const timeoutErr: any = new Error(
        `Request timed out after ${Math.round(timeoutMs / 1000)}s while connecting to ${API_BASE_URL}`
      );
      timeoutErr.name = 'AbortError';
      timeoutErr.isNetworkError = true;
      reject(timeoutErr);
    }, timeoutMs);
  });

  try {
    return await Promise.race([fetchPromise, timeoutPromise]);
  } catch (err: any) {
    if (err?.isNetworkError || err?.name === 'AbortError' || typeof err?.status !== 'number') {
      const netErr: any = new Error(
        err?.message || `Unable to connect to server at ${API_BASE_URL}`
      );
      netErr.name = err?.name || 'NetworkError';
      netErr.isNetworkError = true;
      throw netErr;
    }
    throw err;
  } finally {
    if (timerId !== null) {
      clearTimeout(timerId);
    }
  }
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {},
  timeoutMs = DEFAULT_API_TIMEOUT_MS
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(currentSessionToken ? { Authorization: `Bearer ${currentSessionToken}` } : {}),
    ...(options.headers as Record<string, string> || {}),
  };

  const response = await fetchWithTimeout(
    url,
    {
      ...options,
      headers,
    },
    timeoutMs
  );

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    const error: any = new Error(data?.message || `HTTP error! status: ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export function checkApiHealth() {
  return apiRequest('/health');
}

export function getUserProfile(userId = 'default_user') {
  return apiRequest(`/profile?userId=${encodeURIComponent(userId)}`);
}

export function saveUserProfile(profileData: any) {
  return apiRequest('/profile', {
    method: 'PUT',
    body: JSON.stringify(profileData),
  });
}

export function sendMobileOtp(mobileNumber: string) {
  return apiRequest('/profile/send-otp', {
    method: 'POST',
    body: JSON.stringify({ mobileNumber }),
  });
}

export function verifyMobileOtp(mobileNumber: string, otp: string, userId = 'default_user') {
  return apiRequest('/profile/verify-otp', {
    method: 'POST',
    body: JSON.stringify({ mobileNumber, otp, userId }),
  });
}

export interface AstrologerQueryParams {
  type?: 'verified' | 'ai';
  category?: string;
  language?: string;
  isFree?: boolean;
  search?: string;
  sort?: string;
}

export async function fetchAstrologers(params: AstrologerQueryParams = {}): Promise<any> {
  const query = new URLSearchParams();
  if (params.type) query.append('type', params.type);
  if (params.category && params.category !== 'all') query.append('category', params.category);
  if (params.language) query.append('language', params.language);
  if (params.isFree !== undefined) query.append('isFree', String(params.isFree));
  if (params.search) query.append('search', params.search);
  if (params.sort) query.append('sort', params.sort);

  const endpoint = `/astrologers${query.toString() ? `?${query.toString()}` : ''}`;
  return apiRequest(endpoint);
}

export interface ProductQueryParams {
  category?: string;
  inStock?: boolean;
  search?: string;
  sort?: string;
}

export async function fetchProducts(params: ProductQueryParams = {}): Promise<any> {
  const query = new URLSearchParams();
  if (params.category && params.category !== 'all') query.append('category', params.category);
  if (params.inStock !== undefined) query.append('inStock', String(params.inStock));
  if (params.search) query.append('search', params.search);
  if (params.sort) query.append('sort', params.sort);

  const endpoint = `/products${query.toString() ? `?${query.toString()}` : ''}`;
  return apiRequest(endpoint);
}

export async function fetchProductById(
  id: string,
  userId?: string,
  userPhone?: string
): Promise<any> {
  const qs = new URLSearchParams();
  if (userId) qs.append('userId', userId);
  if (userPhone) qs.append('userPhone', userPhone);
  const query = qs.toString();
  return apiRequest(`/products/${encodeURIComponent(id)}${query ? `?${query}` : ''}`);
}

export async function fetchStoreSettingsApi(): Promise<any> {
  return apiRequest('/products/store-settings');
}

export async function fetchStoreCategoriesApi(storeType?: string): Promise<any> {
  const qs = storeType && storeType !== 'all' ? `?storeType=${encodeURIComponent(storeType)}` : '';
  return apiRequest(`/products/categories${qs}`);
}

export async function checkPincodeApi(pincode: string): Promise<any> {
  return apiRequest(`/products/check-pincode?pincode=${encodeURIComponent(pincode)}`);
}

export async function addProductReviewApi(
  productId: string,
  payload: {
    userId?: string;
    userPhone?: string;
    userName: string;
    rating: number;
    type: 'text' | 'video';
    text?: string;
    mediaUrl?: string;
  }
): Promise<any> {
  return apiRequest(`/products/${encodeURIComponent(productId)}/reviews`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function validateCouponApi(payload: {
  code: string;
  contextType: 'store' | 'puja' | 'chadhava';
  items: Array<{
    id: string;
    title?: string;
    category?: string;
    price: number;
    quantity: number;
  }>;
  subtotal?: number;
  shippingFee?: number;
  userId?: string;
  userPhone?: string;
}): Promise<any> {
  return apiRequest('/coupons/validate', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchActiveCouponsApi(params?: {
  contextType?: 'store' | 'puja' | 'chadhava';
  userId?: string;
  userPhone?: string;
}): Promise<any> {
  const qs = new URLSearchParams();
  if (params?.contextType) qs.append('contextType', params.contextType);
  if (params?.userId) qs.append('userId', params.userId);
  if (params?.userPhone) qs.append('userPhone', params.userPhone);
  const query = qs.toString();
  return apiRequest(`/coupons/active${query ? `?${query}` : ''}`);
}

export async function fetchAiChatSession(
  userId = 'default_user',
  astrologerName = 'Rishi Vedant',
  language = 'English',
  ratePerMin?: number
): Promise<any> {
  const params = new URLSearchParams({
    userId,
    astrologerName,
    language,
  });
  if (typeof ratePerMin === 'number') {
    params.append('ratePerMin', String(ratePerMin));
  }
  return apiRequest(`/ai-chat/session?${params.toString()}`);
}

export async function unlockAiChatSession(
  userId = 'default_user',
  astrologerName = 'Rishi Vedant',
  deductFromWallet = false
): Promise<any> {
  return apiRequest('/ai-chat/unlock', {
    method: 'POST',
    body: JSON.stringify({ userId, astrologerName, deductFromWallet }),
  });
}

export async function syncAiChatTrialApi(
  userId = 'default_user',
  astrologerName = 'Rishi Vedant',
  freeSecondsUsed = 0,
  ratePerMin?: number,
  language = 'English',
  astrologerSpecialty = 'Vedic Astrology & Kundli AI'
): Promise<any> {
  return apiRequest('/ai-chat/trial-progress', {
    method: 'POST',
    body: JSON.stringify({
      userId,
      astrologerName,
      freeSecondsUsed,
      ratePerMin,
      language,
      astrologerSpecialty,
    }),
  });
}

export async function startPaidAiChatSessionApi(
  userId = 'default_user',
  astrologerName = 'Rishi Vedant',
  ratePerMin?: number,
  language = 'English',
  astrologerSpecialty = 'Vedic Astrology & Kundli AI'
): Promise<any> {
  return apiRequest('/ai-chat/start-paid', {
    method: 'POST',
    body: JSON.stringify({
      userId,
      astrologerName,
      ratePerMin,
      language,
      astrologerSpecialty,
    }),
  });
}

export async function deductAiChatMinuteApi(
  userId = 'default_user',
  astrologerName = 'Rishi Vedant',
  paidSeconds = 60,
  ratePerMin?: number
): Promise<any> {
  return apiRequest('/ai-chat/deduct-minute', {
    method: 'POST',
    body: JSON.stringify({ userId, astrologerName, paidSeconds, ratePerMin }),
  });
}

export async function endAiChatSessionApi(
  userId = 'default_user',
  astrologerName = 'Rishi Vedant',
  freeSecondsUsed = 0,
  paidSecondsUsed = 0,
  ratePerMin?: number
): Promise<any> {
  return apiRequest('/ai-chat/end', {
    method: 'POST',
    body: JSON.stringify({ userId, astrologerName, freeSecondsUsed, paidSecondsUsed, ratePerMin }),
  });
}

export async function clearAiChatSessionApi(
  userId = 'default_user',
  astrologerName = 'Rishi Vedant',
  language = 'English'
): Promise<any> {
  return apiRequest('/ai-chat/clear', {
    method: 'POST',
    body: JSON.stringify({ userId, astrologerName, language }),
  });
}

export async function createPujaBooking(bookingData: any): Promise<any> {
  return apiRequest('/puja-bookings', {
    method: 'POST',
    body: JSON.stringify(bookingData),
  });
}

export async function fetchUserPujaBookings(userId = 'default_user', phone?: string): Promise<any> {
  const params = new URLSearchParams({ userId });
  if (phone) params.append('phone', phone);
  return apiRequest(`/puja-bookings?${params.toString()}`);
}

export async function generateKundliApi(data: any): Promise<any> {
  return apiRequest(
    '/kundli/generate',
    {
      method: 'POST',
      body: JSON.stringify(data),
    },
    LONG_API_TIMEOUT_MS
  );
}

export async function fetchLatestKundliApi(userId = 'default_user'): Promise<any> {
  return apiRequest(`/kundli/latest?userId=${encodeURIComponent(userId)}`);
}

export async function fetchUserKundlisApi(userId = 'default_user'): Promise<any> {
  return apiRequest(`/kundli/list?userId=${encodeURIComponent(userId)}`);
}

export async function fetchUserKundliMatchesApi(userId = 'default_user'): Promise<any> {
  return apiRequest(`/kundli/matches?userId=${encodeURIComponent(userId)}`);
}

export async function deleteKundliApi(id: string): Promise<any> {
  return apiRequest(`/kundli/${encodeURIComponent(id)}`, { method: 'DELETE' });
}

export async function generateRashifalApi(data: any): Promise<any> {
  return apiRequest('/rashifal/generate', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function fetchLatestRashifalApi(userId = 'default_user', language = 'English'): Promise<any> {
  return apiRequest(`/rashifal/latest?userId=${encodeURIComponent(userId)}&language=${encodeURIComponent(language)}`);
}

export async function fetchUserRashifalsApi(userId = 'default_user'): Promise<any> {
  return apiRequest(`/rashifal/list?userId=${encodeURIComponent(userId)}`);
}

export async function fetchDailyRashifalBySignApi(
  sign: string,
  offset = 0,
  date?: string,
  language = 'English'
): Promise<any> {
  const params = new URLSearchParams({ offset: String(offset), language });
  if (date) params.append('date', date);
  return apiRequest(`/rashifal/sign/${encodeURIComponent(sign)}?${params.toString()}`);
}

export async function analyzePalmReadingApi(payload: {
  userId?: string;
  userName?: string;
  userPhone?: string;
  handSide?: 'left' | 'right';
  imageBase64?: string;
  imageUrl?: string;
  mimeType?: string;
  language?: string;
}): Promise<any> {
  return apiRequest(
    '/palm-reading/analyze',
    {
      method: 'POST',
      body: JSON.stringify(payload),
    },
    LONG_API_TIMEOUT_MS
  );
}

export async function fetchPalmReadingHistoryApi(userId = 'default_user'): Promise<any> {
  return apiRequest(`/palm-reading/history?userId=${encodeURIComponent(userId)}`);
}

export async function fetchLatestPalmReadingApi(userId = 'default_user'): Promise<any> {
  return apiRequest(`/palm-reading/latest?userId=${encodeURIComponent(userId)}`);
}

export async function loginAstrologerApi(credentials: { email: string; password: string; rememberMe?: boolean }): Promise<any> {
  return apiRequest('/astrologer-auth/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
}

export async function sendAstrologerOtpApi(mobileNumber: string): Promise<any> {
  return apiRequest('/astrologer-auth/send-otp', {
    method: 'POST',
    body: JSON.stringify({ mobileNumber }),
  });
}

export async function loginAstrologerOtpApi(mobileNumber: string, otp: string): Promise<any> {
  return apiRequest('/astrologer-auth/login-otp', {
    method: 'POST',
    body: JSON.stringify({ mobileNumber, otp }),
  });
}

export async function fetchAstrologerMeApi(identifier?: string): Promise<any> {
  const qs = identifier ? `?identifier=${encodeURIComponent(identifier)}` : '';
  return apiRequest(`/astrologer-auth/me${qs}`);
}

export async function forgotPasswordAstrologerApi(email: string): Promise<any> {
  return apiRequest('/astrologer-auth/forgot-password', {
    method: 'POST',
    body: JSON.stringify({ email }),
  });
}

export async function applyAstrologerApi(data: any): Promise<any> {
  return apiRequest('/astrologer-auth/apply', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function fetchAstrologerApplicationStatusApi(identifier: string): Promise<any> {
  return apiRequest(`/astrologer-auth/status?identifier=${encodeURIComponent(identifier)}`);
}

export async function sendUserOtpApi(mobileNumber: string): Promise<any> {
  return apiRequest('/auth/user/send-otp', {
    method: 'POST',
    body: JSON.stringify({ mobileNumber }),
  });
}

export async function loginUserOtpApi(mobileNumber: string, otp: string): Promise<any> {
  return apiRequest('/auth/user/login', {
    method: 'POST',
    body: JSON.stringify({ mobileNumber, otp }),
  });
}

export async function signupUserOtpApi(payload: {
  fullName: string;
  mobileNumber: string;
  dateOfBirth?: string;
  gender?: string;
  email?: string;
  otp: string;
  preferredLanguage?: string;
}): Promise<any> {
  return apiRequest('/auth/user/signup', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function createOrderApi(orderData: any): Promise<any> {
  return apiRequest('/orders', {
    method: 'POST',
    body: JSON.stringify(orderData),
  });
}

export async function fetchUserOrdersApi(userId = 'default_user', phone?: string): Promise<any> {
  const params = new URLSearchParams({ userId });
  if (phone) params.append('phone', phone);
  return apiRequest(`/orders?${params.toString()}`);
}

export async function sendAiChatMessageApi(
  message: string,
  userId = 'default_user',
  options?: {
    astrologerName?: string;
    astrologerSpecialty?: string;
    language?: string;
    userName?: string;
    birthDetails?: any;
    elapsedSeconds?: number;
    paidSeconds?: number;
    paidSessionConfirmed?: boolean;
    ratePerMin?: number;
  }
): Promise<any> {
  return apiRequest(
    '/ai-chat/message',
    {
      method: 'POST',
      body: JSON.stringify({
        message,
        userId,
        ...(options || {}),
      }),
    },
    LONG_API_TIMEOUT_MS
  );
}

export async function updateAstrologerAvailabilityApi(isOnline: boolean): Promise<any> {
  return apiRequest('/astrologer-auth/availability', {
    method: 'PUT',
    body: JSON.stringify({ isOnline }),
  });
}

export async function updateAstrologerProfileApi(data: any): Promise<any> {
  return apiRequest('/astrologer-auth/profile', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function matchKundliApi(
  male: any,
  female: any,
  meta?: { userId?: string; userName?: string; language?: string }
): Promise<any> {
  return apiRequest(
    '/kundli/match',
    {
      method: 'POST',
      body: JSON.stringify({ male, female, ...(meta || {}) }),
    },
    LONG_API_TIMEOUT_MS
  );
}

export async function fetchHoroscopeBySignApi(sign: string): Promise<any> {
  return apiRequest(`/rashifal/sign/${encodeURIComponent(sign)}`);
}

export async function startConsultationApi(payload: {
  userId?: string;
  userName?: string;
  astrologerId?: string;
  astrologerName: string;
  channel?: 'chat' | 'audio' | 'video';
  ratePerMin?: number;
}): Promise<any> {
  return apiRequest('/consultations/start', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function requestConsultationApi(payload: {
  userId?: string;
  userName?: string;
  userAvatar?: string;
  astrologerId?: string;
  astrologerName: string;
  astrologerAvatar?: string;
  channel?: 'chat' | 'audio' | 'video';
  ratePerMin?: number;
  topic?: string;
}): Promise<any> {
  return apiRequest('/consultations/request', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function scheduleConsultationApi(payload: {
  userId?: string;
  userName?: string;
  userAvatar?: string;
  astrologerId?: string;
  astrologerName: string;
  astrologerAvatar?: string;
  channel?: 'chat' | 'audio' | 'video';
  ratePerMin?: number;
  topic?: string;
  scheduledDate: string;
  scheduledTimeSlot: string;
  timezoneOffsetMinutes?: number;
}): Promise<any> {
  return apiRequest('/consultations/schedule', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function respondToConsultationApi(
  sessionId: string,
  payload: {
    decision: 'accepted' | 'rejected';
    reason?: string;
  }
): Promise<any> {
  return apiRequest(`/consultations/${encodeURIComponent(sessionId)}/respond`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function fetchConsultationApi(
  sessionId: string,
  viewerRole?: 'user' | 'astrologer'
): Promise<any> {
  const qs = viewerRole ? `?viewerRole=${encodeURIComponent(viewerRole)}` : '';
  return apiRequest(`/consultations/${encodeURIComponent(sessionId)}${qs}`);
}

export async function updateChatPresenceApi(
  sessionId: string,
  payload: { role: 'user' | 'astrologer'; active: boolean }
): Promise<any> {
  return apiRequest(`/consultations/${encodeURIComponent(sessionId)}/presence`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function sendConsultationMessageApi(
  sessionId: string,
  payload: {
    senderId?: string;
    senderRole: 'user' | 'astrologer';
    senderName: string;
    text: string;
    imageUrl?: string;
  }
): Promise<any> {
  return apiRequest(`/consultations/${encodeURIComponent(sessionId)}/message`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchUserConsultationsApi(userId = 'default_user'): Promise<any> {
  return apiRequest(`/consultations/user/${encodeURIComponent(userId)}`);
}

export async function fetchAstrologerConsultationsApi(astrologerName: string): Promise<any> {
  return apiRequest(`/consultations/astrologer/${encodeURIComponent(astrologerName)}`);
}

export async function endConsultationApi(sessionId: string): Promise<any> {
  return apiRequest(`/consultations/${encodeURIComponent(sessionId)}/end`, {
    method: 'PUT',
  });
}

export async function deductConsultationMinuteApi(sessionId: string): Promise<any> {
  return apiRequest(`/consultations/${encodeURIComponent(sessionId)}/deduct-minute`, {
    method: 'POST',
  });
}

export async function fetchAgoraTokenApi(params: {
  channelName: string;
  uid?: number;
  role?: 'publisher' | 'subscriber';
  callType?: 'audio' | 'video';
  consultationId?: string;
}): Promise<any> {
  return apiRequest('/agora/token', {
    method: 'POST',
    body: JSON.stringify(params),
  });
}

export async function fetchAgoraConfigApi(): Promise<any> {
  return apiRequest('/agora/config');
}

export async function fetchPublicPujas(
  params: { category?: string; search?: string; featured?: boolean; moduleType?: 'puja' | 'chadhava' } = {}
): Promise<any> {
  const query = new URLSearchParams();
  if (params.category && params.category !== 'all') query.append('category', params.category);
  if (params.search) query.append('search', params.search);
  if (params.featured) query.append('featured', 'true');
  const isChadhava = params.moduleType === 'chadhava';
  const base = isChadhava ? '/chadhava' : '/pujas';
  const endpoint = `${base}${query.toString() ? `?${query.toString()}` : ''}`;
  try {
    return await apiRequest(endpoint);
  } catch (err: any) {
    if (isChadhava && err?.status === 404) {
      const fallbackQuery = new URLSearchParams(query.toString());
      fallbackQuery.set('moduleType', 'chadhava');
      return apiRequest(`/pujas?${fallbackQuery.toString()}`);
    }
    throw err;
  }
}

export async function fetchPublicPujaById(
  id: string,
  moduleType: 'puja' | 'chadhava' = 'puja'
): Promise<any> {
  const isChadhava = moduleType === 'chadhava';
  const base = isChadhava ? '/chadhava' : '/pujas';
  try {
    return await apiRequest(`${base}/${encodeURIComponent(id)}`);
  } catch (err: any) {
    if (isChadhava && err?.status === 404) {
      return apiRequest(`/pujas/${encodeURIComponent(id)}?moduleType=chadhava`);
    }
    throw err;
  }
}

export async function fetchPublicPujaMeta(
  moduleType: 'puja' | 'chadhava' = 'puja'
): Promise<any> {
  const isChadhava = moduleType === 'chadhava';
  const base = isChadhava ? '/chadhava' : '/pujas';
  try {
    return await apiRequest(`${base}/meta`);
  } catch (err: any) {
    if (isChadhava && err?.status === 404) {
      return apiRequest('/pujas/meta?moduleType=chadhava');
    }
    throw err;
  }
}

export async function fetchUserSubscriptionsApi(
  userId = 'default_user',
  phone?: string
): Promise<any> {
  const params = new URLSearchParams({ userId });
  if (phone) params.append('phone', phone);
  return apiRequest(`/subscriptions?${params.toString()}`);
}

export async function cancelSubscriptionApi(subscriptionId: string, reason?: string): Promise<any> {
  return apiRequest(`/subscriptions/${encodeURIComponent(subscriptionId)}/cancel`, {
    method: 'PATCH',
    body: JSON.stringify({ reason }),
  });
}

export async function fetchPublicBanners(placement?: string): Promise<any> {
  const query = placement ? `?placement=${encodeURIComponent(placement)}` : '';
  return apiRequest(`/banners${query}`);
}

export async function fetchActiveCampaigns(): Promise<any> {
  return apiRequest('/campaigns');
}

// Wallet & Recharge APIs
export async function fetchWalletPlans(): Promise<any> {
  return apiRequest('/wallet/plans');
}

export async function fetchWalletBalance(userId = 'default_user'): Promise<any> {
  return apiRequest(`/wallet/balance?userId=${encodeURIComponent(userId)}`);
}

export async function rechargeWalletApi(payload: {
  userId?: string;
  amount: number;
  bonusAmount?: number;
  paymentMethod?: string;
  planTitle?: string;
}): Promise<any> {
  return apiRequest('/wallet/recharge', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function deductWalletApi(payload: {
  userId?: string;
  amount: number;
  description?: string;
  category?: string;
}): Promise<any> {
  return apiRequest('/wallet/deduct', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// Devotee Notifications APIs
export async function fetchNotificationsApi(userId = 'default_user'): Promise<any> {
  return apiRequest(`/notifications?userId=${encodeURIComponent(userId)}`);
}

export async function markNotificationReadApi(notificationId: string): Promise<any> {
  return apiRequest(`/notifications/${encodeURIComponent(notificationId)}/read`, {
    method: 'PUT',
  });
}

export async function markAllNotificationsReadApi(userId = 'default_user'): Promise<any> {
  return apiRequest('/notifications/mark-all-read', {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
}

export async function deleteNotificationApi(notificationId: string): Promise<any> {
  return apiRequest(`/notifications/${encodeURIComponent(notificationId)}`, {
    method: 'DELETE',
  });
}

export async function createNotificationApi(payload: {
  userId?: string;
  title: string;
  message: string;
  type?: string;
  actionRoute?: string;
  actionParams?: Record<string, any>;
  iconName?: string;
  iconColor?: string;
}): Promise<any> {
  return apiRequest('/notifications', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

// Devotee Sacred Cart APIs
export async function syncCartApi(payload: {
  userId: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  storeMode?: string;
  items: Array<{
    productId: string;
    title: string;
    price: number;
    quantity: number;
    imageUrl?: string;
    category?: string;
    variantId?: string;
    variantLabel?: string;
    isAddOn?: boolean;
  }>;
}): Promise<any> {
  return apiRequest('/cart/sync', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function fetchCartApi(userId = 'default_user'): Promise<any> {
  return apiRequest(`/cart?userId=${encodeURIComponent(userId)}`);
}

/**
 * Uploads a file (photo/media) directly to AWS S3 via backend API.
 */
export async function uploadMediaFile(
  fileUri: string,
  mimeType = 'image/jpeg',
  originalName = 'profile_photo.jpg',
  folder = 'avatars',
  rawBase64?: string
): Promise<any> {
  const isVideoUpload = String(mimeType || '').toLowerCase().startsWith('video/');
  const timeoutMs = isVideoUpload ? VIDEO_UPLOAD_TIMEOUT_MS : LONG_API_TIMEOUT_MS;
  const authHeaders: Record<string, string> = {};
  if (currentSessionToken) {
    authHeaders.Authorization = `Bearer ${currentSessionToken}`;
  }

  // 1. If raw base64 or dataUri is available (non-video), direct upload via JSON body
  let base64Payload = rawBase64 || '';
  if (!base64Payload && fileUri && fileUri.startsWith('data:')) {
    base64Payload = fileUri;
  }

  if (base64Payload) {
    try {
      const res = await fetchWithTimeout(
        `${API_BASE_URL}/media/upload`,
        {
          method: 'POST',
          headers: {
            ...authHeaders,
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            base64: base64Payload,
            mimeType,
            originalName,
            folder,
          }),
        },
        timeoutMs
      );
      const data = await res.json();
      if (data?.success && data?.data?.url) {
        return data;
      }
    } catch (err) {
      console.warn('Direct base64 media upload error:', err);
    }
  }

  // 2. For small local non-video assets (images/PDFs), read local fileUri as base64 string
  if (
    !isVideoUpload &&
    fileUri &&
    (fileUri.startsWith('file://') || fileUri.startsWith('content://') || fileUri.startsWith('/'))
  ) {
    try {
      const base64Data = await FileSystem.readAsStringAsync(fileUri, {
        encoding: 'base64' as any,
      });
      if (base64Data) {
        const res = await fetchWithTimeout(
          `${API_BASE_URL}/media/upload`,
          {
            method: 'POST',
            headers: {
              ...authHeaders,
              'Content-Type': 'application/json',
              Accept: 'application/json',
            },
            body: JSON.stringify({
              base64: base64Data,
              mimeType,
              originalName,
              folder,
            }),
          },
          timeoutMs
        );
        const data = await res.json();
        if (data?.success && data?.data?.url) {
          return data;
        }
      }
    } catch (readErr) {
      console.warn('FileSystem readAsStringAsync base64 upload error:', readErr);
    }
  }

  // 3. Stream multipart directly via native FileSystem.uploadAsync (prevents 60MB video RAM bloat)
  if (Platform.OS !== 'web' && fileUri) {
    try {
      const uploadResult = await FileSystem.uploadAsync(`${API_BASE_URL}/media/upload`, fileUri, {
        httpMethod: 'POST',
        uploadType: FileSystem.FileSystemUploadType.MULTIPART,
        fieldName: 'file',
        headers: authHeaders,
        parameters: {
          folder: folder || 'avatars',
        },
        mimeType: mimeType || 'image/jpeg',
      });
      const parsed = JSON.parse(uploadResult.body || '{}');
      if (uploadResult.status >= 400 || !parsed?.success) {
        throw new Error(parsed?.message || `Upload failed (${uploadResult.status})`);
      }
      return parsed;
    } catch (fsErr) {
      if (isVideoUpload && (fsErr as any)?.message) {
        console.warn('FileSystem.uploadAsync video error, retrying FormData:', (fsErr as any).message);
      }
    }
  }

  // 4. Fallback to fetch FormData
  const formData = new FormData();
  const cleanUri = Platform.OS === 'android' ? fileUri : fileUri.replace('file://', '');
  formData.append('file', {
    uri: cleanUri,
    type: mimeType,
    name: originalName,
  } as any);
  if (folder) {
    formData.append('folder', folder);
  }

  const res = await fetchWithTimeout(
    `${API_BASE_URL}/media/upload`,
    {
      method: 'POST',
      body: formData,
      headers: {
        ...authHeaders,
        Accept: 'application/json',
      },
    },
    timeoutMs
  );
  const json = await res.json().catch(() => null);
  if (!res.ok || !json?.success) {
    throw new Error(json?.message || 'Failed to upload media file');
  }
  return json;
}

export interface FeedbackPayload {
  userId?: string;
  userName?: string;
  userPhone?: string;
  userEmail?: string;
  userRole?: 'devotee' | 'astrologer';
  type?: 'feedback' | 'suggestion';
  category?: string;
  rating?: number;
  message: string;
}

export async function submitFeedbackApi(payload: FeedbackPayload): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/feedback`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(payload),
  });
  const data = await res.json().catch(() => null);
  if (!res.ok || data?.success === false) {
    throw new Error(data?.message || `HTTP error! status: ${res.status}`);
  }
  return data;
}

export interface IncomingCallPayload {
  callId: string;
  sessionId: string;
  roomId?: string;
  callerId: string;
  callerName: string;
  callerPhoto?: string;
  callType: 'audio' | 'video';
  ratePerMin: number;
  topic?: string;
  agoraAppId: string;
  agoraChannel: string;
  agoraToken: string;
  agoraUid?: number;
  createdAt?: string;
}

export async function startCallApi(payload: {
  userId: string;
  astrologerId: string;
  callType: 'audio' | 'video';
  topic?: string;
  userName?: string;
  userAvatar?: string;
}): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/calls/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function acceptCallApi(payload: {
  sessionId: string;
  astrologerId?: string;
}): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/calls/accept`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function connectCallApi(payload: {
  sessionId: string;
}): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/calls/connect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function rejectCallApi(payload: {
  sessionId: string;
  reason?: string;
}): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/calls/reject`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function endCallApi(payload: {
  sessionId: string;
  reason?: string;
}): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/calls/end`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

export async function getCallSessionApi(sessionId: string): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/calls/session/${encodeURIComponent(sessionId)}`, {
    headers: { Accept: 'application/json' },
  });
  return res.json();
}

export async function getActiveIncomingCallApi(
  astrologerId: string,
  astrologerName?: string
): Promise<{
  success: boolean;
  data?: { call: IncomingCallPayload | null };
}> {
  const params = new URLSearchParams();
  if (astrologerId) params.set('astrologerId', astrologerId);
  if (astrologerName) params.set('astrologerName', astrologerName);
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/calls/active-incoming?${params.toString()}`,
    { headers: { Accept: 'application/json' } }
  );
  return res.json();
}

export async function registerCallPushTokenApi(payload: {
  recipientId: string;
  role: 'user' | 'astrologer';
  pushToken: string;
}): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/calls/push-token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

// =========================================================================
// CASHFREE PAYMENTS, WALLET SPLIT, REFUNDS, SUBSCRIPTIONS & PAYOUTS
// =========================================================================

export type MobilePaymentMode = 'cashfree_gateway' | 'wallet' | 'wallet_plus_cashfree';
export type MobilePaymentPurpose =
  | 'wallet_recharge'
  | 'product_order'
  | 'puja_booking'
  | 'chadhava_booking'
  | 'chadhava_subscription'
  | 'ai_chat_unlock';

export interface PaymentGatewayConfigResponse {
  gateway: string;
  configured: boolean;
  environment: 'sandbox' | 'production';
  cashfreeEnabled: boolean;
  walletEnabled: boolean;
  hybridSplitEnabled: boolean;
  upiEnabled: boolean;
  cardsEnabled: boolean;
  netbankingEnabled: boolean;
  walletsEnabled: boolean;
  minRechargeAmount: number;
  maxRechargeAmount: number;
  freeShippingThreshold: number;
  flatShippingFee: number;
  aiUnlockPrice: number;
}

export interface InitiatePaymentResponseData {
  paymentOrderId: string;
  cfOrderId?: string;
  paymentSessionId?: string;
  checkoutUrl?: string;
  environment: 'sandbox' | 'production';
  status: 'CREATED' | 'PENDING' | 'PAID' | 'FAILED' | 'USER_DROPPED' | 'CANCELLED' | 'EXPIRED';
  paymentMode: MobilePaymentMode;
  requiresGatewayCheckout: boolean;
  grossAmount: number;
  couponDiscount: number;
  comboDiscount: number;
  deliveryFee: number;
  walletUsedAmount: number;
  gatewayAmount: number;
  netPayableAmount: number;
  bonusAmount: number;
  newWalletBalance?: number;
  fulfillment?: Record<string, any>;
}

export async function fetchPaymentConfigApi(): Promise<any> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/payments/config`, {
    headers: { Accept: 'application/json' },
  });
  return res.json();
}

export async function initiatePaymentApi(payload: Record<string, any>): Promise<any> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/payments/initiate`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    },
    20000
  );
  return res.json();
}

export async function verifyPaymentApi(paymentOrderId: string): Promise<any> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/payments/verify`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ paymentOrderId }),
    },
    18000
  );
  return res.json();
}

export async function fetchPaymentStatusApi(paymentOrderId: string, sync = true): Promise<any> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/payments/status/${encodeURIComponent(paymentOrderId)}?sync=${sync ? '1' : '0'}`,
    { headers: { Accept: 'application/json' } },
    15000
  );
  return res.json();
}

export async function cancelPaymentApi(paymentOrderId: string, reason?: string): Promise<any> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/payments/cancel/${encodeURIComponent(paymentOrderId)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ reason: reason || 'Cancelled by user' }),
    },
    15000
  );
  return res.json();
}

export async function fetchUserPaymentHistoryApi(userId: string): Promise<any> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/payments/user-history?userId=${encodeURIComponent(userId)}`,
    { headers: { Accept: 'application/json' } }
  );
  return res.json();
}

export async function requestRefundOrCancelApi(payload: {
  userId: string;
  referenceType: 'Order' | 'PujaBooking';
  referenceId: string;
  reason?: string;
  refundTo?: 'gateway' | 'wallet';
}): Promise<any> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/payments/refund-request`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    },
    20000
  );
  return res.json();
}

export async function renewSubscriptionApi(subscriptionId: string, userId: string): Promise<any> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/subscriptions/${encodeURIComponent(subscriptionId)}/renew`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ paymentMode: 'wallet', userId }),
    },
    15000
  );
  return res.json();
}

export async function fetchAstrologerPayoutsApi(params: {
  astrologerId?: string;
  astrologerName?: string;
}): Promise<any> {
  const qs = new URLSearchParams();
  if (params.astrologerId) qs.set('astrologerId', params.astrologerId);
  if (params.astrologerName) qs.set('astrologerName', params.astrologerName);
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/astrologer-auth/payouts?${qs.toString()}`,
    { headers: { Accept: 'application/json' } }
  );
  return res.json();
}

export async function requestAstrologerPayoutApi(payload: {
  astrologerId: string;
  astrologerName?: string;
  amount: number;
  payoutMode?: 'UPI' | 'BANK';
  payoutUpiId?: string;
  bankAccountNumber?: string;
  bankIfscCode?: string;
  accountHolder?: string;
}): Promise<any> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/astrologer-auth/payouts/request`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(payload),
    },
    15000
  );
  return res.json();
}




