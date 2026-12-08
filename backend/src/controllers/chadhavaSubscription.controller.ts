import { Request, Response } from 'express';
import mongoose from 'mongoose';
import {
  ChadhavaSubscription,
  computeNextBillingDate,
} from '../models/chadhavaSubscription.model';
import { ChadhavaBillingCycle } from '../models/pujaCatalog.model';
import Notification from '../models/notification.model';
import PushService from '../services/pushService';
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
    sub.cancelledAt = new Date();
    sub.cancelReason = String(req.body?.reason || 'Cancelled by user');
    await sub.save();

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

