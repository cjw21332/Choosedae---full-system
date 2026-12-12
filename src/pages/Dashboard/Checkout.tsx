import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Store, Truck, X } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { useAuth } from '../../contexts/AuthContext';
import useCartStore from '../../stores/cartStore';
import useOrderStore from '../../stores/orderStore';
import api, { formatPeso, getImageUrl, imageFallback } from '../../utils/api';
import { shippingFor } from '../../components/shop/pricing';
import { QC_BARANGAYS } from '../../data/barangays';
import { Promotion } from '../../types';

type Mode = 'delivery' | 'pickup';
const PAYMENT: Record<Mode, { value: string; label: string; note: string }[]> = {
  delivery: [
    { value: 'cod', label: 'Cash on delivery', note: 'Pay the rider in cash' },
    { value: 'gcash', label: 'GCash', note: 'Scan the rider’s QR on arrival' },
    { value: 'card', label: 'Card', note: 'Rider brings a card terminal' },
  ],
  pickup: [
    { value: 'cash', label: 'Cash', note: 'Pay at the counter' },
    { value: 'gcash', label: 'GCash', note: 'Scan our QR at the counter' },
    { value: 'card', label: 'Card', note: 'Tap or insert at the counter' },
  ],
};

const Checkout: React.FC = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { items, isLoading, hasLoaded, fetchCart, reset } = useCartStore();
  const { createOrder } = useOrderStore();

  const [mode, setMode] = useState<Mode>(user?.deliveryPreference || 'delivery');
  const [payment, setPayment] = useState(mode === 'delivery' ? 'cod' : 'cash');
  const [address, setAddress] = useState({
    street: user?.address?.street || '',
    barangay: user?.address?.barangay || '',
    zipCode: user?.address?.zipCode || '',
  });
  const [notes, setNotes] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promo, setPromo] = useState<Promotion | null>(null);
  const [promoError, setPromoError] = useState('');
  const [checkingPromo, setCheckingPromo] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchCart().catch(() => undefined);
  }, [fetchCart]);

  useEffect(() => {
    setPayment(mode === 'delivery' ? 'cod' : 'cash');
  }, [mode]);

  const subtotal = items.reduce((s, i) => s + (i.product?.price || 0) * i.quantity, 0);
  const discount = promo ? Math.round(subtotal * promo.discount) / 100 : 0;
  const shipping = shippingFor(subtotal, mode);
  const total = subtotal - discount + shipping;

  const applyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setCheckingPromo(true);
    setPromoError('');
    try {
      const res = await api.post('/promotions/validate', { code });
      setPromo(res.data);
      setPromoInput('');
    } catch (err) {
      setPromoError(err instanceof Error ? err.message : 'Invalid code');
    } finally {
      setCheckingPromo(false);
    }
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    const errs: Record<string, string> = {};
    if (mode === 'delivery') {
      if (!address.street.trim()) errs.street = 'Where should we deliver?';
      if (!address.barangay) errs.barangay = 'Choose your barangay';
      if (!/^\d{4}$/.test(address.zipCode)) errs.zipCode = '4 digits';
    }
    setErrors(errs);
    if (Object.keys(errs).length) return;

    setSubmitting(true);
    try {
      const order = await createOrder({
        items: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
        deliveryPreference: mode,
        paymentMethod: payment,
        shippingAddress: { ...address, street: address.street.trim(), city: 'Quezon City', province: 'Metro Manila' },
        specialInstructions: notes.trim() || undefined,
        promoCode: promo?.code,
      });
      reset();
      toast.success('Order placed!');
      navigate(`/receipt/${order.orderId}`, { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not place your order');
      fetchCart().catch(() => undefined);
    } finally {
      setSubmitting(false);
    }
  };

  if (isLoading || !hasLoaded) {
    return <div className="mx-auto max-w-5xl px-4 py-12 sm:px-6"><div className="h-96 animate-pulse rounded-2xl bg-cream-deep" /></div>;
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-md px-4 py-24 text-center">
        <h1 className="text-3xl font-semibold">Nothing to check out</h1>
        <p className="mt-2 text-ink-soft">Your cart is empty.</p>
        <Link to="/dashboard/menu"><Button className="mt-8">Browse menu</Button></Link>
      </div>
    );
  }

  const radioCard = (active: boolean) =>
    `flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition-colors ${active ? 'border-ink bg-paper ring-1 ring-ink' : 'border-line bg-paper hover:border-ink/40'}`;

  return (
    <form onSubmit={submit} noValidate className="mx-auto grid max-w-5xl gap-10 px-4 pb-24 pt-10 sm:px-6 lg:grid-cols-[1fr_360px]">
      <div className="space-y-10">
        <h1 className="text-4xl font-semibold">Checkout</h1>

        {formError && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-berry-200 bg-berry-50 px-4 py-3 text-sm text-berry-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formError}
          </div>
        )}

        <fieldset>
          <legend className="text-xl font-semibold">How do you want it?</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {([['delivery', Truck, 'Delivery', subtotal >= 1000 ? 'Free on this order' : '₱50 within Quezon City'], ['pickup', Store, 'Pickup', 'Cadena de Amor branch · free']] as const).map(([value, Icon, label, note]) => (
              <label key={value} className={radioCard(mode === value)}>
                <input type="radio" name="mode" value={value} checked={mode === value} onChange={() => setMode(value)} className="sr-only" />
                <Icon className="mt-0.5 h-5 w-5" />
                <span><span className="block font-medium">{label}</span><span className="text-sm text-ink-muted">{note}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        {mode === 'delivery' && (
          <fieldset className="space-y-4">
            <legend className="text-xl font-semibold">Delivery address</legend>
            <Input label="House no. and street" value={address.street} onChange={(e) => setAddress({ ...address, street: e.target.value })} error={errors.street} autoComplete="address-line1" required />
            <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
              <div>
                <label htmlFor="co-barangay" className="label">Barangay<span className="ml-0.5 text-berry-600">*</span></label>
                <select id="co-barangay" value={address.barangay} onChange={(e) => setAddress({ ...address, barangay: e.target.value })} className={`field ${errors.barangay ? 'field-error' : ''}`}>
                  <option value="">Select…</option>
                  {QC_BARANGAYS.map((b) => <option key={b}>{b}</option>)}
                </select>
                {errors.barangay && <p className="mt-1.5 text-[13px] text-berry-600">{errors.barangay}</p>}
              </div>
              <Input label="ZIP" inputMode="numeric" maxLength={4} value={address.zipCode} onChange={(e) => setAddress({ ...address, zipCode: e.target.value.replace(/\D/g, '') })} error={errors.zipCode} required />
            </div>
            <p className="text-sm text-ink-muted">Quezon City, Metro Manila · Contact: {user?.phone || user?.email}</p>
          </fieldset>
        )}

        <fieldset>
          <legend className="text-xl font-semibold">Payment</legend>
          <div className="mt-4 grid gap-3 sm:grid-cols-3">
            {PAYMENT[mode].map((p) => (
              <label key={p.value} className={radioCard(payment === p.value)}>
                <input type="radio" name="payment" value={p.value} checked={payment === p.value} onChange={() => setPayment(p.value)} className="sr-only" />
                <span><span className="block font-medium">{p.label}</span><span className="text-sm text-ink-muted">{p.note}</span></span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="notes" className="text-xl font-semibold">Notes for the shop <span className="text-sm font-normal text-ink-muted">(optional)</span></label>
          <textarea id="notes" rows={3} maxLength={500} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Less ice, extra napkins, gate code…" className="field mt-3 resize-none" />
          <p className="mt-1 text-right text-xs text-ink-muted">{notes.length}/500</p>
        </div>
      </div>

      <aside className="lg:sticky lg:top-24 lg:self-start">
        <div className="panel">
          <ul className="max-h-72 divide-y divide-line overflow-y-auto px-5">
            {items.map((i) => (
              <li key={i.productId} className="flex items-center gap-3 py-3">
                <div className="relative">
                  <img src={getImageUrl(i.product.image)} alt="" onError={imageFallback} className="h-12 w-12 rounded-lg border border-line object-cover" />
                  <span className="price absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1 text-[11px] text-cream">{i.quantity}</span>
                </div>
                <span className="flex-1 text-sm font-medium">{i.product.name}</span>
                <span className="price text-sm">{formatPeso(i.product.price * i.quantity)}</span>
              </li>
            ))}
          </ul>

          <div className="border-t border-line px-5 py-4">
            {promo ? (
              <div className="flex items-center justify-between rounded-lg bg-mint-50 px-3 py-2 text-sm">
                <span><span className="price font-medium">{promo.code}</span> · {promo.discount}% off</span>
                <button type="button" onClick={() => setPromo(null)} className="rounded-full p-1 hover:bg-mint-100" aria-label="Remove promo code"><X className="h-4 w-4" /></button>
              </div>
            ) : (
              <div>
                <div className="flex gap-2">
                  <label className="sr-only" htmlFor="promo">Promo code</label>
                  <input
                    id="promo"
                    value={promoInput}
                    onChange={(e) => { setPromoInput(e.target.value.toUpperCase()); setPromoError(''); }}
                    onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); applyPromo(); } }}
                    placeholder="Promo code"
                    className="field price h-10 py-0 text-sm uppercase"
                  />
                  <Button variant="outline" onClick={applyPromo} isLoading={checkingPromo} disabled={!promoInput.trim()}>Apply</Button>
                </div>
                {promoError && <p className="mt-1.5 text-[13px] text-berry-600">{promoError}</p>}
              </div>
            )}
          </div>

          <dl className="space-y-2 border-t border-line px-5 py-4 text-[15px]">
            <div className="flex justify-between"><dt className="text-ink-soft">Subtotal</dt><dd className="price">{formatPeso(subtotal)}</dd></div>
            {discount > 0 && <div className="flex justify-between text-mint-700"><dt>Discount</dt><dd className="price">−{formatPeso(discount)}</dd></div>}
            <div className="flex justify-between"><dt className="text-ink-soft">{mode === 'delivery' ? 'Delivery' : 'Pickup'}</dt><dd className="price">{shipping ? formatPeso(shipping) : 'Free'}</dd></div>
            <div className="flex items-baseline justify-between border-t border-line pt-3"><dt className="font-medium">Total</dt><dd className="price text-2xl">{formatPeso(total)}</dd></div>
          </dl>
          <div className="px-5 pb-5">
            <Button type="submit" size="lg" fullWidth isLoading={submitting}>Place order</Button>
            <p className="mt-3 text-center text-xs text-ink-muted">You pay on {mode === 'delivery' ? 'delivery' : 'pickup'}. Nothing is charged online.</p>
          </div>
        </div>
      </aside>
    </form>
  );
};

export default Checkout;
