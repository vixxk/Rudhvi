import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);

const { isBookingDeadlinePassed } = require('../dist/controllers/pujaCatalog.controller.js');
const { computeNextBillingDate } = require('../dist/models/chadhavaSubscription.model.js');
const { evaluateCoupon } = require('../dist/services/couponEngine.service.js');
const { Coupon, CouponUsage } = require('../dist/models/campaign.model.js');
const { Order } = require('../dist/models/order.model.js');
const { PujaBooking } = require('../dist/models/pujaBooking.model.js');
const { StoreSettings } = require('../dist/models/storeSettings.model.js');
const {
  checkPincodeServiceability,
  filterActiveCouponsForDisplay,
} = require('../dist/controllers/storeAndCoupon.controller.js');

// Keep original model methods to restore cleanly after tests
const origCouponFindOne = Coupon.findOne;
const origCouponUsageCount = CouponUsage.countDocuments;
const origOrderCount = Order.countDocuments;
const origBookingCount = PujaBooking.countDocuments;
const origStoreSettingsFindOne = StoreSettings.findOne;

function stubCouponDoc(doc) {
  Coupon.findOne = () => ({
    lean: async () => doc,
  });
}

function stubCounts({ usage = 0, orders = 0, bookings = 0 } = {}) {
  CouponUsage.countDocuments = async () => usage;
  Order.countDocuments = async () => orders;
  PujaBooking.countDocuments = async () => bookings;
}

function makeMockRes() {
  const res = {
    statusCode: 200,
    body: null,
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
  };
  return res;
}

test.afterEach(() => {
  Coupon.findOne = origCouponFindOne;
  CouponUsage.countDocuments = origCouponUsageCount;
  Order.countDocuments = origOrderCount;
  PujaBooking.countDocuments = origBookingCount;
  StoreSettings.findOne = origStoreSettingsFindOne;
});

test('Module 1: isBookingDeadlinePassed handles empty, invalid, future, and past dates', () => {
  assert.equal(isBookingDeadlinePassed(undefined), false);
  assert.equal(isBookingDeadlinePassed(''), false);
  assert.equal(isBookingDeadlinePassed('not-a-date'), false);

  const future = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
  const past = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  assert.equal(isBookingDeadlinePassed(future), false);
  assert.equal(isBookingDeadlinePassed(past), true);
});

test('Module 2: computeNextBillingDate advances accurately across all 4 cycles', () => {
  const base = new Date('2026-01-15T10:00:00.000Z');

  const weekly = computeNextBillingDate('Weekly', base);
  assert.equal(weekly.toISOString().slice(0, 10), '2026-01-22');

  const monthly = computeNextBillingDate('Monthly', base);
  assert.equal(monthly.toISOString().slice(0, 10), '2026-02-15');

  const quarterly = computeNextBillingDate('Quarterly', base);
  assert.equal(quarterly.toISOString().slice(0, 10), '2026-04-15');

  const yearly = computeNextBillingDate('Yearly', base);
  assert.equal(yearly.toISOString().slice(0, 10), '2027-01-15');
});

test('Module 3 Coupons: validates empty, unknown, inactive, not-started, and expired codes', async () => {
  stubCounts();

  const emptyRes = await evaluateCoupon({ code: '   ', contextType: 'store', items: [] });
  assert.equal(emptyRes.valid, false);
  assert.equal(emptyRes.reasonCode, 'INVALID_CODE');

  stubCouponDoc(null);
  const missingRes = await evaluateCoupon({
    code: 'NOPE',
    contextType: 'store',
    items: [{ id: 'p1', price: 500, quantity: 1 }],
  });
  assert.equal(missingRes.valid, false);
  assert.equal(missingRes.reasonCode, 'INVALID_CODE');

  stubCouponDoc({ _id: 'c1', code: 'OFF10', active: false });
  const inactiveRes = await evaluateCoupon({
    code: 'OFF10',
    contextType: 'store',
    items: [{ id: 'p1', price: 500, quantity: 1 }],
  });
  assert.equal(inactiveRes.valid, false);
  assert.equal(inactiveRes.reasonCode, 'INACTIVE');

  stubCouponDoc({
    _id: 'c2',
    code: 'FUTURE10',
    active: true,
    validFrom: new Date(Date.now() + 86400000),
  });
  const futureRes = await evaluateCoupon({
    code: 'FUTURE10',
    contextType: 'store',
    items: [{ id: 'p1', price: 500, quantity: 1 }],
  });
  assert.equal(futureRes.valid, false);
  assert.equal(futureRes.reasonCode, 'NOT_STARTED');

  stubCouponDoc({
    _id: 'c3',
    code: 'OLD10',
    active: true,
    validTo: new Date(Date.now() - 86400000),
  });
  const expiredRes = await evaluateCoupon({
    code: 'OLD10',
    contextType: 'store',
    items: [{ id: 'p1', price: 500, quantity: 1 }],
  });
  assert.equal(expiredRes.valid, false);
  assert.equal(expiredRes.reasonCode, 'EXPIRED');
});

