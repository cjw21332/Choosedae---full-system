import React, { useEffect, useMemo, useState } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { toast } from 'react-toastify';
import api, { formatPeso } from '../../utils/api';
import { useAuth } from '../../contexts/AuthContext';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import Modal, { ConfirmDialog } from '../../components/ui/Modal';
import StatusBadge from '../../components/shop/StatusBadge';
import { PageHeader, SearchBox, Segmented } from './Layout';

interface AdminUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  role: 'user' | 'admin';
  status: 'active' | 'suspended';
  createdAt?: string;
  lastLogin?: string;
  orderCount: number;
  totalSpent: number;
}

type Action = { kind: 'suspend' | 'activate' | 'promote' | 'demote' | 'delete' | 'reset'; user: AdminUser };
const COPY: Record<Action['kind'], [string, string, string, boolean]> = {
  suspend: ['Suspend', 'They won’t be able to sign in or order until reactivated.', 'Suspend', true],
  activate: ['Reactivate', 'They’ll be able to sign in and order again.', 'Reactivate', false],
  promote: ['Make admin', 'They’ll get full access to this dashboard.', 'Make admin', false],
  demote: ['Remove admin', 'They’ll go back to a regular customer account.', 'Remove admin', true],
  delete: ['Delete', 'This removes the account permanently. Their past orders stay in your records.', 'Delete account', true],
  reset: ['Send reset code', 'We’ll email them a 6-digit code they can use on the “Forgot password” page.', 'Send code', false],
};

type Filter = 'all' | 'user' | 'admin' | 'suspended';

