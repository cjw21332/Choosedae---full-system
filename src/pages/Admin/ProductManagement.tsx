import React, { useEffect, useMemo, useState } from 'react';
import { Plus, Star, ImagePlus } from 'lucide-react';
import { toast } from 'react-toastify';
import api, { formatPeso, getImageUrl, imageFallback } from '../../utils/api';
import { CATEGORIES, Product } from '../../types';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal, { ConfirmDialog } from '../../components/ui/Modal';
import { PageHeader, SearchBox, Segmented } from './Layout';

const blank = { name: '', description: '', price: '', category: '', stock: '0', featured: false };

const ProductForm: React.FC<{ product: Product | null; isOpen: boolean; onClose: () => void; onSaved: () => void }> = ({ product, isOpen, onClose, onSaved }) => {
  const [form, setForm] = useState(blank);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    setForm(product ? { name: product.name, description: product.description, price: String(product.price), category: product.category, stock: String(product.stock ?? 0), featured: product.featured } : blank);
    setPreview(product ? getImageUrl(product.image) : '');
    setFile(null);
    setErrors({});
  }, [product, isOpen]);

  const pickFile = (f?: File) => {
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/gif'].includes(f.type)) return setErrors((e) => ({ ...e, image: 'Use a JPG, PNG or GIF' }));
    if (f.size > 2 * 1024 * 1024) return setErrors((e) => ({ ...e, image: 'Max 2 MB' }));
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setErrors((e) => ({ ...e, image: '' }));
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!form.name.trim()) er.name = 'Required';
    if (!form.category) er.category = 'Choose a category';
    if (!(Number(form.price) > 0)) er.price = 'Must be more than 0';
    if (!Number.isInteger(Number(form.stock)) || Number(form.stock) < 0) er.stock = 'Whole number, 0 or more';
    if (!product && !file) er.image = 'Add a photo';
    setErrors(er);
    if (Object.keys(er).length) return;

    const data = new FormData();
    Object.entries(form).forEach(([k, v]) => data.append(k, String(typeof v === 'string' ? v.trim() : v)));
    if (file) data.append('image', file);
    setSaving(true);
    try {
      if (product) await api.put(`/products/${product.id}`, data);
      else await api.post('/products', data);
      toast.success(product ? 'Product updated' : 'Product added');
      onSaved();
      onClose();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      size="lg"
      title={product ? `Edit ${product.name}` : 'New product'}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button type="submit" form="product-form" isLoading={saving}>{product ? 'Save changes' : 'Add product'}</Button></>}
    >
      <form id="product-form" onSubmit={submit} noValidate className="grid gap-5 sm:grid-cols-[180px_1fr]">
        <div>
          <label className={`flex aspect-square cursor-pointer flex-col items-center justify-center overflow-hidden rounded-xl border border-dashed ${errors.image ? 'border-berry-500' : 'border-line'} bg-cream text-center text-sm text-ink-muted hover:border-ink/40`}>
            {preview ? <img src={preview} alt="" onError={imageFallback} className="h-full w-full object-cover" /> : <><ImagePlus className="mb-2 h-6 w-6" />Add photo<span className="text-xs">JPG/PNG, 2 MB</span></>}
            <input type="file" accept="image/png,image/jpeg,image/gif" className="sr-only" onChange={(e) => pickFile(e.target.files?.[0])} />
          </label>
          {preview && <p className="mt-1.5 text-center text-xs text-ink-muted">Click to replace</p>}
          {errors.image && <p className="mt-1.5 text-[13px] text-berry-600">{errors.image}</p>}
        </div>
        <div className="space-y-4">
          <Input label="Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} error={errors.name} required />
          <div>
            <label htmlFor="pf-desc" className="label">Description</label>
            <textarea id="pf-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="field resize-none" />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-3 sm:col-span-1">
              <label htmlFor="pf-cat" className="label">Category<span className="ml-0.5 text-berry-600">*</span></label>
              <select id="pf-cat" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className={`field ${errors.category ? 'field-error' : ''}`}>
                <option value="">Select…</option>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              {errors.category && <p className="mt-1.5 text-[13px] text-berry-600">{errors.category}</p>}
            </div>
            <Input label="Price (₱)" type="number" min="1" step="0.01" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} error={errors.price} required />
            <Input label="Stock" type="number" min="0" step="1" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} error={errors.stock} required />
          </div>
          <label className="flex items-center gap-3 text-sm">
            <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="h-4 w-4 accent-ink" />
            Feature on the home page
          </label>
        </div>
      </form>
    </Modal>
  );
};

