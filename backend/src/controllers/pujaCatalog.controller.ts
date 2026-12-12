import { Request, Response } from 'express';
import mongoose from 'mongoose';
import {
  PujaModuleType,
  PujaCategory,
  PujaPackage,
  PujaAddOn,
  PujaAddOnGroup,
  PujaModuleSettings,
  getDefaultModuleSettings,
} from '../models/pujaCatalog.model';
import { PujaConfig } from '../models/pujaConfig.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

function resolveModuleType(req: Request, forced?: PujaModuleType): PujaModuleType {
  if (forced) return forced;
  const raw = String(req.query.moduleType || req.body?.moduleType || 'puja').toLowerCase();
  return raw === 'chadhava' ? 'chadhava' : 'puja';
}

function moduleFilter(moduleType: PujaModuleType): Record<string, any> {
  if (moduleType === 'puja') {
    return { $or: [{ moduleType: 'puja' }, { moduleType: /^puja$/i }, { moduleType: { $exists: false } }] };
  }
  return { moduleType: /^chadhava$/i };
}

function resolveChadhavaDirectPricing(source: any, legacyPkg?: any) {
  const hasExplicitPricing =
    Number(source?.oneTimePrice || 0) > 0 ||
    (Boolean(source?.subscriptionEnabled) && Number(source?.subscriptionPrice || 0) > 0);

  const oneTimeEnabled = hasExplicitPricing
    ? source?.oneTimeEnabled !== false
    : legacyPkg
    ? legacyPkg.oneTimeEnabled !== false
    : source?.oneTimeEnabled !== false;

  const oneTimePrice = hasExplicitPricing
    ? Number(source?.oneTimePrice ?? source?.startsFrom ?? 0)
    : Number(legacyPkg?.oneTimePrice ?? legacyPkg?.price ?? source?.startsFrom ?? 0);

  const subscriptionEnabled = hasExplicitPricing
    ? Boolean(source?.subscriptionEnabled)
    : Boolean(legacyPkg?.subscriptionEnabled);

  const subscriptionPrice = hasExplicitPricing
    ? Number(source?.subscriptionPrice || 0)
    : Number(legacyPkg?.subscriptionPrice || 0);

  const billingCycle = source?.billingCycle || legacyPkg?.billingCycle || 'Monthly';
  const subscriptionBadge = String(
    source?.subscriptionBadge || legacyPkg?.subscriptionBadge || legacyPkg?.packageBadge || ''
  ).trim();

  const candidates: number[] = [];
  if (subscriptionEnabled && subscriptionPrice > 0) candidates.push(subscriptionPrice);
  if (oneTimeEnabled && oneTimePrice >= 0) candidates.push(oneTimePrice);
  const startsFrom =
    candidates.length > 0 ? Math.min(...candidates) : Number(source?.startsFrom || 0);

  return {
    oneTimeEnabled,
    oneTimePrice,
    subscriptionEnabled,
    subscriptionPrice,
    billingCycle,
    subscriptionBadge,
    startsFrom,
  };
}

function sanitizePackageOverrides(
  rawOverrides: any,
  allowedPackageIds?: string[]
): Array<{ packageId: string; priceOverride: number }> {
  if (!Array.isArray(rawOverrides)) return [];
  const allowedSet = allowedPackageIds ? new Set(allowedPackageIds.map(String)) : null;
  const seen = new Set<string>();
  const cleaned: Array<{ packageId: string; priceOverride: number }> = [];
  for (const entry of rawOverrides) {
    if (!entry) continue;
    const pkgId = String(entry.packageId || entry._id || entry.id || '').trim();
    if (!pkgId || seen.has(pkgId)) continue;
    if (allowedSet && !allowedSet.has(pkgId)) continue;
    const rawVal = entry.priceOverride;
    if (rawVal === undefined || rawVal === null || rawVal === '') continue;
    const price = Number(rawVal);
    if (!Number.isFinite(price) || price < 0) continue;
    seen.add(pkgId);
    cleaned.push({ packageId: pkgId, priceOverride: price });
  }
  return cleaned;
}

function applyPackageOverridesToDocs(
  packages: any[],
  rawOverrides?: any[]
): any[] {
  const overrideMap = new Map<string, number>();
  sanitizePackageOverrides(rawOverrides).forEach((o) => {
    overrideMap.set(o.packageId, o.priceOverride);
  });
  return packages.map((pkg: any) => {
    const id = String(pkg._id || pkg.id);
    const override = overrideMap.get(id);
    if (override === undefined) {
      return pkg;
    }
    return {
      ...pkg,
      basePrice: Number(pkg.price ?? pkg.oneTimePrice ?? 0),
      price: override,
      oneTimePrice: override,
      priceOverride: override,
    };
  });
}

function computeMinPackagePrice(
  packages: any[],
  moduleType: PujaModuleType,
  fallbackPrice = 0
): number {
  if (!Array.isArray(packages) || packages.length === 0) {
    return Number(fallbackPrice || 0);
  }
  const prices = packages
    .filter((p: any) => p && p.active !== false)
    .map((p: any) => {
      if (moduleType === 'chadhava') {
        const candidates: number[] = [];
        if (p.subscriptionEnabled && Number(p.subscriptionPrice) > 0) {
          candidates.push(Number(p.subscriptionPrice));
        }
        if (p.oneTimeEnabled !== false && Number(p.oneTimePrice) > 0) {
          candidates.push(Number(p.oneTimePrice));
        }
        if (candidates.length > 0) return Math.min(...candidates);
      }
      return Number(p.price ?? p.oneTimePrice ?? 0);
    })
    .filter((n: number) => Number.isFinite(n) && n >= 0);

  return prices.length > 0 ? Math.min(...prices) : Number(fallbackPrice || 0);
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `cat-${Date.now()}`;
}

