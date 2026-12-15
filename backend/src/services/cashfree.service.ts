import crypto from 'crypto';
import { env } from '../config/env';

export interface CashfreeCustomerDetails {
  customer_id: string;
  customer_name?: string;
  customer_email?: string;
  customer_phone: string;
}

export interface CashfreeCreateOrderInput {
  orderId: string;
  orderAmount: number;
  orderCurrency?: string;
  customerDetails: CashfreeCustomerDetails;
  returnUrl?: string;
  notifyUrl?: string;
  paymentMethods?: string;
  orderNote?: string;
  orderTags?: Record<string, string>;
  expiryHours?: number;
}

export interface CashfreeCreateLinkInput {
  linkId: string;
  linkAmount: number;
  linkCurrency?: string;
  linkPurpose: string;
  customerDetails: {
    customer_name: string;
    customer_email: string;
    customer_phone: string;
  };
  returnUrl?: string;
  notifyUrl?: string;
}

export interface CashfreeCreateRefundInput {
  orderId: string;
  refundAmount: number;
  refundId: string;
  refundNote?: string;
  refundSpeed?: 'STANDARD' | 'INSTANT';
}

export interface CashfreeApiError extends Error {
  statusCode?: number;
  gatewayPayload?: any;
}

function getHeaders(): Record<string, string> {
  return {
    'Content-Type': 'application/json',
    'x-api-version': env.CASHFREE_API_VERSION || '2025-01-01',
    'x-client-id': env.CASHFREE_APP_ID,
    'x-client-secret': env.CASHFREE_SECRET_KEY,
  };
}

function assertConfigured(): void {
  if (!env.CASHFREE_APP_ID || !env.CASHFREE_SECRET_KEY) {
    const err: CashfreeApiError = new Error(
      'Cashfree credentials (CASHFREE_APP_ID / CASHFREE_SECRET_KEY) are not configured on the server.'
    );
    err.statusCode = 500;
    throw err;
  }
}

export function sanitizeCustomerPhone(rawPhone?: string): string {
  const digits = String(rawPhone || '').replace(/\D/g, '');
  if (digits.length >= 10) {
    return digits.slice(-10);
  }
  return '9999999999';
}

export function sanitizeCustomerEmail(rawEmail?: string, fallbackId = 'devotee'): string {
  const trimmed = String(rawEmail || '').trim().toLowerCase();
  if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return trimmed;
  }
  const safeId = String(fallbackId || 'devotee').replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 20) || 'devotee';
  return `${safeId}@rudhvi.app`;
}

export function sanitizeCustomerId(rawUserId?: string): string {
  const cleaned = String(rawUserId || 'default_user').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 48);
  return cleaned || 'default_user';
}

