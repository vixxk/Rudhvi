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
  mantra?: string;
  remedy?: string;
}

export const ZODIAC_SIGNS: ZodiacSign[] = [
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
];

/**
 * Returns dynamic tabs for Date filter (Today, Tomorrow, +2 days, +3 days)
 */
export function getDynamicDateTabs(): { key: string; label: string; offset: number; date: Date }[] {
  const now = new Date();
  return [
    { key: 'yesterday', label: 'Yesterday', offset: -1, date: new Date(now.getTime() - 86400000) },
    { key: 'today', label: 'Today', offset: 0, date: now },
    { key: 'tomorrow', label: 'Tomorrow', offset: 1, date: new Date(now.getTime() + 86400000) },
  ];
}

/**
 * Maps raw backend API Daily Rashifal response to DailyPredictionData
 */
export function mapApiPredictionToData(
  apiData: any,
  signId: string,
  dayOffset = 0,
  signDateRange = ''
): DailyPredictionData {
  const d = new Date(Date.now() + dayOffset * 86400000);
  const day = d.getDate();
  const month = d.toLocaleString('en-US', { month: 'short' });
  const dateKey =
    dayOffset === -1 ? 'yesterday' : dayOffset === 0 ? 'today' : dayOffset === 1 ? 'tomorrow' : `day_${dayOffset}`;
  const dateLabel =
    dayOffset === -1 ? 'Yesterday' : dayOffset === 0 ? 'Today' : dayOffset === 1 ? 'Tomorrow' : `${day} ${month}`;

  return {
    zodiacId: signId,
    dateKey,
    dateLabel,
    dateFormatted: signDateRange,
    scores: {
      finance: apiData?.scores?.finance ?? 0,
      love: apiData?.scores?.love ?? 0,
      health: apiData?.scores?.health ?? 0,
      overall: apiData?.scores?.overall ?? 0,
    },
    luckyNumber: apiData?.luckyNumber ?? 0,
    luckyColour: apiData?.luckyColor || apiData?.luckyColour || '',
    tipOfTheDay: apiData?.tipOfTheDay || '',
    overview: apiData?.overview || '',
    careerAndFinance: apiData?.career || apiData?.careerAndFinance || '',
    loveAndRelationship: apiData?.love || apiData?.loveAndRelationship || '',
    health: apiData?.health || '',
    mantra: apiData?.mantra || '',
    remedy: apiData?.remedy || '',
  };
}

