import { Region } from '../config/ghana';

export interface GeoPoint {
  latitude: number;
  longitude: number;
}

export interface Shop {
  id: string;
  name: string;
  ownerId?: string;
  phone?: string;
  email?: string;
  address?: string;
  region: Region;
  location?: GeoPoint;
  rating?: number;
  verified?: boolean;
  createdAt?: string;
}

export interface Offer {
  shopId: string;
  shopName: string;
  shopRegion?: Region;
  price: number;
  currency: 'GHS';
  available: boolean;
  promoCode?: string;
  promoNote?: string;
}

export interface ProductSpec {
  label: string;
  value: string;
}

export interface Product {
  id: string;
  name: string;
  brand: string;
  category: string;
  description?: string;
  imageUrl?: string;
  specs: ProductSpec[];
  offers: Offer[];
  rating?: number;
  reviewCount?: number;
  /** uid of the seller who listed this product (admin-added products have none). */
  ownerId?: string;
  createdAt?: string;
}

export interface Promotion {
  id: string;
  title: string;
  description?: string;
  shopId?: string;
  shopName?: string;
  code?: string;
  discountLabel?: string;
  startDate?: string;
  endDate?: string;
  region?: Region;
}

export interface InsurancePlan {
  id: string;
  provider: string;
  planName: string;
  coverType: string;
  premium: number;
  currency: 'GHS';
  sumAssured?: number;
  benefits: string[];
  region?: Region;
}

export interface Enquiry {
  id?: string;
  productId: string;
  productName: string;
  shopId: string;
  shopName: string;
  userId?: string;
  userName?: string;
  userPhone?: string;
  message: string;
  status: 'new' | 'contacted' | 'closed';
  createdAt?: string;
}

export interface Order {
  id?: string;
  productId: string;
  productName: string;
  shopId: string;
  shopName: string;
  shopOwnerId?: string | null;
  userId?: string;
  userName?: string;
  userPhone?: string;
  amount: number;
  currency: 'GHS';
  provider: 'paystack' | 'hubtel';
  paymentReference: string;
  status: 'pending' | 'paid' | 'fulfilled' | 'cancelled';
  createdAt?: string;
}

export interface AppUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  role: 'customer' | 'seller' | 'admin';
  region?: Region;
  phone?: string;
  pushToken?: string;
  createdAt?: string;
}