function stripHtmlText(html?: string): string {
  if (!html) return '';
  return String(html)
    .replace(/<[^>]*>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function isBookingDeadlinePassed(deadline?: string): boolean {
  if (!deadline || !String(deadline).trim()) return false;
  const parsed = new Date(deadline);
  if (Number.isNaN(parsed.getTime())) return false;
  return parsed.getTime() <= Date.now();
}

export function calculateAddOnGroupPricing(
  group: { comboDiscountEnabled?: boolean; discountType?: string; discountValue?: number },
  addOns: Array<{ price?: number }>
) {
  const regularTotal = addOns.reduce((sum, a) => sum + Math.max(0, Number(a?.price || 0)), 0);
  if (!group?.comboDiscountEnabled || addOns.length === 0) {
    return {
      comboDiscountActive: false,
      regularTotal,
      comboPrice: regularTotal,
      discountAmount: 0,
      savingsPercent: 0,
    };
  }
  const dType = group.discountType || 'combo_price';
  const rawVal = Number(group.discountValue ?? 0);
  const val = Number.isFinite(rawVal) ? Math.max(0, rawVal) : 0;
  let comboPrice = regularTotal;
  if (dType === 'percentage') {
    const pct = Math.min(100, val);
    const disc = Math.round((regularTotal * pct) / 100);
    comboPrice = Math.max(0, regularTotal - disc);
  } else if (dType === 'flat') {
    comboPrice = Math.max(0, regularTotal - val);
  } else {
    comboPrice = val < regularTotal ? val : regularTotal;
  }
  const discountAmount = Math.max(0, regularTotal - comboPrice);
  const savingsPercent =
    regularTotal > 0 && discountAmount > 0 ? Math.round((discountAmount / regularTotal) * 100) : 0;
  return {
    comboDiscountActive: discountAmount > 0,
    regularTotal,
    comboPrice,
    discountAmount,
    savingsPercent,
  };
}

export function extractObjectIds(arr: any): string[] {
  if (!Array.isArray(arr)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of arr) {
    if (!item) continue;
    let idStr = '';
    if (typeof item === 'string') {
      idStr = item.trim();
    } else if (item instanceof mongoose.Types.ObjectId || item?._bsontype === 'ObjectId') {
      idStr = String(item);
    } else {
      const raw = item._id || item.id;
      idStr = raw ? String(raw) : '';
    }
    if (idStr && mongoose.isValidObjectId(idStr) && !seen.has(idStr)) {
      seen.add(idStr);
      result.push(idStr);
    }
  }
  return result;
}

export function classifyPackageTier(
  nameOrId?: string,
  devoteeCount?: number
): 'single' | 'couple' | 'family' | null {
  const text = String(nameOrId || '').toLowerCase();
  if (/(family|samuhik|parivar|joint family)/.test(text)) return 'family';
  if (/(couple|spouse|partner|dampati)/.test(text)) return 'couple';
  if (/(single|individual|solo|ekal)/.test(text)) return 'single';
  if (typeof devoteeCount === 'number' && !Number.isNaN(devoteeCount)) {
    if (devoteeCount >= 3) return 'family';
    if (devoteeCount === 2) return 'couple';
    if (devoteeCount === 1) return 'single';
  }
  return null;
}

export async function getOrSeedModuleSettings(moduleType: PujaModuleType) {
  let settings: any = await PujaModuleSettings.findOne({ moduleType }).lean();
  const defaults = getDefaultModuleSettings(moduleType);
  if (!settings) {
    try {
      settings = await PujaModuleSettings.create(defaults);
      settings = settings.toObject ? settings.toObject() : settings;
    } catch {
      settings = defaults;
    }
  } else {
    // One-time migration for existing records created before listPage text/helpModal fields existed
    const lp = settings.listPage || {};
    const patch: Record<string, any> = {};
    if (lp.pageTitle === undefined) patch['listPage.pageTitle'] = defaults.listPage.pageTitle;
    if (lp.pageSubtitle === undefined) patch['listPage.pageSubtitle'] = defaults.listPage.pageSubtitle;
    if (lp.bannerTitle === undefined) patch['listPage.bannerTitle'] = defaults.listPage.bannerTitle;
    if (lp.bannerSubtitle === undefined) patch['listPage.bannerSubtitle'] = defaults.listPage.bannerSubtitle;
    if (!lp.helpModal || (lp.helpModal.title === undefined && lp.helpModal.description === undefined)) {
      patch['listPage.helpModal'] = defaults.listPage.helpModal;
    }
    if (Object.keys(patch).length > 0) {
      try {
        const updated = await PujaModuleSettings.findOneAndUpdate(
          { moduleType },
          { $set: patch },
          { new: true }
        ).lean();
        if (updated) settings = updated;
      } catch {
        settings = {
          ...settings,
          listPage: {
            ...defaults.listPage,
            ...lp,
          },
        };
      }
    }
  }
  return settings;
}

/**
 * Hydrate an array of PujaConfig docs with resolved Category, Packages, Add-On Groups, and Single Add-Ons.
 */
export async function hydratePujaDocuments(docs: any[], moduleType: PujaModuleType) {
  const [categories, packages, addOns, addOnGroups] = await Promise.all([
    PujaCategory.find(moduleFilter(moduleType)).sort({ sortOrder: 1, name: 1 }).lean(),
    PujaPackage.find(moduleFilter(moduleType)).sort({ sortOrder: 1, price: 1 }).lean(),
    PujaAddOn.find(moduleFilter(moduleType)).sort({ createdAt: -1 }).lean(),
    PujaAddOnGroup.find(moduleFilter(moduleType)).sort({ createdAt: -1 }).lean(),
  ]);

  const catMap = new Map(categories.map((c: any) => [String(c._id), c]));
  const pkgMap = new Map(packages.map((p: any) => [String(p._id), p]));
  const addOnMap = new Map(addOns.map((a: any) => [String(a._id), a]));
  const groupMap = new Map(addOnGroups.map((g: any) => [String(g._id), g]));

  return docs.map((doc) => {
    const imagesList: string[] = Array.isArray(doc.images) && doc.images.length > 0
      ? doc.images.filter(Boolean)
      : doc.cover
      ? [doc.cover]
      : [];

    const resolvedCategory = doc.categoryId ? catMap.get(String(doc.categoryId)) : null;
    const categoryName = resolvedCategory?.name || doc.category || '';

    const pkgIds = extractObjectIds(doc.packageIds);
    const orderedPackages = pkgIds
      .map((id) => pkgMap.get(id))
      .filter((p: any) => p && p.active !== false);
    const resolvedPackages = applyPackageOverridesToDocs(
      orderedPackages,
      doc.packageOverrides
    );

    // Fallback to legacy priceTiers if no modular packages attached yet
    const displayPackages =
      resolvedPackages.length > 0
        ? resolvedPackages
        : (doc.priceTiers || [])
            .filter((t: any) => t.enabled !== false)
            .map((t: any) => {
              const tierKind = classifyPackageTier(`${t.id || ''} ${t.name || ''}`);
              return {
                _id: t.id,
                id: t.id,
                packageName: t.name,
                price: Number(t.offerPrice || t.basePrice || 0),
                oneTimeEnabled: true,
                oneTimePrice: Number(t.offerPrice || t.basePrice || 0),
                subscriptionEnabled: false,
                subscriptionPrice: 0,
                billingCycle: 'Monthly',
                image: '',
                packageDescription: '',
                devoteeCount: tierKind === 'couple' ? 2 : tierKind === 'family' ? 4 : 1,
                packageBadge: '',
              };
            });

    const attachedGroupIds = extractObjectIds(doc.addOnGroupIds);
    const resolvedGroups = attachedGroupIds
      .map((gid) => groupMap.get(gid))
      .filter((g: any) => g && g.active !== false)
      .map((g: any) => {
        const groupAddOns = extractObjectIds(g.addOnIds)
          .map((aid) => addOnMap.get(aid))
          .filter((a: any) => a && a.active !== false);
        const pricing = calculateAddOnGroupPricing(g, groupAddOns);
        return {
          _id: String(g._id),
          groupName: g.groupName,
          badge: String(g.badge || '').trim(),
          comboDiscountEnabled: pricing.comboDiscountActive,
          discountType: g.discountType || 'combo_price',
          discountValue: Number(g.discountValue || 0),
          regularTotal: pricing.regularTotal,
          comboPrice: pricing.comboPrice,
          comboDiscountAmount: pricing.discountAmount,
          comboSavingsPercent: pricing.savingsPercent,
          addOns: groupAddOns,
        };
      });

    const attachedSingleIds = extractObjectIds(doc.addOnIds);
    const resolvedSingleAddOns = attachedSingleIds
      .map((aid) => addOnMap.get(aid))
      .filter((a: any) => a && a.active !== false);

    // Deduplicate flat addOns list for booking summary, preserving legacy addOns if modular ones are empty
    const combinedAddOnsMap = new Map<string, any>();
    resolvedGroups.forEach((g) => {
      g.addOns.forEach((a: any) => combinedAddOnsMap.set(String(a._id), a));
    });
    resolvedSingleAddOns.forEach((a: any) => combinedAddOnsMap.set(String(a._id), a));

    let flatAddOns = Array.from(combinedAddOnsMap.values());
    if (flatAddOns.length === 0 && Array.isArray(doc.addOns) && doc.addOns.length > 0) {
      flatAddOns = doc.addOns
        .filter((a: any) => a.active !== false)
        .map((a: any) => ({
          _id: a.id,
          id: a.id,
          name: a.name,
          description: a.detail || '',
          price: Number(a.price || 0),
          image: '',
          badge: '',
        }));
    }

    const deadlinePassed = isBookingDeadlinePassed(doc.bookingDeadline);
    const featured = Boolean(doc.featuredOnHome || doc.publishing?.showInFeatured || doc.visibility === 'Featured');

    if (moduleType === 'chadhava') {
      const chadhavaPricing = resolveChadhavaDirectPricing(doc, resolvedPackages[0]);
      return {
        ...doc,
        moduleType: 'chadhava',
        images: imagesList,
        cover: imagesList[0] || doc.cover || '',
        category: categoryName,
        categoryId: doc.categoryId ? String(doc.categoryId) : undefined,
        shortDescription: doc.shortDescription ?? doc.subtitle ?? '',
        description: doc.description || doc.subtitle || '',
        packageIds: [],
        addOnGroupIds: [],
        addOnIds: [],
        featuredOnHome: featured,
        startsFrom: chadhavaPricing.startsFrom,
        oneTimeEnabled: chadhavaPricing.oneTimeEnabled,
        oneTimePrice: chadhavaPricing.oneTimePrice,
        subscriptionEnabled: chadhavaPricing.subscriptionEnabled,
        subscriptionPrice: chadhavaPricing.subscriptionPrice,
        billingCycle: chadhavaPricing.billingCycle,
        subscriptionBadge: chadhavaPricing.subscriptionBadge,
        packages: [],
        addOnGroups: [],
        singleAddOns: [],
        resolvedAddOns: [],
        isBookingClosed: deadlinePassed || doc.publishing?.acceptBookings === false,
      };
    }

    const minPkgPrice = computeMinPackagePrice(displayPackages, moduleType, Number(doc.startsFrom || 0));

    return {
      ...doc,
      moduleType: doc.moduleType || 'puja',
      images: imagesList,
      cover: imagesList[0] || doc.cover || '',
      category: categoryName,
      categoryId: doc.categoryId ? String(doc.categoryId) : undefined,
      shortDescription: doc.shortDescription ?? doc.subtitle ?? '',
      description: doc.description || doc.subtitle || '',
      packageIds: pkgIds,
      addOnGroupIds: attachedGroupIds,
      addOnIds: attachedSingleIds,
      featuredOnHome: featured,
      startsFrom: minPkgPrice,
      packages: displayPackages,
      addOnGroups: resolvedGroups,
      singleAddOns: resolvedSingleAddOns,
      resolvedAddOns: flatAddOns,
      isBookingClosed: deadlinePassed || doc.publishing?.acceptBookings === false,
    };
  });
}

// ==================== CATEGORIES ====================

export async function listCategories(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolveModuleType(req);
    const categories = await PujaCategory.find(moduleFilter(moduleType))
      .sort({ sortOrder: 1, name: 1 })
      .lean();
    sendSuccess(res, 200, 'Categories retrieved', categories);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to load categories');
  }
}

export async function createCategory(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolveModuleType(req);
    const name = String(req.body?.name || '').trim();
    if (!name) {
      sendError(res, 400, 'Category name is required');
      return;
    }
    const slug = slugify(name);
    const existing = await PujaCategory.findOne({ moduleType, slug }).lean();
    if (existing) {
      sendSuccess(res, 200, 'Category already exists', existing);
      return;
    }
    const created = await PujaCategory.create({
      moduleType,
      name,
      slug,
      sortOrder: Number(req.body?.sortOrder || 0),
      active: req.body?.active !== false,
    });
    sendSuccess(res, 201, 'Category created', created);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to create category');
  }
}