test('Module 3 Coupons: enforces usage limits, first-order, and specific-user eligibility', async () => {
  stubCouponDoc({
    _id: 'c4',
    code: 'CAP50',
    active: true,
    totalUsageLimit: 10,
    usedCount: 10,
  });
  stubCounts();
  const totalLimitRes = await evaluateCoupon({
    code: 'CAP50',
    contextType: 'store',
    items: [{ id: 'p1', price: 500, quantity: 1 }],
  });
  assert.equal(totalLimitRes.valid, false);
  assert.equal(totalLimitRes.reasonCode, 'TOTAL_USAGE_LIMIT_REACHED');

  stubCouponDoc({
    _id: 'c5',
    code: 'VIPONLY',
    active: true,
    userEligibility: 'specific_users',
    eligibleUserIds: ['user_123', '+91 98765 43210'],
    discountType: 'flat',
    discountValue: 100,
    appliesTo: 'all_products',
  });
  const deniedUser = await evaluateCoupon({
    code: 'VIPONLY',
    contextType: 'store',
    userId: 'other_user',
    userPhone: '9999988888',
    items: [{ id: 'p1', price: 500, quantity: 1 }],
  });
  assert.equal(deniedUser.valid, false);
  assert.equal(deniedUser.reasonCode, 'USER_NOT_ELIGIBLE');

  const allowedByPhone = await evaluateCoupon({
    code: 'VIPONLY',
    contextType: 'store',
    userId: 'other_user',
    userPhone: '9876543210',
    items: [{ id: 'p1', price: 500, quantity: 1 }],
  });
  assert.equal(allowedByPhone.valid, true);
  assert.equal(allowedByPhone.discountAmount, 100);

  stubCouponDoc({
    _id: 'c6',
    code: 'WELCOME',
    active: true,
    userEligibility: 'first_order',
    discountType: 'flat',
    discountValue: 150,
    appliesTo: 'all_products',
  });
  stubCounts({ orders: 1, bookings: 0 });
  const repeatUser = await evaluateCoupon({
    code: 'WELCOME',
    contextType: 'store',
    userId: 'u_repeat',
    items: [{ id: 'p1', price: 500, quantity: 1 }],
  });
  assert.equal(repeatUser.valid, false);
  assert.equal(repeatUser.reasonCode, 'FIRST_ORDER_ONLY');

  stubCounts({ usage: 2, orders: 0, bookings: 0 });
  stubCouponDoc({
    _id: 'c7',
    code: 'ONCEUSER',
    active: true,
    perUserUsageLimit: 2,
    discountType: 'flat',
    discountValue: 50,
    appliesTo: 'all_products',
  });
  const perUserExceeded = await evaluateCoupon({
    code: 'ONCEUSER',
    contextType: 'store',
    userId: 'u_once',
    items: [{ id: 'p1', price: 500, quantity: 1 }],
  });
  assert.equal(perUserExceeded.valid, false);
  assert.equal(perUserExceeded.reasonCode, 'USER_USAGE_LIMIT_REACHED');
});

