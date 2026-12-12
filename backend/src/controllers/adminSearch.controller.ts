import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Order } from '../models/order.model';
import { PujaBooking } from '../models/pujaBooking.model';
import { Product } from '../models/product.model';
import { PujaConfig } from '../models/pujaConfig.model';
import { PujaCategory, PujaPackage, PujaAddOn } from '../models/pujaCatalog.model';
import { StoreCategory } from '../models/storeCategory.model';
import { Coupon } from '../models/campaign.model';
import { UserProfile } from '../models/userProfile.model';
import { AstrologerAccount } from '../models/astrologerAccount.model';
import { ConsultationSession } from '../models/consultationChat.model';
import { AiChatSession } from '../models/aiChatSession.model';
import { PalmReading } from '../models/palmReading.model';
import { Kundli } from '../models/kundli.model';
import { KundliMatch } from '../models/kundliMatch.model';
import { Cart } from '../models/cart.model';
import { WalletTransaction } from '../models/walletTransaction.model';
import { Banner } from '../models/banner.model';
import { Feedback } from '../models/feedback.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

export type SearchFilterCategory =
  | 'Screen'
  | 'Order'
  | 'Product'
  | 'Puja'
  | 'Devotee'
  | 'Astrologer'
  | 'Offers';

export interface GlobalSearchResultItem {
  id: string;
  rawId?: string;
  filterCategory: SearchFilterCategory;
  displayTag: string;
  title: string;
  subtitle: string;
  badge?: string;
  icon: string;
  targetPath: string;
  focusId?: string;
  focusSubType?: string;
  focusState?: Record<string, any>;
  score: number;
  createdAtMs: number;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeQueryParts(rawQuery: string) {
  const trimmed = String(rawQuery || '').trim();
  const withoutLabelPrefix = trimmed.replace(
    /^(?:id|order|booking|puja|chadhava|sku|user|devotee|astrologer|coupon|tx|txn|cart)\s*[:#]\s*/i,
    ''
  );
  const cleanedFull = withoutLabelPrefix.replace(/^#+/, '').trim();
  const tokens = withoutLabelPrefix
    .split(/\s+/)
    .map((t) => t.replace(/^#+/, '').trim().toLowerCase())
    .filter((t) => t.length > 0);
  const compactQuery = cleanedFull.toLowerCase().replace(/[^a-z0-9]/g, '');
  return { trimmed, cleanedFull, tokens, compactQuery };
}

function scoreMatch(
  idValues: Array<string | number | undefined | null>,
  textValues: Array<string | number | undefined | null>,
  tokens: string[],
  compactQuery: string,
  baseScore = 10
): number {
  if (tokens.length === 0) return baseScore;

  const cleanIds: string[] = [];
  const compactIds: string[] = [];
  for (const val of idValues) {
    const str = String(val ?? '').trim().toLowerCase();
    if (!str) continue;
    cleanIds.push(str);
    cleanIds.push(str.replace(/^#+/, ''));
    const tail6 = str.length >= 6 ? str.slice(-6) : str;
    cleanIds.push(tail6);
    const compact = str.replace(/[^a-z0-9]/g, '');
    if (compact) compactIds.push(compact);
  }

  const textCorpus = textValues
    .map((v) => String(v ?? '').trim().toLowerCase())
    .filter(Boolean)
    .join(' ');
  const compactText = textCorpus.replace(/[^a-z0-9]/g, '');
  const primaryTitle = String(textValues[0] ?? '').trim().toLowerCase();

  let totalScore = 0;
  for (const token of tokens) {
    const compactToken = token.replace(/[^a-z0-9]/g, '');
    let tokenBest = 0;

    for (const cid of cleanIds) {
      if (cid === token) {
        tokenBest = Math.max(tokenBest, 130);
      } else if (cid.startsWith(token) || cid.endsWith(token)) {
        tokenBest = Math.max(tokenBest, 90);
      } else if (cid.includes(token)) {
        tokenBest = Math.max(tokenBest, 70);
      }
    }

    if (tokenBest < 65 && compactToken.length >= 2) {
      for (const cmId of compactIds) {
        if (cmId === compactToken) {
          tokenBest = Math.max(tokenBest, 115);
        } else if (cmId.endsWith(compactToken) || cmId.startsWith(compactToken)) {
          tokenBest = Math.max(tokenBest, 80);
        } else if (cmId.includes(compactToken)) {
          tokenBest = Math.max(tokenBest, 60);
        }
      }
    }

    if (primaryTitle && primaryTitle.startsWith(token)) {
      tokenBest = Math.max(tokenBest, 65);
    } else if (primaryTitle && primaryTitle.includes(token)) {
      tokenBest = Math.max(tokenBest, 45);
    } else if (textCorpus.includes(token)) {
      tokenBest = Math.max(tokenBest, 25);
    } else if (compactToken.length >= 3 && compactText.includes(compactToken)) {
      tokenBest = Math.max(tokenBest, 18);
    }

    if (tokenBest === 0) return 0;
    totalScore += tokenBest;
  }

  if (compactQuery.length >= 4 && compactIds.includes(compactQuery)) {
    totalScore += 40;
  }

  return totalScore;
}

async function fetchMergedDocs(
  model: mongoose.Model<any>,
  selectFields: string,
  regexFields: string[],
  cleanedFull: string,
  tokens: string[],
  recentLimit = 220,
  sortSpec: Record<string, 1 | -1> = { createdAt: -1 }
): Promise<any[]> {
  try {
    const recentPromise = model.find().select(selectFields).sort(sortSpec).limit(recentLimit).lean();

    if (tokens.length === 0 || !cleanedFull) {
      return await recentPromise;
    }

    const searchToken = cleanedFull.split(/\s+/)[0] || tokens[0];
    const safeRx = new RegExp(escapeRegex(searchToken), 'i');
    const orClauses: any[] = regexFields.map((field) => ({ [field]: safeRx }));
    if (mongoose.isValidObjectId(cleanedFull)) {
      orClauses.push({ _id: cleanedFull });
    }

    const directPromise =
      orClauses.length > 0
        ? model.find({ $or: orClauses }).select(selectFields).sort(sortSpec).limit(50).lean()
        : Promise.resolve([]);

    const [recentDocs, directDocs] = await Promise.all([recentPromise, directPromise]);
    const map = new Map<string, any>();
    for (const d of directDocs || []) {
      map.set(String(d._id), d);
    }
    for (const d of recentDocs || []) {
      const k = String(d._id);
      if (!map.has(k)) map.set(k, d);
    }
    return Array.from(map.values());
  } catch {
    return [];
  }
}

export async function globalSearchAdmin(req: Request, res: Response): Promise<void> {
  try {
    if (mongoose.connection.readyState !== 1) {
      sendSuccess(res, 200, 'Database offline', { results: [], total: 0 });
      return;
    }

    const rawQ = String(req.query.q || '').trim();
    const filterCat = String(req.query.category || 'All').trim();
    const limit = Math.min(Math.max(Number(req.query.limit) || 90, 20), 200);
    const { cleanedFull, tokens, compactQuery } = normalizeQueryParts(rawQ);
    const hasQuery = tokens.length > 0;

    const shouldLoad = (cat: SearchFilterCategory) =>
      filterCat === 'All' || filterCat.toLowerCase() === cat.toLowerCase();

    const [
      orders,
      bookings,
      products,
      pujas,
      pujaCategories,
      pujaPackages,
      pujaAddOns,
      storeCategories,
      coupons,
      users,
      astrologers,
      consultations,
      aiChats,
      palmReadings,
      kundlis,
      kundliMatches,
      carts,
      walletTxns,
      banners,
      feedbacks,
    ] = await Promise.all([
      shouldLoad('Order')
        ? fetchMergedDocs(
            Order,
            '_id orderId userId customerName customerPhone customerEmail items totalAmount paymentStatus paymentMethod fulfilmentStatus awbNumber courierPartner couponCode shippingAddress createdAt',
            ['orderId', 'customerName', 'customerPhone', 'customerEmail', 'awbNumber', 'couponCode', 'userId', 'items.title'],
            cleanedFull,
            tokens
          )
        : Promise.resolve([]),
      shouldLoad('Order')
        ? fetchMergedDocs(
            PujaBooking,
            '_id moduleType userId pujaTitle templeLocation selectedPackage selectedPackages devotees contactDetails totalAmount status fulfilmentStatus awbTracking courierPartner createdAt',
            ['pujaTitle', 'templeLocation', 'devotees.name', 'contactDetails.phone', 'contactDetails.email', 'awbTracking', 'userId'],
            cleanedFull,
            tokens
          )
        : Promise.resolve([]),
      shouldLoad('Product')
        ? fetchMergedDocs(
            Product,
            '_id sku title subtitle category storeType brand price inStock stockCount badge variants createdAt',
            ['sku', 'title', 'subtitle', 'category', 'brand', 'variants.label', 'variants.sku'],
            cleanedFull,
            tokens
          )
        : Promise.resolve([]),
      shouldLoad('Puja')
        ? fetchMergedDocs(
            PujaConfig,
            '_id pujaId slug moduleType title category templeName templeDeity location visibility startsFrom createdAt',
            ['pujaId', 'slug', 'title', 'category', 'templeName', 'templeDeity', 'location'],
            cleanedFull,
            tokens
          )
        : Promise.resolve([]),
      shouldLoad('Puja')
        ? fetchMergedDocs(
            PujaCategory,
            '_id moduleType name slug sortOrder active',
            ['name', 'slug'],
            cleanedFull,
            tokens,
            100,
            { sortOrder: 1 }
          )
        : Promise.resolve([]),
      shouldLoad('Puja')
        ? fetchMergedDocs(
            PujaPackage,
            '_id moduleType packageName price oneTimePrice subscriptionPrice packageBadge',
            ['packageName', 'packageBadge'],
            cleanedFull,
            tokens,
            100
          )
        : Promise.resolve([]),
      shouldLoad('Puja')
        ? fetchMergedDocs(
            PujaAddOn,
            '_id moduleType name price badge',
            ['name', 'badge'],
            cleanedFull,
            tokens,
            100
          )
        : Promise.resolve([]),
      shouldLoad('Product')
        ? fetchMergedDocs(
            StoreCategory,
            '_id name slug storeType sortOrder active showInApp',
            ['name', 'slug', 'storeType'],
            cleanedFull,
            tokens,
            100,
            { sortOrder: 1 }
          )
        : Promise.resolve([]),
      shouldLoad('Offers')
        ? fetchMergedDocs(
            Coupon,
            '_id code discountType discountValue appliesTo active validTo',
            ['code', 'discountType', 'appliesTo'],
            cleanedFull,
            tokens,
            120
          )
        : Promise.resolve([]),
      shouldLoad('Devotee')
        ? fetchMergedDocs(
            UserProfile,
            '_id userId fullName mobileNumber countryCode email gotra walletBalance isBlocked isBanned accountStatus createdAt',
            ['userId', 'fullName', 'mobileNumber', 'email', 'gotra'],
            cleanedFull,
            tokens
          )
        : Promise.resolve([]),
      shouldLoad('Astrologer')
        ? fetchMergedDocs(
            AstrologerAccount,
            '_id name displayName phone whatsappNumber email city state primarySpecialization specializations languages status isVerified isBanned createdAt',
            ['name', 'displayName', 'phone', 'whatsappNumber', 'email', 'city', 'primarySpecialization', 'specializations'],
            cleanedFull,
            tokens,
            250
          )
        : Promise.resolve([]),
      shouldLoad('Astrologer')
        ? fetchMergedDocs(
            ConsultationSession,
            '_id consultationId userId userName astrologerId astrologerName channel status topic totalMinutes totalBilled createdAt',
            ['consultationId', 'userName', 'userId', 'astrologerName', 'astrologerId', 'topic', 'channel'],
            cleanedFull,
            tokens
          )
        : Promise.resolve([]),
      shouldLoad('Devotee')
        ? fetchMergedDocs(
            AiChatSession,
            '_id userId userName userPhone astrologerName astrologerSpecialty externalSid isUnlocked totalBilled createdAt',
            ['userName', 'userPhone', 'userId', 'astrologerName', 'astrologerSpecialty', 'externalSid'],
            cleanedFull,
            tokens
          )
        : Promise.resolve([]),
      shouldLoad('Devotee')
        ? fetchMergedDocs(
            PalmReading,
            '_id userId userName userPhone handSide externalPalmId status createdAt',
            ['userName', 'userPhone', 'userId', 'externalPalmId', 'handSide'],
            cleanedFull,
            tokens
          )
        : Promise.resolve([]),
      shouldLoad('Devotee')
        ? fetchMergedDocs(
            Kundli,
            '_id userId userPhone name rashi lagna nakshatra birthPlace createdAt',
            ['name', 'userPhone', 'userId', 'rashi', 'lagna', 'nakshatra', 'birthPlace.city'],
            cleanedFull,
            tokens
          )
        : Promise.resolve([]),
      shouldLoad('Devotee')
        ? fetchMergedDocs(
            KundliMatch,
            '_id userId userName male female totalPoints maxPoints isCompatible createdAt',
            ['userName', 'userId', 'male.name', 'female.name'],
            cleanedFull,
            tokens
          )
        : Promise.resolve([]),
      shouldLoad('Order')
        ? fetchMergedDocs(
            Cart,
            '_id userId customerName customerPhone customerEmail storeMode items totalAmount status convertedToOrder lastActiveAt createdAt',
            ['userId', 'customerName', 'customerPhone', 'customerEmail', 'items.title'],
            cleanedFull,
            tokens,
            150,
            { lastActiveAt: -1 }
          )
        : Promise.resolve([]),
      shouldLoad('Order')
        ? fetchMergedDocs(
            WalletTransaction,
            '_id transactionId userId type amount title description category paymentMethod status createdAt',
            ['transactionId', 'userId', 'title', 'description', 'category', 'paymentMethod'],
            cleanedFull,
            tokens,
            180
          )
        : Promise.resolve([]),
      shouldLoad('Offers')
        ? fetchMergedDocs(
            Banner,
            '_id bannerId title headline tag placement enabled sortOrder',
            ['bannerId', 'title', 'headline', 'tag', 'placement'],
            cleanedFull,
            tokens,
            80,
            { sortOrder: 1 }
          )
        : Promise.resolve([]),
      shouldLoad('Devotee')
        ? fetchMergedDocs(
            Feedback,
            '_id userId userName userPhone userEmail userRole type category message status createdAt',
            ['userName', 'userPhone', 'userEmail', 'userId', 'category', 'message'],
            cleanedFull,
            tokens,
            120
          )
        : Promise.resolve([]),
    ]);

    const results: GlobalSearchResultItem[] = [];
    const categoryStoreMap = new Map<string, string>();
    storeCategories.forEach((sc: any) => {
      if (sc.slug) categoryStoreMap.set(String(sc.slug).toLowerCase(), sc.storeType || 'both');
      if (sc.name) categoryStoreMap.set(String(sc.name).toLowerCase(), sc.storeType || 'both');
    });

    // 1. Product Orders
    orders.forEach((o: any, idx: number) => {
      const rawId = String(o._id);
      const dispId = o.orderId || `ORD-${rawId.slice(-6).toUpperCase()}`;
      const itemsText = Array.isArray(o.items) ? o.items.map((i: any) => i.title).filter(Boolean).join(', ') : '';
      const score = scoreMatch(
        [dispId, rawId, `#${dispId}`, `#${rawId}`, o.awbNumber],
        [
          `${dispId} — ${o.customerName || 'Devotee Customer'}`,
          itemsText,
          o.customerName,
          o.customerPhone,
          o.customerEmail,
          o.userId,
          o.courierPartner,
          o.couponCode,
          o.fulfilmentStatus,
          o.paymentStatus,
          o.shippingAddress?.city,
          o.shippingAddress?.pincode,
          'order product order',
        ],
        tokens,
        compactQuery,
        Math.max(1, 20 - idx)
      );
      if (score <= 0) return;

      results.push({
        id: `order-${rawId}`,
        rawId,
        filterCategory: 'Order',
        displayTag: 'Product Order',
        title: `${dispId} • ${o.customerName || 'Devotee Customer'}`,
        subtitle: `${itemsText || 'Store Order'} • ₹${Number(o.totalAmount || 0).toLocaleString('en-IN')}${o.customerPhone ? ` • ${o.customerPhone}` : ''}`,
        badge: o.fulfilmentStatus || o.paymentStatus || 'Packing',
        icon: '📦',
        targetPath: '/orders/workflow',
        focusId: rawId,
        focusSubType: 'product',
        focusState: {
          order: { rawId, id: dispId, workflowType: 'product' },
          focusId: rawId,
          focusSubType: 'product',
          focusCode: dispId,
        },
        score,
        createdAtMs: new Date(o.createdAt || 0).getTime(),
      });
    });

    // 2. Puja & Chadhava Bookings
    bookings.forEach((b: any, idx: number) => {
      const rawId = String(b._id);
      const isChadhava = String(b.moduleType || '').toLowerCase() === 'chadhava';
      const prefix = isChadhava ? 'CHD' : 'RPU';
      const shortHex = rawId.slice(-6);
      const dispId = `${prefix}-${shortHex}`;
      const altTxId = `PUJA-${shortHex.toUpperCase()}`;
      const devoteeNames = Array.isArray(b.devotees) ? b.devotees.map((d: any) => `${d.name || ''} ${d.gotra || ''}`).join(' ') : '';
      const pkgNames = Array.isArray(b.selectedPackages)
        ? b.selectedPackages.map((p: any) => p.name).filter(Boolean).join(', ')
        : b.selectedPackage?.name || '';
      const customerLabel = b.devotees?.[0]?.name || b.contactDetails?.phone || 'Devotee';

      const score = scoreMatch(
        [dispId, altTxId, rawId, `#${dispId}`, `#${altTxId}`, b.awbTracking],
        [
          `${dispId} — ${b.pujaTitle || 'Puja Booking'}`,
          customerLabel,
          devoteeNames,
          pkgNames,
          b.templeLocation,
          b.contactDetails?.phone,
          b.contactDetails?.email,
          b.userId,
          b.courierPartner,
          b.fulfilmentStatus,
          b.status,
          isChadhava ? 'chadhava booking order' : 'puja booking order',
        ],
        tokens,
        compactQuery,
        Math.max(1, 20 - idx)
      );
      if (score <= 0) return;

      results.push({
        id: `booking-${rawId}`,
        rawId,
        filterCategory: 'Order',
        displayTag: isChadhava ? 'Chadhava Booking' : 'Puja Booking',
        title: `${dispId} • ${b.pujaTitle || (isChadhava ? 'Chadhava Offering' : 'Online Puja')}`,
        subtitle: `${customerLabel}${pkgNames ? ` • ${pkgNames}` : ''} • ₹${Number(b.totalAmount || 0).toLocaleString('en-IN')}`,
        badge: b.fulfilmentStatus || b.status || 'Confirmed',
        icon: isChadhava ? '🌺' : '🪔',
        targetPath: '/orders/workflow',
        focusId: rawId,
        focusSubType: isChadhava ? 'chadhava' : 'puja',
        focusState: {
          order: { rawId, id: dispId, workflowType: isChadhava ? 'chadhava' : 'puja' },
          focusId: rawId,
          focusSubType: isChadhava ? 'chadhava' : 'puja',
          focusCode: dispId,
        },
        score,
        createdAtMs: new Date(b.createdAt || 0).getTime(),
      });
    });

    // 3. Products
    products.forEach((p: any, idx: number) => {
      const rawId = String(p._id);
      const sku = p.sku || `RD-${rawId.slice(-6).toUpperCase()}`;
      const catStore = categoryStoreMap.get(String(p.category || '').trim().toLowerCase());
      const isSamagri =
        p.storeType === 'puja_samagri' ||
        (p.storeType !== 'spiritual_store' &&
          (catStore === 'puja_samagri' ||
            (catStore !== 'spiritual_store' &&
              /samagri|havan|gangajal|thali|diya|dhoop|incense|kit/i.test(`${p.category || ''} ${p.title || ''}`))));
      const variantsText = Array.isArray(p.variants)
        ? p.variants.map((v: any) => `${v.label || ''} ${v.sku || ''}`).join(' ')
        : '';

      const score = scoreMatch(
        [sku, rawId, `#${sku}`, `#${rawId}`, ...((p.variants || []).map((v: any) => v.sku))],
        [p.title, sku, p.subtitle, p.category, p.brand, variantsText, p.badge, isSamagri ? 'puja samagri product' : 'spiritual store product'],
        tokens,
        compactQuery,
        Math.max(1, 18 - idx)
      );
      if (score <= 0) return;

      results.push({
        id: `product-${rawId}`,
        rawId,
        filterCategory: 'Product',
        displayTag: isSamagri ? 'Puja Samagri' : 'Spiritual Store',
        title: `${p.title} (${sku})`,
        subtitle: `Category: ${p.category || 'Store'} • ₹${Number(p.price || 0).toLocaleString('en-IN')} • Stock: ${p.stockCount ?? 0}`,
        badge: p.inStock === false || (p.stockCount ?? 0) === 0 ? 'Out of Stock' : 'In Stock',
        icon: '📿',
        targetPath: isSamagri ? '/puja-samagri' : '/spiritual-store',
        focusId: rawId,
        focusState: { focusId: rawId, focusSku: sku },
        score,
        createdAtMs: new Date(p.createdAt || 0).getTime(),
      });
    });

    // 4. Online Pujas & Chadhava Catalog Items
    pujas.forEach((puj: any, idx: number) => {
      const rawId = String(puj._id);
      const isChadhava = String(puj.moduleType || '').toLowerCase() === 'chadhava';
      const dispId = puj.pujaId || `PUJ-${rawId.slice(-6).toUpperCase()}`;
      const score = scoreMatch(
        [dispId, puj.slug, rawId, `#${dispId}`],
        [puj.title, dispId, puj.category, puj.templeName, puj.templeDeity, puj.location, puj.visibility],
        tokens,
        compactQuery,
        Math.max(1, 18 - idx)
      );
      if (score <= 0) return;

      results.push({
        id: `pujaitem-${rawId}`,
        rawId,
        filterCategory: 'Puja',
        displayTag: isChadhava ? 'Chadhava' : 'Online Puja',
        title: `${puj.title} (${dispId})`,
        subtitle: `${puj.templeName || puj.category || (isChadhava ? 'Chadhava' : 'Online Puja')} • Starts ₹${Number(puj.startsFrom || 0).toLocaleString('en-IN')}`,
        badge: puj.visibility || 'Published',
        icon: isChadhava ? '🌸' : '🛕',
        targetPath: isChadhava ? '/chadhava' : '/online-puja',
        focusId: rawId,
        focusState: { focusId: rawId, focusPujaId: dispId },
        score,
        createdAtMs: new Date(puj.createdAt || 0).getTime(),
      });
    });

    // 5. Puja/Chadhava Categories, Packages & Add-Ons
    pujaCategories.forEach((cat: any) => {
      const rawId = String(cat._id);
      const isChadhava = cat.moduleType === 'chadhava';
      const score = scoreMatch(
        [cat.slug, rawId, `#${cat.sortOrder ?? 0}`],
        [cat.name, cat.slug, isChadhava ? 'chadhava category' : 'puja category'],
        tokens,
        compactQuery,
        4
      );
      if (score <= 0) return;
      results.push({
        id: `pujacat-${rawId}`,
        rawId,
        filterCategory: 'Puja',
        displayTag: isChadhava ? 'Chadhava Category' : 'Puja Category',
        title: cat.name,
        subtitle: `${isChadhava ? 'Chadhava' : 'Online Puja'} Category • Order #${cat.sortOrder ?? 0}`,
        badge: cat.active === false ? 'Hidden' : 'Active',
        icon: '🗂️',
        targetPath: isChadhava ? '/chadhava/categories' : '/online-puja/categories',
        focusId: rawId,
        focusState: { focusId: rawId },
        score,
        createdAtMs: 0,
      });
    });

    pujaPackages.forEach((pkg: any) => {
      const rawId = String(pkg._id);
      const score = scoreMatch(
        [rawId],
        [pkg.packageName, pkg.packageBadge, 'puja package'],
        tokens,
        compactQuery,
        4
      );
      if (score <= 0) return;
      results.push({
        id: `pujapkg-${rawId}`,
        rawId,
        filterCategory: 'Puja',
        displayTag: 'Puja Package',
        title: pkg.packageName,
        subtitle: `Package Tier • ₹${Number(pkg.price || 0).toLocaleString('en-IN')}`,
        badge: pkg.packageBadge || undefined,
        icon: '🎁',
        targetPath: '/online-puja/packages',
        focusId: rawId,
        focusState: { focusId: rawId },
        score,
        createdAtMs: 0,
      });
    });

    pujaAddOns.forEach((ao: any) => {
      const rawId = String(ao._id);
      const score = scoreMatch([rawId], [ao.name, ao.badge, 'puja add-on prasad'], tokens, compactQuery, 4);
      if (score <= 0) return;
      results.push({
        id: `pujaaddon-${rawId}`,
        rawId,
        filterCategory: 'Puja',
        displayTag: 'Puja Add-On',
        title: ao.name,
        subtitle: `Puja Add-On • ₹${Number(ao.price || 0).toLocaleString('en-IN')}`,
        badge: ao.badge || undefined,
        icon: '🥥',
        targetPath: '/online-puja/add-ons',
        focusId: rawId,
        focusState: { focusId: rawId },
        score,
        createdAtMs: 0,
      });
    });

    // 6. Store Categories
    storeCategories.forEach((sc: any) => {
      const rawId = String(sc._id);
      const score = scoreMatch(
        [sc.slug, rawId, `#${sc.sortOrder ?? 0}`],
        [sc.name, sc.slug, sc.storeType, 'store category'],
        tokens,
        compactQuery,
        6
      );
      if (score <= 0) return;
      results.push({
        id: `storecat-${rawId}`,
        rawId,
        filterCategory: 'Product',
        displayTag: 'Store Category',
        title: sc.name,
        subtitle: `Slug: ${sc.slug} • Section: ${sc.storeType || 'both'}`,
        badge: sc.showInApp === false ? 'Hidden in App' : 'Shown in App',
        icon: '🏷️',
        targetPath: '/store-categories',
        focusId: rawId,
        focusState: { focusId: rawId },
        score,
        createdAtMs: 0,
      });
    });

    // 7. Coupons & Banners
    coupons.forEach((cp: any) => {
      const rawId = String(cp._id);
      const score = scoreMatch(
        [cp.code, rawId, `#${cp.code}`],
        [cp.code, cp.discountType, cp.appliesTo, 'coupon promo code'],
        tokens,
        compactQuery,
        6
      );
      if (score <= 0) return;
      results.push({
        id: `coupon-${rawId}`,
        rawId,
        filterCategory: 'Offers',
        displayTag: 'Coupon',
        title: `Coupon ${cp.code}`,
        subtitle: `${cp.discountType} (${cp.discountValue || 0}) • Applies to ${cp.appliesTo || 'all_products'}`,
        badge: cp.active ? 'Active' : 'Inactive',
        icon: '🎟️',
        targetPath: '/coupons',
        focusId: rawId,
        focusState: { focusId: rawId },
        score,
        createdAtMs: 0,
      });
    });

    banners.forEach((bn: any) => {
      const rawId = String(bn._id);
      const bid = bn.bannerId || rawId;
      const score = scoreMatch(
        [bid, rawId],
        [bn.title, bn.headline, bn.tag, bn.placement, 'banner promotional'],
        tokens,
        compactQuery,
        4
      );
      if (score <= 0) return;
      results.push({
        id: `banner-${rawId}`,
        rawId,
        filterCategory: 'Offers',
        displayTag: 'Banner',
        title: bn.title || bn.headline || bid,
        subtitle: `${bn.placement || 'Homepage Banner'}${bn.tag ? ` • ${bn.tag}` : ''}`,
        badge: bn.enabled === false ? 'Disabled' : 'Live',
        icon: '🖼️',
        targetPath: '/promotions',
        focusId: bid,
        focusState: { focusId: bid },
        score,
        createdAtMs: 0,
      });
    });

    // 8. Devotees (Users)
    users.forEach((u: any, idx: number) => {
      const rawId = String(u._id);
      const uId = u.userId || rawId;
      const statusLabel = u.isBanned || u.accountStatus === 'Banned' ? 'Banned' : u.isBlocked ? 'Suspended' : 'Active';
      const score = scoreMatch(
        [uId, rawId, `#${uId}`, `#${rawId}`, u.mobileNumber],
        [u.fullName || 'Devotee', uId, u.mobileNumber, u.email, u.gotra, statusLabel],
        tokens,
        compactQuery,
        Math.max(1, 15 - idx)
      );
      if (score <= 0) return;
      results.push({
        id: `user-${rawId}`,
        rawId,
        filterCategory: 'Devotee',
        displayTag: 'Devotee',
        title: `${u.fullName || 'Devotee'} (${uId})`,
        subtitle: `${u.mobileNumber || 'No phone'}${u.email && u.email !== 'N/A' ? ` • ${u.email}` : ''} • Wallet ₹${Number(u.walletBalance || 0).toLocaleString('en-IN')}`,
        badge: statusLabel,
        icon: '👤',
        targetPath: '/users',
        focusId: uId,
        focusState: { focusId: uId, focusRawId: rawId },
        score,
        createdAtMs: new Date(u.createdAt || 0).getTime(),
      });
    });

    // 9. Astrologers
    astrologers.forEach((acc: any, idx: number) => {
      const rawId = String(acc._id);
      const cleanId = `AS-${1050 + idx}`;
      const appStatus =
        acc.isBanned || acc.status === 'banned'
          ? 'Banned'
          : acc.status === 'approved' || acc.status === 'active' || acc.isVerified
          ? 'Approved'
          : acc.status === 'suspended' || acc.status === 'rejected'
          ? 'Rejected'
          : 'Submitted';
      const specs = Array.isArray(acc.specializations) ? acc.specializations.join(' ') : acc.primarySpecialization || '';
      const langs = Array.isArray(acc.languages) ? acc.languages.join(', ') : acc.primaryLanguage || '';
      const cleanEmail = acc.email && !String(acc.email).startsWith('applicant_') ? acc.email : '';

      const score = scoreMatch(
        [cleanId, rawId, `#${cleanId}`, `#${rawId}`, acc.phone, acc.whatsappNumber],
        [acc.displayName || acc.name, acc.name, cleanId, specs, langs, cleanEmail, acc.city, acc.state, appStatus],
        tokens,
        compactQuery,
        Math.max(1, 16 - idx)
      );
      if (score <= 0) return;

      results.push({
        id: `astro-${rawId}`,
        rawId,
        filterCategory: 'Astrologer',
        displayTag: 'Astrologer',
        title: `${acc.displayName || acc.name} (${cleanId})`,
        subtitle: `${acc.primarySpecialization || specs || 'Astrologer'}${acc.phone ? ` • ${acc.phone}` : ''}${langs ? ` • ${langs}` : ''}`,
        badge: appStatus,
        icon: '🔮',
        targetPath: `/astrologers/${encodeURIComponent(rawId)}`,
        focusId: rawId,
        focusState: { focusId: rawId, focusCode: cleanId },
        score,
        createdAtMs: new Date(acc.createdAt || 0).getTime(),
      });
    });

    // 10. Calls & Chat Consultations
    consultations.forEach((c: any, idx: number) => {
      const rawId = String(c._id);
      const cid = c.consultationId || rawId;
      const isChat = c.channel === 'chat';
      const score = scoreMatch(
        [cid, rawId, `#${cid}`],
        [`${c.userName || 'Devotee'} ↔ ${c.astrologerName || 'Astrologer'}`, cid, c.topic, c.channel, c.userId, c.astrologerId, c.status],
        tokens,
        compactQuery,
        Math.max(1, 10 - idx)
      );
      if (score <= 0) return;
      results.push({
        id: `consult-${rawId}`,
        rawId,
        filterCategory: 'Astrologer',
        displayTag: isChat ? 'Chat' : 'Call',
        title: `${cid} • ${c.userName || 'Devotee'} ↔ ${c.astrologerName || 'Astrologer'}`,
        subtitle: `${String(c.channel || 'chat').toUpperCase()}${c.topic ? ` • ${c.topic}` : ''} • ${c.totalMinutes || 0} min • ₹${Number(c.totalBilled || 0)}`,
        badge: c.status,
        icon: isChat ? '💬' : '📞',
        targetPath: isChat ? '/chats' : '/consultations',
        focusId: rawId,
        focusState: { focusId: rawId, focusAltId: cid },
        score,
        createdAtMs: new Date(c.createdAt || 0).getTime(),
      });
    });

    // 11. AI Chats, Palm Readings, Kundlis, Kundli Matches, Feedbacks
    aiChats.forEach((ai: any) => {
      const rawId = String(ai._id);
      const score = scoreMatch(
        [rawId, ai.externalSid, ai.userId, ai.userPhone],
        [ai.userName || 'Devotee', ai.astrologerName, ai.astrologerSpecialty, ai.userPhone, 'ai chat'],
        tokens,
        compactQuery,
        4
      );
      if (score <= 0) return;
      results.push({
        id: `aichat-${rawId}`,
        rawId,
        filterCategory: 'Devotee',
        displayTag: 'AI Chat',
        title: `${ai.userName || 'Devotee'} • ${ai.astrologerName || 'AI Guru'}`,
        subtitle: `${ai.userPhone || ai.userId}${ai.astrologerSpecialty ? ` • ${ai.astrologerSpecialty}` : ''}`,
        badge: ai.isUnlocked ? 'Unlocked' : 'Free Trial',
        icon: '🤖',
        targetPath: '/ai-chats',
        focusId: rawId,
        focusState: { focusId: rawId },
        score,
        createdAtMs: new Date(ai.createdAt || 0).getTime(),
      });
    });

    palmReadings.forEach((pr: any) => {
      const rawId = String(pr._id);
      const score = scoreMatch(
        [rawId, pr.externalPalmId, pr.userId, pr.userPhone],
        [pr.userName || 'Devotee', pr.userPhone, pr.handSide, 'palm reading hastarekha'],
        tokens,
        compactQuery,
        4
      );
      if (score <= 0) return;
      results.push({
        id: `palm-${rawId}`,
        rawId,
        filterCategory: 'Devotee',
        displayTag: 'Palm Reading',
        title: `${pr.userName || 'Devotee'} (${pr.handSide || 'hand'} palm)`,
        subtitle: `${pr.userPhone || pr.userId} • Status: ${pr.status || 'completed'}`,
        badge: pr.status || 'completed',
        icon: '✋',
        targetPath: '/palm-readings',
        focusId: rawId,
        focusState: { focusId: rawId },
        score,
        createdAtMs: new Date(pr.createdAt || 0).getTime(),
      });
    });

    kundlis.forEach((k: any) => {
      const rawId = String(k._id);
      const score = scoreMatch(
        [rawId, k.userId, k.userPhone],
        [k.name, k.rashi, k.lagna, k.nakshatra, k.birthPlace?.city, k.userPhone, 'kundli'],
        tokens,
        compactQuery,
        4
      );
      if (score <= 0) return;
      results.push({
        id: `kundli-${rawId}`,
        rawId,
        filterCategory: 'Devotee',
        displayTag: 'Kundli',
        title: `Kundli: ${k.name}`,
        subtitle: `${[k.rashi, k.lagna, k.nakshatra, k.birthPlace?.city].filter(Boolean).join(' • ') || k.userId}`,
        icon: '📜',
        targetPath: '/kundlis',
        focusId: rawId,
        focusSubType: 'kundli',
        focusState: { focusId: rawId, focusSubType: 'kundli' },
        score,
        createdAtMs: new Date(k.createdAt || 0).getTime(),
      });
    });

    kundliMatches.forEach((m: any) => {
      const rawId = String(m._id);
      const score = scoreMatch(
        [rawId, m.userId],
        [m.male?.name, m.female?.name, m.userName, 'kundli match milan'],
        tokens,
        compactQuery,
        3
      );
      if (score <= 0) return;
      results.push({
        id: `kmatch-${rawId}`,
        rawId,
        filterCategory: 'Devotee',
        displayTag: 'Kundli Match',
        title: `${m.male?.name || 'Groom'} & ${m.female?.name || 'Bride'}`,
        subtitle: `Guna Score: ${m.totalPoints ?? 0}/${m.maxPoints ?? 36}`,
        badge: m.isCompatible ? 'Compatible' : 'Low Match',
        icon: '💞',
        targetPath: '/kundlis',
        focusId: rawId,
        focusSubType: 'match',
        focusState: { focusId: rawId, focusSubType: 'match' },
        score,
        createdAtMs: new Date(m.createdAt || 0).getTime(),
      });
    });

    feedbacks.forEach((fb: any) => {
      const rawId = String(fb._id);
      const score = scoreMatch(
        [rawId, fb.userId, fb.userPhone],
        [fb.userName || 'Devotee', fb.category, fb.message, fb.userEmail, fb.type],
        tokens,
        compactQuery,
        3
      );
      if (score <= 0) return;
      results.push({
        id: `feedback-${rawId}`,
        rawId,
        filterCategory: 'Devotee',
        displayTag: 'Feedback',
        title: `${fb.userName || 'Devotee'} • ${fb.category || fb.type}`,
        subtitle: String(fb.message || '').slice(0, 90),
        badge: fb.status || 'New',
        icon: '💭',
        targetPath: '/feedback',
        focusId: rawId,
        focusState: { focusId: rawId },
        score,
        createdAtMs: new Date(fb.createdAt || 0).getTime(),
      });
    });

    // 12. Abandoned Carts & Wallet Transactions
    carts.forEach((cart: any) => {
      if (cart.convertedToOrder || cart.status === 'converted') return;
      const rawId = String(cart._id);
      const itemsText = Array.isArray(cart.items) ? cart.items.map((i: any) => i.title).filter(Boolean).join(', ') : '';
      const score = scoreMatch(
        [rawId, cart.userId, cart.customerPhone],
        [cart.customerName, cart.customerPhone, cart.customerEmail, itemsText, cart.storeMode, 'abandoned cart'],
        tokens,
        compactQuery,
        3
      );
      if (score <= 0) return;
      results.push({
        id: `cart-${rawId}`,
        rawId,
        filterCategory: 'Order',
        displayTag: 'Abandoned Cart',
        title: `Cart: ${cart.customerName || cart.userId}`,
        subtitle: `${itemsText || 'Items'} • ₹${Number(cart.totalAmount || 0).toLocaleString('en-IN')}${cart.customerPhone ? ` • ${cart.customerPhone}` : ''}`,
        badge: cart.status || 'abandoned',
        icon: '🛒',
        targetPath: '/abandoned-carts',
        focusId: rawId,
        focusState: { focusId: rawId },
        score,
        createdAtMs: new Date(cart.lastActiveAt || cart.createdAt || 0).getTime(),
      });
    });

    walletTxns.forEach((tx: any) => {
      const rawId = String(tx._id);
      const refId = tx.transactionId || rawId;
      const score = scoreMatch(
        [refId, rawId, `#${refId}`, tx.userId],
        [tx.title || refId, refId, tx.description, tx.category, tx.paymentMethod, tx.userId, 'transaction wallet'],
        tokens,
        compactQuery,
        3
      );
      if (score <= 0) return;
      results.push({
        id: `tx-${rawId}`,
        rawId,
        filterCategory: 'Order',
        displayTag: 'Transaction',
        title: `${refId} • ${tx.title || 'Wallet Transaction'}`,
        subtitle: `${tx.category} • ₹${Number(tx.amount || 0).toLocaleString('en-IN')} • User ${tx.userId}`,
        badge: tx.status || 'completed',
        icon: '💳',
        targetPath: '/transactions',
        focusId: refId,
        focusState: { focusId: refId, focusRawId: rawId },
        score,
        createdAtMs: new Date(tx.createdAt || 0).getTime(),
      });
    });

    results.sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return b.createdAtMs - a.createdAtMs;
    });

    const sliced = hasQuery ? results.slice(0, limit) : results.slice(0, Math.min(limit, 60));

    sendSuccess(res, 200, 'Global admin search completed', {
      results: sliced,
      total: results.length,
    });
  } catch (error: any) {
    sendError(res, 500, error.message || 'Global search failed');
  }
}