export async function updateCategory(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const name = String(req.body?.name || '').trim();
    if (!name) {
      sendError(res, 400, 'Category name is required');
      return;
    }
    const updated = await PujaCategory.findByIdAndUpdate(
      id,
      {
        $set: {
          name,
          slug: slugify(name),
          sortOrder: Number(req.body?.sortOrder ?? 0),
          active: req.body?.active !== false,
        },
      },
      { new: true }
    ).lean();
    if (!updated) {
      sendError(res, 404, 'Category not found');
      return;
    }
    sendSuccess(res, 200, 'Category updated', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update category');
  }
}

export async function deleteCategory(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await PujaCategory.findByIdAndDelete(id);
    sendSuccess(res, 200, 'Category deleted', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete category');
  }
}

// ==================== PACKAGES ====================

export async function listPackages(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolveModuleType(req);
    const packages = await PujaPackage.find(moduleFilter(moduleType))
      .sort({ sortOrder: 1, createdAt: -1 })
      .lean();
    sendSuccess(res, 200, 'Packages retrieved', packages);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to load packages');
  }
}

function validatePackageBody(body: any, moduleType: PujaModuleType): string | null {
  if (!String(body.packageName || '').trim()) return 'Package Name is required';
  if (!String(body.image || '').trim()) return 'Package Image is required';
  if (!stripHtmlText(body.packageDescription)) return 'Package Description is required';
  if (!Number(body.devoteeCount) || Number(body.devoteeCount) < 1) {
    return 'No. of Devotees must be at least 1';
  }
  if (moduleType === 'chadhava') {
    const oneTimeOn = body.oneTimeEnabled !== false;
    const subOn = Boolean(body.subscriptionEnabled);
    if (!oneTimeOn && !subOn) {
      return 'Enable at least One-time purchase or Subscription for a Chadhava package';
    }
    if (oneTimeOn && (body.oneTimePrice === undefined || Number(body.oneTimePrice) < 0 || body.oneTimePrice === '')) {
      return 'One-time price is required when one-time purchase is enabled';
    }
    if (subOn && (body.subscriptionPrice === undefined || Number(body.subscriptionPrice) <= 0)) {
      return 'Subscription price is required when subscription is enabled';
    }
  } else if (body.price === undefined || body.price === '' || Number(body.price) < 0) {
    return 'Package Price (INR) is required';
  }
  return null;
}

