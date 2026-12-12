import { create } from 'zustand';
import api, { getErrorMessage } from '../utils/api';

export interface CustomizationOption {
  id: string;
  name: string;
  description: string;
  price: number;
  emoji: string;
  category: string;
}

export interface CustomizeOptions {
  bases: CustomizationOption[];
  flavors: CustomizationOption[];
  toppings: CustomizationOption[];
  drizzles: CustomizationOption[];
}

interface CustomizeState {
  options: CustomizeOptions;
  isLoading: boolean;
  error: string | null;
  fetchOptions: () => Promise<void>;
}

const useCustomizeStore = create<CustomizeState>((set) => ({
  options: { bases: [], flavors: [], toppings: [], drizzles: [] },
  isLoading: false,
  error: null,
  fetchOptions: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/customize/options');
      set({ options: response.data, isLoading: false });
    } catch (err) {
      set({ error: getErrorMessage(err, 'Failed to load sundae options'), isLoading: false });
    }
  },
}));

export default useCustomizeStore;
