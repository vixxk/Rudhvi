import { Request, Response } from 'express';
import mongoose from 'mongoose';
import PaymentTransaction from '../models/paymentTransaction.model';
import PaymentSettings, { getDefaultPaymentSettings, loadPaymentSettings } from '../models/paymentSettings.model';
import WalletPlan from '../models/walletPlan.model';
import AstrologerPayout from '../models/astrologerPayout.model';
import AstrologerAccount from '../models/astrologerAccount.model';
import WalletTransaction from '../models/walletTransaction.model';
import Notification from '../models/notification.model';
import PushService from '../services/pushService';
import sseService from '../services/sseService';
import CashfreeService from '../services/cashfree.service';
import {
  DEFAULT_WALLET_PLANS,
  processPaymentRefund,
  reconcilePaymentWithCashfree,
} from '../services/paymentFulfillment.service';
import { sendError, sendSuccess } from '../utils/apiResponse';
import { buildDateFieldFilter, parseDateRangeQuery } from '../utils/dateQuery';

export async function getAdminPayments(req: Request, res: Response): Promise<void> {
  try {
    if (mongoose.connection.readyState !== 1) {
      sendError(res, 503, 'Database unavailable');
      return;
    }

    const { status, purpose, paymentMode, search } = req.query;
    const dateRange = parseDateRangeQuery(req.query);
    const createdAtFilter = buildDateFieldFilter(dateRange);
    const query: Record<string, any> = {};
    const statsQuery: Record<string, any> = {};
    if (createdAtFilter) {
      query.createdAt = createdAtFilter;
      statsQuery.createdAt = createdAtFilter;
    }

    if (status && status !== 'ALL') {
      query.status = String(status).toUpperCase();
    }
    if (purpose && purpose !== 'ALL') {
      query.purpose = String(purpose);
    }
    if (paymentMode && paymentMode !== 'ALL') {
      query.paymentMode = String(paymentMode);
    }
    if (search && String(search).trim()) {
      const rx = new RegExp(String(search).trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      query.$or = [
        { paymentOrderId: rx },
        { cfOrderId: rx },
        { cfPaymentId: rx },
        { referenceId: rx },
        { customerName: rx },
        { customerPhone: rx },
        { userId: rx },
      ];
    }

    const [payments, allStats] = await Promise.all([
      PaymentTransaction.find(query).sort({ createdAt: -1 }).limit(250).lean(),
      PaymentTransaction.find(
        statsQuery,
        'status paymentMode netPayableAmount gatewayAmount walletUsedAmount refundedAmount createdAt'
      ).lean(),
    ]);

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    let grossCollected = 0;
    let gatewayCollected = 0;
    let walletCollected = 0;
    let totalRefunded = 0;
    let paidCount = 0;
    let pendingCount = 0;
    let failedDroppedCount = 0;
    let todayRevenue = 0;

    for (const p of allStats) {
      if (['PAID', 'PARTIALLY_REFUNDED', 'REFUNDED'].includes(p.status)) {
        paidCount++;
        grossCollected += Number(p.netPayableAmount || 0);
        gatewayCollected += Number(p.gatewayAmount || 0);
        walletCollected += Number(p.walletUsedAmount || 0);
        totalRefunded += Number(p.refundedAmount || 0);
        if (p.createdAt && new Date(p.createdAt) >= startOfToday) {
          todayRevenue += Number(p.netPayableAmount || 0);
        }
      } else if (['CREATED', 'PENDING'].includes(p.status)) {
        pendingCount++;
      } else if (['FAILED', 'USER_DROPPED', 'EXPIRED', 'CANCELLED'].includes(p.status)) {
        failedDroppedCount++;
      }
    }

    const pendingPayoutsCount = await AstrologerPayout.countDocuments({
      status: { $in: ['REQUESTED', 'PROCESSING'] },
      ...(createdAtFilter ? { createdAt: createdAtFilter } : {}),
    }).catch(() => 0);

    sendSuccess(res, 200, 'Admin payments fetched', {
      gatewayConfig: CashfreeService.getConfigSummary(),
      summary: {
        totalTransactions: allStats.length,
        paidCount,
        pendingCount,
        failedDroppedCount,
        grossCollected,
        netRevenue: Math.max(0, grossCollected - totalRefunded),
        gatewayCollected,
        walletCollected,
        totalRefunded,
        todayRevenue,
        pendingPayoutsCount,
      },
      payments,
    });
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Failed to load admin payments');
  }
}

export async function getAdminPaymentDetail(req: Request, res: Response): Promise<void> {
  try {
    const paymentOrderId = String(req.params.paymentOrderId || '').trim();
    const tx = await PaymentTransaction.findOne({ paymentOrderId }).lean();
    if (!tx) {
      sendError(res, 404, 'Payment transaction not found');
      return;
    }
    sendSuccess(res, 200, 'Payment detail retrieved', tx);
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Failed to fetch payment detail');
  }
}

export async function reconcileAdminPayment(req: Request, res: Response): Promise<void> {
  try {
    const paymentOrderId = String(req.params.paymentOrderId || '').trim();
    const result = await reconcilePaymentWithCashfree(paymentOrderId, 'admin_manual_reconcile');
    sendSuccess(res, 200, 'Payment reconciled with Cashfree', result);
  } catch (err: any) {
    sendError(res, err?.statusCode || 500, err?.message || 'Failed to reconcile payment');
  }
}

export async function refundAdminPayment(req: Request, res: Response): Promise<void> {
  try {
    const paymentOrderId = String(req.params.paymentOrderId || '').trim();
    const { amount, reason, refundTo = 'gateway', speed = 'STANDARD' } = req.body || {};
    const adminActor = (req as any).admin?.email || 'Admin';

    const result = await processPaymentRefund({
      paymentOrderId,
      amount: amount !== undefined ? Number(amount) : undefined,
      reason: reason || 'Admin initiated refund',
      refundTo: refundTo === 'wallet' ? 'wallet' : 'gateway',
      speed: speed === 'INSTANT' ? 'INSTANT' : 'STANDARD',
      initiatedBy: adminActor,
    });

    sendSuccess(res, 200, 'Refund processed successfully', result);
  } catch (err: any) {
    sendError(res, err?.statusCode || 500, err?.message || 'Failed to process refund', err?.gatewayPayload);
  }
}

export async function syncAdminRefundStatus(req: Request, res: Response): Promise<void> {
  try {
    const paymentOrderId = String(req.params.paymentOrderId || '').trim();
    const refundId = String(req.params.refundId || '').trim();

    const tx = await PaymentTransaction.findOne({ paymentOrderId });
    if (!tx) {
      sendError(res, 404, 'Payment transaction not found');
      return;
    }

    const cfRefund = await CashfreeService.getRefund(paymentOrderId, refundId);
    const cfStatus = String(cfRefund?.refund_status || 'PENDING').toUpperCase();
    const normalized =
      cfStatus === 'SUCCESS'
        ? 'SUCCESS'
        : ['FAILED', 'CANCELLED', 'ONHOLD', 'REJECTED'].includes(cfStatus)
        ? (cfStatus as any)
        : 'PENDING';

    const idx = tx.refunds.findIndex((r) => r.refundId === refundId);
    if (idx > -1) {
      tx.refunds[idx].status = normalized;
      if (cfRefund?.cf_refund_id) tx.refunds[idx].cfRefundId = String(cfRefund.cf_refund_id);
      if (normalized === 'SUCCESS') tx.refunds[idx].processedAt = new Date();
      tx.refunds[idx].raw = cfRefund;
    }
    tx.auditLogs.push({
      action: 'Refund Status Synced',
      actor: (req as any).admin?.email || 'Admin',
      note: `Refund ${refundId}: ${normalized}`,
      timestamp: new Date(),
    });
    await tx.save();

    sendSuccess(res, 200, 'Refund status synced with Cashfree', {
      payment: tx,
      gatewayRefund: cfRefund,
    });
  } catch (err: any) {
    sendError(res, err?.statusCode || 500, err?.message || 'Failed to sync refund status');
  }
}

export async function getAdminPaymentSettings(_req: Request, res: Response): Promise<void> {
  try {
    const settings = await loadPaymentSettings();
    const gateway = CashfreeService.getConfigSummary();
    sendSuccess(res, 200, 'Payment settings fetched', {
      settings,
      gateway,
    });
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Failed to fetch payment settings');
  }
}

export async function updateAdminPaymentSettings(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body || {};
    const defaults = getDefaultPaymentSettings();
    const updateDoc: Record<string, any> = {
      key: 'default',
      cashfreeEnabled: body.cashfreeEnabled ?? defaults.cashfreeEnabled,
      walletEnabled: body.walletEnabled ?? defaults.walletEnabled,
      hybridSplitEnabled: body.hybridSplitEnabled ?? defaults.hybridSplitEnabled,
      upiEnabled: body.upiEnabled ?? defaults.upiEnabled,
      cardsEnabled: body.cardsEnabled ?? defaults.cardsEnabled,
      netbankingEnabled: body.netbankingEnabled ?? defaults.netbankingEnabled,
      walletsEnabled: body.walletsEnabled ?? defaults.walletsEnabled,
      minRechargeAmount: Math.max(1, Number(body.minRechargeAmount ?? defaults.minRechargeAmount)),
      maxRechargeAmount: Math.max(100, Number(body.maxRechargeAmount ?? defaults.maxRechargeAmount)),
      freeShippingThreshold: Math.max(0, Number(body.freeShippingThreshold ?? defaults.freeShippingThreshold)),
      flatShippingFee: Math.max(0, Number(body.flatShippingFee ?? defaults.flatShippingFee)),
      aiUnlockPrice: Math.max(0, Number(body.aiUnlockPrice ?? defaults.aiUnlockPrice)),
      platformFeePercentage: Math.min(50, Math.max(0, Number(body.platformFeePercentage ?? defaults.platformFeePercentage))),
      tdsPercentage: Math.min(30, Math.max(0, Number(body.tdsPercentage ?? defaults.tdsPercentage))),
      minAstrologerPayout: Math.max(1, Number(body.minAstrologerPayout ?? defaults.minAstrologerPayout)),
      autoRefundToWalletOnUserCancel: Boolean(body.autoRefundToWalletOnUserCancel),
      updatedBy: (req as any).admin?.email || 'Admin',
    };

    const updated = await PaymentSettings.findOneAndUpdate(
      { key: 'default' },
      { $set: updateDoc },
      { upsert: true, new: true }
    ).lean();

    sendSuccess(res, 200, 'Payment settings saved', updated);
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Failed to update payment settings');
  }
}

