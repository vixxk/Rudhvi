import { Request, Response } from 'express';
import mongoose from 'mongoose';
import {
  ChadhavaSubscription,
  computeNextBillingDate,
} from '../models/chadhavaSubscription.model';
import { ChadhavaBillingCycle } from '../models/pujaCatalog.model';
import Notification from '../models/notification.model';
import PushService from '../services/pushService';
import CashfreeService from '../services/cashfree.service';
import UserProfile from '../models/userProfile.model';
import WalletTransaction from '../models/walletTransaction.model';
import PaymentTransaction from '../models/paymentTransaction.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function getUserSubscriptions(req: Request, res: Response): Promise<void> {
  try {
    const userId = String(req.query.userId || 'default_user');
    const rawPhone = typeof req.query.phone === 'string' ? req.query.phone.replace(/\D/g, '') : '';
    const last10 = rawPhone.length >= 10 ? rawPhone.slice(-10) : '';

    const orFilters: any[] = [{ userId }];
    if (last10) {
      orFilters.push({ customerPhone: new RegExp(`${last10}$`) });
    }

    const subscriptions = await ChadhavaSubscription.find({ $or: orFilters })
      .sort({ status: 1, createdAt: -1 })
      .lean();
    sendSuccess(res, 200, 'Subscriptions retrieved', subscriptions);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch subscriptions');
  }
}

export async function createSubscriptionRecord(params: {
  userId: string;
  customerPhone?: string;
  customerName?: string;
  chadhavaId: string;
  chadhavaTitle: string;
  chadhavaImage?: string;
  packageId: string;
  packageName: string;
  quantity: number;
  unitPrice: number;
  billingCycle?: ChadhavaBillingCycle;
}) {
  const cycle: ChadhavaBillingCycle = params.billingCycle || 'Monthly';
  const qty = Math.max(1, Number(params.quantity) || 1);
  const unitPrice = Number(params.unitPrice) || 0;
  const subscriptionId = `SUB-${Date.now().toString().slice(-6)}-${Math.floor(100 + Math.random() * 900)}`;

  return ChadhavaSubscription.create({
    subscriptionId,
    userId: params.userId || 'default_user',
    customerPhone: params.customerPhone || '',
    customerName: params.customerName || '',
    chadhavaId: params.chadhavaId,
    chadhavaTitle: params.chadhavaTitle,
    chadhavaImage: params.chadhavaImage || '',
    packageId: params.packageId,
    packageName: params.packageName,
    quantity: qty,
    unitPrice,
    totalPerCycle: unitPrice * qty,
    billingCycle: cycle,
    status: 'active',
    startedAt: new Date(),
    nextBillingDate: computeNextBillingDate(cycle),
  });
}

export async function createSubscription(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body || {};
    if (!body.chadhavaId || !body.packageId || !body.packageName) {
      sendError(res, 400, 'chadhavaId, packageId, and packageName are required');
      return;
    }
    const created = await createSubscriptionRecord({
      userId: String(body.userId || 'default_user'),
      customerPhone: body.customerPhone,
      customerName: body.customerName,
      chadhavaId: String(body.chadhavaId),
      chadhavaTitle: String(body.chadhavaTitle || 'Chadhava Offering'),
      chadhavaImage: body.chadhavaImage,
      packageId: String(body.packageId),
      packageName: String(body.packageName),
      quantity: Number(body.quantity || 1),
      unitPrice: Number(body.unitPrice || 0),
      billingCycle: body.billingCycle || 'Monthly',
    });
    sendSuccess(res, 201, 'Subscription activated', created);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to create subscription');
  }
}

