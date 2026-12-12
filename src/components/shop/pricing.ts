// Mirrors backend/order_routes.py so the totals shown match what the server charges.
export const DELIVERY_FEE = 50;
export const FREE_DELIVERY_THRESHOLD = 1000;

export const shippingFor = (subtotal: number, mode: 'delivery' | 'pickup') =>
  mode === 'delivery' && subtotal < FREE_DELIVERY_THRESHOLD ? DELIVERY_FEE : 0;
