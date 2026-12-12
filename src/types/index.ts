export interface Address {
  street: string;
  barangay?: string;
  city: string;
  province: string;
  zipCode: string;
}

export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: 'user' | 'admin';
  deliveryPreference: 'delivery' | 'pickup';
  address?: Address;
  birthday?: string;
  referralCode?: string;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  featured: boolean;
  stock?: number;
  custom?: boolean;
}

export interface CartItem {
  productId: string;
  product: Product;
  quantity: number;
}

export interface Promotion {
  id: string;
  code: string;
  title: string;
  description: string;
  discount: number;
  active: boolean;
  validUntil: string | null;
  timesUsed?: number;
}

export const CATEGORIES = ['Sundaes', 'Floats', 'Beverages', 'Snacks', 'Combos'] as const;
