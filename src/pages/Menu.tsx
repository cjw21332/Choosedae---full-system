import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '../components/ui/Card';
import Button from '../components/ui/Button';
import { Search, Filter, ShoppingCart, Loader } from 'lucide-react';
import useProductStore from '../stores/productStore';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-toastify';

const Menu: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated } = useAuth();
  const { products, isLoading, error, fetchProducts } = useProductStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    const filters = {
      category: selectedCategory === 'all' ? undefined : selectedCategory,
      search: searchQuery,
    };
    fetchProducts(filters);
  }, [selectedCategory, searchQuery, fetchProducts]);

  const handleAddToCart = () => {
    if (!isAuthenticated) {
      setShowLoginModal(true);
    }
  };

  const categories = [
    { id: 'all', name: 'All' },
    { id: 'floats', name: 'Floats' },
    { id: 'sundaes', name: 'Sundaes' },
    { id: 'combos', name: 'Combos' },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader className="w-8 h-8 animate-spin text-pastelBlue" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-500 mb-4">{error}</p>
        <Button variant="primary" onClick={() => fetchProducts()}>
          Try Again
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Our Menu</h1>
          <p className="text-gray-600">Discover our delightful selection of treats</p>
        </div>

        <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
          <div className="flex flex-col lg:flex-row gap-4 items-start lg:items-center">
            <div className="flex-1 w-full">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search for your favorite treats..."
                  className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-pastelBlue/20 focus:border-pastelBlue transition-all"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="flex gap-2 w-full lg:w-auto">
              <div className="hidden lg:flex items-center gap-2">
                {categories.map((category) => (
                  <Button
                    key={category.id}
                    variant={selectedCategory === category.id ? 'primary' : 'outline'}
                    onClick={() => setSelectedCategory(category.id)}
                    className="px-6"
                  >
                    {category.name}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {products.map((product) => (
            <Card
              key={product.id}
              className="group overflow-hidden hover:shadow-lg transition-all duration-300 transform hover:-translate-y-1"
            >
              <div className="relative pt-[100%] overflow-hidden">
                <img
                  src={`http://localhost:5000${product.image}`}
                  alt={product.name}
                  className="absolute inset-0 w-full h-full object-cover transform group-hover:scale-105 transition-transform duration-300"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.src = 'https://via.placeholder.com/400x400?text=Image+Not+Found';
                  }}
                />
                <div className="absolute top-4 right-4">
                  <span className="px-3 py-1 bg-white/90 rounded-full text-sm font-medium text-gray-900">
                    ₱{product.price}
                  </span>
                </div>
              </div>
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  {product.name}
                </h3>
                <p className="text-gray-600 mb-6 line-clamp-2">
                  {product.description}
                </p>
                <Button
                  variant="primary"
                  fullWidth
                  onClick={handleAddToCart}
                  className="bg-gradient-to-r from-pastelBlue to-pastelPink hover:from-blue-600 hover:to-pink-500"
                >
                  <ShoppingCart className="w-4 h-4 mr-2" />
                  Add to Cart
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Login Modal */}
      {showLoginModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 max-w-sm w-full mx-4 transform animate-modal">
            <h3 className="text-xl font-semibold text-gray-900 mb-4">Proceed to Login</h3>
            <p className="text-gray-600 mb-6">
              Please sign in or create an account to add items to your cart
            </p>
            <div className="space-y-3">
              <Button
                variant="primary"
                fullWidth
                onClick={() => {
                  setShowLoginModal(false);
                  navigate('/login');
                }}
              >
                Login
              </Button>
              <Button
                variant="outline"
                fullWidth
                onClick={() => {
                  setShowLoginModal(false);
                  navigate('/register');
                }}
              >
                Register
              </Button>
              <button
                onClick={() => setShowLoginModal(false)}
                className="w-full text-sm text-gray-600 hover:text-gray-900 mt-2"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Menu;