test('Module 3 Coupons: evaluates all 5 discount types & applicability rules accurately', async () => {
  stubCounts();

  // 1. Percentage with maxDiscountCap
  stubCouponDoc({
    _id: 'pct1',
    code: 'PCT20',
    active: true,
    discountType: 'percentage',
    discountValue: 20,
    maxDiscountCap: 250,
    minOrderValue: 1000,
    appliesTo: 'all_products',
  });
  const pctBelowMin = await evaluateCoupon({
    code: 'PCT20',
    contextType: 'store',
    items: [{ id: 'p1', price: 800, quantity: 1 }],
  });
  assert.equal(pctBelowMin.valid, false);
  assert.equal(pctBelowMin.reasonCode, 'MIN_ORDER_NOT_MET');

  const pctCapped = await evaluateCoupon({
    code: 'PCT20',
    contextType: 'store',
    items: [{ id: 'p1', price: 2000, quantity: 1 }],
  });
  assert.equal(pctCapped.valid, true);
  assert.equal(pctCapped.discountAmount, 250);

  // 2. Flat discount on specific_categories applies only to eligible subtotal
  stubCouponDoc({
    _id: 'cat1',
    code: 'RUDRA300',
    active: true,
    discountType: 'flat',
    discountValue: 300,
    appliesTo: 'specific_categories',
    applicableCategories: ['rudraksha'],
  });
  const catPartial = await evaluateCoupon({
    code: 'RUDRA300',
    contextType: 'store',
    items: [
      { id: 'p1', category: 'rudraksha', price: 250, quantity: 1 },
      { id: 'p2', category: 'samagri', price: 500, quantity: 1 },
    ],
  });
  assert.equal(catPartial.valid, true);
  assert.equal(catPartial.eligibleSubtotal, 250);
  assert.equal(catPartial.discountAmount, 250); // capped at eligible subtotal

  // 3. Free shipping
  stubCouponDoc({
    _id: 'ship1',
    code: 'FREESHIP',
    active: true,
    discountType: 'free_shipping',
    discountValue: 0,
    appliesTo: 'all_products',
  });
  const freeShipRes = await evaluateCoupon({
    code: 'FREESHIP',
    contextType: 'store',
    shippingFee: 49,
    items: [{ id: 'p1', price: 300, quantity: 1 }],
  });
  assert.equal(freeShipRes.valid, true);
  assert.equal(freeShipRes.freeShipping, true);
  assert.equal(freeShipRes.discountAmount, 49);

  // 4. Free product gift
  stubCouponDoc({
    _id: 'gift1',
    code: 'GIFTDIYA',
    active: true,
    discountType: 'free_product',
    freeProductId: 'prod_diya',
    freeProductTitle: 'Sacred Brass Diya',
    appliesTo: 'all_products',
  });
  const freeProdRes = await evaluateCoupon({
    code: 'GIFTDIYA',
    contextType: 'store',
    items: [{ id: 'p1', price: 799, quantity: 1 }],
  });
  assert.equal(freeProdRes.valid, true);
  assert.equal(freeProdRes.freeItems.length, 1);
  assert.equal(freeProdRes.freeItems[0].title, 'Sacred Brass Diya');

  // 5. Buy X Get Y (Buy 2 Get 1)
  stubCouponDoc({
    _id: 'bogo1',
    code: 'B2G1',
    active: true,
    discountType: 'buy_x_get_y',
    buyQty: 2,
    getQty: 1,
    appliesTo: 'all_products',
  });
  const bogoFail = await evaluateCoupon({
    code: 'B2G1',
    contextType: 'store',
    items: [{ id: 'p1', price: 299, quantity: 1 }],
  });
  assert.equal(bogoFail.valid, false);
  assert.equal(bogoFail.reasonCode, 'BUY_X_GET_Y_NOT_MET');

  const bogoPass = await evaluateCoupon({
    code: 'B2G1',
    contextType: 'store',
    items: [
      { id: 'p1', price: 500, quantity: 2 },
      { id: 'p2', price: 200, quantity: 1 },
    ],
  });
  assert.equal(bogoPass.valid, true);
  assert.equal(bogoPass.discountAmount, 200);

  // 6. Puja / Chadhava context scoping
  stubCouponDoc({
    _id: 'puja1',
    code: 'PUJA100',
    active: true,
    discountType: 'flat',
    discountValue: 100,
    appliesTo: 'pujas',
  });
  const pujaWrongCtx = await evaluateCoupon({
    code: 'PUJA100',
    contextType: 'chadhava',
    items: [{ id: 'ch1', price: 999, quantity: 1 }],
  });
  assert.equal(pujaWrongCtx.valid, false);
  assert.equal(pujaWrongCtx.reasonCode, 'NOT_APPLICABLE');

  const pujaRightCtx = await evaluateCoupon({
    code: 'PUJA100',
    contextType: 'puja',
    items: [{ id: 'pj1', price: 999, quantity: 1 }],
  });
  assert.equal(pujaRightCtx.valid, true);
  assert.equal(pujaRightCtx.discountAmount, 100);
});

