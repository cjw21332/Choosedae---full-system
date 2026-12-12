import React, { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin } from 'lucide-react';
import api, { formatPeso, getImageUrl, imageFallback } from '../../utils/api';
import { CATEGORIES, Product } from '../../types';
import { useAuth } from '../../contexts/AuthContext';
import useCartStore from '../../stores/cartStore';
import ProductCard from '../../components/shop/ProductCard';
import Button from '../../components/ui/Button';
import { toast } from 'react-toastify';

interface Option { id: string; name: string; price: number; emoji: string }
type Options = Record<'bases' | 'flavors' | 'toppings' | 'drizzles', Option[]>;

const STEPS: { key: keyof Options; label: string; note: string }[] = [
  { key: 'bases', label: 'Pick a base', note: 'One soft-serve to start' },
  { key: 'flavors', label: 'Swirl in flavors', note: 'Up to three' },
  { key: 'toppings', label: 'Pile on toppings', note: 'As many as five' },
  { key: 'drizzles', label: 'Finish with a drizzle', note: 'Optional' },
];

const minPrice = (opts: Option[] = []) => (opts.length ? Math.min(...opts.map((o) => o.price)) : 0);

const Landing: React.FC<{ signedInHome?: React.ReactNode }> = ({ signedInHome }) => {
  const [products, setProducts] = useState<Product[]>([]);
  const [options, setOptions] = useState<Options | null>(null);
  const { isAuthenticated } = useAuth();
  const { addToCart } = useCartStore();
  const navigate = useNavigate();

  useEffect(() => {
    api.get('/products').then((r) => setProducts(r.data)).catch(() => undefined);
    api.get('/customize/options').then((r) => setOptions(r.data)).catch(() => undefined);
  }, []);

  const featured = useMemo(() => products.filter((p) => p.featured).slice(0, 4), [products]);
  const heroShots = useMemo(() => {
    const pick = (n: string) => products.find((p) => p.name === n);
    return [pick('Choco Locco'), pick('Strawberry Matcha Float'), pick('Friescream')].filter(Boolean) as Product[];
  }, [products]);
  const categories = useMemo(
    () =>
      CATEGORIES.map((c) => {
        const items = products.filter((p) => p.category === c);
        return { name: c, count: items.length, from: items.length ? Math.min(...items.map((p) => p.price)) : 0, image: items[0]?.image };
      }).filter((c) => c.count > 0),
    [products]
  );

  const handleAdd = async (p: Product) => {
    if (!isAuthenticated) {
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

  const menuPath = isAuthenticated ? '/dashboard/menu' : '/menu';

  return (
    <div>
      {signedInHome}

      {!signedInHome && (
        <section className="mx-auto grid max-w-6xl items-center gap-12 px-4 pb-16 pt-10 sm:px-6 md:grid-cols-[1.05fr_1fr] md:pt-16">
          <div>
            <p className="eyebrow flex items-center gap-1.5"><MapPin className="h-3.5 w-3.5" /> Cadena de Amor · Quezon City</p>
            <h1 className="mt-5 text-[44px] font-semibold leading-[1.02] sm:text-6xl">
              Soft-serve,<br />made <em className="font-medium italic text-mint-700">your</em> way.
            </h1>
            <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
              Order our sundaes, floats and snacks ahead for pickup or delivery, or build a sundae from the base up.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to={menuPath}><Button size="lg">See the menu <ArrowRight className="h-4 w-4" /></Button></Link>
              <Link to={isAuthenticated ? '/dashboard/customize' : '/login?next=/dashboard/customize'}>
                <Button size="lg" variant="outline">Build a sundae</Button>
              </Link>
            </div>
            {products.length > 0 && (
              <dl className="mt-10 flex gap-8 border-t border-line pt-6 text-sm">
                <div><dt className="text-ink-muted">On the menu</dt><dd className="price mt-1 text-xl text-ink">{products.length} items</dd></div>
                <div><dt className="text-ink-muted">Starting at</dt><dd className="price mt-1 text-xl text-ink">₱{Math.min(...products.map((p) => p.price))}</dd></div>
                <div><dt className="text-ink-muted">Delivery</dt><dd className="price mt-1 text-xl text-ink">₱50</dd></div>
              </dl>
            )}
          </div>

          <div className="grid h-[440px] grid-cols-2 grid-rows-2 gap-3 sm:h-[520px]">
            {heroShots.map((p, i) => (
              <figure key={p.id} className={`relative overflow-hidden rounded-2xl border border-line bg-cream-deep ${i === 0 ? 'row-span-2' : ''}`}>
                <img src={getImageUrl(p.image)} alt={p.name} onError={imageFallback} className="h-full w-full object-cover" />
                <figcaption className="absolute bottom-3 left-3 flex items-center gap-2 rounded-full bg-paper py-1 pl-3 pr-1 text-[13px] font-medium shadow-card">
                  {p.name}
                  <span className="price rounded-full bg-mint-500 px-2 py-0.5 text-ink">₱{p.price}</span>
                </figcaption>
              </figure>
            ))}
            {heroShots.length === 0 && <div className="col-span-2 row-span-2 animate-pulse rounded-2xl bg-cream-deep" />}
          </div>
        </section>
      )}

      {categories.length > 0 && (
        <section className="border-y border-line bg-paper">
          <div className="mx-auto grid max-w-6xl grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
            {categories.map((c, i) => (
              <Link
                key={c.name}
                to={`${menuPath}?category=${c.name}`}
                className={`group flex items-center gap-3 px-4 py-5 transition-colors hover:bg-cream sm:px-6 ${i > 0 ? 'border-l border-line' : ''}`}
              >
                <img src={getImageUrl(c.image)} alt="" onError={imageFallback} className="h-12 w-12 rounded-full border border-line object-cover" />
                <div>
                  <p className="font-display text-lg font-semibold leading-tight group-hover:underline">{c.name}</p>
                  <p className="text-[13px] text-ink-muted">{c.count} items · from ₱{c.from}</p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {featured.length > 0 && (
        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mb-8 flex items-end justify-between gap-4">
            <div>
              <p className="eyebrow">House favorites</p>
              <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">What people come back for</h2>
            </div>
            <Link to={menuPath} className="hidden items-center gap-1 text-[15px] font-medium hover:underline sm:flex">
              Full menu <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 lg:grid-cols-4">
            {featured.map((p) => <ProductCard key={p.id} product={p} onAdd={handleAdd} />)}
          </div>
        </section>
      )}

      {options && (
        <section className="bg-ink text-cream">
          <div className="mx-auto grid max-w-6xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-[1fr_1.2fr] md:py-20">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-mint-300">Build your own</p>
              <h2 className="mt-3 text-4xl font-semibold text-cream sm:text-5xl">Four steps.<br />Your sundae.</h2>
              <p className="mt-4 max-w-sm leading-relaxed text-cream/70">
                Every combination is priced as you go, so you know the total before it reaches your cart.
              </p>
              <Link to={isAuthenticated ? '/dashboard/customize' : '/login?next=/dashboard/customize'}>
                <Button size="lg" variant="secondary" className="mt-8">Start building <ArrowRight className="h-4 w-4" /></Button>
              </Link>
            </div>
            <ol className="divide-y divide-cream/15 border-y border-cream/15">
              {STEPS.map((s, i) => (
                <li key={s.key} className="grid grid-cols-[2.5rem_1fr_auto] items-center gap-4 py-5">
                  <span className="price text-sm text-cream/50">0{i + 1}</span>
                  <div>
                    <p className="font-display text-xl text-cream">{s.label}</p>
                    <p className="mt-0.5 text-sm text-cream/60">
                      {s.note} · {options[s.key].slice(0, 4).map((o) => o.emoji).join(' ')}
                    </p>
                  </div>
                  <span className="price text-sm text-mint-300">
                    {i === 0 ? '' : '+'}{formatPeso(minPrice(options[s.key])).replace('.00', '')}
                  </span>
                </li>
              ))}
            </ol>
          </div>
        </section>
      )}

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
        <p className="eyebrow">From the shop wall</p>
        <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">The menu board</h2>
        <div className="mt-8 grid gap-5 md:grid-cols-2">
          {['full_menu.png', 'full_menu1.png'].map((img) => (
            <a key={img} href={getImageUrl(`/uploads/products/${img}`)} target="_blank" rel="noreferrer" className="block overflow-hidden rounded-2xl border border-line">
              <img src={getImageUrl(`/uploads/products/${img}`)} alt="Choosedae menu board" loading="lazy" className="w-full transition-transform duration-500 hover:scale-[1.02]" />
            </a>
          ))}
        </div>
      </section>
    </div>
  );
};

export default Landing;