export async function createPackage(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolveModuleType(req);
    const body = req.body || {};
    const err = validatePackageBody(body, moduleType);
    if (err) {
      sendError(res, 400, err);
      return;
    }
    const oneTimeEnabled = body.oneTimeEnabled !== false;
    const oneTimePrice = Number(body.oneTimePrice ?? body.price ?? 0);
    const subscriptionEnabled = Boolean(body.subscriptionEnabled);
    const subscriptionPrice = Number(body.subscriptionPrice ?? 0);
    const effectivePrice =
      moduleType === 'chadhava'
        ? (oneTimeEnabled ? oneTimePrice : subscriptionPrice)
        : Number(body.price);

    const created = await PujaPackage.create({
      moduleType,
      packageName: String(body.packageName).trim(),
      price: effectivePrice,
      image: String(body.image).trim(),
      packageDescription: String(body.packageDescription),
      devoteeCount: Number(body.devoteeCount) || 1,
      packageBadge: String(body.packageBadge || '').trim(),
      oneTimeEnabled,
      oneTimePrice,
      subscriptionEnabled,
      subscriptionPrice,
      billingCycle: body.billingCycle || 'Monthly',
      subscriptionBadge: String(body.subscriptionBadge || '').trim(),
      active: body.active !== false,
      sortOrder: Number(body.sortOrder || 0),
    });
    sendSuccess(res, 201, 'Package created', created);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to create package');
  }
}

export async function updatePackage(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const body = req.body || {};
    const existing = await PujaPackage.findById(id).lean();
    if (!existing) {
      sendError(res, 404, 'Package not found');
      return;
    }
    const moduleType = (existing.moduleType || resolveModuleType(req)) as PujaModuleType;
    const merged = { ...existing, ...body };
    const err = validatePackageBody(merged, moduleType);
    if (err) {
      sendError(res, 400, err);
      return;
    }

    const oneTimeEnabled = merged.oneTimeEnabled !== false;
    const oneTimePrice = Number(merged.oneTimePrice ?? merged.price ?? 0);
    const subscriptionEnabled = Boolean(merged.subscriptionEnabled);
    const subscriptionPrice = Number(merged.subscriptionPrice ?? 0);
    const effectivePrice =
      moduleType === 'chadhava'
        ? (oneTimeEnabled ? oneTimePrice : subscriptionPrice)
        : Number(merged.price);

    const updated = await PujaPackage.findByIdAndUpdate(
      id,
      {
        $set: {
          packageName: String(merged.packageName).trim(),
          price: effectivePrice,
          image: String(merged.image).trim(),
          packageDescription: String(merged.packageDescription),
          devoteeCount: Number(merged.devoteeCount) || 1,
          packageBadge: String(merged.packageBadge || '').trim(),
          oneTimeEnabled,
          oneTimePrice,
          subscriptionEnabled,
          subscriptionPrice,
          billingCycle: merged.billingCycle || 'Monthly',
          subscriptionBadge: String(merged.subscriptionBadge || '').trim(),
          active: merged.active !== false,
          sortOrder: Number(merged.sortOrder || 0),
        },
      },
      { new: true }
    ).lean();
    sendSuccess(res, 200, 'Package updated', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update package');
  }
}

