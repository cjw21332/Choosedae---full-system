import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { IceCream, Star } from 'lucide-react';
import Button from '../ui/Button';

const Hero: React.FC = () => {
  return (
    <div className="relative min-h-screen bg-gradient-to-b from-white to-gray-50 pt-20">
      {/* Background Elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-20 left-10 w-64 h-64 bg-pastelBlue/20 rounded-full blur-3xl" />
        <div className="absolute bottom-20 right-10 w-64 h-64 bg-pastelPink/20 rounded-full blur-3xl" />
      </div>

      {/* Main Content */}
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-16 pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          {/* Left Column - Text Content */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8 }}
            className="text-center lg:text-left"
          >
            <h1 className="text-5xl md:text-6xl font-bold mb-6">
              <span className="bg-gradient-to-r from-pastelBlue to-pastelPink bg-clip-text text-transparent">
                Choose Your Sundae,
              </span>
              <br />
              <span className="text-gray-900">Your Way</span>
            </h1>
            <p className="text-lg text-gray-600 mb-8 leading-relaxed">
              Create your perfect dessert experience with our customizable sundaes. 
              Mix and match flavors, toppings, and drizzles to craft your unique treat.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Link to="/customize">
                <Button 
                  variant="primary" 
                  size="lg"
                  className="group bg-gradient-to-r from-pastelBlue to-pastelPink hover:from-blue-600 hover:to-pink-500 transform transition-all duration-300 hover:scale-105"
                >
                  <IceCream className="w-5 h-5 mr-2 transition-transform duration-300 group-hover:rotate-12" />
                  Start Creating
                </Button>
              </Link>
              <Link to="/menu">
                <Button 
                  variant="outline" 
                  size="lg"
                  className="transform transition-all duration-300 hover:scale-105"
                >
                  Browse Menu
                </Button>
              </Link>
            </div>

            {/* Stats */}
            <div className="mt-12 grid grid-cols-3 gap-4">
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2, duration: 0.6 }}
                className="text-center"
              >
                <h3 className="text-3xl font-bold text-gray-900">20+</h3>
                <p className="text-sm text-gray-600">Flavors</p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4, duration: 0.6 }}
                className="text-center"
              >
                <h3 className="text-3xl font-bold text-gray-900">15+</h3>
                <p className="text-sm text-gray-600">Toppings</p>
              </motion.div>
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6, duration: 0.6 }}
                className="text-center"
              >
                <h3 className="text-3xl font-bold text-gray-900">10+</h3>
                <p className="text-sm text-gray-600">Drizzles</p>
              </motion.div>
            </div>
          </motion.div>

          {/* Right Column - Image */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8 }}
            className="relative"
          >
            <div className="relative aspect-square rounded-full bg-gradient-to-br from-pastelBlue/20 to-pastelPink/20 p-8">
              <img
                src="https://images.pexels.com/photos/1352278/pexels-photo-1352278.jpeg"
                alt="Delicious Sundae"
                className="w-full h-full object-cover rounded-full shadow-xl transform hover:scale-105 transition-transform duration-300"
              />
              {/* Floating Elements */}
              <motion.div
                animate={{
                  y: [0, -10, 0],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut"
                }}
                className="absolute -top-4 right-12"
              >
                <Star className="w-8 h-8 text-yellow-400 fill-current" />
              </motion.div>
              <motion.div
                animate={{
                  y: [0, 10, 0],
                }}
                transition={{
                  duration: 2,
                  repeat: Infinity,
                  ease: "easeInOut",
                  delay: 0.5
                }}
                className="absolute -bottom-4 left-12"
              >
                <IceCream className="w-8 h-8 text-pastelPink" />
              </motion.div>
            </div>

            {/* Review Badge */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.8, duration: 0.6 }}
              className="absolute -right-4 top-1/2 transform -translate-y-1/2 bg-white rounded-lg shadow-lg p-4"
            >
              <div className="flex items-center gap-2">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star key={i} className="w-4 h-4 text-yellow-400 fill-current" />
                  ))}
                </div>
                <span className="text-sm font-medium text-gray-900">4.9/5</span>
              </div>
              <p className="text-xs text-gray-600 mt-1">from 1000+ reviews</p>
            </motion.div>
          </motion.div>
        </div>
      </div>
    </div>
  );
};

export default Hero;