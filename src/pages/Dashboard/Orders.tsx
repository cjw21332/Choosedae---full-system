import React, { useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Clock, Package, CheckCircle, XCircle, Loader } from 'lucide-react';
import useOrderStore, { Order } from '../../stores/orderStore';
import { toast } from 'react-toastify';
import { useNavigate } from 'react-router-dom';

interface OrderItem {
  name: string;
  quantity: number;
  price: number;
}

const Orders: React.FC = () => {
  const navigate = useNavigate();
  const { orders, isLoading, error, fetchOrders } = useOrderStore();

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      case 'processing':
        return <Package className="w-5 h-5 text-blue-500" />;
      case 'delivered':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'cancelled':
        return <XCircle className="w-5 h-5 text-red-500" />;
      default:
        return null;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'processing':
        return 'bg-blue-100 text-blue-800';
      case 'delivered':
        return 'bg-green-100 text-green-800';
      case 'cancelled':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const handleReorder = async (order: Order) => {
    try {
      const orderData = {
        items: order.items.map(item => ({
          productId: item.productId,
          quantity: item.quantity
        })),
        shippingAddress: order.shippingAddress,
        paymentMethod: 'card',
        deliveryPreference: order.deliveryPreference,
        specialInstructions: order.specialInstructions
      };
      
      await useOrderStore.getState().createOrder(orderData);
      toast.success('Order placed successfully!');
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Failed to place order';
      toast.error(errorMessage);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader className="w-8 h-8 animate-spin text-pastelBlue" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-500 mb-4">{error}</p>
        <Button variant="primary" onClick={() => fetchOrders()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-8">Order History</h1>

        {orders.length === 0 ? (
          <div className="text-center py-12">
            <h2 className="text-xl font-medium text-gray-900 mb-4">No orders yet</h2>
            <p className="text-gray-600 mb-8">Start ordering your favorite treats!</p>
            <Button variant="primary" size="lg" onClick={() => window.location.href = '/dashboard/menu'}>
              Browse Menu
            </Button>
          </div>
        ) : (
          <div className="space-y-6">
            {orders.map((order: Order) => (
              <Card key={order.id}>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h2 className="text-lg font-semibold text-gray-900">
                        Order #{order.orderId}
                      </h2>
                      <p className="text-sm text-gray-600">
                        Placed on {new Date(order.createdAt).toLocaleDateString()}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(order.status)}
                      <span className={`px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(order.status)}`}>
                        {order.status.charAt(0).toUpperCase() + order.status.slice(1)}
                      </span>
                    </div>
                  </div>

                  <div className="border-t border-b py-4 mb-4">
                    {order.items.map((item: OrderItem, index: number) => (
                      <div key={index} className="flex justify-between items-center mb-2">
                        <div>
                          <p className="font-medium text-gray-900">
                            {item.name} <span className="text-gray-600">x{item.quantity}</span>
                          </p>
                        </div>
                        <p className="text-gray-900">₱{item.price * item.quantity}</p>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="text-gray-900">
                      <span className="font-medium">Total:</span> ₱{order.total}
                    </div>
                    <div className="flex gap-3">
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => navigate(`/receipt/${order.orderId}`)}
                      >
                        View Receipt
                      </Button>
                      {order.status === 'delivered' && (
                        <Button 
                          variant="primary" 
                          size="sm"
                          onClick={() => handleReorder(order)}
                        >
                          Reorder
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default Orders;