export async function cancelSubscription(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const isObjId = mongoose.isValidObjectId(id);
    const sub = await ChadhavaSubscription.findOne({
      $or: [{ subscriptionId: id }, ...(isObjId ? [{ _id: id }] : [])],
    });

    if (!sub) {
      sendError(res, 404, 'Subscription not found');
      return;
    }

    if (sub.status === 'cancelled') {
      sendSuccess(res, 200, 'Subscription already cancelled', sub);
      return;
    }

    sub.status = 'cancelled';
    sub.mandateStatus = 'cancelled';
    sub.cancelledAt = new Date();
    sub.cancelReason = String(req.body?.reason || 'Cancelled by user');
    await sub.save();

    if (sub.cfSubscriptionId) {
      await CashfreeService.manageSubscription(sub.cfSubscriptionId, 'CANCEL').catch(() => null);
    }

    if (sub.userId && sub.userId !== 'default_user') {
      await Notification.create({
        notificationId: `NOTIF_SUB_CANCEL_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        userId: sub.userId,
        title: 'Chadhava Subscription Cancelled',
        message: `Your ${sub.billingCycle.toLowerCase()} subscription for ${sub.chadhavaTitle} has been cancelled. May temple blessings always stay with you.`,
        type: 'puja',
        isRead: false,
        actionRoute: 'subscriptions',
        actionParams: {
          subscriptionId: sub.subscriptionId || sub._id?.toString(),
          chadhavaId: sub.chadhavaId,
        },
        iconName: 'repeat-outline',
        iconColor: '#9E1B22',
      }).catch(() => null);

      PushService.sendPushNotification(sub.userId, {
        title: 'Chadhava Subscription Cancelled',
        body: `Your ${sub.billingCycle.toLowerCase()} subscription for ${sub.chadhavaTitle} has been cancelled.`,
        data: {
          type: 'chadhava_subscription_cancelled',
          actionRoute: 'subscriptions',
          subscriptionId: sub.subscriptionId || sub._id?.toString(),
          chadhavaId: sub.chadhavaId,
        },
      }).catch(() => null);
    }

    sendSuccess(res, 200, 'Subscription cancelled successfully', sub);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to cancel subscription');
  }
}

export async function listAdminSubscriptions(_req: Request, res: Response): Promise<void> {
  try {
    const subs = await ChadhavaSubscription.find().sort({ createdAt: -1 }).lean();
    sendSuccess(res, 200, 'All Chadhava subscriptions retrieved', subs);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to list subscriptions');
  }
}

export async function renewSubscription(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id || '').trim();
    const { paymentMode = 'wallet', userId } = req.body || {};
    const isObjId = mongoose.isValidObjectId(id);
    const sub = await ChadhavaSubscription.findOne({
      $or: [{ subscriptionId: id }, ...(isObjId ? [{ _id: id }] : [])],
    });
    if (!sub) {
      sendError(res, 404, 'Subscription not found');
      return;
    }
    if (sub.status === 'cancelled') {
      sendError(res, 400, 'Cannot renew a cancelled subscription');
      return;
    }

    const amount = Number(sub.totalPerCycle || sub.unitPrice || 0);
    const ownerUserId = String(userId || sub.userId || 'default_user');

    if (paymentMode === 'wallet' && amount > 0) {
      const updatedUser = await UserProfile.findOneAndUpdate(
        { userId: ownerUserId, walletBalance: { $gte: amount } },
        { $inc: { walletBalance: -amount } },
        { new: true }
      ).lean();

      if (!updatedUser) {
        sendError(res, 402, `Insufficient Rudhvi Wallet balance (Required: ₹${amount}) to renew subscription`);
        return;
      }

      const paymentOrderId = `CFS_REN_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`;
      await WalletTransaction.create({
        transactionId: `TXN_SUB_${Date.now()}_${Math.floor(100 + Math.random() * 900)}`,
        userId: ownerUserId,
        type: 'debit',
        amount,
        balanceAfter: Number(updatedUser.walletBalance || 0),
        title: `Chadhava Renewal: ${sub.chadhavaTitle}`,
        description: `${sub.billingCycle} renewal for ${sub.packageName}`,
        category: 'chadhava',
        paymentMethod: 'Rudhvi Wallet',
        paymentOrderId,
        status: 'completed',
      }).catch(() => null);

      await PaymentTransaction.create({
        paymentOrderId,
        purpose: 'chadhava_subscription',
        userId: ownerUserId,
        customerName: sub.customerName || 'Devotee',
        customerPhone: sub.customerPhone || '',
        grossAmount: amount,
        netPayableAmount: amount,
        walletUsedAmount: amount,
        gatewayAmount: 0,
        paymentMode: 'wallet',
        status: 'PAID',
        cashfreeOrderStatus: 'PAID',
        paymentMethod: 'Rudhvi Wallet',
        referenceType: 'ChadhavaSubscription',
        referenceId: sub.subscriptionId,
        referenceMongoId: String(sub._id),
        fulfilled: true,
        fulfilledAt: new Date(),
        walletDebited: true,
        paidAt: new Date(),
      }).catch(() => null);
    }

    const baseDate =
      sub.nextBillingDate && new Date(sub.nextBillingDate) > new Date()
        ? new Date(sub.nextBillingDate)
        : new Date();
    sub.lastPaymentAt = new Date();
    sub.nextBillingDate = computeNextBillingDate(sub.billingCycle, baseDate);
    sub.paymentMethod = paymentMode === 'wallet' ? 'Rudhvi Wallet' : 'Cashfree';
    await sub.save();

    sendSuccess(res, 200, 'Chadhava subscription cycle renewed', sub);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to renew subscription');
  }
}

