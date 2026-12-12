import { create } from 'zustand';
import { Product } from '../types';
import api, { getErrorMessage } from '../utils/api';

interface ProductState {
  products: Product[];
  isLoading: boolean;
  error: string | null;
  fetchProducts: () => Promise<void>;
}

// Admin pages call the API directly; this store backs the storefront menu.
const useProductStore = create<ProductState>((set) => ({
  products: [],
  isLoading: false,
  error: null,
  fetchProducts: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/products');
      set({ products: response.data, isLoading: false });
    } catch (err) {
      set({ error: getErrorMessage(err, 'Failed to load the menu'), isLoading: false });
    }
  },
}));

export default useProductStore;
