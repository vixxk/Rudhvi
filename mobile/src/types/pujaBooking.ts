export interface Devotee {
  name: string;
  gender: string;
  gotra: string;
}

export type ChadhavaBillingCycle = 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly';

export interface PujaPackage {
  id: string;
  name: string;
  tag?: string;
  devoteeCount: number;
  devoteeLabel: string;
  price: number;
  image: any;
  descriptionHtml?: string;
  bullets?: string[];
  // Chadhava fields (Spec 2.1 - 2.3)
  oneTimeEnabled?: boolean;
  oneTimePrice?: number;
  subscriptionEnabled?: boolean;
  subscriptionPrice?: number;
  billingCycle?: ChadhavaBillingCycle;
  subscriptionBadge?: string;
}

export interface SelectedChadhavaPackageItem {
  id: string;
  name: string;
  devoteeCount: number;
  price: number;
  quantity: number;
  purchaseType: 'one_time' | 'subscription';
  billingCycle?: ChadhavaBillingCycle;
  image?: any;
}

export interface OptionalSeva {
  id: string;
  name: string;
  tag?: string;
  groupName?: string;
  description: string;
  price: number;
  image: any;
}

export interface PujaModuleGlobalSettings {
  moduleType: 'puja' | 'chadhava';
  defaultSupportWhatsApp: string;
  listPage: {
    pageTitle?: string;
    pageSubtitle?: string;
    bannerUrl: string;
    bannerTitle?: string;
    bannerSubtitle?: string;
    steps: Array<{ id: string; icon: string; title: string; description: string }>;
    showBookForSection: boolean;
    helpModal?: {
      title?: string;
      kicker?: string;
      subtitle?: string;
      description?: string;
      points?: Array<{ id?: string; icon: string; title: string; description: string }>;
    };
  };
  detailsPage: {
    promiseSteps: Array<{ id: string; icon: string; title: string; description: string }>;
    pastVideos: Array<{ id: string; title: string; videoUrl: string; thumbnailUrl?: string }>;
    testimonials: Array<{ id: string; name: string; location?: string; rating?: number; comment: string; avatarUrl?: string }>;
    faqs: Array<{ id: string; question: string; answer: string }>;
  };
  checkoutModal?: {
    emoji?: string;
    badgeIcon?: string;
    badgeText?: string;
    title?: string;
    offeringsSectionLabel?: string;
    offeringsIcon?: string;
    devoteesSectionLabel?: string;
    contactSectionLabel?: string;
    totalLabel?: string;
    dateLabel?: string;
    trustText?: string;
    reviewButtonLabel?: string;
    confirmButtonLabel?: string;
  };
}

export interface PujaBookingPayload {
  moduleType?: 'puja' | 'chadhava';
  pujaId?: string;
  userId?: string;
  pujaTitle: string;
  templeLocation: string;
  pujaDate: string;
  chadhavaImage?: string;
  selectedPackage: {
    id: string;
    name: string;
    devoteeCount: number;
    price: number;
  };
  selectedPackages?: Array<{
    id: string;
    name: string;
    devoteeCount: number;
    price: number;
    quantity: number;
    purchaseType: 'one_time' | 'subscription';
    billingCycle?: ChadhavaBillingCycle;
  }>;
  devotees: Devotee[];
  contactDetails: {
    phone: string;
    email: string;
  };
  optionalSevas: {
    id: string;
    name: string;
    price: number;
  }[];
  comboDiscountAmount?: number;
  couponCode?: string;
  discountAmount?: number;
  deliveryAddress?: any;
  requiresShipping?: boolean;
  totalAmount: number;
}

export interface PujaBookingRecord extends PujaBookingPayload {
  _id: string;
  status: 'pending' | 'confirmed' | 'completed' | 'cancelled';
  fulfilmentStatus?: string;
  paymentStatus?: string;
  paymentMethod?: string;
  paymentOrderId?: string;
  cfOrderId?: string;
  cfPaymentId?: string;
  gatewayRef?: string;
  walletPaidAmount?: number;
  gatewayPaidAmount?: number;
  refundedAmount?: number;
  refundStatus?: 'NONE' | 'PARTIAL' | 'FULL';
  paidAt?: string;
  chadhavaImage?: string;
  proofVideoUrl?: string;
  proofImageUrl?: string;
  proofMediaType?: string;
  proofUploadedAt?: string;
  courierPartner?: string;
  awbTracking?: string;
  trackingLink?: string;
  statusNote?: string;
  sentOnWhatsapp?: boolean;
  createdAt: string;
  updatedAt?: string;
}

export interface ChadhavaSubscriptionRecord {
  _id: string;
  subscriptionId: string;
  userId: string;
  chadhavaId: string;
  chadhavaTitle: string;
  chadhavaImage?: string;
  packageId: string;
  packageName: string;
  quantity: number;
  unitPrice: number;
  totalPerCycle: number;
  billingCycle: ChadhavaBillingCycle;
  status: 'active' | 'cancelled' | 'paused' | 'past_due';
  nextBillingDate: string;
  lastPaymentAt?: string;
  paymentOrderId?: string;
  cfSubscriptionId?: string;
  mandateStatus?: string;
  paymentMethod?: string;
  startedAt: string;
  cancelledAt?: string;
}
