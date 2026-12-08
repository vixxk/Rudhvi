import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Coupon } from '../models/campaign.model';
import { StoreSettings, getDefaultStoreSettings } from '../models/storeSettings.model';
import { evaluateCoupon } from '../services/couponEngine.service';
import { getRevisionSeedStatus, seedRevisionSpecOnce } from '../services/revisionSeed.service';
import { sendSuccess, sendError } from '../utils/apiResponse';

export async function getOrSeedStoreSettings() {
  let settings: any = await StoreSettings.findOne({ key: 'default' }).lean();
  if (!settings) {
    const defaults = getDefaultStoreSettings();
    try {
      settings = await StoreSettings.create(defaults);
      settings = settings.toObject ? settings.toObject() : settings;
    } catch {
      settings = defaults;
    }
  }
  return settings;
}

// ==================== STORE SETTINGS & PIN CODE CHECK ====================

export async function getStoreSettingsEndpoint(_req: Request, res: Response): Promise<void> {
  try {
    const settings = await getOrSeedStoreSettings();
    sendSuccess(res, 200, 'Store settings retrieved', settings);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch store settings');
  }
}

export async function updateStoreSettingsEndpoint(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body || {};
    const updated = await StoreSettings.findOneAndUpdate(
      { key: 'default' },
      {
        $set: {
          key: 'default',
          trustCards: Array.isArray(body.trustCards) ? body.trustCards : [],
          paymentPartnerLogos: Array.isArray(body.paymentPartnerLogos) ? body.paymentPartnerLogos : [],
          shippingPartnerLogos: Array.isArray(body.shippingPartnerLogos) ? body.shippingPartnerLogos : [],
          defaultShippingInfo: String(body.defaultShippingInfo || ''),
          defaultReturnWarranty: String(body.defaultReturnWarranty || ''),
          defaultPanIndiaServiceable: body.defaultPanIndiaServiceable !== false,
          defaultEtaText: String(body.defaultEtaText || '3-5 business days'),
          pincodeRules: Array.isArray(body.pincodeRules) ? body.pincodeRules : [],
        },
      },
      { upsert: true, new: true }
    ).lean();

    sendSuccess(res, 200, 'Store settings updated', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update store settings');
  }
}

