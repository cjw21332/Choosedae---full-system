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
    if (!isLoading && !user) navigate('/login?next=/admin', { replace: true });
    else if (!isLoading && user && user.role !== 'admin') navigate('/dashboard', { replace: true });
  }, [user, isLoading, navigate]);

  if (isLoading) return <div className="flex min-h-screen items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-2 border-ink border-t-transparent" /></div>;
  if (!user || user.role !== 'admin') return null;

  return (
    <AdminLayout>
      <Routes>
        <Route path="/" element={<Navigate to="/admin/overview" replace />} />
        <Route path="/overview" element={<SalesAnalytics />} />
        <Route path="/analytics" element={<Navigate to="/admin/overview" replace />} />
        <Route path="/products" element={<ProductManagement />} />
        <Route path="/orders" element={<OrderManagement />} />
        <Route path="/users" element={<UserManagement />} />
        <Route path="/feedback" element={<FeedbackMessages />} />
        <Route path="/inventory" element={<InventoryControl />} />
        <Route path="/promotions" element={<ThemePromotions />} />
        <Route path="*" element={<Navigate to="/admin/overview" replace />} />
      </Routes>
    </AdminLayout>
  );
};

export default AdminDashboard;
