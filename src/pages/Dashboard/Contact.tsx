import React, { useEffect, useState } from 'react';
import { toast } from 'react-toastify';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import StatusBadge from '../../components/shop/StatusBadge';
import api from '../../utils/api';

interface Message {
  id: string;
  subject: string;
  message: string;
  issueType: string;
  status: string;
  response?: string | null;
  createdAt: string;
}

const TOPICS = [
  ['order', 'An order I placed'],
  ['delivery', 'Delivery'],
  ['product', 'A menu item'],
  ['payment', 'Payment'],
  ['account', 'My account'],
  ['suggestion', 'A suggestion'],
  ['general', 'Something else'],
];

const Contact: React.FC = () => {
  const [form, setForm] = useState({ issueType: 'order', subject: '', message: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState<Message[] | null>(null);

  const load = () => api.get('/feedback/mine').then((r) => setHistory(r.data)).catch(() => setHistory([]));
  useEffect(() => {
    load();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: Record<string, string> = {};
    if (!form.subject.trim()) errs.subject = 'Add a short subject';
    if (form.message.trim().length < 10) errs.message = 'Tell us a bit more (at least 10 characters)';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSending(true);
    try {
      await api.post('/feedback/submit', { ...form, subject: form.subject.trim(), message: form.message.trim() });
      toast.success('Message sent. We usually reply within a day.');
      setForm({ issueType: form.issueType, subject: '', message: '' });
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send your message');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-12 px-4 pb-24 pt-10 sm:px-6 lg:grid-cols-[1fr_1fr]">
      <div>
        <p className="eyebrow">Help &amp; feedback</p>
        <h1 className="mt-2 text-4xl font-semibold">Talk to the shop</h1>
        <p className="mt-2 text-ink-soft">Questions about an order, a menu idea, or a complaint, it all reaches the same team.</p>

        <form onSubmit={submit} noValidate className="mt-8 space-y-5">
          <div>
            <label htmlFor="topic" className="label">What’s it about?</label>
            <select id="topic" value={form.issueType} onChange={(e) => setForm({ ...form, issueType: e.target.value })} className="field">
              {TOPICS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
            </select>
          </div>
          <Input label="Subject" maxLength={150} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} error={errors.subject} required />
          <div>
            <label htmlFor="msg" className="label">Message<span className="ml-0.5 text-berry-600">*</span></label>
            <textarea
              id="msg"
              rows={6}
              maxLength={2000}
              value={form.message}
              onChange={(e) => setForm({ ...form, message: e.target.value })}
              className={`field resize-y ${errors.message ? 'field-error' : ''}`}
              aria-invalid={!!errors.message || undefined}
              placeholder="If it’s about an order, the order number helps."
            />
            <div className="mt-1.5 flex justify-between text-[13px]">
              <span className="text-berry-600">{errors.message}</span>
              <span className="text-ink-muted">{form.message.length}/2000</span>
            </div>
          </div>
          <Button type="submit" size="lg" isLoading={sending}>Send message</Button>
        </form>
      </div>

      <section aria-labelledby="history">
        <h2 id="history" className="text-2xl font-semibold">Your messages</h2>
        {history === null ? (
          <div className="mt-4 h-40 animate-pulse rounded-2xl bg-cream-deep" />
        ) : history.length === 0 ? (
          <p className="mt-4 rounded-2xl border border-dashed border-line p-6 text-ink-muted">Nothing yet. Replies from the shop will appear here.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {history.map((m) => (
              <li key={m.id} className="panel p-5">
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{m.subject}</p>
                  <StatusBadge status={m.status} />
                </div>
                <p className="mt-1 text-xs text-ink-muted">{new Date(m.createdAt).toLocaleString('en-PH', { dateStyle: 'medium', timeStyle: 'short' })}</p>
                <p className="mt-3 whitespace-pre-line text-sm text-ink-soft">{m.message}</p>
                {m.response && (
                  <div className="mt-4 border-l-2 border-mint-500 pl-4">
                    <p className="eyebrow">Reply from Choosedae</p>
                    <p className="mt-1 whitespace-pre-line text-sm">{m.response}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
};

export default Contact;
