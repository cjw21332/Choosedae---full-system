import { create } from 'zustand';
import api from '../utils/api';
import { toast } from 'react-toastify';

export interface CustomizationOption {
  id: string;
  name: string;
  description: string;
  price: number;
  image: string;
  category: string;
  available: boolean;
}

interface CustomizeOptions {
  bases: CustomizationOption[];
  flavors: CustomizationOption[];
  toppings: CustomizationOption[];
  drizzles: CustomizationOption[];
}

interface CustomizeSelections {
  base: string | null;
  flavors: string[];
  toppings: string[];
  drizzle: string | null;
}

interface CustomizeState {
  options: CustomizeOptions;
  selections: CustomizeSelections;
  isLoading: boolean;
  error: string | null;
  fetchOptions: () => Promise<void>;
  updateSelection: (category: string, id: string) => void;
  calculateTotal: () => Promise<number>;
  resetSelections: () => void;
}

const useCustomizeStore = create<CustomizeState>((set, get) => ({
  options: {
    bases: [],
    flavors: [],
    toppings: [],
    drizzles: []
  },
  selections: {
    base: null,
    flavors: [],
    toppings: [],
    drizzle: null
  },
  isLoading: false,
  error: null,

  fetchOptions: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/customize/options');
      set({ options: response.data, isLoading: false });
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Failed to fetch customization options';
      console.error('Error fetching options:', errorMessage);
      set({ error: errorMessage, isLoading: false });
      toast.error(errorMessage);
    }
  },

  updateSelection: (category, id) => {
    set((state) => {
      const newSelections = { ...state.selections };
      
      switch (category) {
        case 'base':
          newSelections.base = newSelections.base === id ? null : id;
          break;
        case 'flavors':
          if (newSelections.flavors.includes(id)) {
            newSelections.flavors = newSelections.flavors.filter(i => i !== id);
          } else if (newSelections.flavors.length < 3) {
            newSelections.flavors = [...newSelections.flavors, id];
          } else {
            toast.warning('Maximum 3 flavors allowed');
            return state;
          }
          break;
        case 'toppings':
          if (newSelections.toppings.includes(id)) {
            newSelections.toppings = newSelections.toppings.filter(i => i !== id);
          } else {
            newSelections.toppings = [...newSelections.toppings, id];
          }
          break;
        case 'drizzle':
          newSelections.drizzle = newSelections.drizzle === id ? null : id;
          break;
      }
      
      return { selections: newSelections };
    });
  },

  calculateTotal: async () => {
    try {
      const response = await api.post('/customize/calculate-price', get().selections);
      return response.data.total;
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Error calculating price';
      console.error('Error calculating total:', errorMessage);
      toast.error(errorMessage);
      return 0;
    }
  },

  resetSelections: () => {
    set({
      selections: {
        base: null,
        flavors: [],
        toppings: [],
        drizzle: null
      }
    });
  }
}));

export default useCustomizeStore;