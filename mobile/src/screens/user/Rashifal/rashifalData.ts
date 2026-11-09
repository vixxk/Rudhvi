export interface ZodiacSignTheme {
  primary: string;
  gradient: [string, string];
  cardAccent: string;
  chipGradient: [string, string];
  chipBorder: string;
  lightBg: string;
  avatarBg: string;
}

export interface ZodiacSign {
  id: string;
  name: string;
  sanskritName: string;
  symbol: string;
  dateRange: string;
  element: 'Fire' | 'Earth' | 'Air' | 'Water';
  ruler: string;
  theme: ZodiacSignTheme;
}

export interface DailyPredictionData {
  zodiacId: string;
  dateKey: string; // e.g. "today", "tomorrow", "day3", "day4"
  dateLabel: string;
  dateFormatted: string; // e.g. "21 June - 22 July"
  scores: {
    finance: number;
    love: number;
    health: number;
    overall: number;
  };
  luckyNumber: number;
  luckyColour: string;
  tipOfTheDay: string;
  overview: string;
  careerAndFinance: string;
  loveAndRelationship: string;
  health: string;
}

export const ZODIAC_SIGNS: ZodiacSign[] = [
  {
    id: 'capricorn',
    name: 'Capricorn',
    sanskritName: 'Makara',
    symbol: '♑',
    dateRange: '22 Dec - 19 Jan',
    element: 'Earth',
    ruler: 'Saturn / Shani',
    theme: {
      primary: '#C2410C',
      gradient: ['#F97316', '#C2410C'],
      cardAccent: '#EA580C',
      chipGradient: ['#FB923C', '#C2410C'],
      chipBorder: '#FDBA74',
      lightBg: '#FFF7ED',
      avatarBg: '#9A3412',
    },
  },
  {
    id: 'scorpio',
    name: 'Scorpio',
    sanskritName: 'Vrishchika',
    symbol: '♏',
    dateRange: '23 Oct - 21 Nov',
    element: 'Water',
    ruler: 'Mars / Mangal',
    theme: {
      primary: '#DC2626',
      gradient: ['#F87171', '#DC2626'],
      cardAccent: '#EF4444',
      chipGradient: ['#F87171', '#B91C1C'],
      chipBorder: '#FCA5A5',
      lightBg: '#FEF2F2',
      avatarBg: '#991B1B',
    },
  },
  {
    id: 'aquarius',
    name: 'Aquarius',
    sanskritName: 'Kumbha',
    symbol: '♒',
    dateRange: '20 Jan - 18 Feb',
    element: 'Air',
    ruler: 'Saturn & Uranus',
    theme: {
      primary: '#0284C7',
      gradient: ['#38BDF8', '#0284C7'],
      cardAccent: '#0EA5E9',
      chipGradient: ['#38BDF8', '#0369A1'],
      chipBorder: '#7DD3FC',
      lightBg: '#F0F9FF',
      avatarBg: '#075985',
    },
  },
  {
    id: 'pisces',
    name: 'Pisces',
    sanskritName: 'Meena',
    symbol: '♓',
    dateRange: '19 Feb - 20 Mar',
    element: 'Water',
    ruler: 'Jupiter & Neptune',
    theme: {
      primary: '#1D4ED8',
      gradient: ['#60A5FA', '#1D4ED8'],
      cardAccent: '#2563EB',
      chipGradient: ['#60A5FA', '#1E40AF'],
      chipBorder: '#93C5FD',
      lightBg: '#EFF6FF',
      avatarBg: '#1E3A8A',
    },
  },
  {
    id: 'taurus',
    name: 'Taurus',
    sanskritName: 'Vrishabha',
    symbol: '♉',
    dateRange: '20 Apr - 20 May',
    element: 'Earth',
    ruler: 'Venus / Shukra',
    theme: {
      primary: '#1E3A8A',
      gradient: ['#3B82F6', '#1E3A8A'],
      cardAccent: '#2563EB',
      chipGradient: ['#2563EB', '#172554'],
      chipBorder: '#93C5FD',
      lightBg: '#F8FAFC',
      avatarBg: '#0F172A',
    },
  },
  {
    id: 'cancer',
    name: 'Cancer',
    sanskritName: 'Karka',
    symbol: '♋',
    dateRange: '21 June - 22 July',
    element: 'Water',
    ruler: 'Moon / Chandra',
    theme: {
      primary: '#7C3AED',
      gradient: ['#A855F7', '#7C3AED'],
      cardAccent: '#9333EA',
      chipGradient: ['#A855F7', '#6B21A8'],
      chipBorder: '#D8B4FE',
      lightBg: '#FAF5FF',
      avatarBg: '#581C87',
    },
  },
  {
    id: 'aries',
    name: 'Aries',
    sanskritName: 'Mesha',
    symbol: '♈',
    dateRange: '21 Mar - 19 Apr',
    element: 'Fire',
    ruler: 'Mars / Mangal',
    theme: {
      primary: '#E11D48',
      gradient: ['#FB7185', '#E11D48'],
      cardAccent: '#F43F5E',
      chipGradient: ['#FB7185', '#9F1239'],
      chipBorder: '#FDA4AF',
      lightBg: '#FFF1F2',
      avatarBg: '#881337',
    },
  },
  {
    id: 'gemini',
    name: 'Gemini',
    sanskritName: 'Mithuna',
    symbol: '♊',
    dateRange: '21 May - 20 June',
    element: 'Air',
    ruler: 'Mercury / Budha',
    theme: {
      primary: '#D97706',
      gradient: ['#FBBF24', '#D97706'],
      cardAccent: '#F59E0B',
      chipGradient: ['#FBBF24', '#B45309'],
      chipBorder: '#FDE68A',
      lightBg: '#FFFBEB',
      avatarBg: '#78350F',
    },
  },
  {
    id: 'leo',
    name: 'Leo',
    sanskritName: 'Simha',
    symbol: '♌',
    dateRange: '23 July - 22 Aug',
    element: 'Fire',
    ruler: 'Sun / Surya',
    theme: {
      primary: '#EA580C',
      gradient: ['#FDBA74', '#EA580C'],
      cardAccent: '#F97316',
      chipGradient: ['#FDBA74', '#9A3412'],
      chipBorder: '#FED7AA',
      lightBg: '#FFF7ED',
      avatarBg: '#7C2D12',
    },
  },
  {
    id: 'virgo',
    name: 'Virgo',
    sanskritName: 'Kanya',
    symbol: '♍',
    dateRange: '23 Aug - 22 Sep',
    element: 'Earth',
    ruler: 'Mercury / Budha',
    theme: {
      primary: '#059669',
      gradient: ['#34D399', '#059669'],
      cardAccent: '#10B981',
      chipGradient: ['#34D399', '#065F46'],
      chipBorder: '#A7F3D0',
      lightBg: '#ECFDF5',
      avatarBg: '#064E3B',
    },
  },
  {
    id: 'libra',
    name: 'Libra',
    sanskritName: 'Tula',
    symbol: '♎',
    dateRange: '23 Sep - 22 Oct',
    element: 'Air',
    ruler: 'Venus / Shukra',
    theme: {
      primary: '#DB2777',
      gradient: ['#F472B6', '#DB2777'],
      cardAccent: '#EC4899',
      chipGradient: ['#F472B6', '#9D174D'],
      chipBorder: '#FBCFE8',
      lightBg: '#FDF2F8',
      avatarBg: '#831843',
    },
  },
  {
    id: 'sagittarius',
    name: 'Sagittarius',
    sanskritName: 'Dhanu',
    symbol: '♐',
    dateRange: '22 Nov - 21 Dec',
    element: 'Fire',
    ruler: 'Jupiter / Guru',
    theme: {
      primary: '#6366F1',
      gradient: ['#818CF8', '#4F46E5'],
      cardAccent: '#6366F1',
      chipGradient: ['#818CF8', '#3730A3'],
      chipBorder: '#C7D2FE',
      lightBg: '#EEF2FF',
      avatarBg: '#312E81',
    },
  },
];

