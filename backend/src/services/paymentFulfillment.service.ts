import mongoose from 'mongoose';
import PaymentTransaction, {
  IPaymentTransaction,
  PaymentMode,
  PaymentPurpose,
} from '../models/paymentTransaction.model';
import { loadPaymentSettings } from '../models/paymentSettings.model';
import WalletPlan from '../models/walletPlan.model';
import WalletTransaction from '../models/walletTransaction.model';
import UserProfile from '../models/userProfile.model';
import { Order } from '../models/order.model';
import { Product } from '../models/product.model';
import { Cart } from '../models/cart.model';
import { PujaBooking } from '../models/pujaBooking.model';
import { PujaConfig } from '../models/pujaConfig.model';
import { AiChatSession } from '../models/aiChatSession.model';
import { ChadhavaSubscription, computeNextBillingDate } from '../models/chadhavaSubscription.model';
import { isBookingDeadlinePassed } from '../controllers/pujaCatalog.controller';
import { createSubscriptionRecord } from '../controllers/chadhavaSubscription.controller';
import { evaluateCoupon, recordCouponRedemption } from './couponEngine.service';
import Notification from '../models/notification.model';
import PushService from './pushService';
import sseService from './sseService';
import CashfreeService, { formatPaymentMethodLabel } from './cashfree.service';
import { env } from '../config/env';
import { sanitizeAndValidateDevotees } from '../utils/devoteeValidation';

export const DEFAULT_WALLET_PLANS = [
  { planId: 'plan_100', amount: 100, bonusAmount: 0, bonusPercentage: 0, totalCredit: 100, title: 'Starter Talktime', subtitle: 'Quick consult balance', popularTag: '', badgeColor: '#9E1B22' },
  { planId: 'plan_250', amount: 250, bonusAmount: 25, bonusPercentage: 10, totalCredit: 275, title: 'Devotional Pack', subtitle: 'Get ₹25 extra credit', popularTag: 'POPULAR', badgeColor: '#D99426' },
  { planId: 'plan_500', amount: 500, bonusAmount: 100, bonusPercentage: 20, totalCredit: 600, title: 'Vedic Seeker', subtitle: 'Get ₹100 extra credit', popularTag: 'RECOMMENDED', badgeColor: '#2E7D32' },
  { planId: 'plan_1000', amount: 1000, bonusAmount: 250, bonusPercentage: 25, totalCredit: 1250, title: 'Divine Fortune', subtitle: 'Get ₹250 extra credit', popularTag: 'BEST VALUE', badgeColor: '#7B1FA2' },
  { planId: 'plan_2500', amount: 2500, bonusAmount: 750, bonusPercentage: 30, totalCredit: 3250, title: 'Mahurat Special', subtitle: 'Get ₹750 extra credit', popularTag: 'SAVER', badgeColor: '#C2185B' },
  { planId: 'plan_5000', amount: 5000, bonusAmount: 2000, bonusPercentage: 40, totalCredit: 7000, title: 'VIP Celestial Club', subtitle: 'Get ₹2000 extra credit', popularTag: 'VIP CLUB', badgeColor: '#E65100' },
];

export function computeCustomRechargeBonus(amount: number): number {
  if (amount >= 5000) return Math.round(amount * 0.4);
  if (amount >= 2500) return Math.round(amount * 0.3);
  if (amount >= 1000) return Math.round(amount * 0.25);
  if (amount >= 500) return Math.round(amount * 0.2);
  if (amount >= 250) return Math.round(amount * 0.1);
  return 0;
}