const ProductManagement: React.FC = () => {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('All');
  const [editing, setEditing] = useState<Product | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = () => api.get('/products').then((r) => setProducts(r.data)).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);

  const shown = useMemo(() => (products || []).filter((p) =>
    (category === 'All' || p.category === category) && p.name.toLowerCase().includes(query.toLowerCase())
  ), [products, category, query]);

  const toggleFeatured = async (p: Product) => {
    const data = new FormData();
    data.append('featured', String(!p.featured));
    setProducts((list) => list?.map((x) => (x.id === p.id ? { ...x, featured: !p.featured } : x)) || null);
    try {
      await api.put(`/products/${p.id}`, data);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update');
      load();
    }
  };

  const doDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await api.delete(`/products/${toDelete.id}`);
      toast.success(`${toDelete.name} deleted`);
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not delete');
    } finally {
      setDeleting(false);
      setToDelete(null);
    }
  };

  return (
    <div>
      <PageHeader title="Products" description={products ? `${products.length} items on the menu` : 'Loading…'} actions={<Button onClick={() => { setEditing(null); setFormOpen(true); }}><Plus className="h-4 w-4" /> New product</Button>} />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented value={category} onChange={setCategory} options={['All', ...CATEGORIES].map((c) => ({ value: c, label: c, count: c === 'All' ? products?.length : products?.filter((p) => p.category === c).length }))} />
        <SearchBox value={query} onChange={setQuery} placeholder="Search products" />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-paper">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-line text-left text-ink-muted">
            <tr><th className="px-5 py-3 font-normal">Product</th><th className="px-3 py-3 font-normal">Category</th><th className="px-3 py-3 text-right font-normal">Price</th><th className="px-3 py-3 text-right font-normal">Stock</th><th className="px-3 py-3 text-center font-normal">Featured</th><th className="px-5 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {products === null && <tr><td colSpan={6} className="px-5 py-10 text-center text-ink-muted">Loading…</td></tr>}
            {products && shown.length === 0 && <tr><td colSpan={6} className="px-5 py-10 text-center text-ink-muted">No products match.</td></tr>}
            {shown.map((p) => (
              <tr key={p.id} className="hover:bg-cream/60">
                <td className="px-5 py-3">
                  <div className="flex items-center gap-3">
                    <img src={getImageUrl(p.image)} alt="" onError={imageFallback} className="h-11 w-11 rounded-lg border border-line object-cover" />
                    <div className="min-w-0"><p className="font-medium">{p.name}</p><p className="max-w-xs truncate text-xs text-ink-muted">{p.description}</p></div>
                  </div>
                </td>
                <td className="px-3 py-3 text-ink-soft">{p.category}</td>
                <td className="price px-3 py-3 text-right">{formatPeso(p.price)}</td>
                <td className={`price px-3 py-3 text-right ${!p.stock ? 'text-berry-700' : (p.stock ?? 0) <= 5 ? 'text-amber-700' : ''}`}>{p.stock ?? 0}</td>
                <td className="px-3 py-3 text-center">
                  <button onClick={() => toggleFeatured(p)} aria-pressed={p.featured} aria-label={`${p.featured ? 'Unfeature' : 'Feature'} ${p.name}`} className="rounded-full p-1.5 hover:bg-ink/5">
                    <Star className={`h-4 w-4 ${p.featured ? 'fill-amber-400 text-amber-500' : 'text-ink-muted'}`} />
                  </button>
                </td>
                <td className="whitespace-nowrap px-5 py-3 text-right">
                  <Button size="sm" variant="ghost" onClick={() => { setEditing(p); setFormOpen(true); }}>Edit</Button>
                  <Button size="sm" variant="ghost" className="text-berry-700" onClick={() => setToDelete(p)}>Delete</Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <ProductForm product={editing} isOpen={formOpen} onClose={() => setFormOpen(false)} onSaved={load} />
      <ConfirmDialog isOpen={!!toDelete} title={`Delete ${toDelete?.name}?`} message="It will be removed from the menu and from any customer carts. Past orders keep their record." confirmText="Delete" tone="danger" isLoading={deleting} onConfirm={doDelete} onCancel={() => setToDelete(null)} />
    </div>
  );
};

export default ProductManagement;
