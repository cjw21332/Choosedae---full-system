import React from 'react';
import { Link } from 'react-router-dom';
import { Facebook, Instagram, Twitter } from 'lucide-react';

const Footer: React.FC = () => {
  return (
    <footer className="bg-white border-t">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Logo and tagline */}
          <div className="col-span-1 md:col-span-1">
            <Link to="/" className="flex flex-col items-center md:items-start">
              <img 
                src="/src/uploads/logo/logo_without_bg.png"
                alt="Choosedae"
                className="h-12 w-auto mb-2"
              />
              <span className="text-xl font-semibold bg-gradient-to-r from-pastelBlue to-pastelPink bg-clip-text text-transparent">
                Choosedae
              </span>
            </Link>
            <p className="mt-2 text-sm text-gray-500 text-center md:text-left">
              Choose Your Sundae, Your Way.
            </p>
            <div className="mt-4 flex space-x-4 justify-center md:justify-start">
              <a
                href="#"
                className="text-gray-400 hover:text-pastelBlue transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="text-gray-400 hover:text-pastelBlue transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                href="#"
                className="text-gray-400 hover:text-pastelBlue transition-colors"
                aria-label="Twitter"
              >
                <Twitter className="h-5 w-5" />
              </a>
            </div>
          </div>

          {/* Links section */}
          <div className="col-span-1">
            <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">
              Menu
            </h3>
            <ul className="mt-4 space-y-2">
              <li>
                <Link to="/menu" className="text-gray-500 hover:text-pastelBlue">
                  Ice Cream
                </Link>
              </li>
              <li>
                <Link to="/menu" className="text-gray-500 hover:text-pastelBlue">
                  Sundaes
                </Link>
              </li>
              <li>
                <Link to="/menu" className="text-gray-500 hover:text-pastelBlue">
                  Specials
                </Link>
              </li>
              <li>
                <Link to="/customize" className="text-gray-500 hover:text-pastelBlue">
                  Custom Sundaes
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-span-1">
            <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">
              Company
            </h3>
            <ul className="mt-4 space-y-2">
              <li>
                <Link to="/about" className="text-gray-500 hover:text-pastelBlue">
                  About Us
                </Link>
              </li>
              <li>
                <Link to="/contact" className="text-gray-500 hover:text-pastelBlue">
                  Contact
                </Link>
              </li>
              <li>
                <Link to="/careers" className="text-gray-500 hover:text-pastelBlue">
                  Careers
                </Link>
              </li>
              <li>
                <Link to="/privacy" className="text-gray-500 hover:text-pastelBlue">
                  Privacy Policy
                </Link>
              </li>
            </ul>
          </div>

          <div className="col-span-1">
            <h3 className="text-sm font-semibold text-gray-900 tracking-wider uppercase">
              Customer Service
            </h3>
            <ul className="mt-4 space-y-2">
              <li>
                <Link to="/faq" className="text-gray-500 hover:text-pastelBlue">
                  FAQ
                </Link>
              </li>
              <li>
                <Link to="/shipping" className="text-gray-500 hover:text-pastelBlue">
                  Shipping Information
                </Link>
              </li>
              <li>
                <Link to="/returns" className="text-gray-500 hover:text-pastelBlue">
                  Returns & Refunds
                </Link>
              </li>
              <li>
                <Link to="/terms" className="text-gray-500 hover:text-pastelBlue">
                  Terms & Conditions
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-gray-200 pt-8">
          <p className="text-sm text-gray-400 text-center">
            &copy; {new Date().getFullYear()} Choosedae. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;