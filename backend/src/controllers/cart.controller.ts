import { Request, Response } from 'express';
import { Cart, ICartItem } from '../models/cart.model';
import UserProfile from '../models/userProfile.model';
import Notification from '../models/notification.model';
import PushService from '../services/pushService';
import sseService from '../services/sseService';
import { sendSuccess, sendError } from '../utils/apiResponse';

export const ABANDONED_CART_THRESHOLD_MINUTES = Math.max(
  1,
  Number(process.env.ABANDONED_CART_THRESHOLD_MINUTES || 15)
);

const SPIRITUAL_CATEGORIES = new Set([
  'rudraksha',
  'gemstones',
  'bracelets',
  'crystals',
  'spiritual_store',
]);

const SAMAGRI_CATEGORIES = new Set([
  'samagri',
  'diyas',
  'puja_kits',
  'gangajal',
  'havan',
  'fabrics',
  'puja_samagri',
]);

function parseNumericPrice(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.max(0, raw);
  if (typeof raw === 'string') {
    const cleaned = raw.replace(/[^\d.]/g, '');
    const parsed = parseFloat(cleaned);
    if (Number.isFinite(parsed)) return Math.max(0, parsed);
  }
  return 0;
}

/**
 * Normalizes both flat cart items ({ productId, title, price, quantity })
 * and nested AsyncStorage items ({ product: { id, title, price, ... }, quantity }).
 */
export function normalizeCartItems(rawItems: any): ICartItem[] {
  if (!Array.isArray(rawItems)) return [];
  const normalized: ICartItem[] = [];

  for (const raw of rawItems) {
    if (!raw || typeof raw !== 'object') continue;
    const p = raw.product && typeof raw.product === 'object' ? raw.product : raw;
    const productId = String(
      raw.productId || p.productId || p.id || p._id || raw.id || raw._id || p.title || ''
    ).trim();
    const title = String(raw.title || p.title || '').trim();
    if (!productId || !title) continue;

    const quantity = Math.max(1, Math.floor(Number(raw.quantity) || 1));
    const price = parseNumericPrice(raw.price ?? p.price);
    const rawImg = raw.imageUrl ?? p.imageUrl ?? '';
    const imageUrl = typeof rawImg === 'string' ? rawImg : '';
    const category = String(raw.category || p.category || '').trim();

    normalized.push({
      productId,
      title,
      price,
      quantity,
      imageUrl,
      category,
    });
  }

  return normalized;
}

export function deriveCartStoreMode(
  cartItems: ICartItem[],
  fallback?: string
): 'puja_samagri' | 'spiritual_store' | 'mixed' {
  const hasSamagri = cartItems.some((it) => {
    const c = (it.category || '').toLowerCase();
    const t = (it.title || '').toLowerCase();
    return (
      SAMAGRI_CATEGORIES.has(c) ||
      t.includes('samagri') ||
      t.includes('kumkum') ||
      t.includes('dhoop') ||
      t.includes('diya') ||
      t.includes('thali') ||
      t.includes('gangajal')
    );
  });
  const hasSpiritual = cartItems.some((it) => {
    const c = (it.category || '').toLowerCase();
    const t = (it.title || '').toLowerCase();
    return (
      SPIRITUAL_CATEGORIES.has(c) ||
      t.includes('mala') ||
      t.includes('rudraksha') ||
      t.includes('yantra') ||
      t.includes('bracelet') ||
      t.includes('crystal')
    );
  });

  if (hasSamagri && hasSpiritual) return 'mixed';
  if (hasSpiritual) return 'spiritual_store';
  if (hasSamagri) return 'puja_samagri';
  if (fallback === 'spiritual_store' || fallback === 'mixed') return fallback;
  return 'puja_samagri';
}

/**
 * Transitions active carts left idle past the abandonment threshold into `abandoned`.
 */