const UserManagement: React.FC = () => {
  const { user: me } = useAuth();
  const [users, setUsers] = useState<AdminUser[] | null>(null);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [action, setAction] = useState<Action | null>(null);
  const [busy, setBusy] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [emailTo, setEmailTo] = useState<AdminUser | null>(null);
  const [mail, setMail] = useState({ subject: '', message: '' });

  const load = () => api.get('/admin/users').then((r) => setUsers(r.data)).catch((e) => toast.error(e.message));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const close = () => setMenuFor(null);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, []);

  const matches = (u: AdminUser, f: Filter) => f === 'all' || (f === 'suspended' ? u.status === 'suspended' : u.role === f);
  const shown = useMemo(() => {
    const q = query.toLowerCase();
    return (users || []).filter((u) => matches(u, filter) && `${u.firstName} ${u.lastName} ${u.email}`.toLowerCase().includes(q));
  }, [users, query, filter]);

  const run = async () => {
    if (!action) return;
    const { kind, user } = action;
    setBusy(true);
    try {
      if (kind === 'suspend' || kind === 'activate') await api.put(`/admin/users/${user.id}/status`, { isActive: kind === 'activate' });
      if (kind === 'promote' || kind === 'demote') await api.put(`/admin/users/${user.id}/role`, { role: kind === 'promote' ? 'admin' : 'user' });
      if (kind === 'delete') await api.delete(`/admin/users/${user.id}`);
      if (kind === 'reset') await api.post(`/admin/users/${user.id}/reset-password`);
      toast.success(kind === 'reset' ? `Reset code sent to ${user.email}` : 'Done');
      load();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusy(false);
      setAction(null);
    }
  };

  const sendEmail = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!emailTo || !mail.subject.trim() || !mail.message.trim()) {
      toast.error('Add a subject and a message');
      return;
    }
    setBusy(true);
    try {
      await api.post(`/admin/users/${emailTo.id}/email`, mail);
      toast.success(`Email sent to ${emailTo.email}`);
      setEmailTo(null);
      setMail({ subject: '', message: '' });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not send');
    } finally {
      setBusy(false);
    }
  };

  const count = (f: Filter) => (users || []).filter((u) => matches(u, f)).length;

  return (
    <div>
      <PageHeader title="Customers" description={users ? `${users.length} accounts` : 'Loading…'} />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <Segmented<Filter>
          value={filter}
          onChange={setFilter}
          options={[{ value: 'all', label: 'All', count: count('all') }, { value: 'user', label: 'Customers', count: count('user') }, { value: 'admin', label: 'Admins', count: count('admin') }, { value: 'suspended', label: 'Suspended', count: count('suspended') }]}
        />
        <SearchBox value={query} onChange={setQuery} placeholder="Name or email" />
      </div>

      <div className="overflow-x-auto rounded-2xl border border-line bg-paper">
        <table className="w-full min-w-[760px] text-sm">
          <thead className="border-b border-line text-left text-ink-muted">
            <tr><th className="px-5 py-3 font-normal">Name</th><th className="px-3 py-3 font-normal">Role</th><th className="px-3 py-3 font-normal">Status</th><th className="px-3 py-3 text-right font-normal">Orders</th><th className="px-3 py-3 text-right font-normal">Spent</th><th className="px-3 py-3 font-normal">Joined</th><th className="px-5 py-3" /></tr>
          </thead>
          <tbody className="divide-y divide-line">
            {users === null && <tr><td colSpan={7} className="px-5 py-10 text-center text-ink-muted">Loading…</td></tr>}
            {users && shown.length === 0 && <tr><td colSpan={7} className="px-5 py-10 text-center text-ink-muted">No accounts match.</td></tr>}
            {shown.map((u) => {
              const self = u.id === me?.id;
              const items: [string, () => void][] = [
                ['Send email', () => setEmailTo(u)],
                ['Send reset code', () => setAction({ kind: 'reset', user: u })],
                [u.status === 'suspended' ? 'Reactivate' : 'Suspend', () => setAction({ kind: u.status === 'suspended' ? 'activate' : 'suspend', user: u })],
                [u.role === 'admin' ? 'Remove admin' : 'Make admin', () => setAction({ kind: u.role === 'admin' ? 'demote' : 'promote', user: u })],
                ['Delete account', () => setAction({ kind: 'delete', user: u })],
              ];
              return (
                <tr key={u.id}>
                  <td className="px-5 py-3"><p className="font-medium">{u.firstName} {u.lastName} {self && <span className="text-xs text-ink-muted">(you)</span>}</p><p className="text-xs text-ink-muted">{u.email}</p></td>
                  <td className="px-3 py-3 text-ink-soft">{u.role === 'user' ? 'Customer' : 'Admin'}</td>
                  <td className="px-3 py-3"><StatusBadge status={u.status || 'active'} /></td>
                  <td className="price px-3 py-3 text-right">{u.orderCount}</td>
                  <td className="price px-3 py-3 text-right">{formatPeso(u.totalSpent || 0)}</td>
                  <td className="px-3 py-3 text-ink-soft">{u.createdAt ? new Date(u.createdAt).toLocaleDateString('en-PH', { dateStyle: 'medium' }) : '—'}</td>
                  <td className="relative px-5 py-3 text-right">
                    {!self && (
                      <button onClick={(e) => { e.stopPropagation(); setMenuFor(menuFor === u.id ? null : u.id); }} className="rounded-full p-1.5 hover:bg-ink/5" aria-label={`Actions for ${u.email}`} aria-haspopup="menu" aria-expanded={menuFor === u.id}>
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
                    )}
                    {menuFor === u.id && (
                      <div role="menu" className="animate-modal absolute right-5 top-11 z-10 w-48 overflow-hidden rounded-xl border border-line bg-paper py-1 text-left shadow-card">
                        {items.map(([label, fn]) => (
                          <button key={label} role="menuitem" onClick={fn} className={`block w-full px-4 py-2 text-left text-sm hover:bg-ink/5 ${label === 'Delete account' ? 'text-berry-700' : ''}`}>{label}</button>
                        ))}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {action && (
        <ConfirmDialog
          isOpen
          title={`${COPY[action.kind][0]} ${action.user.firstName}?`}
          message={COPY[action.kind][1]}
          confirmText={COPY[action.kind][2]}
          tone={COPY[action.kind][3] ? 'danger' : 'default'}
          isLoading={busy}
          onConfirm={run}
          onCancel={() => setAction(null)}
        />
      )}

      <Modal isOpen={!!emailTo} onClose={() => setEmailTo(null)} title="Send email" description={emailTo?.email} footer={<><Button variant="ghost" onClick={() => setEmailTo(null)}>Cancel</Button><Button type="submit" form="mail-form" isLoading={busy}>Send</Button></>}>
        <form id="mail-form" onSubmit={sendEmail} className="space-y-4">
          <Input label="Subject" value={mail.subject} onChange={(e) => setMail({ ...mail, subject: e.target.value })} required />
          <div><label htmlFor="mail-body" className="label">Message</label><textarea id="mail-body" rows={6} value={mail.message} onChange={(e) => setMail({ ...mail, message: e.target.value })} className="field resize-y" /></div>
        </form>
      </Modal>
    </div>
  );
};

export default UserManagement;
