import React, { useState } from 'react';
import { Card, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { Upload, Plus, Pencil, Trash2 } from 'lucide-react';

const mockPromotions = [
  {
    id: '1',
    title: 'Summer Special',
    description: 'Get 20% off on all fruit-flavored floats',
    code: 'SUMMER20',
    discount: 20,
    type: 'percentage',
    validUntil: '2024-05-31',
    status: 'active'
  },
  {
    id: '2',
    title: 'Combo Deal',
    description: 'Buy any float and get fries at 50% off',
    code: 'COMBO50',
    discount: 50,
    type: 'percentage',
    validUntil: '2024-04-30',
    status: 'active'
  }
];

const mockBanners = [
  {
    id: '1',
    title: 'Summer Collection',
    image: '/uploads/banners/summer.jpg',
    status: 'active'
  },
  {
    id: '2',
    title: 'New Flavors',
    image: '/uploads/banners/new-flavors.jpg',
    status: 'inactive'
  }
];

const ThemePromotions: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'banners' | 'promotions'>('banners');

  return (
    <div className="p-6">
      <div className="max-w-7xl mx-auto">
        <h1 className="text-2xl font-bold text-gray-900 mb-6">Theme & Promotions</h1>

        <div className="flex gap-4 mb-6">
          <Button
            variant={activeTab === 'banners' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('banners')}
          >
            Hero Banners
          </Button>
          <Button
            variant={activeTab === 'promotions' ? 'primary' : 'outline'}
            onClick={() => setActiveTab('promotions')}
          >
            Promotions
          </Button>
        </div>

        {activeTab === 'banners' && (
          <>
            <div className="mb-6">
              <Button variant="primary">
                <Upload className="w-5 h-5 mr-2" />
                Upload New Banner
              </Button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {mockBanners.map((banner) => (
                <Card key={banner.id}>
                  <div className="aspect-video relative">
                    <img
                      src={`http://localhost:5000${banner.image}`}
                      alt={banner.title}
                      className="w-full h-full object-cover rounded-t-lg"
                    />
                    <div className="absolute top-4 right-4 flex gap-2">
                      <Button variant="outline" size="sm" className="bg-white">
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="sm" className="bg-white text-red-600">
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-lg font-semibold text-gray-900">
                        {banner.title}
                      </h3>
                      <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                        banner.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {banner.status}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}

        {activeTab === 'promotions' && (
          <>
            <div className="mb-6">
              <Button variant="primary">
                <Plus className="w-5 h-5 mr-2" />
                Create Promotion
              </Button>
            </div>

            <div className="space-y-4">
              {mockPromotions.map((promo) => (
                <Card key={promo.id}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center gap-2 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">
                            {promo.title}
                          </h3>
                          <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                            promo.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                          }`}>
                            {promo.status}
                          </span>
                        </div>
                        <p className="text-sm text-gray-600 mb-4">
                          {promo.description}
                        </p>
                        <div className="flex items-center gap-4 text-sm">
                          <div className="bg-gray-100 px-3 py-1 rounded-full">
                            Code: <span className="font-mono font-medium">{promo.code}</span>
                          </div>
                          <div>
                            Discount: {promo.discount}%
                          </div>
                          <div>
                            Valid until: {new Date(promo.validUntil).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm">
                          <Pencil className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                        <Button variant="outline" size="sm" className="text-red-600">
                          <Trash2 className="h-4 w-4 mr-1" />
                          Delete
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default ThemePromotions;