test('Module 3 PIN code check: handles invalid format, exact match, prefix match, and default zone', async () => {
  StoreSettings.findOne = () => ({
    lean: async () => ({
      key: 'default',
      defaultPanIndiaServiceable: true,
      defaultEtaText: '4-6 business days',
      pincodeRules: [
        {
          id: 'exact_1',
          label: 'Varanasi Local Express',
          exactPins: ['221001'],
          serviceable: true,
          etaDays: 1,
          etaText: 'Next Day Delivery',
        },
        {
          id: 'blocked_1',
          label: 'Remote Blocked Zone',
          exactPins: ['999999'],
          serviceable: false,
          etaDays: 0,
          etaText: 'Not serviceable',
        },
        {
          id: 'metro_1',
          label: 'Metro Express Hubs',
          pinPrefix: '110, 400, 560',
          serviceable: true,
          etaDays: 2,
          etaText: '2-3 business days',
        },
      ],
    }),
  });

  // Invalid PIN length
  const badRes = makeMockRes();
  await checkPincodeServiceability({ query: { pincode: '1234' } }, badRes);
  assert.equal(badRes.statusCode, 400);

  // Exact serviceable match
  const exactRes = makeMockRes();
  await checkPincodeServiceability({ query: { pincode: '221001' } }, exactRes);
  assert.equal(exactRes.statusCode, 200);
  assert.equal(exactRes.body.data.serviceable, true);
  assert.equal(exactRes.body.data.etaText, 'Next Day Delivery');

  // Exact blocked match
  const blockedRes = makeMockRes();
  await checkPincodeServiceability({ query: { pincode: '999999' } }, blockedRes);
  assert.equal(blockedRes.statusCode, 200);
  assert.equal(blockedRes.body.data.serviceable, false);

  // Prefix match
  const prefixRes = makeMockRes();
  await checkPincodeServiceability({ query: { pincode: '560001' } }, prefixRes);
  assert.equal(prefixRes.statusCode, 200);
  assert.equal(prefixRes.body.data.serviceable, true);
  assert.equal(prefixRes.body.data.zoneLabel, 'Metro Express Hubs');

  // Default Pan-India fallback
  const fallbackRes = makeMockRes();
  await checkPincodeServiceability({ query: { pincode: '302001' } }, fallbackRes);
  assert.equal(fallbackRes.statusCode, 200);
  assert.equal(fallbackRes.body.data.serviceable, true);
  assert.equal(fallbackRes.body.data.etaText, '4-6 business days');
});

