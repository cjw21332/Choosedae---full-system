import React from 'react';
import Modal from './Modal';
import Button from './Button';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  type: 'terms' | 'privacy';
}

const TermsModal: React.FC<TermsModalProps> = ({ isOpen, onClose, type }) => (
  <Modal
    isOpen={isOpen}
    onClose={onClose}
    size="lg"
    title={type === 'terms' ? 'Terms of Service' : 'Privacy Policy'}
    footer={<Button onClick={onClose}>Got it</Button>}
  >
    <div className="space-y-4 text-[15px] leading-relaxed text-ink-soft [&_h3]:font-display [&_h3]:text-ink [&_h4]:text-ink">
      {type === 'terms' ? termsContent : privacyContent}
    </div>
  </Modal>
);

const termsContent = (
  <div className="space-y-6">
    <p className="text-sm text-ink-muted">Last Updated: May 13, 2025</p>
    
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

  </div>
);

const privacyContent = (
  <div className="space-y-6">
    <p className="text-sm text-ink-muted">Last Updated: May 13, 2025</p>
    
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

  </div>
);

export default TermsModal;