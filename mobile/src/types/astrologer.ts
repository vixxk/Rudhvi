export type AstrologerType = 'verified' | 'ai';

export interface Astrologer {
  _id?: string;
  id?: string;
  name: string;
  prefix?: string;
  type: AstrologerType;
  avatarUrl?: any; // require(...) or string url
  isVerified: boolean;
  isTopRated: boolean;
  isOnline: boolean;
  skills: string[];
  categories: string[];
  languages: string[];
  experienceYears: number;
  rating: number;
  reviewCount: number;
  pricePerMin: number;
  isFree: boolean;
  callEnabled: boolean;
  chatEnabled: boolean;
  bio?: string;
  waitMinutes?: number;
}
