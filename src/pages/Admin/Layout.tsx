import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { BarChart3, Boxes, IceCream, LogOut, Menu, MessageSquare, Receipt, Tag, Users, X, ExternalLink } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import Logo from '../../components/layout/Logo';
import { ConfirmDialog } from '../../components/ui/Modal';

const NAV = [
  { to: '/admin/overview', label: 'Overview', icon: BarChart3 },
  { to: '/admin/orders', label: 'Orders', icon: Receipt },
  { to: '/admin/products', label: 'Products', icon: IceCream },
  { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
  { to: '/admin/promotions', label: 'Promotions', icon: Tag },
  { to: '/admin/users', label: 'Customers', icon: Users },
  { to: '/admin/feedback', label: 'Messages', icon: MessageSquare },
];

const AdminLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center justify-between px-5">
        <Logo to="/admin" />
        <button className="rounded-full p-2 hover:bg-ink/5 lg:hidden" onClick={() => setOpen(false)} aria-label="Close menu"><X className="h-5 w-5" /></button>
      </div>
      <p className="eyebrow px-5 pb-2 pt-4">Shop admin</p>
      <nav className="flex-1 space-y-0.5 px-3" aria-label="Admin">
        {NAV.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-[15px] transition-colors ${isActive ? 'bg-ink text-cream' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'}`
            }
          >
            <Icon className="h-[18px] w-[18px]" /> {label}
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-line p-3">
        <a href="/" target="_blank" rel="noreferrer" className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-ink-soft hover:bg-ink/5">
          <ExternalLink className="h-4 w-4" /> View storefront
        </a>
        <div className="mt-2 flex items-center gap-3 px-3 py-2">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-mint-100 text-sm font-semibold text-mint-800">{user?.firstName?.[0] || 'A'}</span>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user?.firstName} {user?.lastName}</p>
            <p className="truncate text-xs text-ink-muted">{user?.email}</p>
          </div>
          <button onClick={() => setConfirm(true)} className="rounded-full p-2 text-ink-muted hover:bg-berry-50 hover:text-berry-700" aria-label="Sign out">
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen lg:pl-64">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-line bg-paper lg:block">{sidebar}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-ink/40" onClick={() => setOpen(false)} />
          <aside className="animate-modal absolute inset-y-0 left-0 w-72 bg-paper">{sidebar}</aside>
        </div>
      )}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-cream px-4 lg:hidden">
        <button onClick={() => setOpen(true)} className="rounded-full p-2 hover:bg-ink/5" aria-label="Open menu"><Menu className="h-5 w-5" /></button>
        <Logo to="/admin" />
      </header>
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-8">{children}</main>
      <ConfirmDialog
        isOpen={confirm}
        title="Sign out?"
        message="You’ll need to sign in again to manage the shop."
        confirmText="Sign out"
        onConfirm={() => { logout(); navigate('/'); }}
        onCancel={() => setConfirm(false)}
      />
    </div>
  );
};

export const PageHeader: React.FC<{ title: string; description?: string; actions?: React.ReactNode }> = ({ title, description, actions }) => (
  <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 className="text-3xl font-semibold">{title}</h1>
      {description && <p className="mt-1 text-ink-soft">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const SearchBox: React.FC<{ value: string; onChange: (v: string) => void; placeholder: string }> = ({ value, onChange, placeholder }) => (
  <label className="relative block w-full sm:w-72">
    <span className="sr-only">{placeholder}</span>
    <svg className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
    <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} className="field rounded-full pl-10" />
  </label>
);

export const Segmented = <T extends string>({ options, value, onChange }: { options: { value: T; label: string; count?: number }[]; value: T; onChange: (v: T) => void }) => (
  <div className="-mx-1 flex gap-1 overflow-x-auto px-1">
    {options.map((o) => (
      <button
        key={o.value}
        onClick={() => onChange(o.value)}
        aria-pressed={value === o.value}
        className={`shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium ${value === o.value ? 'bg-ink text-cream' : 'text-ink-soft hover:bg-ink/5'}`}
      >
        {o.label}
        {o.count !== undefined && <span className={`price ml-1.5 text-xs ${value === o.value ? 'text-cream/60' : 'text-ink-muted'}`}>{o.count}</span>}
      </button>
    ))}
  </div>
);

export default AdminLayout;
