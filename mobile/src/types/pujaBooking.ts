export interface Devotee {
  name: string;
  gender: string;
  gotra: string;
}

export interface PujaPackage {
  id: string;
  name: string;
  tag?: string;
  devoteeCount: number;
  devoteeLabel: string;
  price: number;
  image: any;
  bullets?: string[];
}

export interface OptionalSeva {
  id: string;
  name: string;
  tag?: string;
  description: string;
  price: number;
  image: any;
}

export interface PujaBookingPayload {
  userId?: string;
  pujaTitle: string;
  templeLocation: string;
  pujaDate: string;
  selectedPackage: {
    id: string;
    name: string;
    devoteeCount: number;
    price: number;
  };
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
  deliveryAddress?: any;
  requiresShipping?: boolean;
  totalAmount: number;
}

export interface PujaBookingRecord extends PujaBookingPayload {
  _id: string;
  status: 'pending' | 'confirmed' | 'completed';
  proofVideoUrl?: string;
  proofUploadedAt?: string;
  sentOnWhatsapp?: boolean;
  createdAt: string;
}