export async function deletePackage(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await PujaPackage.findByIdAndDelete(id);
    sendSuccess(res, 200, 'Package deleted', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete package');
  }
}

// ==================== ADD-ONS & ADD-ON GROUPS ====================

export async function listAddOns(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolveModuleType(req);
    const [addOns, groups] = await Promise.all([
      PujaAddOn.find(moduleFilter(moduleType)).sort({ createdAt: -1 }).lean(),
      PujaAddOnGroup.find(moduleFilter(moduleType)).sort({ createdAt: -1 }).lean(),
    ]);
    sendSuccess(res, 200, 'Add-ons retrieved', { addOns, groups });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to load add-ons');
  }
}

export async function createAddOn(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolveModuleType(req);
    const body = req.body || {};
    if (!String(body.name || '').trim()) {
      sendError(res, 400, 'Add-on Name is required');
      return;
    }
    if (!String(body.image || '').trim()) {
      sendError(res, 400, 'Add-on Image is required');
      return;
    }
    if (body.price === undefined || body.price === '' || Number(body.price) < 0) {
      sendError(res, 400, 'Add-on Price is required');
      return;
    }
    const created = await PujaAddOn.create({
      moduleType,
      name: String(body.name).trim(),
      image: String(body.image).trim(),
      description: String(body.description || '').trim(),
      price: Number(body.price),
      badge: String(body.badge || '').trim(),
      active: body.active !== false,
    });
    sendSuccess(res, 201, 'Add-on created', created);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to create add-on');
  }
}

export async function updateAddOn(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const body = req.body || {};
    if (!String(body.name || '').trim() || !String(body.image || '').trim() || body.price === undefined) {
      sendError(res, 400, 'Name, Image, and Price are required');
      return;
    }
    const updated = await PujaAddOn.findByIdAndUpdate(
      id,
      {
        $set: {
          name: String(body.name).trim(),
          image: String(body.image).trim(),
          description: String(body.description || '').trim(),
          price: Number(body.price),
          badge: String(body.badge || '').trim(),
          active: body.active !== false,
        },
      },
      { new: true }
    ).lean();
    if (!updated) {
      sendError(res, 404, 'Add-on not found');
      return;
    }
    sendSuccess(res, 200, 'Add-on updated', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update add-on');
  }
}

export async function deleteAddOn(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await PujaAddOn.findByIdAndDelete(id);
    await PujaAddOnGroup.updateMany({}, { $pull: { addOnIds: id } });
    sendSuccess(res, 200, 'Add-on deleted', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete add-on');
  }
}

export async function createAddOnGroup(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolveModuleType(req);
    const body = req.body || {};
    if (!String(body.groupName || '').trim()) {
      sendError(res, 400, 'Group Name is required');
      return;
    }
    const addOnIds = extractObjectIds(body.addOnIds);
    const comboDiscountEnabled = Boolean(body.comboDiscountEnabled);
    const discountType =
      body.discountType === 'percentage' || body.discountType === 'flat'
        ? body.discountType
        : 'combo_price';
    const discountValue = Number(body.discountValue ?? 0);

    if (comboDiscountEnabled) {
      if (!Number.isFinite(discountValue) || discountValue < 0) {
        sendError(res, 400, 'Enter a valid combo discount value');
        return;
      }
      if (discountType === 'percentage' && discountValue > 100) {
        sendError(res, 400, 'Combo percentage discount cannot exceed 100%');
        return;
      }
      if (addOnIds.length > 0 && discountType === 'combo_price') {
        const includedAddOns = await PujaAddOn.find({ _id: { $in: addOnIds } }).lean();
        const regularSum = includedAddOns.reduce((s: number, a: any) => s + Number(a.price || 0), 0);
        if (regularSum > 0 && discountValue >= regularSum) {
          sendError(res, 400, `Special combo price must be less than combined total (₹${regularSum})`);
          return;
        }
      }
    }

    const created = await PujaAddOnGroup.create({
      moduleType,
      groupName: String(body.groupName).trim(),
      addOnIds,
      comboDiscountEnabled,
      discountType,
      discountValue: comboDiscountEnabled ? discountValue : 0,
      badge: String(body.badge || '').trim(),
      active: body.active !== false,
    });
    sendSuccess(res, 201, 'Add-On Group created', created);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to create Add-On Group');
  }
}

export async function updateAddOnGroup(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const body = req.body || {};
    if (!String(body.groupName || '').trim()) {
      sendError(res, 400, 'Group Name is required');
      return;
    }
    const addOnIds = extractObjectIds(body.addOnIds);
    const comboDiscountEnabled = Boolean(body.comboDiscountEnabled);
    const discountType =
      body.discountType === 'percentage' || body.discountType === 'flat'
        ? body.discountType
        : 'combo_price';
    const discountValue = Number(body.discountValue ?? 0);

    if (comboDiscountEnabled) {
      if (!Number.isFinite(discountValue) || discountValue < 0) {
        sendError(res, 400, 'Enter a valid combo discount value');
        return;
      }
      if (discountType === 'percentage' && discountValue > 100) {
        sendError(res, 400, 'Combo percentage discount cannot exceed 100%');
        return;
      }
      if (addOnIds.length > 0 && discountType === 'combo_price') {
        const includedAddOns = await PujaAddOn.find({ _id: { $in: addOnIds } }).lean();
        const regularSum = includedAddOns.reduce((s: number, a: any) => s + Number(a.price || 0), 0);
        if (regularSum > 0 && discountValue >= regularSum) {
          sendError(res, 400, `Special combo price must be less than combined total (₹${regularSum})`);
          return;
        }
      }
    }

    const updated = await PujaAddOnGroup.findByIdAndUpdate(
      id,
      {
        $set: {
          groupName: String(body.groupName).trim(),
          addOnIds,
          comboDiscountEnabled,
          discountType,
          discountValue: comboDiscountEnabled ? discountValue : 0,
          badge: String(body.badge || '').trim(),
          active: body.active !== false,
        },
      },
      { new: true }
    ).lean();
    if (!updated) {
      sendError(res, 404, 'Add-On Group not found');
      return;
    }
    sendSuccess(res, 200, 'Add-On Group updated', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update Add-On Group');
  }
}

