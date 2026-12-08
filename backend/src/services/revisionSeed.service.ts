import mongoose, { Schema, Document } from 'mongoose';
import {
  PujaCategory,
  PujaPackage,
  PujaAddOn,
  PujaAddOnGroup,
  PujaModuleSettings,
  getDefaultModuleSettings,
} from '../models/pujaCatalog.model';
import { PujaConfig } from '../models/pujaConfig.model';
import { PujaBooking } from '../models/pujaBooking.model';
import { ChadhavaSubscription, computeNextBillingDate } from '../models/chadhavaSubscription.model';
import { Product } from '../models/product.model';
import { StoreSettings, getDefaultStoreSettings } from '../models/storeSettings.model';
import { Coupon } from '../models/campaign.model';

export const REVISION_SEED_KEY = 'revision_spec_v2';

interface ISeedMarker extends Document {
  key: string;
  seededAt: Date;
  summary: Record<string, number>;
}

const seedMarkerSchema = new Schema<ISeedMarker>(
  {
    key: { type: String, required: true, unique: true },
    seededAt: { type: Date, default: Date.now },
    summary: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

export const SeedMarker =
  (mongoose.models.SeedMarker as mongoose.Model<ISeedMarker>) ||
  mongoose.model<ISeedMarker>('SeedMarker', seedMarkerSchema);

export interface RevisionSeedStatus {
  seeded: boolean;
  seededAt: string | null;
  summary: Record<string, number> | null;
  databaseConnected: boolean;
}

export async function getRevisionSeedStatus(): Promise<RevisionSeedStatus> {
  const connected = mongoose.connection.readyState === 1;
  if (!connected) {
    return {
      seeded: false,
      seededAt: null,
      summary: null,
      databaseConnected: false,
    };
  }
  const existing = await SeedMarker.findOne({ key: REVISION_SEED_KEY }).lean();
  return {
    seeded: Boolean(existing),
    seededAt: existing?.seededAt ? new Date(existing.seededAt).toISOString() : null,
    summary: existing?.summary || null,
    databaseConnected: true,
  };
}

function futureDateIso(daysAhead: number): string {
  return new Date(Date.now() + daysAhead * 24 * 60 * 60 * 1000).toISOString();
}

function pastDateIso(daysAgo: number): string {
  return new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString();
}

async function upsertCategory(
  moduleType: 'puja' | 'chadhava',
  data: { name: string; slug: string; sortOrder: number }
) {
  let doc = await PujaCategory.findOne({ moduleType, slug: data.slug });
  if (!doc) {
    doc = await PujaCategory.create({ moduleType, ...data, active: true });
  }
  return doc;
}

async function upsertPackage(
  moduleType: 'puja' | 'chadhava',
  data: {
    packageName: string;
    price: number;
    image: string;
    packageDescription: string;
    devoteeCount: number;
    packageBadge?: string;
    oneTimeEnabled?: boolean;
    oneTimePrice?: number;
    subscriptionEnabled?: boolean;
    subscriptionPrice?: number;
    billingCycle?: 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly';
    subscriptionBadge?: string;
    sortOrder?: number;
  }
) {
  let doc = await PujaPackage.findOne({ moduleType, packageName: data.packageName });
  if (!doc) {
    doc = await PujaPackage.create({
      moduleType,
      active: true,
      oneTimeEnabled: data.oneTimeEnabled ?? true,
      oneTimePrice: data.oneTimePrice ?? data.price,
      subscriptionEnabled: data.subscriptionEnabled ?? false,
      subscriptionPrice: data.subscriptionPrice ?? data.price,
      billingCycle: data.billingCycle || 'Monthly',
      subscriptionBadge: data.subscriptionBadge || '',
      ...data,
    });
  }
  return doc;
}

async function upsertAddOn(
  moduleType: 'puja' | 'chadhava',
  data: { name: string; image: string; description: string; price: number; badge?: string }
) {
  let doc = await PujaAddOn.findOne({ moduleType, name: data.name });
  if (!doc) {
    doc = await PujaAddOn.create({ moduleType, active: true, ...data });
  }
  return doc;
}

/**
 * Seeds representative mock data for Modules 1 (Online Puja), 2 (Chadhava & Subscriptions),
 * and 3 (Store PDP, Settings & Coupons) strictly ONCE per database using a persistent lock document.
 */
export async function seedRevisionSpecOnce(): Promise<{
  seeded: boolean;
  alreadySeeded?: boolean;
  skipped?: boolean;
  reason?: string;
  seededAt?: string;
  summary?: Record<string, number>;
}> {
  if (mongoose.connection.readyState !== 1) {
    return {
      seeded: false,
      skipped: true,
      reason: 'MongoDB is not connected; skipping one-time seed.',
    };
  }

  const existingMarker = await SeedMarker.findOne({ key: REVISION_SEED_KEY }).lean();
  if (existingMarker) {
    return {
      seeded: true,
      alreadySeeded: true,
      seededAt: new Date(existingMarker.seededAt).toISOString(),
      summary: existingMarker.summary || {},
    };
  }

  // ==================== MODULE 1: ONLINE PUJA ====================
  const pujaCats = await Promise.all([
    upsertCategory('puja', { name: 'Shiva & Rudra', slug: 'shiva-rudra', sortOrder: 1 }),
    upsertCategory('puja', { name: 'Maa Shakti', slug: 'maa-shakti', sortOrder: 2 }),
    upsertCategory('puja', { name: 'Navagraha & Shanti', slug: 'navagraha-shanti', sortOrder: 3 }),
    upsertCategory('puja', { name: 'Prosperity & Vastu', slug: 'prosperity-vastu', sortOrder: 4 }),
  ]);

  const pujaPkgs = await Promise.all([
    upsertPackage('puja', {
      packageName: 'Single Devotee Sankalp',
      price: 599,
      image: '/pujas/single_pkg.jpg',
      packageDescription: '<p><b>Personalized Sankalp</b> for 1 devotee name & gotra during live temple ritual with video proof.</p>',
      devoteeCount: 1,
      packageBadge: 'Individual',
      sortOrder: 1,
    }),
    upsertPackage('puja', {
      packageName: 'Couple Sankalp Puja',
      price: 999,
      image: '/pujas/couple_pkg.jpg',
      packageDescription: '<p><b>Joint Sankalp</b> for spouse/partner names, guided Archana, and priority temple Prasad blessing.</p>',
      devoteeCount: 2,
      packageBadge: 'Most Offered',
      sortOrder: 2,
    }),
    upsertPackage('puja', {
      packageName: 'Family Samuhik Sankalp',
      price: 1599,
      image: '/pujas/family_pkg.jpg',
      packageDescription: '<p>Includes up to <b>4 family members</b>, dedicated purohit call, and energized Raksha Sutra Prasad delivery.</p>',
      devoteeCount: 4,
      packageBadge: 'Best Value',
      sortOrder: 3,
    }),
  ]);

  const pujaAddOns = await Promise.all([
    upsertAddOn('puja', {
      name: 'Deep Daan & Akhand Jyoti',
      image: '/pujas/deep_daan.jpg',
      description: 'Lighting an earthen ghee lamp in your family name at the temple sanctum.',
      price: 151,
      badge: 'Popular',
    }),
    upsertAddOn('puja', {
      name: 'Brahmin Bhojan Dakshina',
      image: '/pujas/anna_daan.jpg',
      description: 'Sacred anna daan meal offered to temple priests on your behalf.',
      price: 351,
      badge: 'Auspicious',
    }),
    upsertAddOn('puja', {
      name: 'Consecrated Prasad Box Delivery',
      image: '/pujas/prasad_thali.jpg',
      description: 'Blessed dry-fruit prasad, kalava, and temple vibhuti delivered to your home.',
      price: 199,
      badge: 'Home Delivery',
    }),
  ]);

  let pujaGroup = await PujaAddOnGroup.findOne({ moduleType: 'puja', groupName: 'Temple Ritual Sevas' });
  if (!pujaGroup) {
    pujaGroup = await PujaAddOnGroup.create({
      moduleType: 'puja',
      groupName: 'Temple Ritual Sevas',
      addOnIds: [pujaAddOns[0]._id, pujaAddOns[1]._id],
      comboDiscountEnabled: true,
      discountType: 'percentage',
      discountValue: 20,
      badge: 'Save 20% Combo',
      active: true,
    });
  } else if (!pujaGroup.comboDiscountEnabled) {
    pujaGroup.comboDiscountEnabled = true;
    pujaGroup.discountType = 'percentage';
    pujaGroup.discountValue = 20;
    pujaGroup.badge = 'Save 20% Combo';
    await pujaGroup.save();
  }

  const existingPujaSettings = await PujaModuleSettings.findOne({ moduleType: 'puja' });
  const isPujaSettingsBlank =
    existingPujaSettings &&
    !existingPujaSettings.listPage?.pageTitle?.trim() &&
    !(existingPujaSettings.listPage?.steps?.length > 0) &&
    !(existingPujaSettings.detailsPage?.promiseSteps?.length > 0) &&
    !(existingPujaSettings.detailsPage?.faqs?.length > 0);
  if (!existingPujaSettings) {
    const defPujaSettings = getDefaultModuleSettings('puja');
    defPujaSettings.listPage.bannerUrl = '/assets/dashboard/online_puja_hero.jpg';
    await PujaModuleSettings.create(defPujaSettings);
  } else if (isPujaSettingsBlank) {
    const defPujaSettings = getDefaultModuleSettings('puja');
    defPujaSettings.listPage.bannerUrl = '/assets/dashboard/online_puja_hero.jpg';
    await PujaModuleSettings.findOneAndUpdate(
      { moduleType: 'puja' },
      { $set: defPujaSettings },
      { upsert: true }
    );
  } else if (!existingPujaSettings.listPage?.bannerUrl) {
    existingPujaSettings.listPage.bannerUrl = '/assets/dashboard/online_puja_hero.jpg';
    await existingPujaSettings.save();
  }

  const pujaItemsSeed = [
    {
      pujaId: 'rev-puja-mahamrityunjaya',
      moduleType: 'puja' as const,
      title: 'Mahamrityunjaya Jaap & Rudrabhishek',
      shortDescription: 'Sacred Kashi Vedic chanting for health, protection & inner peace',
      subtitle: 'Kashi Vishwanath Dham, Varanasi',
      category: pujaCats[0].name,
      categoryId: pujaCats[0]._id,
      cover: '/assets/dashboard/mahamrityunjaya_puja.jpg',
      images: [
        '/assets/dashboard/mahamrityunjaya_puja.jpg',
        '/pujas/deep_daan.jpg',
        '/pujas/prasad_thali.jpg',
      ],
      description:
        '<h3>About This Vedic Ritual</h3><p>Performed by Kashi Acharyas following <b>Shukla Yajurveda</b> traditions with 11,000 Mahamrityunjaya mantra japa and Rudrabhishek.</p><ul><li>Personalized Sankalp with your Gotra</li><li>Live priest invocation & recorded proof video</li></ul>',
      inclusions:
        '<ul><li>Verified Kashi Temple Purohit</li><li>Sacred Belpatra, Panchamrit & Dhatura offerings</li><li>HD Sankalp & Aarti Video Upload</li></ul>',
      supportWhatsApp: '+91 98765 43210',
      associatedPandit: 'Acharya Vishwanath Shastri',
      packageIds: pujaPkgs.map((p) => p._id),
      pujaDate: futureDateIso(10),
      bookingDeadline: futureDateIso(9),
      templeDeity: 'Lord Shiva',
      templeName: 'Kashi Vishwanath Dham',
      location: 'Varanasi, Uttar Pradesh',
      templeImage: '/assets/dashboard/shiva_hero_banner.jpg',
      aboutTemple:
        '<p>One of the twelve sacred <b>Jyotirlingas</b> situated on the western bank of the holy river Ganga in Varanasi.</p>',
      durationMinutes: 90,
      benefits: [
        'Alleviates health anxiety and chronic stress',
        'Shields devotees from negative planetary transits',
        'Fosters spiritual clarity, longevity, and family harmony',
      ],
      featuredOnHome: true,
      addOnGroupIds: [pujaGroup._id],
      addOnIds: [pujaAddOns[2]._id],
      startsFrom: 599,
      visibility: 'Published' as const,
      publishing: { showInFeatured: true, acceptBookings: true, listingStatus: 'Published' },
    },
    {
      pujaId: 'rev-puja-baglamukhi',
      moduleType: 'puja' as const,
      title: 'Maa Baglamukhi Shatru Nashak Puja',
      shortDescription: 'Invoke Siddha Pitambara Maa for victory, courage & legal relief',
      subtitle: 'Baglamukhi Siddha Peeth, Nalkheda',
      category: pujaCats[1].name,
      categoryId: pujaCats[1]._id,
      cover: '/assets/dashboard/maa_kali_puja.jpg',
      images: ['/assets/dashboard/maa_kali_puja.jpg', '/pujas/red_chunri.jpg'],
      description:
        '<p>Dedicated <b>Pitambara Devi Anushthan</b> using turmeric mala and yellow flower offerings at Nalkheda Siddha Peeth.</p>',
      inclusions: '<ul><li>Haldi Mala Havan</li><li>Maa Pitambara Chunri Arpan</li><li>Sankalp Video Proof</li></ul>',
      supportWhatsApp: '+91 98765 43210',
      associatedPandit: 'Pt. Rameshwar Dubey',
      packageIds: pujaPkgs.slice(0, 2).map((p) => p._id),
      pujaDate: futureDateIso(15),
      bookingDeadline: futureDateIso(14),
      templeDeity: 'Maa Baglamukhi',
      templeName: 'Maa Baglamukhi Temple',
      location: 'Nalkheda, Madhya Pradesh',
      templeImage: '/pujas/maa_tara.jpg',
      aboutTemple: '<p>Ancient swayambhu Shakti Peeth located on the banks of river Lakhunder.</p>',
      durationMinutes: 75,
      benefits: [
        'Overcomes obstacles in career and disputes',
        'Bestows speech mastery and decisive confidence',
      ],
      featuredOnHome: false,
      addOnGroupIds: [pujaGroup._id],
      addOnIds: [],
      startsFrom: 599,
      visibility: 'Published' as const,
      publishing: { showInFeatured: false, acceptBookings: true, listingStatus: 'Published' },
    },
    {
      pujaId: 'rev-puja-shani-closed',
      moduleType: 'puja' as const,
      title: 'Shani Shanti Tel Abhishek (Past Slot Demo)',
      shortDescription: 'Sample past-deadline ritual demonstrating Booking Closed UI state',
      subtitle: 'Shani Shingnapur Dham, Maharashtra',
      category: pujaCats[2].name,
      categoryId: pujaCats[2]._id,
      cover: '/assets/dashboard/lakshmi_puja.jpg',
      images: ['/assets/dashboard/lakshmi_puja.jpg'],
      description: '<p>Saturday Shani Tailabhishekam for Sade Sati relief (sample past-deadline test card).</p>',
      inclusions: '<p>Sesame oil abhishekam and Hanuman Chalisa path.</p>',
      supportWhatsApp: '+91 98765 43210',
      packageIds: [pujaPkgs[0]._id],
      pujaDate: pastDateIso(1),
      bookingDeadline: pastDateIso(2),
      templeDeity: 'Lord Shani',
      templeName: 'Shani Shingnapur Temple',
      location: 'Ahmednagar, Maharashtra',
      durationMinutes: 45,
      benefits: ['Calms Shani Sade Sati & Dhaiya effects'],
      featuredOnHome: false,
      addOnGroupIds: [],
      addOnIds: [pujaAddOns[0]._id],
      startsFrom: 599,
      visibility: 'Published' as const,
      publishing: { showInFeatured: false, acceptBookings: true, listingStatus: 'Published' },
    },
    {
      pujaId: 'rev-puja-mahalakshmi',
      moduleType: 'puja' as const,
      title: 'Ashta Lakshmi Shri Suktam Prosperity Puja',
      shortDescription: 'Traditional Panchopachar puja & Shree Yantra abhishek for abundance and stability',
      subtitle: 'Kolhapur Mahalakshmi Shakti Peeth',
      category: pujaCats[3].name,
      categoryId: pujaCats[3]._id,
      cover: '/assets/dashboard/lakshmi_puja.jpg',
      images: ['/assets/dashboard/lakshmi_puja.jpg', '/pujas/deep_daan.jpg'],
      description:
        '<h3>About This Lakshmi Seva</h3><p>Sacred <b>16-verse Rigvedic Shri Suktam recitation</b> paired with Lotus flower archana and Kumkum abhishek for harmonious growth.</p>',
      inclusions: '<ul><li>Shri Suktam 108 recitations</li><li>Ghee lamp & lotus arpan</li><li>Video prasad blessing link</li></ul>',
      supportWhatsApp: '+91 98765 43210',
      associatedPandit: 'Acharya Harish Kulkarni',
      packageIds: pujaPkgs.map((p) => p._id),
      pujaDate: futureDateIso(11),
      bookingDeadline: futureDateIso(10),
      templeDeity: 'Maa Mahalakshmi',
      templeName: 'Ambabai Mahalakshmi Temple',
      location: 'Kolhapur, Maharashtra',
      templeImage: '/assets/dashboard/lakshmi_puja.jpg',
      aboutTemple: '<p>One of the auspicious Shakti Peethas revered across India for prosperity and grace.</p>',
      durationMinutes: 65,
      benefits: [
        'Attracts steady livelihood and business clarity',
        'Brings auspicious harmony to new ventures and homes',
      ],
      featuredOnHome: true,
      addOnGroupIds: [pujaGroup._id],
      addOnIds: [pujaAddOns[2]._id],
      startsFrom: 599,
      visibility: 'Featured' as const,
      publishing: { showInFeatured: true, acceptBookings: true, listingStatus: 'Published' },
    },
  ];

  for (const item of pujaItemsSeed) {
    const exists = await PujaConfig.findOne({ pujaId: item.pujaId });
    if (!exists) {
      await PujaConfig.create(item);
    }
  }

  // ==================== MODULE 2: CHADHAVA & SUBSCRIPTIONS ====================
  const chadCats = await Promise.all([
    upsertCategory('chadhava', { name: 'Gau Seva', slug: 'gau-seva', sortOrder: 1 }),
    upsertCategory('chadhava', { name: 'Aarti & Deep Daan', slug: 'aarti-deep-daan', sortOrder: 2 }),
    upsertCategory('chadhava', { name: 'Temple Bhog Seva', slug: 'temple-bhog-seva', sortOrder: 3 }),
    upsertCategory('chadhava', { name: 'Vastra & Shringar', slug: 'vastra-shringar', sortOrder: 4 }),
  ]);

  const existingChadSettings = await PujaModuleSettings.findOne({ moduleType: 'chadhava' });
  const isChadSettingsBlank =
    existingChadSettings &&
    !existingChadSettings.listPage?.pageTitle?.trim() &&
    !(existingChadSettings.listPage?.steps?.length > 0) &&
    !(existingChadSettings.detailsPage?.promiseSteps?.length > 0) &&
    !(existingChadSettings.detailsPage?.faqs?.length > 0);
  if (!existingChadSettings) {
    const defChadSettings = getDefaultModuleSettings('chadhava');
    defChadSettings.listPage.bannerUrl = '/assets/dashboard/chadhava.jpg';
    await PujaModuleSettings.create(defChadSettings);
  } else if (isChadSettingsBlank) {
    const defChadSettings = getDefaultModuleSettings('chadhava');
    defChadSettings.listPage.bannerUrl = '/assets/dashboard/chadhava.jpg';
    await PujaModuleSettings.findOneAndUpdate(
      { moduleType: 'chadhava' },
      { $set: defChadSettings },
      { upsert: true }
    );
  } else if (!existingChadSettings.listPage?.bannerUrl) {
    existingChadSettings.listPage.bannerUrl = '/assets/dashboard/chadhava.jpg';
    await existingChadSettings.save();
  }

  const chadItemsSeed = [
    {
      pujaId: 'rev-chad-divine-raksha',
      moduleType: 'chadhava' as const,
      title: 'Divine Raksha Chadhava',
      shortDescription: 'For Protection & Eternal Blessings — Offer Gau Seva & Temple Daan in Vrindavan',
      subtitle: 'Vrindavan Dham Gaushala & Temple',
      category: chadCats[0].name,
      categoryId: chadCats[0]._id,
      cover: '/assets/dashboard/chadhava.jpg',
      images: ['/assets/dashboard/chadhava.jpg', '/pujas/anna_daan.jpg', '/pujas/deep_daan.jpg'],
      description:
        '<h3>About Divine Raksha Chadhava</h3><p>Offer sacred fodder for <b>Gaushala cows</b> and sanctum offerings in Vrindavan Dham for shield against difficulties and abundant Punya.</p>',
      inclusions:
        '<ul><li>Dedicated Gau Seva & temple arpan in your name</li><li>Flexible one-time or recurring seva quantities</li><li>Darshan photo/video proof in My Offerings</li></ul>',
      supportWhatsApp: '+91 98765 43210',
      packageIds: [],
      pujaDate: futureDateIso(4),
      bookingDeadline: futureDateIso(3),
      templeDeity: 'Gau Mata & Banke Bihari',
      templeName: 'Vrindavan Dham Gaushala',
      location: 'Vrindavan, Uttar Pradesh',
      templeImage: '/pujas/anna_daan.jpg',
      aboutTemple: '<p>Revered Vrindavan sanctuary serving rescued cows and daily Annakshetra prasad.</p>',
      durationMinutes: 30,
      benefits: [
        'For Protection & Eternal Blessings',
        'Supports flexible monthly or one-time temple offerings',
      ],
      featuredOnHome: true,
      addOnGroupIds: [],
      addOnIds: [],
      oneTimeEnabled: true,
      oneTimePrice: 131,
      subscriptionEnabled: true,
      subscriptionPrice: 101,
      billingCycle: 'Monthly' as const,
      subscriptionBadge: 'Most Popular',
      startsFrom: 101,
      visibility: 'Featured' as const,
      publishing: { showInFeatured: true, acceptBookings: true, listingStatus: 'Published' },
    },
    {
      pujaId: 'rev-chad-ganga-aarti',
      moduleType: 'chadhava' as const,
      title: 'Ganga Aarti Deep Daan & Gau Seva',
      shortDescription: 'Offer sacred lamps on Haridwar ghats & nourish temple cows every month',
      subtitle: 'Har Ki Pauri, Haridwar',
      category: chadCats[1].name,
      categoryId: chadCats[1]._id,
      cover: '/pujas/deep_daan.jpg',
      images: ['/pujas/deep_daan.jpg', '/pujas/anna_daan.jpg', '/assets/dashboard/chadhava.jpg'],
      description:
        '<h3>About This Sacred Chadhava</h3><p>Combine traditional <b>Maa Ganga Deep Daan</b> with daily Gau Seva fodder offerings performed in your name.</p>',
      inclusions:
        '<ul><li>Chadhava basket & earthen diyas</li><li>Gaushala fodder seva confirmation</li><li>Video clip delivered in My Offerings</li></ul>',
      supportWhatsApp: '+91 98765 43210',
      packageIds: [],
      pujaDate: futureDateIso(6),
      bookingDeadline: futureDateIso(5),
      templeDeity: 'Maa Ganga & Kamdhenu',
      templeName: 'Har Ki Pauri Ghat Temple',
      location: 'Haridwar, Uttarakhand',
      templeImage: '/pujas/deep_daan.jpg',
      aboutTemple: '<p>Sacred ghat on the banks of the Ganges where evening Sandhya Aarti illuminates the waters daily.</p>',
      durationMinutes: 40,
      benefits: [
        'Generates timeless Punya through Gau Seva & Anna Daan',
        'Supports flexible recurring devotion with anytime cancellation',
      ],
      featuredOnHome: true,
      addOnGroupIds: [],
      addOnIds: [],
      oneTimeEnabled: true,
      oneTimePrice: 251,
      subscriptionEnabled: true,
      subscriptionPrice: 201,
      billingCycle: 'Monthly' as const,
      subscriptionBadge: 'Save 20% Monthly',
      startsFrom: 201,
      visibility: 'Featured' as const,
      publishing: { showInFeatured: true, acceptBookings: true, listingStatus: 'Published' },
    },
    {
      pujaId: 'rev-chad-hanuman-sindoor',
      moduleType: 'chadhava' as const,
      title: 'Sankat Mochan Hanuman Sindoor Chadhava',
      shortDescription: 'Tuesday & Saturday Sindoor Chola + Chameli oil offering in Varanasi',
      subtitle: 'Sankat Mochan Mandir, Varanasi',
      category: chadCats[3].name,
      categoryId: chadCats[3]._id,
      cover: '/pujas/red_chunri.jpg',
      images: ['/pujas/red_chunri.jpg', '/pujas/prasad_thali.jpg'],
      description:
        '<p>Offer sacred saffron Sindoor, Chameli oil, and Tulsi garland at Lord Hanuman sanctum for fearless strength.</p>',
      inclusions: '<p>Sanctum Sindoor arpan and Besan Ladoo bhog.</p>',
      supportWhatsApp: '+91 98765 43210',
      packageIds: [],
      pujaDate: futureDateIso(8),
      bookingDeadline: futureDateIso(7),
      templeDeity: 'Lord Hanuman',
      templeName: 'Sankat Mochan Hanuman Temple',
      location: 'Varanasi, Uttar Pradesh',
      benefits: ['Removes fear, obstacles, and Mangal dosha afflictions'],
      featuredOnHome: true,
      addOnGroupIds: [],
      addOnIds: [],
      oneTimeEnabled: true,
      oneTimePrice: 501,
      subscriptionEnabled: true,
      subscriptionPrice: 421,
      billingCycle: 'Weekly' as const,
      subscriptionBadge: 'Weekly Blessing',
      startsFrom: 421,
      visibility: 'Featured' as const,
      publishing: { showInFeatured: true, acceptBookings: true, listingStatus: 'Published' },
    },
    {
      pujaId: 'rev-chad-kashi-annadan',
      moduleType: 'chadhava' as const,
      title: 'Kashi Annakshetra Maha Bhog Seva',
      shortDescription: 'Sponsor sanctified temple kitchen meals for sadhus and visiting devotees',
      subtitle: 'Kashi Annapurna Dham, Varanasi',
      category: chadCats[2].name,
      categoryId: chadCats[2]._id,
      cover: '/pujas/prasad_thali.jpg',
      images: ['/pujas/prasad_thali.jpg', '/pujas/anna_daan.jpg'],
      description:
        '<p>Offer <b>Annakshetra Bhog Chadhava</b> at Kashi Annapurna Temple so nourishment and Maa Annapurna blessings flow through your household.</p>',
      inclusions: '<p>Full sattvic thali bhog sponsorship and temple sankalp acknowledgement.</p>',
      supportWhatsApp: '+91 98765 43210',
      packageIds: [],
      pujaDate: futureDateIso(12),
      bookingDeadline: futureDateIso(11),
      templeDeity: 'Maa Annapurna',
      templeName: 'Kashi Annapurna Mandir',
      location: 'Varanasi, Uttar Pradesh',
      benefits: ['Bestows abundance, gratitude, and freedom from scarcity'],
      featuredOnHome: false,
      addOnGroupIds: [],
      addOnIds: [],
      oneTimeEnabled: true,
      oneTimePrice: 151,
      subscriptionEnabled: false,
      subscriptionPrice: 0,
      billingCycle: 'Monthly' as const,
      subscriptionBadge: '',
      startsFrom: 151,
      visibility: 'Published' as const,
      publishing: { showInFeatured: false, acceptBookings: true, listingStatus: 'Published' },
    },
  ];

  for (const item of chadItemsSeed) {
    const exists = await PujaConfig.findOne({ pujaId: item.pujaId });
    if (!exists) {
      await PujaConfig.create(item);
    }
  }

  // Seed sample Puja & Chadhava bookings for demo inspection if missing
  const existingPujaBooking = await PujaBooking.findOne({
    userId: 'default_user',
    pujaId: 'rev-puja-mahamrityunjaya',
  }).lean();
  if (!existingPujaBooking) {
    await PujaBooking.create({
      moduleType: 'puja',
      pujaId: 'rev-puja-mahamrityunjaya',
      userId: 'default_user',
      pujaTitle: 'Mahamrityunjaya Jaap & Rudrabhishek',
      templeLocation: 'Kashi Vishwanath Dham, Varanasi, Uttar Pradesh',
      pujaDate: futureDateIso(10),
      selectedPackage: {
        id: String(pujaPkgs[0]._id),
        name: pujaPkgs[0].packageName,
        devoteeCount: 1,
        price: 599,
      },
      devotees: [{ name: 'Demo Devotee', gender: 'Male', gotra: 'Kashyap' }],
      contactDetails: { phone: '+91 98765 43210', email: 'devotee@rudhvi.app' },
      optionalSevas: [],
      totalAmount: 599,
      status: 'confirmed',
    });
  }

  const existingChadBooking = await PujaBooking.findOne({
    userId: 'default_user',
    pujaId: 'rev-chad-divine-raksha',
  }).lean();
  if (!existingChadBooking) {
    await PujaBooking.create({
      moduleType: 'chadhava',
      pujaId: 'rev-chad-divine-raksha',
      userId: 'default_user',
      pujaTitle: 'Divine Raksha Chadhava',
      templeLocation: 'Vrindavan Dham Gaushala, Vrindavan, Uttar Pradesh',
      pujaDate: futureDateIso(4),
      selectedPackage: {
        id: 'rev-chad-divine-raksha',
        name: 'Divine Raksha Chadhava x1',
        devoteeCount: 1,
        price: 101,
      },
      selectedPackages: [
        {
          id: 'rev-chad-divine-raksha',
          name: 'Divine Raksha Chadhava',
          devoteeCount: 1,
          price: 101,
          quantity: 1,
          purchaseType: 'subscription',
          billingCycle: 'Monthly',
        },
      ],
      devotees: [{ name: 'Demo Devotee', gender: 'Male', gotra: 'Bharadwaj' }],
      contactDetails: { phone: '+91 98765 43210', email: 'devotee@rudhvi.app' },
      optionalSevas: [],
      totalAmount: 101,
      status: 'confirmed',
    });
  }

  // Seed 1 sample active Chadhava subscription for default devotee view verification
  const existingSub = await ChadhavaSubscription.findOne({
    userId: 'default_user',
    chadhavaId: 'rev-chad-ganga-aarti',
    status: 'active',
  }).lean();
  if (!existingSub) {
    await ChadhavaSubscription.create({
      subscriptionId: 'SUB-DEMO-GANGA-01',
      userId: 'default_user',
      customerName: 'Demo Devotee',
      customerPhone: '+91 98765 43210',
      chadhavaId: 'rev-chad-ganga-aarti',
      chadhavaTitle: 'Ganga Aarti Deep Daan & Gau Seva',
      chadhavaImage: '/pujas/deep_daan.jpg',
      packageId: 'rev-chad-ganga-aarti',
      packageName: 'Monthly Chadhava',
      quantity: 1,
      unitPrice: 201,
      totalPerCycle: 201,
      billingCycle: 'Monthly',
      status: 'active',
      nextBillingDate: computeNextBillingDate('Monthly'),
      startedAt: new Date(),
    });
  }

  // ==================== MODULE 3: STORE SETTINGS, PRODUCTS & COUPONS ====================
  const existingStoreSettings = await StoreSettings.findOne({ key: 'default' }).lean();
  const defaultStore = getDefaultStoreSettings();
  if (!existingStoreSettings) {
    await StoreSettings.create({
      ...defaultStore,
      pincodeRules: [
        ...defaultStore.pincodeRules,
        {
          id: 'pin-blocked-demo',
          label: 'Remote Blocked Test Zone',
          pinPrefix: '',
          exactPins: ['999999'],
          serviceable: false,
          etaDays: 0,
          etaText: 'Currently not serviceable',
        },
      ],
    });
  } else if (
    !Array.isArray(existingStoreSettings.pincodeRules) ||
    !existingStoreSettings.pincodeRules.some((r: any) => (r.exactPins || []).includes('999999'))
  ) {
    await StoreSettings.updateOne(
      { key: 'default' },
      {
        $push: {
          pincodeRules: {
            id: 'pin-blocked-demo',
            label: 'Remote Blocked Test Zone',
            pinPrefix: '',
            exactPins: ['999999'],
            serviceable: false,
            etaDays: 0,
            etaText: 'Currently not serviceable',
          },
        },
      }
    );
  }

  // Products: seed companion item first for Recommended Products linking
  let companionProd = await Product.findOne({ sku: 'REV-SAM-001' });
  if (!companionProd) {
    companionProd = await Product.create({
      title: 'Pure Kesar Ashtagandha Kumkum Tin',
      subtitle: 'Saffron & sandalwood tilak paste for daily worship',
      brand: 'Rudhvi Originals',
      category: 'samagri',
      sku: 'REV-SAM-001',
      price: 249,
      originalPrice: 349,
      discountPercentage: 29,
      inStock: true,
      stockCount: 120,
      badge: 'Pure',
      rating: 4.9,
      reviewCount: 84,
      imageUrl: '/assets/shop/samagri.jpg',
      images: ['/assets/shop/samagri.jpg', '/assets/shop/havan_samagri.jpg'],
      productDetails:
        '<p>Authentic Kashi Ashtagandha blended with pure Kashmiri saffron and Mysore sandalwood powder.</p>',
      variants: [
        { id: 'v-sam-50', label: '50g Brass Tin', weight: '50g', price: 249, originalPrice: 349, inStock: true },
        { id: 'v-sam-100', label: '100g Family Pack', weight: '100g', price: 429, originalPrice: 599, inStock: true },
      ],
      isBestSeller: false,
      isRitualEssential: true,
    });
  }

  let yantraProd = await Product.findOne({ sku: 'REV-KIT-001' });
  if (!yantraProd) {
    yantraProd = await Product.create({
      title: 'Ashtadhatu Shri Yantra Meru Shree',
      subtitle: '8-metal geometric Vastu & prosperity altar yantra',
      brand: 'Rudhvi Sacred Craft',
      category: 'puja_kits',
      sku: 'REV-KIT-001',
      price: 1199,
      originalPrice: 1599,
      discountPercentage: 25,
      inStock: true,
      stockCount: 35,
      badge: 'Vedic Certified',
      rating: 4.9,
      reviewCount: 142,
      imageUrl: '/assets/shop/brass_thali.jpg',
      images: ['/assets/shop/brass_thali.jpg', '/assets/shop/brass_diya.jpg', '/assets/shop/gangajal.jpg'],
      productDetails:
        '<h3>Meru Prishtha Shri Yantra</h3><p>Crafted in sacred <b>Ashtadhatu alloy</b> and energized through Shri Suktam homam.</p><ul><li>Ideal for home altar & office desk</li><li>Includes step-by-step sthapana booklet</li></ul>',
      variants: [
        { id: 'v-yan-3', label: '3 Inch Compact', size: '3 in', weight: '180g', price: 1199, originalPrice: 1599, inStock: true },
        { id: 'v-yan-5', label: '5 Inch Temple Size', size: '5 in', weight: '420g', price: 1899, originalPrice: 2499, inStock: true },
      ],
      addOnOffers: [
        {
          id: 'ao-ganga-1',
          title: 'Haridwar Gangajal 250ml Bottle',
          imageUrl: '/assets/shop/gangajal.jpg',
          originalPrice: 149,
          offerPrice: 49,
          isFree: false,
        },
      ],
      shippingInfo: 'Dispatched within 24 hours with cushioned temple brass care kit.',
      returnWarranty: '7-day damage replacement + lifetime authenticity guarantee.',
      recommendedProductIds: [String(companionProd._id)],
      reviews: [
        {
          id: 'rev-yan-1',
          userName: 'Rajeshwari Iyer',
          rating: 5,
          type: 'text',
          text: 'Heavy craftsmanship and crisp geometric lotus petals. Energized card included inside.',
        },
      ],
      faqs: [
        {
          id: 'faq-yan-1',
          question: 'Which direction should Shri Yantra face?',
          answer: 'Place on a red velvet cloth facing East or North-East in your puja room.',
        },
      ],
      isBestSeller: true,
      isRitualEssential: true,
    });
  }

  let rudraProd = await Product.findOne({ sku: 'REV-RUD-001' });
  if (!rudraProd) {
    rudraProd = await Product.create({
      title: '5 Mukhi Nepal Rudraksha Siddh Mala',
      subtitle: 'Lab-certified 108 beads energized for meditation & calm',
      brand: 'Rudhvi Originals',
      category: 'rudraksha',
      sku: 'REV-RUD-001',
      price: 599,
      originalPrice: 899,
      discountPercentage: 33,
      inStock: true,
      stockCount: 85,
      badge: 'Best Seller',
      rating: 4.9,
      reviewCount: 418,
      imageUrl: '/assets/shop/rudraksha_mala.jpg',
      images: ['/assets/shop/rudraksha_mala.jpg', '/assets/shop/chakra_bracelet.jpg', '/assets/shop/crystals.jpg'],
      productDetails:
        '<h3>Genuine Nepal Panchmukhi Rudraksha</h3><p>Hand-knotted silk-thread <b>108+1 bead mala</b> tested for natural mukhi grooves and Prana Pratishtha energized at Kashi.</p><ul><li>X-Ray lab certificate enclosed</li><li>Safe for daily wearing & mantra japa</li></ul>',
      variants: [
        { id: 'v-rud-6mm', label: '6mm Daily Wear', size: '6mm', weight: '32g', price: 599, originalPrice: 899, inStock: true, imageUrl: '/assets/shop/rudraksha_mala.jpg' },
        { id: 'v-rud-8mm', label: '8mm Energized', size: '8mm', weight: '48g', price: 799, originalPrice: 1199, inStock: true, imageUrl: '/assets/shop/rudraksha_mala.jpg' },
        { id: 'v-rud-10mm', label: '10mm Silver Capped', size: '10mm', weight: '65g', price: 1299, originalPrice: 1699, inStock: false, imageUrl: '/assets/shop/chakra_bracelet.jpg' },
      ],
      addOnOffers: [
        {
          id: 'ao-rud-free',
          title: 'Kashi Bhasma Vibhuti Pouch',
          imageUrl: '/assets/shop/samagri.jpg',
          originalPrice: 99,
          offerPrice: 0,
          isFree: true,
        },
        {
          id: 'ao-rud-box',
          title: 'Velvet Brass Keepsake Box',
          imageUrl: '/assets/shop/brass_thali.jpg',
          originalPrice: 249,
          offerPrice: 99,
          isFree: false,
        },
      ],
      shippingInfo: 'Dispatched within 24 hours. Free express shipping on orders ₹499+.',
      returnWarranty: '7-day easy return/replacement + lab authenticity certificate included.',
      recommendedProductIds: [String(yantraProd._id), String(companionProd._id)],
      reviews: [
        {
          id: 'rev-rud-1',
          userName: 'Vikramaditya Joshi',
          rating: 5,
          type: 'text',
          text: 'Every bead is uniform with a genuine certificate. Very soothing during morning japa.',
        },
        {
          id: 'rev-rud-2',
          userName: 'Meera Nair',
          rating: 5,
          type: 'text',
          text: 'Got the 8mm variant with free Vibhuti pouch. Fast 2-day delivery to Bengaluru!',
        },
      ],
      faqs: [
        {
          id: 'faq-rud-1',
          question: 'Can anyone wear a 5 Mukhi Rudraksha?',
          answer: 'Yes, 5 Mukhi Rudraksha represents Kalagni Rudra and suits seekers of all ages.',
        },
        {
          id: 'faq-rud-2',
          question: 'How should I care for the mala?',
          answer: 'Remove before bathing with chemical soaps and lightly condition with sandalwood oil monthly.',
        },
      ],
      isBestSeller: true,
      isRitualEssential: true,
    });
  }

  // Coupons covering all Spec 3.2 rules
  const couponsSeed = [
    {
      code: 'SAVE20',
      discountType: 'percentage',
      discountValue: 20,
      maxDiscountCap: 250,
      minOrderValue: 499,
      appliesTo: 'all_products',
      totalUsageLimit: 500,
      perUserUsageLimit: 3,
      userEligibility: 'all',
      active: true,
      offerType: 'Percentage off (%)',
      maxDiscount: 250,
      minOrder: 499,
      campaignActive: true,
    },
    {
      code: 'FLAT150',
      discountType: 'flat',
      discountValue: 150,
      minOrderValue: 799,
      appliesTo: 'all_products',
      totalUsageLimit: 300,
      perUserUsageLimit: 2,
      userEligibility: 'all',
      active: true,
      offerType: 'Flat amount off (₹)',
      minOrder: 799,
      campaignActive: true,
    },
    {
      code: 'FREEGIFT',
      discountType: 'free_product',
      discountValue: 0,
      freeProductId: String(companionProd._id),
      freeProductTitle: 'Complimentary Velvet Puja Mat & Kumkum',
      freeProductImage: '/assets/shop/samagri.jpg',
      minOrderValue: 500,
      appliesTo: 'all_products',
      userEligibility: 'all',
      active: true,
      offerType: 'Free product',
      campaignActive: true,
    },
    {
      code: 'FREESHIP',
      discountType: 'free_shipping',
      discountValue: 0,
      minOrderValue: 199,
      appliesTo: 'all_products',
      userEligibility: 'all',
      active: true,
      offerType: 'Free shipping',
      campaignActive: true,
    },
    {
      code: 'B2G1',
      discountType: 'buy_x_get_y',
      discountValue: 0,
      buyQty: 2,
      getQty: 1,
      minOrderValue: 0,
      appliesTo: 'all_products',
      userEligibility: 'all',
      active: true,
      offerType: 'Buy X Get Y',
      campaignActive: true,
    },
    {
      code: 'PUJA100',
      discountType: 'flat',
      discountValue: 100,
      minOrderValue: 499,
      appliesTo: 'pujas',
      userEligibility: 'all',
      active: true,
      offerType: 'Flat amount off (₹)',
      campaignActive: true,
    },
    {
      code: 'CHADHAVA50',
      discountType: 'flat',
      discountValue: 50,
      minOrderValue: 200,
      appliesTo: 'chadhava',
      userEligibility: 'all',
      active: true,
      offerType: 'Flat amount off (₹)',
      campaignActive: true,
    },
    {
      code: 'EXPIRED10',
      discountType: 'percentage',
      discountValue: 10,
      validTo: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
      appliesTo: 'all_products',
      userEligibility: 'all',
      active: true,
      offerType: 'Percentage off (%)',
      campaignActive: true,
    },
  ];

  for (const cp of couponsSeed) {
    const exists = await Coupon.findOne({ code: cp.code });
    if (!exists) {
      await Coupon.create(cp as any);
    }
  }

  const summary = {
    pujaCategories: pujaCats.length,
    pujaPackages: pujaPkgs.length,
    pujaAddOns: pujaAddOns.length,
    pujas: pujaItemsSeed.length,
    chadhavaCategories: chadCats.length,
    chadhavaItems: chadItemsSeed.length,
    products: 3,
    coupons: couponsSeed.length,
  };

  const marker = await SeedMarker.create({
    key: REVISION_SEED_KEY,
    seededAt: new Date(),
    summary,
  });

  return {
    seeded: true,
    alreadySeeded: false,
    seededAt: marker.seededAt.toISOString(),
    summary,
  };
}

/**
 * One-time idempotent migration moving Chadhavas from legacy attached packages to direct
 * one-time & subscription pricing stored right on each Chadhava item.
 */
export async function migrateChadhavaDirectPricing(): Promise<void> {
  if (mongoose.connection.readyState !== 1) return;
  const migrationKey = 'chadhava_direct_pricing_v1';
  const already = await SeedMarker.findOne({ key: migrationKey }).lean();
  if (already) return;

  const [chadDocs, legacyChadPkgs] = await Promise.all([
    PujaConfig.find({ moduleType: /^chadhava$/i }).lean(),
    PujaPackage.find({ moduleType: /^chadhava$/i }).lean(),
  ]);
  const pkgMap = new Map(legacyChadPkgs.map((p: any) => [String(p._id), p]));

  for (const doc of chadDocs) {
    const firstPkgId = Array.isArray(doc.packageIds) && doc.packageIds[0] ? String(doc.packageIds[0]) : '';
    const legacyPkg: any = firstPkgId ? pkgMap.get(firstPkgId) : null;
    const hasExplicitPricing =
      Number((doc as any).oneTimePrice || 0) > 0 ||
      (Boolean((doc as any).subscriptionEnabled) && Number((doc as any).subscriptionPrice || 0) > 0);

    if (!hasExplicitPricing) {
      const oneTimeEnabled = legacyPkg ? legacyPkg.oneTimeEnabled !== false : true;
      const oneTimePrice = Number(legacyPkg?.oneTimePrice ?? legacyPkg?.price ?? doc.startsFrom ?? 101);
      const subscriptionEnabled = Boolean(legacyPkg?.subscriptionEnabled);
      const subscriptionPrice = Number(legacyPkg?.subscriptionPrice || 0);
      const billingCycle = legacyPkg?.billingCycle || 'Monthly';
      const subscriptionBadge = legacyPkg?.subscriptionBadge || legacyPkg?.packageBadge || '';
      const candidates: number[] = [];
      if (subscriptionEnabled && subscriptionPrice > 0) candidates.push(subscriptionPrice);
      if (oneTimeEnabled && oneTimePrice >= 0) candidates.push(oneTimePrice);
      const nextStartsFrom = candidates.length > 0 ? Math.min(...candidates) : oneTimePrice;

      const updatedInclusions = String(doc.inclusions || '').replace(
        /Multiple packages & flexible quantities allowed/gi,
        'Flexible one-time or recurring seva quantities'
      );

      await PujaConfig.updateOne(
        { _id: doc._id },
        {
          $set: {
            oneTimeEnabled,
            oneTimePrice,
            subscriptionEnabled,
            subscriptionPrice,
            billingCycle,
            subscriptionBadge,
            startsFrom: nextStartsFrom,
            packageIds: [],
            addOnGroupIds: [],
            addOnIds: [],
            devoteeTypes: subscriptionEnabled ? 'One-Time • Subscription' : 'One-Time Chadhava',
            ...(updatedInclusions !== doc.inclusions ? { inclusions: updatedInclusions } : {}),
          },
        }
      );
    }
  }

  // Update legacy default Chadhava settings copy if untouched from previous seed
  await PujaModuleSettings.updateOne(
    {
      moduleType: 'chadhava',
      'listPage.helpModal.points.id': 'ch-help-1',
    },
    {
      $set: {
        'listPage.helpModal.points.$.title': 'Multiple Chadhavas & Custom Quantity',
        'listPage.helpModal.points.$.description': 'Combine multiple Chadhavas in one order with − / + steppers.',
      },
    }
  ).catch(() => null);

  await SeedMarker.create({
    key: migrationKey,
    seededAt: new Date(),
    summary: { migratedChadhavas: chadDocs.length },
  });
}

