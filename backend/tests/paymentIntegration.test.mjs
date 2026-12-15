import test, { describe, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const mongoose = require('mongoose');

// Ensure env.ts loads .env cleanly
const { env } = require('../dist/config/env.js');
const CashfreeService = require('../dist/services/cashfree.service.js').default;
const {
  sanitizeCustomerPhone,
  sanitizeCustomerEmail,
  sanitizeCustomerId,
} = require('../dist/services/cashfree.service.js');

const {
  initiatePaymentFlow,
  fulfillPaymentTransaction,
  reverseReservedWallet,
  processPaymentRefund,
  computeCustomRechargeBonus,
} = require('../dist/services/paymentFulfillment.service.js');

const {
  renderCashfreeCheckoutPage,
  handlePaymentCallback,
  handleCashfreeWebhook,
  requestUserRefundOrCancel,
} = require('../dist/controllers/payment.controller.js');

const {
  requestAstrologerPayout,
} = require('../dist/controllers/astrologerAuth.controller.js');

const {
  processAdminPayout,
} = require('../dist/controllers/adminPayment.controller.js');

const {
  renewSubscription,
} = require('../dist/controllers/chadhavaSubscription.controller.js');

const PaymentTransaction = require('../dist/models/paymentTransaction.model.js').default;
const PaymentSettings = require('../dist/models/paymentSettings.model.js').default;
const WalletPlan = require('../dist/models/walletPlan.model.js').default;
const WalletTransaction = require('../dist/models/walletTransaction.model.js').default;
const UserProfile = require('../dist/models/userProfile.model.js').default;
const { Order } = require('../dist/models/order.model.js');
const { Cart } = require('../dist/models/cart.model.js');
const { Product } = require('../dist/models/product.model.js');
const { PujaBooking } = require('../dist/models/pujaBooking.model.js');
const { PujaConfig } = require('../dist/models/pujaConfig.model.js');
const { ChadhavaSubscription } = require('../dist/models/chadhavaSubscription.model.js');
const { Astrologer } = require('../dist/models/astrologer.model.js');
const { AstrologerAccount } = require('../dist/models/astrologerAccount.model.js');
const { ConsultationSession } = require('../dist/models/consultationChat.model.js');
const AstrologerPayout = require('../dist/models/astrologerPayout.model.js').default;
const Notification = require('../dist/models/notification.model.js').default;
const PushService = require('../dist/services/pushService.js').default;
const sseService = require('../dist/services/sseService.js').default;

// Minimal Express res mock
function createMockRes() {
  const headers = {};
  const res = {
    statusCode: 200,
    headers,
    body: null,
    html: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    setHeader(k, v) {
      headers[k.toLowerCase()] = v;
    },
    removeHeader(k) {
      delete headers[k.toLowerCase()];
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    send(payload) {
      this.html = payload;
      return this;
    },
    type(t) {
      headers['content-type'] = t;
      return this;
    },
  };
  return res;
}

// Helper to match Mongo filter against in-memory plain object
function matchesQuery(doc, filter = {}) {
  for (const [k, v] of Object.entries(filter)) {
    if (k === '$or' && Array.isArray(v)) {
      if (!v.some((sub) => matchesQuery(doc, sub))) return false;
      continue;
    }
    const val = doc[k];
    if (v && typeof v === 'object' && !(v instanceof RegExp) && !(v instanceof mongoose.Types.ObjectId)) {
      if ('$in' in v && !v.$in.map(String).includes(String(val))) return false;
      if ('$gte' in v && Number(val ?? 0) < Number(v.$gte)) return false;
      if ('$gt' in v && Number(val ?? 0) <= Number(v.$gt)) return false;
      if ('$ne' in v && String(val) === String(v.$ne)) return false;
      continue;
    }
    if (v instanceof RegExp) {
      if (!v.test(String(val || ''))) return false;
      continue;
    }
    if (String(val ?? '') !== String(v ?? '')) return false;
  }
  return true;
}

// Helper: installs lightweight in-memory stubs for Mongoose models & restores afterward
function setupInMemoryDbHarness() {
  const readyStateDesc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');
  Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });

  const db = {
    paymentTransactions: [],
    walletTransactions: [],
    walletPlans: [],
    users: [],
    orders: [],
    pujas: [],
    subscriptions: [],
    astrologers: [],
    payouts: [],
    notifications: [],
  };

  const backups = [];
  const patch = (obj, key, fn) => {
    backups.push([obj, key, Object.getOwnPropertyDescriptor(obj, key)]);
    obj[key] = fn;
  };

  const wrapQuery = (rowsFn) => {
    const p = Promise.resolve().then(() => rowsFn());
    p.sort = () => wrapQuery(rowsFn);
    p.limit = (n) => wrapQuery(() => rowsFn().slice(0, n));
    p.lean = () => Promise.resolve().then(() => rowsFn());
    return p;
  };

  const wrapSingleQuery = (rowFn, leanFn = rowFn) => {
    const p = Promise.resolve().then(() => rowFn());
    p.lean = () => Promise.resolve().then(() => leanFn());
    return p;
  };

  const makeModelDoc = (store, data) => {
    const doc = {
      ...data,
      _id: data._id || new mongoose.Types.ObjectId(),
      createdAt: data.createdAt || new Date(),
      updatedAt: data.updatedAt || new Date(),
      toObject() {
        return { ...this };
      },
      async save() {
        this.updatedAt = new Date();
        return this;
      },
    };
    if (!store.includes(doc)) store.push(doc);
    return doc;
  };

  const ensureDocMethods = (found) => {
    if (!found) return null;
    if (typeof found.save !== 'function') {
      found.save = async function () {
        this.updatedAt = new Date();
        return this;
      };
    }
    if (typeof found.toObject !== 'function') {
      found.toObject = function () {
        return { ...this };
      };
    }
    return found;
  };

  const patchModel = (Model, store, defaultsFn = () => ({})) => {
    patch(Model, 'create', (doc) => Promise.resolve(makeModelDoc(store, { ...defaultsFn(), ...doc })));
    patch(Model, 'find', (q = {}) => wrapQuery(() => store.filter((r) => matchesQuery(r, q))));
    patch(Model, 'findOne', (q = {}) =>
      wrapSingleQuery(
        () => ensureDocMethods(store.find((r) => matchesQuery(r, q)) || null),
        () => {
          const found = store.find((r) => matchesQuery(r, q));
          return found ? { ...found } : null;
        }
      )
    );
    patch(Model, 'findById', (id) =>
      wrapSingleQuery(
        () => ensureDocMethods(store.find((r) => String(r._id) === String(id)) || null),
        () => {
          const found = store.find((r) => String(r._id) === String(id));
          return found ? { ...found } : null;
        }
      )
    );
    patch(Model, 'findOneAndUpdate', (q = {}, update = {}, opts = {}) => {
      const execute = () => {
        let found = store.find((r) => matchesQuery(r, q)) || null;
        if (!found && opts.upsert) {
          const seed = {};
          for (const [k, v] of Object.entries(q)) {
            if (!k.startsWith('$') && (typeof v !== 'object' || v === null)) seed[k] = v;
          }
          found = makeModelDoc(store, { ...defaultsFn(), ...seed });
        }
        if (!found) return null;
        if (update.$set) {
          Object.assign(found, update.$set);
        }
        if (update.$inc) {
          for (const [k, delta] of Object.entries(update.$inc)) {
            found[k] = Number(found[k] || 0) + Number(delta);
          }
        }
        if (update.$push) {
          for (const [k, entry] of Object.entries(update.$push)) {
            if (!Array.isArray(found[k])) found[k] = [];
            found[k].push(entry);
          }
        }
        if (!update.$set && !update.$inc && !update.$push) {
          Object.assign(found, update);
        }
        found.updatedAt = new Date();
        return ensureDocMethods(found);
      };
      let executed = false;
      let cached = null;
      const runOnce = () => {
        if (!executed) {
          executed = true;
          cached = execute();
        }
        return cached;
      };
      const p = Promise.resolve().then(() => runOnce());
      p.lean = () => Promise.resolve().then(() => {
        const res = runOnce();
        return res ? { ...res } : null;
      });
      return p;
    });
    patch(Model, 'updateMany', async (q = {}, update = {}) => {
      let modified = 0;
      for (const r of store) {
        if (matchesQuery(r, q)) {
          if (update.$set) Object.assign(r, update.$set);
          modified++;
        }
      }
      return { modifiedCount: modified };
    });
    patch(Model, 'countDocuments', async (q = {}) => store.filter((r) => matchesQuery(r, q)).length);
  };

  patchModel(PaymentTransaction, db.paymentTransactions, () => ({
    fulfilled: false,
    walletDebited: false,
    walletRefundedOnFail: false,
    refundedAmount: 0,
    refunds: [],
    webhookEvents: [],
    auditLogs: [],
  }));
  patchModel(WalletTransaction, db.walletTransactions, () => ({ status: 'completed' }));
  patchModel(WalletPlan, db.walletPlans, () => ({ isActive: true }));
  patchModel(UserProfile, db.users, () => ({ walletBalance: 0 }));
  patchModel(Order, db.orders, () => ({ refunds: [], auditActivity: [] }));
  patchModel(PujaBooking, db.pujas, () => ({ auditActivity: [] }));
  patchModel(ChadhavaSubscription, db.subscriptions, () => ({ status: 'active' }));
  patchModel(AstrologerAccount, db.astrologers, () => ({ walletBalance: 0, totalEarnings: 0 }));
  patchModel(AstrologerPayout, db.payouts, () => ({ status: 'REQUESTED' }));
  patchModel(Notification, db.notifications, () => ({ isRead: false }));

  patch(PaymentSettings, 'findOne', () => wrapSingleQuery(() => null));
  patch(Cart, 'updateMany', async () => ({ modifiedCount: 0 }));
  patch(Product, 'findByIdAndUpdate', () => Promise.resolve(null));
  patch(PujaConfig, 'findOne', () => wrapSingleQuery(() => null));
  patch(Astrologer, 'findOne', () => wrapSingleQuery(() => null));
  patch(ConsultationSession, 'find', () => wrapQuery(() => []));
  patch(PushService, 'sendPaymentSuccessNotification', async () => null);
  patch(PushService, 'sendPushNotification', async () => null);
  patch(sseService, 'notifyUser', async () => null);

  return {
    db,
    restore() {
      for (let i = backups.length - 1; i >= 0; i--) {
        const [obj, key, desc] = backups[i];
        if (desc) Object.defineProperty(obj, key, desc);
        else delete obj[key];
      }
      if (readyStateDesc) {
        Object.defineProperty(mongoose.connection, 'readyState', readyStateDesc);
      }
    },
  };
}

