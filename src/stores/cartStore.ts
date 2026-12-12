import { create } from 'zustand';
import { CartItem } from '../types';
import api, { getErrorMessage } from '../utils/api';

export interface CustomSundaeSelection {
  base: string | null;
  flavors: string[];
  toppings: string[];
  drizzle: string | null;
}

interface CartState {
  items: CartItem[];
  isLoading: boolean;
  hasLoaded: boolean;
  error: string | null;
  fetchCart: () => Promise<void>;
  addToCart: (productId: string, quantity: number) => Promise<void>;
  addCustomSundae: (selection: CustomSundaeSelection, quantity?: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  reset: () => void;
}

const useCartStore = create<CartState>((set, get) => ({
  items: [],
  isLoading: false,
  hasLoaded: false,
  error: null,

  fetchCart: async () => {
    // Only show the full-page loader the first time; later refreshes update in place.
    set({ isLoading: !get().hasLoaded, error: null });
    try {
      const response = await api.get('/cart');
      set({ items: response.data || [], isLoading: false, hasLoaded: true });
    } catch (err) {
      set({ error: getErrorMessage(err, 'Failed to load cart'), isLoading: false });
      throw err;
    }
  },

  addToCart: async (productId, quantity) => {
    await api.post('/cart/add', { productId, quantity });
    await get().fetchCart();
  },

  addCustomSundae: async (selection, quantity = 1) => {
    await api.post('/customize/add-to-cart', { ...selection, quantity });
    await get().fetchCart();
  },

  updateQuantity: async (productId, quantity) => {
    const previous = get().items;
    // Optimistic update so the stepper feels instant; roll back if the server refuses.
    set({ items: previous.map((i) => (i.productId === productId ? { ...i, quantity } : i)) });
    try {
      await api.put('/cart/update', { productId, quantity });
    } catch (err) {
      set({ items: previous });
      throw err;
    }
  },

  removeFromCart: async (productId) => {
    const previous = get().items;
    set({ items: previous.filter((i) => i.productId !== productId) });
    try {
      await api.delete(`/cart/remove/${productId}`);
    } catch (err) {
      set({ items: previous });
      throw err;
    }
  },

  clearCart: async () => {
    await api.delete('/cart/clear');
    set({ items: [] });
  },

  reset: () => set({ items: [], hasLoaded: false, error: null }),
}));

export default useCartStore;
