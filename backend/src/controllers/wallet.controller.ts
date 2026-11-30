import { Request, Response, NextFunction } from 'express';
import mongoose from 'mongoose';
import WalletPlan from '../models/walletPlan.model';
import WalletTransaction from '../models/walletTransaction.model';
import UserProfile from '../models/userProfile.model';
import Notification from '../models/notification.model';
import PushService from '../services/pushService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export const getWalletPlans = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    let plans = [];
    if (mongoose.connection.readyState === 1) {
      plans = await WalletPlan.find({ isActive: true }).sort({ sortOrder: 1 }).lean();
    }
    if (!plans || plans.length === 0) {
      plans = [
        { planId: 'plan_100', amount: 100, bonusAmount: 0, bonusPercentage: 0, totalCredit: 100, title: 'Starter Talktime', subtitle: 'Quick consult balance', popularTag: '', badgeColor: '#9E1B22' },
        { planId: 'plan_250', amount: 250, bonusAmount: 25, bonusPercentage: 10, totalCredit: 275, title: 'Devotional Pack', subtitle: 'Get ₹25 extra credit', popularTag: 'POPULAR', badgeColor: '#D99426' },
        { planId: 'plan_500', amount: 500, bonusAmount: 100, bonusPercentage: 20, totalCredit: 600, title: 'Vedic Seeker', subtitle: 'Get ₹100 extra credit', popularTag: 'RECOMMENDED', badgeColor: '#2E7D32' },
        { planId: 'plan_1000', amount: 1000, bonusAmount: 250, bonusPercentage: 25, totalCredit: 1250, title: 'Divine Fortune', subtitle: 'Get ₹250 extra credit', popularTag: 'BEST VALUE', badgeColor: '#7B1FA2' },
        { planId: 'plan_2500', amount: 2500, bonusAmount: 750, bonusPercentage: 30, totalCredit: 3250, title: 'Mahurat Special', subtitle: 'Get ₹750 extra credit', popularTag: 'SAVER', badgeColor: '#C2185B' },
        { planId: 'plan_5000', amount: 5000, bonusAmount: 2000, bonusPercentage: 40, totalCredit: 7000, title: 'VIP Celestial Club', subtitle: 'Get ₹2000 extra credit', popularTag: 'VIP CLUB', badgeColor: '#E65100' },
      ];
    }
    return sendSuccess(res, 200, 'Recharge plans fetched successfully', plans);
  } catch (error) {
    next(error);
  }
};

export const getWalletBalance = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const userId = (req.query.userId as string) || 'default_user';

    let balance = 0;
    let transactions: any[] = [];

    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.Types.ObjectId.isValid(userId);
      const user = await UserProfile.findOne({
        $or: [{ userId }, ...(isObjectId ? [{ _id: new mongoose.Types.ObjectId(userId) }] : [])],
      }).lean();
      if (user) {
        balance = user.walletBalance ?? 0;
      } else {
        // Check if userId is an Astrologer
        const astro = await mongoose.connection.collection('astrologeraccounts').findOne({
          $or: [
            ...(isObjectId ? [{ _id: new mongoose.Types.ObjectId(userId) }] : []),
            { email: userId },
            { name: new RegExp(`^${userId}$`, 'i') },
            { displayName: new RegExp(`^${userId}$`, 'i') },
          ],
        });
        if (astro) {
          balance = astro.walletBalance ?? astro.totalEarnings ?? 0;
        }
      }

      transactions = await WalletTransaction.find({
        $or: [
          { userId },
          { userId: new RegExp(userId, 'i') },
        ],
      })
        .sort({ createdAt: -1 })
        .limit(100)
        .lean();
    }

    return sendSuccess(res, 200, 'Wallet balance and transactions fetched', {
      userId,
      balance,
      transactions,
    });
  } catch (error) {
    next(error);
  }
};

