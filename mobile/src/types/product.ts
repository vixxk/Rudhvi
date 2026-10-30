export interface Product {
  _id?: string;
  id?: string;
  title: string;
  subtitle: string;
  category: string;
  price: number;
  originalPrice?: number;
  discountPercentage?: number;
  inStock: boolean;
  stockCount?: number;
  badge?: string; // 'Popular' | '10% OFF'
  rating: number;
  reviewCount: number;
  imageUrl?: any; // require(...) or uri string
  isBestSeller?: boolean;
  isRitualEssential?: boolean;
}

export interface CartItem {
  product: Product;
  quantity: number;
}
