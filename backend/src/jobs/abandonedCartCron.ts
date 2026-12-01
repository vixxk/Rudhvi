import cron from 'node-cron';
import mongoose from 'mongoose';
import { Cart } from '../models/cart.model';
import {
  ABANDONED_CART_THRESHOLD_MINUTES,
  dispatchCartRecoveryNotification,
  markStaleCartsAsAbandoned,
} from '../controllers/cart.controller';

const REMINDER_COOLDOWN_MS = 24 * 60 * 60 * 1000;
let isRunning = false;

/**
 * Transitions stale active carts to `abandoned` and dispatches one automated
 * recovery reminder (in-app + push + SSE) per abandonment cycle.
 */
export async function runAbandonedCartCheck(): Promise<void> {
  if (isRunning || mongoose.connection.readyState !== 1) return;
  isRunning = true;

  try {
    await markStaleCartsAsAbandoned();

    const now = new Date();
    const cooldownCutoff = new Date(now.getTime() - REMINDER_COOLDOWN_MS);
    const abandonCutoff = new Date(now.getTime() - ABANDONED_CART_THRESHOLD_MINUTES * 60 * 1000);

    const candidateCarts = await Cart.find({
      convertedToOrder: false,
      itemCount: { $gt: 0 },
      status: 'abandoned',
      reminderSent: { $ne: true },
      lastActiveAt: { $lte: abandonCutoff },
      userId: { $nin: ['', 'default_user', 'guest_user'] },
      $or: [{ reminderSentAt: null }, { reminderSentAt: { $exists: false } }, { reminderSentAt: { $lte: cooldownCutoff } }],
    }).lean();

    for (const cart of candidateCarts) {
      const claimed = await Cart.findOneAndUpdate(
        {
          _id: cart._id,
          convertedToOrder: false,
          status: 'abandoned',
          reminderSent: { $ne: true },
        },
        {
          $set: {
            reminderSent: true,
            reminderSentAt: now,
            notes: `Automated cart reminder sent at ${now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`,
          },
          $inc: { reminderCount: 1 },
        },
        { new: true }
      ).lean();

      if (!claimed) continue;
      await dispatchCartRecoveryNotification(claimed as any);
    }
  } catch (err: any) {
    console.error('[AbandonedCartCron] Error:', err?.message || err);
  } finally {
    isRunning = false;
  }
}

export function initAbandonedCartCron(): void {
  cron.schedule('*/2 * * * *', () => {
    runAbandonedCartCheck().catch((err) => {
      console.error('[AbandonedCartCron] Scheduled tick error:', err?.message || err);
    });
  });

  setTimeout(() => {
    runAbandonedCartCheck().catch(() => null);
  }, 8000);

  console.log(
    `[AbandonedCartCron] Initialized (checks every 2 mins; threshold ${ABANDONED_CART_THRESHOLD_MINUTES} mins)`
  );
}