export async function testCashfreeGateway(_req: Request, res: Response): Promise<void> {
  try {
    const health = await CashfreeService.pingGatewayHealth();
    sendSuccess(res, 200, 'Cashfree gateway health check passed', health);
  } catch (err: any) {
    sendError(res, err?.statusCode || 500, err?.message || 'Cashfree gateway check failed', err?.gatewayPayload);
  }
}

export async function listAdminWalletPlans(_req: Request, res: Response): Promise<void> {
  try {
    let plans = await WalletPlan.find().sort({ sortOrder: 1, amount: 1 }).lean();
    if (!plans || plans.length === 0) {
      // Seed default wallet plans on first admin view so admin can immediately edit them
      for (let i = 0; i < DEFAULT_WALLET_PLANS.length; i++) {
        const p = DEFAULT_WALLET_PLANS[i];
        await WalletPlan.findOneAndUpdate(
          { planId: p.planId },
          { $setOnInsert: { ...p, isActive: true, sortOrder: i + 1 } },
          { upsert: true }
        );
      }
      plans = await WalletPlan.find().sort({ sortOrder: 1, amount: 1 }).lean();
    }
    sendSuccess(res, 200, 'Wallet plans fetched', plans);
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Failed to list wallet plans');
  }
}

export async function createAdminWalletPlan(req: Request, res: Response): Promise<void> {
  try {
    const b = req.body || {};
    const amount = Number(b.amount);
    const bonusAmount = Math.max(0, Number(b.bonusAmount || 0));
    if (!amount || amount <= 0 || !b.title) {
      sendError(res, 400, 'title and positive amount are required');
      return;
    }
    const planId = String(b.planId || `plan_${amount}_${Date.now().toString().slice(-4)}`);
    const created = await WalletPlan.create({
      planId,
      amount,
      bonusAmount,
      bonusPercentage: amount > 0 ? Math.round((bonusAmount / amount) * 100) : 0,
      totalCredit: amount + bonusAmount,
      title: String(b.title).trim(),
      subtitle: String(b.subtitle || (bonusAmount > 0 ? `Get ₹${bonusAmount} extra credit` : '')),
      popularTag: String(b.popularTag || ''),
      badgeColor: String(b.badgeColor || '#D99426'),
      isActive: b.isActive !== false,
      sortOrder: Number(b.sortOrder || 99),
    });
    sendSuccess(res, 201, 'Wallet plan created', created);
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Failed to create wallet plan');
  }
}