export async function markStaleCartsAsAbandoned(): Promise<number> {
  try {
    const now = new Date();
    const cutoff = new Date(now.getTime() - ABANDONED_CART_THRESHOLD_MINUTES * 60 * 1000);
    const result = await Cart.updateMany(
      {
        convertedToOrder: false,
        itemCount: { $gt: 0 },
        status: 'active',
        lastActiveAt: { $lte: cutoff },
      },
      {
        $set: {
          status: 'abandoned',
          abandonedAt: now,
        },
      }
    );
    return result.modifiedCount || 0;
  } catch {
    return 0;
  }
}

/**
 * Sends in-app, push, and SSE recovery reminders for an abandoned cart.
 */
export async function dispatchCartRecoveryNotification(cart: {
  _id: any;
  userId: string;
  customerName?: string;
  items: Array<{ title: string; quantity: number }>;
  itemCount: number;
  totalAmount: number;
}): Promise<boolean> {
  if (!cart?.userId || cart.userId === 'default_user' || cart.userId === 'guest_user') {
    return false;
  }

  const firstTitle = cart.items?.[0]?.title || 'sacred items';
  const extraCount = Math.max(0, (cart.items?.length || 1) - 1);
  const itemSummary = extraCount > 0 ? `${firstTitle} & ${extraCount} more` : firstTitle;
  const title = 'Your Sacred Cart Awaits';
  const body = `You left ${itemSummary} (₹${Number(cart.totalAmount || 0).toLocaleString('en-IN')}) in your cart. Complete your order whenever you are ready.`;
  const ts = Date.now();

  await Notification.create({
    notificationId: `NOTIF_CART_${ts}_${Math.floor(Math.random() * 1000)}`,
    userId: cart.userId,
    title,
    message: body,
    type: 'order',
    isRead: false,
    actionRoute: 'cart',
    actionParams: {
      cartId: String(cart._id),
      itemCount: cart.itemCount,
      totalAmount: cart.totalAmount,
    },
    iconName: 'cart-outline',
    iconColor: '#C2410C',
  }).catch(() => null);

  await PushService.sendPushNotification(cart.userId, {
    title,
    body,
    priority: 'high',
    data: {
      type: 'abandoned_cart',
      actionRoute: 'cart',
      cartId: String(cart._id),
    },
  }).catch(() => null);

  await sseService
    .notifyUser(cart.userId, {
      type: 'abandoned_cart_reminder',
      cartId: String(cart._id),
      title,
      message: body,
    })
    .catch(() => null);

  return true;
}

