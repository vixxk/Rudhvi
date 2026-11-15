import { Request, Response } from 'express';
import { Cart } from '../models/cart.model';
import UserProfile from '../models/userProfile.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function syncCart(req: Request, res: Response): Promise<void> {
  try {
    const {
      userId,
      customerName,
      customerPhone,
      customerEmail,
      storeMode,
      items,
    } = req.body;

    if (!userId) {
      sendError(res, 400, 'userId is required for cart synchronization');
      return;
    }

    const cartItems = Array.isArray(items) ? items : [];
    const itemCount = cartItems.reduce((acc: number, it: any) => acc + (Number(it.quantity) || 1), 0);
    const totalAmount = cartItems.reduce(
      (acc: number, it: any) => acc + (Number(it.price) || 0) * (Number(it.quantity) || 1),
      0
    );

    // Determine store mode
    let effectiveStoreMode: 'puja_samagri' | 'spiritual_store' | 'mixed' = storeMode || 'puja_samagri';
    const hasSamagri = cartItems.some((it: any) => {
      const c = (it.category || '').toLowerCase();
      const t = (it.title || '').toLowerCase();
      return c === 'samagri' || c === 'diyas' || c === 'puja_kits' || t.includes('samagri') || t.includes('kumkum') || t.includes('dhoop');
    });
    const hasSpiritual = cartItems.some((it: any) => {
      const c = (it.category || '').toLowerCase();
      const t = (it.title || '').toLowerCase();
      return c === 'rudraksha' || c === 'gemstones' || c === 'bracelets' || c === 'crystals' || t.includes('mala') || t.includes('rudraksha') || t.includes('yantra');
    });

    if (hasSamagri && hasSpiritual) {
      effectiveStoreMode = 'mixed';
    } else if (hasSpiritual) {
      effectiveStoreMode = 'spiritual_store';
    } else if (hasSamagri) {
      effectiveStoreMode = 'puja_samagri';
    }

    // Try finding user profile if name/phone missing
    let resolvedName = customerName;
    let resolvedPhone = customerPhone;
    let resolvedEmail = customerEmail;

    if (!resolvedName || resolvedName === 'Devotee Customer' || !resolvedPhone) {
      try {
        const user = await UserProfile.findOne({
          $or: [{ userId }, { mobileNumber: customerPhone }],
        }).lean();
        if (user) {
          if (!resolvedName || resolvedName === 'Devotee Customer') {
            resolvedName = user.fullName || (user as any).name || resolvedName;
          }
          if (!resolvedPhone) resolvedPhone = user.mobileNumber || '';
          if (!resolvedEmail) resolvedEmail = user.email || '';
        }
      } catch {}
    }

    // Find existing unconverted cart for this user, or create one
    let cart = await Cart.findOne({
      userId,
      convertedToOrder: false,
    });

    if (cart) {
      cart.items = cartItems;
      cart.itemCount = itemCount;
      cart.totalAmount = totalAmount;
      cart.storeMode = effectiveStoreMode;
      if (resolvedName) cart.customerName = resolvedName;
      if (resolvedPhone) cart.customerPhone = resolvedPhone;
      if (resolvedEmail) cart.customerEmail = resolvedEmail;
      cart.lastActiveAt = new Date();
      cart.status = itemCount > 0 ? 'abandoned' : 'active';
      await cart.save();
    } else {
      cart = await Cart.create({
        userId,
        customerName: resolvedName || 'Devotee Customer',
        customerPhone: resolvedPhone || '',
        customerEmail: resolvedEmail || '',
        storeMode: effectiveStoreMode,
        items: cartItems,
        itemCount,
        totalAmount,
        convertedToOrder: false,
        lastActiveAt: new Date(),
        status: itemCount > 0 ? 'abandoned' : 'active',
      });
    }

    sendSuccess(res, 200, 'Cart synchronized successfully', cart);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to sync cart');
  }
}

export async function getCart(req: Request, res: Response): Promise<void> {
  try {
    const userId = (req.query.userId as string) || (req.params.userId as string);
    if (!userId) {
      sendError(res, 400, 'userId is required');
      return;
    }

    const cart = await Cart.findOne({
      userId,
      convertedToOrder: false,
    }).lean();

    sendSuccess(res, 200, 'Active cart retrieved', cart || { items: [], itemCount: 0, totalAmount: 0 });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to get cart');
  }
}

export async function getAdminAbandonedCarts(req: Request, res: Response): Promise<void> {
  try {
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

    // Enrich carts with real Devotee / UserProfile info if name/phone missing
    const enrichedCarts = await Promise.all(
      dbCarts.map(async (c: any) => {
        let name = c.customerName;
        let phone = c.customerPhone;
        let email = c.customerEmail;

        if (!name || name === 'Devotee Customer' || !phone) {
          try {
            const user = await UserProfile.findOne({
              $or: [{ userId: c.userId }, ...(phone ? [{ mobileNumber: phone }] : [])],
            }).lean();
            if (user) {
              const u = user as any;
              name = u.fullName || u.name || name || 'Devotee';
              phone = u.mobileNumber || phone;
              email = u.email || email;
            }
          } catch {}
        }

        return {
          ...c,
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

    const totalLostValue = enrichedCarts.reduce((acc, c) => acc + (c.totalAmount || 0), 0);
    const samagriCartsCount = enrichedCarts.filter(
      (c) => c.storeMode === 'puja_samagri' || c.storeMode === 'mixed'
    ).length;
    const spiritualStoreCartsCount = enrichedCarts.filter(
      (c) => c.storeMode === 'spiritual_store' || c.storeMode === 'mixed'
    ).length;

    const data = {
      metrics: {
        totalAbandonedCarts: enrichedCarts.length,
        totalLostValue,
        samagriCartsCount,
        spiritualStoreCartsCount,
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
    const { action } = req.body; // e.g. 'whatsapp_sent', 'call_scheduled', 'discount_offered'

    const cart = await Cart.findByIdAndUpdate(
      id,
      {
        $set: {
          notes: `Admin follow-up action: ${action || 'WhatsApp recovery reminder sent'} at ${new Date().toLocaleString()}`,
          updatedAt: new Date(),
        },
      },
      { new: true }
    );

    sendSuccess(res, 200, 'Cart follow-up recorded', cart);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to record follow-up');
  }
}