export async function updateAdminWalletPlan(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id || '').trim();
    const b = req.body || {};
    const amount = Number(b.amount);
    const bonusAmount = Math.max(0, Number(b.bonusAmount || 0));
    const updateSet: Record<string, any> = {
      ...(b.title !== undefined ? { title: String(b.title).trim() } : {}),
      ...(b.subtitle !== undefined ? { subtitle: String(b.subtitle) } : {}),
      ...(b.popularTag !== undefined ? { popularTag: String(b.popularTag) } : {}),
      ...(b.badgeColor !== undefined ? { badgeColor: String(b.badgeColor) } : {}),
      ...(typeof b.isActive === 'boolean' ? { isActive: b.isActive } : {}),
      ...(b.sortOrder !== undefined ? { sortOrder: Number(b.sortOrder) } : {}),
    };
    if (!isNaN(amount) && amount > 0) {
      updateSet.amount = amount;
      updateSet.bonusAmount = bonusAmount;
      updateSet.bonusPercentage = Math.round((bonusAmount / amount) * 100);
      updateSet.totalCredit = amount + bonusAmount;
    }

    const filter = mongoose.isValidObjectId(id) ? { _id: id } : { planId: id };
    const updated = await WalletPlan.findOneAndUpdate(filter, { $set: updateSet }, { new: true }).lean();
    if (!updated) {
      sendError(res, 404, 'Wallet plan not found');
      return;
    }
    sendSuccess(res, 200, 'Wallet plan updated', updated);
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Failed to update wallet plan');
  }
}