export const rechargeWallet = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId = 'default_user', amount, bonusAmount = 0, paymentMethod = 'UPI', planTitle = 'Wallet Recharge' } = req.body;

    const rechargeAmount = Number(amount);
    const bonus = Number(bonusAmount) || 0;
    if (isNaN(rechargeAmount) || rechargeAmount <= 0) {
      return sendError(res, 400, 'Invalid recharge amount');
    }

    const totalAdded = rechargeAmount + bonus;
    let currentBalance = 0;

    if (mongoose.connection.readyState === 1) {
      const user = await UserProfile.findOneAndUpdate(
        { userId },
        { $inc: { walletBalance: totalAdded } },
        { new: true, upsert: true }
      ).lean();
      currentBalance = user?.walletBalance || totalAdded;

      const txId = `TXN_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      await WalletTransaction.create({
        transactionId: txId,
        userId,
        type: 'credit',
        amount: totalAdded,
        bonusAmount: bonus,
        balanceAfter: currentBalance,
        title: planTitle,
        description: `Recharge ₹${rechargeAmount}${bonus > 0 ? ` + Bonus ₹${bonus}` : ''} via ${paymentMethod}`,
        category: 'recharge',
        paymentMethod,
        status: 'completed',
        metadata: { rechargeAmount, bonusAmount: bonus },
      });

      // Automatically create a notification for the user
      await Notification.create({
        notificationId: `NOTIF_${Date.now()}_${Math.floor(Math.random() * 1000)}`,
        userId,
        title: 'Wallet Recharged Successfully! ✨',
        message: `₹${totalAdded} credited to your Rudhvi Wallet (Recharge: ₹${rechargeAmount}${bonus > 0 ? ` + Bonus: ₹${bonus}` : ''}). Current balance: ₹${currentBalance}.`,
        type: 'recharge',
        isRead: false,
        actionRoute: 'recharge',
        iconName: 'wallet-outline',
        iconColor: '#2E7D32',
      });

      PushService.sendPaymentSuccessNotification(userId, totalAdded).catch(() => null);

      return sendSuccess(res, 200, 'Recharge successful', {
        transactionId: txId,
        addedAmount: totalAdded,
        rechargeAmount,
        bonusAmount: bonus,
        newBalance: currentBalance,
      });
    }

    currentBalance = totalAdded;
    return sendSuccess(res, 200, 'Recharge processed', {
      transactionId: `TXN_${Date.now()}`,
      addedAmount: totalAdded,
      newBalance: currentBalance,
    });
  } catch (error) {
    next(error);
  }
};

export const deductWallet = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId = 'default_user', amount, description = 'Service Payment', category = 'consultation' } = req.body;
    const deductAmount = Number(amount);

    if (isNaN(deductAmount) || deductAmount <= 0) {
      return sendError(res, 400, 'Invalid deduction amount');
    }

    if (mongoose.connection.readyState === 1) {
      const user = await UserProfile.findOne({ userId }).lean();
      const current = user?.walletBalance || 0;
      if (current < deductAmount) {
        return sendError(res, 400, `Insufficient wallet balance. Current: ₹${current}, Required: ₹${deductAmount}`);
      }

      const updated = await UserProfile.findOneAndUpdate(
        { userId },
        { $inc: { walletBalance: -deductAmount } },
        { new: true }
      ).lean();

      const txId = `TXN_${Date.now()}_${Math.floor(Math.random() * 1000)}`;
      await WalletTransaction.create({
        transactionId: txId,
        userId,
        type: 'debit',
        amount: deductAmount,
        balanceAfter: updated?.walletBalance || 0,
        title: description,
        description: `Deducted ₹${deductAmount} for ${category}`,
        category,
        status: 'completed',
      });

      return sendSuccess(res, 200, 'Deduction successful', {
        transactionId: txId,
        deducted: deductAmount,
        newBalance: updated?.walletBalance || 0,
      });
    }

    return sendSuccess(res, 200, 'Deduction simulated', { newBalance: 0 });
  } catch (error) {
    next(error);
  }
};

