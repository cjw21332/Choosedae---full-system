import React from 'react';
import { getImageUrl, imageFallback } from '../../utils/api';
import Logo from './Logo';

interface Props {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  wide?: boolean;
}

// Split layout: form on the left, a real product photo on the right (hidden on small screens).
const AuthShell: React.FC<Props> = ({ title, subtitle, children, wide }) => (
  <div className="grid min-h-screen lg:grid-cols-[1fr_minmax(0,0.85fr)]">
    <div className="flex flex-col px-5 py-6 sm:px-10">
      <Logo />
      <div className={`mx-auto flex w-full flex-1 flex-col justify-center py-10 ${wide ? 'max-w-xl' : 'max-w-sm'}`}>
        <h1 className="text-4xl font-semibold">{title}</h1>
        {subtitle && <p className="mt-2 text-ink-soft">{subtitle}</p>}
        <div className="mt-8">{children}</div>
      </div>
    </div>
    <aside className="relative hidden overflow-hidden border-l border-line bg-cream-deep lg:block">
      <img
        src={getImageUrl('/uploads/products/20250514_010141_CHOCO_LOCCO.png')}
        alt="Choco Locco sundae"
        onError={imageFallback}
        className="absolute inset-0 h-full w-full object-cover"
      />
      <div className="absolute bottom-8 left-8 rounded-full bg-paper py-1.5 pl-4 pr-1.5 text-sm font-medium shadow-card">
        Choco Locco <span className="price ml-2 rounded-full bg-mint-500 px-2.5 py-0.5">₱85</span>
      </div>
    </aside>
  </div>
);

export default AuthShell;