export async function deleteAdminWalletPlan(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id || '').trim();
    const filter = mongoose.isValidObjectId(id) ? { _id: id } : { planId: id };
    const deleted = await WalletPlan.findOneAndDelete(filter);
    if (!deleted) {
      sendError(res, 404, 'Wallet plan not found');
      return;
    }
    sendSuccess(res, 200, 'Wallet plan deleted');
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Failed to delete wallet plan');
  }
}

export async function listAdminPayouts(req: Request, res: Response): Promise<void> {
  try {
    const status = String(req.query.status || 'ALL').toUpperCase();
    const dateRange = parseDateRangeQuery(req.query);
    const createdAtFilter = buildDateFieldFilter(dateRange);
    const filter: Record<string, any> = status !== 'ALL' ? { status } : {};
    if (createdAtFilter) filter.createdAt = createdAtFilter;
    const payouts = await AstrologerPayout.find(filter).sort({ createdAt: -1 }).limit(200).lean();
    sendSuccess(res, 200, 'Astrologer payouts fetched', payouts);
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Failed to fetch payouts');
  }
}

export async function processAdminPayout(req: Request, res: Response): Promise<void> {
  try {
    const payoutId = String(req.params.payoutId || '').trim();
    const { status, utrReference, adminNote } = req.body || {};
    const nextStatus = String(status || '').toUpperCase();

    if (!['PROCESSING', 'PAID', 'REJECTED', 'FAILED'].includes(nextStatus)) {
      sendError(res, 400, 'Invalid payout status');
      return;
    }

    const payout = await AstrologerPayout.findOne({ payoutId });
    if (!payout) {
      sendError(res, 404, 'Payout request not found');
      return;
    }
    if (['PAID', 'REJECTED'].includes(payout.status)) {
      sendError(res, 400, `Payout is already ${payout.status}`);
      return;
    }

    const adminActor = (req as any).admin?.email || 'Admin';
    payout.status = nextStatus as any;
    if (utrReference) payout.utrReference = String(utrReference).trim();
    if (adminNote) payout.adminNote = String(adminNote).trim();
    payout.processedBy = adminActor;
    payout.processedAt = new Date();
    await payout.save();

    if (nextStatus === 'REJECTED' || nextStatus === 'FAILED') {
      // Restore astrologer wallet balance
      const isObjId = mongoose.isValidObjectId(payout.astrologerId);
      const updatedAstro = await AstrologerAccount.findOneAndUpdate(
        isObjId ? { _id: payout.astrologerId } : { name: payout.astrologerName },
        { $inc: { walletBalance: payout.requestedAmount } },
        { new: true }
      ).lean();

      await WalletTransaction.create({
        transactionId: `TXN_PAYOUT_REV_${Date.now()}`,
        userId: payout.astrologerId,
        type: 'credit',
        amount: payout.requestedAmount,
        balanceAfter: Number(updatedAstro?.walletBalance || payout.requestedAmount),
        title: `Payout Reversed (${payout.payoutId})`,
        description: adminNote || `Payout ${nextStatus.toLowerCase()} by admin`,
        category: 'payout',
        paymentMethod: payout.payoutMode,
        status: 'completed',
      }).catch(() => null);
    } else if (nextStatus === 'PAID' && payout.walletTransactionId) {
      await WalletTransaction.findOneAndUpdate(
        { transactionId: payout.walletTransactionId },
        {
          $set: {
            status: 'completed',
            gatewayRef: payout.utrReference || payout.payoutId,
            description: `Paid ₹${payout.netPayoutAmount} via ${payout.payoutMode} (UTR: ${payout.utrReference || 'Settled'})`,
          },
        }
      ).catch(() => null);
    }

    await Notification.create({
      notificationId: `NOTIF_PAYOUT_${Date.now()}`,
      userId: payout.astrologerId,
      title: nextStatus === 'PAID' ? 'Payout Settled! 💸' : `Payout ${nextStatus}`,
      message:
        nextStatus === 'PAID'
          ? `₹${payout.netPayoutAmount} has been transferred to your ${payout.payoutMode} account${payout.utrReference ? ` (Ref: ${payout.utrReference})` : ''}.`
          : `Your payout request ${payout.payoutId} (₹${payout.requestedAmount}) was ${nextStatus.toLowerCase()}.${adminNote ? ` Note: ${adminNote}` : ''}`,
      type: 'recharge',
      isRead: false,
      actionRoute: 'astrologer_dashboard',
    }).catch(() => null);

    PushService.sendPushNotification(payout.astrologerId, {
      title: nextStatus === 'PAID' ? 'Payout Settled! 💸' : `Payout ${nextStatus}`,
      body:
        nextStatus === 'PAID'
          ? `₹${payout.netPayoutAmount} transferred to your ${payout.payoutMode}.`
          : `Payout ${payout.payoutId} ${nextStatus.toLowerCase()}.`,
    }).catch(() => null);

    sseService
      .notifyUser(payout.astrologerId, {
        type: 'payout_updated',
        payoutId: payout.payoutId,
        status: nextStatus,
      })
      .catch(() => null);

    sendSuccess(res, 200, `Payout marked as ${nextStatus}`, payout);
  } catch (err: any) {
    sendError(res, 500, err?.message || 'Failed to process payout');
  }
}

