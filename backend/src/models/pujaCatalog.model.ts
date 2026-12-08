import mongoose, { Schema, Document } from 'mongoose';

export type PujaModuleType = 'puja' | 'chadhava';
export type ChadhavaBillingCycle = 'Weekly' | 'Monthly' | 'Quarterly' | 'Yearly';

export interface IPujaCategory extends Document {
  moduleType: PujaModuleType;
  name: string;
  slug: string;
  sortOrder: number;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const pujaCategorySchema = new Schema<IPujaCategory>(
  {
    moduleType: {
      type: String,
      enum: ['puja', 'chadhava'],
      default: 'puja',
      index: true,
    },
    name: { type: String, required: true, trim: true },
    slug: { type: String, required: true, trim: true, lowercase: true },
    sortOrder: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

pujaCategorySchema.index({ moduleType: 1, slug: 1 }, { unique: true });

export const PujaCategory = mongoose.model<IPujaCategory>('PujaCategory', pujaCategorySchema);

export interface IPujaPackage extends Document {
  moduleType: PujaModuleType;
  packageName: string;
  price: number;
  image: string;
  packageDescription: string;
  devoteeCount: number;
  packageBadge?: string;
  // Chadhava extra fields (Spec 2.2)
  oneTimeEnabled: boolean;
  oneTimePrice: number;
  subscriptionEnabled: boolean;
  subscriptionPrice: number;
  billingCycle: ChadhavaBillingCycle;
  subscriptionBadge?: string;
  active: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}

const pujaPackageSchema = new Schema<IPujaPackage>(
  {
    moduleType: {
      type: String,
      enum: ['puja', 'chadhava'],
      default: 'puja',
      index: true,
    },
    packageName: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0 },
    image: { type: String, required: true, trim: true },
    packageDescription: { type: String, required: true },
    devoteeCount: { type: Number, required: true, min: 1, default: 1 },
    packageBadge: { type: String, default: '', trim: true },
    oneTimeEnabled: { type: Boolean, default: true },
    oneTimePrice: { type: Number, default: 0, min: 0 },
    subscriptionEnabled: { type: Boolean, default: false },
    subscriptionPrice: { type: Number, default: 0, min: 0 },
    billingCycle: {
      type: String,
      enum: ['Weekly', 'Monthly', 'Quarterly', 'Yearly'],
      default: 'Monthly',
    },
    subscriptionBadge: { type: String, default: '', trim: true },
    active: { type: Boolean, default: true },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const PujaPackage = mongoose.model<IPujaPackage>('PujaPackage', pujaPackageSchema);

export interface IPujaAddOn extends Document {
  moduleType: PujaModuleType;
  name: string;
  image: string;
  description?: string;
  price: number;
  badge?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const pujaAddOnSchema = new Schema<IPujaAddOn>(
  {
    moduleType: {
      type: String,
      enum: ['puja', 'chadhava'],
      default: 'puja',
      index: true,
    },
    name: { type: String, required: true, trim: true },
    image: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    price: { type: Number, required: true, min: 0 },
    badge: { type: String, default: '', trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const PujaAddOn = mongoose.model<IPujaAddOn>('PujaAddOn', pujaAddOnSchema);

export type AddOnComboDiscountType = 'combo_price' | 'percentage' | 'flat';

export interface IPujaAddOnGroup extends Document {
  moduleType: PujaModuleType;
  groupName: string;
  addOnIds: mongoose.Types.ObjectId[];
  comboDiscountEnabled?: boolean;
  discountType?: AddOnComboDiscountType;
  discountValue?: number;
  badge?: string;
  active: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const pujaAddOnGroupSchema = new Schema<IPujaAddOnGroup>(
  {
    moduleType: {
      type: String,
      enum: ['puja', 'chadhava'],
      default: 'puja',
      index: true,
    },
    groupName: { type: String, required: true, trim: true },
    addOnIds: [{ type: Schema.Types.ObjectId, ref: 'PujaAddOn' }],
    comboDiscountEnabled: { type: Boolean, default: false },
    discountType: {
      type: String,
      enum: ['combo_price', 'percentage', 'flat'],
      default: 'combo_price',
    },
    discountValue: { type: Number, default: 0, min: 0 },
    badge: { type: String, default: '', trim: true },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const PujaAddOnGroup = mongoose.model<IPujaAddOnGroup>('PujaAddOnGroup', pujaAddOnGroupSchema);

export interface IListStepItem {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface IPromiseStepItem {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface IPastVideoItem {
  id: string;
  title: string;
  videoUrl: string;
  thumbnailUrl?: string;
}

export interface ITestimonialItem {
  id: string;
  name: string;
  location?: string;
  rating?: number;
  comment: string;
  avatarUrl?: string;
}

export interface IFaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface IHelpPointItem {
  id: string;
  icon: string;
  title: string;
  description: string;
}

export interface IListHelpModal {
  title?: string;
  kicker?: string;
  subtitle?: string;
  description?: string;
  points?: IHelpPointItem[];
}

export interface IPujaModuleSettings extends Document {
  moduleType: PujaModuleType;
  defaultSupportWhatsApp: string;
  listPage: {
    pageTitle?: string;
    pageSubtitle?: string;
    bannerUrl: string;
    bannerTitle?: string;
    bannerSubtitle?: string;
    steps: IListStepItem[];
    showBookForSection: boolean;
    helpModal?: IListHelpModal;
  };
  detailsPage: {
    promiseSteps: IPromiseStepItem[];
    pastVideos: IPastVideoItem[];
    testimonials: ITestimonialItem[];
    faqs: IFaqItem[];
  };
  createdAt: Date;
  updatedAt: Date;
}

const listStepSchema = new Schema<IListStepItem>(
  {
    id: { type: String, required: true },
    icon: { type: String, default: 'sparkles-outline' },
    title: { type: String, required: true },
    description: { type: String, default: '' },
  },
  { _id: false }
);

const pastVideoSchema = new Schema<IPastVideoItem>(
  {
    id: { type: String, required: true },
    title: { type: String, default: 'Sacred Ritual Glimpse' },
    videoUrl: { type: String, required: true },
    thumbnailUrl: { type: String, default: '' },
  },
  { _id: false }
);

const testimonialSchema = new Schema<ITestimonialItem>(
  {
    id: { type: String, required: true },
    name: { type: String, required: true },
    location: { type: String, default: '' },
    rating: { type: Number, default: 5 },
    comment: { type: String, required: true },
    avatarUrl: { type: String, default: '' },
  },
  { _id: false }
);

const faqSchema = new Schema<IFaqItem>(
  {
    id: { type: String, required: true },
    question: { type: String, required: true },
    answer: { type: String, required: true },
  },
  { _id: false }
);

const pujaModuleSettingsSchema = new Schema<IPujaModuleSettings>(
  {
    moduleType: {
      type: String,
      enum: ['puja', 'chadhava'],
      required: true,
      unique: true,
    },
    defaultSupportWhatsApp: { type: String, default: '+91 98765 43210' },
    listPage: {
      pageTitle: { type: String, default: '' },
      pageSubtitle: { type: String, default: '' },
      bannerUrl: { type: String, default: '' },
      bannerTitle: { type: String, default: '' },
      bannerSubtitle: { type: String, default: '' },
      steps: { type: [listStepSchema], default: [] },
      showBookForSection: { type: Boolean, default: true },
      helpModal: {
        type: new Schema(
          {
            title: { type: String, default: '' },
            kicker: { type: String, default: '' },
            subtitle: { type: String, default: '' },
            description: { type: String, default: '' },
            points: { type: [listStepSchema], default: [] },
          },
          { _id: false }
        ),
        default: () => ({}),
      },
    },
    detailsPage: {
      promiseSteps: { type: [listStepSchema], default: [] },
      pastVideos: { type: [pastVideoSchema], default: [] },
      testimonials: { type: [testimonialSchema], default: [] },
      faqs: { type: [faqSchema], default: [] },
    },
  },
  { timestamps: true }
);

export const PujaModuleSettings = mongoose.model<IPujaModuleSettings>(
  'PujaModuleSettings',
  pujaModuleSettingsSchema
);

export function getDefaultModuleSettings(moduleType: PujaModuleType) {
  const isChadhava = moduleType === 'chadhava';
  return {
    moduleType,
    defaultSupportWhatsApp: '+91 98765 43210',
    listPage: {
      pageTitle: isChadhava ? 'Temple Chadhava' : 'Online Puja',
      pageSubtitle: isChadhava
        ? 'Offer sacred Gau Seva, Deep Daan & temple bhog subscriptions'
        : 'Sacred Vedic rituals in your name from anywhere',
      bannerUrl: isChadhava ? '/assets/dashboard/chadhava.jpg' : '/assets/dashboard/online_puja_hero.jpg',
      bannerTitle: isChadhava
        ? 'Offer Sacred Seva at Revered Temples'
        : 'Blessings, beyond distance',
      bannerSubtitle: isChadhava
        ? 'Choose one-time offerings or recurring Gau Seva, Deep Daan & Bhog subscriptions performed in your family name.'
        : 'Experience authentic temple pujas streamed privately',
      showBookForSection: !isChadhava,
      helpModal: isChadhava
        ? {
            title: 'Temple Chadhava',
            kicker: 'TEMPLE CHADHAVA SEVA',
            subtitle: 'Offer sacred Gau Seva, Deep Daan & temple bhog subscriptions',
            description:
              'Offer temple Chadhavas, Gau Seva, and sanctum lamps in your name—either as a one-time offering or flexible subscription that can be cancelled anytime.',
            points: [
              {
                id: 'ch-help-1',
                icon: 'layers-outline',
                title: 'Multiple Chadhavas & Custom Quantity',
                description: 'Combine multiple Chadhavas in one order with − / + steppers.',
              },
              {
                id: 'ch-help-2',
                icon: 'repeat-outline',
                title: 'Flexible Recurring Subscriptions',
                description: 'Choose discounted weekly or monthly temple sevas and cancel anytime from Subscriptions.',
              },
            ],
          }
        : {
            title: 'Online Puja & Sacred Sankalp',
            kicker: 'AUTHENTIC TEMPLE SEVA',
            subtitle: 'Vedic rituals conducted by certified priests in your name',
            description:
              'Rudhvi connects devotees to revered temples in India with personalized Sankalp and video proof.',
            points: [
              {
                id: 'pu-help-1',
                icon: 'flame-outline',
                title: 'Personalized Sankalp',
                description: 'Certified temple priests chant sacred Vedic mantras taking your name and gotra.',
              },
              {
                id: 'pu-help-2',
                icon: 'videocam-outline',
                title: 'Video & Photo Updates',
                description: 'Receive ritual video clips and updates after the ceremony.',
              },
            ],
          },
      steps: [
        {
          id: 'step-1',
          icon: 'flame-outline',
          title: isChadhava ? 'Choose Temple Chadhava' : 'Choose Your Puja',
          description: isChadhava
            ? 'Pick Gau Seva, Deep Daan, or temple offerings with flexible quantities.'
            : 'Choose an auspicious Vedic ritual at a revered temple.',
        },
        {
          id: 'step-2',
          icon: isChadhava ? 'repeat-outline' : 'document-text-outline',
          title: isChadhava ? 'One-Time or Subscribe' : 'Add Sankalp',
          description: isChadhava
            ? 'Offer once or set a recurring monthly/weekly plan you can cancel anytime.'
            : 'Enter devotee name and gotra for priest chanting.',
        },
        {
          id: 'step-3',
          icon: 'videocam-outline',
          title: isChadhava ? 'Receive Darshan Video' : 'Book & Attend',
          description: 'Get ritual video confirmation and sacred blessings.',
        },
      ],
    },
    detailsPage: {
      promiseSteps: [
        {
          id: 'promise-1',
          icon: 'shield-checkmark-outline',
          title: '100% Authentic Vedic Ritual',
          description: 'Performed strictly by verified temple pandits.',
        },
        {
          id: 'promise-2',
          icon: 'videocam-outline',
          title: 'Personalized Sankalp & Video',
          description: 'Your name & gotra chanted during the ritual with proof video.',
        },
        {
          id: 'promise-3',
          icon: 'gift-outline',
          title: 'Sacred Temple Blessings',
          description: 'Blessed prasad & updates delivered directly to you.',
        },
      ],
      pastVideos: [],
      testimonials: [
        {
          id: 'test-1',
          name: 'Ananya Sharma',
          location: 'Jaipur',
          rating: 5,
          comment: isChadhava
            ? 'Monthly Gau Seva chadhava was seamless and I received the darshan video right on time.'
            : 'Very peaceful experience. Receiving the personalized sankalp video brought immense joy to our family.',
        },
      ],
      faqs: [
        {
          id: 'faq-1',
          question: isChadhava
            ? 'Can I cancel my Chadhava subscription anytime?'
            : 'How will I receive confirmation of my Online Puja?',
          answer: isChadhava
            ? 'Yes, you can pause or cancel any active Chadhava subscription anytime from My Account > Subscriptions.'
            : 'After completion, you receive an in-app notification and recorded video proof in My Bookings.',
        },
        {
          id: 'faq-2',
          question: 'Do I need to be physically present at the temple?',
          answer: 'No, our verified pandits perform the ritual on your behalf using your Sankalp name and Gotra.',
        },
      ],
    },
  };
}