test('Video normalizer converts trailing-moov & non-mp4 19s videos into seekable faststart MP4', async () => {
  const { execFile } = require('node:child_process');
  const { promisify } = require('node:util');
  const fs = require('node:fs');
  const os = require('node:os');
  const path = require('node:path');
  const execFileAsync = promisify(execFile);

  const {
    normalizeVideoBufferForStreaming,
    isAllowedVideoStreamUrl,
  } = require('../dist/utils/videoNormalizer.js');

  assert.equal(isAllowedVideoStreamUrl('https://starpix-media-production.s3.ap-south-1.amazonaws.com/puja-proofs/vid.mp4'), true);
  assert.equal(isAllowedVideoStreamUrl('http://169.254.169.254/latest/meta-data'), false);
  assert.equal(isAllowedVideoStreamUrl('http://127.0.0.1:5000/secret'), false);

  const tmpDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'rudhvi-norm-test-'));
  try {
    // Synthesize a 19-second MP4 without faststart (moov atom at the end)
    const rawMp4 = path.join(tmpDir, 'sample19s.mp4');
    await execFileAsync('ffmpeg', [
      '-y',
      '-f', 'lavfi', '-i', 'color=c=green:s=320x180:d=19',
      '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono',
      '-t', '19',
      '-c:v', 'libx264', '-preset', 'ultrafast',
      '-c:a', 'aac',
      rawMp4,
    ], { timeout: 30000 });

    const rawBuf = await fs.promises.readFile(rawMp4);
    const result = await normalizeVideoBufferForStreaming({
      buffer: rawBuf,
      originalName: 'sample19s.mp4',
      mimeType: 'video/mp4',
    });

    assert.equal(result.mimeType, 'video/mp4');
    assert.ok(result.durationSeconds >= 18.8 && result.durationSeconds <= 19.2, `Expected ~19s duration, got ${result.durationSeconds}`);
    const moovIdx = result.buffer.indexOf('moov');
    const mdatIdx = result.buffer.indexOf('mdat');
    assert.ok(moovIdx > 0 && mdatIdx > 0 && moovIdx < mdatIdx, `Expected faststart moov (${moovIdx}) before mdat (${mdatIdx})`);
  } finally {
    await fs.promises.rm(tmpDir, { recursive: true, force: true }).catch(() => {});
  }
});

test('One-time Revision Demo Seeder skips when DB disconnected or SeedMarker already present', async () => {
  const mongoose = require('mongoose');
  const { SeedMarker, seedRevisionSpecOnce, getRevisionSeedStatus } = require('../dist/services/revisionSeed.service.js');

  const origFindOne = SeedMarker.findOne;
  const desc = Object.getOwnPropertyDescriptor(mongoose.connection, 'readyState');

  try {
    // Disconnected DB -> safely skipped
    Object.defineProperty(mongoose.connection, 'readyState', { value: 0, configurable: true });
    const offlineStatus = await getRevisionSeedStatus();
    assert.equal(offlineStatus.databaseConnected, false);
    const skippedRes = await seedRevisionSpecOnce();
    assert.equal(skippedRes.skipped, true);

    // Connected + already seeded -> skips re-seeding
    Object.defineProperty(mongoose.connection, 'readyState', { value: 1, configurable: true });
    SeedMarker.findOne = () => ({
      lean: async () => ({
        key: 'revision_spec_v1',
        seededAt: new Date('2026-12-09T12:00:00Z'),
        summary: { pujas: 3, coupons: 8 },
      }),
    });

    const onlineStatus = await getRevisionSeedStatus();
    assert.equal(onlineStatus.seeded, true);
    assert.equal(onlineStatus.summary.coupons, 8);

    const repeatRes = await seedRevisionSpecOnce();
    assert.equal(repeatRes.seeded, true);
    assert.equal(repeatRes.alreadySeeded, true);
    assert.equal(repeatRes.summary.pujas, 3);
  } finally {
    SeedMarker.findOne = origFindOne;
    if (desc) {
      Object.defineProperty(mongoose.connection, 'readyState', desc);
    }
  }
});

