import React, { useEffect, useMemo, useState } from 'react';
import { Minus, Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import api, { getImageUrl, imageFallback } from '../../utils/api';
import { Product } from '../../types';
import Button from '../../components/ui/Button';
import { PageHeader, SearchBox, Segmented } from './Layout';

type Filter = 'all' | 'low' | 'out';
const LOW = 5;

const InventoryControl: React.FC = () => {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  const load = () => api.get('/products').then((r) => setProducts(r.data)).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);

  const level = (n: number) => (n <= 0 ? 'out' : n <= LOW ? 'low' : 'ok');
  const shown = useMemo(() => (products || [])
    .filter((p) => (filter === 'all' || level(p.stock ?? 0) === filter) && p.name.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => (a.stock ?? 0) - (b.stock ?? 0)), [products, filter, query]);

  const save = async (p: Product, value: number) => {
    if (!Number.isInteger(value) || value < 0 || value > 9999) {
      toast.error('Stock must be a whole number from 0 to 9999');
      return;
    }
    const data = new FormData();
    data.append('stock', String(value));
    setSaving(p.id);
    try {
      await api.put(`/products/${p.id}`, data);
      setProducts((list) => list?.map((x) => (x.id === p.id ? { ...x, stock: value } : x)) || null);
      setDrafts((d) => { const next = { ...d }; delete next[p.id]; return next; });
      toast.success(`${p.name}: ${value} in stock`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update stock');
    } finally {
      setSaving(null);
    }
  };

  const counts = { all: products?.length, low: products?.filter((p) => level(p.stock ?? 0) === 'low').length, out: products?.filter((p) => level(p.stock ?? 0) === 'out').length };

  return (
    <div>
      <PageHeader title="Inventory" description="Stock goes down automatically with each order and back up when an order is cancelled." />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented<Filter> value={filter} onChange={setFilter} options={[{ value: 'all', label: 'All', count: counts.all }, { value: 'low', label: `Low (≤${LOW})`, count: counts.low }, { value: 'out', label: 'Sold out', count: counts.out }]} />
        <SearchBox value={query} onChange={setQuery} placeholder="Search items" />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-paper">
        <table className="w-full min-w-[640px] text-sm">
          <thead className="border-b border-line text-left text-ink-muted">
            <tr><th className="px-5 py-3 font-normal">Item</th><th className="px-3 py-3 font-normal">Status</th><th className="px-5 py-3 text-right font-normal">On hand</th></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products === null && <tr><td colSpan={3} className="px-5 py-10 text-center text-ink-muted">Loading…</td></tr>}
            {products && shown.length === 0 && <tr><td colSpan={3} className="px-5 py-10 text-center text-ink-muted">Nothing here.</td></tr>}
            {shown.map((p) => {
              const stock = p.stock ?? 0;
              const draft = drafts[p.id];
              const dirty = draft !== undefined && draft !== String(stock);
              const lv = level(stock);
              return (
                <tr key={p.id}>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-3">
                      <img src={getImageUrl(p.image)} alt="" onError={imageFallback} className="h-10 w-10 rounded-lg border border-line object-cover" />
                      <div><p className="font-medium">{p.name}</p><p className="text-xs text-ink-muted">{p.category}</p></div>
                    </div>
                  </td>
                  <td className="px-3 py-3">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${lv === 'out' ? 'bg-berry-50 text-berry-700' : lv === 'low' ? 'bg-amber-100 text-amber-900' : 'bg-mint-100 text-mint-800'}`}>
                      {lv === 'out' ? 'Sold out' : lv === 'low' ? 'Running low' : 'In stock'}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center justify-end gap-2">
                      <div className="flex items-center rounded-full border border-line">
                        <button className="p-2 disabled:opacity-30" disabled={stock <= 0 || saving === p.id} onClick={() => save(p, stock - 1)} aria-label={`Decrease ${p.name}`}><Minus className="h-3.5 w-3.5" /></button>
                        <input
                          type="number"
                          min={0}
                          aria-label={`${p.name} stock`}
                          value={draft ?? stock}
                          onChange={(e) => setDrafts((d) => ({ ...d, [p.id]: e.target.value }))}
                          onKeyDown={(e) => e.key === 'Enter' && dirty && save(p, Number(draft))}
                          className="price w-14 bg-transparent text-center outline-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none"
                        />
                        <button className="p-2 disabled:opacity-30" disabled={saving === p.id} onClick={() => save(p, stock + 1)} aria-label={`Increase ${p.name}`}><Plus className="h-3.5 w-3.5" /></button>
                      </div>
                      <Button size="sm" variant={dirty ? 'primary' : 'ghost'} disabled={!dirty} isLoading={saving === p.id && dirty} onClick={() => save(p, Number(draft))}>Save</Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};

export default InventoryControl;
