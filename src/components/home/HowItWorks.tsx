import React from 'react';
import { IceCream, Utensils, ShoppingBag, Truck } from 'lucide-react';

const steps = [
  {
    id: 1,
    name: 'Choose',
    description: 'Select from our menu or create your own custom sundae',
    icon: IceCream,
  },
  {
    id: 2,
    name: 'Customize',
    description: 'Add your favorite flavors, toppings, and sauces',
    icon: Utensils,
  },
  {
    id: 3,
    name: 'Order',
    description: 'Add to cart and proceed to checkout securely',
    icon: ShoppingBag,
  },
  {
    id: 4,
    name: 'Enjoy',
    description: 'We deliver it to your door or pick up in store',
    icon: Truck,
  },
];

const HowItWorks: React.FC = () => {
  return (
    <section className="py-16 bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center">
          <h2 className="text-3xl font-bold text-gray-900">How It Works</h2>
          <p className="mt-4 text-lg text-gray-600 max-w-2xl mx-auto">
            Creating your perfect sundae is simple. Follow these easy steps to enjoy your customized ice cream treat.
          </p>
        </div>

        <div className="mt-12 lg:mt-16">
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-4 lg:gap-8">
            {steps.map((step) => (
              <div key={step.id} className="text-center">
                <div className="mx-auto h-16 w-16 flex items-center justify-center rounded-full bg-pastelBlue bg-opacity-10">
                  <step.icon className="h-8 w-8 text-pastelBlue" aria-hidden="true" />
                </div>
                <div className="mt-4">
                  <h3 className="text-lg font-medium text-gray-900">{step.name}</h3>
                  <p className="mt-2 text-base text-gray-500">{step.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="relative mt-12">
          <div className="absolute inset-0 flex items-center" aria-hidden="true">
            <div className="w-full border-t border-gray-300" />
          </div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;