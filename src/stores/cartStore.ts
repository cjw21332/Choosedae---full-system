import { create } from 'zustand';
import { CartItem } from '../types';
import api from '../utils/api';
import { toast } from 'react-toastify';

interface CartState {
  items: CartItem[];
  isLoading: boolean;
  error: string | null;
  fetchCart: () => Promise<void>;
  addToCart: (productId: string, quantity: number) => Promise<void>;
  updateQuantity: (productId: string, quantity: number) => Promise<void>;
  removeFromCart: (productId: string) => Promise<void>;
  clearCart: () => Promise<void>;
}

const useCartStore = create<CartState>((set) => ({
  items: [],
  isLoading: false,
  error: null,

  fetchCart: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/cart');
      set({ items: response.data || [], isLoading: false });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch cart';
      console.error('Error fetching cart:', errorMessage);
      set({ error: errorMessage, isLoading: false });
      throw err;
    }
  },

  addToCart: async (productId: string, quantity: number) => {
    set({ isLoading: true, error: null });
    try {
      // First check if item already exists in cart
      const response = await api.get('/cart');
      const currentItems = response.data || [];
      const existingItem = currentItems.find((item: CartItem) => item.productId === productId);

      if (existingItem) {
        // If item exists, update quantity instead
        await api.put('/cart/update', { 
          productId, 
          quantity: existingItem.quantity + quantity 
        });
      } else {
        // If item doesn't exist, add new item
        await api.post('/cart/add', { productId, quantity });
      }

      const updatedResponse = await api.get('/cart');
      set({ items: updatedResponse.data || [], isLoading: false });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to add item to cart';
      console.error('Error adding to cart:', errorMessage);
      set({ error: errorMessage, isLoading: false });
      throw err;
    }
  },

  updateQuantity: async (productId: string, quantity: number) => {
    set({ isLoading: true, error: null });
    try {
      await api.put('/cart/update', { productId, quantity });
      const response = await api.get('/cart');
      set({ items: response.data || [], isLoading: false });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update quantity';
      console.error('Error updating cart:', errorMessage);
      set({ error: errorMessage, isLoading: false });
      throw err;
    }
  },

  removeFromCart: async (productId: string) => {
    set({ isLoading: true, error: null });
    try {
      await api.delete(`/cart/remove/${productId}`);
      const response = await api.get('/cart');
      set({ items: response.data || [], isLoading: false });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to remove item';
      console.error('Error removing from cart:', errorMessage);
      set({ error: errorMessage, isLoading: false });
      throw err;
    }
  },

  clearCart: async () => {
    set({ isLoading: true, error: null });
    try {
      await api.delete('/cart/clear');
      set({ items: [], isLoading: false });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to clear cart';
      console.error('Error clearing cart:', errorMessage);
      set({ error: errorMessage, isLoading: false });
      throw err;
    }
  },
}));

export default useCartStore;