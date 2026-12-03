/**
 * Admin API client helper.
 */
const API_BASE_URL: string =
  (import.meta as any).env?.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

const ADMIN_TOKEN_KEY = 'rudhvi_admin_auth_token';
const ADMIN_USER_KEY = 'rudhvi_admin_auth_user';

export function getAdminToken(): string | null {
  try {
    return localStorage.getItem(ADMIN_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAdminSession(token: string, adminUser: any): void {
  try {
    localStorage.setItem(ADMIN_TOKEN_KEY, token);
    localStorage.setItem(ADMIN_USER_KEY, JSON.stringify(adminUser));
  } catch {}
}

export function getCachedAdminUser(): any | null {
  try {
    const raw = localStorage.getItem(ADMIN_USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearAdminSession(): void {
  try {
    localStorage.removeItem(ADMIN_TOKEN_KEY);
    localStorage.removeItem(ADMIN_USER_KEY);
  } catch {}
}

export async function apiRequest<T = any>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const token = getAdminToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers as Record<string, string> || {}),
  };

  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && !endpoint.includes('/admin/login')) {
      clearAdminSession();
    }
    const error: any = new Error(data?.message || `HTTP error! status: ${response.status}`);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}

export async function loginAdminApi(credentials: { email: string; password: string }): Promise<any> {
  const res = await apiRequest<any>('/admin/login', {
    method: 'POST',
    body: JSON.stringify(credentials),
  });
  if (res?.data?.token) {
    setAdminSession(res.data.token, res.data.admin);
  }
  return res;
}

export async function getAdminSessionApi(): Promise<any> {
  return apiRequest<any>('/admin/me');
}

export function logoutAdminApi(): void {
  clearAdminSession();
}

export interface Astrologer {
  _id?: string;
  name: string;
  prefix?: string;
  type: 'verified' | 'ai';
  avatarUrl: string;
  isVerified: boolean;
  isTopRated: boolean;
  isOnline: boolean;
  skills: string[];
  categories: string[];
  languages: string[];
  experienceYears: number;
  rating: number;
  reviewCount: number;
  pricePerMin: number;
  isFree: boolean;
  callEnabled: boolean;
  chatEnabled: boolean;
}

export interface Product {
  _id?: string;
  title: string;
  subtitle: string;
  category: string;
  price: number;
  originalPrice?: number;
  discountPercentage?: number;
  inStock: boolean;
  stockCount: number;
  badge?: string;
  rating: number;
  reviewCount: number;
  imageUrl: string;
}

export interface IPriceTier {
  id: string;
  name: string;
  basePrice: number;
  offerPrice: number;
  enabled: boolean;
}

export interface IPujaSlot {
  id: string;
  date: string;
  time: string;
  pujaStartDate?: string;
  pujaStartTime?: string;
  bookingEndDate?: string;
  bookingEndTime?: string;
  capacity: string;
  pandit: string;
  state: 'Open' | 'Full';
}

export interface IPaidAddOn {
  id: string;
  name: string;
  detail: string;
  price: number;
  active: boolean;
}

export interface IPujaConfig {
  _id?: string;
  pujaId: string;
  title: string;
  subtitle: string;
  category?: string;
  cover?: string;
  images?: string[];
  inclusions?: string;
  supportWhatsApp?: string;
  associatedPandit?: string;
  devoteeTypes?: string;
  startsFrom?: number;
  nextSlot?: string;
  bookings?: number;
  visibility?: 'Published' | 'Featured' | 'Scheduled' | 'Draft' | string;
  priceTiers: IPriceTier[];
  slots: IPujaSlot[];
  addOns: IPaidAddOn[];
  publishing: {
    showInFeatured: boolean;
    acceptBookings: boolean;
    listingStatus: string;
  };
}

export function checkApiHealth() {
  return apiRequest('/health');
}

export function getAstrologers(type?: 'verified' | 'ai') {
  return apiRequest(`/astrologers${type ? `?type=${type}` : ''}`);
}

export function getProducts(category?: string) {
  return apiRequest(`/products${category ? `?category=${category}` : ''}`);
}

export function getPujaBookings() {
  return apiRequest('/puja-bookings');
}

export function getAdminPujaConfig(id?: string) {
  return apiRequest<any>(`/admin/puja-config${id ? `?id=${encodeURIComponent(id)}` : ''}`);
}

export function updateAdminPujaConfig(data: Partial<IPujaConfig>) {
  return apiRequest<any>('/admin/puja-config', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function getAdminAbandonedCarts() {
  return apiRequest<any>('/cart/admin/abandoned');
}

export function actionAdminAbandonedCart(id: string, action: string) {
  return apiRequest<any>(`/cart/admin/abandoned/${encodeURIComponent(id)}/action`, {
    method: 'POST',
    body: JSON.stringify({ action }),
  });
}

export function getAdminOverviewMetrics() {
  return apiRequest<any>('/admin/overview');
}

export function getPanditDetails() {
  return apiRequest<any>('/admin/pandits/default');
}

export function updatePanditStatus(data: { applicationStatus: string; allowedToReceiveBooking: boolean }) {
  return apiRequest<any>('/admin/pandits/default/status', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function getOperationalPujaBooking(id?: string) {
  return apiRequest<any>(`/admin/orders/puja-operational${id ? `?id=${encodeURIComponent(id)}` : ''}`);
}

export function getProductOrderShipping(id?: string) {
  return apiRequest<any>(`/admin/orders/product-shipping${id ? `?id=${encodeURIComponent(id)}` : ''}`);
}

export function getProductInventory(type?: string) {
  const query = type && type !== 'all' ? `?type=${encodeURIComponent(type)}` : '';
  return apiRequest<any>(`/admin/inventory${query}`);
}

export function getAdminPujaCatalogue() {
  return apiRequest<any>('/admin/puja-catalogue');
}

export function createAdminPuja(data: any) {
  return apiRequest<any>('/admin/puja-catalogue', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateOperationalPujaBookingStatus(data: {
  bookingId?: string;
  status?: string;
  currentStep?: number;
  proofVideoUrl?: string;
  sentOnWhatsapp?: boolean;
}) {
  return apiRequest<any>('/admin/orders/puja-operational/status', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function getProductDiscounts(sku?: string) {
  return apiRequest<any>(`/admin/products/discounts${sku ? `?sku=${encodeURIComponent(sku)}` : ''}`);
}

export function updateProductDiscounts(data: any) {
  return apiRequest<any>('/admin/products/discounts', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function getPanditsDirectory() {
  return apiRequest<any>('/admin/pandits');
}

export function getAdminOrdersOverview() {
  return apiRequest<any>('/admin/orders');
}

export function updateProductShippingStatus(data: { orderId?: string; status?: string; awbTracking?: string; courierPartner?: string; trackingLink?: string; isTrackingAlert?: boolean; isTrackingSave?: boolean }) {
  return apiRequest<any>('/admin/orders/product-shipping/status', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function getHomepageBanners() {
  return apiRequest<any>('/admin/marketing/banners');
}

export function updateHomepageBanners(data: any) {
  return apiRequest<any>('/admin/marketing/banners', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function getHomepageCampaigns() {
  return apiRequest<any>('/admin/marketing/campaigns');
}

export function updateHomepageCampaigns(data: any) {
  return apiRequest<any>('/admin/marketing/campaigns', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function getAdminAstrologers() {
  return apiRequest<any>('/admin/astrologers');
}

export function verifyAdminAstrologer(id: string, data: { isVerified?: boolean; status?: string; decision?: string }) {
  return apiRequest<any>(`/admin/astrologers/${id}/decision`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deleteAdminAstrologer(id: string) {
  return apiRequest<any>(`/admin/astrologers/${id}`, {
    method: 'DELETE',
  });
}

export function createAdminProduct(data: any) {
  return apiRequest<any>('/products', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function getDailyTransactions() {
  return apiRequest<any>('/admin/transactions');
}

export function getAdminUsers(params?: { search?: string; status?: string; activity?: string }) {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.status) query.append('status', params.status);
  if (params?.activity) query.append('activity', params.activity);
  const qStr = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/admin/users${qStr}`);
}

export function updateAdminUserStatus(id: string, status: 'Active' | 'Suspended' | 'Banned') {
  return apiRequest<any>(`/admin/users/${id}/status`, {
    method: 'PUT',
    body: JSON.stringify({ status }),
  });
}

export function deleteAdminUser(id: string) {
  return apiRequest<any>(`/admin/users/${id}`, {
    method: 'DELETE',
  });
}

export function adjustAdminUserWallet(
  id: string,
  amount: number,
  note: string,
  type: 'credit' | 'debit' = 'credit'
) {
  return apiRequest<any>(`/admin/users/${id}/wallet-adjust`, {
    method: 'POST',
    body: JSON.stringify({ amount, note, type }),
  });
}

export function getAdminUserActivity(id: string) {
  return apiRequest<any>(`/admin/users/${id}/activity`);
}

// Daily Rashifal & Cron Management
export function getAdminRashifalCronStatus() {
  return apiRequest<any>('/admin/astrology/rashifal/cron-status');
}

export function getAdminDailyRashifalList(params?: {
  date?: string;
  sign?: string;
  offset?: number | string;
  page?: number;
  limit?: number;
}) {
  const query = new URLSearchParams();
  if (params?.date) query.append('date', params.date);
  if (params?.sign) query.append('sign', params.sign);
  if (params?.offset !== undefined && params?.offset !== '') query.append('offset', String(params.offset));
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/admin/astrology/rashifal/list${qs}`);
}

export function triggerAdminRashifalCron() {
  return apiRequest<any>('/admin/astrology/rashifal/trigger', {
    method: 'POST',
  });
}

// User Personal Rashifal Requests Management
export function getAdminUserRashifalList(params?: { search?: string; page?: number; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/admin/astrology/rashifal/users${qs}`);
}

export function deleteAdminUserRashifal(id: string) {
  return apiRequest<any>(`/admin/astrology/rashifal/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// User Kundli Match (Ashtakoot Milan) Management
export function getAdminKundliMatchList(params?: { search?: string }) {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/admin/astrology/kundli-matches${qs}`);
}

export function deleteAdminKundliMatch(id: string) {
  return apiRequest<any>(`/admin/astrology/kundli-matches/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// AI Astrology Chats Management
export function getAdminAiChatsList(params?: {
  search?: string;
  status?: 'all' | 'unlocked' | 'trial';
  astrologer?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.status && params.status !== 'all') query.append('status', params.status);
  if (params?.astrologer && params.astrologer !== 'all') query.append('astrologer', params.astrologer);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/admin/astrology/ai-chats${qs}`);
}

export function getAdminAiChatById(id: string) {
  return apiRequest<any>(`/admin/astrology/ai-chats/${encodeURIComponent(id)}`);
}

export function deleteAdminAiChat(id: string) {
  return apiRequest<any>(`/admin/astrology/ai-chats/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// Palm Reading Scans & Reports Management
export function getAdminPalmReadingsList(params?: {
  search?: string;
  handSide?: 'all' | 'left' | 'right';
}) {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.handSide && params.handSide !== 'all') query.append('handSide', params.handSide);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/admin/astrology/palm-readings${qs}`);
}

export function getAdminPalmReadingById(id: string) {
  return apiRequest<any>(`/admin/astrology/palm-readings/${encodeURIComponent(id)}`);
}

export function deleteAdminPalmReading(id: string) {
  return apiRequest<any>(`/admin/astrology/palm-readings/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// User Kundli Management
export function getAdminKundliList(params?: { search?: string; page?: number; limit?: number }) {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/admin/astrology/kundli/list${qs}`);
}

export function getAdminKundliById(id: string) {
  return apiRequest<any>(`/admin/astrology/kundli/${id}`);
}

export function deleteAdminKundli(id: string) {
  return apiRequest<any>(`/admin/astrology/kundli/${id}`, {
    method: 'DELETE',
  });
}

// Consultations (Chats, Audio Calls, Video Calls) Management
export function getAdminConsultations(params?: {
  channel?: string;
  status?: string;
  search?: string;
  astrologerName?: string;
}) {
  const query = new URLSearchParams();
  if (params?.channel) query.append('channel', params.channel);
  if (params?.status) query.append('status', params.status);
  if (params?.search) query.append('search', params.search);
  if (params?.astrologerName) query.append('astrologerName', params.astrologerName);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/consultations/admin/all${qs}`);
}

export function getAdminConsultationDetail(id: string) {
  return apiRequest<any>(`/consultations/${id}`);
}

// Devotee & Astrologer Feedback & Suggestions Management
export interface AdminFeedbackItem {
  id: string;
  userId: string;
  userName: string;
  userPhone: string;
  userEmail?: string;
  userRole?: 'devotee' | 'astrologer';
  type: 'feedback' | 'suggestion';
  category: string;
  rating: number;
  message: string;
  status: 'New' | 'Reviewed' | 'Resolved';
  adminNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export function getAdminFeedbacks(params?: {
  type?: string;
  status?: string;
  category?: string;
  role?: string;
  search?: string;
}) {
  const query = new URLSearchParams();
  if (params?.type && params.type !== 'All') query.append('type', params.type);
  if (params?.status && params.status !== 'All') query.append('status', params.status);
  if (params?.category && params.category !== 'All') query.append('category', params.category);
  if (params?.role && params.role !== 'All') query.append('role', params.role);
  if (params?.search) query.append('search', params.search);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/feedback/admin${qs}`);
}

export function updateAdminFeedbackStatus(
  id: string,
  data: { status?: 'New' | 'Reviewed' | 'Resolved'; adminNotes?: string }
) {
  return apiRequest<any>(`/feedback/admin/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(data),
  });
}





