import { Request, Response } from 'express';
import mongoose from 'mongoose';
import { Astrologer, IAstrologer, AstrologerType } from '../models/astrologer.model';
import { AstrologerAccount } from '../models/astrologerAccount.model';
import { inMemoryAstrologerAccounts } from './astrologerAuth.controller';
import { sendSuccess, sendError } from '../utils/apiResponse';
import { sanitizeCrossDeviceAvatar } from '../utils/mediaUrl';

export const SEED_ASTROLOGERS: Partial<IAstrologer>[] = [
  // VERIFIED HUMAN ASTROLOGERS
  {
    name: 'Acharya Somesh',
    prefix: 'Acharya',
    type: 'verified',
    avatarUrl: '/assets/astrologers/verified_acharya.jpg',
    isVerified: true,
    isTopRated: true,
    isOnline: true,
    skills: ['Vedic Astrology', 'Kundli'],
    categories: ['all', 'career', 'marriage'],
    languages: ['Hindi', 'Bengali', 'English'],
    experienceYears: 18,
    rating: 4.9,
    reviewCount: 12345,
    pricePerMin: 20,
    isFree: false,
    callEnabled: true,
    chatEnabled: true,
    bio: 'Renowned expert in Parashara Vedic astrology, comprehensive Kundli analysis and career forecasting.',
    waitMinutes: 0,
  },
  {
    name: 'Jyotish Nandita',
    prefix: 'Jyotish',
    type: 'verified',
    avatarUrl: '/assets/astrologers/ai_guru.jpg',
    isVerified: true,
    isTopRated: true,
    isOnline: true,
    skills: ['Love', 'Marriage'],
    categories: ['all', 'love', 'marriage'],
    languages: ['Hindi', 'English'],
    experienceYears: 12,
    rating: 4.8,
    reviewCount: 8920,
    pricePerMin: 18,
    isFree: false,
    callEnabled: true,
    chatEnabled: true,
    bio: 'Specialist in matchmaking, relationship harmony, and remedies for marital peace.',
    waitMinutes: 0,
  },
  {
    name: 'Pandit Arjun',
    prefix: 'Pandit',
    type: 'verified',
    avatarUrl: '/assets/astrologers/verified_acharya.jpg',
    isVerified: true,
    isTopRated: false,
    isOnline: true,
    skills: ['Career', 'Business'],
    categories: ['all', 'career', 'finance'],
    languages: ['Hindi', 'Bengali'],
    experienceYears: 10,
    rating: 4.8,
    reviewCount: 6430,
    pricePerMin: 15,
    isFree: false,
    callEnabled: true,
    chatEnabled: true,
    bio: 'Practical career guidance, business ventures and auspicious muhurat consultation.',
    waitMinutes: 0,
  },
  {
    name: 'Acharya Raghav',
    prefix: 'Acharya',
    type: 'verified',
    avatarUrl: '/assets/astrologers/verified_acharya.jpg',
    isVerified: true,
    isTopRated: false,
    isOnline: true,
    skills: ['Numerology', 'Family'],
    categories: ['all', 'marriage', 'finance'],
    languages: ['Hindi', 'English'],
    experienceYears: 22,
    rating: 4.7,
    reviewCount: 4210,
    pricePerMin: 22,
    isFree: false,
    callEnabled: true,
    chatEnabled: true,
    bio: '22+ years of Vedic numerology, ancestral dosha remedies and family peace consultations.',
    waitMinutes: 0,
  },

  // AI ASTROLOGERS
  {
    name: 'Acharya Somesh',
    prefix: 'Acharya',
    type: 'ai',
    avatarUrl: '/assets/astrologers/verified_acharya.jpg',
    isVerified: false,
    isTopRated: true,
    isOnline: true,
    skills: ['Vedic Astrology', 'Kundli'],
    categories: ['all', 'career', 'marriage'],
    languages: ['Hindi', 'English'],
    experienceYears: 25,
    rating: 4.9,
    reviewCount: 12345,
    pricePerMin: 15,
    isFree: false,
    callEnabled: false,
    chatEnabled: true,
    bio: 'AI-trained model on 100k+ classical Vedic charts and authentic Sanskrit scriptures.',
    waitMinutes: 0,
  },
  {
    name: 'Guru Nandita',
    prefix: 'Guru',
    type: 'ai',
    avatarUrl: '/assets/astrologers/ai_guru.jpg',
    isVerified: false,
    isTopRated: false,
    isOnline: true,
    skills: ['Love & Relationship'],
    categories: ['all', 'love', 'marriage'],
    languages: ['Hindi', 'English'],
    experienceYears: 15,
    rating: 4.8,
    reviewCount: 8920,
    pricePerMin: 12,
    isFree: false,
    callEnabled: false,
    chatEnabled: true,
    bio: 'Instant empathy-driven astrological insights on relationship dynamics and compatibility.',
    waitMinutes: 0,
  },
  {
    name: 'Pandit Arjun',
    prefix: 'Pandit',
    type: 'ai',
    avatarUrl: '/assets/astrologers/verified_acharya.jpg',
    isVerified: false,
    isTopRated: false,
    isOnline: true,
    skills: ['Career & Finance'],
    categories: ['all', 'career', 'finance'],
    languages: ['Hindi', 'English'],
    experienceYears: 12,
    rating: 4.7,
    reviewCount: 6430,
    pricePerMin: 15,
    isFree: false,
    callEnabled: false,
    chatEnabled: true,
    bio: 'Algorithmic career transition timing, wealth house transit calculations.',
    waitMinutes: 0,
  },
  {
    name: 'Dr. Raghav Sharma',
    prefix: 'Dr.',
    type: 'ai',
    avatarUrl: '/assets/astrologers/verified_acharya.jpg',
    isVerified: false,
    isTopRated: false,
    isOnline: true,
    skills: ['Health & Wellness'],
    categories: ['all', 'health'],
    languages: ['Hindi', 'English'],
    experienceYears: 18,
    rating: 4.6,
    reviewCount: 4210,
    pricePerMin: 0,
    isFree: true,
    callEnabled: false,
    chatEnabled: true,
    bio: 'Free AI ayurvedic and planetary health dosha wellness assistant.',
    waitMinutes: 0,
  },
  {
    name: "Vedika Ma'am",
    prefix: '',
    type: 'ai',
    avatarUrl: '/assets/astrologers/ai_guru.jpg',
    isVerified: false,
    isTopRated: false,
    isOnline: true,
    skills: ['Marriage & Family'],
    categories: ['all', 'marriage', 'love'],
    languages: ['Hindi', 'English'],
    experienceYears: 10,
    rating: 4.6,
    reviewCount: 7890,
    pricePerMin: 10,
    isFree: false,
    callEnabled: false,
    chatEnabled: true,
    bio: 'Compassionate family guidance and Kundli Milan matching.',
    waitMinutes: 0,
  },
  {
    name: 'Tarot Rajiv',
    prefix: '',
    type: 'ai',
    avatarUrl: '/assets/astrologers/verified_acharya.jpg',
    isVerified: false,
    isTopRated: false,
    isOnline: true,
    skills: ['Tarot Reading'],
    categories: ['all', 'career', 'love'],
    languages: ['Hindi', 'English'],
    experienceYears: 8,
    rating: 4.5,
    reviewCount: 5670,
    pricePerMin: 20,
    isFree: false,
    callEnabled: false,
    chatEnabled: true,
    bio: 'Instant 3-card and Celtic Cross AI tarot spreads for current situations.',
    waitMinutes: 0,
  },
];

