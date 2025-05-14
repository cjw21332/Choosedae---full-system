import axios from 'axios';
import { toast } from 'react-toastify';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const MAX_RETRIES = 3;
const RETRY_DELAY = 1000;

const api = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 15000,
});

// Retry failed requests
const retryRequest = async (error: any, retryCount = 0) => {
  const { config } = error;
  
  if (!config || retryCount >= MAX_RETRIES) {
    return Promise.reject(error);
  }

  // Wait before retrying
  await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * (retryCount + 1)));
  
  return api({
    ...config,
    headers: {
      ...config.headers,
      'Retry-Count': retryCount + 1,
    },
  }).catch(err => retryRequest(err, retryCount + 1));
};

// Add a request interceptor to handle different content types
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    
    // Don't set Content-Type for FormData
    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }
    
    return config;
  },
  (error) => {
    console.error('Request error:', error);
    return Promise.reject(error);
  }
);

// Add a response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    // Handle network errors
    if (!error.response) {
      console.error('Network error:', error);
      
      // Attempt to retry the request
      try {
        return await retryRequest(error);
      } catch (retryError) {
        return Promise.reject(new Error('Network error - please check your connection'));
      }
    }

    // Handle 401 Unauthorized
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
      return Promise.reject(new Error('Session expired - please login again'));
    }

    // Handle 500 Internal Server Error
    if (error.response?.status === 500) {
      console.error('Server error:', error.response.data);
      
      // Attempt to retry server errors
      try {
        return await retryRequest(error);
      } catch (retryError) {
        return Promise.reject(new Error('Server error - please try again later'));
      }
    }

    // Handle other errors
    const errorMessage = error.response?.data?.message || error.message || 'An error occurred';
    console.error('API error:', errorMessage);
    return Promise.reject(new Error(errorMessage));
  }
);

// Health check function
export const checkApiHealth = async () => {
  try {
    await api.get('/health');
    return true;
  } catch (error) {
    console.error('API health check failed:', error);
    return false;
  }
};

// Retry wrapper for API calls
export const withRetry = async (apiCall: () => Promise<any>, maxRetries = MAX_RETRIES) => {
  let lastError;
  
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await apiCall();
    } catch (error) {
      console.error(`Attempt ${i + 1} failed:`, error);
      lastError = error;
      
      if (i < maxRetries - 1) {
        await new Promise(resolve => setTimeout(resolve, RETRY_DELAY * (i + 1)));
      }
    }
  }
  
  throw lastError;
};

// Profile
export const getProfile = async () => {
  return withRetry(async () => {
    const response = await api.get('/auth/user');
    return response.data;
  });
};

export const updateProfile = async (userData: {
  firstName?: string;
  lastName?: string;
  phone?: string;
  address?: {
    street: string;
    city: string;
    province: string;
    zipCode: string;
  };
  deliveryPreference?: 'delivery' | 'pickup';
  birthday?: string;
}) => {
  return withRetry(async () => {
    const response = await api.put('/auth/user', userData);
    return response.data;
  });
};

export const changePassword = async (passwords: {
  currentPassword: string;
  newPassword: string;
}) => {
  return withRetry(async () => {
    const response = await api.post('/auth/change-password', passwords);
    return response.data;
  });
};

// Products
export const getProducts = async (filters?: {
  category?: string;
  search?: string;
  priceRange?: [number, number];
}) => {
  return withRetry(async () => {
    const params = new URLSearchParams();
    if (filters?.category) params.append('category', filters.category);
    if (filters?.search) params.append('search', filters.search);
    if (filters?.priceRange) {
      params.append('minPrice', filters.priceRange[0].toString());
      params.append('maxPrice', filters.priceRange[1].toString());
    }
    
    const response = await api.get(`/products?${params.toString()}`);
    return response.data;
  });
};

export const getFeaturedProducts = async () => {
  return withRetry(async () => {
    const response = await api.get('/products/featured');
    return response.data;
  });
};

