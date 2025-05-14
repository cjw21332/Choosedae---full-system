import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import useCartStore from '../../stores/cartStore';
import useOrderStore from '../../stores/orderStore';
import { toast } from 'react-toastify';
import { Loader } from 'lucide-react';
import { CartItem } from '../../types';

const PROMO_CODES = {
  'STUDENTCOOL10': {
    discount: 0.10,
    description: '🎓 Student Discount - 10% OFF'
  },
  'SUMMERCHILL15': {
    discount: 0.15,
    description: '☀️ Summer Special - 15% OFF'
  }
};

const Checkout: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, isLoading: cartLoading, clearCart } = useCartStore();
  const { createOrder } = useOrderStore();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    deliveryPreference: 'delivery',
    paymentMethod: 'cod',
    specialInstructions: '',
    promoCode: '',
  });

  const [appliedPromo, setAppliedPromo] = useState<{
    code: string;
    discount: number;
    description: string;
  } | null>(null);

  useEffect(() => {
    if (user) {
      setFormData(prev => ({
        ...prev,
        name: `${user.firstName} ${user.lastName}`,
        email: user.email,
        phone: user.phone || '',
        address: user.address?.street || '',
        city: 'Quezon City',
        province: 'Metro Manila',
        zipCode: user.address?.zipCode || '',
      }));
    }
  }, [user]);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>
  ) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const calculateSubtotal = () => {
    return items.reduce((sum: number, item: CartItem) => {
      if (item && item.product && typeof item.product.price === 'number') {
        return sum + (item.product.price * item.quantity);
      }
      return sum;
    }, 0);
  };

  const handleApplyPromoCode = () => {
    const code = formData.promoCode.toUpperCase();
    if (PROMO_CODES[code as keyof typeof PROMO_CODES]) {
      const promo = PROMO_CODES[code as keyof typeof PROMO_CODES];
      setAppliedPromo({
        code,
        discount: promo.discount,
        description: promo.description
      });
      toast.success(`Promo code ${code} applied successfully!`);
    } else {
      toast.error('Invalid promo code');
    }
  };

  const subtotal = calculateSubtotal();
  const shipping = formData.deliveryPreference === 'delivery' ? 50 : 0;
  const discount = appliedPromo ? subtotal * appliedPromo.discount : 0;
  const total = subtotal + shipping - discount;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      if (!items.length) {
        throw new Error('Your cart is empty');
      }

      const orderItems = items.map(item => ({
        productId: item.productId,
        quantity: item.quantity
      }));

      await createOrder({
        items: orderItems,
        shippingAddress: {
          street: formData.address,
          city: formData.city,
          province: formData.province,
          zipCode: formData.zipCode
        },
        paymentMethod: formData.paymentMethod,
        deliveryPreference: formData.deliveryPreference as 'delivery' | 'pickup',
        specialInstructions: formData.specialInstructions || undefined,
        promoCode: appliedPromo?.code
      });

      await clearCart();
      toast.success('Order placed successfully!');
      navigate('/dashboard/orders');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to place order';
      toast.error(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (cartLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader className="w-8 h-8 animate-spin text-pastelBlue" />
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-xl font-medium text-gray-900 mb-4">Your cart is empty</h2>
        <p className="text-gray-600 mb-8">Add some items to your cart before checking out.</p>
        <Button 
          variant="primary" 
          size="lg"
          onClick={() => navigate('/dashboard/menu')}
        >
          Browse Menu
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">Checkout</h1>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <div>
            <form onSubmit={handleSubmit} className="space-y-6">
              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Type</h2>
                  <div className="space-y-4">
                    <label className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="deliveryPreference"
                        value="delivery"
                        checked={formData.deliveryPreference === 'delivery'}
                        onChange={handleChange}
                        className="h-4 w-4 text-pastelBlue"
                      />
                      <span>Delivery (₱50)</span>
                    </label>
                    <label className="flex items-center space-x-3">
                      <input
                        type="radio"
                        name="deliveryPreference"
                        value="pickup"
                        checked={formData.deliveryPreference === 'pickup'}
                        onChange={handleChange}
                        className="h-4 w-4 text-pastelBlue"
                      />
                      <span>Store Pickup (Free)</span>
                    </label>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h2>
                  <div className="space-y-4">
                    <Input
                      label="Full Name"
                      name="name"
                      value={formData.name}
                      disabled
                      required
                    />
                    <Input
                      label="Email"
                      type="email"
                      name="email"
                      value={formData.email}
                      disabled
                      required
                    />
                    <Input
                      label="Phone"
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      disabled
                      required
                    />
                  </div>
                </CardContent>
              </Card>

              {formData.deliveryPreference === 'delivery' && (
                <Card>
                  <CardContent className="p-6">
                    <h2 className="text-lg font-semibold text-gray-900 mb-4">Delivery Address</h2>
                    <div className="space-y-4">
                      <Input
                        label="Street Address"
                        name="address"
                        value={formData.address}
                        onChange={handleChange}
                        required
                      />
                      <div className="grid grid-cols-2 gap-4">
                        <Input
                          label="City"
                          name="city"
                          value={formData.city}
                          onChange={handleChange}
                          disabled
                        />
                        <Input
                          label="Province"
                          name="province"
                          value={formData.province}
                          onChange={handleChange}
                          disabled
                        />
                      </div>
                      <Input
                        label="ZIP Code"
                        name="zipCode"
                        value={formData.zipCode}
                        onChange={handleChange}
                        required
                      />
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Payment Method</h2>
                  <div className="space-y-4">
                    {formData.deliveryPreference === 'delivery' ? (
                      <>
                        <label className="flex items-center space-x-3">
                          <input
                            type="radio"
                            name="paymentMethod"
                            value="cod"
                            checked={formData.paymentMethod === 'cod'}
                            onChange={handleChange}
                            className="h-4 w-4 text-pastelBlue"
                          />
                          <span>Cash on Delivery</span>
                        </label>
                        <label className="flex items-center space-x-3">
                          <input
                            type="radio"
                            name="paymentMethod"
                            value="card"
                            checked={formData.paymentMethod === 'card'}
                            onChange={handleChange}
                            className="h-4 w-4 text-pastelBlue"
                          />
                          <span>Credit/Debit Card</span>
                        </label>
                      </>
                    ) : (
                      <>
                        <label className="flex items-center space-x-3">
                          <input
                            type="radio"
                            name="paymentMethod"
                            value="cash"
                            checked={formData.paymentMethod === 'cash'}
                            onChange={handleChange}
                            className="h-4 w-4 text-pastelBlue"
                          />
                          <span>Cash Payment (Upon Pickup)</span>
                        </label>
                        <label className="flex items-center space-x-3">
                          <input
                            type="radio"
                            name="paymentMethod"
                            value="card"
                            checked={formData.paymentMethod === 'card'}
                            onChange={handleChange}
                            className="h-4 w-4 text-pastelBlue"
                          />
                          <span>Credit/Debit Card</span>
                        </label>
                        <label className="flex items-center space-x-3">
                          <input
                            type="radio"
                            name="paymentMethod"
                            value="gcash"
                            checked={formData.paymentMethod === 'gcash'}
                            onChange={handleChange}
                            className="h-4 w-4 text-pastelBlue"
                          />
                          <span>GCash</span>
                        </label>
                      </>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <h2 className="text-lg font-semibold text-gray-900 mb-4">Additional Information</h2>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        Special Instructions (Optional)
                      </label>
                      <textarea
                        name="specialInstructions"
                        value={formData.specialInstructions}
                        onChange={handleChange}
                        rows={3}
                        className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-pastelBlue"
                        placeholder="Any special requests or notes?"
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </form>
          </div>

          <div>
            <Card className="sticky top-6">
              <CardContent className="p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h2>
                
                <div className="space-y-4 mb-6">
                  {items.map((item: CartItem) => (
                    <div key={item.productId} className="flex justify-between">
                      <div>
                        <p className="font-medium text-gray-900">
                          {item.product?.name || 'Product'} <span className="text-gray-600">x{item.quantity}</span>
                        </p>
                      </div>
                      <p className="text-gray-900">₱{((item.product?.price || 0) * item.quantity).toFixed(2)}</p>
                    </div>
                  ))}
                </div>

                <div className="border-t pt-4 space-y-2">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>₱{subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Shipping</span>
                    <span>₱{shipping.toFixed(2)}</span>
                  </div>
                  {appliedPromo && (
                    <div className="flex justify-between text-green-600">
                      <span>Discount ({appliedPromo.description})</span>
                      <span>-₱{discount.toFixed(2)}</span>
                    </div>
                  )}
                  <div className="pt-2 border-t">
                    <div className="flex justify-between font-semibold text-gray-900">
                      <span>Total</span>
                      <span>₱{total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 space-y-4">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Enter promo code"
                      name="promoCode"
                      value={formData.promoCode}
                      onChange={handleChange}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleApplyPromoCode}
                      disabled={!formData.promoCode}
                    >
                      Apply
                    </Button>
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    fullWidth
                    onClick={handleSubmit}
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? (
                      <>
                        <Loader className="w-4 h-4 mr-2 animate-spin" />
                        Processing...
                      </>
                    ) : (
                      'Place Order'
                    )}
                  </Button>
                </div>

                <p className="text-sm text-gray-500 mt-4">
                  By placing your order, you agree to our Terms of Service and Privacy Policy.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Checkout;