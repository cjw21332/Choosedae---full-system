import { create } from 'zustand';
import api from '../utils/api';
import { toast } from 'react-toastify';

interface OrderItem {
  productId: string;
  name: string;
  quantity: number;
  price: number;
  total: number;
}

export interface Order {
  id: string;
  orderId: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  items: OrderItem[];
  total: number;
  status: 'pending' | 'processing' | 'delivered' | 'cancelled';
  createdAt: string;
  updatedAt: string;
  shippingAddress: {
    street: string;
    city: string;
    province: string;
    zipCode: string;
  };
  deliveryPreference: 'delivery' | 'pickup';
  specialInstructions?: string;
}

interface OrderStore {
  orders: Order[];
  isLoading: boolean;
  error: string | null;
  fetchOrders: () => Promise<void>;
  updateOrderStatus: (orderId: string, status: Order['status']) => Promise<void>;
  createOrder: (orderData: {
    items: Array<{ productId: string; quantity: number }>;
    shippingAddress: {
      street: string;
      city: string;
      province: string;
      zipCode: string;
    };
    paymentMethod: string;
    deliveryPreference?: 'delivery' | 'pickup';
    specialInstructions?: string;
  }) => Promise<void>;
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
      const errorMessage = err instanceof Error ? err.message : 'Failed to fetch orders';
      console.error('Error fetching orders:', errorMessage);
      set({ error: errorMessage, isLoading: false });
      toast.error(errorMessage);
    }
  },

  updateOrderStatus: async (orderId: string, status: Order['status']) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status });
      set((state) => ({
        orders: state.orders.map((order) =>
          order.orderId === orderId ? { ...order, status } : order
        )
      }));
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to update order status';
      console.error('Error updating order status:', errorMessage);
      throw new Error(errorMessage);
    }
  },

  createOrder: async (orderData) => {
    set({ isLoading: true, error: null });
    try {
      const response = await api.post('/orders', orderData);
      set((state) => ({
        orders: [...state.orders, response.data],
        isLoading: false
      }));
      toast.success('Order created successfully');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to create order';
      console.error('Error creating order:', errorMessage);
      set({ error: errorMessage, isLoading: false });
      toast.error(errorMessage);
      throw err;
    }
  },
}));

export default useOrderStore;