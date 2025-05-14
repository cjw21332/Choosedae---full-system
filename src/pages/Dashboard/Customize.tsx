import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { ChevronRight, ChevronLeft, Check, Loader, Eye, ShoppingCart } from 'lucide-react';
import useCustomizeStore, { CustomizationOption } from '../../stores/customizeStore';
import useCartStore from '../../stores/cartStore';
import { toast } from 'react-toastify';

interface PreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  selections: {
    base: CustomizationOption | null;
    flavors: CustomizationOption[];
    toppings: CustomizationOption[];
    drizzle: CustomizationOption | null;
  };
  total: number;
}

const PreviewModal: React.FC<PreviewModalProps> = ({ isOpen, onClose, selections, total }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg p-6 max-w-2xl w-full mx-4">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-bold text-gray-900">Your Custom Sundae</h2>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <Eye className="h-6 w-6" />
          </button>
        </div>

        <div className="space-y-6">
          <div>
            <h3 className="font-medium text-gray-900 mb-2">Base</h3>
            <p className="text-gray-600">{selections.base?.name || 'No base selected'}</p>
          </div>

          <div>
            <h3 className="font-medium text-gray-900 mb-2">Flavors</h3>
            {selections.flavors.length > 0 ? (
              <ul className="list-disc list-inside text-gray-600">
                {selections.flavors.map(flavor => (
                  <li key={flavor.id}>{flavor.name}</li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-600">No flavors selected</p>
            )}
          </div>

          <div>
            <h3 className="font-medium text-gray-900 mb-2">Toppings</h3>
            {selections.toppings.length > 0 ? (
              <ul className="list-disc list-inside text-gray-600">
                {selections.toppings.map(topping => (
                  <li key={topping.id}>{topping.name}</li>
                ))}
              </ul>
            ) : (
              <p className="text-gray-600">No toppings selected</p>
            )}
          </div>

          <div>
            <h3 className="font-medium text-gray-900 mb-2">Drizzle</h3>
            <p className="text-gray-600">{selections.drizzle?.name || 'No drizzle selected'}</p>
          </div>

          <div className="pt-4 border-t">
            <div className="flex justify-between items-center">
              <span className="text-lg font-medium text-gray-900">Total</span>
              <span className="text-2xl font-bold text-gray-900">₱{total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        <div className="mt-8 flex justify-end">
          <Button variant="primary" onClick={onClose}>
            Close Preview
          </Button>
        </div>
      </div>
    </div>
  );
};

const Customize: React.FC = () => {
  const [currentStep, setCurrentStep] = useState(0);
  const [total, setTotal] = useState(0);
  const [showPreview, setShowPreview] = useState(false);
  const { 
    options, 
    selections, 
    isLoading, 
    error, 
    fetchOptions, 
    updateSelection, 
    calculateTotal, 
    resetSelections 
  } = useCustomizeStore();
  const { addToCart } = useCartStore();

  useEffect(() => {
    fetchOptions();
  }, [fetchOptions]);

  useEffect(() => {
    const updateTotal = async () => {
      const newTotal = await calculateTotal();
      setTotal(newTotal);
    };
    updateTotal();
  }, [selections, calculateTotal]);

  const steps = [
    {
      title: 'Choose Your Base',
      description: 'Start with your preferred ice cream base',
      options: options.bases,
      category: 'base'
    },
    {
      title: 'Select Flavors',
      description: 'Add up to 3 additional flavors',
      options: options.flavors,
      category: 'flavors'
    },
    {
      title: 'Add Toppings',
      description: 'Choose your favorite toppings',
      options: options.toppings,
      category: 'toppings'
    },
    {
      title: 'Finish with Drizzle',
      description: 'Top it off with a delicious sauce',
      options: options.drizzles,
      category: 'drizzle'
    }
  ];

  const isStepComplete = (stepIndex: number) => {
    switch (stepIndex) {
      case 0:
        return !!selections.base;
      case 1:
        return selections.flavors.length > 0;
      case 2:
        return selections.toppings.length > 0;
      case 3:
        return !!selections.drizzle;
      default:
        return false;
    }
  };

  const handleAddToCart = async () => {
    try {
      const currentSelections = getCurrentSelections();
      const customProduct = {
        id: `custom-${Date.now()}`,
        name: 'Custom Sundae',
        description: `Base: ${currentSelections.base?.name || ''}, ` +
          `Flavors: ${currentSelections.flavors.map(f => f.name).join(', ')}, ` +
          `Toppings: ${currentSelections.toppings.map(t => t.name).join(', ')}, ` +
          `Drizzle: ${currentSelections.drizzle?.name || ''}`,
        price: total
      };
      
      await addToCart(customProduct.id, 1);
      toast.success('Custom sundae added to cart!');
      resetSelections();
      setCurrentStep(0);
    } catch (error) {
      toast.error('Failed to add to cart');
    }
  };

  const getCurrentSelections = () => ({
    base: selections.base ? options.bases.find(b => b.id === selections.base) || null : null,
    flavors: selections.flavors.map(id => options.flavors.find(f => f.id === id)).filter(Boolean) as CustomizationOption[],
    toppings: selections.toppings.map(id => options.toppings.find(t => t.id === id)).filter(Boolean) as CustomizationOption[],
    drizzle: selections.drizzle ? options.drizzles.find(d => d.id === selections.drizzle) || null : null
  });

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
        <Button variant="primary" onClick={fetchOptions}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-4xl mx-auto">
        {/* Progress Steps */}
        <div className="mb-8">
          <div className="flex justify-between">
            {steps.map((step, index) => (
              <div
                key={index}
                className={`flex-1 ${
                  index < steps.length - 1 ? 'relative' : ''
                }`}
              >
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    index <= currentStep
                      ? 'bg-pastelBlue text-white'
                      : 'bg-gray-200 text-gray-500'
                  }`}
                >
                  {index < currentStep && isStepComplete(index) ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    index + 1
                  )}
                </div>
                {index < steps.length - 1 && (
                  <div
                    className={`absolute top-4 -right-1/2 w-full h-0.5 ${
                      index < currentStep ? 'bg-pastelBlue' : 'bg-gray-200'
                    }`}
                  />
                )}
                <p className="mt-2 text-sm text-gray-600">{step.title}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Current Step Content */}
        <Card className="mb-8">
          <CardContent className="p-6">
            <h2 className="text-2xl font-semibold text-gray-900 mb-2">
              {steps[currentStep].title}
            </h2>
            <p className="text-gray-600 mb-6">{steps[currentStep].description}</p>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {steps[currentStep].options?.map((option) => (
                <button
                  key={option.id}
                  onClick={() => updateSelection(steps[currentStep].category, option.id)}
                  className={`p-4 rounded-lg border-2 transition-all ${
                    (steps[currentStep].category === 'base' && selections.base === option.id) ||
                    (steps[currentStep].category === 'flavors' && selections.flavors.includes(option.id)) ||
                    (steps[currentStep].category === 'toppings' && selections.toppings.includes(option.id)) ||
                    (steps[currentStep].category === 'drizzle' && selections.drizzle === option.id)
                      ? 'border-pastelBlue bg-pastelBlue/10'
                      : 'border-gray-200 hover:border-pastelBlue/50'
                  }`}
                >
                  <div className="relative pt-[100%] mb-4">
                    <img
                      src={`http://localhost:5000${option.image}`}
                      alt={option.name}
                      className="absolute inset-0 w-full h-full object-cover rounded-lg"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.src = 'https://via.placeholder.com/200x200?text=Image+Not+Found';
                      }}
                    />
                  </div>
                  <div className="text-left">
                    <h3 className="font-medium text-gray-900">{option.name}</h3>
                    <p className="text-sm text-gray-600 mb-2">{option.description}</p>
                    <p className="text-lg font-semibold text-pastelBlue">₱{option.price}</p>
                  </div>
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Navigation and Summary */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex gap-4">
            <Button
              variant="outline"
              onClick={() => setCurrentStep(prev => prev - 1)}
              disabled={currentStep === 0}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Previous
            </Button>

            {currentStep < steps.length - 1 ? (
              <Button
                variant="primary"
                onClick={() => setCurrentStep(prev => prev + 1)}
                disabled={!isStepComplete(currentStep)}
              >
                Next
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            ) : (
              <Button
                variant="primary"
                onClick={handleAddToCart}
                disabled={!isStepComplete(currentStep)}
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                Add to Cart
              </Button>
            )}
          </div>

          <div className="flex items-center gap-4">
            <div className="text-center">
              <p className="text-lg font-semibold text-gray-900">
                Total: ₱{total.toFixed(2)}
              </p>
            </div>

            <Button
              variant="outline"
              onClick={() => setShowPreview(true)}
              disabled={!isStepComplete(currentStep)}
            >
              <Eye className="w-4 h-4 mr-2" />
              Preview Sundae
            </Button>
          </div>
        </div>
      </div>

      <PreviewModal
        isOpen={showPreview}
        onClose={() => setShowPreview(false)}
        selections={getCurrentSelections()}
        total={total}
      />
    </div>
  );
};

export default Customize;