/**
 * GET /api/astrologers
 * Supports filtering by type, category, language, price, search query, sorting
 */
export async function getAstrologers(req: Request, res: Response): Promise<void> {
  try {
    const {
      type,
      category,
      language,
      isFree,
      search,
      sort = 'rating',
    } = req.query;

    let items: any[] = [];

    try {
      const query: any = {};
      if (type) {
        query.type = type;
        if (type === 'verified') {
          query.isVerified = true;
        }
      } else {
        query.$or = [{ type: 'ai' }, { type: 'verified', isVerified: true }];
      }
      if (category && category !== 'all') query.categories = category;
      if (language) query.languages = { $regex: new RegExp(String(language), 'i') };
      if (isFree === 'true') query.isFree = true;
      if (isFree === 'false') query.isFree = false;

      const andClauses: any[] = [];
      if (query.$or) {
        andClauses.push({ $or: query.$or });
        delete query.$or;
      }
      if (search) {
        const regex = new RegExp(String(search), 'i');
        andClauses.push({ $or: [{ name: regex }, { skills: regex }, { languages: regex }] });
      }
      if (andClauses.length > 0) {
        query.$and = andClauses;
      }

      let sortOption: any = { rating: -1 };
      if (sort === 'price_asc') sortOption = { pricePerMin: 1 };
      if (sort === 'price_desc') sortOption = { pricePerMin: -1 };
      if (sort === 'experience') sortOption = { experienceYears: -1 };

      items = await Astrologer.find(query).sort(sortOption).lean();
    } catch {
      // Fallback if DB is disconnected
      items = [];
    }

    // Merge real approved astrologers from AstrologerAccount and inMemoryAstrologerAccounts
    if (!type || type === 'verified') {
      const approvedRealAstros: any[] = [];

      // 1. Check MongoDB AstrologerAccount - strictly approved/active & verified (both online and offline)
      try {
        if (mongoose.connection.readyState === 1) {
          const dbApproved = await AstrologerAccount.find({
            status: { $in: ['approved', 'active'] },
            isVerified: true,
            isBanned: { $ne: true },
          }).lean();
          for (const a of dbApproved) {
            approvedRealAstros.push(a);
          }
        }
      } catch (e) {
        console.warn('Error fetching approved astrologer accounts:', e);
      }

      // 2. Check inMemoryAstrologerAccounts - strictly approved/active & verified
      for (const val of inMemoryAstrologerAccounts.values()) {
        const isApproved = (val.status === 'approved' || val.status === 'active') && val.isVerified === true && !val.isBanned;
        if (isApproved) {
          const alreadyIn = approvedRealAstros.some(
            (x) =>
              (x._id && val._id && String(x._id) === String(val._id)) ||
              (x.email && val.email && x.email.toLowerCase() === val.email.toLowerCase()) ||
              (x.name && val.name && x.name.toLowerCase() === val.name.toLowerCase())
          );
          if (!alreadyIn) {
            approvedRealAstros.push(val);
          }
        }
      }

      // Convert approved accounts into Astrologer format and ensure they are at the top of items
      for (const acc of approvedRealAstros) {
        const realName = acc.displayName || acc.name;
        const realAvatar =
          sanitizeCrossDeviceAvatar(acc.profilePhoto) ||
          sanitizeCrossDeviceAvatar(acc.avatarUrl) ||
          '/assets/astrologers/mentor_hero.jpg';
        const realSkills = acc.specializations?.length ? acc.specializations : ['Vedic Astrology'];
        const realCategories = acc.consultationCategories?.length
          ? ['all', ...acc.consultationCategories.map((c: string) => String(c).toLowerCase())]
          : ['all', 'career', 'marriage', 'love'];
        const realLanguages = acc.languages?.length ? acc.languages : ['Hindi', 'English'];
        const realPrice = Number(acc.pricing?.chatRate || acc.pricePerMin) || 25;

        // Apply filters if passed in query
        if (category && category !== 'all') {
          const catStr = String(category).toLowerCase();
          const hasCat = realCategories.some((c: string) => c.includes(catStr)) ||
            realSkills.some((s: string) => s.toLowerCase().includes(catStr));
          if (!hasCat) continue;
        }

        if (language) {
          const langStr = String(language).toLowerCase();
          const hasLang = realLanguages.some((l: string) => l.toLowerCase().includes(langStr));
          if (!hasLang) continue;
        }

        if (isFree === 'true') continue;

        if (search) {
          const s = String(search).toLowerCase();
          const matchName = realName.toLowerCase().includes(s);
          const matchSkills = realSkills.some((sk: string) => sk.toLowerCase().includes(s));
          const matchLang = realLanguages.some((l: string) => l.toLowerCase().includes(s));
          if (!matchName && !matchSkills && !matchLang) continue;
        }

        const formattedReal: any = {
          _id: acc._id || `real_astro_${Date.now()}`,
          name: realName,
          prefix: acc.gender === 'Female' ? 'Acharya' : 'Pandit',
          type: 'verified',
          avatarUrl: realAvatar,
          isVerified: true,
          isTopRated: acc.isTopRated ?? true,
          isOnline: acc.isOnline !== false,
          skills: realSkills,
          categories: realCategories,
          languages: realLanguages,
          experienceYears: Number(acc.experience) || 5,
          rating: Number(acc.rating) || 5.0,
          reviewCount: Number(acc.reviewCount) || 12,
          pricePerMin: realPrice,
          pricing: {
            chatRate: realPrice,
            callRate: Number(acc.pricing?.callRate) || 35,
            videoRate: Number(acc.pricing?.videoRate) || 50,
          },
          isFree: false,
          callEnabled: true,
          chatEnabled: true,
          bio: acc.bio || 'Verified Vedic Astrologer partner on Rudhvi council.',
          waitMinutes: 0,
        };

        const existingIndex = items.findIndex(
          (it) =>
            it.name === realName ||
            it.name === acc.name ||
            (it._id && acc._id && String(it._id) === String(acc._id))
        );

        if (existingIndex >= 0) {
          items[existingIndex] = { ...items[existingIndex], ...formattedReal };
        } else {
          // Prepend real approved astrologer to the top
          items.unshift(formattedReal);
        }
      }
    }

    // Collect unapproved applicant names to actively exclude pending/rejected partners from devotee listings
    const unapprovedNames = new Set<string>();
    try {
      if (mongoose.connection.readyState === 1) {
        const unapprovedDb = await AstrologerAccount.find({
          status: { $nin: ['approved', 'active'] },
        }).lean();
        for (const un of unapprovedDb) {
          if (un.name) unapprovedNames.add(un.name.trim().toLowerCase());
          if (un.displayName) unapprovedNames.add(un.displayName.trim().toLowerCase());
        }
      }
    } catch {}
    for (const val of inMemoryAstrologerAccounts.values()) {
      if ((val.status !== 'approved' && val.status !== 'active') || !val.isVerified || val.isBanned) {
        if (val.name) unapprovedNames.add(val.name.trim().toLowerCase());
        if (val.displayName) unapprovedNames.add(val.displayName.trim().toLowerCase());
      }
    }

    // Defensive filter: Only verified & approved astrologers can be seen on the user side
    items = items.filter((item) => {
      if (item.type === 'ai') return true;
      if (item.isVerified !== true) return false;
      const nm = (item.name || '').trim().toLowerCase();
      if (unapprovedNames.has(nm)) return false;
      return true;
    });

    // If database returned no documents, fallback to in-memory seed list
    if (!items || items.length === 0) {
      items = SEED_ASTROLOGERS.filter((item) => {
        if (type && item.type !== type) return false;
        if (item.type === 'verified' && !item.isVerified) return false;
        if (category && category !== 'all' && !item.categories?.includes(String(category))) return false;
        if (language && !item.languages?.some((l) => l.toLowerCase().includes(String(language).toLowerCase()))) return false;
        if (isFree === 'true' && !item.isFree) return false;
        if (isFree === 'false' && item.isFree) return false;
        if (search) {
          const s = String(search).toLowerCase();
          const matchName = item.name?.toLowerCase().includes(s);
          const matchSkills = item.skills?.some((sk) => sk.toLowerCase().includes(s));
          const matchLang = item.languages?.some((l) => l.toLowerCase().includes(s));
          if (!matchName && !matchSkills && !matchLang) return false;
        }
        return true;
      });

      if (sort === 'price_asc') {
        items.sort((a, b) => (a.pricePerMin || 0) - (b.pricePerMin || 0));
      } else if (sort === 'price_desc') {
        items.sort((a, b) => (b.pricePerMin || 0) - (a.pricePerMin || 0));
      } else if (sort === 'experience') {
        items.sort((a, b) => (b.experienceYears || 0) - (a.experienceYears || 0));
      } else {
        items.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      }
    }

    sendSuccess(res, 200, 'Astrologers retrieved successfully', items);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch astrologers');
  }
}