async function cashfreeRequest<T = any>(
  method: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE',
  path: string,
  body?: Record<string, any>
): Promise<T> {
  assertConfigured();
  const url = `${env.CASHFREE_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const response = await fetch(url, {
    method,
    headers: getHeaders(),
    body: body ? JSON.stringify(body) : undefined,
  });

  const text = await response.text();
  let data: any = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = { rawText: text };
  }

  if (!response.ok) {
    const err: CashfreeApiError = new Error(
      data?.message || data?.error_description || `Cashfree API error (${response.status})`
    );
    err.statusCode = response.status;
    err.gatewayPayload = data;
    throw err;
  }

  return data as T;
}

export function formatPaymentMethodLabel(payment?: any): string {
  if (!payment) return 'Cashfree';
  const group = String(payment.payment_group || '').toLowerCase();
  const methodObj = payment.payment_method || {};
  if (group === 'upi' || methodObj.upi) {
    const channel = methodObj.upi?.channel ? ` (${String(methodObj.upi.channel).toUpperCase()})` : '';
    return `UPI${channel}`;
  }
  if (group === 'credit_card' || group === 'debit_card' || methodObj.card) {
    const net = methodObj.card?.card_network ? String(methodObj.card.card_network).toUpperCase() : 'Card';
    const type = methodObj.card?.card_type ? ` ${methodObj.card.card_type}` : '';
    return `${net}${type}`.trim();
  }
  if (group === 'net_banking' || methodObj.netbanking) {
    const bank = methodObj.netbanking?.netbanking_bank_name || 'NetBanking';
    return `NetBanking (${bank})`;
  }
  if (group === 'wallet' || methodObj.app) {
    const provider = methodObj.app?.provider || 'Wallet';
    return `Wallet (${provider})`;
  }
  return payment.payment_group ? String(payment.payment_group).toUpperCase() : 'Cashfree';
}

export const CashfreeService = {
  getConfigSummary() {
    const appId = env.CASHFREE_APP_ID || '';
    const maskedId =
      appId.length > 10 ? `${appId.slice(0, 8)}...${appId.slice(-4)}` : appId ? 'Configured' : 'Missing';
    return {
      configured: Boolean(env.CASHFREE_APP_ID && env.CASHFREE_SECRET_KEY),
      environment: env.CASHFREE_ENV,
      baseUrl: env.CASHFREE_BASE_URL,
      apiVersion: env.CASHFREE_API_VERSION,
      clientIdMasked: maskedId,
    };
  },

  async createOrder(input: CashfreeCreateOrderInput) {
    const payload: Record<string, any> = {
      order_id: input.orderId,
      order_amount: Number(input.orderAmount.toFixed(2)),
      order_currency: input.orderCurrency || 'INR',
      customer_details: {
        customer_id: sanitizeCustomerId(input.customerDetails.customer_id),
        customer_name: String(input.customerDetails.customer_name || 'Rudhvi Devotee').slice(0, 90),
        customer_email: sanitizeCustomerEmail(
          input.customerDetails.customer_email,
          input.customerDetails.customer_id
        ),
        customer_phone: sanitizeCustomerPhone(input.customerDetails.customer_phone),
      },
      order_meta: {},
    };

    if (input.returnUrl && /^https:\/\//i.test(input.returnUrl)) {
      payload.order_meta.return_url = input.returnUrl;
    }
    if (input.notifyUrl && /^https:\/\//i.test(input.notifyUrl)) {
      payload.order_meta.notify_url = input.notifyUrl;
    }
    if (input.paymentMethods) {
      payload.order_meta.payment_methods = input.paymentMethods;
    }
    if (Object.keys(payload.order_meta).length === 0) {
      delete payload.order_meta;
    }
    if (input.orderNote) {
      payload.order_note = String(input.orderNote).slice(0, 200);
    }
    if (input.orderTags && Object.keys(input.orderTags).length > 0) {
      payload.order_tags = input.orderTags;
    }
    if (input.expiryHours && input.expiryHours > 0) {
      const exp = new Date(Date.now() + input.expiryHours * 3600 * 1000);
      payload.order_expiry_time = exp.toISOString();
    }

    return cashfreeRequest('POST', '/orders', payload);
  },

  async getOrder(orderId: string) {
    return cashfreeRequest('GET', `/orders/${encodeURIComponent(orderId)}`);
  },

  async getOrderPayments(orderId: string): Promise<any[]> {
    const res = await cashfreeRequest<any[]>('GET', `/orders/${encodeURIComponent(orderId)}/payments`);
    return Array.isArray(res) ? res : [];
  },

  async terminateOrder(orderId: string) {
    return cashfreeRequest('PATCH', `/orders/${encodeURIComponent(orderId)}`, {
      order_status: 'TERMINATED',
    });
  },

  async createPaymentLink(input: CashfreeCreateLinkInput) {
    const payload: Record<string, any> = {
      link_id: input.linkId,
      link_amount: Number(input.linkAmount.toFixed(2)),
      link_currency: input.linkCurrency || 'INR',
      link_purpose: String(input.linkPurpose || 'Rudhvi Sacred Payment').slice(0, 200),
      customer_details: {
        customer_name: String(input.customerDetails.customer_name || 'Rudhvi Devotee').slice(0, 90),
        customer_email: sanitizeCustomerEmail(input.customerDetails.customer_email, input.linkId),
        customer_phone: sanitizeCustomerPhone(input.customerDetails.customer_phone),
      },
      link_meta: {},
    };
    if (input.returnUrl && /^https:\/\//i.test(input.returnUrl)) {
      payload.link_meta.return_url = input.returnUrl;
    }
    if (input.notifyUrl && /^https:\/\//i.test(input.notifyUrl)) {
      payload.link_meta.notify_url = input.notifyUrl;
    }
    if (Object.keys(payload.link_meta).length === 0) {
      delete payload.link_meta;
    }
    return cashfreeRequest('POST', '/links', payload);
  },

  async getPaymentLink(linkId: string) {
    return cashfreeRequest('GET', `/links/${encodeURIComponent(linkId)}`);
  },

  async createRefund(input: CashfreeCreateRefundInput) {
    return cashfreeRequest('POST', `/orders/${encodeURIComponent(input.orderId)}/refunds`, {
      refund_amount: Number(input.refundAmount.toFixed(2)),
      refund_id: input.refundId,
      refund_note: String(input.refundNote || 'Rudhvi Refund').slice(0, 200),
      refund_speed: input.refundSpeed || 'STANDARD',
    });
  },

  async getRefund(orderId: string, refundId: string) {
    return cashfreeRequest(
      'GET',
      `/orders/${encodeURIComponent(orderId)}/refunds/${encodeURIComponent(refundId)}`
    );
  },

  async createSubscriptionPlan(params: {
    planId: string;
    planName: string;
    recurringAmount: number;
    maxAmount?: number;
    intervalType: 'DAY' | 'WEEK' | 'MONTH' | 'YEAR';
    intervals?: number;
    maxCycles?: number;
    planNote?: string;
  }) {
    return cashfreeRequest('POST', '/plans', {
      plan_id: params.planId,
      plan_name: String(params.planName).slice(0, 40),
      plan_type: 'PERIODIC',
      plan_currency: 'INR',
      plan_recurring_amount: Number(params.recurringAmount.toFixed(2)),
      plan_max_amount: Number((params.maxAmount || params.recurringAmount).toFixed(2)),
      plan_max_cycles: params.maxCycles || 24,
      plan_intervals: params.intervals || 1,
      plan_interval_type: params.intervalType,
      plan_note: params.planNote || 'Rudhvi Recurring Chadhava Plan',
    });
  },

  async createSubscription(params: {
    subscriptionId: string;
    planId: string;
    customerId: string;
    customerName: string;
    customerEmail: string;
    customerPhone: string;
    authorizationAmount?: number;
    returnUrl?: string;
  }) {
    const payload: Record<string, any> = {
      subscription_id: params.subscriptionId,
      customer_details: {
        customer_name: String(params.customerName || 'Rudhvi Devotee').slice(0, 90),
        customer_email: sanitizeCustomerEmail(params.customerEmail, params.customerId),
        customer_phone: sanitizeCustomerPhone(params.customerPhone),
      },
      plan_details: {
        plan_id: params.planId,
      },
      authorization_details: {
        authorization_amount: Number((params.authorizationAmount || 1).toFixed(2)),
        authorization_amount_refund: true,
        payment_methods: ['upi', 'enach', 'card'],
      },
    };
    if (params.returnUrl && /^https:\/\//i.test(params.returnUrl)) {
      payload.subscription_meta = {
        return_url: params.returnUrl,
      };
    }
    return cashfreeRequest('POST', '/subscriptions', payload);
  },

  async manageSubscription(subscriptionId: string, action: 'CANCEL' | 'PAUSE' | 'ACTIVATE') {
    return cashfreeRequest('POST', `/subscriptions/${encodeURIComponent(subscriptionId)}/manage`, {
      subscription_id: subscriptionId,
      action,
    });
  },

  verifyWebhookSignature(params: {
    signature?: string;
    timestamp?: string;
    rawBody?: string;
    secretKey?: string;
    maxAgeMs?: number;
  }): { valid: boolean; reason?: string; computedSignature?: string } {
    const signature = String(params.signature || '').trim();
    const timestamp = String(params.timestamp || '').trim();
    const rawBody = typeof params.rawBody === 'string' ? params.rawBody : '';
    const secret = (params.secretKey || env.CASHFREE_WEBHOOK_SECRET || env.CASHFREE_SECRET_KEY || '').trim();

    if (!signature || !timestamp || !rawBody) {
      return { valid: false, reason: 'Missing webhook signature, timestamp, or rawBody' };
    }
    if (!secret) {
      return { valid: false, reason: 'Cashfree secret key is not configured' };
    }

    if (params.maxAgeMs && params.maxAgeMs > 0) {
      const tsNum = Number(timestamp);
      const tsMs = tsNum < 1e12 ? tsNum * 1000 : tsNum;
      if (!Number.isFinite(tsMs) || Math.abs(Date.now() - tsMs) > params.maxAgeMs) {
        return { valid: false, reason: 'Webhook timestamp outside allowed tolerance window' };
      }
    }

    const signedPayload = `${timestamp}${rawBody}`;
    const computedSignature = crypto
      .createHmac('sha256', secret)
      .update(signedPayload)
      .digest('base64');

    const sigBuf = Buffer.from(signature, 'utf8');
    const compBuf = Buffer.from(computedSignature, 'utf8');
    const valid =
      sigBuf.length === compBuf.length && crypto.timingSafeEqual(sigBuf, compBuf);

    return {
      valid,
      reason: valid ? undefined : 'HMAC-SHA256 webhook signature mismatch',
      computedSignature,
    };
  },

  async pingGatewayHealth() {
    const t0 = Date.now();
    const testOrderId = `rudhvi_health_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;
    const created = await this.createOrder({
      orderId: testOrderId,
      orderAmount: 1,
      customerDetails: {
        customer_id: 'rudhvi_healthcheck',
        customer_name: 'Rudhvi Health Check',
        customer_email: 'healthcheck@rudhvi.app',
        customer_phone: '9999999999',
      },
      orderNote: 'Gateway connectivity check',
    });
    const fetched = await this.getOrder(testOrderId);
    const terminated = await this.terminateOrder(testOrderId).catch(() => null);
    return {
      ok: Boolean(created?.payment_session_id),
      status: fetched?.order_status || created?.order_status || 'ACTIVE',
      latencyMs: Date.now() - t0,
      environment: env.CASHFREE_ENV,
      apiVersion: env.CASHFREE_API_VERSION,
      testOrderId,
      cfOrderId: created?.cf_order_id || '',
      orderStatus: fetched?.order_status || created?.order_status || '',
      terminatedStatus: terminated?.order_status || 'ACTIVE',
    };
  },
};

export default CashfreeService;
