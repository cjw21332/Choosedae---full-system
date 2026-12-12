import React, { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Minus, Plus, X, ArrowRight } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../components/ui/Button';
import useCartStore from '../../stores/cartStore';
import { formatPeso, getImageUrl, imageFallback } from '../../utils/api';
import { FREE_DELIVERY_THRESHOLD } from '../../components/shop/pricing';

const Cart: React.FC = () => {
  const { items, isLoading, error, fetchCart, updateQuantity, removeFromCart } = useCartStore();

  useEffect(() => {
    fetchCart().catch(() => undefined);
  }, [fetchCart]);

  const subtotal = items.reduce((sum, i) => sum + (i.product?.price || 0) * i.quantity, 0);
  const toFree = FREE_DELIVERY_THRESHOLD - subtotal;

  const change = async (productId: string, qty: number) => {
    try {
      await updateQuantity(productId, qty);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update quantity');
    }
  };

  const remove = async (productId: string, name: string) => {
    try {
      await removeFromCart(productId);
      toast.success(`Removed ${name}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not remove item');
    }
  };

  if (isLoading) {
    return (
      <div className="mx-auto max-w-5xl space-y-3 px-4 py-12 sm:px-6">
        {[0, 1, 2].map((i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-cream-deep" />)}
      </div>
    );
  }

  if (error && items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="text-ink-soft">{error}</p>
        <Button className="mt-4" variant="outline" onClick={() => fetchCart().catch(() => undefined)}>Try again</Button>
      </div>
    );
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="text-5xl" aria-hidden>🍨</p>
        <h1 className="mt-4 text-3xl font-semibold">Your cart is empty</h1>
        <p className="mt-2 text-ink-soft">Pick something from the menu or build your own sundae.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/dashboard/menu"><Button>Browse menu</Button></Link>
          <Link to="/dashboard/customize"><Button variant="outline">Build a sundae</Button></Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-5xl px-4 pb-24 pt-10 sm:px-6">
      <h1 className="text-4xl font-semibold">Your cart</h1>
      <div className="mt-8 grid gap-10 lg:grid-cols-[1fr_320px]">
        <ul className="divide-y divide-line border-y border-line">
          {items.map((item) => (
            <li key={item.productId} className="flex gap-4 py-5">
              <img
                src={getImageUrl(item.product.image)}
                alt=""
                onError={imageFallback}
                className="h-24 w-24 shrink-0 rounded-xl border border-line object-cover"
              />
              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h2 className="font-display text-lg font-semibold">{item.product.name}</h2>
                    <p className={`text-sm text-ink-muted ${item.product.custom ? '' : 'line-clamp-1'}`}>
                      {item.product.custom ? item.product.description.split(' | ').join(' · ') : item.product.description}
                    </p>
                  </div>
                  <button onClick={() => remove(item.productId, item.product.name)} className="-mr-2 rounded-full p-2 text-ink-muted hover:bg-ink/5 hover:text-ink" aria-label={`Remove ${item.product.name}`}>
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <div className="mt-auto flex items-center justify-between pt-3">
                  <div className="flex items-center rounded-full border border-line bg-paper">
                    <button className="p-2 disabled:opacity-30" onClick={() => change(item.productId, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease quantity">
                      <Minus className="h-4 w-4" />
                    </button>
                    <span className="price w-8 text-center" aria-live="polite">{item.quantity}</span>
                    <button
                      className="p-2 disabled:opacity-30"
                      onClick={() => change(item.productId, item.quantity + 1)}
                      disabled={item.quantity >= 99 || (!item.product.custom && item.product.stock !== undefined && item.quantity >= item.product.stock)}
                      aria-label="Increase quantity"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                  <p className="price">{formatPeso(item.product.price * item.quantity)}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>

        <aside className="lg:sticky lg:top-24 lg:self-start">
          <div className="panel p-5">
            <div className="flex justify-between text-[15px]">
              <span className="text-ink-soft">Subtotal</span>
              <span className="price">{formatPeso(subtotal)}</span>
            </div>
            <p className="mt-2 text-sm text-ink-muted">
              {toFree > 0 ? <>Delivery is ₱50. Add <span className="price text-ink">{formatPeso(toFree)}</span> more for free delivery.</> : 'You get free delivery.'}
            </p>
            {toFree > 0 && (
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
                <div className="h-full bg-mint-500" style={{ width: `${Math.min(100, (subtotal / FREE_DELIVERY_THRESHOLD) * 100)}%` }} />
              </div>
            )}
            <Link to="/dashboard/checkout">
              <Button size="lg" fullWidth className="mt-5">Checkout <ArrowRight className="h-4 w-4" /></Button>
            </Link>
            <Link to="/dashboard/menu" className="mt-3 block text-center text-sm text-ink-soft hover:text-ink">Keep browsing</Link>
          </div>
        </aside>
      </div>
    </div>
  );
};

export default Cart;
