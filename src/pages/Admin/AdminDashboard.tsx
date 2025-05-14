import React from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import AdminLayout from './Layout';
import ProductManagement from './ProductManagement';
import OrderManagement from './OrderManagement';
import SalesAnalytics from './SalesAnalytics';
import UserManagement from './UserManagement';
import FeedbackMessages from './FeedbackMessages';
import InventoryControl from './InventoryControl';
import ThemePromotions from './ThemePromotions';

const AdminDashboard: React.FC = () => {
  const { user, isLoading } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (!isLoading && (!user || user.role !== 'admin')) {
      navigate('/login');
    }
  }, [user, isLoading, navigate]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-pastelBlue"></div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return null;
  }

  return (
    <AdminLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/admin/products" replace />} />
        <Route path="/products" element={<ProductManagement />} />
        <Route path="/orders" element={<OrderManagement />} />
        <Route path="/analytics" element={<SalesAnalytics />} />
        <Route path="/users" element={<UserManagement />} />
        <Route path="/feedback" element={<FeedbackMessages />} />
        <Route path="/inventory" element={<InventoryControl />} />
        <Route path="/promotions" element={<ThemePromotions />} />
        <Route path="*" element={<Navigate to="/admin/products" replace />} />
      </Routes>
    </AdminLayout>
  );
};

export default AdminDashboard;