export function resolvePublicApiOrigin(reqOrigin?: string): string {
  if (env.PUBLIC_API_URL) return env.PUBLIC_API_URL;
  if (reqOrigin && /^https?:\/\//i.test(reqOrigin)) return reqOrigin.replace(/\/+$/, '');
  return `http://localhost:${env.PORT}`;
}

export function resolveCashfreeHttpsCallbackOrigin(reqOrigin?: string): string {
  if (env.PUBLIC_API_URL && /^https:\/\//i.test(env.PUBLIC_API_URL)) {
    return env.PUBLIC_API_URL;
  }
  if (reqOrigin && /^https:\/\//i.test(reqOrigin)) {
    return reqOrigin.replace(/\/+$/, '');
  }
  return '';
}

export function buildPaymentOrderId(purpose: PaymentPurpose): string {
  const prefixMap: Record<PaymentPurpose, string> = {
    wallet_recharge: 'CFR',
    product_order: 'CFO',
    puja_booking: 'CFP',
    chadhava_booking: 'CFC',
    chadhava_subscription: 'CFS',
    ai_chat_unlock: 'CFA',
    consultation_topup: 'CFT',
  };
  const prefix = prefixMap[purpose] || 'CFX';
  const rand = Math.floor(1000 + Math.random() * 9000);
  return `${prefix}_${Date.now()}_${rand}`;
}

async function resolveUserDetails(userId: string, body: any) {
  let profile: any = null;
  if (mongoose.connection.readyState === 1 && userId && userId !== 'default_user') {
    const isObjId = mongoose.Types.ObjectId.isValid(userId);
    profile = await UserProfile.findOne({
      $or: [{ userId }, ...(isObjId ? [{ _id: new mongoose.Types.ObjectId(userId) }] : [])],
    }).lean();
  }
  const customerName =
    String(
      body.customerName ||
        body.devotees?.[0]?.name ||
        body.shippingAddress?.fullName ||
        profile?.fullName ||
        'Rudhvi Devotee'
    ).trim() || 'Rudhvi Devotee';
  const customerPhone = String(
    body.customerPhone ||
      body.contactDetails?.phone ||
      body.shippingAddress?.phoneNumber ||
      profile?.mobileNumber ||
      '9999999999'
  ).trim();
  const customerEmail = String(
    body.customerEmail ||
      body.contactDetails?.email ||
      profile?.email ||
      ''
  ).trim();

  return {
    profile,
    walletBalance: Math.max(0, Number(profile?.walletBalance || 0)),
    customerName,
    customerPhone,
    customerEmail,
  };
}

export async function reverseReservedWallet(
  paymentTx: IPaymentTransaction | any,
  reason: string
): Promise<number | null> {
  if (!paymentTx || !paymentTx.walletDebited || paymentTx.walletRefundedOnFail) {
    return null;
  }
  const amount = Number(paymentTx.walletUsedAmount || 0);
  if (amount <= 0) return null;

  if (mongoose.connection.readyState !== 1) return null;

  const claimed = await PaymentTransaction.findOneAndUpdate(
    {
      paymentOrderId: paymentTx.paymentOrderId,
      walletDebited: true,
      walletRefundedOnFail: false,
      fulfilled: false,
    },
    {
      $set: { walletRefundedOnFail: true },
      $push: {
        auditLogs: {
          action: 'Wallet Hold Reversed',
          actor: 'System',
          note: `Reversed ₹${amount} back to wallet (${reason})`,
          timestamp: new Date(),
        },
      },
    },
    { new: true }
  );

  if (!claimed) return null;

  const updatedUser = await UserProfile.findOneAndUpdate(
    { userId: paymentTx.userId },
    { $inc: { walletBalance: amount } },
    { new: true, upsert: true }
  ).lean();

  const newBal = Number(updatedUser?.walletBalance || amount);

  await WalletTransaction.create({
    transactionId: `TXN_REV_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
    userId: paymentTx.userId,
    type: 'credit',
    amount,
    balanceAfter: newBal,
    title: 'Wallet Hold Released',
    description: `₹${amount} returned to wallet as ${paymentTx.paymentOrderId} was ${reason}`,
    category: 'refund',
    paymentMethod: 'Rudhvi Wallet',
    paymentOrderId: paymentTx.paymentOrderId,
    status: 'completed',
    metadata: { reason, reversedPaymentOrderId: paymentTx.paymentOrderId },
  }).catch(() => null);

  sseService
    .notifyUser(paymentTx.userId, {
      type: 'balance_updated',
      walletBalance: newBal,
    })
    .catch(() => null);

  return newBal;
}

export async function initiatePaymentFlow(params: {
  body: any;
  requestOrigin?: string;
}) {
  const body = params.body || {};
  const purpose = body.purpose as PaymentPurpose;
  const userId = String(body.userId || 'default_user').trim() || 'default_user';

  if (
    ![
      'wallet_recharge',
      'product_order',
      'puja_booking',
      'chadhava_booking',
      'chadhava_subscription',
      'ai_chat_unlock',
      'consultation_topup',
    ].includes(purpose)
  ) {
    const err: any = new Error('Unsupported payment purpose');
    err.statusCode = 400;
    throw err;
  }

  const settings = await loadPaymentSettings();
  const userCtx = await resolveUserDetails(userId, body);

  let grossAmount = 0;
  let comboDiscount = 0;
  let couponCode = '';
  let couponDiscount = 0;
  let deliveryFee = 0;
  let netPayableAmount = 0;
  let bonusAmount = 0;
  let businessPayload: Record<string, any> = {};
  let orderNote = 'Rudhvi Sacred Payment';

  // 1. Server-side authoritative pricing & validation per purpose
  if (purpose === 'wallet_recharge' || purpose === 'consultation_topup') {
    const planId = String(body.planId || '').trim();
    let rechargeAmount = Number(body.amount);
    let planTitle = String(body.planTitle || 'Wallet Recharge');

    if (planId) {
      let matchedPlan: any = null;
      if (mongoose.connection.readyState === 1) {
        matchedPlan = await WalletPlan.findOne({ planId, isActive: true }).lean();
      }
      if (!matchedPlan) {
        matchedPlan = DEFAULT_WALLET_PLANS.find((p) => p.planId === planId);
      }
      if (matchedPlan) {
        rechargeAmount = Number(matchedPlan.amount);
        bonusAmount = Number(matchedPlan.bonusAmount || 0);
        planTitle = matchedPlan.title || planTitle;
      }
    }

    if (!Number.isFinite(rechargeAmount) || rechargeAmount <= 0) {
      const err: any = new Error('Invalid recharge amount');
      err.statusCode = 400;
      throw err;
    }

    if (rechargeAmount < settings.minRechargeAmount) {
      const err: any = new Error(`Minimum recharge amount is ₹${settings.minRechargeAmount}`);
      err.statusCode = 400;
      throw err;
    }
    if (rechargeAmount > settings.maxRechargeAmount) {
      const err: any = new Error(`Maximum recharge amount is ₹${settings.maxRechargeAmount}`);
      err.statusCode = 400;
      throw err;
    }

    if (!planId) {
      bonusAmount = computeCustomRechargeBonus(rechargeAmount);
    }

    grossAmount = rechargeAmount;
    netPayableAmount = rechargeAmount;
    orderNote = `${planTitle} (₹${rechargeAmount}${bonusAmount > 0 ? ` + ₹${bonusAmount} bonus` : ''})`;
    businessPayload = {
      planId,
      planTitle,
      rechargeAmount,
      bonusAmount,
      totalCredit: rechargeAmount + bonusAmount,
    };
  } else if (purpose === 'product_order') {
    const rawItems = Array.isArray(body.items) ? body.items : [];
    if (rawItems.length === 0) {
      const err: any = new Error('Your cart is empty');
      err.statusCode = 400;
      throw err;
    }

    // Cross-check DB product stock & authoritative prices where available
    const resolvedItems: any[] = [];
    for (const rawItem of rawItems) {
      let itemPrice = Number(rawItem.price || 0);
      const qty = Math.max(1, Number(rawItem.quantity || 1));
      let title = String(rawItem.title || 'Sacred Product');
      let category = String(rawItem.category || '');
      let imageUrl = String(rawItem.imageUrl || '');

      if (mongoose.connection.readyState === 1 && rawItem.productId && mongoose.isValidObjectId(rawItem.productId)) {
        const dbProd: any = await Product.findById(rawItem.productId).lean();
        if (dbProd) {
          if (dbProd.inStock === false || (typeof dbProd.stockCount === 'number' && dbProd.stockCount < qty)) {
            const err: any = new Error(`${dbProd.title} is currently out of stock`);
            err.statusCode = 400;
            throw err;
          }
          title = dbProd.title || title;
          category = dbProd.category || category;
          imageUrl = imageUrl || dbProd.imageUrl || '';
          if (rawItem.variantId && Array.isArray(dbProd.variants)) {
            const vMatch = dbProd.variants.find(
              (v: any) => String(v.id || v._id) === String(rawItem.variantId)
            );
            if (vMatch && Number(vMatch.price) >= 0) {
              itemPrice = Number(vMatch.price);
            }
          } else if (!rawItem.isAddOn && !rawItem.isFreeGift && Number(dbProd.price) > 0) {
            itemPrice = Number(dbProd.price);
          }
        }
      }

      resolvedItems.push({
        productId: String(rawItem.productId || rawItem.id || 'prod_default'),
        title,
        price: Math.max(0, itemPrice),
        quantity: qty,
        variantId: rawItem.variantId || '',
        variantLabel: rawItem.variantLabel || '',
        isAddOn: Boolean(rawItem.isAddOn),
        isFreeGift: Boolean(rawItem.isFreeGift),
        imageUrl,
        category,
      });
    }

    const subtotal = resolvedItems.reduce((sum, it) => sum + it.price * it.quantity, 0);
    deliveryFee =
      subtotal >= settings.freeShippingThreshold ? 0 : Number(settings.flatShippingFee || 49);
    couponCode = String(body.couponCode || '').trim().toUpperCase();

    if (couponCode) {
      const couponEval = await evaluateCoupon({
        code: couponCode,
        contextType: 'store',
        items: resolvedItems.map((it) => ({
          id: it.productId,
          title: it.title,
          category: it.category,
          price: it.price,
          quantity: it.quantity,
        })),
        subtotal,
        shippingFee: deliveryFee,
        userId,
        userPhone: userCtx.customerPhone,
      });

      if (!couponEval.valid) {
        const err: any = new Error(couponEval.reasonMessage || 'Coupon is invalid');
        err.statusCode = 400;
        throw err;
      }

      if (couponEval.freeShipping) {
        deliveryFee = 0;
        couponDiscount = 0;
      } else {
        couponDiscount = Math.round(couponEval.discountAmount || 0);
      }

      if (couponEval.freeItems && couponEval.freeItems.length > 0) {
        couponEval.freeItems.forEach((fi) => {
          resolvedItems.push({
            productId: fi.productId,
            title: fi.title,
            price: 0,
            quantity: fi.quantity,
            imageUrl: fi.imageUrl || '',
            isFreeGift: true,
          });
        });
      }
    }

    grossAmount = subtotal + deliveryFee;
    netPayableAmount = Math.max(0, subtotal + deliveryFee - couponDiscount);
    orderNote = `Rudhvi Store Order (${resolvedItems.length} items)`;
    businessPayload = {
      items: resolvedItems,
      subtotal,
      deliveryFee,
      discount: couponDiscount,
      couponCode,
      totalAmount: netPayableAmount,
      shippingAddress: body.shippingAddress || {},
      notes: body.notes || 'Items energized with Vedic mantras prior to dispatch.',
    };
  } else if (
    purpose === 'puja_booking' ||
    purpose === 'chadhava_booking' ||
    purpose === 'chadhava_subscription'
  ) {
    const isChadhava = purpose !== 'puja_booking' || body.moduleType === 'chadhava';
    const devoteeCheck = sanitizeAndValidateDevotees(body.devotees);
    if (!devoteeCheck.valid) {
      const err: any = new Error(
        devoteeCheck.errorMessage || "Minimum 1 devotee's details (name and gender) are required."
      );
      err.statusCode = 400;
      throw err;
    }
    if (body.pujaId && mongoose.connection.readyState === 1) {
      const targetPuja = await PujaConfig.findOne({ pujaId: String(body.pujaId) }).lean();
      if (
        targetPuja &&
        (isBookingDeadlinePassed(targetPuja.bookingDeadline) ||
          targetPuja.publishing?.acceptBookings === false)
      ) {
        const err: any = new Error('Booking closed for this ritual');
        err.statusCode = 400;
        throw err;
      }
    }

    const selectedPackages = Array.isArray(body.selectedPackages) ? body.selectedPackages : [];
    const optionalSevas = Array.isArray(body.optionalSevas) ? body.optionalSevas : [];
    const pkgPrice =
      isChadhava && selectedPackages.length > 0
        ? selectedPackages.reduce(
            (sum: number, item: any) => sum + Number(item.price || 0) * Math.max(1, Number(item.quantity || 1)),
            0
          )
        : Number(body.selectedPackage?.price || 0);
    const sevaRegularTotal = optionalSevas.reduce(
      (sum: number, s: any) => sum + Number(s.price || 0) * Math.max(1, Number(s.quantity || 1)),
      0
    );
    comboDiscount = Math.min(sevaRegularTotal, Math.max(0, Number(body.comboDiscountAmount || 0)));
    const netSevasTotal = Math.max(0, sevaRegularTotal - comboDiscount);
    const subtotalBeforeCoupon = Math.max(0, pkgPrice + netSevasTotal);

    couponCode = String(body.couponCode || '').trim().toUpperCase();
    if (couponCode) {
      const couponEval = await evaluateCoupon({
        code: couponCode,
        contextType: isChadhava ? 'chadhava' : 'puja',
        items: [
          {
            id: String(body.pujaId || body.selectedPackage?.id || (isChadhava ? 'chadhava' : 'puja')),
            title: body.pujaTitle,
            price: subtotalBeforeCoupon,
            quantity: 1,
          },
        ],
        subtotal: subtotalBeforeCoupon,
        userId,
        userPhone: userCtx.customerPhone,
      });

      if (!couponEval.valid) {
        const err: any = new Error(couponEval.reasonMessage || 'Coupon is invalid');
        err.statusCode = 400;
        throw err;
      }
      couponDiscount = Math.round(couponEval.discountAmount || 0);
    }

    grossAmount = pkgPrice + sevaRegularTotal;
    netPayableAmount = Math.max(0, subtotalBeforeCoupon - couponDiscount);
    orderNote = `${isChadhava ? 'Chadhava' : 'Online Puja'}: ${body.pujaTitle || 'Sacred Ritual'}`;
    businessPayload = {
      moduleType: isChadhava ? 'chadhava' : 'puja',
      pujaId: body.pujaId || '',
      pujaTitle: body.pujaTitle || (isChadhava ? 'Temple Chadhava' : 'Online Puja'),
      templeLocation: body.templeLocation || '',
      pujaDate: body.pujaDate || '',
      chadhavaImage: body.chadhavaImage || '',
      selectedPackage: body.selectedPackage || {
        id: 'default',
        name: 'Standard',
        devoteeCount: 1,
        price: pkgPrice,
      },
      selectedPackages,
      devotees: devoteeCheck.devotees,
      contactDetails: {
        phone: userCtx.customerPhone,
        email: userCtx.customerEmail,
      },
      deliveryAddress: body.deliveryAddress,
      requiresShipping: Boolean(body.requiresShipping),
      optionalSevas,
      comboDiscountAmount: comboDiscount,
      couponCode,
      discountAmount: couponDiscount,
      totalAmount: netPayableAmount,
    };
  } else if (purpose === 'ai_chat_unlock') {
    const unlockPrice = Number(settings.aiUnlockPrice ?? 19);
    grossAmount = unlockPrice;
    netPayableAmount = unlockPrice;
    orderNote = `AI Chat Unlock (${body.astrologerName || 'Rishi Vedant'})`;
    businessPayload = {
      astrologerName: String(body.astrologerName || 'Rishi Vedant').trim(),
      unlockPrice,
    };
  }

  // 2. Determine payment mode (Wallet / Cashfree / Split Wallet + Cashfree / Free ₹0)
  const requestedMode = String(body.paymentMode || (body.useWallet ? 'wallet' : 'cashfree')).toLowerCase();
  const useWalletFlag =
    Boolean(body.useWallet) ||
    requestedMode === 'wallet' ||
    requestedMode === 'wallet_plus_cashfree' ||
    requestedMode === 'split';

  let walletUsedAmount = 0;
  let gatewayAmount = netPayableAmount;
  let paymentMode: PaymentMode = 'cashfree';

  if (netPayableAmount <= 0) {
    paymentMode = 'free_zero_payable';
    walletUsedAmount = 0;
    gatewayAmount = 0;
  } else if (purpose === 'wallet_recharge' || purpose === 'consultation_topup') {
    // Wallet recharge MUST go through Cashfree gateway (never pay wallet with wallet!)
    if (!settings.cashfreeEnabled) {
      const err: any = new Error('Cashfree payment gateway is currently disabled by administrator.');
      err.statusCode = 503;
      throw err;
    }
    paymentMode = 'cashfree';
    walletUsedAmount = 0;
    gatewayAmount = netPayableAmount;
  } else if (requestedMode === 'wallet') {
    if (!settings.walletEnabled) {
      const err: any = new Error('Wallet payments are currently disabled by administrator.');
      err.statusCode = 400;
      throw err;
    }
    if (userCtx.walletBalance < netPayableAmount) {
      const err: any = new Error(
        `Insufficient Rudhvi Wallet balance (Available: ₹${userCtx.walletBalance}, Required: ₹${netPayableAmount})`
      );
      err.statusCode = 402;
      throw err;
    }
    paymentMode = 'wallet';
    walletUsedAmount = netPayableAmount;
    gatewayAmount = 0;
  } else if (useWalletFlag && userCtx.walletBalance > 0) {
    if (!settings.hybridSplitEnabled && userCtx.walletBalance < netPayableAmount) {
      const err: any = new Error('Split Wallet + Gateway payment is currently disabled.');
      err.statusCode = 400;
      throw err;
    }
    walletUsedAmount = Math.min(userCtx.walletBalance, netPayableAmount);
    gatewayAmount = Math.max(0, netPayableAmount - walletUsedAmount);
    paymentMode = gatewayAmount === 0 ? 'wallet' : 'wallet_plus_cashfree';
  } else {
    if (!settings.cashfreeEnabled) {
      const err: any = new Error('Cashfree payment gateway is currently disabled by administrator.');
      err.statusCode = 503;
      throw err;
    }
    paymentMode = 'cashfree';
    walletUsedAmount = 0;
    gatewayAmount = netPayableAmount;
  }

  // 3. Reserve/debit wallet portion atomically if walletUsedAmount > 0
  const paymentOrderId = buildPaymentOrderId(purpose);
  let walletDebited = false;
  let balanceAfterHold = userCtx.walletBalance;

  if (walletUsedAmount > 0 && mongoose.connection.readyState === 1) {
    const updatedUser = await UserProfile.findOneAndUpdate(
      { userId, walletBalance: { $gte: walletUsedAmount } },
      { $inc: { walletBalance: -walletUsedAmount } },
      { new: true }
    ).lean();

    if (!updatedUser) {
      const err: any = new Error(
        `Insufficient Rudhvi Wallet balance for ₹${walletUsedAmount} deduction.`
      );
      err.statusCode = 402;
      throw err;
    }
    walletDebited = true;
    balanceAfterHold = Number(updatedUser.walletBalance || 0);

    await WalletTransaction.create({
      transactionId: `TXN_PAY_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
      userId,
      type: 'debit',
      amount: walletUsedAmount,
      balanceAfter: balanceAfterHold,
      title: orderNote,
      description:
        gatewayAmount > 0
          ? `Wallet part (₹${walletUsedAmount}) reserved for ${paymentOrderId}`
          : `Paid ₹${walletUsedAmount} via Rudhvi Wallet`,
      category:
        purpose === 'product_order'
          ? 'shop'
          : purpose === 'puja_booking'
          ? 'puja'
          : purpose.startsWith('chadhava')
          ? 'chadhava'
          : 'consultation',
      paymentMethod: gatewayAmount > 0 ? 'Wallet + Cashfree' : 'Rudhvi Wallet',
      paymentOrderId,
      status: 'completed',
      metadata: { purpose, paymentOrderId, gatewayAmount },
    }).catch(() => null);

    sseService
      .notifyUser(userId, {
        type: 'balance_updated',
        walletBalance: balanceAfterHold,
      })
      .catch(() => null);
  }

  // 4. If 100% Wallet or ₹0 Free checkout, create PAID transaction and fulfill immediately
  if (gatewayAmount <= 0) {
    const txDoc = await PaymentTransaction.create({
      paymentOrderId,
      environment: env.CASHFREE_ENV,
      purpose,
      userId,
      customerName: userCtx.customerName,
      customerPhone: userCtx.customerPhone,
      customerEmail: userCtx.customerEmail,
      grossAmount,
      comboDiscount,
      couponCode,
      couponDiscount,
      deliveryFee,
      netPayableAmount,
      walletUsedAmount,
      gatewayAmount: 0,
      bonusAmount,
      currency: 'INR',
      paymentMode,
      status: 'PAID',
      cashfreeOrderStatus: 'PAID',
      paymentMethod: paymentMode === 'free_zero_payable' ? 'Coupon / Free' : 'Rudhvi Wallet',
      walletDebited,
      businessPayload,
      paidAt: new Date(),
      auditLogs: [
        {
          action: 'Payment Completed',
          actor: userId,
          note:
            paymentMode === 'free_zero_payable'
              ? 'Zero payable checkout completed'
              : `Paid ₹${walletUsedAmount} via Rudhvi Wallet`,
          timestamp: new Date(),
        },
      ],
    });

    const fulfillment = await fulfillPaymentTransaction(txDoc.paymentOrderId, 'wallet_or_free');
    return {
      paymentOrderId,
      status: 'PAID',
      paymentMode,
      requiresGatewayCheckout: false,
      walletUsedAmount,
      gatewayAmount: 0,
      netPayableAmount,
      newWalletBalance: fulfillment?.newWalletBalance ?? balanceAfterHold,
      fulfillment,
    };
  }

  // 5. Create Cashfree Sandbox / Production Order (+ Payment Link fallback)
  const publicOrigin = resolvePublicApiOrigin(params.requestOrigin);
  const httpsCallbackOrigin = resolveCashfreeHttpsCallbackOrigin(params.requestOrigin);
  const returnUrl = httpsCallbackOrigin
    ? `${httpsCallbackOrigin}${env.API_PREFIX}/payments/callback?order_id={order_id}`
    : undefined;
  const notifyUrl = httpsCallbackOrigin
    ? `${httpsCallbackOrigin}${env.API_PREFIX}/payments/webhook`
    : undefined;

  const allowedMethods: string[] = [];
  if (settings.upiEnabled) allowedMethods.push('upi');
  if (settings.cardsEnabled) allowedMethods.push('cc', 'dc');
  if (settings.netbankingEnabled) allowedMethods.push('nb');
  if (settings.walletsEnabled) allowedMethods.push('app');

  let cfOrder: any = null;
  try {
    cfOrder = await CashfreeService.createOrder({
      orderId: paymentOrderId,
      orderAmount: gatewayAmount,
      orderCurrency: 'INR',
      customerDetails: {
        customer_id: userId,
        customer_name: userCtx.customerName,
        customer_email: userCtx.customerEmail,
        customer_phone: userCtx.customerPhone,
      },
      returnUrl,
      notifyUrl,
      paymentMethods:
        allowedMethods.length > 0 && allowedMethods.length < 5
          ? allowedMethods.join(',')
          : undefined,
      orderNote,
      orderTags: {
        purpose,
        userId: userId.slice(0, 48),
      },
    });
  } catch (err) {
    // Rollback wallet reservation if Cashfree order creation failed!
    if (walletDebited) {
      await UserProfile.findOneAndUpdate(
        { userId },
        { $inc: { walletBalance: walletUsedAmount } }
      ).catch(() => null);
    }
    throw err;
  }

  // Optional Chadhava Cashfree subscription plan/mandate setup when recurring items exist
  let cfSubscriptionInfo: any = null;
  if (
    (purpose === 'chadhava_booking' || purpose === 'chadhava_subscription') &&
    Array.isArray(businessPayload.selectedPackages)
  ) {
    const subLine = businessPayload.selectedPackages.find(
      (p: any) => p?.purchaseType === 'subscription'
    );
    if (subLine) {
      try {
        const cycleMap: Record<string, 'WEEK' | 'MONTH' | 'YEAR'> = {
          Weekly: 'WEEK',
          Monthly: 'MONTH',
          Quarterly: 'MONTH',
          Yearly: 'YEAR',
        };
        const cycle = String(subLine.billingCycle || 'Monthly');
        const planId = `rudhvi_plan_${String(subLine.id || 'sub').replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 20)}_${Date.now().toString().slice(-6)}`;
        const amt = Math.max(1, Number(subLine.price || gatewayAmount) * Number(subLine.quantity || 1));
        await CashfreeService.createSubscriptionPlan({
          planId,
          planName: String(subLine.name || 'Chadhava Subscription').slice(0, 38),
          recurringAmount: amt,
          maxAmount: amt,
          intervalType: cycleMap[cycle] || 'MONTH',
          intervals: cycle === 'Quarterly' ? 3 : 1,
        });
        cfSubscriptionInfo = { cfPlanId: planId };
      } catch {
        // Keep initial Cashfree order flowing smoothly even if plan registration is skipped
      }
    }
  }

  const checkoutUrl = `${publicOrigin}${env.API_PREFIX}/payments/checkout/${encodeURIComponent(
    paymentOrderId
  )}`;

  const txDoc = await PaymentTransaction.create({
    paymentOrderId,
    cfOrderId: String(cfOrder?.cf_order_id || ''),
    paymentSessionId: String(cfOrder?.payment_session_id || ''),
    environment: env.CASHFREE_ENV,
    purpose,
    userId,
    customerName: userCtx.customerName,
    customerPhone: userCtx.customerPhone,
    customerEmail: userCtx.customerEmail,
    grossAmount,
    comboDiscount,
    couponCode,
    couponDiscount,
    deliveryFee,
    netPayableAmount,
    walletUsedAmount,
    gatewayAmount,
    bonusAmount,
    currency: 'INR',
    paymentMode,
    status: 'PENDING',
    cashfreeOrderStatus: String(cfOrder?.order_status || 'ACTIVE'),
    paymentMethod: paymentMode === 'wallet_plus_cashfree' ? 'Wallet + Cashfree' : 'Cashfree',
    walletDebited,
    businessPayload: {
      ...businessPayload,
      ...(cfSubscriptionInfo || {}),
    },
    expiresAt: cfOrder?.order_expiry_time ? new Date(cfOrder.order_expiry_time) : undefined,
    auditLogs: [
      {
        action: 'Cashfree Order Created',
        actor: userId,
        note: `Created Cashfree order ${paymentOrderId} (cf_order_id: ${cfOrder?.cf_order_id || ''}) for ₹${gatewayAmount}`,
        timestamp: new Date(),
      },
    ],
  });

  return {
    paymentOrderId: txDoc.paymentOrderId,
    cfOrderId: txDoc.cfOrderId,
    paymentSessionId: txDoc.paymentSessionId,
    checkoutUrl,
    environment: env.CASHFREE_ENV,
    status: txDoc.status,
    paymentMode,
    requiresGatewayCheckout: true,
    grossAmount,
    couponDiscount,
    comboDiscount,
    deliveryFee,
    walletUsedAmount,
    gatewayAmount,
    netPayableAmount,
    bonusAmount,
    newWalletBalance: balanceAfterHold,
  };
}

