import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Printer } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { getOrderById, formatPeso } from '../../utils/api';
import type { Order } from '../../stores/orderStore';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/shop/StatusBadge';
import Logo from '../../components/layout/Logo';

const PAYMENT_LABEL: Record<string, string> = { cod: 'Cash on delivery', cash: 'Cash', card: 'Card', gcash: 'GCash' };
const STEPS = ['pending', 'processing', 'delivered'] as const;

const ReceiptPage: React.FC = () => {
  const { orderId = '' } = useParams();
  const { user, isLoading: authLoading } = useAuth();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authLoading) return;
    getOrderById(orderId).then(setOrder).catch((e) => setError(e instanceof Error ? e.message : 'Could not load receipt'));
  }, [orderId, authLoading]);

  const back = user?.role === 'admin' ? '/admin/orders' : '/dashboard/orders';

  if (error) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <p className="font-display text-2xl">We couldn’t find that receipt</p>
        <p className="mt-2 text-ink-muted">{error}</p>
        <Link to={back}><Button className="mt-6" variant="outline">Back to orders</Button></Link>
      </div>
    );
  }
  if (!order) return <div className="mx-auto mt-16 h-[600px] max-w-lg animate-pulse rounded-2xl bg-cream-deep" />;

  const stepIndex = STEPS.indexOf(order.status as (typeof STEPS)[number]);
  const subtotal = order.subtotal ?? order.items.reduce((s, i) => s + i.price * i.quantity, 0);
  const addr = order.shippingAddress || {};

  return (
    <div className="min-h-screen px-4 py-10 print:bg-white print:p-0">
      <div className="mx-auto mb-6 flex max-w-lg items-center justify-between print:hidden">
        <Link to={back} className="flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink"><ArrowLeft className="h-4 w-4" /> Orders</Link>
        <Button variant="outline" size="sm" onClick={() => window.print()}><Printer className="h-4 w-4" /> Print</Button>
      </div>

      <article className="mx-auto max-w-lg rounded-2xl border border-line bg-paper print:border-0">
        <header className="flex items-start justify-between border-b border-dashed border-line px-7 py-6">
          <div>
            <Logo />
            <p className="mt-2 text-sm text-ink-muted">Cadena de Amor, Quezon City</p>
          </div>
          <div className="text-right">
            <p className="eyebrow">Order</p>
            <p className="price mt-1 font-medium">#{order.orderId.slice(-6).toUpperCase()}</p>
          </div>
        </header>

        <section className="border-b border-dashed border-line px-7 py-5">
          <div className="flex items-center justify-between">
            <StatusBadge status={order.status} />
            <span className="text-sm text-ink-muted">{new Date(order.createdAt).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}</span>
          </div>
          {order.status !== 'cancelled' && (
            <ol className="mt-5 grid grid-cols-3 gap-2 text-xs print:hidden">
              {['Received', 'Preparing', order.deliveryPreference === 'pickup' ? 'Picked up' : 'Delivered'].map((label, i) => (
                <li key={label}>
                  <div className={`h-1 rounded-full ${i <= stepIndex ? 'bg-mint-500' : 'bg-line'}`} />
                  <p className={`mt-1.5 ${i <= stepIndex ? 'text-ink' : 'text-ink-muted'}`}>{label}</p>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className="px-7 py-5">
          <table className="w-full text-sm">
            <thead className="sr-only"><tr><th>Item</th><th>Qty</th><th>Amount</th></tr></thead>
            <tbody>
              {order.items.map((item, i) => (
                <tr key={i} className="align-top">
                  <td className="py-1.5 pr-3">
                    {item.name}
                    {item.custom && item.description && <span className="block text-xs text-ink-muted">{item.description.split(' | ').join(' · ')}</span>}
                  </td>
                  <td className="price whitespace-nowrap py-1.5 pr-3 text-ink-muted">{item.quantity} × {item.price}</td>
                  <td className="price whitespace-nowrap py-1.5 text-right">{formatPeso(item.price * item.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <dl className="mt-4 space-y-1.5 border-t border-line pt-4 text-sm">
            <div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd className="price">{formatPeso(subtotal)}</dd></div>
            {!!order.discount && <div className="flex justify-between text-mint-700"><dt>Discount {order.promoCode && `(${order.promoCode})`}</dt><dd className="price">−{formatPeso(order.discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ink-soft">{order.deliveryPreference === 'pickup' ? 'Pickup' : 'Delivery'}</dt><dd className="price">{order.shippingFee ? formatPeso(order.shippingFee) : 'Free'}</dd></div>
            <div className="flex items-baseline justify-between pt-2"><dt className="font-medium">Total</dt><dd className="price text-2xl">{formatPeso(order.total)}</dd></div>
          </dl>
        </section>

        <section className="grid gap-4 border-t border-dashed border-line px-7 py-5 text-sm sm:grid-cols-2">
          <div>
            <p className="eyebrow mb-1">{order.deliveryPreference === 'pickup' ? 'Pickup' : 'Deliver to'}</p>
            {order.customerName && <p>{order.customerName}</p>}
            {order.deliveryPreference === 'pickup' ? (
              <p className="text-ink-soft">Cadena de Amor branch</p>
            ) : (
              <p className="text-ink-soft">{[addr.street, addr.barangay, addr.city, addr.zipCode].filter(Boolean).join(', ')}</p>
            )}
          </div>
          <div>
            <p className="eyebrow mb-1">Payment</p>
            <p>{PAYMENT_LABEL[order.paymentMethod || ''] || '—'}</p>
            {order.specialInstructions && <p className="mt-2 text-ink-soft">“{order.specialInstructions}”</p>}
          </div>
        </section>
        <footer className="border-t border-dashed border-line px-7 py-4 text-center text-xs text-ink-muted">Thank you for choosing Choosedae.</footer>
      </article>
    </div>
  );
};

export default ReceiptPage;