describe('Cashfree Configuration & Cryptographic Guards', () => {
  test('Loads test Cashfree Sandbox credentials from backend/.env cleanly', () => {
    assert.equal(env.CASHFREE_APP_ID, 'TEST109391128cb4b14e01652873781921193901');
    assert.equal(env.CASHFREE_ENV, 'sandbox');
    assert.equal(env.CASHFREE_BASE_URL, 'https://sandbox.cashfree.com/pg');
    assert.equal(env.CASHFREE_API_VERSION, '2025-01-01');

    const summary = CashfreeService.getConfigSummary();
    assert.equal(summary.configured, true);
    assert.equal(summary.environment, 'sandbox');
    assert.match(summary.clientIdMasked, /^TEST1093\.\.\.3901$/);
  });

  test('Sanitizes customer phone, email, and ID to Cashfree PG v3 format', () => {
    assert.equal(sanitizeCustomerPhone('+91 98765-43210'), '9876543210');
    assert.equal(sanitizeCustomerPhone('12345'), '9999999999');
    assert.equal(sanitizeCustomerEmail('not-an-email', 'user#99'), 'user99@rudhvi.app');
    assert.equal(sanitizeCustomerEmail('DEVOTEE@Example.COM'), 'devotee@example.com');
    assert.equal(sanitizeCustomerId('user:abc/123'), 'user_abc_123');
  });

  test('Verifies Cashfree HMAC-SHA256 webhook signature strictly', () => {
    const rawBody = JSON.stringify({
      type: 'PAYMENT_SUCCESS_WEBHOOK',
      data: { order: { order_id: 'CFR_123', order_amount: 500 } },
    });
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = crypto
      .createHmac('sha256', env.CASHFREE_WEBHOOK_SECRET)
      .update(`${ts}${rawBody}`)
      .digest('base64');

    const ok = CashfreeService.verifyWebhookSignature({
      signature: sig,
      timestamp: ts,
      rawBody,
      maxAgeMs: 5 * 60 * 1000,
    });
    assert.equal(ok.valid, true);

    const tampered = CashfreeService.verifyWebhookSignature({
      signature: sig,
      timestamp: ts,
      rawBody: rawBody.replace('500', '9999'),
    });
    assert.equal(tampered.valid, false);

    const badSecret = CashfreeService.verifyWebhookSignature({
      signature: sig,
      timestamp: ts,
      rawBody,
      secretKey: 'wrong_secret_key',
    });
    assert.equal(badSecret.valid, false);

    const stale = CashfreeService.verifyWebhookSignature({
      signature: sig,
      timestamp: String(Math.floor(Date.now() / 1000) - 3600),
      rawBody,
      maxAgeMs: 60 * 1000,
    });
    assert.equal(stale.valid, false);
  });
});

