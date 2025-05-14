import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Minus, Plus, Trash2, ShoppingCart, Loader, RefreshCw } from 'lucide-react';
import useCartStore from '../../stores/cartStore';
import { toast } from 'react-toastify';
import { CartItem } from '../../types';

const Cart: React.FC = () => {
  const { items, isLoading, error, fetchCart, updateQuantity, removeFromCart } = useCartStore();
  const [isUpdating, setIsUpdating] = useState<string | null>(null);
  const [isRemoving, setIsRemoving] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    const loadCart = async () => {
      try {
        await fetchCart();
      } catch (error) {
        console.error('Failed to load cart:', error);
      }
    };
    loadCart();
  }, [fetchCart]);

  const handleUpdateQuantity = async (productId: string, change: number) => {
    try {
      setIsUpdating(productId);
      const item = items.find((item: CartItem) => item.productId === productId);
      if (item) {
        const newQuantity = Math.max(1, item.quantity + change);
        await updateQuantity(productId, newQuantity);
        toast.success('Cart updated successfully');
      }
    } catch (err) {
      toast.error('Failed to update quantity. Please try again.');
    } finally {
      setIsUpdating(null);
    }
  };

  const handleRemoveItem = async (productId: string) => {
    try {
      setIsRemoving(productId);
      await removeFromCart(productId);
      toast.success('Item removed from cart');
    } catch (err) {
      toast.error('Failed to remove item. Please try again.');
    } finally {
      setIsRemoving(null);
    }
  };

  const handleRetry = async () => {
    setRetryCount(prev => prev + 1);
    try {
      await fetchCart();
      toast.success('Cart refreshed successfully');
    } catch (err) {
      toast.error('Failed to refresh cart. Please try again.');
    }
  };

  const calculateSubtotal = () => {
    return items.reduce((sum: number, item: CartItem) => {
      if (item && item.product && typeof item.product.price === 'number') {
        return sum + (item.product.price * item.quantity);
      }
      return sum;
    }, 0);
  };

  const subtotal = calculateSubtotal();
  const shipping = items.length > 0 ? 50 : 0;
  const total = subtotal + shipping;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <Loader className="w-12 h-12 text-pastelBlue animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading your cart...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-red-50 p-6 rounded-lg mb-6">
            <h2 className="text-xl font-medium text-red-800 mb-2">Error Loading Cart</h2>
            <p className="text-red-600 mb-4">{error}</p>
            <Button 
              variant="primary" 
              onClick={handleRetry}
              className="inline-flex items-center"
            >
              <RefreshCw className="w-4 h-4 mr-2" />
              Retry {retryCount > 0 ? `(${retryCount})` : ''}
            </Button>
          </div>
        </div>
      </div>
    );
  }

  if (!items || items.length === 0) {
    return (
      <div className="p-6">
        <div className="max-w-4xl mx-auto text-center py-12">
          <ShoppingCart className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h2 className="text-xl font-medium text-gray-900 mb-4">Your cart is empty</h2>
          <p className="text-gray-600 mb-8">Add some delicious treats to your cart!</p>
          <Link to="/dashboard/menu">
            <Button variant="primary" size="lg">
              Browse Menu
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-2xl font-bold text-gray-900">Shopping Cart</h1>
          <p className="text-sm text-gray-600">
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {items.map((item: CartItem) => (
              <Card key={item.productId} className="overflow-hidden">
                <CardContent className="p-4">
                  <div className="flex items-center gap-4">
                    {item.product && (
                      <>
                        <div className="w-24 h-24 relative rounded-lg overflow-hidden flex-shrink-0">
                          <img
                            src={`http://localhost:5000${item.product.image}`}
                            alt={item.product.name}
                            className="w-full h-full object-cover"
                            onError={(e) => {
                              const target = e.target as HTMLImageElement;
                              target.src = 'https://via.placeholder.com/96x96?text=Image+Not+Found';
                            }}
                          />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="text-lg font-medium text-gray-900 truncate">
                            {item.product.name}
                          </h3>
                          <p className="text-sm text-gray-600 mb-2 line-clamp-2">
                            {item.product.description}
                          </p>
                          <p className="text-lg font-semibold text-gray-900">
                            ₱{item.product.price}
                          </p>
                        </div>
                      </>
                    )}
                    <div className="flex flex-col items-end gap-4">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUpdateQuantity(item.productId, -1)}
                          disabled={isUpdating === item.productId || item.quantity <= 1}
                          className="p-1 h-8 w-8"
                        >
                          <Minus className="w-4 h-4" />
                        </Button>
                        <span className="w-12 text-center font-medium">
                          {isUpdating === item.productId ? (
                            <Loader className="w-4 h-4 mx-auto animate-spin" />
                          ) : (
                            item.quantity
                          )}
                        </span>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleUpdateQuantity(item.productId, 1)}
                          disabled={isUpdating === item.productId}
                          className="p-1 h-8 w-8"
                        >
                          <Plus className="w-4 h-4" />
                        </Button>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleRemoveItem(item.productId)}
                        disabled={isRemoving === item.productId}
                        className="text-red-600 hover:text-red-700"
                      >
                        {isRemoving === item.productId ? (
                          <Loader className="w-4 h-4 animate-spin" />
                        ) : (
                          <Trash2 className="w-4 h-4" />
                        )}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="lg:sticky lg:top-6">
            <Card>
              <CardContent className="p-6">
                <h2 className="text-lg font-semibold text-gray-900 mb-4">Order Summary</h2>
                <div className="space-y-3">
                  <div className="flex justify-between text-gray-600">
                    <span>Subtotal</span>
                    <span>₱{subtotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-gray-600">
                    <span>Shipping</span>
                    <span>₱{shipping.toFixed(2)}</span>
                  </div>
                  <div className="pt-3 border-t">
                    <div className="flex justify-between font-semibold text-gray-900">
                      <span>Total</span>
                      <span>₱{total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
                <Link to="/dashboard/checkout">
                  <Button variant="primary" size="lg" fullWidth className="mt-6">
                    Proceed to Checkout
                  </Button>
                </Link>
                <p className="text-sm text-gray-500 mt-4 text-center">
                  Free shipping on orders above ₱1,000
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Cart;