test('Family package hydration resolves ObjectId packageIds and legacy priceTiers cleanly', async () => {
  const mongoose = require('mongoose');
  const {
    extractObjectIds,
    classifyPackageTier,
    hydratePujaDocuments,
  } = require('../dist/controllers/pujaCatalog.controller.js');
  const {
    PujaCategory,
    PujaPackage,
    PujaAddOn,
    PujaAddOnGroup,
  } = require('../dist/models/pujaCatalog.model.js');

  const singleId = new mongoose.Types.ObjectId();
  const coupleId = new mongoose.Types.ObjectId();
  const familyId = new mongoose.Types.ObjectId();
  const addOnId = new mongoose.Types.ObjectId();
  const groupId = new mongoose.Types.ObjectId();

  // ObjectId inputs from .lean() must serialize to hex strings so Map.get matches
  const extracted = extractObjectIds([singleId, String(coupleId), { _id: familyId }, singleId]);
  assert.deepEqual(extracted, [String(singleId), String(coupleId), String(familyId)]);
  assert.equal(extracted.every((x) => typeof x === 'string'), true);

  assert.equal(classifyPackageTier('Family Samuhik Sankalp', 4), 'family');
  assert.equal(classifyPackageTier('Family devotees'), 'family');
  assert.equal(classifyPackageTier('Couple devotees'), 'couple');
  assert.equal(classifyPackageTier('Single devotee'), 'single');

  const origCatFind = PujaCategory.find;
  const origPkgFind = PujaPackage.find;
  const origAddOnFind = PujaAddOn.find;
  const origGroupFind = PujaAddOnGroup.find;

  const mockChain = (rows) => ({
    sort() {
      return this;
    },
    lean: async () => rows,
  });

  PujaCategory.find = () => mockChain([]);
  PujaPackage.find = () =>
    mockChain([
      { _id: singleId, packageName: 'Single Devotee Sankalp', price: 599, devoteeCount: 1, sortOrder: 1, active: true },
      { _id: coupleId, packageName: 'Couple Sankalp Puja', price: 999, devoteeCount: 2, sortOrder: 2, active: true },
      { _id: familyId, packageName: 'Family Samuhik Sankalp', price: 1599, devoteeCount: 4, sortOrder: 3, active: true },
    ]);
  PujaAddOn.find = () =>
    mockChain([{ _id: addOnId, name: 'Deep Daan', price: 151, active: true }]);
  PujaAddOnGroup.find = () =>
    mockChain([{ _id: groupId, groupName: 'Temple Sevas', addOnIds: [addOnId], active: true }]);

  try {
    const [modularPuja, legacyFamilyPuja] = await hydratePujaDocuments(
      [
        {
          pujaId: 'PUJ-MOD-1',
          title: 'Modular Puja With Family',
          packageIds: [familyId, singleId, coupleId],
          addOnGroupIds: [groupId],
          addOnIds: [],
          images: ['/pujas/maa_tara.jpg'],
        },
        {
          pujaId: 'PUJ-LEG-1',
          title: 'Legacy PriceTiers Puja',
          packageIds: [],
          priceTiers: [
            { id: 'single', name: 'Single devotee', basePrice: 599, offerPrice: 499, enabled: true },
            { id: 'family', name: 'Family devotees', basePrice: 2199, offerPrice: 1799, enabled: true },
          ],
          images: ['/pujas/maa_tara.jpg'],
        },
      ],
      'puja'
    );

    assert.equal(modularPuja.packages.length, 3);
    assert.deepEqual(
      modularPuja.packages.map((p) => p.packageName),
      ['Single Devotee Sankalp', 'Couple Sankalp Puja', 'Family Samuhik Sankalp']
    );
    assert.equal(modularPuja.addOnGroups.length, 1);
    assert.equal(modularPuja.addOnGroups[0].addOns[0].name, 'Deep Daan');
    assert.equal(modularPuja.startsFrom, 599);

    assert.equal(legacyFamilyPuja.packages.length, 2);
    assert.equal(legacyFamilyPuja.packages[1].packageName, 'Family devotees');
    assert.equal(legacyFamilyPuja.packages[1].devoteeCount, 4);
  } finally {
    PujaCategory.find = origCatFind;
    PujaPackage.find = origPkgFind;
    PujaAddOn.find = origAddOnFind;
    PujaAddOnGroup.find = origGroupFind;
  }
});

