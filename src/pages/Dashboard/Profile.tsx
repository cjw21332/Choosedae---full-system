import React, { useState } from 'react';
import { toast } from 'react-toastify';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import PasswordInput from '../Auth/PasswordInput';
import { useAuth } from '../../contexts/AuthContext';
import api from '../../utils/api';
import { QC_BARANGAYS } from '../../data/barangays';

const Section: React.FC<{ title: string; note: string; children: React.ReactNode }> = ({ title, note, children }) => (
  <section className="grid gap-6 border-t border-line py-10 md:grid-cols-[240px_1fr]">
    <div>
      <h2 className="text-xl font-semibold">{title}</h2>
      <p className="mt-1 text-sm text-ink-muted">{note}</p>
    </div>
    <div>{children}</div>
  </section>
);

const Profile: React.FC = () => {
  const { user, updateUser } = useAuth();
  const [details, setDetails] = useState({
    firstName: user?.firstName || '',
    lastName: user?.lastName || '',
    phone: user?.phone || '',
    birthday: user?.birthday || '',
  });
  const [address, setAddress] = useState({
    street: user?.address?.street || '',
    barangay: user?.address?.barangay || '',
    zipCode: user?.address?.zipCode || '',
    deliveryPreference: user?.deliveryPreference || 'delivery',
  });
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState<string | null>(null);

  const save = async (section: string, payload: object, check: () => Record<string, string>) => {
    const errs = check();
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setSaving(section);
    try {
      const res = await api.put('/auth/user', payload);
      updateUser(res.data.user);
      toast.success('Saved');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not save');
    } finally {
      setSaving(null);
    }
  };

  const saveDetails = (e: React.FormEvent) => {
    e.preventDefault();
    save('details', { ...details, phone: details.phone.replace(/[\s-]/g, ''), birthday: details.birthday || null }, () => {
      const er: Record<string, string> = {};
      if (!details.firstName.trim()) er.firstName = 'Required';
      if (!details.lastName.trim()) er.lastName = 'Required';
      if (details.phone && !/^(\+63|0)9\d{9}$/.test(details.phone.replace(/[\s-]/g, ''))) er.phone = 'Use a PH mobile number';
      return er;
    });
  };

  const saveAddress = (e: React.FormEvent) => {
    e.preventDefault();
    save(
      'address',
      {
        deliveryPreference: address.deliveryPreference,
        address: { street: address.street.trim(), barangay: address.barangay, zipCode: address.zipCode, city: 'Quezon City', province: 'Metro Manila' },
      },
      () => {
        const er: Record<string, string> = {};
        if (address.zipCode && !/^\d{4}$/.test(address.zipCode)) er.zipCode = '4 digits';
        return er;
      }
    );
  };

  const savePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const er: Record<string, string> = {};
    if (!pw.current) er.current = 'Enter your current password';
    if (pw.next.length < 8) er.next = 'At least 8 characters';
    if (pw.next !== pw.confirm) er.confirm = 'Passwords don’t match';
    setErrors(er);
    if (Object.keys(er).length) return;
    setSaving('password');
    try {
      await api.post('/auth/change-password', { currentPassword: pw.current, newPassword: pw.next });
      toast.success('Password updated');
      setPw({ current: '', next: '', confirm: '' });
    } catch (err) {
      setErrors({ current: err instanceof Error ? err.message : 'Could not update password' });
    } finally {
      setSaving(null);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 pb-24 pt-10 sm:px-6">
      <h1 className="text-4xl font-semibold">Profile</h1>
      <p className="mt-2 text-ink-soft">{user?.email}</p>

      <div className="mt-8">
        <Section title="Your details" note="Used on your orders and receipts.">
          <form onSubmit={saveDetails} noValidate className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="First name" value={details.firstName} onChange={(e) => setDetails({ ...details, firstName: e.target.value })} error={errors.firstName} />
              <Input label="Last name" value={details.lastName} onChange={(e) => setDetails({ ...details, lastName: e.target.value })} error={errors.lastName} />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Mobile number" type="tel" value={details.phone} onChange={(e) => setDetails({ ...details, phone: e.target.value })} error={errors.phone} placeholder="0917 123 4567" />
              <Input label="Birthday" type="date" max={new Date().toISOString().slice(0, 10)} value={details.birthday} onChange={(e) => setDetails({ ...details, birthday: e.target.value })} />
            </div>
            <Button type="submit" isLoading={saving === 'details'}>Save details</Button>
          </form>
        </Section>

        <Section title="Delivery" note="Pre-filled at checkout. You can always change it per order.">
          <form onSubmit={saveAddress} noValidate className="space-y-4">
            <div className="flex gap-2" role="radiogroup" aria-label="Default order type">
              {(['delivery', 'pickup'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={address.deliveryPreference === m}
                  onClick={() => setAddress({ ...address, deliveryPreference: m })}
                  className={`rounded-full px-4 py-2 text-sm font-medium ${address.deliveryPreference === m ? 'bg-ink text-cream' : 'border border-line bg-paper text-ink-soft'}`}
                >
                  {m === 'delivery' ? 'Delivery' : 'Pickup'}
                </button>
              ))}
            </div>
            <Input label="House no. and street" value={address.street} onChange={(e) => setAddress({ ...address, street: e.target.value })} />
            <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
              <div>
                <label htmlFor="pf-brgy" className="label">Barangay</label>
                <select id="pf-brgy" value={address.barangay} onChange={(e) => setAddress({ ...address, barangay: e.target.value })} className="field">
                  <option value="">Select…</option>
                  {QC_BARANGAYS.map((b) => <option key={b}>{b}</option>)}
                </select>
              </div>
              <Input label="ZIP" inputMode="numeric" maxLength={4} value={address.zipCode} onChange={(e) => setAddress({ ...address, zipCode: e.target.value.replace(/\D/g, '') })} error={errors.zipCode} />
            </div>
            <Button type="submit" isLoading={saving === 'address'}>Save delivery info</Button>
          </form>
        </Section>

        <Section title="Password" note="Forgot it? Sign out and use “Forgot your password?”">
          <form onSubmit={savePassword} noValidate className="max-w-sm space-y-4">
            <PasswordInput label="Current password" autoComplete="current-password" value={pw.current} onChange={(e) => setPw({ ...pw, current: e.target.value })} error={errors.current} />
            <PasswordInput label="New password" autoComplete="new-password" value={pw.next} onChange={(e) => setPw({ ...pw, next: e.target.value })} error={errors.next} />
            <PasswordInput label="Confirm new password" autoComplete="new-password" value={pw.confirm} onChange={(e) => setPw({ ...pw, confirm: e.target.value })} error={errors.confirm} />
            <Button type="submit" isLoading={saving === 'password'}>Update password</Button>
          </form>
        </Section>
      </div>
    </div>
  );
};

export default Profile;