/**
 * Returns dynamic tabs for Date filter (Today, Tomorrow, +2 days, +3 days)
 */
export function getDynamicDateTabs(): { key: string; label: string; date: Date }[] {
  const now = new Date();
  const tabs = [
    { key: 'today', label: 'Today', date: now },
    { key: 'tomorrow', label: 'Tomorrow', date: new Date(now.getTime() + 86400000) },
  ];

  for (let i = 2; i <= 3; i++) {
    const d = new Date(now.getTime() + i * 86400000);
    const day = d.getDate();
    const month = d.toLocaleString('en-US', { month: 'short' });
    tabs.push({
      key: `day_${i}`,
      label: `${day} ${month}`,
      date: d,
    });
  }

  return tabs;
}

/**
 * Canonical fallback predictions matching the user screenshots exactly for Cancer
 */
export const CANCER_TODAY_MOCK: DailyPredictionData = {
  zodiacId: 'cancer',
  dateKey: 'today',
  dateLabel: 'Today',
  dateFormatted: '21 June - 22 July',
  scores: {
    finance: 66,
    love: 59,
    health: 48,
    overall: 57,
  },
  luckyNumber: 4,
  luckyColour: 'Milky',
  tipOfTheDay:
    'Focus on domestic harmony and clear communication within your home. Review your plans carefully before making any significant decisions.',
  overview:
    'Today, the Moon joins the Sun and Mercury in your fourth house, bringing focus to home and family matters. While there’s potential for domestic harmony, be mindful of communication, especially with Mercury moving backward. Your personal drive is highlighted with Mars in your first house.',
  careerAndFinance:
    'Your career may feel a bit unsettled as Mercury’s backward motion in your fourth house can cause minor delays or misunderstandings. Focus on clarifying existing projects rather than initiating new ones. The Sun’s presence here also brings attention to your domestic responsibilities impacting work.',
  loveAndRelationship:
    'Friendships might feel a little distant as your focus turns inward towards home. Reach out to close confidantes for support if needed, but prioritize your immediate circle. Home and family are central today, with the Moon and Sun in your fourth house encouraging emotional connection. However, Mercury’s backward path may lead to misinterpretations, so speak with clarity and listen attentively to loved ones. Mars in your first house adds a protective energy towards your family.',
  health:
    'Prioritize self-care by creating a calming atmosphere at home. Gentle exercise or meditation can help manage any heightened emotions. Your emotional well-being is closely linked to your home environment today. Pay attention to any feelings of restlessness or minor discomfort, as Mars in your first house can amplify physical sensations. Ensure you are getting adequate rest and nurturing your inner peace.',
};