export async function checkPincodeServiceability(req: Request, res: Response): Promise<void> {
  try {
    const rawPin = String(req.query.pincode || '').replace(/\D/g, '');
    if (rawPin.length !== 6) {
      sendError(res, 400, 'Please enter a valid 6-digit PIN code');
      return;
    }

    const settings = await getOrSeedStoreSettings();
    const rules = Array.isArray(settings.pincodeRules) ? settings.pincodeRules : [];

    // 1. Exact PIN match
    const exactMatch = rules.find(
      (r: any) => Array.isArray(r.exactPins) && r.exactPins.map(String).includes(rawPin)
    );
    if (exactMatch) {
      sendSuccess(res, 200, 'PIN code checked', {
        pincode: rawPin,
        serviceable: Boolean(exactMatch.serviceable),
        etaDays: exactMatch.etaDays || 4,
        etaText: exactMatch.etaText || settings.defaultEtaText || '3-5 business days',
        zoneLabel: exactMatch.label,
      });
      return;
    }

    // 2. Prefix match (comma-separated prefixes like "110,400,560")
    const prefixMatch = rules.find((r: any) => {
      if (!r.pinPrefix) return false;
      const prefixes = String(r.pinPrefix)
        .split(',')
        .map((p) => p.trim())
        .filter(Boolean);
      return prefixes.some((pref) => rawPin.startsWith(pref));
    });

    if (prefixMatch) {
      sendSuccess(res, 200, 'PIN code checked', {
        pincode: rawPin,
        serviceable: Boolean(prefixMatch.serviceable),
        etaDays: prefixMatch.etaDays || 4,
        etaText: prefixMatch.etaText || settings.defaultEtaText || '3-5 business days',
        zoneLabel: prefixMatch.label,
      });
      return;
    }

    // 3. Pan-India default fallback
    sendSuccess(res, 200, 'PIN code checked', {
      pincode: rawPin,
      serviceable: settings.defaultPanIndiaServiceable !== false,
      etaDays: 4,
      etaText: settings.defaultEtaText || '3-5 business days',
      zoneLabel: 'Standard Pan-India Delivery',
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to check PIN code');
  }
}

// ==================== COUPONS ADMIN CRUD & VALIDATION ====================

export async function listAdminCoupons(_req: Request, res: Response): Promise<void> {
  try {
    const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
    sendSuccess(res, 200, 'Coupons retrieved', coupons);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to load coupons');
  }
}

function buildCouponPayload(body: any) {
  return {
    code: String(body.code || '').trim().toUpperCase(),
    discountType: body.discountType || 'percentage',
    discountValue: Number(body.discountValue || 0),
    maxDiscountCap: Number(body.maxDiscountCap || 0),
    minOrderValue: Number(body.minOrderValue || 0),
    freeProductId: String(body.freeProductId || '').trim(),
    freeProductTitle: String(body.freeProductTitle || '').trim(),
    freeProductImage: String(body.freeProductImage || '').trim(),
    buyQty: Number(body.buyQty || 1),
    getQty: Number(body.getQty || 1),
    appliesTo: body.appliesTo || 'all_products',
    applicableProductIds: Array.isArray(body.applicableProductIds) ? body.applicableProductIds : [],
    applicableCategories: Array.isArray(body.applicableCategories) ? body.applicableCategories : [],
    validFrom: body.validFrom ? new Date(body.validFrom) : null,
    validTo: body.validTo ? new Date(body.validTo) : null,
    totalUsageLimit: Number(body.totalUsageLimit || 0),
    perUserUsageLimit: Number(body.perUserUsageLimit || 0),
    userEligibility: body.userEligibility || 'all',
    eligibleUserIds: Array.isArray(body.eligibleUserIds) ? body.eligibleUserIds : [],
    active: body.active !== false,
    campaignActive: body.active !== false,
  };
}

export async function createAdminCoupon(req: Request, res: Response): Promise<void> {
  try {
    const payload = buildCouponPayload(req.body || {});
    if (!payload.code) {
      sendError(res, 400, 'Coupon code is required');
      return;
    }

    const duplicate = await Coupon.findOne({ code: payload.code }).lean();
    if (duplicate) {
      sendError(res, 409, `Coupon code "${payload.code}" already exists`);
      return;
    }

    const created = await Coupon.create(payload);
    sendSuccess(res, 201, 'Coupon created', created);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to create coupon');
  }
}

export async function updateAdminCoupon(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const payload = buildCouponPayload(req.body || {});
    if (!payload.code) {
      sendError(res, 400, 'Coupon code is required');
      return;
    }

    const duplicate = await Coupon.findOne({
      code: payload.code,
      _id: { $ne: mongoose.isValidObjectId(id) ? id : undefined },
    }).lean();
    if (duplicate) {
      sendError(res, 409, `Coupon code "${payload.code}" is already used by another coupon`);
      return;
    }

    const updated = await Coupon.findByIdAndUpdate(id, { $set: payload }, { new: true }).lean();
    if (!updated) {
      sendError(res, 404, 'Coupon not found');
      return;
    }
    sendSuccess(res, 200, 'Coupon updated', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update coupon');
  }
}

export async function toggleAdminCoupon(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const existing = await Coupon.findById(id).lean();
    if (!existing) {
      sendError(res, 404, 'Coupon not found');
      return;
    }
    const nextActive =
      req.body?.active !== undefined ? Boolean(req.body.active) : !Boolean(existing.active);
    const updated = await Coupon.findByIdAndUpdate(
      id,
      { $set: { active: nextActive, campaignActive: nextActive } },
      { new: true }
    ).lean();
    sendSuccess(res, 200, 'Coupon status toggled', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to toggle coupon');
  }
}

export async function deleteAdminCoupon(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await Coupon.findByIdAndDelete(id);
    sendSuccess(res, 200, 'Coupon deleted', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete coupon');
  }
}

export async function validateCouponEndpoint(req: Request, res: Response): Promise<void> {
  try {
    const body = req.body || {};
    const result = await evaluateCoupon({
      code: body.code,
      contextType: body.contextType || 'store',
      items: Array.isArray(body.items) ? body.items : [],
      subtotal: body.subtotal !== undefined ? Number(body.subtotal) : undefined,
      shippingFee: body.shippingFee !== undefined ? Number(body.shippingFee) : undefined,
      userId: body.userId,
      userPhone: body.userPhone,
    });

    if (!result.valid) {
      sendSuccess(res, 200, result.reasonMessage || 'Coupon invalid', result);
      return;
    }

    sendSuccess(res, 200, 'Coupon applied successfully', result);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to validate coupon');
  }
}

function normalizePhoneDigits(phone?: string): string {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

export function filterActiveCouponsForDisplay(
  coupons: any[],
  options: { contextType?: string; userId?: string; userPhone?: string } = {}
): any[] {
  const now = Date.now();
  const contextType = String(options.contextType || '').trim().toLowerCase();
  const userId = String(options.userId || '').trim().toLowerCase();
  const last10Phone = normalizePhoneDigits(options.userPhone);

  return (coupons || []).filter((coupon) => {
    const isActive =
      coupon.active !== undefined ? Boolean(coupon.active) : Boolean(coupon.campaignActive);
    if (!isActive) return false;

    if (coupon.validFrom && new Date(coupon.validFrom).getTime() > now) return false;
    if (coupon.validTo && new Date(coupon.validTo).getTime() < now) return false;

    const totalLimit = Number(coupon.totalUsageLimit || 0);
    const usedCount = Number(coupon.usedCount || 0);
    if (totalLimit > 0 && usedCount >= totalLimit) return false;

    if (coupon.userEligibility === 'specific_users') {
      const allowed = (coupon.eligibleUserIds || []).map((u: string) =>
        String(u).trim().toLowerCase()
      );
      const matchesUser =
        (userId && userId !== 'default_user' && allowed.includes(userId)) ||
        (last10Phone && allowed.some((entry: string) => normalizePhoneDigits(entry) === last10Phone));
      if (!matchesUser) return false;
    }

    const appliesTo = String(coupon.appliesTo || 'all_products');
    if (contextType === 'puja') return appliesTo === 'pujas';
    if (contextType === 'chadhava') return appliesTo === 'chadhava';
    if (contextType === 'store') {
      return (
        appliesTo === 'all_products' ||
        appliesTo === 'specific_products' ||
        appliesTo === 'specific_categories'
      );
    }

    return true;
  });
}

export async function listActiveCouponsPublic(req: Request, res: Response): Promise<void> {
  try {
    const now = new Date();
    const rawCoupons = await Coupon.find({
      active: { $ne: false },
      $or: [{ validTo: null }, { validTo: { $gte: now } }],
    })
      .sort({ createdAt: -1 })
      .lean();

    const filtered = filterActiveCouponsForDisplay(rawCoupons, {
      contextType: req.query.contextType ? String(req.query.contextType) : undefined,
      userId: req.query.userId ? String(req.query.userId) : undefined,
      userPhone: req.query.userPhone ? String(req.query.userPhone) : undefined,
    });

    sendSuccess(res, 200, 'Active coupons retrieved', filtered);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch active coupons');
  }
}

export async function getRevisionSeedStatusEndpoint(_req: Request, res: Response): Promise<void> {
  try {
    const status = await getRevisionSeedStatus();
    sendSuccess(res, 200, 'Revision seed status retrieved', status);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch seed status');
  }
}

export async function runRevisionSeedOnceEndpoint(_req: Request, res: Response): Promise<void> {
  try {
    const result = await seedRevisionSpecOnce();
    if (result.skipped) {
      sendError(res, 503, result.reason || 'Database unavailable for seeding');
      return;
    }
    const msg = result.alreadySeeded
      ? 'Revision demo data was already seeded previously (skipped to preserve existing data).'
      : 'Revision demo data seeded cleanly in MongoDB.';
    sendSuccess(res, 200, msg, result);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to seed revision demo data');
  }
}

