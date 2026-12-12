import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Tooltip } from 'chart.js';
import { Bar } from 'react-chartjs-2';
import api, { formatPeso } from '../../utils/api';
import type { Order } from '../../stores/orderStore';
import { Product } from '../../types';
import { PageHeader, Segmented } from './Layout';
import StatusBadge from '../../components/shop/StatusBadge';
import Button from '../../components/ui/Button';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip);

type Range = '7' | '14' | '30';
const dayKey = (d: Date) => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;

const SalesAnalytics: React.FC = () => {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [error, setError] = useState('');
  const [range, setRange] = useState<Range>('7');

  const load = () => {
    setError('');
    Promise.all([api.get('/orders'), api.get('/products')])
      .then(([o, p]) => { setOrders(o.data); setProducts(p.data); })
      .catch((e) => setError(e instanceof Error ? e.message : 'Could not load data'));
  };
  useEffect(() => {
    load();
  }, []);

  const stats = useMemo(() => {
    if (!orders) return null;
    const days = Number(range);
    const since = new Date();
    since.setHours(0, 0, 0, 0);
    since.setDate(since.getDate() - (days - 1));
    const inRange = orders.filter((o) => new Date(o.createdAt) >= since);
    const billable = inRange.filter((o) => o.status !== 'cancelled');
    const revenue = billable.reduce((s, o) => s + o.total, 0);

    const buckets = Array.from({ length: days }, (_, i) => {
      const d = new Date(since);
      d.setDate(d.getDate() + i);
      return { key: dayKey(d), label: d.toLocaleDateString('en-PH', days > 7 ? { month: 'short', day: 'numeric' } : { weekday: 'short' }), total: 0 };
    });
    const index = new Map(buckets.map((b, i) => [b.key, i]));
    billable.forEach((o) => {
      const i = index.get(dayKey(new Date(o.createdAt)));
      if (i !== undefined) buckets[i].total += o.total;
    });

    const top = new Map<string, { name: string; qty: number; revenue: number }>();
    billable.forEach((o) => o.items.forEach((it) => {
      const key = it.custom ? 'Custom Sundae' : it.name;
      const cur = top.get(key) || { name: key, qty: 0, revenue: 0 };
      cur.qty += it.quantity;
      cur.revenue += it.price * it.quantity;
      top.set(key, cur);
    }));

    const byStatus = { pending: 0, processing: 0, delivered: 0, cancelled: 0 } as Record<string, number>;
    inRange.forEach((o) => (byStatus[o.status] = (byStatus[o.status] || 0) + 1));

    return {
      revenue,
      count: billable.length,
      aov: billable.length ? revenue / billable.length : 0,
      customers: new Set(billable.map((o) => o.customerEmail || o.userId)).size,
      buckets,
      top: [...top.values()].sort((a, b) => b.qty - a.qty).slice(0, 5),
      byStatus,
      open: orders.filter((o) => o.status === 'pending' || o.status === 'processing').length,
    };
  }, [orders, range]);

  const lowStock = products.filter((p) => (p.stock ?? 0) <= 5).sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0));

  if (error) {
    return <div className="py-24 text-center"><p className="text-ink-soft">{error}</p><Button className="mt-4" variant="outline" onClick={load}>Try again</Button></div>;
  }

  return (
    <div>
      <PageHeader
        title="Overview"
        description={stats ? `${stats.open} open order${stats.open === 1 ? '' : 's'} right now` : 'Loading…'}
        actions={<Segmented<Range> value={range} onChange={setRange} options={[{ value: '7', label: '7 days' }, { value: '14', label: '14 days' }, { value: '30', label: '30 days' }]} />}
      />

      <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-line bg-paper lg:grid-cols-4">
        {[
          ['Revenue', stats ? formatPeso(stats.revenue) : '—'],
          ['Orders', stats ? String(stats.count) : '—'],
          ['Average order', stats ? formatPeso(stats.aov) : '—'],
          ['Customers', stats ? String(stats.customers) : '—'],
        ].map(([label, value], i) => (
          <div key={label} className={`p-5 ${i % 2 ? 'border-l border-line' : ''} ${i >= 2 ? 'border-t border-line lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}>
            <dt className="text-sm text-ink-muted">{label}</dt>
            <dd className="price mt-2 text-2xl text-ink">{value}</dd>
          </div>
        ))}
      </dl>
      <p className="mt-2 text-xs text-ink-muted">Excludes cancelled orders.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.6fr_1fr]">
        <section className="panel p-5">
          <h2 className="text-lg font-semibold">Revenue by day</h2>
          <div className="mt-4 h-64">
            {stats && (
              <Bar
                data={{ labels: stats.buckets.map((b) => b.label), datasets: [{ data: stats.buckets.map((b) => b.total), backgroundColor: '#25A563', hoverBackgroundColor: '#1C8A52', borderRadius: 4, maxBarThickness: 36 }] }}
                options={{
                  responsive: true,
                  maintainAspectRatio: false,
                  plugins: { legend: { display: false }, tooltip: { callbacks: { label: (c) => formatPeso(Number(c.parsed.y)) } } },
                  scales: {
                    x: { grid: { display: false }, ticks: { color: '#7A746A', font: { family: 'Instrument Sans' } } },
                    y: { beginAtZero: true, suggestedMax: 500, border: { display: false }, grid: { color: '#EFE8DB' }, ticks: { precision: 0, color: '#7A746A', callback: (v) => `₱${Number(v).toLocaleString()}` } },
                  },
                }}
              />
            )}
          </div>
        </section>

        <section className="panel p-5">
          <h2 className="text-lg font-semibold">Order status</h2>
          <ul className="mt-4 space-y-3">
            {stats && Object.entries(stats.byStatus).map(([status, n]) => {
              const total = Object.values(stats.byStatus).reduce((a, b) => a + b, 0) || 1;
              return (
                <li key={status}>
                  <div className="flex items-center justify-between text-sm"><StatusBadge status={status} /><span className="price">{n}</span></div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full bg-ink" style={{ width: `${(n / total) * 100}%` }} /></div>
                </li>
              );
            })}
          </ul>
          <Link to="/admin/orders" className="mt-5 inline-block text-sm font-medium underline underline-offset-4">Manage orders</Link>
        </section>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <section className="panel p-5">
          <h2 className="text-lg font-semibold">Best sellers</h2>
          {stats?.top.length ? (
            <table className="mt-3 w-full text-sm">
              <thead><tr className="text-left text-ink-muted"><th className="py-2 font-normal">Item</th><th className="py-2 text-right font-normal">Sold</th><th className="py-2 text-right font-normal">Revenue</th></tr></thead>
              <tbody className="divide-y divide-line">
                {stats.top.map((t) => (
                  <tr key={t.name}><td className="py-2.5">{t.name}</td><td className="price py-2.5 text-right">{t.qty}</td><td className="price py-2.5 text-right">{formatPeso(t.revenue)}</td></tr>
                ))}
              </tbody>
            </table>
          ) : <p className="mt-3 text-sm text-ink-muted">No sales in this period yet.</p>}
        </section>

        <section className="panel p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-semibold">Low stock</h2>
            <Link to="/admin/inventory" className="text-sm font-medium underline underline-offset-4">Inventory</Link>
          </div>
          {lowStock.length ? (
            <ul className="mt-3 divide-y divide-line text-sm">
              {lowStock.slice(0, 6).map((p) => (
                <li key={p.id} className="flex justify-between py-2.5">
                  <span>{p.name}</span>
                  <span className={`price ${p.stock ? 'text-amber-700' : 'text-berry-700'}`}>{p.stock ? `${p.stock} left` : 'Sold out'}</span>
                </li>
              ))}
            </ul>
          ) : <p className="mt-3 text-sm text-ink-muted">Everything is well stocked.</p>}
        </section>
      </div>
    </div>
  );
};

export default SalesAnalytics;