test('Combo Add-On Group special discount pricing computes combo_price, percentage, and flat savings', async () => {
  const mongoose = require('mongoose');
  const {
    calculateAddOnGroupPricing,
    hydratePujaDocuments,
  } = require('../dist/controllers/pujaCatalog.controller.js');
  const {
    PujaCategory,
    PujaPackage,
    PujaAddOn,
    PujaAddOnGroup,
  } = require('../dist/models/pujaCatalog.model.js');

  const items = [{ price: 151 }, { price: 351 }]; // regular = 502

  const fixedCombo = calculateAddOnGroupPricing(
    { comboDiscountEnabled: true, discountType: 'combo_price', discountValue: 399 },
    items
  );
  assert.equal(fixedCombo.regularTotal, 502);
  assert.equal(fixedCombo.comboPrice, 399);
  assert.equal(fixedCombo.discountAmount, 103);
  assert.equal(fixedCombo.comboDiscountActive, true);

  const pctCombo = calculateAddOnGroupPricing(
    { comboDiscountEnabled: true, discountType: 'percentage', discountValue: 20 },
    items
  );
  assert.equal(pctCombo.comboPrice, 402);
  assert.equal(pctCombo.discountAmount, 100);
  assert.equal(pctCombo.savingsPercent, 20);

  const flatCombo = calculateAddOnGroupPricing(
    { comboDiscountEnabled: true, discountType: 'flat', discountValue: 102 },
    items
  );
  assert.equal(flatCombo.comboPrice, 400);
  assert.equal(flatCombo.discountAmount, 102);

  const a1 = new mongoose.Types.ObjectId();
  const a2 = new mongoose.Types.ObjectId();
  const g1 = new mongoose.Types.ObjectId();

  const origCatFind = PujaCategory.find;
  const origPkgFind = PujaPackage.find;
  const origAddOnFind = PujaAddOn.find;
  const origGroupFind = PujaAddOnGroup.find;
  const mockChain = (rows) => ({ sort() { return this; }, lean: async () => rows });

  PujaCategory.find = () => mockChain([]);
  PujaPackage.find = () => mockChain([]);
  PujaAddOn.find = () =>
    mockChain([
      { _id: a1, name: 'Deep Daan', price: 151, active: true },
      { _id: a2, name: 'Brahmin Bhojan', price: 351, active: true },
    ]);
  PujaAddOnGroup.find = () =>
    mockChain([
      {
        _id: g1,
        groupName: 'Combo',
        addOnIds: [a1, a2],
        comboDiscountEnabled: true,
        discountType: 'combo_price',
        discountValue: 399,
        badge: 'Best Combo',
        active: true,
      },
    ]);

  try {
    const [hydrated] = await hydratePujaDocuments(
      [{ pujaId: 'PUJ-COMBO-1', title: 'Combo Test', addOnGroupIds: [g1], images: ['/pujas/maa_tara.jpg'] }],
      'puja'
    );
    assert.equal(hydrated.addOnGroups.length, 1);
    assert.equal(hydrated.addOnGroups[0].comboDiscountEnabled, true);
    assert.equal(hydrated.addOnGroups[0].regularTotal, 502);
    assert.equal(hydrated.addOnGroups[0].comboPrice, 399);
    assert.equal(hydrated.addOnGroups[0].comboDiscountAmount, 103);
    assert.equal(hydrated.addOnGroups[0].badge, 'Best Combo');
  } finally {
    PujaCategory.find = origCatFind;
    PujaPackage.find = origPkgFind;
    PujaAddOn.find = origAddOnFind;
    PujaAddOnGroup.find = origGroupFind;
  }
});