export async function deleteAddOnGroup(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    await PujaAddOnGroup.findByIdAndDelete(id);
    sendSuccess(res, 200, 'Add-On Group deleted', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete Add-On Group');
  }
}

// ==================== MODULE SETTINGS (GLOBAL CONTENT) ====================

export async function getModuleSettings(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolveModuleType(req);
    const settings = await getOrSeedModuleSettings(moduleType);
    sendSuccess(res, 200, 'Settings retrieved', settings);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch settings');
  }
}

export async function updateModuleSettings(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolveModuleType(req);
    const body = req.body || {};
    const rawHelp = body.listPage?.helpModal || {};
    const updated = await PujaModuleSettings.findOneAndUpdate(
      { moduleType },
      {
        $set: {
          moduleType,
          defaultSupportWhatsApp: String(body.defaultSupportWhatsApp ?? '').trim(),
          listPage: {
            pageTitle: String(body.listPage?.pageTitle ?? '').trim(),
            pageSubtitle: String(body.listPage?.pageSubtitle ?? '').trim(),
            bannerUrl: String(body.listPage?.bannerUrl ?? '').trim(),
            bannerTitle: String(body.listPage?.bannerTitle ?? '').trim(),
            bannerSubtitle: String(body.listPage?.bannerSubtitle ?? '').trim(),
            steps: Array.isArray(body.listPage?.steps) ? body.listPage.steps : [],
            showBookForSection: body.listPage?.showBookForSection !== false,
            helpModal: {
              title: String(rawHelp.title ?? '').trim(),
              kicker: String(rawHelp.kicker ?? '').trim(),
              subtitle: String(rawHelp.subtitle ?? '').trim(),
              description: String(rawHelp.description ?? '').trim(),
              points: Array.isArray(rawHelp.points) ? rawHelp.points : [],
            },
          },
          detailsPage: {
            promiseSteps: Array.isArray(body.detailsPage?.promiseSteps) ? body.detailsPage.promiseSteps : [],
            pastVideos: Array.isArray(body.detailsPage?.pastVideos) ? body.detailsPage.pastVideos : [],
            testimonials: Array.isArray(body.detailsPage?.testimonials) ? body.detailsPage.testimonials : [],
            faqs: Array.isArray(body.detailsPage?.faqs) ? body.detailsPage.faqs : [],
          },
        },
      },
      { upsert: true, new: true }
    ).lean();
    sendSuccess(res, 200, 'Settings updated', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update settings');
  }
}

// ==================== PUJA / CHADHAVA ITEMS CRUD ====================

function validateModuleItemBody(body: any, moduleType: PujaModuleType): string | null {
  if (!String(body.title || '').trim()) return 'Title is required';
  const images = Array.isArray(body.images) ? body.images.filter(Boolean) : [];
  if (images.length < 1 && !String(body.cover || '').trim()) {
    return 'At least 1 image is required';
  }
  if (!String(body.category || '').trim() && !String(body.categoryId || '').trim()) {
    return 'Category is required';
  }
  if (!stripHtmlText(body.description || body.subtitle)) {
    return 'Description is required';
  }
  if (!String(body.supportWhatsApp || '').trim()) {
    return 'Customer Support WhatsApp is required';
  }
  if (moduleType === 'chadhava') {
    const oneTimeEnabled = body.oneTimeEnabled !== false;
    const subEnabled = Boolean(body.subscriptionEnabled);
    if (!oneTimeEnabled && !subEnabled) {
      return 'Enable One-time purchase or Subscription';
    }
    if (
      oneTimeEnabled &&
      (body.oneTimePrice === undefined ||
        body.oneTimePrice === '' ||
        Number.isNaN(Number(body.oneTimePrice)) ||
        Number(body.oneTimePrice) < 0)
    ) {
      return 'One-time price is required when enabled';
    }
    if (subEnabled && (!body.subscriptionPrice || Number(body.subscriptionPrice) <= 0)) {
      return 'Subscription price is required when enabled';
    }
    return null;
  }
  const pkgIds = extractObjectIds(body.packageIds);
  const hasLegacyTiers = Array.isArray(body.priceTiers) && body.priceTiers.length > 0;
  if (pkgIds.length < 1 && !hasLegacyTiers) {
    return 'At least 1 package must be attached';
  }
  return null;
}

async function resolveItemCategory(body: any, moduleType: PujaModuleType) {
  let categoryId = body.categoryId && mongoose.isValidObjectId(body.categoryId) ? body.categoryId : undefined;
  let categoryName = String(body.category || '').trim();

  if (categoryId) {
    const cat = await PujaCategory.findById(categoryId).lean();
    if (cat) categoryName = cat.name;
  } else if (categoryName) {
    const slug = slugify(categoryName);
    let cat = await PujaCategory.findOne({ moduleType, slug }).lean();
    if (!cat) {
      cat = await PujaCategory.create({ moduleType, name: categoryName, slug, active: true });
    }
    categoryId = String(cat._id);
  }
  return { categoryId, categoryName };
}

export async function listAdminItems(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolveModuleType(req);
    const docs = await PujaConfig.find(moduleFilter(moduleType))
      .sort({ updatedAt: -1, createdAt: -1 })
      .lean();
    const hydrated = await hydratePujaDocuments(docs, moduleType);
    sendSuccess(res, 200, 'Items retrieved', hydrated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to list items');
  }
}

export async function getAdminItemById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const isObjId = mongoose.isValidObjectId(id);
    const doc = await PujaConfig.findOne({
      $or: [{ pujaId: id }, ...(isObjId ? [{ _id: id }] : [])],
    }).lean();
    if (!doc) {
      sendError(res, 404, 'Record not found');
      return;
    }
    const moduleType = (doc.moduleType || 'puja') as PujaModuleType;
    const [hydrated] = await hydratePujaDocuments([doc], moduleType);
    sendSuccess(res, 200, 'Record retrieved', hydrated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch item');
  }
}

