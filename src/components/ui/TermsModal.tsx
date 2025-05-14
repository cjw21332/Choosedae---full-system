import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ScrollText, X } from 'lucide-react';
import Button from './Button';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'terms' | 'privacy';
}

const TermsModal: React.FC<TermsModalProps> = ({ isOpen, onClose, type }) => {
  const content = type === 'terms' ? termsContent : privacyContent;
  const title = type === 'terms' ? 'Terms of Service' : 'Privacy Policy';

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
        >
          <motion.div
            initial={{ scale: 0.95, y: 20, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.95, y: 20, opacity: 0 }}
            transition={{ type: "spring", duration: 0.5 }}
            className="bg-white rounded-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden relative"
          >
            <div className="absolute inset-0 bg-gradient-to-br from-pastelBlue/5 to-pastelPink/5" />
            
            <div className="p-6 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-white/80 backdrop-blur-sm z-10">
              <div className="flex items-center gap-3">
                <ScrollText className="w-6 h-6 text-pastelBlue" />
                <h2 className="text-2xl font-bold text-gray-900">{title}</h2>
              </div>
              <button
                onClick={onClose}
                className="p-2 hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="overflow-y-auto p-6 max-h-[calc(90vh-140px)]">
              <div className="prose prose-lg max-w-none">
                {content}
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 sticky bottom-0 bg-white/80 backdrop-blur-sm">
              <Button
                variant="primary"
                size="lg"
                fullWidth
                onClick={onClose}
                className="bg-gradient-to-r from-pastelBlue to-pastelPink hover:from-blue-600 hover:to-pink-500"
              >
                I Understand
              </Button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const termsContent = (
  <div className="space-y-6">
    <p className="text-sm text-gray-500">Last Updated: May 13, 2025</p>
    
    <div>
      <p>Welcome to Choosedae! These Terms of Service ("Terms") govern your access to and use of the Choosedae website (the "Site"), operated by Choosedae ("we", "our", or "us"). By accessing or using our Site, you agree to comply with and be bound by these Terms. If you do not agree, please do not use our services.</p>
    </div>

    <div>
      <h3 className="text-xl font-semibold mb-3">1. USE OF OUR SERVICES</h3>
      <p>You agree to use Choosedae only for lawful purposes. You must not use our platform to engage in any activity that violates any laws, infringes on rights, or interferes with the safety and integrity of the website.</p>
      <p className="mt-2">You agree:</p>
      <ul className="list-disc pl-6 mt-2 space-y-1">
        <li>Not to misuse or interfere with the Site or try to access it using a method other than the interface and instructions we provide.</li>
        <li>Not to attempt unauthorized access to the systems or networks connected to the Site.</li>
        <li>Not to interfere with other users' enjoyment of the service.</li>
      </ul>
    </div>

    {/* Add remaining sections similarly */}
  </div>
);

const privacyContent = (
  <div className="space-y-6">
    <p className="text-sm text-gray-500">Last Updated: May 13, 2025</p>
    
    <div>
      <p>At Choosedae, we are committed to protecting your personal information and your right to privacy. This Privacy Policy explains what data we collect, how we use it, and your rights in relation to that information.</p>
      <p className="mt-2">By using our services, you agree to the terms of this Privacy Policy.</p>
    </div>

    <div>
      <h3 className="text-xl font-semibold mb-3">1. INFORMATION WE COLLECT</h3>
      <p>We collect the following types of information:</p>
      
      <h4 className="font-semibold mt-4 mb-2">a. Personal Information You Provide</h4>
      <p>When you register, place an order, or contact us, we may collect:</p>
      <ul className="list-disc pl-6 mt-2 space-y-1">
        <li>Full name</li>
        <li>Email address</li>
        <li>Phone number</li>
        <li>Shipping address</li>
        <li>Payment details (handled by third-party payment processors)</li>
      </ul>
    </div>

    {/* Add remaining sections similarly */}
  </div>
);

export default TermsModal;