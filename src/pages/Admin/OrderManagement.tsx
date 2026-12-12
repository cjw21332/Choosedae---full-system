import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { RefreshCw } from 'lucide-react';
import { toast } from 'react-toastify';
import api, { formatPeso } from '../../utils/api';
import type { Order, OrderStatus } from '../../stores/orderStore';
import Button from '../../components/ui/Button';
import Modal, { ConfirmDialog } from '../../components/ui/Modal';
import StatusBadge from '../../components/shop/StatusBadge';
import { PageHeader, SearchBox, Segmented } from './Layout';

const NEXT: Partial<Record<OrderStatus, { status: OrderStatus; label: string }>> = {
  pending: { status: 'processing', label: 'Start preparing' },
  processing: { status: 'delivered', label: 'Mark completed' },
};
const PAYMENT: Record<string, string> = { cod: 'Cash on delivery', cash: 'Cash', card: 'Card', gcash: 'GCash' };
type Filter = 'open' | OrderStatus | 'all';

const OrderManagement: React.FC = () => {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [filter, setFilter] = useState<Filter>('open');
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<Order | null>(null);
  const [toCancel, setToCancel] = useState<Order | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const load = () => api.get('/orders').then((r) => setOrders(r.data)).catch((e) => toast.error(e.message));
  useEffect(() => {
    load();
    const t = setInterval(load, 30000); // new orders show up without a manual refresh
    return () => clearInterval(t);
  }, []);

  const setStatus = async (order: Order, status: OrderStatus) => {
    setBusy(order.orderId);
    try {
      await api.put(`/orders/${order.orderId}/status`, { status });
      setOrders((list) => list?.map((o) => (o.orderId === order.orderId ? { ...o, status } : o)) || null);
      setSelected((s) => (s && s.orderId === order.orderId ? { ...s, status } : s));
      toast.success(`Order #${order.orderId.slice(-6).toUpperCase()} → ${status === 'processing' ? 'preparing' : status === 'delivered' ? 'completed' : status}`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update');
    } finally {
      setBusy(null);
      setToCancel(null);
    }
  };

  const shown = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (orders || []).filter((o) =>
      (filter === 'all' || (filter === 'open' ? o.status === 'pending' || o.status === 'processing' : o.status === filter)) &&
      (!q || o.orderId.toLowerCase().includes(q) || (o.customerName || '').toLowerCase().includes(q) || (o.customerEmail || '').toLowerCase().includes(q))
    );
  }, [orders, filter, query]);

  const count = (f: Filter) => (orders || []).filter((o) => (f === 'all' ? true : f === 'open' ? o.status === 'pending' || o.status === 'processing' : o.status === f)).length;

  return (
    <div>
      <PageHeader title="Orders" description="Refreshes every 30 seconds." actions={<Button variant="outline" onClick={load}><RefreshCw className="h-4 w-4" /> Refresh</Button>} />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          options={([['open', 'Open'], ['pending', 'Pending'], ['processing', 'Preparing'], ['delivered', 'Completed'], ['cancelled', 'Cancelled'], ['all', 'All']] as [Filter, string][]).map(([value, label]) => ({ value, label, count: count(value) }))}
        />
        <SearchBox value={query} onChange={setQuery} placeholder="Order # or customer" />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-paper">
        <table className="w-full min-w-[820px] text-sm">
          <thead className="border-b border-line text-left text-ink-muted">
            <tr><th className="px-5 py-3 font-normal">Order</th><th className="px-3 py-3 font-normal">Customer</th><th className="px-3 py-3 font-normal">Items</th><th className="px-3 py-3 font-normal">Type</th><th className="px-3 py-3 text-right font-normal">Total</th><th className="px-3 py-3 font-normal">Status</th><th className="px-5 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {orders === null && <tr><td colSpan={7} className="px-5 py-10 text-center text-ink-muted">Loading…</td></tr>}
            {orders && shown.length === 0 && <tr><td colSpan={7} className="px-5 py-10 text-center text-ink-muted">No orders here.</td></tr>}
            {shown.map((o) => (
              <tr key={o.orderId} className="cursor-pointer hover:bg-cream/60" onClick={() => setSelected(o)}>
                <td className="px-5 py-3">
                  <p className="price font-medium">#{o.orderId.slice(-6).toUpperCase()}</p>
                  <p className="text-xs text-ink-muted">{new Date(o.createdAt).toLocaleString('en-PH', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</p>
                </td>
                <td className="px-3 py-3"><p>{o.customerName || '—'}</p><p className="text-xs text-ink-muted">{o.customerEmail}</p></td>
                <td className="max-w-[220px] truncate px-3 py-3 text-ink-soft">{o.items.map((i) => `${i.quantity}× ${i.name}`).join(', ')}</td>
                <td className="px-3 py-3 text-ink-soft">{o.deliveryPreference === 'pickup' ? 'Pickup' : 'Delivery'}</td>
                <td className="price px-3 py-3 text-right">{formatPeso(o.total)}</td>
                <td className="px-3 py-3"><StatusBadge status={o.status} /></td>
                <td className="whitespace-nowrap px-5 py-3 text-right" onClick={(e) => e.stopPropagation()}>
                  {NEXT[o.status] && <Button size="sm" isLoading={busy === o.orderId} onClick={() => setStatus(o, NEXT[o.status]!.status)}>{NEXT[o.status]!.label}</Button>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        title={selected ? `Order #${selected.orderId.slice(-6).toUpperCase()}` : ''}
        description={selected ? new Date(selected.createdAt).toLocaleString('en-PH', { dateStyle: 'full', timeStyle: 'short' }) : ''}
        footer={selected && (
          <>
            <Link to={`/receipt/${selected.orderId}`} className="mr-auto"><Button variant="ghost">Receipt</Button></Link>
            {(selected.status === 'pending' || selected.status === 'processing') && <Button variant="ghost" className="text-berry-700" onClick={() => setToCancel(selected)}>Cancel order</Button>}
            {NEXT[selected.status] && <Button isLoading={busy === selected.orderId} onClick={() => setStatus(selected, NEXT[selected.status]!.status)}>{NEXT[selected.status]!.label}</Button>}
          </>
        )}
      >
        {selected && (
          <div className="space-y-5 text-sm">
            <div className="flex items-center gap-2"><StatusBadge status={selected.status} /><span className="text-ink-muted">· {PAYMENT[selected.paymentMethod || ''] || 'Payment not recorded'}</span></div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><p className="eyebrow mb-1">Customer</p><p>{selected.customerName}</p><p className="text-ink-muted">{selected.customerEmail}</p></div>
              <div>
                <p className="eyebrow mb-1">{selected.deliveryPreference === 'pickup' ? 'Pickup' : 'Deliver to'}</p>
                <p className="text-ink-soft">{selected.deliveryPreference === 'pickup' ? 'At the counter' : [selected.shippingAddress?.street, selected.shippingAddress?.barangay, selected.shippingAddress?.city, selected.shippingAddress?.zipCode].filter(Boolean).join(', ')}</p>
              </div>
            </div>
            {selected.specialInstructions && <p className="rounded-lg bg-amber-50 px-3 py-2 text-amber-900">Note: {selected.specialInstructions}</p>}
            <table className="w-full">
              <tbody className="divide-y divide-line">
                {selected.items.map((i, k) => (
                  <tr key={k}><td className="py-2">{i.quantity}× {i.name}{i.custom && <span className="block text-xs text-ink-muted">{i.description?.split(' | ').join(' · ')}</span>}</td><td className="price py-2 text-right">{formatPeso(i.price * i.quantity)}</td></tr>
                ))}
              </tbody>
            </table>
            <dl className="space-y-1 border-t border-line pt-3">
              {selected.subtotal !== undefined && <div className="flex justify-between"><dt className="text-ink-muted">Subtotal</dt><dd className="price">{formatPeso(selected.subtotal)}</dd></div>}
              {!!selected.discount && <div className="flex justify-between"><dt className="text-ink-muted">Discount ({selected.promoCode})</dt><dd className="price">−{formatPeso(selected.discount)}</dd></div>}
              {selected.shippingFee !== undefined && <div className="flex justify-between"><dt className="text-ink-muted">Delivery</dt><dd className="price">{formatPeso(selected.shippingFee)}</dd></div>}
              <div className="flex justify-between text-base font-medium"><dt>Total</dt><dd className="price">{formatPeso(selected.total)}</dd></div>
            </dl>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={!!toCancel}
        title="Cancel this order?"
        message="The customer will see it as cancelled and the items go back into stock."
        confirmText="Cancel order"
        tone="danger"
        isLoading={!!busy}
        onConfirm={() => toCancel && setStatus(toCancel, 'cancelled')}
        onCancel={() => setToCancel(null)}
      />
    </div>
  );
};

export default OrderManagement;
