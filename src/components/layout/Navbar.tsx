import React, { useState, useEffect } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  Menu,
  ShoppingCart,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../ui/Button';
import LogoutModal from '../../components/ui/LogoutModal';

const Navbar: React.FC = () => {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [showCartModal, setShowCartModal] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const toggleMobileMenu = () => {
    setIsMobileMenuOpen(!isMobileMenuOpen);
  };

  const closeMobileMenu = () => {
    setIsMobileMenuOpen(false);
  };

  const handleCartClick = () => {
    if (!isAuthenticated) {
      setShowCartModal(true);
    } else {
      navigate('/dashboard/cart');
    }
  };

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <>
      <nav className={`fixed w-full top-0 z-50 transition-all duration-300 ${
        isScrolled ? 'bg-white/95 backdrop-blur-md shadow-md' : 'bg-transparent'
      }`}>
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16">
            {/* Logo and Desktop Navigation */}
            <div className="flex">
              <div className="flex-shrink-0 flex items-center">
                <Link to="/" className="flex items-center space-x-2 group" onClick={closeMobileMenu}>
                  <img 
                    src="/src/uploads/logo/logo_without_bg.png"
                    alt="Choosedae Logo"
                    className="h-12 w-auto transition-transform duration-300 group-hover:scale-110"
                  />
                  <span className="text-xl font-semibold bg-gradient-to-r from-pastelBlue to-pastelPink bg-clip-text text-transparent hover:from-blue-600 hover:to-pink-500 transition-all duration-300">
                    Choosedae
                  </span>
                </Link>
              </div>
              
              {/* Desktop Navigation Links */}
              <div className="hidden sm:ml-6 sm:flex sm:items-center space-x-1">
                <Link 
                  to="/" 
                  className={`px-4 py-2 text-sm font-medium rounded-full transition-all duration-300 ${
                    isActive('/') 
                      ? 'text-white bg-gradient-to-r from-pastelBlue to-pastelPink shadow-md' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  Home
                </Link>
                <Link 
                  to="/menu" 
                  className={`px-4 py-2 text-sm font-medium rounded-full transition-all duration-300 ${
                    isActive('/menu') 
                      ? 'text-white bg-gradient-to-r from-pastelBlue to-pastelPink shadow-md' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  Menu
                </Link>
                <Link 
                  to="/about" 
                  className={`px-4 py-2 text-sm font-medium rounded-full transition-all duration-300 ${
                    isActive('/about') 
                      ? 'text-white bg-gradient-to-r from-pastelBlue to-pastelPink shadow-md' 
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
                  }`}
                >
                  About
                </Link>
              </div>
            </div>
            
            {/* Right side buttons */}
            <div className="hidden sm:flex items-center space-x-4">
              <button 
                onClick={handleCartClick}
                className="p-2 text-gray-600 hover:text-pastelBlue rounded-full hover:bg-gray-50 transition-all duration-300 group"
              >
                <ShoppingCart className="h-6 w-6 transform group-hover:scale-110" />
              </button>
              
              {!isAuthenticated && (
                <div className="flex items-center space-x-3">
                  <Link to="/login">
                    <Button 
                      variant="outline" 
                      size="sm"
                      className="hover:bg-pastelBlue/10 transition-all duration-300"
                    >
                      Login
                    </Button>
                  </Link>
                  <Link to="/register">
                    <Button 
                      variant="primary" 
                      size="sm"
                      className="bg-gradient-to-r from-pastelBlue to-pastelPink hover:from-blue-600 hover:to-pink-500 transition-all duration-300"
                    >
                      Register
                    </Button>
                  </Link>
                </div>
              )}
            </div>
            
            {/* Mobile menu button */}
            <div className="flex items-center sm:hidden">
              <button
                onClick={toggleMobileMenu}
                className="p-2 rounded-md text-gray-600 hover:text-pastelBlue hover:bg-gray-50 focus:outline-none transition-all duration-300"
              >
                {isMobileMenuOpen ? (
                  <X className="h-6 w-6" />
                ) : (
                  <Menu className="h-6 w-6" />
                )}
              </button>
            </div>
          </div>
        </div>
        
        {/* Mobile menu */}
        <div 
          className={`sm:hidden transition-all duration-300 ease-in-out ${
            isMobileMenuOpen 
              ? 'opacity-100 translate-y-0' 
              : 'opacity-0 -translate-y-2 pointer-events-none'
          }`}
        >
          <div className="pt-2 pb-3 space-y-1 bg-white shadow-lg rounded-b-2xl">
            <Link 
              to="/" 
              className={`block px-4 py-2 text-base font-medium ${
                isActive('/') 
                  ? 'text-white bg-gradient-to-r from-pastelBlue to-pastelPink' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
              onClick={closeMobileMenu}
            >
              Home
            </Link>
            <Link 
              to="/menu" 
              className={`block px-4 py-2 text-base font-medium ${
                isActive('/menu') 
                  ? 'text-white bg-gradient-to-r from-pastelBlue to-pastelPink' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
              onClick={closeMobileMenu}
            >
              Menu
            </Link>
            <Link 
              to="/about" 
              className={`block px-4 py-2 text-base font-medium ${
                isActive('/about') 
                  ? 'text-white bg-gradient-to-r from-pastelBlue to-pastelPink' 
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              }`}
              onClick={closeMobileMenu}
            >
              About
            </Link>
            
            {!isAuthenticated && (
              <div className="p-4 space-y-2">
                <Link to="/login" onClick={closeMobileMenu}>
                  <Button variant="outline" size="sm" fullWidth>
                    Login
                  </Button>
                </Link>
                <Link to="/register" onClick={closeMobileMenu}>
                  <Button 
                    variant="primary" 
                    size="sm" 
                    fullWidth
                    className="bg-gradient-to-r from-pastelBlue to-pastelPink hover:from-blue-600 hover:to-pink-500"
                  >
                    Register
                  </Button>
                </Link>
              </div>
            )}
          </div>
        </div>
      </nav>

      {/* Cart Modal */}
      {showCartModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4 transform animate-modal">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Sign in to view cart</h3>
            <p className="text-gray-600 mb-6">
              Please sign in or create an account to start shopping
            </p>
            <div className="space-y-3">
              <Link to="/login">
                <Button variant="primary" fullWidth>
                  Sign In
                </Button>
              </Link>
              <Link to="/register">
                <Button variant="outline" fullWidth>
                  Create Account
                </Button>
              </Link>
              <button
                onClick={() => setShowCartModal(false)}
                className="w-full text-sm text-gray-600 hover:text-gray-900 mt-2"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default Navbar;