import mongoose from 'mongoose';
import { Coupon, CouponUsage, ICoupon } from '../models/campaign.model';
import { Order } from '../models/order.model';
import { PujaBooking } from '../models/pujaBooking.model';

export type CouponContextType = 'store' | 'puja' | 'chadhava';

export interface CouponEvaluationItem {
  id: string;
  title?: string;
  category?: string;
  price: number;
  quantity: number;
}

export interface CouponEvaluationInput {
  code: string;
  contextType: CouponContextType;
  items: CouponEvaluationItem[];
  subtotal?: number;
  shippingFee?: number;
  userId?: string;
  userPhone?: string;
}

export type CouponInvalidReasonCode =
  | 'INVALID_CODE'
  | 'INACTIVE'
  | 'NOT_STARTED'
  | 'EXPIRED'
  | 'TOTAL_USAGE_LIMIT_REACHED'
  | 'USER_USAGE_LIMIT_REACHED'
  | 'FIRST_ORDER_ONLY'
  | 'USER_NOT_ELIGIBLE'
  | 'NOT_APPLICABLE'
  | 'MIN_ORDER_NOT_MET'
  | 'BUY_X_GET_Y_NOT_MET';

export interface CouponEvaluationResult {
  valid: boolean;
  code: string;
  discountType?: string;
  discountAmount: number;
  freeShipping: boolean;
  freeItems: Array<{
    productId: string;
    title: string;
    imageUrl?: string;
    quantity: number;
  }>;
  eligibleSubtotal: number;
  reasonCode?: CouponInvalidReasonCode;
  reasonMessage?: string;
  couponSummary?: {
    id: string;
    code: string;
    discountType: string;
    discountValue: number;
    appliesTo: string;
  };
}

