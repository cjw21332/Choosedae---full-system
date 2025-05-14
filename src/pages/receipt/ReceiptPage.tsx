import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { ArrowLeft, Printer, Download, Loader } from 'lucide-react';
import { getOrderById } from '../../utils/api';
import { toast } from 'react-toastify';

interface OrderItem {
  name: string;
  quantity: number;
  price: number;
  total: number;
}

interface Order {
  id: string;
  items: OrderItem[];
  total: number;
  status: string;
  createdAt: string;
  shippingAddress: {
    street: string;
    city: string;
    province: string;
    zipCode: string;
  };
  deliveryPreference: 'delivery' | 'pickup';
  specialInstructions?: string;
}

const ReceiptPage: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchOrder = async () => {
      try {
        if (!orderId) return;
        const data = await getOrderById(orderId);
        setOrder(data);
      } catch (error) {
        toast.error('Failed to fetch order details');
        console.error('Error fetching order:', error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchOrder();
  }, [orderId]);

  const handlePrint = () => {
    window.print();
  };

  const handleDownload = () => {
    window.print(); // For now, we'll use print as PDF. Later we can implement proper PDF generation
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader className="w-8 h-8 animate-spin text-pastelBlue" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="p-6 text-center">
        <p className="text-red-500 mb-4">Order not found</p>
        <Button variant="primary" onClick={() => navigate('/dashboard/orders')}>
          Back to Orders
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <div className="flex justify-between items-center mb-6">
        <Button
          variant="outline"
          onClick={() => navigate('/dashboard/orders')}
          className="print:hidden"
        >
          <ArrowLeft className="w-4 h-4 mr-2" />
          Back to Orders
        </Button>
        <div className="flex gap-2 print:hidden">
          <Button variant="outline" onClick={handlePrint}>
            <Printer className="w-4 h-4 mr-2" />
            Print
          </Button>
          <Button variant="outline" onClick={handleDownload}>
            <Download className="w-4 h-4 mr-2" />
            Download
          </Button>
        </div>
      </div>

      <Card className="mb-8">
        <CardContent className="p-8">
          <div className="flex justify-between items-start mb-8">
            <div>
              <h1 className="text-2xl font-bold text-gray-900 mb-2">
                Order Receipt
              </h1>
              <p className="text-gray-600">
                Order #{order.id}
              </p>
              <p className="text-gray-600">
                Date: {new Date(order.createdAt).toLocaleDateString()}
              </p>
            </div>
            <div className="text-right">
              <img 
                src="/src/uploads/logo/logo_without_bg.png"
                alt="Choosedae"
                className="h-16 w-auto mb-2"
              />
              <p className="text-xl font-semibold bg-gradient-to-r from-pastelBlue to-pastelPink bg-clip-text text-transparent">
                Choosedae
              </p>
            </div>
          </div>

          <div className="border-t border-b py-6 mb-6">
            <h2 className="text-lg font-semibold mb-4">Order Details</h2>
            <div className="space-y-4">
              {order.items.map((item, index) => (
                <div key={index} className="flex justify-between">
                  <div>
                    <p className="font-medium">{item.name}</p>
                    <p className="text-sm text-gray-600">Quantity: {item.quantity}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-medium">₱{item.total}</p>
                    <p className="text-sm text-gray-600">₱{item.price} each</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <h2 className="text-lg font-semibold mb-4">Delivery Information</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-gray-600">Delivery Method:</p>
                <p className="font-medium">{order.deliveryPreference}</p>
              </div>
              <div>
                <p className="text-gray-600">Status:</p>
                <p className="font-medium capitalize">{order.status}</p>
              </div>
              {order.deliveryPreference === 'delivery' && (
                <div className="col-span-2">
                  <p className="text-gray-600">Delivery Address:</p>
                  <p className="font-medium">
                    {order.shippingAddress.street},
                    {order.shippingAddress.city},
                    {order.shippingAddress.province},
                    {order.shippingAddress.zipCode}
                  </p>
                </div>
              )}
              {order.specialInstructions && (
                <div className="col-span-2">
                  <p className="text-gray-600">Special Instructions:</p>
                  <p className="font-medium">{order.specialInstructions}</p>
                </div>
              )}
            </div>
          </div>

          <div className="border-t pt-6">
            <div className="flex justify-between items-center">
              <div className="text-lg font-semibold">Total Amount</div>
              <div className="text-2xl font-bold">₱{order.total}</div>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="text-center text-gray-500 text-sm">
        <p>Thank you for choosing Choosedae!</p>
        <p>For any questions, please contact support@choosedae.com</p>
      </div>
    </div>
  );
};

export default ReceiptPage;