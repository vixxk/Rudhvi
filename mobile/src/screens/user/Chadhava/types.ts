import {
  ChadhavaBillingCycle,
  PujaModuleGlobalSettings,
  SelectedChadhavaPackageItem,
} from '../../../types/pujaBooking';

export type ChadhavaStep =
  | 'explore'
  | 'catalog'
  | 'details'
  | 'sankalp'
  | 'confirm'
  | 'saved'
  | 'my_offerings';

export interface ChadhavaPlanInfo {
  id: string;
  title: string;
  image: any;
  shortDescription?: string;
  subtitle?: string;
  oneTimeEnabled?: boolean;
  oneTimePrice?: number;
  subscriptionEnabled?: boolean;
  subscriptionPrice?: number;
  billingCycle?: ChadhavaBillingCycle;
  subscriptionBadge?: string;
  isBookingClosed?: boolean;
}

export interface ChadhavaSummaryItem extends ChadhavaPlanInfo {
  subtitle: string;
  templeName: string;
  templeLocation: string;
  templeDeity: string;
  pujaDate: string;
  category: string;
  categoryName: string;
  startsFrom: number;
  hasSubscription: boolean;
  hasOneTime: boolean;
  benefits: string[];
  isFeatured: boolean;
  isBookingClosed: boolean;
  raw: any;
}

export interface ChadhavaDetailData extends ChadhavaPlanInfo {
  pujaId: string;
  moduleType: 'chadhava';
  description?: string;
  inclusions?: string;
  supportWhatsApp?: string;
  templeDeity?: string;
  templeName?: string;
  location?: string;
  templeLocation?: string;
  templeImage?: string;
  aboutTemple?: string;
  pujaDate?: string;
  bookingDeadline?: string;
  durationMinutes?: number;
  benefits?: string[];
  price: number;
  startsFrom: number;
  cover?: string;
  images: string[];
  category?: string;
  globalSettings?: PujaModuleGlobalSettings;
}

export type ChadhavaItemCartHandler = (
  item: ChadhavaPlanInfo,
  purchaseType: 'one_time' | 'subscription',
  delta: number
) => void;

export type ChadhavaSelectedCartItem = SelectedChadhavaPackageItem;

