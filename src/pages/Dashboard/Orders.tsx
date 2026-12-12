import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/Modal';
import StatusBadge from '../../components/shop/StatusBadge';
import useOrderStore, { Order } from '../../stores/orderStore';
import useCartStore from '../../stores/cartStore';
import { formatPeso, getImageUrl, imageFallback } from '../../utils/api';

const FILTERS = ['all', 'pending', 'processing', 'delivered', 'cancelled'] as const;
const FILTER_LABEL: Record<string, string> = { all: 'All', pending: 'Pending', processing: 'Preparing', delivered: 'Completed', cancelled: 'Cancelled' };

const Orders: React.FC = () => {
  const navigate = useNavigate();
  const { orders, isLoading, error, fetchOrders, cancelOrder } = useOrderStore();
  const { addToCart } = useCartStore();
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>('all');
  const [toCancel, setToCancel] = useState<Order | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const reorder = async (order: Order) => {
    const regular = order.items.filter((i) => !i.custom);
    if (regular.length === 0) {
      toast.info('Custom sundaes can’t be re-added. Build a new one!');
      navigate('/dashboard/customize');
      return;
    }
    setBusy(true);
    let failed = 0;
    for (const item of regular) {
      try {
        await addToCart(item.productId, item.quantity);
      } catch {
        failed++;
      }
    }
    setBusy(false);
    if (failed) toast.warn(`${failed} item(s) are no longer available`);
    if (failed < regular.length) navigate('/dashboard/cart');
  };

  const confirmCancel = async () => {
    if (!toCancel) return;
    setBusy(true);
    try {
      await cancelOrder(toCancel.orderId);
      toast.success('Order cancelled');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not cancel');
    } finally {
      setBusy(false);
      setToCancel(null);
    }
  };

  const shown = orders.filter((o) => filter === 'all' || o.status === filter);

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-10 sm:px-6">
      <h1 className="text-4xl font-semibold">Your orders</h1>

      <nav className="-mx-4 mt-6 flex gap-1 overflow-x-auto px-4" aria-label="Filter orders">
        {FILTERS.map((f) => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={`shrink-0 rounded-full px-4 py-2 text-sm font-medium ${filter === f ? 'bg-ink text-cream' : 'text-ink-soft hover:bg-ink/5'}`}
          >
            {FILTER_LABEL[f]}
          </button>
        ))}
      </nav>

      {isLoading && orders.length === 0 ? (
        <div className="mt-6 space-y-3">{[0, 1, 2].map((i) => <div key={i} className="h-36 animate-pulse rounded-2xl bg-cream-deep" />)}</div>
      ) : error ? (
        <div className="mt-16 text-center">
          <p className="text-ink-soft">{error}</p>
          <Button className="mt-4" variant="outline" onClick={fetchOrders}>Try again</Button>
        </div>
      ) : shown.length === 0 ? (
        <div className="mt-16 text-center">
          <p className="font-display text-2xl">{orders.length ? `No ${FILTER_LABEL[filter].toLowerCase()} orders` : 'No orders yet'}</p>
          <p className="mt-1 text-ink-muted">When you place an order it will show up here.</p>
          {!orders.length && <Link to="/dashboard/menu"><Button className="mt-6">Browse menu</Button></Link>}
        </div>
      ) : (
        <ul className="mt-6 space-y-4">
          {shown.map((order) => (
            <li key={order.orderId} className="panel">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                <div className="flex items-center gap-3">
                  <span className="price text-sm font-medium">#{order.orderId.slice(-6).toUpperCase()}</span>
                  <StatusBadge status={order.status} />
                </div>
                <span className="text-sm text-ink-muted">
                  {new Date(order.createdAt).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })} · {order.deliveryPreference === 'pickup' ? 'Pickup' : 'Delivery'}
                </span>
              </div>
              <div className="flex items-center gap-4 px-5 py-4">
                <div className="flex -space-x-3">
                  {order.items.slice(0, 4).map((item, i) => (
                    <img key={i} src={getImageUrl(item.image)} alt="" onError={imageFallback} className="h-12 w-12 rounded-full border-2 border-paper object-cover" />
                  ))}
                </div>
                <p className="min-w-0 flex-1 truncate text-sm text-ink-soft">
                  {order.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}
                </p>
                <span className="price font-medium">{formatPeso(order.total)}</span>
              </div>
              <div className="flex flex-wrap justify-end gap-2 border-t border-line px-5 py-3">
                {order.status === 'pending' && (
                  <Button size="sm" variant="ghost" className="text-berry-700" onClick={() => setToCancel(order)}>Cancel order</Button>
                )}
                {(order.status === 'delivered' || order.status === 'cancelled') && (
                  <Button size="sm" variant="outline" onClick={() => reorder(order)} disabled={busy}>Order again</Button>
                )}
                <Link to={`/receipt/${order.orderId}`}>
                  <Button size="sm" variant="outline">Receipt <ChevronRight className="h-3.5 w-3.5" /></Button>
                </Link>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        isOpen={!!toCancel}
        title="Cancel this order?"
        message="We haven’t started on it yet, so you won’t be charged. This can’t be undone."
        confirmText="Cancel order"
        tone="danger"
        isLoading={busy}
        onConfirm={confirmCancel}
        onCancel={() => setToCancel(null)}
      />
    </div>
  );
};

export default Orders;
