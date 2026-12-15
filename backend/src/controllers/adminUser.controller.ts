import { Request, Response } from 'express';
import { UserProfile } from '../models/userProfile.model';
import { Order } from '../models/order.model';
import { PujaBooking } from '../models/pujaBooking.model';
import { ConsultationSession } from '../models/consultationChat.model';
import { AiChatSession } from '../models/aiChatSession.model';
import { PalmReading } from '../models/palmReading.model';
import { Kundli } from '../models/kundli.model';
import { Rashifal } from '../models/rashifal.model';
import { WalletTransaction } from '../models/walletTransaction.model';
import PaymentTransaction from '../models/paymentTransaction.model';
import Notification from '../models/notification.model';
import PushService from '../services/pushService';
import sseService from '../services/sseService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function getAdminUsers(req: Request, res: Response): Promise<void> {
  try {
    const { search, status, activity } = req.query;

    let users = await UserProfile.find().sort({ createdAt: -1 }).lean();
    if (!users) {
      users = [];
    }

    // Enrich users with order and puja stats
    const enrichedUsers = await Promise.all(
      users.map(async (u, idx) => {
        const uId = u.userId || String(u._id);

        let orderCount = 0;
        let totalSpent = 0;
        let pujaCount = 0;
        let lastActivityDate = u.updatedAt || u.createdAt || new Date();

        try {
          const orders = await Order.find({
            $or: [{ userId: uId }, { 'customerDetails.phone': u.mobileNumber }],
          }).lean();
          orderCount = orders.length;
          totalSpent += orders.reduce((sum, o: any) => sum + (o.totalAmount || 0), 0);
          if (orders.length > 0 && orders[0].createdAt) {
            const oDate = new Date(orders[0].createdAt);
            if (oDate > lastActivityDate) lastActivityDate = oDate;
          }
        } catch {}

        try {
          const pujas = await PujaBooking.find({
            $or: [{ userId: uId }, { 'contactDetails.phone': u.mobileNumber }],
          }).lean();
          pujaCount = pujas.length;
          totalSpent += pujas.reduce((sum, p: any) => sum + (p.totalAmount || 0), 0);
          if (pujas.length > 0 && pujas[0].createdAt) {
            const pDate = new Date(pujas[0].createdAt);
            if (pDate > lastActivityDate) lastActivityDate = pDate;
          }
        } catch {}

        let consultationCount = 0;
        try {
          const consultations = await ConsultationSession.find({ userId: uId }).lean();
          consultationCount = consultations.length;
          totalSpent += consultations.reduce((sum, c: any) => sum + (Number(c.totalBilled) || 0), 0);
          if (consultations.length > 0 && (consultations[0] as any).updatedAt) {
            const cDate = new Date((consultations[0] as any).updatedAt);
            if (cDate > lastActivityDate) lastActivityDate = cDate;
          }
        } catch {}

        const now = Date.now();
        const diffMs = Math.max(0, now - new Date(lastActivityDate).getTime());
        const isOnline = diffMs < 15 * 60 * 1000;
        const lastOnlineLabel = isOnline
          ? 'Online now'
          : diffMs < 3600000
          ? `${Math.floor(diffMs / 60000)} mins ago`
          : diffMs < 86400000
          ? `${Math.floor(diffMs / 3600000)} hrs ago`
          : `${Math.floor(diffMs / 86400000)} days ago`;

        const isBlocked = (u as any).isBlocked === true;
        const isBanned = (u as any).isBanned === true || (u as any).accountStatus === 'Banned';
        const accountStatus = isBanned ? 'Banned' : isBlocked ? 'Suspended' : 'Active';

        return {
          id: uId,
          userId: uId,
          fullName: u.fullName || 'Devotee',
          mobileNumber: u.mobileNumber || 'N/A',
          countryCode: u.countryCode || '+91',
          email: u.email || 'N/A',
          gender: u.gender || 'Not specified',
          preferredLanguage: u.preferredLanguage || 'English',
          gotra: u.gotra || 'Not provided',
          walletBalance: Number(u.walletBalance || 0),
          avatarUrl: u.avatarUrl || '',
          orderCount,
          pujaCount,
          consultationCount,
          totalSpent,
          isOnline,
          lastOnlineLabel,
          lastActiveAt: lastActivityDate,
          accountStatus,
          registeredAt: u.createdAt || new Date(),
        };
      })
    );

    // Apply Filters
    let filtered = enrichedUsers;
    if (search) {
      const q = String(search).trim().toLowerCase();
      filtered = filtered.filter(
        (u) =>
          u.fullName.toLowerCase().includes(q) ||
          u.mobileNumber.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q) ||
          u.gotra.toLowerCase().includes(q) ||
          u.userId.toLowerCase().includes(q)
      );
    }

    if (status && status !== 'All') {
      filtered = filtered.filter((u) => u.accountStatus.toLowerCase() === String(status).toLowerCase());
    }

    if (activity && activity !== 'All') {
      if (activity === 'Online') filtered = filtered.filter((u) => u.isOnline);
      else if (activity === 'Active Today') {
        const oneDayAgo = Date.now() - 86400000;
        filtered = filtered.filter((u) => new Date(u.lastActiveAt).getTime() >= oneDayAgo);
      }
    }

    filtered.sort(
      (a, b) =>
        new Date(b.registeredAt || b.lastActiveAt || 0).getTime() -
        new Date(a.registeredAt || a.lastActiveAt || 0).getTime()
    );

    const summary = {
      totalUsers: enrichedUsers.length,
      activeToday: enrichedUsers.filter((u) => u.isOnline || (Date.now() - new Date(u.lastActiveAt).getTime() < 86400000)).length,
      totalWalletHoldings: enrichedUsers.reduce((sum, u) => sum + u.walletBalance, 0),
      totalOrdersCount: enrichedUsers.reduce((sum, u) => sum + u.orderCount + u.pujaCount, 0),
    };

    sendSuccess(res, 200, 'Devotee users retrieved successfully', {
      summary,
      users: filtered,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch user data');
  }
}