export async function createAdminItem(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolveModuleType(req);
    const body = req.body || {};
    const err = validateModuleItemBody(body, moduleType);
    if (err) {
      sendError(res, 400, err);
      return;
    }

    const images = Array.isArray(body.images) && body.images.length > 0
      ? body.images.filter(Boolean)
      : [body.cover].filter(Boolean);
    const { categoryId, categoryName } = await resolveItemCategory(body, moduleType);
    const isChadhava = moduleType === 'chadhava';
    const packageIds = isChadhava ? [] : extractObjectIds(body.packageIds);
    const packageOverrides = isChadhava
      ? []
      : sanitizePackageOverrides(body.packageOverrides, packageIds);
    const attachedPkgsRaw = isChadhava ? [] : await PujaPackage.find({ _id: { $in: packageIds } }).lean();
    const attachedPkgs = applyPackageOverridesToDocs(attachedPkgsRaw, packageOverrides);
    const chadhavaPricing = isChadhava ? resolveChadhavaDirectPricing(body) : null;
    const startsFrom = isChadhava
      ? Number(chadhavaPricing?.startsFrom || 0)
      : computeMinPackagePrice(attachedPkgs, moduleType, Number(body.startsFrom || 499));
    const devoteeTypes = isChadhava
      ? chadhavaPricing?.subscriptionEnabled
        ? 'One-Time • Subscription'
        : 'One-Time Chadhava'
      : attachedPkgs.length > 0
      ? attachedPkgs.map((p: any) => p.packageName).join(' • ')
      : 'Single • Couple • Family';
    const featuredOnHome = Boolean(body.featuredOnHome);
    const listingStatus = body.publishing?.listingStatus || (body.visibility === 'Draft' ? 'Draft' : 'Published');
    const visibility =
      listingStatus.toLowerCase().includes('draft')
        ? 'Draft'
        : featuredOnHome
        ? 'Featured'
        : 'Published';

    const prefix = isChadhava ? 'CHD-' : 'PUJ-';
    const pujaId = body.pujaId || `${prefix}${Math.floor(1000 + Math.random() * 9000)}`;

    const created = await PujaConfig.create({
      moduleType,
      pujaId,
      title: String(body.title).trim(),
      shortDescription: String(body.shortDescription || '').trim(),
      subtitle: String(body.shortDescription || stripHtmlText(body.description).slice(0, 140)),
      category: categoryName,
      categoryId,
      cover: images[0],
      images,
      description: String(body.description),
      inclusions: String(body.inclusions || ''),
      supportWhatsApp: String(body.supportWhatsApp).trim(),
      packageIds,
      packageOverrides,
      startsFrom,
      devoteeTypes,
      ...(isChadhava && chadhavaPricing
        ? {
            oneTimeEnabled: chadhavaPricing.oneTimeEnabled,
            oneTimePrice: chadhavaPricing.oneTimePrice,
            subscriptionEnabled: chadhavaPricing.subscriptionEnabled,
            subscriptionPrice: chadhavaPricing.subscriptionPrice,
            billingCycle: chadhavaPricing.billingCycle,
            subscriptionBadge: chadhavaPricing.subscriptionBadge,
          }
        : {}),
      pujaDate: String(body.pujaDate || '').trim(),
      templeDeity: String(body.templeDeity || '').trim(),
      templeName: String(body.templeName || '').trim(),
      location: String(body.location || '').trim(),
      templeImage: String(body.templeImage || '').trim(),
      aboutTemple: String(body.aboutTemple || ''),
      bookingDeadline: String(body.bookingDeadline || '').trim(),
      benefits: Array.isArray(body.benefits)
        ? body.benefits.map((b: any) => String(b).trim()).filter(Boolean)
        : [],
      featuredOnHome,
      durationMinutes: body.durationMinutes ? Number(body.durationMinutes) : undefined,
      addOnGroupIds: isChadhava ? [] : extractObjectIds(body.addOnGroupIds),
      addOnIds: isChadhava ? [] : extractObjectIds(body.addOnIds),
      visibility,
      publishing: {
        showInFeatured: featuredOnHome,
        acceptBookings: body.publishing?.acceptBookings !== false,
        listingStatus,
      },
    });

    const [hydrated] = await hydratePujaDocuments([created.toObject()], moduleType);
    sendSuccess(res, 201, `${isChadhava ? 'Chadhava' : 'Puja'} created`, hydrated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to create record');
  }
}