describe('Live Cashfree Sandbox Gateway Flow Tests', () => {
  test('pingGatewayHealth creates, fetches, and terminates a real Cashfree Sandbox order', async () => {
    const health = await CashfreeService.pingGatewayHealth();
    assert.equal(health.ok, true);
    assert.equal(health.environment, 'sandbox');
    assert.equal(health.apiVersion, '2025-01-01');
    assert.ok(health.cfOrderId, 'Expected cfOrderId from Cashfree Sandbox');
    assert.equal(health.orderStatus, 'ACTIVE');
    assert.ok(['TERMINATED', 'TERMINATION_REQUESTED'].includes(health.terminatedStatus));
    assert.equal(typeof health.latencyMs, 'number');
  });

  test('Live Order lifecycle: createOrder -> getOrder -> getOrderPayments -> terminateOrder', async () => {
    const orderId = `rudhvi_it_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;
    const created = await CashfreeService.createOrder({
      orderId,
      orderAmount: 250,
      customerDetails: {
        customer_id: 'test_devotee_01',
        customer_name: 'Aarav Sharma',
        customer_email: 'aarav@rudhvi.app',
        customer_phone: '9876543210',
      },
      returnUrl: 'https://43.204.219.64.sslip.io/api/v1/payments/callback?order_id={order_id}',
      orderNote: 'Live Integration Order Test',
    });

    assert.equal(created.order_id, orderId);
    assert.ok(created.cf_order_id);
    assert.ok(created.payment_session_id);
    assert.equal(created.order_status, 'ACTIVE');
    assert.equal(Number(created.order_amount), 250);

    const fetched = await CashfreeService.getOrder(orderId);
    assert.equal(fetched.order_id, orderId);
    assert.equal(fetched.order_status, 'ACTIVE');

    const payments = await CashfreeService.getOrderPayments(orderId);
    assert.ok(Array.isArray(payments));
    assert.equal(payments.length, 0);

    const terminated = await CashfreeService.terminateOrder(orderId);
    assert.ok(['TERMINATED', 'TERMINATION_REQUESTED'].includes(terminated.order_status));
  });

  test('Live Payment Link creation and lookup on Cashfree Sandbox', async () => {
    const linkId = `rud_lnk_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;
    const created = await CashfreeService.createPaymentLink({
      linkId,
      linkAmount: 199,
      linkPurpose: 'Rudhvi Sandbox Payment Link Test',
      customerDetails: {
        customer_name: 'Meera Iyer',
        customer_email: 'meera@rudhvi.app',
        customer_phone: '9876501234',
      },
    });
    assert.equal(created.link_id, linkId);
    assert.ok(created.link_url);

    const fetched = await CashfreeService.getPaymentLink(linkId);
    assert.equal(fetched.link_id, linkId);
    assert.equal(fetched.link_status, 'ACTIVE');
  });

  test('Live Subscription Plan creation on Cashfree Sandbox', async () => {
    const planId = `rud_plan_${Date.now()}`;
    const plan = await CashfreeService.createSubscriptionPlan({
      planId,
      planName: 'Monthly Chadhava Seva',
      recurringAmount: 501,
      intervalType: 'MONTH',
      intervals: 1,
      maxCycles: 12,
    });
    assert.equal(plan.plan_id, planId);
    assert.equal(plan.plan_status, 'ACTIVE');
  });
});

