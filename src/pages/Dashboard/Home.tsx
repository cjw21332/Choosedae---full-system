import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Copy } from 'lucide-react';
import { toast } from 'react-toastify';
import { useAuth } from '../../contexts/AuthContext';
import api, { formatPeso } from '../../utils/api';
import { Promotion } from '../../types';
import type { Order } from '../../stores/orderStore';
import Landing from '../Landing';
import StatusBadge from '../../components/shop/StatusBadge';

const Home: React.FC = () => {
  const { user } = useAuth();
  const [latest, setLatest] = useState<Order | null>(null);
  const [promos, setPromos] = useState<Promotion[]>([]);

  useEffect(() => {
    api.get('/orders').then((r) => setLatest(r.data[0] || null)).catch(() => undefined);
    api.get('/promotions').then((r) => setPromos(r.data)).catch(() => undefined);
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';

  const header = (
    <section className="mx-auto max-w-6xl px-4 pb-12 pt-10 sm:px-6">
      <h1 className="text-4xl font-semibold sm:text-5xl">{greeting}, {user?.firstName}.</h1>
      <p className="mt-2 text-lg text-ink-soft">What are we having today?</p>

      <div className="mt-8 grid gap-4 md:grid-cols-3">
        <Link to="/dashboard/menu" className="panel group flex flex-col justify-between p-5 transition-colors hover:border-ink/40">
          <p className="eyebrow">Order</p>
          <p className="mt-6 flex items-center justify-between font-display text-2xl">Browse the menu <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" /></p>
        </Link>
        <Link to="/dashboard/customize" className="panel group flex flex-col justify-between bg-mint-100 p-5 transition-colors hover:border-ink/40">
          <p className="eyebrow">Create</p>
          <p className="mt-6 flex items-center justify-between font-display text-2xl">Build a sundae <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" /></p>
        </Link>
        {latest ? (
          <Link to={`/receipt/${latest.orderId}`} className="panel group flex flex-col justify-between p-5 transition-colors hover:border-ink/40">
            <div className="flex items-center justify-between">
              <p className="eyebrow">Latest order</p>
              <StatusBadge status={latest.status} />
            </div>
            <div className="mt-6 flex items-end justify-between">
              <div>
                <p className="price text-sm text-ink-muted">#{latest.orderId.slice(-6).toUpperCase()}</p>
                <p className="font-display text-2xl">{formatPeso(latest.total)}</p>
              </div>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </div>
          </Link>
        ) : (
          <div className="panel flex flex-col justify-between p-5">
            <p className="eyebrow">Latest order</p>
            <p className="mt-6 text-ink-muted">No orders yet. Your first one will show up here.</p>
          </div>
        )}
      </div>

      {promos.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-3">
          {promos.map((p) => (
            <button
              key={p.id}
              onClick={() => navigator.clipboard?.writeText(p.code).then(() => toast.success(`Copied ${p.code}`))}
              className="flex items-center gap-3 rounded-full border border-dashed border-berry-400 bg-berry-50 py-2 pl-4 pr-3 text-sm hover:bg-berry-100"
              title="Copy code"
            >
              <span><strong className="font-semibold">{p.discount}% off</strong> · {p.title}</span>
              <span className="price flex items-center gap-1 rounded-full bg-paper px-2 py-0.5 text-[13px]">{p.code} <Copy className="h-3 w-3" /></span>
            </button>
          ))}
        </div>
      )}
    </section>
  );

  return <Landing signedInHome={header} />;
};

export default Home;
