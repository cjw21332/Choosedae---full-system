import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { ShoppingBag, Menu as MenuIcon, X, ChevronDown, LogOut, Package, User, MessageCircle, LayoutDashboard } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import useCartStore from '../../stores/cartStore';
import Logo from './Logo';
import Button from '../ui/Button';
import { ConfirmDialog } from '../ui/Modal';

const Navbar: React.FC = () => {
  const { isAuthenticated, user, logout } = useAuth();
  const { items, fetchCart, reset } = useCartStore();
  const navigate = useNavigate();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);
  const signedIn = isAuthenticated && user;
  const base = signedIn ? '/dashboard' : '';
  const cartCount = items.reduce((n, i) => n + i.quantity, 0);

  useEffect(() => {
    if (signedIn && user.role !== 'admin') fetchCart().catch(() => undefined);
  }, [signedIn, user?.role, fetchCart]);

  useEffect(() => {
    setMobileOpen(false);
    setAccountOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) setAccountOpen(false);
    };
    document.addEventListener('mousedown', close);
    return () => document.removeEventListener('mousedown', close);
  }, []);

  const links = [
    { to: `${base}/menu`, label: 'Menu' },
    { to: signedIn ? '/dashboard/customize' : '/login?next=/dashboard/customize', label: 'Build a sundae' },
    { to: '/about', label: 'Our story' },
  ];

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `relative py-1 text-[15px] transition-colors ${isActive ? 'text-ink after:absolute after:inset-x-0 after:-bottom-[21px] after:h-0.5 after:bg-ink' : 'text-ink-soft hover:text-ink'}`;

  const doLogout = () => {
    logout();
    reset();
    setConfirmLogout(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-cream/95 backdrop-saturate-150 supports-[backdrop-filter]:bg-cream/85 supports-[backdrop-filter]:backdrop-blur">
      <div className="mx-auto flex h-[68px] max-w-6xl items-center justify-between gap-6 px-4 sm:px-6">
        <div className="flex items-center gap-10">
          <Logo to={signedIn ? (user.role === 'admin' ? '/admin' : '/dashboard') : '/'} />
          <nav className="hidden items-center gap-7 md:flex" aria-label="Main">
            {links.map((l) => (
              <NavLink key={l.label} to={l.to} className={linkClass}>{l.label}</NavLink>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {signedIn && user.role !== 'admin' && (
            <Link
              to="/dashboard/cart"
              className="relative flex h-10 items-center gap-2 rounded-full border border-ink/15 bg-paper px-3.5 text-sm font-medium hover:border-ink/40"
              aria-label={`Cart, ${cartCount} items`}
            >
              <ShoppingBag className="h-[18px] w-[18px]" />
              <span className="price">{cartCount}</span>
            </Link>
          )}

          {signedIn ? (
            <div className="relative hidden md:block" ref={accountRef}>
              <button
                onClick={() => setAccountOpen((o) => !o)}
                className="flex h-10 items-center gap-2 rounded-full pl-1 pr-3 hover:bg-ink/5"
                aria-haspopup="menu"
                aria-expanded={accountOpen}
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint-100 text-sm font-semibold text-mint-800">
                  {(user.firstName || user.email)[0].toUpperCase()}
                </span>
                <span className="text-sm font-medium">{user.firstName || 'Account'}</span>
                <ChevronDown className="h-4 w-4 text-ink-muted" />
              </button>
              {accountOpen && (
                <div role="menu" className="animate-modal absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-line bg-paper py-1.5 shadow-card">
                  {user.role === 'admin' ? (
                    <MenuItem to="/admin" icon={LayoutDashboard}>Admin dashboard</MenuItem>
                  ) : (
                    <>
                      <MenuItem to="/dashboard/orders" icon={Package}>My orders</MenuItem>
                      <MenuItem to="/dashboard/profile" icon={User}>Profile</MenuItem>
                      <MenuItem to="/dashboard/contact" icon={MessageCircle}>Help &amp; feedback</MenuItem>
                    </>
                  )}
                  <div className="my-1.5 border-t border-line" />
                  <button role="menuitem" onClick={() => setConfirmLogout(true)} className="flex w-full items-center gap-3 px-4 py-2 text-left text-sm text-berry-700 hover:bg-berry-50">
                    <LogOut className="h-4 w-4" /> Sign out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="hidden items-center gap-1 md:flex">
              <Link to="/login" className="px-3 py-2 text-[15px] text-ink-soft hover:text-ink">Sign in</Link>
              <Link to="/register"><Button size="md">Order now</Button></Link>
            </div>
          )}

          <button
            className="flex h-10 w-10 items-center justify-center rounded-full hover:bg-ink/5 md:hidden"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <MenuIcon className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav className="animate-fade-in border-t border-line bg-cream px-4 pb-5 pt-2 md:hidden" aria-label="Mobile">
          {links.map((l) => (
            <Link key={l.label} to={l.to} className="block border-b border-line py-3.5 font-display text-xl">{l.label}</Link>
          ))}
          {signedIn ? (
            <>
              {user.role === 'admin' ? (
                <Link to="/admin" className="block border-b border-line py-3.5 font-display text-xl">Admin dashboard</Link>
              ) : (
                <>
                  <Link to="/dashboard/orders" className="block border-b border-line py-3.5 font-display text-xl">My orders</Link>
                  <Link to="/dashboard/profile" className="block border-b border-line py-3.5 font-display text-xl">Profile</Link>
                  <Link to="/dashboard/contact" className="block border-b border-line py-3.5 font-display text-xl">Help &amp; feedback</Link>
                </>
              )}
              <button onClick={() => setConfirmLogout(true)} className="mt-4 text-[15px] font-medium text-berry-700">Sign out</button>
            </>
          ) : (
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Link to="/login"><Button variant="outline" fullWidth>Sign in</Button></Link>
              <Link to="/register"><Button fullWidth>Create account</Button></Link>
            </div>
          )}
        </nav>
      )}

      <ConfirmDialog
        isOpen={confirmLogout}
        title="Sign out?"
        message="Your cart is saved to your account, so it will be here when you come back."
        confirmText="Sign out"
        onConfirm={doLogout}
        onCancel={() => setConfirmLogout(false)}
      />
    </header>
  );
};

const MenuItem: React.FC<{ to: string; icon: React.ElementType; children: React.ReactNode }> = ({ to, icon: Icon, children }) => (
  <Link role="menuitem" to={to} className="flex items-center gap-3 px-4 py-2 text-sm text-ink-soft hover:bg-ink/5 hover:text-ink">
    <Icon className="h-4 w-4" /> {children}
  </Link>
);

export default Navbar;