test('Chadhava hydration computes lowest subscription/one-time price and preserves subscription package fields', async () => {
  const mongoose = require('mongoose');
  const { hydratePujaDocuments } = require('../dist/controllers/pujaCatalog.controller.js');
  const {
    PujaCategory,
    PujaPackage,
    PujaAddOn,
    PujaAddOnGroup,
  } = require('../dist/models/pujaCatalog.model.js');

  const c1 = new mongoose.Types.ObjectId();
  const pSub = new mongoose.Types.ObjectId();
  const pOne = new mongoose.Types.ObjectId();

  const origCatFind = PujaCategory.find;
  const origPkgFind = PujaPackage.find;
  const origAddOnFind = PujaAddOn.find;
  const origGroupFind = PujaAddOnGroup.find;
  const mockChain = (rows) => ({ sort() { return this; }, lean: async () => rows });

  PujaCategory.find = () => mockChain([{ _id: c1, name: 'Gau Seva', slug: 'gau-seva', active: true }]);
  PujaPackage.find = () =>
    mockChain([
      {
        _id: pSub,
        packageName: 'Gau Seva - 7 Cows',
        price: 131,
        oneTimeEnabled: true,
        oneTimePrice: 131,
        subscriptionEnabled: true,
        subscriptionPrice: 101,
        billingCycle: 'Monthly',
        subscriptionBadge: 'Most Popular',
        devoteeCount: 1,
        active: true,
        sortOrder: 1,
      },
      {
        _id: pOne,
        packageName: 'Panchamrit Arpan',
        price: 351,
        oneTimeEnabled: true,
        oneTimePrice: 351,
        subscriptionEnabled: false,
        devoteeCount: 1,
        active: true,
        sortOrder: 2,
      },
    ]);
  PujaAddOn.find = () => mockChain([]);
  PujaAddOnGroup.find = () => mockChain([]);

  try {
    const [hydrated] = await hydratePujaDocuments(
      [
        {
          pujaId: 'CHD-TEST-1',
          moduleType: 'chadhava',
          title: 'Divine Raksha Chadhava',
          categoryId: c1,
          packageIds: [pSub, pOne],
          images: ['/assets/dashboard/chadhava.jpg'],
        },
      ],
      'chadhava'
    );

    assert.equal(hydrated.category, 'Gau Seva');
    assert.equal(hydrated.startsFrom, 101);
    assert.equal(hydrated.packages.length, 2);
    assert.equal(hydrated.packages[0].subscriptionEnabled, true);
    assert.equal(hydrated.packages[0].subscriptionPrice, 101);
    assert.equal(hydrated.packages[0].oneTimePrice, 131);
  } finally {
    PujaCategory.find = origCatFind;
    PujaPackage.find = origPkgFind;
    PujaAddOn.find = origAddOnFind;
    PujaAddOnGroup.find = origGroupFind;
  }
});

test('Module 3 Coupons: filterActiveCouponsForDisplay hides inactive, future, expired, exhausted, and off-context coupons', () => {
  const futureDate = new Date(Date.now() + 86400000);
  const pastDate = new Date(Date.now() - 86400000);

  const sampleCoupons = [
    { code: 'STOREALL', active: true, appliesTo: 'all_products', userEligibility: 'all' },
    { code: 'PUJAONLY', active: true, appliesTo: 'pujas', userEligibility: 'all' },
    { code: 'CHADONLY', active: true, appliesTo: 'chadhava', userEligibility: 'all' },
    { code: 'NOTSTARTED', active: true, validFrom: futureDate, appliesTo: 'all_products' },
    { code: 'EXPIRED', active: true, validTo: pastDate, appliesTo: 'all_products' },
    { code: 'DISABLED', active: false, appliesTo: 'all_products' },
    { code: 'MAXEDOUT', active: true, appliesTo: 'all_products', totalUsageLimit: 5, usedCount: 5 },
    {
      code: 'VIPUSER',
      active: true,
      appliesTo: 'all_products',
      userEligibility: 'specific_users',
      eligibleUserIds: ['9876543210'],
    },
  ];

  const storePublic = filterActiveCouponsForDisplay(sampleCoupons, { contextType: 'store' });
  assert.deepEqual(
    storePublic.map((c) => c.code),
    ['STOREALL']
  );

  const storeVip = filterActiveCouponsForDisplay(sampleCoupons, {
    contextType: 'store',
    userPhone: '+91 98765 43210',
  });
  assert.deepEqual(
    storeVip.map((c) => c.code),
    ['STOREALL', 'VIPUSER']
  );

  const pujaPublic = filterActiveCouponsForDisplay(sampleCoupons, { contextType: 'puja' });
  assert.deepEqual(
    pujaPublic.map((c) => c.code),
    ['PUJAONLY']
  );

  const chadhavaPublic = filterActiveCouponsForDisplay(sampleCoupons, { contextType: 'chadhava' });
  assert.deepEqual(
    chadhavaPublic.map((c) => c.code),
    ['CHADONLY']
  );
});

