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

export function getAdminPujaConfig() {
  return apiRequest<any>('/admin/puja-config');
}

export function updateAdminPujaConfig(data: Partial<IPujaConfig>) {
  return apiRequest<any>('/admin/puja-config', {
    method: 'PUT',
    body: JSON.stringify(data),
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

export function getProductInventory() {
  return apiRequest<any>('/admin/inventory');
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

export function updateOperationalPujaBookingStatus(data: { status: string; currentStep: number }) {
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

export function updateProductShippingStatus(data: { status: string; awbTracking?: string; courierPartner?: string }) {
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

export function createAdminProduct(data: any) {
  return apiRequest<any>('/products', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}