/**
 * GET /api/astrologers/:id
 */
export async function getAstrologerById(req: Request, res: Response): Promise<void> {
  try {
    const { id } = req.params;
    let astrologer: any = null;

    try {
      astrologer = await Astrologer.findById(id).lean();
      if (astrologer && astrologer.type === 'verified' && !astrologer.isVerified) {
        astrologer = null;
      }
    } catch {
      astrologer = null;
    }

    // Check AstrologerAccount (strictly approved & verified)
    if (!astrologer && mongoose.connection.readyState === 1) {
      try {
        const isObjectId = /^[0-9a-fA-F]{24}$/.test(String(id));
        const acc = await AstrologerAccount.findOne({
          $and: [
            isObjectId ? { _id: id } : { $or: [{ name: id }, { displayName: id }] },
            { status: 'approved', isVerified: true },
          ],
        }).lean();
        if (acc) {
          astrologer = {
            _id: acc._id,
            name: acc.displayName || acc.name,
            prefix: acc.gender === 'Female' ? 'Acharya' : 'Pandit',
            type: 'verified',
            avatarUrl:
              sanitizeCrossDeviceAvatar(acc.profilePhoto) ||
              sanitizeCrossDeviceAvatar(acc.avatarUrl) ||
              '/assets/astrologers/mentor_hero.jpg',
            isVerified: true,
            isTopRated: true,
            isOnline: acc.isOnline !== false,
            skills: acc.specializations?.length ? acc.specializations : ['Vedic Astrology'],
            categories: acc.consultationCategories?.length ? ['all', ...acc.consultationCategories] : ['all', 'career', 'marriage'],
            languages: acc.languages?.length ? acc.languages : ['Hindi', 'English'],
            experienceYears: Number(acc.experience) || 5,
            rating: 5.0,
            reviewCount: 12,
            pricePerMin: Number(acc.pricing?.chatRate) || 25,
            pricing: {
              chatRate: Number(acc.pricing?.chatRate) || 25,
              callRate: Number(acc.pricing?.callRate) || 35,
              videoRate: Number(acc.pricing?.videoRate) || 50,
            },
            isFree: false,
            callEnabled: true,
            chatEnabled: true,
            bio: acc.bio || 'Verified Astrologer partner on Rudhvi council.',
            waitMinutes: 0,
          };
        }
      } catch {}
    }

    // Check inMemoryAstrologerAccounts (strictly approved & verified)
    if (!astrologer) {
      for (const val of inMemoryAstrologerAccounts.values()) {
        if (
          (val._id === id || val.name === id || val.displayName === id) &&
          val.status === 'approved' &&
          val.isVerified === true
        ) {
          astrologer = {
            _id: val._id,
            name: val.displayName || val.name,
            prefix: val.gender === 'Female' ? 'Acharya' : 'Pandit',
            type: 'verified',
            avatarUrl:
              sanitizeCrossDeviceAvatar(val.profilePhoto) ||
              sanitizeCrossDeviceAvatar(val.avatarUrl) ||
              '/assets/astrologers/mentor_hero.jpg',
            isVerified: true,
            isTopRated: true,
            isOnline: val.isOnline !== false,
            skills: val.specializations?.length ? val.specializations : ['Vedic Astrology'],
            categories: val.consultationCategories?.length ? ['all', ...val.consultationCategories] : ['all', 'career', 'marriage'],
            languages: val.languages?.length ? val.languages : ['Hindi', 'English'],
            experienceYears: Number(val.experience) || 5,
            rating: 5.0,
            reviewCount: 12,
            pricePerMin: Number(val.pricing?.chatRate) || 25,
            pricing: {
              chatRate: Number(val.pricing?.chatRate) || 25,
              callRate: Number(val.pricing?.callRate) || 35,
              videoRate: Number(val.pricing?.videoRate) || 50,
            },
            isFree: false,
            callEnabled: true,
            chatEnabled: true,
            bio: val.bio || 'Verified Astrologer partner on Rudhvi council.',
            waitMinutes: 0,
          };
          break;
        }
      }
    }

    if (!astrologer) {
      astrologer = SEED_ASTROLOGERS.find((a) => (a as any)._id === id || a.name === id);
    }

    if (!astrologer) {
      sendError(res, 404, 'Astrologer not found');
      return;
    }

    sendSuccess(res, 200, 'Astrologer retrieved successfully', astrologer);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to fetch astrologer');
  }
}

/**
 * POST /api/astrologers/seed
 * Admin or dev helper to populate astrologers
 */
export async function seedAstrologers(req: Request, res: Response): Promise<void> {
  try {
    await Astrologer.deleteMany({});
    const inserted = await Astrologer.insertMany(SEED_ASTROLOGERS);
    sendSuccess(res, 201, `Seeded ${inserted.length} astrologers successfully`, inserted);
  } catch (error: any) {
    sendError(res, 500, error.message || 'Failed to seed astrologers');
  }
}
