import React from 'react';
import { Link } from 'react-router-dom';

const Logo: React.FC<{ to?: string; className?: string }> = ({ to = '/', className = '' }) => (
  <Link to={to} className={`flex items-center gap-2 ${className}`} aria-label="Choosedae home">
    <img src="/logo.png" alt="" className="h-9 w-9 object-contain" />
    <span className="font-display text-[22px] font-semibold tracking-tight text-ink">choosedae</span>
  </Link>
);

export default Logo;
