import React from 'react';
import { IceCream } from 'lucide-react';
import Button from './Button';

interface LogoutModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const LogoutModal: React.FC<LogoutModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-8 max-w-md w-full mx-4 transform animate-modal">
        <div className="text-center">
          <div className="flex justify-center mb-4">
            <IceCream className="h-16 w-16 text-pastelPink" />
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">Thank You!</h3>
          <p className="text-gray-600 mb-6">
            Thank you for using Choosedae. We hope to serve you again soon!
          </p>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            onClick={onClose}
          >
            Close
          </Button>
        </div>
      </div>
    </div>
  );
};

export default LogoutModal;