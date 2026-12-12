import { create } from 'zustand';
import api, { getErrorMessage } from '../utils/api';

export interface OrderItem {
  productId: string;
  name: string;
  description?: string;
  image?: string;
  quantity: number;
  price: number;
  total: number;
  custom?: boolean;
}

export type OrderStatus = 'pending' | 'processing' | 'delivered' | 'cancelled';

export interface Order {
  id: string;
  orderId: string;
  userId: string;
  customerName?: string;
  customerEmail?: string;
  items: OrderItem[];
  subtotal?: number;
  shippingFee?: number;
  discount?: number;
  promoCode?: string | null;
  total: number;
  paymentMethod?: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  shippingAddress: { street?: string; barangay?: string; city?: string; province?: string; zipCode?: string };
  deliveryPreference: 'delivery' | 'pickup';
  specialInstructions?: string;
}

export interface NewOrder {
  items: Array<{ productId: string; quantity: number }>;
  shippingAddress: { street: string; barangay?: string; city: string; province: string; zipCode: string };
  paymentMethod: string;
  deliveryPreference: 'delivery' | 'pickup';
  specialInstructions?: string;
  promoCode?: string;
}

interface OrderStore {
  orders: Order[];
  isLoading: boolean;
  error: string | null;
  fetchOrders: () => Promise<void>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  cancelOrder: (orderId: string) => Promise<void>;
  createOrder: (orderData: NewOrder) => Promise<Order>;
}

const useOrderStore = create<OrderStore>((set) => ({
  orders: [],
  isLoading: false,
  error: null,

  fetchOrders: async () => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.get('/orders');
      set({ orders: response.data, isLoading: false });
    } catch (err) {
      set({ error: getErrorMessage(err, 'Failed to load orders'), isLoading: false });
    }
  },

  updateOrderStatus: async (orderId, status) => {
    await api.put(`/orders/${orderId}/status`, { status });
    set((s) => ({ orders: s.orders.map((o) => (o.orderId === orderId ? { ...o, status } : o)) }));
  },

  cancelOrder: async (orderId) => {
    await api.post(`/orders/${orderId}/cancel`);
    set((s) => ({ orders: s.orders.map((o) => (o.orderId === orderId ? { ...o, status: 'cancelled' } : o)) }));
  },

  createOrder: async (orderData) => {
    const response = await api.post('/orders', orderData);
    set((s) => ({ orders: [response.data, ...s.orders] }));
    return response.data;
  },
}));

export default useOrderStore;
