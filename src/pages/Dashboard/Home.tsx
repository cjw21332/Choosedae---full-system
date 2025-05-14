import React from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { IceCream, Star, TrendingUp } from 'lucide-react';

const Home: React.FC = () => {
  const featuredProducts = [
    {
      id: '1',
      name: 'Blueberry Float',
      description: 'Refreshing blueberry-flavored float with vanilla ice cream',
      price: 55,
      image: '/uploads/products/blueberry_float.png',
    },
    {
      id: '2',
      name: 'Coffee Float',
      description: 'Rich coffee float topped with creamy vanilla ice cream',
      price: 65,
      image: '/uploads/products/coffee_float.png',
    },
    {
      id: '7',
      name: 'Fries & Ice Cream Combo',
      description: 'Crispy fries served with creamy vanilla ice cream',
      price: 59,
      image: '/uploads/products/friesandicecreamcombo.png',
    }
  ];

  const promotions = [
    {
      id: 1,
      title: 'Summer Special',
      description: 'Get 20% off on all fruit-flavored floats',
      code: 'SUMMER20',
      validUntil: '2024-05-31'
    },
    {
      id: 2,
      title: 'Combo Deal',
      description: 'Buy any float and get fries at 50% off',
      code: 'COMBO50',
      validUntil: '2024-04-30'
    }
  ];

  return (
    <div className="p-6">
      {/* Hero Section */}
      <div className="bg-gradient-to-r from-pastelBlue/20 to-pastelPink/20 rounded-2xl p-8 mb-8">
        <div className="max-w-3xl">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            Welcome to Your Ice Cream Paradise
          </h1>
          <p className="text-lg text-gray-600 mb-6">
            Discover our latest flavors and create your perfect sundae experience.
          </p>
          <div className="flex gap-4">
            <Link to="/customize">
              <Button variant="primary" size="lg">
                Customize Sundae
              </Button>
            </Link>
            <Link to="/menu">
              <Button variant="outline" size="lg">
                Browse Menu
              </Button>
            </Link>
          </div>
        </div>
      </div>

      {/* Featured Products */}
      <div className="mb-12">
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-2">
            <Star className="text-pastelPink h-6 w-6" />
            <h2 className="text-2xl font-semibold text-gray-900">Featured Flavors</h2>
          </div>
          <Link to="/menu" className="text-pastelBlue hover:text-blue-600 font-medium">
            View All →
          </Link>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {featuredProducts.map((product) => (
            <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
              <div className="relative pt-[75%]">
                <img
                  src={`http://localhost:5000${product.image}`}
                  alt={product.name}
                  className="absolute inset-0 w-full h-full object-cover"
                />
              </div>
              <CardContent className="p-4">
                <h3 className="text-lg font-semibold text-gray-900">{product.name}</h3>
                <p className="text-gray-600 text-sm mb-4">{product.description}</p>
                <div className="flex items-center justify-between">
                  <span className="text-lg font-bold text-gray-900">₱{product.price}</span>
                  <Button variant="primary" size="sm">
                    Add to Cart
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Current Promotions */}
      <div className="mb-12">
        <div className="flex items-center gap-2 mb-6">
          <TrendingUp className="text-pastelPink h-6 w-6" />
          <h2 className="text-2xl font-semibold text-gray-900">Current Promotions</h2>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {promotions.map((promo) => (
            <Card key={promo.id} className="bg-gradient-to-r from-pastelBlue/5 to-pastelPink/5">
              <CardContent className="p-6">
                <h3 className="text-xl font-semibold text-gray-900 mb-2">{promo.title}</h3>
                <p className="text-gray-600 mb-4">{promo.description}</p>
                <div className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium text-gray-500">Use code:</span>
                    <code className="ml-2 px-2 py-1 bg-gray-100 rounded text-pastelPink font-mono">
                      {promo.code}
                    </code>
                  </div>
                  <span className="text-sm text-gray-500">
                    Valid until {new Date(promo.validUntil).toLocaleDateString()}
                  </span>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Quick Actions */}
      <div>
        <h2 className="text-2xl font-semibold text-gray-900 mb-6">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/customize">
            <Card className="hover:shadow-lg transition-shadow cursor-pointer">
              <CardContent className="p-6 flex items-center gap-4">
                <div className="p-3 rounded-full bg-pastelBlue/10">
                  <IceCream className="h-6 w-6 text-pastelBlue" />
                </div>
                <div>
                  <h3 className="font-medium text-gray-900">Create Custom Sundae</h3>
                  <p className="text-sm text-gray-600">Design your perfect treat</p>
                </div>
              </CardContent>
            </Card>
          </Link>
          {/* Add more quick action cards here */}
        </div>
      </div>
    </div>
  );
};

export default Home;