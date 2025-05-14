import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Search, Filter, ShoppingCart, Loader, SlidersHorizontal } from 'lucide-react';
import useProductStore from '../../stores/productStore';
import useCartStore from '../../stores/cartStore';
import { toast } from 'react-toastify';
import { Product } from '../../types';

const Menu: React.FC = () => {
  const { products, isLoading, error, fetchProducts } = useProductStore();
  const { addToCart } = useCartStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [priceRange, setPriceRange] = useState<[number, number]>([0, 100]);
  const [showFilters, setShowFilters] = useState(false);
  const [isAdding, setIsAdding] = useState<string | null>(null);

  const categories = [
    { id: 'all', name: 'All' },
    { id: 'floats', name: 'Floats' },
    { id: 'combos', name: 'Combos' },
    { id: 'sundaes', name: 'Sundaes' },
  ];

  useEffect(() => {
    const filters = {
      category: selectedCategory === 'all' ? undefined : selectedCategory,
      search: searchQuery,
      priceRange,
    };
    fetchProducts(filters);
  }, [selectedCategory, searchQuery, priceRange, fetchProducts]);

  const handleAddToCart = async (productId: string) => {
    try {
      setIsAdding(productId);
      await addToCart(productId, 1);
      toast.success('Added to cart!', {
        icon: '🛒',
        style: { background: '#A0D8EF', color: '#fff' }
      });
    } catch (err) {
      toast.error('Failed to add to cart');
    } finally {
      setIsAdding(null);
    }
  };

  const groupProductsByCategory = (products: Product[]) => {
    const grouped = products.reduce((acc: { [key: string]: Product[] }, product) => {
      const category = product.category || 'Uncategorized';
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(product);
      return acc;
    }, {});

    return Object.entries(grouped).sort(([a], [b]) => a.localeCompare(b));
  };

  const getFilteredProducts = () => {
    let filtered = products;
    
    if (searchQuery) {
      filtered = filtered.filter(product => 
        product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.description.toLowerCase().includes(searchQuery.toLowerCase())
      );
    }
    
    if (selectedCategory !== 'all') {
      filtered = filtered.filter(product => product.category === selectedCategory);
    }

    filtered = filtered.filter(product => 
      product.price >= priceRange[0] && product.price <= priceRange[1]
    );
    
    return filtered;
  };

  const filteredProducts = getFilteredProducts();
  const groupedProducts = groupProductsByCategory(filteredProducts);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader className="w-12 h-12 text-pastelBlue animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading delicious treats...</p>
        </div>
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
    <div className="p-6 bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto">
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
              <Button
                variant="outline"
                onClick={() => setShowFilters(!showFilters)}
                className="lg:hidden flex-1"
              >
                <Filter className="w-4 h-4 mr-2" />
                Filters
              </Button>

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

              <div className="hidden lg:flex items-center gap-4 ml-4">
                <SlidersHorizontal className="w-5 h-5 text-gray-400" />
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={priceRange[1]}
                  onChange={(e) => setPriceRange([0, parseInt(e.target.value)])}
                  className="w-32"
                />
                <span className="text-sm text-gray-600 min-w-[80px]">
                  Up to ₱{priceRange[1]}
                </span>
              </div>
            </div>
          </div>

          {showFilters && (
            <div className="mt-4 lg:hidden">
              <div className="grid grid-cols-2 gap-2 mb-4">
                {categories.map((category) => (
                  <Button
                    key={category.id}
                    variant={selectedCategory === category.id ? 'primary' : 'outline'}
                    onClick={() => setSelectedCategory(category.id)}
                    fullWidth
                  >
                    {category.name}
                  </Button>
                ))}
              </div>
              <div className="flex items-center gap-4">
                <span className="text-sm text-gray-600">Price Range:</span>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={priceRange[1]}
                  onChange={(e) => setPriceRange([0, parseInt(e.target.value)])}
                  className="flex-1"
                />
                <span className="text-sm text-gray-600">₱{priceRange[1]}</span>
              </div>
            </div>
          )}
        </div>

        {groupedProducts.map(([category, categoryProducts]) => (
          <div key={category} className="mb-12">
            <h2 className="text-2xl font-bold text-gray-900 mb-6 pb-2 border-b-2 border-pastelBlue/20">
              {category}
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
              {categoryProducts.map((product: Product) => (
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
                      onClick={() => handleAddToCart(product.id)}
                      disabled={isAdding === product.id}
                      className="bg-gradient-to-r from-pastelBlue to-pastelPink hover:from-blue-600 hover:to-pink-500"
                    >
                      {isAdding === product.id ? (
                        <Loader className="w-4 h-4 animate-spin" />
                      ) : (
                        <>
                          <ShoppingCart className="w-4 h-4 mr-2" />
                          Add to Cart
                        </>
                      )}
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        ))}

        {filteredProducts.length === 0 && (
          <div className="text-center py-12">
            <h2 className="text-xl font-medium text-gray-900 mb-2">
              No products found
            </h2>
            <p className="text-gray-600">
              Try adjusting your search or filters to find what you're looking for.
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default Menu;