export async function fulfillPaymentTransaction(
  paymentOrderId: string,
  source = 'gateway_verification'
): Promise<Record<string, any>> {
  const claimed = await PaymentTransaction.findOneAndUpdate(
    { paymentOrderId, fulfilled: false },
    {
      $set: {
        fulfilled: true,
        fulfilledAt: new Date(),
        status: 'PAID',
        paidAt: new Date(),
        reconciled: true,
        reconciledAt: new Date(),
      },
      $push: {
        auditLogs: {
          action: 'Payment Fulfilled',
          actor: 'System',
          note: `Fulfilled via ${source}`,
          timestamp: new Date(),
        },
      },
    },
    { new: true }
  );

  if (!claimed) {
    const existing = await PaymentTransaction.findOne({ paymentOrderId }).lean();
    return {
      alreadyFulfilled: true,
      paymentOrderId,
      status: existing?.status || 'PAID',
      referenceType: existing?.referenceType,
      referenceId: existing?.referenceId,
      referenceMongoId: existing?.referenceMongoId,
    };
  }

  const payload = claimed.businessPayload || {};
  const userId = claimed.userId || 'default_user';
  let referenceType: IPaymentTransaction['referenceType'] = 'None';
  let referenceId = '';
  let referenceMongoId = '';
  let newWalletBalance: number | undefined;
  let createdRecord: any = null;

  try {
    if (claimed.purpose === 'wallet_recharge' || claimed.purpose === 'consultation_topup') {
      const rechargeAmount = Number(payload.rechargeAmount ?? claimed.netPayableAmount);
      const bonus = Number(payload.bonusAmount ?? claimed.bonusAmount ?? 0);
      const totalAdded = rechargeAmount + bonus;
      const planTitle = String(payload.planTitle || 'Wallet Recharge');

      const updatedUser = await UserProfile.findOneAndUpdate(
        { userId },
        { $inc: { walletBalance: totalAdded } },
        { new: true, upsert: true }
      ).lean();

      newWalletBalance = Number(updatedUser?.walletBalance ?? totalAdded);
      const txId = `TXN_CF_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;

      const wTx = await WalletTransaction.create({
        transactionId: txId,
        userId,
        type: 'credit',
        amount: totalAdded,
        bonusAmount: bonus,
        balanceAfter: newWalletBalance,
        title: planTitle,
        description: `Recharge ₹${rechargeAmount}${bonus > 0 ? ` + Bonus ₹${bonus}` : ''} via ${claimed.paymentMethod || 'Cashfree'}`,
        category: 'recharge',
        paymentMethod: claimed.paymentMethod || 'Cashfree',
        paymentOrderId: claimed.paymentOrderId,
        cfOrderId: claimed.cfOrderId || '',
        cfPaymentId: claimed.cfPaymentId || '',
        gatewayRef: claimed.cfPaymentId || claimed.paymentOrderId,
        status: 'completed',
        metadata: {
          rechargeAmount,
          bonusAmount: bonus,
          paymentOrderId: claimed.paymentOrderId,
          cfPaymentId: claimed.cfPaymentId || '',
        },
      });

      referenceType = 'WalletTransaction';
      referenceId = txId;
      referenceMongoId = String(wTx._id);
      createdRecord = {
        transactionId: txId,
        addedAmount: totalAdded,
        rechargeAmount,
        bonusAmount: bonus,
        newBalance: newWalletBalance,
      };

      await Notification.create({
        notificationId: `NOTIF_REC_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        userId,
        title: 'Wallet Recharged Successfully! ✨',
        message: `₹${totalAdded} credited to your Rudhvi Wallet (Recharge: ₹${rechargeAmount}${bonus > 0 ? ` + Bonus: ₹${bonus}` : ''}). Current balance: ₹${newWalletBalance}.`,
        type: 'recharge',
        isRead: false,
        actionRoute: 'recharge',
        iconName: 'wallet-outline',
        iconColor: '#2E7D32',
      }).catch(() => null);

      PushService.sendPaymentSuccessNotification(userId, totalAdded).catch(() => null);
      sseService
        .notifyUser(userId, {
          type: 'balance_updated',
          walletBalance: newWalletBalance,
          paymentOrderId: claimed.paymentOrderId,
        })
        .catch(() => null);
    } else if (claimed.purpose === 'product_order') {
      const orderId = 'RPR-' + Math.floor(100000 + Math.random() * 900000);
      const items = Array.isArray(payload.items) ? payload.items : [];
      const savedOrder = await Order.create({
        orderId,
        userId,
        customerName: claimed.customerName,
        customerPhone: claimed.customerPhone,
        customerEmail: claimed.customerEmail,
        shippingAddress: payload.shippingAddress || {},
        items,
        subtotal: Number(payload.subtotal || claimed.grossAmount),
        discount: Number(payload.discount || claimed.couponDiscount || 0),
        couponCode: claimed.couponCode || '',
        deliveryFee: Number(payload.deliveryFee ?? claimed.deliveryFee ?? 0),
        totalAmount: Number(claimed.netPayableAmount),
        paymentStatus: 'Paid',
        paymentMethod: claimed.paymentMethod || 'Cashfree',
        paymentOrderId: claimed.paymentOrderId,
        cfOrderId: claimed.cfOrderId || '',
        cfPaymentId: claimed.cfPaymentId || '',
        gatewayRef: claimed.cfPaymentId || claimed.paymentOrderId,
        walletPaidAmount: Number(claimed.walletUsedAmount || 0),
        gatewayPaidAmount: Number(claimed.gatewayAmount || 0),
        refundStatus: 'None',
        refundedAmount: 0,
        paidAt: new Date(),
        fulfilmentStatus: 'Packing',
        notes: payload.notes || 'Items energized with Vedic mantras prior to dispatch.',
        auditActivity: [
          {
            title: `Payment verified (${claimed.paymentMethod || 'Cashfree'}) • Order Confirmed`,
            timestamp: new Date(),
            actor: 'System',
          },
        ],
      });

      // Deduct inventory stock
      for (const item of items) {
        if (item.productId && mongoose.isValidObjectId(item.productId)) {
          await Product.findByIdAndUpdate(item.productId, {
            $inc: { stockCount: -Number(item.quantity || 1) },
          }).catch(() => null);
        }
      }

      // Mark user's unconverted cart(s) as converted
      const rawPhone = String(claimed.customerPhone || '').replace(/\D/g, '');
      const last10 = rawPhone.length >= 10 ? rawPhone.slice(-10) : '';
      const cartMatchOr: any[] = [{ userId }];
      if (last10) {
        cartMatchOr.push({ customerPhone: new RegExp(`${last10}$`) });
      }
      await Cart.updateMany(
        { $or: cartMatchOr, convertedToOrder: false },
        {
          $set: {
            convertedToOrder: true,
            convertedOrderId: orderId,
            status: 'converted',
            abandonedAt: null,
            updatedAt: new Date(),
          },
        }
      ).catch(() => null);

      if (claimed.couponCode) {
        await recordCouponRedemption({
          code: claimed.couponCode,
          userId,
          userPhone: claimed.customerPhone,
          orderId,
        }).catch(() => null);
      }

      referenceType = 'Order';
      referenceId = orderId;
      referenceMongoId = String(savedOrder._id);
      createdRecord = savedOrder.toObject ? savedOrder.toObject() : savedOrder;

      if (userId && userId !== 'default_user') {
        const orderTitle = 'Sacred Order Placed! 🙏';
        const orderMsg = `Your order #${orderId} (₹${claimed.netPayableAmount}) payment is verified and is being prepared.`;
        await Notification.create({
          notificationId: `NOTIF_ORDER_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          userId,
          title: orderTitle,
          message: orderMsg,
          type: 'order',
          isRead: false,
          actionRoute: 'my_orders',
          actionParams: {
            orderId,
            rawOrderId: referenceMongoId,
          },
          iconName: 'bag-check-outline',
          iconColor: '#EA580C',
        }).catch(() => null);

        PushService.sendPushNotification(userId, {
          title: orderTitle,
          body: orderMsg,
          data: {
            type: 'order_created',
            actionRoute: 'my_orders',
            orderId,
            rawOrderId: referenceMongoId,
          },
        }).catch(() => null);
      }
    } else if (
      claimed.purpose === 'puja_booking' ||
      claimed.purpose === 'chadhava_booking' ||
      claimed.purpose === 'chadhava_subscription'
    ) {
      const isChadhava =
        claimed.purpose !== 'puja_booking' || payload.moduleType === 'chadhava';
      const savedBooking = await PujaBooking.create({
        moduleType: isChadhava ? 'chadhava' : 'puja',
        pujaId: payload.pujaId || '',
        userId,
        pujaTitle: payload.pujaTitle || (isChadhava ? 'Temple Chadhava' : 'Online Puja'),
        templeLocation: payload.templeLocation || '',
        pujaDate: payload.pujaDate || '',
        chadhavaImage: payload.chadhavaImage || '',
        selectedPackage: payload.selectedPackage,
        selectedPackages: Array.isArray(payload.selectedPackages) ? payload.selectedPackages : [],
        devotees: Array.isArray(payload.devotees) ? payload.devotees : [],
        contactDetails: payload.contactDetails || {
          phone: claimed.customerPhone,
          email: claimed.customerEmail,
        },
        deliveryAddress: payload.deliveryAddress,
        requiresShipping: Boolean(payload.requiresShipping),
        optionalSevas: Array.isArray(payload.optionalSevas) ? payload.optionalSevas : [],
        comboDiscountAmount: Number(payload.comboDiscountAmount || 0),
        couponCode: claimed.couponCode || '',
        discountAmount: Number(claimed.couponDiscount || 0),
        totalAmount: Number(claimed.netPayableAmount),
        status: 'confirmed',
        fulfilmentStatus: 'Confirmed',
        paymentStatus: 'Paid',
        paymentMethod: claimed.paymentMethod || 'Cashfree',
        paymentOrderId: claimed.paymentOrderId,
        cfOrderId: claimed.cfOrderId || '',
        cfPaymentId: claimed.cfPaymentId || '',
        gatewayRef: claimed.cfPaymentId || claimed.paymentOrderId,
        walletPaidAmount: Number(claimed.walletUsedAmount || 0),
        gatewayPaidAmount: Number(claimed.gatewayAmount || 0),
        refundStatus: 'None',
        refundedAmount: 0,
        paidAt: new Date(),
        auditActivity: [
          {
            action: `${isChadhava ? 'Chadhava offering' : 'Puja booking'} confirmed • Payment verified (${claimed.paymentMethod || 'Cashfree'})`,
            actor: 'System',
            timestamp: new Date(),
          },
        ],
      });

      const shortCode = `${isChadhava ? 'CHD' : 'RPU'}-${savedBooking._id.toString().slice(-6).toUpperCase()}`;

      if (claimed.couponCode) {
        await recordCouponRedemption({
          code: claimed.couponCode,
          userId,
          userPhone: claimed.customerPhone,
          orderId: String(savedBooking._id),
        }).catch(() => null);
      }

      if (isChadhava && Array.isArray(payload.selectedPackages)) {
        const subLines = payload.selectedPackages.filter(
          (line: any) => line?.purchaseType === 'subscription'
        );
        for (const line of subLines) {
          const createdSub = await createSubscriptionRecord({
            userId,
            customerPhone: claimed.customerPhone,
            customerName: claimed.customerName,
            chadhavaId: String(line.id || payload.pujaId || payload.pujaTitle || 'chadhava'),
            chadhavaTitle: String(line.name || payload.pujaTitle || 'Chadhava'),
            chadhavaImage: String(line.image || payload.chadhavaImage || ''),
            packageId: String(line.id || payload.pujaId || 'chadhava'),
            packageName: `${line.billingCycle || 'Monthly'} Chadhava`,
            quantity: Number(line.quantity || 1),
            unitPrice: Number(line.price || 0),
            billingCycle: line.billingCycle || 'Monthly',
          }).catch(() => null);

          if (createdSub) {
            await ChadhavaSubscription.findByIdAndUpdate(createdSub._id, {
              $set: {
                paymentOrderId: claimed.paymentOrderId,
                cfPlanId: payload.cfPlanId || '',
                lastPaymentAt: new Date(),
                paymentMethod: claimed.paymentMethod || 'Cashfree',
                mandateStatus: 'active',
              },
            }).catch(() => null);
          }
        }
      }

      referenceType = 'PujaBooking';
      referenceId = shortCode;
      referenceMongoId = String(savedBooking._id);
      createdRecord = {
        ...(savedBooking.toObject ? savedBooking.toObject() : savedBooking),
        bookingId: shortCode,
      };

      if (userId && userId !== 'default_user') {
        const pujaTitle = payload.pujaTitle || (isChadhava ? 'Temple Chadhava' : 'Online Puja');
        const notifTitle = isChadhava ? 'Sacred Chadhava Confirmed 🙏' : 'Sacred Puja Booked 🙏';
        const notifMsg = isChadhava
          ? `Your ${pujaTitle} offering (#${shortCode}) payment is verified. Track Sankalp & darshan updates anytime in My Chadhavas.`
          : `Your ${pujaTitle} booking (#${shortCode}) is confirmed. Verified temple priests will perform your Sankalp on the scheduled date.`;

        await Notification.create({
          notificationId: `NOTIF_${isChadhava ? 'CHAD' : 'PUJA'}_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
          userId,
          title: notifTitle,
          message: notifMsg,
          type: 'puja',
          isRead: false,
          actionRoute: isChadhava ? 'my_offerings' : 'puja_booking',
          actionParams: {
            bookingId: referenceMongoId,
            moduleType: isChadhava ? 'chadhava' : 'puja',
          },
          iconName: isChadhava ? 'flower-outline' : 'sparkles-outline',
          iconColor: '#9E1B22',
        }).catch(() => null);

        sseService
          .notifyUser(userId, {
            type: isChadhava ? 'chadhava_status_update' : 'puja_status_update',
            bookingId: referenceMongoId,
            status: 'Confirmed',
            title: notifTitle,
            message: notifMsg,
          })
          .catch(() => null);

        PushService.sendPushNotification(userId, {
          title: notifTitle,
          body: notifMsg,
          data: {
            type: isChadhava ? 'chadhava_booking_confirmed' : 'puja_booking_confirmed',
            actionRoute: isChadhava ? 'my_offerings' : 'puja_booking',
            bookingId: referenceMongoId,
            moduleType: isChadhava ? 'chadhava' : 'puja',
          },
        }).catch(() => null);
      }
    } else if (claimed.purpose === 'ai_chat_unlock') {
      const astrologerName = String(payload.astrologerName || 'Rishi Vedant').trim();
      const updatedSession = await AiChatSession.findOneAndUpdate(
        { userId, astrologerName },
        { $set: { isUnlocked: true } },
        { upsert: true, new: true }
      ).lean();

      referenceType = 'AiChatSession';
      referenceId = astrologerName;
      referenceMongoId = updatedSession?._id ? String(updatedSession._id) : '';
      createdRecord = updatedSession;
    }

    await PaymentTransaction.findOneAndUpdate(
      { paymentOrderId },
      {
        $set: {
          referenceType,
          referenceId,
          referenceMongoId,
        },
      }
    );

    if (userId && userId !== 'default_user') {
      sseService
        .notifyUser(userId, {
          type: 'payment_status_update',
          paymentOrderId,
          status: 'PAID',
          purpose: claimed.purpose,
          referenceType,
          referenceId,
          referenceMongoId,
          newWalletBalance,
        })
        .catch(() => null);
    }

    return {
      alreadyFulfilled: false,
      paymentOrderId,
      status: 'PAID',
      purpose: claimed.purpose,
      referenceType,
      referenceId,
      referenceMongoId,
      newWalletBalance,
      record: createdRecord,
    };
  } catch (error) {
    // Release fulfillment lock on unexpected error so verification can safely retry
    await PaymentTransaction.findOneAndUpdate(
      { paymentOrderId },
      {
        $set: { fulfilled: false },
        $push: {
          auditLogs: {
            action: 'Fulfillment Error',
            actor: 'System',
            note: (error as Error).message || 'Fulfillment failed',
            timestamp: new Date(),
          },
        },
      }
    ).catch(() => null);
    throw error;
  }
}

export async function reconcilePaymentWithCashfree(
  paymentOrderId: string,
  actor = 'System'
): Promise<{
  payment: IPaymentTransaction | null;
  fulfillment?: Record<string, any>;
  gatewayOrder?: any;
  gatewayPayments?: any[];
}> {
  const tx = await PaymentTransaction.findOne({ paymentOrderId });
  if (!tx) {
    const err: any = new Error(`Payment transaction ${paymentOrderId} not found`);
    err.statusCode = 404;
    throw err;
  }

  if (tx.paymentMode === 'wallet' || tx.paymentMode === 'free_zero_payable') {
    return { payment: tx };
  }

  if (tx.fulfilled && ['PAID', 'REFUNDED', 'PARTIALLY_REFUNDED'].includes(tx.status)) {
    return { payment: tx };
  }

  const [gatewayOrder, gatewayPayments] = await Promise.all([
    CashfreeService.getOrder(paymentOrderId),
    CashfreeService.getOrderPayments(paymentOrderId).catch(() => []),
  ]);

  const cfOrderStatus = String(gatewayOrder?.order_status || '').toUpperCase();
  const successPayment = gatewayPayments.find(
    (p: any) => String(p.payment_status || '').toUpperCase() === 'SUCCESS'
  );
  const latestAttempt = successPayment || gatewayPayments[0] || null;

  tx.lastCheckedAt = new Date();
  tx.cashfreeOrderStatus = cfOrderStatus || tx.cashfreeOrderStatus;
  if (gatewayOrder?.cf_order_id) {
    tx.cfOrderId = String(gatewayOrder.cf_order_id);
  }

  if (successPayment || cfOrderStatus === 'PAID') {
    if (latestAttempt) {
      tx.cfPaymentId = String(latestAttempt.cf_payment_id || tx.cfPaymentId || '');
      tx.bankReference = String(latestAttempt.bank_reference || tx.bankReference || '');
      const gwLabel = formatPaymentMethodLabel(latestAttempt);
      tx.paymentMethod =
        tx.walletUsedAmount > 0 ? `Wallet + ${gwLabel}` : gwLabel;
      tx.paymentMethodDetails = latestAttempt.payment_method || tx.paymentMethodDetails;
    }
    tx.status = tx.refundedAmount > 0
      ? tx.refundedAmount >= tx.netPayableAmount
        ? 'REFUNDED'
        : 'PARTIALLY_REFUNDED'
      : 'PAID';
    tx.paidAt = tx.paidAt || new Date();
    tx.reconciled = true;
    tx.reconciledAt = new Date();
    await tx.save();

    let fulfillment: Record<string, any> | undefined;
    if (!tx.fulfilled) {
      fulfillment = await fulfillPaymentTransaction(tx.paymentOrderId, `reconcile:${actor}`);
    }
    const refreshed = await PaymentTransaction.findOne({ paymentOrderId });
    return { payment: refreshed, fulfillment, gatewayOrder, gatewayPayments };
  }

  // Handle terminal non-paid states from Cashfree
  const latestStatus = String(latestAttempt?.payment_status || '').toUpperCase();
  if (cfOrderStatus === 'EXPIRED') {
    tx.status = 'EXPIRED';
    tx.failureReason = 'Payment session expired';
  } else if (cfOrderStatus === 'TERMINATED') {
    tx.status = 'CANCELLED';
    tx.failureReason = 'Payment session terminated';
  } else if (latestStatus === 'USER_DROPPED') {
    tx.status = 'USER_DROPPED';
    tx.failureReason = latestAttempt?.payment_message || 'User closed checkout before completing payment';
  } else if (latestStatus === 'FAILED') {
    tx.status = 'FAILED';
    tx.failureReason = latestAttempt?.payment_message || 'Payment failed at gateway';
    tx.cfPaymentId = String(latestAttempt?.cf_payment_id || tx.cfPaymentId || '');
  } else {
    tx.status = 'PENDING';
  }

  tx.auditLogs.push({
    action: 'Gateway Synced',
    actor,
    note: `Cashfree order status: ${cfOrderStatus || 'ACTIVE'}${latestStatus ? `, latest attempt: ${latestStatus}` : ''}`,
    timestamp: new Date(),
  });
  await tx.save();

  if (
    ['EXPIRED', 'CANCELLED', 'FAILED', 'USER_DROPPED'].includes(tx.status) &&
    tx.walletDebited &&
    !tx.walletRefundedOnFail &&
    !tx.fulfilled
  ) {
    await reverseReservedWallet(tx, tx.status.toLowerCase());
  }

  if (
    ['EXPIRED', 'CANCELLED', 'FAILED', 'USER_DROPPED'].includes(tx.status) &&
    tx.userId &&
    tx.userId !== 'default_user'
  ) {
    sseService
      .notifyUser(tx.userId, {
        type: 'payment_status_update',
        paymentOrderId: tx.paymentOrderId,
        status: tx.status,
        failureReason: tx.failureReason,
      })
      .catch(() => null);
  }

  return { payment: tx, gatewayOrder, gatewayPayments };
}

export async function processPaymentRefund(params: {
  paymentOrderId: string;
  amount?: number;
  reason?: string;
  refundTo?: 'gateway' | 'wallet';
  speed?: 'STANDARD' | 'INSTANT';
  initiatedBy?: string;
}) {
  const tx = await PaymentTransaction.findOne({ paymentOrderId: params.paymentOrderId });
  if (!tx) {
    const err: any = new Error('Payment transaction not found');
    err.statusCode = 404;
    throw err;
  }

  if (!['PAID', 'PARTIALLY_REFUNDED'].includes(tx.status)) {
    const err: any = new Error(`Cannot refund payment in status ${tx.status}`);
    err.statusCode = 400;
    throw err;
  }

  const maxRefundable = Math.max(0, Number(tx.netPayableAmount || 0) - Number(tx.refundedAmount || 0));
  if (maxRefundable <= 0) {
    const err: any = new Error('This payment has already been fully refunded');
    err.statusCode = 400;
    throw err;
  }

  const refundAmount =
    params.amount !== undefined && Number(params.amount) > 0
      ? Math.min(maxRefundable, Number(params.amount))
      : maxRefundable;

  if (refundAmount <= 0 || isNaN(refundAmount)) {
    const err: any = new Error('Invalid refund amount');
    err.statusCode = 400;
    throw err;
  }

  const refundId = `REF_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;
  const reason = String(params.reason || 'Refund processed').trim();
  const actor = String(params.initiatedBy || 'Admin').trim();

  // Decide refund target: if paid purely by wallet, or admin/user chooses wallet, refund to wallet.
  // If gateway paid portion exists and refundTo !== 'wallet', refund via Cashfree PG Refunds API!
  const remainingGatewayPaid = Math.max(
    0,
    Number(tx.gatewayAmount || 0) -
      tx.refunds
        .filter((r) => r.refundTo === 'gateway' && r.status !== 'FAILED' && r.status !== 'REJECTED')
        .reduce((s, r) => s + r.amount, 0)
  );

  const shouldRefundToWallet =
    params.refundTo === 'wallet' || tx.paymentMode === 'wallet' || remainingGatewayPaid <= 0;

  let cfRefundResp: any = null;
  let refundStatus: 'PENDING' | 'SUCCESS' | 'FAILED' = 'SUCCESS';

  if (!shouldRefundToWallet) {
    const gatewayRefundPortion = Math.min(refundAmount, remainingGatewayPaid);
    cfRefundResp = await CashfreeService.createRefund({
      orderId: tx.paymentOrderId,
      refundAmount: gatewayRefundPortion,
      refundId,
      refundNote: reason,
      refundSpeed: params.speed || 'STANDARD',
    });

    const rawStat = String(cfRefundResp?.refund_status || 'PENDING').toUpperCase();
    refundStatus = rawStat === 'SUCCESS' ? 'SUCCESS' : rawStat === 'FAILED' ? 'FAILED' : 'PENDING';

    // If refund also covers wallet-paid part in a hybrid split order, credit the remaining to wallet
    const leftoverWalletPart = Math.max(0, refundAmount - gatewayRefundPortion);
    if (leftoverWalletPart > 0) {
      const updatedUser = await UserProfile.findOneAndUpdate(
        { userId: tx.userId },
        { $inc: { walletBalance: leftoverWalletPart } },
        { new: true, upsert: true }
      ).lean();
      await WalletTransaction.create({
        transactionId: `TXN_REF_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
        userId: tx.userId,
        type: 'credit',
        amount: leftoverWalletPart,
        balanceAfter: Number(updatedUser?.walletBalance || leftoverWalletPart),
        title: `Refund Credit (${tx.referenceId || tx.paymentOrderId})`,
        description: `Wallet portion ₹${leftoverWalletPart} refunded (${reason})`,
        category: 'refund',
        paymentMethod: 'Rudhvi Wallet',
        paymentOrderId: tx.paymentOrderId,
        refundId,
        status: 'completed',
      }).catch(() => null);
    }
  } else {
    // Credit straight to Devotee Rudhvi Wallet
    const updatedUser = await UserProfile.findOneAndUpdate(
      { userId: tx.userId },
      { $inc: { walletBalance: refundAmount } },
      { new: true, upsert: true }
    ).lean();
    const newBal = Number(updatedUser?.walletBalance || refundAmount);

    await WalletTransaction.create({
      transactionId: `TXN_REF_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
      userId: tx.userId,
      type: 'credit',
      amount: refundAmount,
      balanceAfter: newBal,
      title: `Refund Credited (${tx.referenceId || tx.paymentOrderId})`,
      description: `Refunded ₹${refundAmount} to Rudhvi Wallet • ${reason}`,
      category: 'refund',
      paymentMethod: 'Rudhvi Wallet',
      paymentOrderId: tx.paymentOrderId,
      refundId,
      status: 'completed',
    }).catch(() => null);

    sseService
      .notifyUser(tx.userId, {
        type: 'balance_updated',
        walletBalance: newBal,
      })
      .catch(() => null);
  }

  tx.refunds.push({
    refundId,
    cfRefundId: cfRefundResp?.cf_refund_id ? String(cfRefundResp.cf_refund_id) : '',
    amount: refundAmount,
    speed: params.speed || 'STANDARD',
    reason,
    status: refundStatus,
    refundTo: shouldRefundToWallet ? 'wallet' : 'gateway',
    initiatedBy: actor,
    createdAt: new Date(),
    processedAt: refundStatus === 'SUCCESS' ? new Date() : undefined,
    raw: cfRefundResp || {},
  });

  tx.refundedAmount = Math.min(tx.netPayableAmount, Number(tx.refundedAmount || 0) + refundAmount);
  const isFullRefund = tx.refundedAmount >= tx.netPayableAmount;
  tx.status = isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED';
  tx.auditLogs.push({
    action: isFullRefund ? 'Full Refund Processed' : 'Partial Refund Processed',
    actor,
    note: `Refunded ₹${refundAmount} (${shouldRefundToWallet ? 'Wallet' : 'Cashfree Gateway'}) • ${reason}`,
    timestamp: new Date(),
  });
  await tx.save();

  // Propagate refund status to linked Order / PujaBooking
  const linkedRefundStatus = isFullRefund ? 'Refunded' : 'Partially Refunded';
  if (tx.referenceType === 'Order' && tx.referenceId) {
    await Order.findOneAndUpdate(
      { $or: [{ orderId: tx.referenceId }, ...(mongoose.isValidObjectId(tx.referenceMongoId) ? [{ _id: tx.referenceMongoId }] : [])] },
      {
        $set: {
          refundedAmount: tx.refundedAmount,
          refundStatus: linkedRefundStatus,
          paymentStatus: linkedRefundStatus,
          ...(isFullRefund ? { fulfilmentStatus: 'Cancelled' } : {}),
        },
        $push: {
          auditActivity: {
            title: `${linkedRefundStatus}: ₹${refundAmount} (${reason})`,
            timestamp: new Date(),
            actor,
          },
        },
      }
    ).catch(() => null);
  } else if (tx.referenceType === 'PujaBooking' && tx.referenceMongoId) {
    await PujaBooking.findByIdAndUpdate(tx.referenceMongoId, {
      $set: {
        refundedAmount: tx.refundedAmount,
        refundStatus: linkedRefundStatus,
        paymentStatus: linkedRefundStatus,
        ...(isFullRefund ? { status: 'cancelled', fulfilmentStatus: 'Cancelled' } : {}),
      },
      $push: {
        auditActivity: {
          action: `${linkedRefundStatus}: ₹${refundAmount} (${reason})`,
          actor,
          timestamp: new Date(),
        },
      },
    }).catch(() => null);
  }

  // Notify Devotee
  if (tx.userId && tx.userId !== 'default_user') {
    const title = isFullRefund ? 'Refund Processed 💸' : 'Partial Refund Processed 💸';
    const message = `₹${refundAmount} has been refunded to your ${
      shouldRefundToWallet ? 'Rudhvi Wallet' : 'original payment method'
    } for ${tx.referenceId || tx.paymentOrderId}.`;

    await Notification.create({
      notificationId: `NOTIF_REF_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
      userId: tx.userId,
      title,
      message,
      type: 'recharge',
      isRead: false,
      actionRoute: shouldRefundToWallet ? 'recharge' : 'my_orders',
      iconName: 'refresh-circle-outline',
      iconColor: '#15803D',
    }).catch(() => null);

    PushService.sendPushNotification(tx.userId, {
      title,
      body: message,
      data: {
        type: 'payment_refunded',
        paymentOrderId: tx.paymentOrderId,
        refundId,
        refundAmount,
      },
    }).catch(() => null);
  }

  return {
    payment: tx,
    refund: tx.refunds[tx.refunds.length - 1],
  };
}

