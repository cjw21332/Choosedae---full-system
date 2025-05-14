export interface User {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: 'user' | 'admin';
  deliveryPreference: 'delivery' | 'pickup';
  address?: {
    street: string;
    city: string;
    zipCode: string;
    province: string;
  };
  preferredBranch?: string;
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
}

export interface CartItem {
  productId: string;
  product: Product;
  quantity: number;
}

export interface FeaturedProduct {
  _id: string;            // ✅ Add this
  title: string;
  description: string;
  image: string;
  price: number;
}

export interface Branch {
  id: string;
  name: string;
  address: string;
  city: string;
  province: string;
}

export interface Province {
  code: string;
  name: string;
}