/**
 * Deterministic generator for all signs and dynamic days
 */
export function getDailyHoroscopeData(zodiacId: string, dayOffset = 0): DailyPredictionData {
  if (zodiacId === 'cancer' && dayOffset === 0) {
    return CANCER_TODAY_MOCK;
  }

  const sign = ZODIAC_SIGNS.find((s) => s.id === zodiacId) || ZODIAC_SIGNS[5]; // Default Cancer
  const d = new Date(Date.now() + dayOffset * 86400000);
  const day = d.getDate();
  const month = d.toLocaleString('en-US', { month: 'short' });
  const dateKey = dayOffset === 0 ? 'today' : dayOffset === 1 ? 'tomorrow' : `day_${dayOffset}`;
  const dateLabel = dayOffset === 0 ? 'Today' : dayOffset === 1 ? 'Tomorrow' : `${day} ${month}`;

  // Deterministic astrological seed
  const signIndex = ZODIAC_SIGNS.findIndex((s) => s.id === zodiacId);
  const seed = (day * 17 + (d.getMonth() + 1) * 31 + signIndex * 23 + dayOffset * 19) % 1000;

  const financeScore = 55 + (seed % 35);
  const loveScore = 50 + ((seed + 13) % 40);
  const healthScore = 45 + ((seed + 27) % 42);
  const overallScore = Math.round((financeScore * 0.35 + loveScore * 0.35 + healthScore * 0.3));

  const luckyNumbers = [1, 2, 3, 4, 5, 6, 7, 8, 9, 11, 14, 21];
  const luckyColors = [
    'Milky',
    'Saffron',
    'Crimson',
    'Pearl White',
    'Emerald',
    'Sun Gold',
    'Ocean Blue',
    'Coral Red',
    'Rose Pink',
    'Deep Amethyst',
  ];

  const luckyNum = luckyNumbers[(seed + signIndex) % luckyNumbers.length];
  const luckyCol = luckyColors[(seed * 3 + signIndex) % luckyColors.length];

  const tips = [
    'Focus on domestic harmony and clear communication within your home. Review your plans carefully before making any significant decisions.',
    'Channel your fiery resolve into creative breakthroughs today. A mindful morning prayer brings sustained clarity to your professional pursuits.',
    'Patience in personal dialogues opens doors to deeper understanding. Honor your financial commitments and avoid impulsive expenses.',
    'Spiritual reflection restores your inner peace. Trust the timing of the universe and celebrate small family blessings today.',
    'Collaborate openly with colleagues; shared wisdom yields lasting success. Stay grounded and hydrated during afternoon transit shifts.',
  ];

  return {
    zodiacId: sign.id,
    dateKey,
    dateLabel,
    dateFormatted: sign.dateRange,
    scores: {
      finance: Math.min(95, Math.max(40, financeScore)),
      love: Math.min(95, Math.max(40, loveScore)),
      health: Math.min(95, Math.max(40, healthScore)),
      overall: Math.min(95, Math.max(40, overallScore)),
    },
    luckyNumber: luckyNum,
    luckyColour: luckyCol,
    tipOfTheDay: tips[seed % tips.length],
    overview: `Today, the planetary alignments cast an auspicious light on ${sign.name} (${sign.sanskritName}). As ${sign.ruler} governs this transit window, prioritize emotional equilibrium and thoughtful decisions. Opportunities for harmony and constructive progress are heightened.`,
    careerAndFinance: `In professional and financial realms, steady discipline is your greatest asset. Maintain meticulous documentation and align your efforts with high-integrity collaborators. Favorable planetary aspects encourage wise stewardship of your resources.`,
    loveAndRelationship: `Venus and Mercury nurture compassionate understanding in your close circle. Transparent and heart-centered communication effortlessly dissolves subtle tensions. Cherish moments of togetherness and cultivate mutual appreciation.`,
    health: `High vitality and serene focus are indicated today. Nourish your body with sattvic nutrition, mindful hydration, and gentle stretches or pranayama. Balanced rest rejuvenates your mental resilience.`,
  };
}