describe('Full End-to-End Business Payment Flows, Rollbacks, Refunds & Payouts', () => {
  let harness;

  beforeEach(() => {
    harness = setupInMemoryDbHarness();
  });

  afterEach(() => {
    harness.restore();
  });

  test('Wallet Recharge -> Hosted HTML Page (no CSP) -> Signed Webhook Fulfillment -> Idempotency Lock', async () => {
    harness.db.users.push({
      _id: new mongoose.Types.ObjectId(),
      userId: 'usr_recharge_1',
      fullName: 'Rohan Kulkarni',
      mobileNumber: '9876543211',
      walletBalance: 100,
    });

    const init = await initiatePaymentFlow({
      body: {
        purpose: 'wallet_recharge',
        userId: 'usr_recharge_1',
        planId: 'plan_500',
        amount: 500,
        paymentMode: 'cashfree_gateway',
      },
      requestOrigin: 'https://43.204.219.64.sslip.io',
    });

    assert.equal(init.requiresGatewayCheckout, true);
    assert.equal(init.environment, 'sandbox');
    assert.equal(init.netPayableAmount, 500);
    assert.equal(init.bonusAmount, 100);
    assert.ok(init.paymentSessionId);

    // 1. Hosted checkout page must drop CSP & inject Cashfree v3 SDK + session ID
    const htmlRes = createMockRes();
    htmlRes.setHeader('Content-Security-Policy', "default-src 'self'");
    await renderCashfreeCheckoutPage(
      {
        params: { paymentOrderId: init.paymentOrderId },
        protocol: 'https',
        get: (h) => (String(h).toLowerCase() === 'host' ? '43.204.219.64.sslip.io' : ''),
      },
      htmlRes
    );
    assert.equal(htmlRes.statusCode, 200);
    assert.equal(htmlRes.headers['content-security-policy'], undefined);
    assert.match(htmlRes.html, /sdk\.cashfree\.com\/js\/v3\/cashfree\.js/);
    assert.ok(htmlRes.html.includes(init.paymentSessionId));

    // Terminate the live sandbox order immediately so no orphan open session stays around
    await CashfreeService.terminateOrder(init.paymentOrderId).catch(() => null);

    // 2. Simulate signed Cashfree PAYMENT_SUCCESS_WEBHOOK
    const webhookPayload = {
      type: 'PAYMENT_SUCCESS_WEBHOOK',
      event_time: new Date().toISOString(),
      data: {
        order: {
          order_id: init.paymentOrderId,
          cf_order_id: init.cfOrderId,
          order_amount: 500,
          order_status: 'PAID',
        },
        payment: {
          cf_payment_id: 'CFPAY_TEST_9001',
          payment_status: 'SUCCESS',
          payment_group: 'upi',
          payment_method: { upi: { upi_id: 'success@upi' } },
          bank_reference: 'UTR_WEBHOOK_001',
        },
      },
    };
    const rawBody = JSON.stringify(webhookPayload);
    const ts = String(Math.floor(Date.now() / 1000));
    const sig = crypto
      .createHmac('sha256', env.CASHFREE_WEBHOOK_SECRET)
      .update(`${ts}${rawBody}`)
      .digest('base64');

    const whRes = createMockRes();
    await handleCashfreeWebhook(
      {
        headers: { 'x-webhook-signature': sig, 'x-webhook-timestamp': ts },
        rawBody,
        body: webhookPayload,
      },
      whRes
    );
    assert.equal(whRes.statusCode, 200);
    assert.equal(whRes.body.data.status, 'PAID');
    assert.equal(harness.db.users[0].walletBalance, 100 + 500 + 100); // 700 total

    // 3. Re-deliver duplicate webhook + duplicate fulfill call -> ZERO double credit
    const dupWhRes = createMockRes();
    await handleCashfreeWebhook(
      {
        headers: { 'x-webhook-signature': sig, 'x-webhook-timestamp': ts },
        rawBody,
        body: webhookPayload,
      },
      dupWhRes
    );
    assert.equal(dupWhRes.statusCode, 200);
    const dupFulfill = await fulfillPaymentTransaction(init.paymentOrderId, 'duplicate_check');
    assert.equal(dupFulfill.alreadyFulfilled, true);
    assert.equal(harness.db.users[0].walletBalance, 700);

    // 4. Tampered webhook must be rejected 401
    const badWhRes = createMockRes();
    await handleCashfreeWebhook(
      {
        headers: { 'x-webhook-signature': 'invalid_sig', 'x-webhook-timestamp': ts },
        rawBody,
        body: webhookPayload,
      },
      badWhRes
    );
    assert.equal(badWhRes.statusCode, 401);
  });

  test('Hybrid Split Product Order -> Wallet Hold -> Rollback on Cancel/Failure', async () => {
    harness.db.users.push({
      _id: new mongoose.Types.ObjectId(),
      userId: 'usr_split_1',
      fullName: 'Ananya Verma',
      mobileNumber: '9876543212',
      walletBalance: 300,
    });

    const init = await initiatePaymentFlow({
      body: {
        purpose: 'product_order',
        userId: 'usr_split_1',
        paymentMode: 'wallet_plus_cashfree',
        items: [{ productId: 'p1', title: 'Brass Diya', price: 500, quantity: 1 }],
      },
    });

    // Subtotal 500 >= 499 free shipping => 300 wallet + 200 Cashfree gateway
    assert.equal(init.paymentMode, 'wallet_plus_cashfree');
    assert.equal(init.walletUsedAmount, 300);
    assert.equal(init.gatewayAmount, 200);
    assert.equal(init.requiresGatewayCheckout, true);
    assert.equal(harness.db.users[0].walletBalance, 0); // 300 reserved cleanly

    await CashfreeService.terminateOrder(init.paymentOrderId).catch(() => null);

    // Simulate user cancellation -> reverse reserved wallet ONCE
    const txDoc = harness.db.paymentTransactions[0];
    const reversedBal = await reverseReservedWallet(txDoc, 'User cancelled checkout');
    assert.equal(reversedBal, 300);
    assert.equal(harness.db.users[0].walletBalance, 300);
    assert.equal(txDoc.walletRefundedOnFail, true);

    // Second reversal call must be idempotent (no double refund!)
    await reverseReservedWallet(txDoc, 'Duplicate rollback');
    assert.equal(harness.db.users[0].walletBalance, 300);
  });

  test('Full Wallet Product Order -> Partial Wallet Refund -> Full Refund -> Over-refund Guard', async () => {
    harness.db.users.push({
      _id: new mongoose.Types.ObjectId(),
      userId: 'usr_wallet_order',
      fullName: 'Vikram Joshi',
      mobileNumber: '9876543213',
      walletBalance: 1000,
    });

    const init = await initiatePaymentFlow({
      body: {
        purpose: 'product_order',
        userId: 'usr_wallet_order',
        paymentMode: 'wallet',
        items: [{ productId: 'p2', title: 'Rudraksha Mala', price: 600, quantity: 1 }],
      },
    });

    assert.equal(init.status, 'PAID');
    assert.equal(init.requiresGatewayCheckout, false);
    assert.equal(init.paymentMode, 'wallet');
    assert.equal(harness.db.users[0].walletBalance, 400);
    assert.equal(harness.db.orders.length, 1);
    assert.equal(harness.db.orders[0].paymentStatus, 'Paid');

    // Partial refund ₹200
    const partialRef = await processPaymentRefund({
      paymentOrderId: init.paymentOrderId,
      amount: 200,
      reason: 'Missing free pouch',
      refundTo: 'wallet',
      initiatedBy: 'Admin',
    });
    assert.equal(partialRef.refund.amount, 200);
    assert.equal(partialRef.payment.status, 'PARTIALLY_REFUNDED');
    assert.equal(harness.db.users[0].walletBalance, 600);
    assert.equal(harness.db.orders[0].paymentStatus, 'Partially Refunded');

    // Final remaining refund ₹400 -> Order becomes Refunded & Cancelled
    const fullRef = await processPaymentRefund({
      paymentOrderId: init.paymentOrderId,
      amount: 400,
      reason: 'Order cancelled',
      refundTo: 'wallet',
      initiatedBy: 'Admin',
    });
    assert.equal(fullRef.payment.status, 'REFUNDED');
    assert.equal(harness.db.users[0].walletBalance, 1000);
    assert.equal(harness.db.orders[0].paymentStatus, 'Refunded');
    assert.equal(harness.db.orders[0].fulfilmentStatus, 'Cancelled');

    // Attempting over-refund fails with 400
    await assert.rejects(
      () =>
        processPaymentRefund({
          paymentOrderId: init.paymentOrderId,
          amount: 100,
          refundTo: 'wallet',
        }),
      (err) => err.statusCode === 400
    );
  });

  test('Chadhava Offering + Subscription Creation & Wallet Renewal', async () => {
    harness.db.users.push({
      _id: new mongoose.Types.ObjectId(),
      userId: 'usr_chadhava_1',
      fullName: 'Priya Deshmukh',
      mobileNumber: '9876543214',
      walletBalance: 2000,
    });

    const init = await initiatePaymentFlow({
      body: {
        purpose: 'chadhava_subscription',
        userId: 'usr_chadhava_1',
        paymentMode: 'wallet',
        pujaId: 'ch_kashi_1',
        pujaTitle: 'Kashi Vishwanath Monthly Rudrabhishek',
        templeLocation: 'Varanasi',
        selectedPackage: { id: 'pkg_sub_1', name: 'Monthly Seva × 1', devoteeCount: 1, price: 501 },
        selectedPackages: [
          {
            id: 'pkg_sub_1',
            name: 'Monthly Seva',
            devoteeCount: 1,
            price: 501,
            quantity: 1,
            purchaseType: 'subscription',
            billingCycle: 'Monthly',
          },
        ],
        devotees: [{ name: 'Priya Deshmukh', gender: 'Female', gotra: 'Kashyap' }],
        contactDetails: { phone: '9876543214', email: 'priya@rudhvi.app' },
      },
    });

    assert.equal(init.status, 'PAID');
    assert.equal(harness.db.users[0].walletBalance, 1499);
    assert.equal(harness.db.pujas.length, 1);
    assert.equal(harness.db.subscriptions.length, 1);

    const sub = harness.db.subscriptions[0];
    const oldNextDate = new Date(sub.nextBillingDate).getTime();

    // Renew subscription cycle via wallet
    const renewRes = createMockRes();
    await renewSubscription(
      {
        params: { id: sub.subscriptionId },
        body: { userId: 'usr_chadhava_1', paymentMode: 'wallet' },
      },
      renewRes
    );
    assert.equal(renewRes.statusCode, 200);
    assert.equal(harness.db.users[0].walletBalance, 998);
    assert.ok(new Date(sub.nextBillingDate).getTime() > oldNextDate);

    // Self-service Cancel & Wallet Refund for Puja/Chadhava booking
    const reqSelfRes = createMockRes();
    await requestUserRefundOrCancel(
      {
        body: {
          userId: 'usr_chadhava_1',
          referenceType: 'PujaBooking',
          referenceId: String(harness.db.pujas[0]._id),
          reason: 'Schedule conflict self-cancel',
          refundTo: 'wallet',
        },
      },
      reqSelfRes
    );
    assert.equal(reqSelfRes.statusCode, 200);
    assert.equal(harness.db.users[0].walletBalance, 1499); // ₹501 booking amount refunded to wallet
  });

  test('Astrologer Payout Request, Over-balance Guard, Admin Reject Refund & Settlement with UTR', async () => {
    const astroId = new mongoose.Types.ObjectId();
    harness.db.astrologers.push({
      _id: astroId,
      name: 'Acharya Vedant',
      displayName: 'Acharya Vedant',
      totalEarnings: 1200,
      walletBalance: 1200,
      payoutUpiId: 'vedant@okicici',
    });

    // 1. Request ₹500 withdrawal -> succeeds, available drops to ₹700
    const req1Res = createMockRes();
    await requestAstrologerPayout(
      { body: { astrologerId: String(astroId), amount: 500, payoutMode: 'UPI' } },
      req1Res
    );
    assert.equal(req1Res.statusCode, 201);
    assert.equal(req1Res.body.data.newBalance, 700);

    // 2. Request ₹900 withdrawal now -> blocked (400 Insufficient payout balance)
    const req2Res = createMockRes();
    await requestAstrologerPayout(
      { body: { astrologerId: String(astroId), amount: 900, payoutMode: 'UPI' } },
      req2Res
    );
    assert.equal(req2Res.statusCode, 400);

    // 3. Admin settles first payout with UTR -> status PAID
    const payoutId1 = req1Res.body.data.payout.payoutId;
    const settleRes = createMockRes();
    await processAdminPayout(
      {
        params: { payoutId: payoutId1 },
        body: { status: 'PAID', utrReference: 'UTR42099881234', adminNote: 'NEFT cleared' },
        admin: { email: 'admin@rudhvi.in' },
      },
      settleRes
    );
    assert.equal(settleRes.statusCode, 200);
    assert.equal(harness.db.payouts[0].status, 'PAID');
    assert.equal(harness.db.payouts[0].utrReference, 'UTR42099881234');

    // 4. Request remaining ₹400, Admin rejects -> balance restored to ₹700
    const req3Res = createMockRes();
    await requestAstrologerPayout(
      { body: { astrologerId: String(astroId), amount: 400, payoutMode: 'UPI' } },
      req3Res
    );
    assert.equal(req3Res.statusCode, 201);
    assert.equal(req3Res.body.data.newBalance, 300);

    const payoutId2 = req3Res.body.data.payout.payoutId;
    const rejRes = createMockRes();
    await processAdminPayout(
      {
        params: { payoutId: payoutId2 },
        body: { status: 'REJECTED', adminNote: 'UPI unverified' },
        admin: { email: 'admin@rudhvi.in' },
      },
      rejRes
    );
    assert.equal(rejRes.statusCode, 200);
    assert.equal(harness.db.astrologers[0].walletBalance, 700);
  });

  test('Custom recharge bonus tiers compute cleanly', () => {
    assert.equal(computeCustomRechargeBonus(100), 0);
    assert.equal(computeCustomRechargeBonus(250), 25);
    assert.equal(computeCustomRechargeBonus(500), 100);
    assert.equal(computeCustomRechargeBonus(1000), 250);
    assert.equal(computeCustomRechargeBonus(2500), 750);
    assert.equal(computeCustomRechargeBonus(5000), 2000);
  });

  test('Payment PAID callback page renders properly boxed Return to Rudhvi App link and preserves app_return_url', async () => {
    const orderId = `CFR_CALLBACK_${Date.now()}`;
    harness.db.paymentTransactions.push({
      _id: new mongoose.Types.ObjectId(),
      paymentOrderId: orderId,
      userId: 'usr_cb_1',
      purpose: 'wallet_recharge',
      paymentMode: 'cashfree_gateway',
      status: 'PAID',
      fulfilled: true,
      netPayableAmount: 500,
      gatewayAmount: 500,
      cfPaymentId: 'CFPAY_CB_1',
      businessPayload: { rechargeAmount: 500, bonusAmount: 100 },
    });

    // Default rudhvi:// deep link
    const defaultRes = createMockRes();
    await handlePaymentCallback({ query: { order_id: orderId } }, defaultRes);
    assert.equal(defaultRes.statusCode, 200);
    assert.match(defaultRes.html, /box-sizing:\s*border-box/);
    assert.match(defaultRes.html, /<h1>Payment PAID<\/h1>/);
    assert.match(defaultRes.html, />Return to Rudhvi App<\/a>/);
    assert.ok(defaultRes.html.includes(`rudhvi://payment/callback?order_id=${encodeURIComponent(orderId)}&amp;status=PAID`));

    // Preserved Expo Go app_return_url stored during checkout render
    const expoReturnBase = 'exp://192.168.1.25:8081/--/payment/callback';
    const orderId2 = `CFR_CALLBACK_EXP_${Date.now()}`;
    harness.db.paymentTransactions.push({
      _id: new mongoose.Types.ObjectId(),
      paymentOrderId: orderId2,
      userId: 'usr_cb_1',
      purpose: 'wallet_recharge',
      paymentMode: 'cashfree_gateway',
      status: 'PENDING',
      fulfilled: false,
      netPayableAmount: 250,
      gatewayAmount: 250,
      paymentSessionId: 'session_exp_test',
      businessPayload: { rechargeAmount: 250, bonusAmount: 25 },
    });

    const checkoutRes = createMockRes();
    await renderCashfreeCheckoutPage(
      {
        params: { paymentOrderId: orderId2 },
        query: { app_return_url: expoReturnBase },
        protocol: 'https',
        get: (h) => (String(h).toLowerCase() === 'host' ? '43.204.219.64.sslip.io' : ''),
      },
      checkoutRes
    );
    assert.equal(checkoutRes.statusCode, 200);
    assert.equal(harness.db.paymentTransactions[1].businessPayload.appReturnUrl, expoReturnBase);

    harness.db.paymentTransactions[1].status = 'PAID';
    harness.db.paymentTransactions[1].fulfilled = true;
    const expoCbRes = createMockRes();
    await handlePaymentCallback({ query: { order_id: orderId2 } }, expoCbRes);
    assert.equal(expoCbRes.statusCode, 200);
    assert.ok(expoCbRes.html.includes(`${expoReturnBase}?order_id=${encodeURIComponent(orderId2)}&amp;status=PAID`));
  });
});
