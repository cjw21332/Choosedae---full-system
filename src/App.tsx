import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Link, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';

import { AuthProvider } from './contexts/AuthContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import Button from './components/ui/Button';

import Landing from './pages/Landing';
import Login from './pages/Auth/Login';
import Register from './pages/Auth/Register';
import ForgotPassword from './pages/Auth/ForgotPassword';
import Dashboard from './pages/Dashboard';
import AdminDashboard from './pages/Admin/AdminDashboard';
import ReceiptPage from './pages/receipt/ReceiptPage';
import About from './pages/About';
import Menu from './pages/Dashboard/Menu';

import { startConnectionMonitoring, stopConnectionMonitoring } from './utils/api';

const PublicPage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <div className="flex min-h-screen flex-col">
    <Navbar />
    <main className="flex-1">{children}</main>
    <Footer />
  </div>
);

const NotFound: React.FC = () => (
  <PublicPage>
    <div className="mx-auto max-w-md px-4 py-24 text-center">
      <p className="price text-sm text-ink-muted">404</p>
      <h1 className="mt-2 text-4xl font-semibold">This scoop melted.</h1>
      <p className="mt-3 text-ink-soft">The page you were looking for isn't here.</p>
      <Link to="/"><Button className="mt-8">Back to home</Button></Link>
    </div>
  </PublicPage>
);

const ScrollToTop: React.FC = () => {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  return null;
};

function App() {
  useEffect(() => {
    startConnectionMonitoring();
    return () => stopConnectionMonitoring();
  }, []);

  return (
    <BrowserRouter>
      <ScrollToTop />
      <AuthProvider>
        <Routes>
          <Route path="/" element={<PublicPage><Landing /></PublicPage>} />
          <Route path="/about" element={<PublicPage><About /></PublicPage>} />
          <Route path="/menu" element={<PublicPage><Menu /></PublicPage>} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/dashboard/*" element={<Dashboard />} />
          <Route path="/admin/*" element={<AdminDashboard />} />
          <Route path="/receipt/:orderId" element={<ReceiptPage />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
        <ToastContainer position="bottom-right" autoClose={3500} hideProgressBar closeOnClick pauseOnHover newestOnTop limit={3} />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
