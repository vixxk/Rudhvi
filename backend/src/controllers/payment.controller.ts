import { Request, Response } from 'express';
import mongoose from 'mongoose';
import PaymentTransaction from '../models/paymentTransaction.model';
import { loadPaymentSettings } from '../models/paymentSettings.model';
import UserProfile from '../models/userProfile.model';
import Order from '../models/order.model';
import PujaBooking from '../models/pujaBooking.model';
import CashfreeService, { formatPaymentMethodLabel } from '../services/cashfree.service';
import {
  fulfillPaymentTransaction,
  initiatePaymentFlow,
  processPaymentRefund,
  reconcilePaymentWithCashfree,
  reverseReservedWallet,
} from '../services/paymentFulfillment.service';
import sseService from '../services/sseService';
import { env } from '../config/env';
import { sendError, sendSuccess } from '../utils/apiResponse';

function escapeHtml(value: unknown): string {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function sanitizeAppReturnUrl(raw: unknown): string {
  const val = String(raw || '').trim();
  if (!val) return '';
  return /^(rudhvi|exps?):\/\/[a-zA-Z0-9._:/~-]+$/.test(val) ? val : '';
}

function buildAppDeepLink(appReturnBase: string, paymentOrderId: string, status: string): string {
  const base = appReturnBase || 'rudhvi://payment/callback';
  const sep = base.includes('?') ? '&' : '?';
  return `${base}${sep}order_id=${encodeURIComponent(paymentOrderId)}&status=${encodeURIComponent(
    status
  )}`;
}

function getRequestOrigin(req: Request): string {
  const forwardedProto = req.get('x-forwarded-proto');
  const protocol = (forwardedProto ? forwardedProto.split(',')[0].trim() : req.protocol) || 'http';
  const host = req.get('host');
  if (host) return `${protocol}://${host}`;
  return `http://localhost:${env.PORT}`;
}

export async function getPaymentConfig(_req: Request, res: Response): Promise<void> {
  try {
    const settings = await loadPaymentSettings();
    const cfSummary = CashfreeService.getConfigSummary();
    sendSuccess(res, 200, 'Payment configuration fetched', {
      gateway: 'cashfree',
      configured: cfSummary.configured,
      environment: cfSummary.environment,
      cashfreeEnabled: settings.cashfreeEnabled,
      walletEnabled: settings.walletEnabled,
      hybridSplitEnabled: settings.hybridSplitEnabled,
      upiEnabled: settings.upiEnabled,
      cardsEnabled: settings.cardsEnabled,
      netbankingEnabled: settings.netbankingEnabled,
      walletsEnabled: settings.walletsEnabled,
      minRechargeAmount: settings.minRechargeAmount,
      maxRechargeAmount: settings.maxRechargeAmount,
      freeShippingThreshold: settings.freeShippingThreshold,
      flatShippingFee: settings.flatShippingFee,
      aiUnlockPrice: settings.aiUnlockPrice,
    });
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Failed to fetch payment config');
  }
}

export async function initiatePayment(req: Request, res: Response): Promise<void> {
  try {
    const origin = getRequestOrigin(req);
    const result = await initiatePaymentFlow({
      body: req.body,
      requestOrigin: origin,
    });
    sendSuccess(res, 201, 'Payment initiated successfully', result);
  } catch (err: any) {
    sendError(res, err?.statusCode || 500, err?.message || 'Failed to initiate payment', err?.gatewayPayload);
  }
}

export async function renderCashfreeCheckoutPage(req: Request, res: Response): Promise<void> {
  const paymentOrderId = String(req.params?.paymentOrderId || '').trim();
  const origin = getRequestOrigin(req);
  const queryReturnUrl = sanitizeAppReturnUrl(req.query?.app_return_url);
  const inApp = String(req.query?.in_app || '').trim() === '1';

  // Relax Helmet CSP so Cashfree's external v3 Web SDK can initialize cleanly in browser/WebView
  res.removeHeader('Content-Security-Policy');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  try {
    const tx = await PaymentTransaction.findOne({ paymentOrderId }).lean();
    const appReturnUrl = queryReturnUrl || sanitizeAppReturnUrl(tx?.businessPayload?.appReturnUrl);
    const callbackUrl = `${origin}${env.API_PREFIX}/payments/callback?order_id=${encodeURIComponent(
      paymentOrderId
    )}${appReturnUrl ? `&app_return_url=${encodeURIComponent(appReturnUrl)}` : ''}${
      inApp ? '&in_app=1' : ''
    }`;

    if (!tx) {
      const notFoundDeepLink = buildAppDeepLink(appReturnUrl, paymentOrderId, 'FAILED');
      res.status(404).send(`
        <!DOCTYPE html><html><body style="font-family:sans-serif;text-align:center;padding:48px;">
          <h2>Payment Session Not Found</h2>
          <p>Order <code>${escapeHtml(paymentOrderId)}</code> was not found.</p>
          <a href="${escapeHtml(notFoundDeepLink)}">Return to Rudhvi App</a>
        </body></html>
      `);
      return;
    }

    if (queryReturnUrl && queryReturnUrl !== sanitizeAppReturnUrl(tx?.businessPayload?.appReturnUrl)) {
      await PaymentTransaction.findOneAndUpdate(
        { paymentOrderId },
        {
          $set: {
            businessPayload: {
              ...(tx.businessPayload || {}),
              appReturnUrl: queryReturnUrl,
            },
          },
        }
      ).catch(() => null);
    }

    if (tx.status === 'PAID' || tx.fulfilled) {
      res.redirect(callbackUrl);
      return;
    }

    const sessionId = tx.paymentSessionId || '';
    const mode = tx.environment === 'production' ? 'production' : 'sandbox';
    const amountText = `₹${Number(tx.gatewayAmount || tx.netPayableAmount || 0).toLocaleString('en-IN')}`;

    res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0" />
  <title>Rudhvi Secure Payment • ${amountText}</title>
  <script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      background: linear-gradient(160deg, #FDF8F0 0%, #F7EBDD 100%);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      color: #1E293B;
    }
    .card {
      width: 100%;
      max-width: 420px;
      background: #FFFFFF;
      border: 1px solid #EFE4D2;
      border-radius: 20px;
      padding: 28px 24px;
      box-shadow: 0 16px 40px rgba(128, 0, 0, 0.12);
      text-align: center;
    }
    .brand { font-size: 13px; letter-spacing: 1.8px; color: #B45309; font-weight: 800; text-transform: uppercase; }
    h1 { font-size: 22px; color: #800000; margin: 10px 0 6px; }
    .amt { font-size: 32px; font-weight: 800; color: #0F172A; margin: 10px 0; }
    .meta { font-size: 12.5px; color: #64748B; margin-bottom: 18px; word-break: break-all; }
    .btn {
      display: inline-block;
      width: 100%;
      padding: 14px 18px;
      border-radius: 12px;
      border: none;
      background: #800000;
      color: #FFFFFF;
      font-size: 15px;
      font-weight: 700;
      cursor: pointer;
      text-decoration: none;
      margin-bottom: 10px;
    }
    .btn-secondary {
      background: #FAF5EB;
      color: #800000;
      border: 1px solid #E7D7BE;
    }
    .status {
      font-size: 13px;
      color: #475569;
      margin: 12px 0;
      min-height: 20px;
    }
    .badge {
      display: inline-block;
      padding: 4px 10px;
      border-radius: 999px;
      background: #FEF3C7;
      color: #92400E;
      font-size: 11px;
      font-weight: 700;
      margin-bottom: 8px;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="brand">✦ Rudhvi Sacred Checkout ✦</div>
    <div class="badge">${mode === 'sandbox' ? 'CASHFREE SANDBOX TEST' : '256-BIT SECURED GATEWAY'}</div>
    <h1>Complete Your Payment</h1>
    <div class="amt">${amountText}</div>
    <div class="meta">Order Ref: <strong>${paymentOrderId}</strong></div>
    <div class="status" id="statusText">Launching Cashfree Checkout...</div>
    <button type="button" class="btn" id="payBtn" onclick="launchCashfree()">Pay ${amountText} with Cashfree</button>
    <a class="btn btn-secondary" href="${callbackUrl}">I Completed Payment • Verify Status</a>
  </div>
  <script>
    const sessionId = ${JSON.stringify(sessionId)};
    const mode = ${JSON.stringify(mode)};
    const callbackUrl = ${JSON.stringify(callbackUrl)};
    const statusEl = document.getElementById('statusText');

    function launchCashfree() {
      if (!sessionId) {
        statusEl.textContent = 'Payment session missing. Please return to the Rudhvi app and retry.';
        return;
      }
      if (typeof window.Cashfree !== 'function') {
        statusEl.textContent = 'Cashfree SDK is loading. Tap the button again in a moment.';
        return;
      }
      try {
        statusEl.textContent = 'Redirecting to Cashfree secure payment page...';
        const cf = window.Cashfree({ mode: mode });
        cf.checkout({
          paymentSessionId: sessionId,
          redirectTarget: '_self'
        }).then(function(result) {
          if (result && result.error) {
            statusEl.textContent = result.error.message || 'Payment window closed or failed.';
            if (window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function') {
              try {
                window.ReactNativeWebView.postMessage(JSON.stringify({
                  type: 'RUDHVI_PAYMENT_SDK_RESULT',
                  error: result.error.message || 'Payment window closed or failed.'
                }));
              } catch (postErr) {}
            }
          } else if (result && result.paymentDetails) {
            statusEl.textContent = 'Verifying payment with Rudhvi...';
            window.location.href = callbackUrl;
          }
        });
      } catch (e) {
        statusEl.textContent = (e && e.message) ? e.message : 'Unable to launch checkout.';
      }
    }

    window.addEventListener('load', function() {
      setTimeout(launchCashfree, 250);
    });
  </script>
</body>
</html>`);
  } catch (err: any) {
    res.status(500).send(`<p>Checkout error: ${err?.message || 'Internal error'}</p>`);
  }
}

export async function handlePaymentCallback(req: Request, res: Response): Promise<void> {
  const paymentOrderId = String(req.query?.order_id || req.query?.paymentOrderId || '').trim();
  const queryReturnUrl = sanitizeAppReturnUrl(req.query?.app_return_url);
  const inApp = String(req.query?.in_app || '').trim() === '1';
  res.removeHeader('Content-Security-Policy');
  res.setHeader('Content-Type', 'text/html; charset=utf-8');

  if (!paymentOrderId) {
    res.status(400).send('<h2>Missing order_id in payment callback</h2>');
    return;
  }

  let status = 'PENDING';
  let cfPaymentId = '';
  let amount = 0;
  let message = 'Verifying payment...';
  let storedReturnUrl = '';

  try {
    const resReconcile = await reconcilePaymentWithCashfree(paymentOrderId, 'return_url_callback');
    const tx = resReconcile.payment;
    status = tx?.status || 'PENDING';
    cfPaymentId = tx?.cfPaymentId || '';
    amount = Number(tx?.netPayableAmount || 0);
    storedReturnUrl = sanitizeAppReturnUrl(tx?.businessPayload?.appReturnUrl);
    if (status === 'PAID') {
      message = 'Payment verified successfully! Your Rudhvi order/wallet has been updated.';
    } else if (status === 'PENDING') {
      message = 'Payment is currently awaiting confirmation from Cashfree.';
    } else {
      message = tx?.failureReason || `Payment ended with status: ${status}`;
    }
  } catch (err: any) {
    // Fallback to persisted transaction state if Cashfree API transiently failed after webhook fulfillment
    const fallbackTx = await PaymentTransaction.findOne({ paymentOrderId }).lean().catch(() => null);
    if (fallbackTx) {
      status = fallbackTx.status || 'PENDING';
      cfPaymentId = fallbackTx.cfPaymentId || '';
      amount = Number(fallbackTx.netPayableAmount || 0);
      storedReturnUrl = sanitizeAppReturnUrl(fallbackTx.businessPayload?.appReturnUrl);
      if (status === 'PAID') {
        message = 'Payment verified successfully! Your Rudhvi order/wallet has been updated.';
      } else {
        message = fallbackTx.failureReason || err?.message || 'Unable to verify payment right now.';
      }
    } else {
      message = err?.message || 'Unable to verify payment right now.';
    }
  }

  const deepLink = buildAppDeepLink(queryReturnUrl || storedReturnUrl, paymentOrderId, status);
  const isPaid = status === 'PAID';
  const accent = isPaid ? '#15803D' : status === 'PENDING' ? '#B45309' : '#B91C1C';
  const badgeBg = isPaid ? '#DCFCE7' : status === 'PENDING' ? '#FEF3C7' : '#FEE2E2';
  const icon = isPaid ? '✓' : status === 'PENDING' ? '⏳' : '✕';

  res.status(200).send(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Rudhvi Payment ${escapeHtml(status)}</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0; min-height: 100vh; display: flex; align-items: center; justify-content: center;
      padding: 20px; background: #FDF8F0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .card {
      width: 100%; max-width: 420px; background: #FFF; border: 1px solid #EFE4D2;
      border-radius: 20px; padding: 28px 24px; text-align: center; box-shadow: 0 12px 32px rgba(0,0,0,0.08);
    }
    .circle {
      width: 64px; height: 64px; border-radius: 32px; margin: 0 auto 14px;
      display: flex; align-items: center; justify-content: center;
      font-size: 28px; font-weight: 800; background: ${badgeBg}; color: ${accent};
    }
    h1 { font-size: 21px; color: #0F172A; margin: 0 0 8px; }
    p { font-size: 13.5px; color: #475569; line-height: 1.5; margin: 0 0 16px; }
    .box { background: #FAF7F2; border: 1px solid #EFE4D2; border-radius: 12px; padding: 12px; text-align: left; font-size: 12.5px; margin-bottom: 18px; }
    .row { display: flex; justify-content: space-between; gap: 12px; margin: 4px 0; }
    .row strong { word-break: break-all; text-align: right; }
    .btn {
      display: block; width: 100%; padding: 14px 18px; border-radius: 12px;
      background: #800000; color: #FFF; font-weight: 700; text-decoration: none;
      font-size: 14.5px; text-align: center; cursor: pointer;
    }
    .hint {
      display: none; font-size: 12px; color: #64748B; margin: 12px 0 0; line-height: 1.45;
    }
  </style>
</head>
<body>
  <div class="card">
    <div class="circle">${icon}</div>
    <h1>Payment ${escapeHtml(status)}</h1>
    <p>${escapeHtml(message)}</p>
    <div class="box">
      <div class="row"><span>Order Ref</span><strong>${escapeHtml(paymentOrderId)}</strong></div>
      ${cfPaymentId ? `<div class="row"><span>Cashfree Payment ID</span><strong>${escapeHtml(cfPaymentId)}</strong></div>` : ''}
      ${amount > 0 ? `<div class="row"><span>Amount</span><strong>₹${amount.toLocaleString('en-IN')}</strong></div>` : ''}
    </div>
    <a class="btn" id="returnBtn" href="${escapeHtml(deepLink)}">Return to Rudhvi App</a>
    <p class="hint" id="returnHint">If the Rudhvi app did not open automatically, please switch back to the Rudhvi app — your payment is safely recorded.</p>
  </div>
  <script>
    (function() {
      var target = ${JSON.stringify(deepLink)};
      var isInAppQuery = ${JSON.stringify(inApp)};
      var isInWebView = Boolean(window.ReactNativeWebView && typeof window.ReactNativeWebView.postMessage === 'function');
      var callbackPayload = JSON.stringify({
        type: 'RUDHVI_PAYMENT_CALLBACK',
        paymentOrderId: ${JSON.stringify(paymentOrderId)},
        status: ${JSON.stringify(status)},
        cfPaymentId: ${JSON.stringify(cfPaymentId)}
      });
      var btn = document.getElementById('returnBtn');
      var hint = document.getElementById('returnHint');

      function notifyApp() {
        if (isInWebView) {
          try {
            window.ReactNativeWebView.postMessage(callbackPayload);
            return true;
          } catch (e) {}
        }
        return false;
      }

      if (btn) {
        btn.addEventListener('click', function(ev) {
          if (notifyApp()) {
            ev.preventDefault();
            return;
          }
          setTimeout(function() {
            if (!document.hidden && hint) {
              hint.style.display = 'block';
            }
          }, 1400);
        });
      }

      if (!notifyApp() && !isInAppQuery) {
        setTimeout(function() {
          try { window.location.href = target; } catch (e) {}
        }, 500);
      }
    })();
  </script>
</body>
</html>`);
}

export async function verifyPayment(req: Request, res: Response): Promise<void> {
  try {
    const paymentOrderId = String(
      req.body?.paymentOrderId || req.params?.paymentOrderId || req.query?.paymentOrderId || ''
    ).trim();

    if (!paymentOrderId) {
      sendError(res, 400, 'paymentOrderId is required');
      return;
    }

    const result = await reconcilePaymentWithCashfree(paymentOrderId, 'app_verify');
    const tx = result.payment;
    let currentWalletBalance: number | undefined = result.fulfillment?.newWalletBalance;
    if (currentWalletBalance === undefined && tx?.userId && mongoose.connection.readyState === 1) {
      const isObjId = mongoose.Types.ObjectId.isValid(tx.userId);
      const profile = await UserProfile.findOne({
        $or: [
          { userId: tx.userId },
          ...(isObjId ? [{ _id: new mongoose.Types.ObjectId(tx.userId) }] : []),
        ],
      }).lean();
      if (profile) currentWalletBalance = Number(profile.walletBalance || 0);
    }

    sendSuccess(res, 200, `Payment status: ${tx?.status || 'UNKNOWN'}`, {
      paymentOrderId,
      status: tx?.status,
      fulfilled: Boolean(tx?.fulfilled),
      cfOrderId: tx?.cfOrderId,
      cfPaymentId: tx?.cfPaymentId,
      paymentMethod: tx?.paymentMethod,
      netPayableAmount: tx?.netPayableAmount,
      walletUsedAmount: tx?.walletUsedAmount,
      gatewayAmount: tx?.gatewayAmount,
      bonusAmount: tx?.bonusAmount,
      failureReason: tx?.failureReason,
      referenceType: tx?.referenceType,
      referenceId: tx?.referenceId,
      referenceMongoId: tx?.referenceMongoId,
      newWalletBalance: currentWalletBalance,
      fulfillment: result.fulfillment,
    });
  } catch (err: any) {
    sendError(res, err?.statusCode || 500, err?.message || 'Failed to verify payment');
  }
}

export async function getPaymentStatus(req: Request, res: Response): Promise<void> {
  try {
    const paymentOrderId = String(req.params.paymentOrderId || '').trim();
    const sync = req.query.sync !== '0';
    if (!paymentOrderId) {
      sendError(res, 400, 'paymentOrderId is required');
      return;
    }

    let tx: any = await PaymentTransaction.findOne({ paymentOrderId });
    if (!tx) {
      sendError(res, 404, 'Payment transaction not found');
      return;
    }

    let fulfillment: Record<string, any> | undefined;
    if (sync && ['CREATED', 'PENDING'].includes(tx.status)) {
      const synced = await reconcilePaymentWithCashfree(paymentOrderId, 'status_poll');
      if (synced.payment) tx = synced.payment;
      fulfillment = synced.fulfillment;
    }

    let currentWalletBalance: number | undefined = fulfillment?.newWalletBalance;
    if (currentWalletBalance === undefined && tx.userId && mongoose.connection.readyState === 1) {
      const profile = await UserProfile.findOne({ userId: tx.userId }).lean();
      if (profile) currentWalletBalance = Number(profile.walletBalance || 0);
    }

    sendSuccess(res, 200, 'Payment status fetched', {
      paymentOrderId: tx.paymentOrderId,
      status: tx.status,
      fulfilled: tx.fulfilled,
      cfOrderId: tx.cfOrderId,
      cfPaymentId: tx.cfPaymentId,
      paymentMethod: tx.paymentMethod,
      netPayableAmount: tx.netPayableAmount,
      walletUsedAmount: tx.walletUsedAmount,
      gatewayAmount: tx.gatewayAmount,
      bonusAmount: tx.bonusAmount,
      failureReason: tx.failureReason,
      referenceType: tx.referenceType,
      referenceId: tx.referenceId,
      referenceMongoId: tx.referenceMongoId,
      newWalletBalance: currentWalletBalance,
      refundedAmount: tx.refundedAmount,
      refunds: tx.refunds,
      fulfillment,
    });
  } catch (err: any) {
    sendError(res, err?.statusCode || 500, err?.message || 'Failed to fetch payment status');
  }
}

export async function cancelPayment(req: Request, res: Response): Promise<void> {
  try {
    const paymentOrderId = String(req.params.paymentOrderId || req.body?.paymentOrderId || '').trim();
    if (!paymentOrderId) {
      sendError(res, 400, 'paymentOrderId is required');
      return;
    }

    const tx = await PaymentTransaction.findOne({ paymentOrderId });
    if (!tx) {
      sendError(res, 404, 'Payment transaction not found');
      return;
    }
    if (tx.fulfilled || tx.status === 'PAID') {
      sendError(res, 400, 'Cannot cancel an already paid transaction. Use refund instead.');
      return;
    }

    // Double check Cashfree first so we don't cancel a payment the user actually just finished!
    if (tx.gatewayAmount > 0) {
      try {
        const cfOrder = await CashfreeService.getOrder(paymentOrderId);
        if (String(cfOrder?.order_status || '').toUpperCase() === 'PAID') {
          const reconciled = await reconcilePaymentWithCashfree(paymentOrderId, 'cancel_guard');
          sendSuccess(res, 200, 'Payment was already completed on Cashfree and has been verified.', {
            paymentOrderId,
            status: 'PAID',
            fulfilled: true,
            fulfillment: reconciled.fulfillment,
          });
          return;
        }
        await CashfreeService.terminateOrder(paymentOrderId).catch(() => null);
      } catch {}
    }

    tx.status = 'CANCELLED';
    tx.cashfreeOrderStatus = 'TERMINATED';
    tx.failureReason = String(req.body?.reason || 'Cancelled by devotee');
    tx.auditLogs.push({
      action: 'Payment Cancelled',
      actor: tx.userId,
      note: tx.failureReason,
      timestamp: new Date(),
    });
    await tx.save();

    const restoredBal = await reverseReservedWallet(tx, 'cancelled_by_user');
    sseService
      .notifyUser(tx.userId, {
        type: 'payment_status_update',
        paymentOrderId: tx.paymentOrderId,
        status: 'CANCELLED',
      })
      .catch(() => null);

    sendSuccess(res, 200, 'Payment cancelled cleanly', {
      paymentOrderId: tx.paymentOrderId,
      status: 'CANCELLED',
      newWalletBalance: restoredBal ?? undefined,
    });
  } catch (err: any) {
    sendError(res, err?.statusCode || 500, err?.message || 'Failed to cancel payment');
  }
}

export async function handleCashfreeWebhook(req: Request, res: Response): Promise<void> {
  try {
    const signature = String(req.headers['x-webhook-signature'] || '');
    const timestamp = String(req.headers['x-webhook-timestamp'] || '');
    const rawBody =
      typeof (req as any).rawBody === 'string'
        ? (req as any).rawBody
        : JSON.stringify(req.body || {});

    const verification = CashfreeService.verifyWebhookSignature({
      signature,
      timestamp,
      rawBody,
      maxAgeMs: 15 * 60 * 1000,
    });

    if (!verification.valid) {
      sendError(res, 401, verification.reason || 'Invalid Cashfree webhook signature');
      return;
    }

    const event = req.body || {};
    const eventType = String(event.type || '').toUpperCase();
    const data = event.data || {};
    const orderData = data.order || {};
    const paymentData = data.payment || {};
    const refundData = data.refund || {};
    const subData = data.subscription || data;

    const paymentOrderId = String(orderData.order_id || refundData.order_id || '').trim();

    if (!paymentOrderId) {
      // Cashfree test/ping webhook without an order_id
      sendSuccess(res, 200, 'Webhook signature verified', { eventType, acknowledged: true });
      return;
    }

    const tx = await PaymentTransaction.findOne({ paymentOrderId });
    if (!tx) {
      sendSuccess(res, 200, 'Webhook acknowledged (order not tracked locally)', {
        paymentOrderId,
        eventType,
      });
      return;
    }

    tx.webhookEvents.push({
      eventType,
      eventTime: String(event.event_time || ''),
      signatureVerified: true,
      cfPaymentId: paymentData?.cf_payment_id ? String(paymentData.cf_payment_id) : '',
      paymentStatus: String(paymentData?.payment_status || refundData?.refund_status || ''),
      payloadSummary: {
        orderStatus: orderData?.order_status,
        paymentAmount: paymentData?.payment_amount,
        paymentGroup: paymentData?.payment_group,
        refundStatus: refundData?.refund_status,
      },
      receivedAt: new Date(),
    });

    if (eventType.includes('PAYMENT_SUCCESS')) {
      tx.cfOrderId = String(orderData.cf_order_id || tx.cfOrderId || '');
      tx.cfPaymentId = String(paymentData.cf_payment_id || tx.cfPaymentId || '');
      tx.bankReference = String(paymentData.bank_reference || tx.bankReference || '');
      const gwLabel = formatPaymentMethodLabel(paymentData);
      tx.paymentMethod = tx.walletUsedAmount > 0 ? `Wallet + ${gwLabel}` : gwLabel;
      tx.paymentMethodDetails = paymentData.payment_method || tx.paymentMethodDetails;
      tx.cashfreeOrderStatus = 'PAID';
      tx.status = 'PAID';
      tx.paidAt = new Date();
      tx.reconciled = true;
      tx.reconciledAt = new Date();
      tx.auditLogs.push({
        action: 'Webhook Payment Success',
        actor: 'Cashfree Webhook',
        note: `cf_payment_id=${tx.cfPaymentId}, method=${tx.paymentMethod}`,
        timestamp: new Date(),
      });
      await tx.save();

      await fulfillPaymentTransaction(paymentOrderId, 'cashfree_webhook');
    } else if (
      eventType.includes('PAYMENT_FAILED') ||
      eventType.includes('PAYMENT_USER_DROPPED')
    ) {
      const nextStatus = eventType.includes('USER_DROPPED') ? 'USER_DROPPED' : 'FAILED';
      if (!tx.fulfilled) {
        tx.status = nextStatus;
        tx.cfPaymentId = String(paymentData.cf_payment_id || tx.cfPaymentId || '');
        tx.failureReason =
          paymentData.payment_message ||
          data.error_details?.error_description ||
          (nextStatus === 'USER_DROPPED' ? 'Customer abandoned checkout' : 'Payment failed');
        tx.auditLogs.push({
          action: `Webhook ${nextStatus}`,
          actor: 'Cashfree Webhook',
          note: tx.failureReason,
          timestamp: new Date(),
        });
        await tx.save();

        await reverseReservedWallet(tx, nextStatus.toLowerCase());

        if (tx.userId && tx.userId !== 'default_user') {
          sseService
            .notifyUser(tx.userId, {
              type: 'payment_status_update',
              paymentOrderId: tx.paymentOrderId,
              status: nextStatus,
              failureReason: tx.failureReason,
            })
            .catch(() => null);
        }
      } else {
        await tx.save();
      }
    } else if (eventType.includes('REFUND')) {
      const targetRefundId = String(refundData.refund_id || '');
      const cfRefundStatus = String(refundData.refund_status || '').toUpperCase();
      const normalized =
        cfRefundStatus === 'SUCCESS'
          ? 'SUCCESS'
          : cfRefundStatus === 'FAILED' || cfRefundStatus === 'REJECTED' || cfRefundStatus === 'CANCELLED'
          ? (cfRefundStatus as any)
          : 'PENDING';

      const idx = tx.refunds.findIndex((r) => r.refundId === targetRefundId);
      if (idx > -1) {
        tx.refunds[idx].status = normalized;
        if (refundData.cf_refund_id) {
          tx.refunds[idx].cfRefundId = String(refundData.cf_refund_id);
        }
        if (normalized === 'SUCCESS') {
          tx.refunds[idx].processedAt = new Date();
        }
        tx.refunds[idx].raw = refundData;
      }
      tx.auditLogs.push({
        action: 'Webhook Refund Update',
        actor: 'Cashfree Webhook',
        note: `Refund ${targetRefundId}: ${normalized}`,
        timestamp: new Date(),
      });
      await tx.save();
    } else if (eventType.includes('SUBSCRIPTION') && subData?.subscription_id) {
      tx.auditLogs.push({
        action: 'Webhook Subscription Update',
        actor: 'Cashfree Webhook',
        note: `Subscription ${subData.subscription_id}: ${subData.subscription_status || eventType}`,
        timestamp: new Date(),
      });
      await tx.save();
    } else {
      await tx.save();
    }

    sendSuccess(res, 200, 'Webhook processed', {
      paymentOrderId,
      eventType,
      status: tx.status,
    });
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Webhook processing error');
  }
}

export async function getUserPaymentHistory(req: Request, res: Response): Promise<void> {
  try {
    const userId = String(req.query.userId || 'default_user').trim();
    const payments = await PaymentTransaction.find({ userId })
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();
    sendSuccess(res, 200, 'User payment history fetched', payments);
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Failed to fetch payment history');
  }
}

export async function requestUserRefundOrCancel(req: Request, res: Response): Promise<void> {
  try {
    const { userId, referenceType, referenceId, reason = 'Cancelled by devotee', refundTo } = req.body || {};
    if (!referenceType || !referenceId) {
      sendError(res, 400, 'referenceType and referenceId are required');
      return;
    }

    if (referenceType === 'Order') {
      const cleanId = String(referenceId).replace(/^#/, '');
      const isObjId = mongoose.isValidObjectId(cleanId);
      const order = await Order.findOne({
        $or: [{ orderId: cleanId }, ...(isObjId ? [{ _id: cleanId }] : [])],
      });
      if (!order) {
        sendError(res, 404, 'Order not found');
        return;
      }
      if (userId && order.userId && order.userId !== userId && userId !== 'default_user') {
        sendError(res, 403, 'Not authorized to cancel this order');
        return;
      }
      const nonCancellable = ['Shipped', 'Out for Delivery', 'Delivered', 'Completed', 'Cancelled'];
      if (nonCancellable.includes(order.fulfilmentStatus)) {
        sendError(
          res,
          400,
          `Order cannot be cancelled once status is ${order.fulfilmentStatus}. Contact support for assistance.`
        );
        return;
      }

      if (order.paymentOrderId) {
        const refRes = await processPaymentRefund({
          paymentOrderId: order.paymentOrderId,
          reason,
          refundTo: refundTo === 'wallet' ? 'wallet' : 'gateway',
          initiatedBy: userId || 'Devotee',
        });
        sendSuccess(res, 200, 'Order cancelled and refund initiated', refRes);
        return;
      }

      order.fulfilmentStatus = 'Cancelled';
      order.paymentStatus = 'Refunded';
      order.refundStatus = 'Refunded';
      order.refundedAmount = order.totalAmount;
      await order.save();
      sendSuccess(res, 200, 'Order cancelled successfully', { order });
      return;
    }

    if (referenceType === 'PujaBooking') {
      const cleanId = String(referenceId).replace(/^#?(CHD|RPU|PUJ)-?/i, '');
      const isObjId = mongoose.isValidObjectId(cleanId);
      const booking = isObjId ? await PujaBooking.findById(cleanId) : null;
      if (!booking) {
        sendError(res, 404, 'Booking not found');
        return;
      }
      if (userId && booking.userId && booking.userId !== userId && userId !== 'default_user') {
        sendError(res, 403, 'Not authorized to cancel this booking');
        return;
      }
      if (['Completed', 'Cancelled', 'Seva Performed', 'Prasad Shipped'].includes(String(booking.fulfilmentStatus))) {
        sendError(
          res,
          400,
          `Booking cannot be cancelled once status is ${booking.fulfilmentStatus}.`
        );
        return;
      }

      if (booking.paymentOrderId) {
        const refRes = await processPaymentRefund({
          paymentOrderId: booking.paymentOrderId,
          reason,
          refundTo: refundTo === 'wallet' ? 'wallet' : 'gateway',
          initiatedBy: userId || 'Devotee',
        });
        sendSuccess(res, 200, 'Booking cancelled and refund initiated', refRes);
        return;
      }

      booking.status = 'cancelled';
      booking.fulfilmentStatus = 'Cancelled';
      booking.paymentStatus = 'Refunded';
      booking.refundStatus = 'Refunded';
      booking.refundedAmount = booking.totalAmount;
      await booking.save();
      sendSuccess(res, 200, 'Booking cancelled successfully', { booking });
      return;
    }

    sendError(res, 400, 'Unsupported referenceType for refund/cancellation');
  } catch (err: any) {
    sendError(res, err?.statusCode || 500, err?.message || 'Failed to process cancellation/refund');
  }
}