export const addProduct = async (formData: FormData) => {
  return withRetry(async () => {
    const response = await api.post('/products', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  });
};

export const updateProduct = async (id: string, formData: FormData) => {
  return withRetry(async () => {
    const response = await api.put(`/products/${id}`, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    return response.data;
  });
};

export const deleteProduct = async (id: string) => {
  return withRetry(async () => {
    const response = await api.delete(`/products/${id}`);
    return response.data;
  });
};

// Cart
export const getCart = async () => {
  return withRetry(async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      throw new Error('No authentication token found');
    }

    const response = await api.get('/cart', {
      headers: {
        Authorization: `Bearer ${token}`
      }
    });
    return response.data;
  });
};

export const addToCart = async (productId: string, quantity: number) => {
  return withRetry(async () => {
    const response = await api.post('/cart/add', { productId, quantity });
    return response.data;
  });
};

export const updateCartItem = async (productId: string, quantity: number) => {
  return withRetry(async () => {
    const response = await api.put('/cart/update', { productId, quantity });
    return response.data;
  });
};

export const removeFromCart = async (productId: string) => {
  return withRetry(async () => {
    const response = await api.delete(`/cart/remove/${productId}`);
    return response.data;
  });
};

export const clearCart = async () => {
  return withRetry(async () => {
    const response = await api.delete('/cart/clear');
    return response.data;
  });
};

// Orders
export const getOrders = async () => {
  return withRetry(async () => {
    const response = await api.get('/orders');
    return response.data;
  });
};

export const getOrderById = async (orderId: string) => {
  return withRetry(async () => {
    if (!orderId) {
      throw new Error('Order ID is required');
    }
    const response = await api.get(`/orders/${orderId}`);
    return response.data;
  });
};

export const createOrder = async (orderData: {
  items: Array<{ productId: string; quantity: number }>;
  shippingAddress: {
    street: string;
    barangay: string;
    city: string;
    province: string;
    zipCode: string;
  };
  paymentMethod: string;
  deliveryPreference?: 'delivery' | 'pickup';
  specialInstructions?: string;
}) => {
  return withRetry(async () => {
    const response = await api.post('/orders', orderData);
    return response.data;
  });
};

// Feedback
export const sendFeedback = async (feedbackData: {
  subject: string;
  category: string;
  message: string;
}) => {
  return withRetry(async () => {
    const response = await api.post('/feedback', feedbackData);
    return response.data;
  });
};

// Customization
export const getCustomizationOptions = async () => {
  return withRetry(async () => {
    const response = await api.get('/customize/options');
    return response.data;
  });
};

export const calculateCustomPrice = async (selections: {
  base: string;
  flavors: string[];
  toppings: string[];
  drizzle: string;
}) => {
  return withRetry(async () => {
    const response = await api.post('/customize/calculate-price', selections);
    return response.data;
  });
};

// Image handling
export const getImageUrl = (imagePath: string | null | undefined): string => {
  if (!imagePath) {
    return '/assets/product-placeholder.png';
  }
  return `${API_URL}${imagePath}`;
};

// Connection status monitoring
let isOnline = true;
let connectionCheckInterval: NodeJS.Timeout;

const checkConnection = async () => {
  try {
    const isHealthy = await checkApiHealth();
    if (!isHealthy && isOnline) {
      isOnline = false;
      toast.error('Lost connection to server. Retrying...');
    } else if (isHealthy && !isOnline) {
      isOnline = true;
      toast.success('Connection restored!');
    }
  } catch (error) {
    console.error('Connection check failed:', error);
  }
};

// Start connection monitoring
export const startConnectionMonitoring = (interval = 30000) => {
  connectionCheckInterval = setInterval(checkConnection, interval);
  window.addEventListener('online', checkConnection);
  window.addEventListener('offline', () => {
    isOnline = false;
    toast.error('Internet connection lost');
  });
};

// Stop connection monitoring
export const stopConnectionMonitoring = () => {
  if (connectionCheckInterval) {
    clearInterval(connectionCheckInterval);
  }
  window.removeEventListener('online', checkConnection);
  window.removeEventListener('offline', () => {});
};

export default api;