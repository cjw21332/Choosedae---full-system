import React, { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, X } from 'lucide-react';
import { toast } from 'react-toastify';
import useProductStore from '../../stores/productStore';
import useCartStore from '../../stores/cartStore';
import { useAuth } from '../../contexts/AuthContext';
import { CATEGORIES, Product } from '../../types';
import ProductCard from '../../components/shop/ProductCard';
import Button from '../../components/ui/Button';

type Sort = 'featured' | 'price-asc' | 'price-desc' | 'name';

const Menu: React.FC = () => {
  const { products, isLoading, error, fetchProducts } = useProductStore();
  const { addToCart } = useCartStore();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<Sort>('featured');
  const category = params.get('category') || 'All';

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const setCategory = (c: string) => {
    const next = new URLSearchParams(params);
    if (c === 'All') next.delete('category');
    else next.set('category', c);
    setParams(next, { replace: true });
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = products.filter(
      (p) =>
        (category === 'All' || p.category === category) &&
        (!q || p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q))
    );
    const sorted = [...list];
    if (sort === 'price-asc') sorted.sort((a, b) => a.price - b.price);
    if (sort === 'price-desc') sorted.sort((a, b) => b.price - a.price);
    if (sort === 'name') sorted.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'featured') sorted.sort((a, b) => Number(b.featured) - Number(a.featured));
    return sorted;
  }, [products, category, query, sort]);

  // When showing everything, group by category in menu-board order.
  const groups = useMemo(() => {
    if (category !== 'All' || sort !== 'featured') return [{ name: category === 'All' ? 'Results' : category, items: visible }];
    return CATEGORIES.map((c) => ({ name: c, items: visible.filter((p) => p.category === c) })).filter((g) => g.items.length);
  }, [visible, category, sort]);

  const handleAdd = async (p: Product) => {
    if (!isAuthenticated) {
      toast.info('Sign in to start your order');
      navigate('/login?next=/dashboard/menu');
      return;
    }
    try {
      await addToCart(p.id, 1);
      toast.success(`${p.name} added to your cart`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add to cart');
      throw err;
    }
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { All: products.length };
    products.forEach((p) => (c[p.category] = (c[p.category] || 0) + 1));
    return c;
  }, [products]);

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-10 sm:px-6">
      <header className="flex flex-col gap-6 border-b border-line pb-6 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="eyebrow">The menu</p>
          <h1 className="mt-2 text-4xl font-semibold sm:text-5xl">Everything we make</h1>
        </div>
        <div className="flex gap-2">
          <label className="relative flex-1 md:w-72">
            <span className="sr-only">Search the menu</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search floats, fries…"
              className="field rounded-full pl-10"
            />
          </label>
          <label>
            <span className="sr-only">Sort</span>
            <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="field w-auto rounded-full pr-8">
              <option value="featured">By category</option>
              <option value="price-asc">Price: low to high</option>
              <option value="price-desc">Price: high to low</option>
              <option value="name">Name A–Z</option>
            </select>
          </label>
        </div>
      </header>

      <nav className="-mx-4 mt-4 flex gap-1 overflow-x-auto px-4 pb-1" aria-label="Categories">
        {['All', ...CATEGORIES].map((c) => (
          <button
            key={c}
            onClick={() => setCategory(c)}
            aria-pressed={category === c}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
              category === c ? 'bg-ink text-cream' : 'text-ink-soft hover:bg-ink/5 hover:text-ink'
            }`}
          >
            {c} <span className={`price ml-1 text-xs ${category === c ? 'text-cream/60' : 'text-ink-muted'}`}>{counts[c] || 0}</span>
          </button>
        ))}
      </nav>

      {isLoading && products.length === 0 ? (
        <div className="mt-10 grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i}>
              <div className="aspect-[4/5] animate-pulse rounded-2xl bg-cream-deep" />
              <div className="mt-3 h-4 w-2/3 animate-pulse rounded bg-cream-deep" />
            </div>
          ))}
        </div>
      ) : error && products.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="text-ink-soft">{error}</p>
          <Button className="mt-4" variant="outline" onClick={() => fetchProducts()}>Try again</Button>
        </div>
      ) : visible.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="font-display text-2xl">Nothing matches “{query}”</p>
          <p className="mt-1 text-ink-muted">Try another word or category.</p>
          <Button className="mt-5" variant="outline" onClick={() => { setQuery(''); setCategory('All'); }}>
            <X className="h-4 w-4" /> Clear filters
          </Button>
        </div>
      ) : (
        groups.map((g) => (
          <section key={g.name} className="mt-12" aria-labelledby={`cat-${g.name}`}>
            {groups.length > 1 && (
              <h2 id={`cat-${g.name}`} className="mb-5 flex items-baseline gap-3 text-2xl font-semibold">
                {g.name}<span className="price text-sm font-normal text-ink-muted">{g.items.length}</span>
              </h2>
            )}
            <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
              {g.items.map((p) => (
                <ProductCard key={p.id} product={p} onAdd={handleAdd} actionLabel={isAuthenticated ? 'Add' : 'Order'} />
              ))}
            </div>
          </section>
        ))
      )}
    </div>
  );
};

export default Menu;
