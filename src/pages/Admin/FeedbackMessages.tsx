import React, { useEffect, useMemo, useState } from 'react';
import { toast } from 'react-toastify';
import api from '../../utils/api';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/shop/StatusBadge';
import { PageHeader, SearchBox, Segmented } from './Layout';

interface Feedback {
  _id: string;
  subject: string;
  message: string;
  issueType: string;
  status: 'pending' | 'read' | 'replied' | 'resolved';
  response?: string;
  createdAt: string;
  user?: { firstName?: string; lastName?: string; email?: string };
}
type Filter = 'open' | Feedback['status'] | 'all';

const inFilter = (f: Feedback, filter: Filter) =>
  filter === 'all' || (filter === 'open' ? f.status === 'pending' || f.status === 'read' : f.status === filter);

const FeedbackMessages: React.FC = () => {
  const [items, setItems] = useState<Feedback[] | null>(null);
  const [filter, setFilter] = useState<Filter>('open');
  const [query, setQuery] = useState('');
  const [activeId, setActiveId] = useState<string | null>(null);
  const [reply, setReply] = useState('');
  const [busy, setBusy] = useState(false);

  const load = () => api.get('/admin/feedback').then((r) => setItems(r.data)).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);

  const shown = useMemo(
    () => (items || []).filter((f) => inFilter(f, filter) && `${f.subject} ${f.message} ${f.user?.email || ''}`.toLowerCase().includes(query.toLowerCase())),
    [items, filter, query]
  );
  const active = items?.find((f) => f._id === activeId) || null;

  const setStatus = async (f: Feedback, status: Feedback['status']) => {
    try {
      await api.put(`/admin/feedback/${f._id}/status`, { status });
      setItems((list) => list?.map((x) => (x._id === f._id ? { ...x, status } : x)) || null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not update');
    }
  };

  const open = (f: Feedback) => {
    setActiveId(f._id);
    setReply(f.response || '');
    if (f.status === 'pending') setStatus(f, 'read');
  };

  const sendReply = async () => {
    if (!active || !reply.trim()) return;
    setBusy(true);
    try {
      await api.post(`/admin/feedback/${active._id}/reply`, { response: reply.trim() });
      toast.success('Reply sent. The customer sees it on their Help page.');
      setItems((list) => list?.map((x) => (x._id === active._id ? { ...x, status: 'replied', response: reply.trim() } : x)) || null);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send reply');
    } finally {
      setBusy(false);
    }
  };

  const count = (f: Filter) => (items || []).filter((x) => inFilter(x, f)).length;

  return (
    <div>
      <PageHeader title="Messages" description="Feedback and questions from customers." />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          options={([['open', 'Needs reply'], ['replied', 'Replied'], ['resolved', 'Resolved'], ['all', 'All']] as [Filter, string][]).map(([value, label]) => ({ value, label, count: count(value) }))}
        />
        <SearchBox value={query} onChange={setQuery} placeholder="Search messages" />
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,380px)_1fr]">
        <ul className="max-h-[70vh] divide-y divide-line overflow-y-auto rounded-2xl border border-line bg-paper">
          {items === null && <li className="p-6 text-center text-ink-muted">Loading…</li>}
          {items && shown.length === 0 && <li className="p-6 text-center text-ink-muted">Inbox zero.</li>}
          {shown.map((f) => (
            <li key={f._id}>
              <button onClick={() => open(f)} className={`block w-full px-5 py-4 text-left hover:bg-cream/60 ${activeId === f._id ? 'bg-cream' : ''}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className={`truncate ${f.status === 'pending' ? 'font-semibold' : 'font-medium'}`}>{f.subject}</p>
                  <StatusBadge status={f.status} />
                </div>
                <p className="mt-0.5 truncate text-sm text-ink-muted">{f.user?.firstName} {f.user?.lastName} · {f.message}</p>
                <p className="mt-1 text-xs text-ink-muted">{new Date(f.createdAt).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })} · {f.issueType}</p>
              </button>
            </li>
          ))}
        </ul>

        <section className="rounded-2xl border border-line bg-paper p-6">
          {!active ? (
            <p className="py-16 text-center text-ink-muted">Pick a message to read and reply.</p>
          ) : (
            <div>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-2xl font-semibold">{active.subject}</h2>
                  <p className="mt-1 text-sm text-ink-muted">{active.user?.firstName} {active.user?.lastName} · {active.user?.email} · {active.issueType}</p>
                </div>
                {active.status !== 'resolved' ? (
                  <Button size="sm" variant="outline" onClick={() => setStatus(active, 'resolved')}>Mark resolved</Button>
                ) : (
                  <Button size="sm" variant="ghost" onClick={() => setStatus(active, 'read')}>Reopen</Button>
                )}
              </div>
              <p className="mt-6 whitespace-pre-line leading-relaxed">{active.message}</p>
              <div className="mt-8 border-t border-line pt-6">
                <label htmlFor="reply" className="label">{active.response ? 'Your reply (editing updates it)' : 'Reply'}</label>
                <textarea id="reply" rows={5} value={reply} onChange={(e) => setReply(e.target.value)} className="field resize-y" placeholder="Write a reply the customer will see…" />
                <div className="mt-3 flex justify-end">
                  <Button onClick={sendReply} isLoading={busy} disabled={!reply.trim() || reply.trim() === active.response}>Send reply</Button>
                </div>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default FeedbackMessages;
