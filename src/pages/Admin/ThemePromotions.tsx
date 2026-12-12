import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { toast } from 'react-toastify';
import api from '../../utils/api';
import { Promotion } from '../../types';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal, { ConfirmDialog } from '../../components/ui/Modal';
import StatusBadge from '../../components/shop/StatusBadge';
import { PageHeader } from './Layout';

const inMonths = (n: number) => { const d = new Date(); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 10); };
const blank = { code: '', title: '', description: '', discount: '10', validUntil: inMonths(1), active: true };

const ThemePromotions: React.FC = () => {
  const [promos, setPromos] = useState<Promotion[] | null>(null);
  const [editing, setEditing] = useState<Promotion | null>(null);
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(blank);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  const [toDelete, setToDelete] = useState<Promotion | null>(null);

  const load = () => api.get('/admin/promotions').then((r) => setPromos(r.data)).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);

  const openForm = (p: Promotion | null) => {
    setEditing(p);
    setForm(p ? { code: p.code, title: p.title, description: p.description, discount: String(p.discount), validUntil: p.validUntil || inMonths(1), active: p.active } : blank);
    setErrors({});
    setOpen(true);
  };

  const expired = (p: Promotion) => !!p.validUntil && new Date(`${p.validUntil}T23:59:59`) < new Date();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!/^[A-Z0-9]{3,20}$/.test(form.code)) er.code = '3–20 letters or numbers';
    if (!form.title.trim()) er.title = 'Required';
    const d = Number(form.discount);
    if (!(d >= 1 && d <= 90)) er.discount = '1 to 90';
    if (!form.validUntil) er.validUntil = 'Required';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving(true);
    try {
      const body = { ...form, discount: d, title: form.title.trim(), description: form.description.trim() };
      if (editing) await api.put(`/admin/promotions/${editing.id}`, body);
      else await api.post('/admin/promotions', body);
      toast.success(editing ? 'Promotion updated' : 'Promotion created');
      setOpen(false);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  const toggle = async (p: Promotion) => {
    try {
      await api.put(`/admin/promotions/${p.id}`, { active: !p.active });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update');
    }
  };

  const remove = async () => {
    if (!toDelete) return;
    try {
      await api.delete(`/admin/promotions/${toDelete.id}`);
      toast.success('Promotion deleted');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete');
    } finally {
      setToDelete(null);
    }
  };

  return (
    <div>
      <PageHeader title="Promotions" description="Codes customers can apply at checkout. Active codes are also shown on the customer home page." actions={<Button onClick={() => openForm(null)}><Plus className="h-4 w-4" /> New code</Button>} />

      {promos === null ? (
        <div className="h-40 animate-pulse rounded-2xl bg-cream-deep" />
      ) : promos.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-line p-10 text-center text-ink-muted">No promotions yet.</p>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {promos.map((p) => (
            <article key={p.id} className="panel flex flex-col p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="price text-lg font-medium tracking-wide">{p.code}</p>
                  <p className="mt-0.5 font-medium">{p.title}</p>
                </div>
                <p className="font-display text-3xl font-semibold">{p.discount}%</p>
              </div>
              {p.description && <p className="mt-2 text-sm text-ink-soft">{p.description}</p>}
              <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                <StatusBadge status={expired(p) ? 'inactive' : p.active ? 'active' : 'inactive'} />
                <span>{expired(p) ? 'Expired' : 'Until'} {p.validUntil && new Date(`${p.validUntil}T00:00:00`).toLocaleDateString('en-PH', { dateStyle: 'medium' })}</span>
                <span>· used {p.timesUsed ?? 0}×</span>
              </div>
              <div className="mt-5 flex gap-2 border-t border-line pt-4">
                <Button size="sm" variant="outline" onClick={() => toggle(p)}>{p.active ? 'Pause' : 'Activate'}</Button>
                <Button size="sm" variant="ghost" onClick={() => openForm(p)}>Edit</Button>
                <Button size="sm" variant="ghost" className="ml-auto text-berry-700" onClick={() => setToDelete(p)}>Delete</Button>
              </div>
            </article>
          ))}
        </div>
      )}

      <Modal
        isOpen={open}
        onClose={() => setOpen(false)}
        title={editing ? `Edit ${editing.code}` : 'New promo code'}
        footer={<><Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button><Button type="submit" form="promo-form" isLoading={saving}>{editing ? 'Save' : 'Create'}</Button></>}
      >
        <form id="promo-form" onSubmit={submit} noValidate className="space-y-4">
          <div className="grid grid-cols-[1fr_7rem] gap-3">
            <Input label="Code" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '') })} error={errors.code} className="price uppercase" required />
            <Input label="Discount %" type="number" min={1} max={90} value={form.discount} onChange={(e) => setForm({ ...form, discount: e.target.value })} error={errors.discount} required />
          </div>
          <Input label="Title" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} error={errors.title} placeholder="e.g. Rainy day special" required />
          <Input label="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} hint="Optional, shown to customers" />
          <Input label="Valid until" type="date" min={new Date().toISOString().slice(0, 10)} value={form.validUntil} onChange={(e) => setForm({ ...form, validUntil: e.target.value })} error={errors.validUntil} required />
          <label className="flex items-center gap-3 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-ink" /> Active</label>
        </form>
      </Modal>

      <ConfirmDialog isOpen={!!toDelete} title={`Delete ${toDelete?.code}?`} message="Customers will no longer be able to use this code. Past orders keep their discount." confirmText="Delete" tone="danger" onConfirm={remove} onCancel={() => setToDelete(null)} />
    </div>
  );
};

export default ThemePromotions;
