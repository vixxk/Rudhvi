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

function appendDateQueryParams(
  query: URLSearchParams,
  params?: { from?: string; to?: string; fromYmd?: string; toYmd?: string }
) {
  if (params?.from) query.set('from', params.from);
  if (params?.to) query.set('to', params.to);
  if (params?.fromYmd) query.set('fromYmd', params.fromYmd);
  if (params?.toYmd) query.set('toYmd', params.toYmd);
}

export function getAdminOverviewMetrics(params?: { from?: string; to?: string }) {
  const query = new URLSearchParams();
  appendDateQueryParams(query, params);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/admin/overview${qs}`);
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

export function getOperationalPujaBooking(id?: string, moduleType?: 'puja' | 'chadhava') {
  const params = new URLSearchParams();
  if (id) params.set('id', id);
  if (moduleType) params.set('moduleType', moduleType);
  const qs = params.toString();
  return apiRequest<any>(`/admin/orders/puja-operational${qs ? `?${qs}` : ''}`);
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
  fulfilmentStatus?: string;
  currentStep?: number;
  proofVideoUrl?: string;
  proofImageUrl?: string;
  sentOnWhatsapp?: boolean;
  courierPartner?: string;
  awbTracking?: string;
  trackingLink?: string;
  statusNote?: string;
  isTrackingSave?: boolean;
  isTrackingAlert?: boolean;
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

export function getAdminOrdersOverview(params?: { from?: string; to?: string }) {
  const query = new URLSearchParams();
  appendDateQueryParams(query, params);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/admin/orders${qs}`);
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
  from?: string;
  to?: string;
  fromYmd?: string;
  toYmd?: string;
}) {
  const query = new URLSearchParams();
  if (params?.date) query.append('date', params.date);
  if (params?.sign) query.append('sign', params.sign);
  if (params?.offset !== undefined && params?.offset !== '') query.append('offset', String(params.offset));
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  appendDateQueryParams(query, params);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/admin/astrology/rashifal/list${qs}`);
}

export function triggerAdminRashifalCron() {
  return apiRequest<any>('/admin/astrology/rashifal/trigger', {
    method: 'POST',
  });
}

// User Personal Rashifal Requests Management
export function getAdminUserRashifalList(params?: {
  search?: string;
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  appendDateQueryParams(query, params);
  const qs = query.toString() ? `?${query.toString()}` : '';
  return apiRequest<any>(`/admin/astrology/rashifal/users${qs}`);
}

export function deleteAdminUserRashifal(id: string) {
  return apiRequest<any>(`/admin/astrology/rashifal/users/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

// User Kundli Match (Ashtakoot Milan) Management
export function getAdminKundliMatchList(params?: { search?: string; from?: string; to?: string }) {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  appendDateQueryParams(query, params);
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
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.status && params.status !== 'all') query.append('status', params.status);
  if (params?.astrologer && params.astrologer !== 'all') query.append('astrologer', params.astrologer);
  appendDateQueryParams(query, params);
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
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.handSide && params.handSide !== 'all') query.append('handSide', params.handSide);
  appendDateQueryParams(query, params);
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
export function getAdminKundliList(params?: {
  search?: string;
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();
  if (params?.search) query.append('search', params.search);
  if (params?.page) query.append('page', String(params.page));
  if (params?.limit) query.append('limit', String(params.limit));
  appendDateQueryParams(query, params);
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
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();
  if (params?.channel) query.append('channel', params.channel);
  if (params?.status) query.append('status', params.status);
  if (params?.search) query.append('search', params.search);
  if (params?.astrologerName) query.append('astrologerName', params.astrologerName);
  appendDateQueryParams(query, params);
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
  from?: string;
  to?: string;
}) {
  const query = new URLSearchParams();
  if (params?.type && params.type !== 'All') query.append('type', params.type);
  if (params?.status && params.status !== 'All') query.append('status', params.status);
  if (params?.category && params.category !== 'All') query.append('category', params.category);
  if (params?.role && params.role !== 'All') query.append('role', params.role);
  if (params?.search) query.append('search', params.search);
  appendDateQueryParams(query, params);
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

// ================= MODULAR ONLINE PUJA & CHADHAVA APIs =================

export type PujaModuleType = 'puja' | 'chadhava';
export type ChadhavaBillingCycle = 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly';

export interface IModuleCategory {
  _id?: string;
  moduleType: PujaModuleType;
  name: string;
  slug: string;
  sortOrder: number;
  active: boolean;
}

export interface IModulePackage {
  _id?: string;
  moduleType: PujaModuleType;
  packageName: string;
  price: number;
  image: string;
  packageDescription: string;
  devoteeCount: number;
  packageBadge?: string;
  oneTimeEnabled?: boolean;
  oneTimePrice?: number;
  subscriptionEnabled?: boolean;
  subscriptionPrice?: number;
  billingCycle?: ChadhavaBillingCycle;
  subscriptionBadge?: string;
  active: boolean;
  sortOrder?: number;
}

export interface IModuleAddOn {
  _id?: string;
  moduleType: PujaModuleType;
  name: string;
  image: string;
  description?: string;
  price: number;
  badge?: string;
  active: boolean;
}

export type AddOnComboDiscountType = 'combo_price' | 'percentage' | 'flat';

export interface IModuleAddOnGroup {
  _id?: string;
  moduleType: PujaModuleType;
  groupName: string;
  addOnIds: string[];
  comboDiscountEnabled?: boolean;
  discountType?: AddOnComboDiscountType;
  discountValue?: number;
  badge?: string;
  active: boolean;
}

export interface IModuleSettings {
  moduleType: PujaModuleType;
  defaultSupportWhatsApp: string;
  listPage: {
    pageTitle?: string;
    pageSubtitle?: string;
    bannerUrl: string;
    bannerTitle?: string;
    bannerSubtitle?: string;
    steps: Array<{ id: string; icon: string; title: string; description: string }>;
    showBookForSection: boolean;
    helpModal?: {
      title?: string;
      kicker?: string;
      subtitle?: string;
      description?: string;
      points?: Array<{ id: string; icon: string; title: string; description: string }>;
    };
  };
  detailsPage: {
    promiseSteps: Array<{ id: string; icon: string; title: string; description: string }>;
    pastVideos: Array<{ id: string; title: string; videoUrl: string; thumbnailUrl?: string }>;
    testimonials: Array<{ id: string; name: string; location?: string; rating?: number; comment: string; avatarUrl?: string }>;
    faqs: Array<{ id: string; question: string; answer: string }>;
  };
  checkoutModal?: {
    emoji?: string;
    badgeIcon?: string;
    badgeText?: string;
    title?: string;
    offeringsSectionLabel?: string;
    offeringsIcon?: string;
    devoteesSectionLabel?: string;
    contactSectionLabel?: string;
    totalLabel?: string;
    dateLabel?: string;
    trustText?: string;
    reviewButtonLabel?: string;
    confirmButtonLabel?: string;
  };
}

export function getPujaModuleCategories(moduleType: PujaModuleType) {
  return apiRequest<any>(`/admin/puja-module/categories?moduleType=${moduleType}`);
}

export function createPujaModuleCategory(data: { moduleType: PujaModuleType; name: string; sortOrder?: number; active?: boolean }) {
  return apiRequest<any>('/admin/puja-module/categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updatePujaModuleCategory(id: string, data: Partial<IModuleCategory>) {
  return apiRequest<any>(`/admin/puja-module/categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deletePujaModuleCategory(id: string) {
  return apiRequest<any>(`/admin/puja-module/categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function getPujaModulePackages(moduleType: PujaModuleType) {
  return apiRequest<any>(`/admin/puja-module/packages?moduleType=${moduleType}`);
}

export function createPujaModulePackage(data: Partial<IModulePackage>) {
  return apiRequest<any>('/admin/puja-module/packages', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updatePujaModulePackage(id: string, data: Partial<IModulePackage>) {
  return apiRequest<any>(`/admin/puja-module/packages/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deletePujaModulePackage(id: string) {
  return apiRequest<any>(`/admin/puja-module/packages/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function getPujaModuleAddOns(moduleType: PujaModuleType) {
  return apiRequest<any>(`/admin/puja-module/addons?moduleType=${moduleType}`);
}

export function createPujaModuleAddOn(data: Partial<IModuleAddOn>) {
  return apiRequest<any>('/admin/puja-module/addons', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updatePujaModuleAddOn(id: string, data: Partial<IModuleAddOn>) {
  return apiRequest<any>(`/admin/puja-module/addons/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deletePujaModuleAddOn(id: string) {
  return apiRequest<any>(`/admin/puja-module/addons/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function createPujaModuleAddOnGroup(data: Partial<IModuleAddOnGroup>) {
  return apiRequest<any>('/admin/puja-module/addon-groups', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updatePujaModuleAddOnGroup(id: string, data: Partial<IModuleAddOnGroup>) {
  return apiRequest<any>(`/admin/puja-module/addon-groups/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deletePujaModuleAddOnGroup(id: string) {
  return apiRequest<any>(`/admin/puja-module/addon-groups/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function getPujaModuleSettings(moduleType: PujaModuleType) {
  return apiRequest<any>(`/admin/puja-module/settings?moduleType=${moduleType}`);
}

export function updatePujaModuleSettings(moduleType: PujaModuleType, data: Partial<IModuleSettings>) {
  return apiRequest<any>(`/admin/puja-module/settings?moduleType=${moduleType}`, {
    method: 'PUT',
    body: JSON.stringify({ ...data, moduleType }),
  });
}

export function getPujaModuleItems(moduleType: PujaModuleType) {
  return apiRequest<any>(`/admin/puja-module/items?moduleType=${moduleType}`);
}

export function getPujaModuleItem(id: string) {
  return apiRequest<any>(`/admin/puja-module/items/${encodeURIComponent(id)}`);
}

export function createPujaModuleItem(data: any) {
  return apiRequest<any>('/admin/puja-module/items', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updatePujaModuleItem(id: string, data: any) {
  return apiRequest<any>(`/admin/puja-module/items/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deletePujaModuleItem(id: string) {
  return apiRequest<any>(`/admin/puja-module/items/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function togglePujaModuleItemFeatured(id: string, featuredOnHome?: boolean) {
  return apiRequest<any>(`/admin/puja-module/items/${encodeURIComponent(id)}/featured`, {
    method: 'PATCH',
    body: JSON.stringify({ featuredOnHome }),
  });
}

export function getAdminChadhavaSubscriptions() {
  return apiRequest<any>('/admin/chadhava-subscriptions');
}

// ================= STORE PRODUCT DETAILS, SETTINGS & COUPONS =================

export function getAdminProductById(id: string) {
  return apiRequest<any>(`/products/${encodeURIComponent(id)}`);
}

export function updateAdminProduct(id: string, data: any) {
  return apiRequest<any>(`/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deleteAdminProduct(id: string) {
  return apiRequest<any>(`/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export interface IStoreCategoryRecord {
  _id?: string;
  name: string;
  slug: string;
  imageUrl: string;
  storeType: 'puja_samagri' | 'spiritual_store' | 'both';
  sortOrder: number;
  active: boolean;
  showInApp: boolean;
  productCount?: number;
  products?: any[];
}

export function getStoreCategoriesApi(includeHidden = true) {
  return apiRequest<any>(`/products/categories${includeHidden ? '?includeHidden=true' : ''}`);
}

export function getAdminStoreCategoriesApi() {
  return apiRequest<any>('/admin/store-categories');
}

export function createAdminStoreCategoryApi(data: Partial<IStoreCategoryRecord> & { productIds?: string[] }) {
  return apiRequest<any>('/admin/store-categories', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateAdminStoreCategoryApi(id: string, data: Partial<IStoreCategoryRecord>) {
  return apiRequest<any>(`/admin/store-categories/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function updateAdminStoreCategoryProductsApi(
  id: string,
  data: {
    productIds: string[];
    fallbackCategory?: string;
    productUpdates?: Array<{ id: string; title?: string; price?: number; inStock?: boolean; stockCount?: number }>;
  }
) {
  return apiRequest<any>(`/admin/store-categories/${encodeURIComponent(id)}/products`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function deleteAdminStoreCategoryApi(id: string) {
  return apiRequest<any>(`/admin/store-categories/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function getStoreSettingsApi() {
  return apiRequest<any>('/admin/store-settings');
}

export function globalSearchAdminApi(query: string, category = 'All', limit = 100) {
  const qs = new URLSearchParams();
  if (query.trim()) qs.set('q', query.trim());
  if (category && category !== 'All') qs.set('category', category);
  qs.set('limit', String(limit));
  return apiRequest<any>(`/admin/global-search?${qs.toString()}`);
}

export function updateStoreSettingsApi(data: any) {
  return apiRequest<any>('/admin/store-settings', {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export type CouponDiscountType =
  | 'percentage'
  | 'flat'
  | 'free_product'
  | 'free_shipping'
  | 'buy_x_get_y';

export type CouponAppliesTo =
  | 'all_products'
  | 'specific_products'
  | 'specific_categories'
  | 'pujas'
  | 'chadhava';

export type CouponUserEligibility = 'all' | 'first_order' | 'specific_users';

export interface ICouponRecord {
  _id?: string;
  code: string;
  discountType: CouponDiscountType;
  discountValue: number;
  maxDiscountCap?: number;
  minOrderValue?: number;
  freeProductId?: string;
  freeProductTitle?: string;
  freeProductImage?: string;
  buyQty?: number;
  getQty?: number;
  appliesTo: CouponAppliesTo;
  applicableProductIds: string[];
  applicableCategories: string[];
  validFrom?: string | null;
  validTo?: string | null;
  totalUsageLimit?: number;
  usedCount?: number;
  perUserUsageLimit?: number;
  userEligibility: CouponUserEligibility;
  eligibleUserIds: string[];
  active: boolean;
}

export function getAdminCoupons() {
  return apiRequest<any>('/admin/coupons');
}

export function createAdminCoupon(data: Partial<ICouponRecord>) {
  return apiRequest<any>('/admin/coupons', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export function updateAdminCoupon(id: string, data: Partial<ICouponRecord>) {
  return apiRequest<any>(`/admin/coupons/${encodeURIComponent(id)}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export function toggleAdminCoupon(id: string, active?: boolean) {
  return apiRequest<any>(`/admin/coupons/${encodeURIComponent(id)}/toggle`, {
    method: 'PATCH',
    body: JSON.stringify({ active }),
  });
}

export function deleteAdminCoupon(id: string) {
  return apiRequest<any>(`/admin/coupons/${encodeURIComponent(id)}`, {
    method: 'DELETE',
  });
}

export function getRevisionSeedStatus() {
  return apiRequest<any>('/admin/seed-revision-demo/status');
}

export function runRevisionSeedOnce() {
  return apiRequest<any>('/admin/seed-revision-demo', {
    method: 'POST',
  });
}








// =========================================================================
// ADMIN CASHFREE PAYMENTS, SETTINGS, WALLET PLANS & ASTROLOGER PAYOUTS
// =========================================================================

export async function getAdminPayments(params?: {
  status?: string;
  purpose?: string;
  search?: string;
  page?: number;
  limit?: number;
  from?: string;
  to?: string;
}) {
  const qs = new URLSearchParams();
  if (params?.status && params.status !== 'ALL') qs.set('status', params.status);
  if (params?.purpose && params.purpose !== 'ALL') qs.set('purpose', params.purpose);
  if (params?.search) qs.set('search', params.search);
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  appendDateQueryParams(qs, params);
  const query = qs.toString();
  return apiRequest<any>(`/admin/payments${query ? `?${query}` : ''}`);
}

export async function getAdminPaymentDetails(paymentOrderId: string) {
  return apiRequest<any>(`/admin/payments/${encodeURIComponent(paymentOrderId)}`);
}

export async function reconcileAdminPayment(paymentOrderId: string) {
  return apiRequest<any>(`/admin/payments/${encodeURIComponent(paymentOrderId)}/reconcile`, {
    method: 'POST',
  });
}

export async function issueAdminPaymentRefund(
  paymentOrderId: string,
  payload: { amount: number; reason?: string; refundTo?: 'gateway' | 'wallet' }
) {
  return apiRequest<any>(`/admin/payments/${encodeURIComponent(paymentOrderId)}/refund`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function syncAdminRefundStatus(paymentOrderId: string, refundId: string) {
  return apiRequest<any>(
    `/admin/payments/${encodeURIComponent(paymentOrderId)}/refunds/${encodeURIComponent(refundId)}/sync`,
    { method: 'POST' }
  );
}

export async function getAdminPaymentSettings() {
  return apiRequest<any>('/admin/payments/settings');
}

export async function updateAdminPaymentSettings(payload: any) {
  return apiRequest<any>('/admin/payments/settings', {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function testCashfreeGatewayConnection() {
  return apiRequest<any>('/admin/payments/test-gateway', {
    method: 'POST',
  });
}

export async function getAdminWalletPlans() {
  return apiRequest<any>('/admin/wallet-plans');
}

export async function createAdminWalletPlan(payload: any) {
  return apiRequest<any>('/admin/wallet-plans', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export async function updateAdminWalletPlan(planId: string, payload: any) {
  return apiRequest<any>(`/admin/wallet-plans/${encodeURIComponent(planId)}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}

export async function deleteAdminWalletPlan(planId: string) {
  return apiRequest<any>(`/admin/wallet-plans/${encodeURIComponent(planId)}`, {
    method: 'DELETE',
  });
}

export async function getAdminAstrologerPayouts(
  statusOrParams?: string | { status?: string; from?: string; to?: string }
) {
  const qs = new URLSearchParams();
  const status = typeof statusOrParams === 'string' ? statusOrParams : statusOrParams?.status;
  if (status && status !== 'ALL') qs.set('status', status);
  if (typeof statusOrParams === 'object' && statusOrParams) {
    appendDateQueryParams(qs, statusOrParams);
  }
  const query = qs.toString();
  return apiRequest<any>(`/admin/payouts${query ? `?${query}` : ''}`);
}

export async function processAdminAstrologerPayout(
  payoutId: string,
  payload: {
    status: 'PROCESSING' | 'PAID' | 'REJECTED' | 'FAILED';
    utrReference?: string;
    adminNote?: string;
  }
) {
  return apiRequest<any>(`/admin/payouts/${encodeURIComponent(payoutId)}/process`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
}