export async function updateUserStatus(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const { status } = req.body; // 'Active' | 'Suspended' | 'Banned'
    const isBlocked = status === 'Suspended' || status === 'Banned';
    const isBanned = status === 'Banned';

    await UserProfile.findOneAndUpdate(
      { $or: [{ userId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }] },
      { $set: { isBlocked, isBanned, accountStatus: status, updatedAt: new Date() } }
    );

    sendSuccess(res, 200, `User account status updated to ${status}`);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update user status');
  }
}

export async function deleteUser(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    await UserProfile.findOneAndDelete({
      $or: [
        { userId: id },
        { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null },
        { mobileNumber: id },
      ],
    });

    sendSuccess(res, 200, 'User account permanently deleted');
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete user');
  }
}

export async function adjustUserWallet(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const { amount, note, type = 'credit' } = req.body;

    const numAmount = Math.abs(Number(amount));
    if (isNaN(numAmount) || numAmount === 0) {
      sendError(res, 400, 'Invalid adjustment amount');
      return;
    }

    const userFilter = {
      $or: [{ userId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    };

    const existing = await UserProfile.findOne(userFilter);
    if (!existing) {
      sendError(res, 404, 'Devotee profile not found');
      return;
    }

    const isDebit = type === 'debit';
    const currentBal = Math.max(0, Number(existing.walletBalance || 0));
    const effectiveAmount = isDebit ? Math.min(currentBal, numAmount) : numAmount;
    const newBalance = isDebit ? Math.max(0, currentBal - effectiveAmount) : currentBal + effectiveAmount;

    existing.walletBalance = newBalance;
    await existing.save();

    const canonicalUserId = existing.userId || id;
    const txnId = `TXN_ADMIN_${Date.now()}_${Math.floor(1000 + Math.random() * 9000)}`;

    await WalletTransaction.create({
      transactionId: txnId,
      userId: canonicalUserId,
      type: isDebit ? 'debit' : 'credit',
      amount: effectiveAmount,
      balanceAfter: newBalance,
      title: note || `Admin ${isDebit ? 'debit' : 'credit'} adjustment`,
      description: `Balance adjusted by Admin: ${note || 'Manual audit'}`,
      category: 'adjustment',
      paymentMethod: 'admin_adjustment',
      status: 'completed',
    }).catch(() => {});

    await Notification.create({
      notificationId: `NOTIF_ADJ_${Date.now()}`,
      userId: canonicalUserId,
      title: isDebit ? 'Wallet Balance Adjusted' : 'Wallet Credited! ✨',
      message: `${isDebit ? 'Debited' : 'Credited'} ₹${effectiveAmount} (${note || 'Admin adjustment'}). New balance: ₹${newBalance}.`,
      type: 'recharge',
      isRead: false,
      actionRoute: 'recharge',
    }).catch(() => {});

    await PushService.sendPushNotification(canonicalUserId, {
      title: isDebit ? 'Wallet Balance Adjusted' : 'Wallet Credited! ✨',
      body: `${isDebit ? 'Debited' : 'Credited'} ₹${effectiveAmount}. New balance: ₹${newBalance}.`,
      data: { type: 'balance_updated', actionRoute: 'recharge', walletBalance: newBalance },
    }).catch(() => null);

    await sseService.notifyUser(canonicalUserId, {
      type: 'balance_updated',
      walletBalance: newBalance,
    }).catch(() => {});

    sendSuccess(res, 200, 'Wallet balance successfully adjusted', {
      newBalance,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to adjust user wallet');
  }
}

export async function getUserActivity(req: Request, res: Response): Promise<void> {
  try {
    const id = String(req.params.id);
    const userObj = await UserProfile.findOne({
      $or: [{ userId: id }, { _id: id.match(/^[0-9a-fA-F]{24}$/) ? id : null }],
    }).lean();
    const lookupIds = Array.from(new Set([id, userObj?.userId].filter(Boolean) as string[]));

    const [orders, pujas, txns, paymentTransactions, consultations, aiChats, palmReadings, kundlis, rashifals] = await Promise.all([
      Order.find({ userId: { $in: lookupIds } }).sort({ createdAt: -1 }).limit(15).lean(),
      PujaBooking.find({ userId: { $in: lookupIds } }).sort({ createdAt: -1 }).limit(15).lean(),
      WalletTransaction.find({ userId: { $in: lookupIds } }).sort({ createdAt: -1 }).limit(25).lean(),
      PaymentTransaction.find({ userId: { $in: lookupIds } }).sort({ createdAt: -1 }).limit(25).lean(),
      ConsultationSession.find({ userId: { $in: lookupIds } }).sort({ createdAt: -1 }).limit(20).lean(),
      AiChatSession.find({ userId: { $in: lookupIds } }).sort({ updatedAt: -1 }).limit(15).lean(),
      PalmReading.find({ userId: { $in: lookupIds } }).sort({ createdAt: -1 }).limit(15).lean(),
      Kundli.find({ userId: { $in: lookupIds } }).sort({ createdAt: -1 }).limit(15).lean(),
      Rashifal.find({ userId: { $in: lookupIds } }).sort({ createdAt: -1 }).limit(15).lean(),
    ]);

    sendSuccess(res, 200, 'User activity history retrieved', {
      user: userObj,
      orders,
      pujas,
      transactions: txns,
      paymentTransactions,
      consultations,
      aiChats,
      palmReadings,
      kundlis,
      rashifals,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch user activity');
  }
}