export async function syncCart(req: Request, res: Response): Promise<void> {
  try {
    const {
      userId: rawUserId,
      customerName,
      customerPhone,
      customerEmail,
      storeMode,
      items,
    } = req.body;

    const userId = String(rawUserId || '').trim();
    if (!userId) {
      sendError(res, 400, 'userId is required for cart synchronization');
      return;
    }

    const cartItems = normalizeCartItems(items);
    const itemCount = cartItems.reduce((acc, it) => acc + it.quantity, 0);
    const totalAmount = cartItems.reduce((acc, it) => acc + it.price * it.quantity, 0);
    const effectiveStoreMode = deriveCartStoreMode(cartItems, storeMode);

    // Resolve missing customer identity using guarded non-empty profile selectors
    let resolvedName = typeof customerName === 'string' ? customerName.trim() : '';
    let resolvedPhone = typeof customerPhone === 'string' ? customerPhone.trim() : '';
    let resolvedEmail = typeof customerEmail === 'string' ? customerEmail.trim() : '';

    if (
      userId !== 'default_user' &&
      userId !== 'guest_user' &&
      (!resolvedName || resolvedName === 'Devotee Customer' || !resolvedPhone)
    ) {
      try {
        const orClauses: any[] = [{ userId }];
        if (resolvedPhone) orClauses.push({ mobileNumber: resolvedPhone });
        if (/^[0-9a-fA-F]{24}$/.test(userId)) orClauses.push({ _id: userId });

        const user = await UserProfile.findOne({ $or: orClauses }).lean();
        if (user) {
          const u = user as any;
          if (!resolvedName || resolvedName === 'Devotee Customer') {
            resolvedName = u.fullName || u.name || resolvedName;
          }
          if (!resolvedPhone && u.mobileNumber) resolvedPhone = u.mobileNumber;
          if (!resolvedEmail && u.email) resolvedEmail = u.email;
        }
      } catch {}
    }

    const now = new Date();
    const updateSet: Record<string, any> = {
      items: cartItems,
      itemCount,
      totalAmount,
      storeMode: effectiveStoreMode,
      lastActiveAt: now,
      status: 'active', // Always starts/returns to active on user interaction; transitions to abandoned after inactivity
      abandonedAt: null,
      reminderSent: false,
    };

    if (resolvedName && resolvedName !== 'Devotee Customer') {
      updateSet.customerName = resolvedName;
    }
    if (resolvedPhone) updateSet.customerPhone = resolvedPhone;
    if (resolvedEmail) updateSet.customerEmail = resolvedEmail;

    // Atomic upsert prevents duplicate unconverted carts during rapid concurrent taps
    const cart = await Cart.findOneAndUpdate(
      { userId, convertedToOrder: false },
      {
        $set: updateSet,
        $setOnInsert: {
          userId,
          convertedToOrder: false,
          customerName: resolvedName || 'Devotee Customer',
          customerPhone: resolvedPhone || '',
          customerEmail: resolvedEmail || '',
          reminderCount: 0,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Clean up any historical duplicate unconverted carts for the same user
    if (cart?._id) {
      await Cart.deleteMany({
        userId,
        convertedToOrder: false,
        _id: { $ne: cart._id },
      }).catch(() => null);
    }

    sendSuccess(res, 200, 'Cart synchronized successfully', cart);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to sync cart');
  }
}

export async function getCart(req: Request, res: Response): Promise<void> {
  try {
    const userId = String((req.query.userId as string) || (req.params.userId as string) || '').trim();
    if (!userId) {
      sendError(res, 400, 'userId is required');
      return;
    }

    const cart = await Cart.findOne({
      userId,
      convertedToOrder: false,
    })
      .sort({ lastActiveAt: -1, updatedAt: -1 })
      .lean();

    sendSuccess(res, 200, 'Active cart retrieved', cart || { items: [], itemCount: 0, totalAmount: 0 });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to get cart');
  }
}

export async function getAdminAbandonedCarts(req: Request, res: Response): Promise<void> {
  try {
    await markStaleCartsAsAbandoned();

    let dbCarts: any[] = [];
    try {
      dbCarts = await Cart.find({
        convertedToOrder: false,
        itemCount: { $gt: 0 },
      })
        .sort({ lastActiveAt: -1, updatedAt: -1 })
        .lean();
    } catch {
      dbCarts = [];
    }

    // Deduplicate by userId (keep most recent unconverted cart per user) and enrich profile info safely
    const seenUsers = new Set<string>();
    const uniqueCarts = dbCarts.filter((c) => {
      const uid = String(c.userId || c._id);
      if (seenUsers.has(uid)) return false;
      seenUsers.add(uid);
      return true;
    });

    const nowMs = Date.now();
    const thresholdMs = ABANDONED_CART_THRESHOLD_MINUTES * 60 * 1000;

    const enrichedCarts = await Promise.all(
      uniqueCarts.map(async (c: any) => {
        let name = c.customerName;
        let phone = typeof c.customerPhone === 'string' ? c.customerPhone.trim() : '';
        let email = typeof c.customerEmail === 'string' ? c.customerEmail.trim() : '';

        if (
          c.userId &&
          c.userId !== 'default_user' &&
          c.userId !== 'guest_user' &&
          (!name || name === 'Devotee Customer' || !phone)
        ) {
          try {
            const orClauses: any[] = [{ userId: c.userId }];
            if (phone) orClauses.push({ mobileNumber: phone });
            if (/^[0-9a-fA-F]{24}$/.test(String(c.userId))) {
              orClauses.push({ _id: c.userId });
            }
            const user = await UserProfile.findOne({ $or: orClauses }).lean();
            if (user) {
              const u = user as any;
              name = u.fullName || u.name || name || 'Devotee';
              phone = u.mobileNumber || phone;
              email = u.email || email;
            }
          } catch {}
        }

        const lastActiveMs = new Date(c.lastActiveAt || c.updatedAt || c.createdAt || nowMs).getTime();
        const effectiveStatus =
          c.status === 'abandoned' || nowMs - lastActiveMs >= thresholdMs ? 'abandoned' : 'active';

        return {
          ...c,
          status: effectiveStatus,
          customerName: name || 'Devotee',
          customerPhone: phone || '',
          customerEmail: email || '',
        };
      })
    );

    enrichedCarts.sort(
      (a: any, b: any) =>
        new Date(b.lastActiveAt || b.updatedAt || b.createdAt || 0).getTime() -
        new Date(a.lastActiveAt || a.updatedAt || a.createdAt || 0).getTime()
    );

    const totalLostValue = enrichedCarts.reduce((acc, c) => acc + (Number(c.totalAmount) || 0), 0);
    const samagriCartsCount = enrichedCarts.filter(
      (c) => c.storeMode === 'puja_samagri' || c.storeMode === 'mixed'
    ).length;
    const spiritualStoreCartsCount = enrichedCarts.filter(
      (c) => c.storeMode === 'spiritual_store' || c.storeMode === 'mixed'
    ).length;
    const trueAbandonedCount = enrichedCarts.filter((c) => c.status === 'abandoned').length;
    const activeBrowsingCount = enrichedCarts.length - trueAbandonedCount;

    const data = {
      metrics: {
        totalAbandonedCarts: enrichedCarts.length,
        trueAbandonedCount,
        activeBrowsingCount,
        totalLostValue,
        samagriCartsCount,
        spiritualStoreCartsCount,
        abandonedThresholdMinutes: ABANDONED_CART_THRESHOLD_MINUTES,
      },
      carts: enrichedCarts,
    };

    sendSuccess(res, 200, 'Abandoned carts retrieved successfully', data);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to retrieve abandoned carts');
  }
}

export async function markCartRecovered(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const { action } = req.body; // 'send_reminder' | 'whatsapp_sent' | 'call_scheduled' | 'mark_resolved'

    const existing = await Cart.findById(id).lean();
    if (!existing) {
      sendError(res, 404, 'Cart not found');
      return;
    }

    const now = new Date();
    const stamp = now.toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' });

    if (action === 'mark_resolved') {
      const updated = await Cart.findByIdAndUpdate(
        id,
        {
          $set: {
            convertedToOrder: true,
            status: 'converted',
            abandonedAt: null,
            notes: `Resolved/archived by admin at ${stamp}`,
          },
        },
        { new: true }
      );
      sendSuccess(res, 200, 'Cart marked as resolved', updated);
      return;
    }

    if (action === 'send_reminder') {
      const dispatched = await dispatchCartRecoveryNotification(existing as any);
      const updated = await Cart.findByIdAndUpdate(
        id,
        {
          $set: {
            reminderSent: true,
            reminderSentAt: now,
            status: 'abandoned',
            abandonedAt: existing.abandonedAt || now,
            notes: dispatched
              ? `App + push recovery reminder sent at ${stamp}`
              : `Reminder logged (guest user) at ${stamp}`,
          },
          $inc: { reminderCount: 1 },
        },
        { new: true }
      );
      sendSuccess(
        res,
        200,
        dispatched ? 'Recovery reminder notification sent to devotee' : 'Reminder recorded (guest cart)',
        { cart: updated, dispatched }
      );
      return;
    }

    const actionLabel =
      action === 'whatsapp_sent'
        ? 'WhatsApp recovery reminder sent'
        : action === 'call_scheduled'
        ? 'Follow-up call logged'
        : action || 'Recovery follow-up recorded';

    const updated = await Cart.findByIdAndUpdate(
      id,
      {
        $set: {
          reminderSent: true,
          reminderSentAt: now,
          notes: `${actionLabel} at ${stamp}`,
        },
        $inc: { reminderCount: 1 },
      },
      { new: true }
    );

    sendSuccess(res, 200, 'Cart follow-up recorded', { cart: updated, dispatched: true });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to record follow-up');
  }
}