export async function updateAdminItem(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const body = req.body || {};
    const isObjId = mongoose.isValidObjectId(id);
    const existing = await PujaConfig.findOne({
      $or: [{ pujaId: id }, ...(isObjId ? [{ _id: id }] : [])],
    }).lean();
    if (!existing) {
      sendError(res, 404, 'Record not found');
      return;
    }

    const moduleType = (existing.moduleType || resolveModuleType(req)) as PujaModuleType;
    const isChadhava = moduleType === 'chadhava';
    const merged = { ...existing, ...body };
    const err = validateModuleItemBody(merged, moduleType);
    if (err) {
      sendError(res, 400, err);
      return;
    }

    const images = Array.isArray(merged.images) && merged.images.length > 0
      ? merged.images.filter(Boolean)
      : [merged.cover].filter(Boolean);
    const { categoryId, categoryName } = await resolveItemCategory(merged, moduleType);
    const packageIds = isChadhava ? [] : extractObjectIds(merged.packageIds);
    const packageOverrides = isChadhava
      ? []
      : sanitizePackageOverrides(
          body.packageOverrides !== undefined ? body.packageOverrides : existing.packageOverrides,
          packageIds
        );
    const attachedPkgsRaw = isChadhava ? [] : await PujaPackage.find({ _id: { $in: packageIds } }).lean();
    const attachedPkgs = applyPackageOverridesToDocs(attachedPkgsRaw, packageOverrides);
    const chadhavaPricing = isChadhava ? resolveChadhavaDirectPricing(merged) : null;
    const startsFrom = isChadhava
      ? Number(chadhavaPricing?.startsFrom || 0)
      : computeMinPackagePrice(attachedPkgs, moduleType, Number(existing.startsFrom || 499));
    const attachedKinds = new Set(
      attachedPkgs.map((p: any) => classifyPackageTier(p.packageName, p.devoteeCount)).filter(Boolean)
    );
    const syncedDevoteeTypes = isChadhava
      ? chadhavaPricing?.subscriptionEnabled
        ? 'One-Time • Subscription'
        : 'One-Time Chadhava'
      : attachedPkgs.length > 0
      ? attachedPkgs.map((p: any) => p.packageName).join(' • ')
      : existing.devoteeTypes;
    const syncedPriceTiers =
      !isChadhava && Array.isArray(existing.priceTiers) && existing.priceTiers.length > 0
        ? existing.priceTiers.map((t: any) => {
            const k = classifyPackageTier(`${t.id || ''} ${t.name || ''}`);
            return k ? { ...t, enabled: attachedKinds.has(k) } : t;
          })
        : existing.priceTiers;
    const featuredOnHome = Boolean(merged.featuredOnHome);
    const listingStatus =
      body.publishing?.listingStatus ||
      (body.visibility === 'Draft' ? 'Draft' : existing.publishing?.listingStatus || 'Published');
    const visibility =
      listingStatus.toLowerCase().includes('draft')
        ? 'Draft'
        : featuredOnHome
        ? 'Featured'
        : 'Published';

    const updated = await PujaConfig.findByIdAndUpdate(
      existing._id,
      {
        $set: {
          title: String(merged.title).trim(),
          shortDescription: String(merged.shortDescription || '').trim(),
          subtitle: String(merged.shortDescription || stripHtmlText(merged.description).slice(0, 140)),
          category: categoryName,
          categoryId,
          cover: images[0],
          images,
          description: String(merged.description),
          inclusions: String(merged.inclusions || ''),
          supportWhatsApp: String(merged.supportWhatsApp).trim(),
          packageIds,
          packageOverrides,
          startsFrom,
          devoteeTypes: syncedDevoteeTypes,
          ...(isChadhava && chadhavaPricing
            ? {
                oneTimeEnabled: chadhavaPricing.oneTimeEnabled,
                oneTimePrice: chadhavaPricing.oneTimePrice,
                subscriptionEnabled: chadhavaPricing.subscriptionEnabled,
                subscriptionPrice: chadhavaPricing.subscriptionPrice,
                billingCycle: chadhavaPricing.billingCycle,
                subscriptionBadge: chadhavaPricing.subscriptionBadge,
              }
            : {}),
          ...(Array.isArray(syncedPriceTiers) ? { priceTiers: syncedPriceTiers } : {}),
          pujaDate: String(merged.pujaDate || '').trim(),
          templeDeity: String(merged.templeDeity || '').trim(),
          templeName: String(merged.templeName || '').trim(),
          location: String(merged.location || '').trim(),
          templeImage: String(merged.templeImage || '').trim(),
          aboutTemple: String(merged.aboutTemple || ''),
          bookingDeadline: String(merged.bookingDeadline || '').trim(),
          benefits: Array.isArray(merged.benefits)
            ? merged.benefits.map((b: any) => String(b).trim()).filter(Boolean)
            : [],
          featuredOnHome,
          durationMinutes: merged.durationMinutes ? Number(merged.durationMinutes) : undefined,
          addOnGroupIds: isChadhava ? [] : extractObjectIds(merged.addOnGroupIds),
          addOnIds: isChadhava ? [] : extractObjectIds(merged.addOnIds),
          visibility,
          publishing: {
            showInFeatured: featuredOnHome,
            acceptBookings: merged.publishing?.acceptBookings !== false,
            listingStatus,
          },
        },
      },
      { new: true }
    ).lean();

    const [hydrated] = await hydratePujaDocuments([updated], moduleType);
    sendSuccess(res, 200, `${moduleType === 'chadhava' ? 'Chadhava' : 'Puja'} updated`, hydrated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to update record');
  }
}

export async function deleteAdminItem(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const isObjId = mongoose.isValidObjectId(id);
    await PujaConfig.findOneAndDelete({
      $or: [{ pujaId: id }, ...(isObjId ? [{ _id: id }] : [])],
    });
    sendSuccess(res, 200, 'Deleted successfully', { id });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to delete item');
  }
}

export async function toggleItemFeatured(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    const isObjId = mongoose.isValidObjectId(id);
    const existing = await PujaConfig.findOne({
      $or: [{ pujaId: id }, ...(isObjId ? [{ _id: id }] : [])],
    }).lean();
    if (!existing) {
      sendError(res, 404, 'Record not found');
      return;
    }
    const nextFeatured =
      req.body?.featuredOnHome !== undefined
        ? Boolean(req.body.featuredOnHome)
        : !(existing.featuredOnHome || existing.publishing?.showInFeatured);
    const updated = await PujaConfig.findByIdAndUpdate(
      existing._id,
      {
        $set: {
          featuredOnHome: nextFeatured,
          visibility: nextFeatured ? 'Featured' : 'Published',
          'publishing.showInFeatured': nextFeatured,
        },
      },
      { new: true }
    ).lean();
    sendSuccess(res, 200, 'Featured flag updated', updated);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to toggle featured');
  }
}

// ==================== PUBLIC META (CATEGORIES + SETTINGS) ====================

export async function getPublicModuleMeta(req: Request, res: Response): Promise<void> {
  try {
    const moduleType = resolveModuleType(req);
    const [categories, settings] = await Promise.all([
      PujaCategory.find({ ...moduleFilter(moduleType), active: true })
        .sort({ sortOrder: 1, name: 1 })
        .lean(),
      getOrSeedModuleSettings(moduleType),
    ]);
    sendSuccess(res, 200, 'Module metadata retrieved', {
      moduleType,
      categories,
      settings,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to load module metadata');
  }
}

