import React from 'react';
import { Link } from 'react-router-dom';
import Logo from './Logo';

const Footer: React.FC = () => (
  <footer className="mt-auto border-t border-line bg-cream-deep/60">
    <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1.4fr_1fr_1fr]">
      <div>
        <Logo />
        <p className="mt-3 max-w-xs text-sm leading-relaxed text-ink-soft">
          Soft-serve sundaes, floats and snacks, made to order at our Cadena de Amor branch in Quezon City.
        </p>
      </div>
      <div>
        <p className="eyebrow mb-3">Order</p>
        <ul className="space-y-2 text-[15px]">
          <li><Link to="/menu" className="text-ink-soft hover:text-ink">Full menu</Link></li>
          <li><Link to="/dashboard/customize" className="text-ink-soft hover:text-ink">Build a sundae</Link></li>
          <li><Link to="/dashboard/orders" className="text-ink-soft hover:text-ink">Track an order</Link></li>
        </ul>
      </div>
      <div>
        <p className="eyebrow mb-3">Visit</p>
        <ul className="space-y-2 text-[15px] text-ink-soft">
          <li>Cadena de Amor, Quezon City</li>
          <li>Pickup or delivery</li>
          <li><Link to="/about" className="hover:text-ink">Our story</Link></li>
          <li><Link to="/dashboard/contact" className="hover:text-ink">Contact us</Link></li>
        </ul>
      </div>
    </div>
    <div className="border-t border-line">
      <p className="mx-auto max-w-6xl px-4 py-5 text-[13px] text-ink-muted sm:px-6">© {new Date().getFullYear()} Choosedae. Choose your sundae, your way.</p>
    </div>
  </footer>
);

export default Footer;
