import { create } from 'zustand';
import { Product } from '../types';
import api from '../utils/api';

interface ProductFilters {
  category?: string;
  search?: string;
  priceRange?: [number, number];
}

interface ProductState {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  fetchProducts: (filters?: ProductFilters) => Promise<void>;
  addProduct: (formData: FormData) => Promise<void>;
  updateProduct: (id: string, formData: FormData) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
}

const useProductStore = create<ProductState>((set) => ({
  products: [],
  isLoading: false,
  error: null,

  fetchProducts: async (filters?: ProductFilters) => {
    set({ isLoading: true });
    try {
      const params = new URLSearchParams();
      if (filters?.category) params.append('category', filters.category);
      if (filters?.search) params.append('search', filters.search);
      if (filters?.priceRange) {
        params.append('minPrice', filters.priceRange[0].toString());
        params.append('maxPrice', filters.priceRange[1].toString());
      }
      
      const response = await api.get(`/products?${params.toString()}`);
      set({ products: response.data, isLoading: false, error: null });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch products';
      set({ error: errorMessage, isLoading: false });
    }
  },

  addProduct: async (formData: FormData) => {
    set({ isLoading: true });
    try {
      const response = await api.post('/products', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      const updatedResponse = await api.get('/products');
      set({ products: updatedResponse.data, isLoading: false, error: null });
      return response.data;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to add product';
      set({ error: errorMessage, isLoading: false });
      throw error;
    }
  },

  updateProduct: async (id: string, formData: FormData) => {
    set({ isLoading: true });
    try {
      const response = await api.put(`/products/${id}`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });
      const updatedResponse = await api.get('/products');
      set({ products: updatedResponse.data, isLoading: false, error: null });
      return response.data;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to update product';
      set({ error: errorMessage, isLoading: false });
      throw error;
    }
  },

  deleteProduct: async (id: string) => {
    set({ isLoading: true });
    try {
      await api.delete(`/products/${id}`);
      const response = await api.get('/products');
      set({ products: response.data, isLoading: false, error: null });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to delete product';
      set({ error: errorMessage, isLoading: false });
      throw error;
    }
  },
}));

export default useProductStore;