import { Request, Response } from 'express';
import { Astrologer, IAstrologer, AstrologerType } from '../models/astrologer.model';
import { sendSuccess, sendError } from '../utils/apiResponse';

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
      if (type) query.type = type;
      if (category && category !== 'all') query.categories = category;
      if (language) query.languages = { $regex: new RegExp(String(language), 'i') };
      if (isFree === 'true') query.isFree = true;
      if (isFree === 'false') query.isFree = false;
      if (search) {
        const regex = new RegExp(String(search), 'i');
        query.$or = [{ name: regex }, { skills: regex }, { languages: regex }];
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

    // If database returned no documents, fallback to in-memory seed list
    if (!items || items.length === 0) {
      items = SEED_ASTROLOGERS.filter((item) => {
        if (type && item.type !== type) return false;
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
    } catch {
      astrologer = null;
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