function normalizePhoneLast10(phone?: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function resolveNormalizedDiscountType(coupon: { discountType?: string; offerType?: string }): string {
  if (coupon.discountType) return coupon.discountType;
  const legacy = String(coupon.offerType || '').toLowerCase();
  if (legacy.includes('free') && legacy.includes('ship')) return 'free_shipping';
  if (legacy.includes('flat amount')) return 'flat';
  return 'percentage';
}

export async function evaluateCoupon(
  input: CouponEvaluationInput
): Promise<CouponEvaluationResult> {
  const cleanCode = String(input.code || '').trim().toUpperCase();
  if (!cleanCode) {
    return {
      valid: false,
      code: cleanCode,
      discountAmount: 0,
      freeShipping: false,
      freeItems: [],
      eligibleSubtotal: 0,
      reasonCode: 'INVALID_CODE',
      reasonMessage: 'Please enter a valid coupon code.',
    };
  }

  const coupon = await Coupon.findOne({ code: cleanCode }).lean();
  if (!coupon) {
    return {
      valid: false,
      code: cleanCode,
      discountAmount: 0,
      freeShipping: false,
      freeItems: [],
      eligibleSubtotal: 0,
      reasonCode: 'INVALID_CODE',
      reasonMessage: 'Invalid coupon code.',
    };
  }

  const isActive = coupon.active !== undefined ? Boolean(coupon.active) : Boolean(coupon.campaignActive);
  if (!isActive) {
    return {
      valid: false,
      code: cleanCode,
      discountAmount: 0,
      freeShipping: false,
      freeItems: [],
      eligibleSubtotal: 0,
      reasonCode: 'INACTIVE',
      reasonMessage: 'This coupon is currently inactive.',
    };
  }

  const now = Date.now();
  if (coupon.validFrom && new Date(coupon.validFrom).getTime() > now) {
    return {
      valid: false,
      code: cleanCode,
      discountAmount: 0,
      freeShipping: false,
      freeItems: [],
      eligibleSubtotal: 0,
      reasonCode: 'NOT_STARTED',
      reasonMessage: 'This coupon is not active yet.',
    };
  }
  if (coupon.validTo && new Date(coupon.validTo).getTime() < now) {
    return {
      valid: false,
      code: cleanCode,
      discountAmount: 0,
      freeShipping: false,
      freeItems: [],
      eligibleSubtotal: 0,
      reasonCode: 'EXPIRED',
      reasonMessage: 'This coupon has expired.',
    };
  }

  const totalLimit = Number(coupon.totalUsageLimit || 0);
  const usedCount = Number(coupon.usedCount || 0);
  if (totalLimit > 0 && usedCount >= totalLimit) {
    return {
      valid: false,
      code: cleanCode,
      discountAmount: 0,
      freeShipping: false,
      freeItems: [],
      eligibleSubtotal: 0,
      reasonCode: 'TOTAL_USAGE_LIMIT_REACHED',
      reasonMessage: 'Coupon usage limit reached.',
    };
  }

  const userId = String(input.userId || 'default_user');
  const last10Phone = normalizePhoneLast10(input.userPhone);

  // User eligibility check
  const eligibility = coupon.userEligibility || 'all';
  if (eligibility === 'specific_users') {
    const allowedList = (coupon.eligibleUserIds || []).map((u) => String(u).trim().toLowerCase());
    const userMatches =
      allowedList.includes(userId.toLowerCase()) ||
      (last10Phone && allowedList.some((entry) => normalizePhoneLast10(entry) === last10Phone));
    if (!userMatches) {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        freeShipping: false,
        freeItems: [],
        eligibleSubtotal: 0,
        reasonCode: 'USER_NOT_ELIGIBLE',
        reasonMessage: 'Your account is not eligible for this coupon.',
      };
    }
  } else if (eligibility === 'first_order') {
    const userQuery: any[] = [{ userId }];
    if (last10Phone) userQuery.push({ customerPhone: new RegExp(`${last10Phone}$`) });
    const bookingQuery: any[] = [{ userId }];
    if (last10Phone) bookingQuery.push({ 'contactDetails.phone': new RegExp(`${last10Phone}$`) });

    const [orderCount, bookingCount] = await Promise.all([
      userId === 'default_user' && !last10Phone ? 0 : Order.countDocuments({ $or: userQuery }),
      userId === 'default_user' && !last10Phone ? 0 : PujaBooking.countDocuments({ $or: bookingQuery }),
    ]);

    if (orderCount + bookingCount > 0) {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        freeShipping: false,
        freeItems: [],
        eligibleSubtotal: 0,
        reasonCode: 'FIRST_ORDER_ONLY',
        reasonMessage: 'This coupon is valid on first order only.',
      };
    }
  }

  // Per-user usage limit
  const perUserLimit = Number(coupon.perUserUsageLimit || 0);
  if (perUserLimit > 0 && (userId !== 'default_user' || last10Phone)) {
    const usageOr: any[] = [{ userId }];
    if (last10Phone) usageOr.push({ userPhone: new RegExp(`${last10Phone}$`) });
    const userUsed = await CouponUsage.countDocuments({
      code: cleanCode,
      $or: usageOr,
    });
    if (userUsed >= perUserLimit) {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        freeShipping: false,
        freeItems: [],
        eligibleSubtotal: 0,
        reasonCode: 'USER_USAGE_LIMIT_REACHED',
        reasonMessage: 'You have reached the per-user usage limit for this coupon.',
      };
    }
  }

  // Applicability check
  const appliesTo = coupon.appliesTo || 'all_products';
  const items = Array.isArray(input.items) ? input.items : [];
  let matchingItems: CouponEvaluationItem[] = [];

  if (appliesTo === 'pujas') {
    if (input.contextType !== 'puja') {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        freeShipping: false,
        freeItems: [],
        eligibleSubtotal: 0,
        reasonCode: 'NOT_APPLICABLE',
        reasonMessage: 'This coupon is only applicable to Online Pujas.',
      };
    }
    matchingItems = items;
  } else if (appliesTo === 'chadhava') {
    if (input.contextType !== 'chadhava') {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        freeShipping: false,
        freeItems: [],
        eligibleSubtotal: 0,
        reasonCode: 'NOT_APPLICABLE',
        reasonMessage: 'This coupon is only applicable to Chadhava.',
      };
    }
    matchingItems = items;
  } else if (appliesTo === 'all_products') {
    if (input.contextType !== 'store') {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        freeShipping: false,
        freeItems: [],
        eligibleSubtotal: 0,
        reasonCode: 'NOT_APPLICABLE',
        reasonMessage: 'This coupon is applicable to Store products only.',
      };
    }
    matchingItems = items;
  } else if (appliesTo === 'specific_products') {
    if (input.contextType !== 'store') {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        freeShipping: false,
        freeItems: [],
        eligibleSubtotal: 0,
        reasonCode: 'NOT_APPLICABLE',
        reasonMessage: 'Coupon is not applicable to this item.',
      };
    }
    const targetIds = new Set((coupon.applicableProductIds || []).map((id) => String(id).trim()));
    matchingItems = items.filter((item) => targetIds.has(String(item.id).trim()));
  } else if (appliesTo === 'specific_categories') {
    if (input.contextType !== 'store') {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        freeShipping: false,
        freeItems: [],
        eligibleSubtotal: 0,
        reasonCode: 'NOT_APPLICABLE',
        reasonMessage: 'Coupon is not applicable to this item.',
      };
    }
    const targetCats = new Set(
      (coupon.applicableCategories || []).map((c) => String(c).trim().toLowerCase())
    );
    matchingItems = items.filter((item) =>
      targetCats.has(String(item.category || '').trim().toLowerCase())
    );
  }

  if (matchingItems.length === 0) {
    return {
      valid: false,
      code: cleanCode,
      discountAmount: 0,
      freeShipping: false,
      freeItems: [],
      eligibleSubtotal: 0,
      reasonCode: 'NOT_APPLICABLE',
      reasonMessage: 'Coupon is not applicable to this product.',
    };
  }

  const computedItemsSubtotal = matchingItems.reduce(
    (sum, item) => sum + Number(item.price || 0) * Math.max(1, Number(item.quantity || 1)),
    0
  );
  const eligibleSubtotal =
    matchingItems.length === items.length && input.subtotal !== undefined
      ? Number(input.subtotal)
      : computedItemsSubtotal;

  const minOrderVal = Number(coupon.minOrderValue ?? coupon.minOrder ?? 0);
  if (minOrderVal > 0 && eligibleSubtotal < minOrderVal) {
    return {
      valid: false,
      code: cleanCode,
      discountAmount: 0,
      freeShipping: false,
      freeItems: [],
      eligibleSubtotal,
      reasonCode: 'MIN_ORDER_NOT_MET',
      reasonMessage: `Minimum order value of ₹${minOrderVal} not met.`,
    };
  }

  const discountType = resolveNormalizedDiscountType(coupon);
  const discountVal = Number(coupon.discountValue || 0);
  const maxCap = Number(coupon.maxDiscountCap ?? coupon.maxDiscount ?? 0);

  let discountAmount = 0;
  let freeShipping = false;
  const freeItems: CouponEvaluationResult['freeItems'] = [];

  if (discountType === 'percentage') {
    let raw = Math.round((eligibleSubtotal * discountVal) / 100);
    if (maxCap > 0) raw = Math.min(raw, maxCap);
    discountAmount = Math.min(eligibleSubtotal, Math.max(0, raw));
  } else if (discountType === 'flat') {
    discountAmount = Math.min(eligibleSubtotal, Math.max(0, discountVal));
  } else if (discountType === 'free_shipping') {
    freeShipping = true;
    discountAmount = Number(input.shippingFee || 0);
  } else if (discountType === 'free_product') {
    if (coupon.freeProductId || coupon.freeProductTitle) {
      freeItems.push({
        productId: coupon.freeProductId || 'free_gift',
        title: coupon.freeProductTitle || 'Complimentary Sacred Gift',
        imageUrl: coupon.freeProductImage || '',
        quantity: 1,
      });
    }
  } else if (discountType === 'buy_x_get_y') {
    const buyQty = Math.max(1, Number(coupon.buyQty || 1));
    const getQty = Math.max(1, Number(coupon.getQty || 1));
    const totalQty = matchingItems.reduce((sum, it) => sum + Math.max(1, Number(it.quantity || 1)), 0);

    if (totalQty < buyQty) {
      return {
        valid: false,
        code: cleanCode,
        discountAmount: 0,
        freeShipping: false,
        freeItems: [],
        eligibleSubtotal,
        reasonCode: 'BUY_X_GET_Y_NOT_MET',
        reasonMessage: `Add at least ${buyQty} qualifying item(s) to unlock Buy ${buyQty} Get ${getQty}.`,
      };
    }

    const sets = Math.floor(totalQty / (buyQty + getQty));
    if (coupon.freeProductId || coupon.freeProductTitle) {
      const rewardQty = Math.floor(totalQty / buyQty) * getQty;
      freeItems.push({
        productId: coupon.freeProductId || 'bogo_gift',
        title: coupon.freeProductTitle || 'Free Bonus Item',
        imageUrl: coupon.freeProductImage || '',
        quantity: rewardQty,
      });
    } else if (sets > 0) {
      // Discount the lowest-priced qualifying units when Buy X Get Y applies to same item(s)
      const unitPrices: number[] = [];
      matchingItems.forEach((it) => {
        const q = Math.max(1, Number(it.quantity || 1));
        for (let k = 0; k < q; k++) unitPrices.push(Number(it.price || 0));
      });
      unitPrices.sort((a, b) => a - b);
      const freeUnits = sets * getQty;
      discountAmount = unitPrices.slice(0, freeUnits).reduce((s, p) => s + p, 0);
    } else {
      // Bought >= X, reward them with Y complimentary item(s) of the qualifying item
      const firstItem = matchingItems[0];
      freeItems.push({
        productId: firstItem.id,
        title: `${firstItem.title || 'Selected Item'} (Free Gift)`,
        quantity: getQty,
      });
    }
  }

  return {
    valid: true,
    code: cleanCode,
    discountType,
    discountAmount,
    freeShipping,
    freeItems,
    eligibleSubtotal,
    couponSummary: {
      id: String(coupon._id),
      code: cleanCode,
      discountType,
      discountValue: discountVal,
      appliesTo,
    },
  };
}

export async function recordCouponRedemption(params: {
  code?: string;
  userId?: string;
  userPhone?: string;
  orderId?: string;
}) {
  const cleanCode = String(params.code || '').trim().toUpperCase();
  if (!cleanCode) return;

  const coupon = await Coupon.findOneAndUpdate(
    { code: cleanCode },
    { $inc: { usedCount: 1 } },
    { new: true }
  ).lean();

  if (coupon && mongoose.isValidObjectId(coupon._id)) {
    await CouponUsage.create({
      couponId: coupon._id,
      code: cleanCode,
      userId: String(params.userId || 'default_user'),
      userPhone: String(params.userPhone || ''),
      orderId: String(params.orderId || ''),
    }).catch(() => null);
  }
}
