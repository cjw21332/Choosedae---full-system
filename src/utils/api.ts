import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';
import { toast } from 'react-toastify';

export const API_URL: string = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
// Uploaded images are served from the backend origin (/uploads/...), not under /api.
const ASSET_ORIGIN = API_URL.replace(/\/api\/?$/, '');
const MAX_GET_RETRIES = 2;

const api = axios.create({
  baseURL: API_URL,
  headers: { 'Content-Type': 'application/json' },
  timeout: 15000,
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token');
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (config.data instanceof FormData) delete config.headers['Content-Type'];
  return config;
});

type RetryConfig = InternalAxiosRequestConfig & { _retries?: number };

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ message?: string; error?: string }>) => {
    const config = error.config as RetryConfig | undefined;
    const status = error.response?.status;

    // Retry only idempotent reads; retrying a POST could place an order twice.
    const retriable = !error.response || (status !== undefined && status >= 502);
    if (config && config.method === 'get' && retriable && (config._retries ?? 0) < MAX_GET_RETRIES) {
      config._retries = (config._retries ?? 0) + 1;
      await new Promise((r) => setTimeout(r, 600 * config._retries!));
      return api(config);
    }

    // Auth calls handle their own 401s (failed login, stale token on a public page); other calls go to login.
    const isAuthCall = config?.url?.startsWith('/auth/');
    if (status === 401 && !isAuthCall) {
      localStorage.removeItem('token');
      if (!window.location.pathname.startsWith('/login')) window.location.href = '/login';
      return Promise.reject(new Error('Your session has expired. Please log in again.'));
    }

    const message =
      error.response?.data?.message ||
      error.response?.data?.error ||
      (!error.response ? 'Cannot reach the server. Check that the backend is running.' : 'Something went wrong. Please try again.');
    return Promise.reject(new Error(message));
  }
);

export const getErrorMessage = (err: unknown, fallback = 'Something went wrong') =>
  err instanceof Error && err.message ? err.message : fallback;

export const getFeaturedProducts = async () => (await api.get('/products/featured')).data;

export const getOrderById = async (orderId: string) => {
  if (!orderId) throw new Error('Order ID is required');
  return (await api.get(`/orders/${orderId}`)).data;
};

const PLACEHOLDER =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200"><rect width="200" height="200" fill="#FDF2F8"/><text x="100" y="118" font-size="64" text-anchor="middle">🍨</text></svg>'
  );

export const getImageUrl = (imagePath?: string | null): string => {
  if (!imagePath) return PLACEHOLDER;
  if (/^(https?:|data:|blob:)/.test(imagePath)) return imagePath;
  return `${ASSET_ORIGIN}${imagePath.startsWith('/') ? '' : '/'}${imagePath}`;
};

// Use as <img onError={imageFallback} />: swaps a broken image for the placeholder once.
export const imageFallback = (e: React.SyntheticEvent<HTMLImageElement>) => {
  const img = e.currentTarget;
  if (img.src !== PLACEHOLDER) img.src = PLACEHOLDER;
};

export const formatPeso = (value: number) =>
  `₱${(Number(value) || 0).toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

// Connection monitoring: one toast when the API goes away, one when it returns.
let isOnline = true;
let intervalId: ReturnType<typeof setInterval> | undefined;

const checkConnection = async () => {
  try {
    await axios.get(`${API_URL}/health`, { timeout: 5000 });
    if (!isOnline) {
      isOnline = true;
      toast.success('Connection restored');
    }
  } catch {
    if (isOnline) {
      isOnline = false;
      toast.error('Lost connection to the server. Retrying…', { toastId: 'offline' });
    }
  }
};

const handleOffline = () => {
  isOnline = false;
  toast.error('You are offline', { toastId: 'offline' });
};

export const startConnectionMonitoring = (interval = 30000) => {
  intervalId = setInterval(checkConnection, interval);
  window.addEventListener('online', checkConnection);
  window.addEventListener('offline', handleOffline);
};

export const stopConnectionMonitoring = () => {
  if (intervalId) clearInterval(intervalId);
  window.removeEventListener('online', checkConnection);
  window.removeEventListener('offline', handleOffline);
};

export default api;
