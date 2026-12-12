import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import TermsModal from '../../components/ui/TermsModal';
import AuthShell from '../../components/layout/AuthShell';
import PasswordInput from './PasswordInput';
import { useAuth } from '../../contexts/AuthContext';
import { QC_BARANGAYS } from '../../data/barangays';

const empty = {
  firstName: '', lastName: '', email: '', phone: '', password: '', confirmPassword: '',
  street: '', barangay: '', zipCode: '', birthday: '', agreeToTerms: false,
};
type Form = typeof empty;

const passwordStrength = (pw: string) => {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw) || pw.length >= 12) score++;
  return score;
};

const Register: React.FC = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [form, setForm] = useState<Form>(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof Form, string>>>({});
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [terms, setTerms] = useState<null | 'terms' | 'privacy'>(null);

  const set = (key: keyof Form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = e.target.type === 'checkbox' ? (e.target as HTMLInputElement).checked : e.target.value;
    setForm((f) => ({ ...f, [key]: value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const validate = () => {
    const e: typeof errors = {};
    if (!form.firstName.trim()) e.firstName = 'Required';
    if (!form.lastName.trim()) e.lastName = 'Required';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) e.email = 'Enter a valid email';
    if (!/^(\+63|0)9\d{9}$/.test(form.phone.replace(/[\s-]/g, ''))) e.phone = 'Use a PH mobile number, e.g. 0917 123 4567';
    if (form.password.length < 8) e.password = 'At least 8 characters';
    if (form.confirmPassword !== form.password) e.confirmPassword = 'Passwords don’t match';
    if (!form.street.trim()) e.street = 'Required for delivery';
    if (!form.barangay) e.barangay = 'Choose your barangay';
    if (!/^\d{4}$/.test(form.zipCode)) e.zipCode = '4 digits';
    if (form.birthday && new Date(form.birthday) > new Date()) e.birthday = 'Can’t be in the future';
    if (!form.agreeToTerms) e.agreeToTerms = 'Please accept to continue';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSubmit = async (ev: React.FormEvent) => {
    ev.preventDefault();
    setFormError('');
    if (!validate()) return;
    setIsLoading(true);
    try {
      await register(form.firstName.trim(), form.lastName.trim(), form.email.trim(), form.password, {
        phone: form.phone.replace(/[\s-]/g, ''),
        address: { street: form.street.trim(), barangay: form.barangay, city: 'Quezon City', province: 'Metro Manila', zipCode: form.zipCode },
        birthday: form.birthday || undefined,
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not create your account');
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } finally {
      setIsLoading(false);
    }
  };

  const strength = passwordStrength(form.password);
  const strengthLabel = ['Too short', 'Weak', 'Okay', 'Good', 'Strong'][strength];

  return (
    <AuthShell wide title="Create your account" subtitle={<>Already have one? <Link to="/login" className="font-medium text-ink underline underline-offset-4">Sign in</Link></>}>
      <form onSubmit={handleSubmit} noValidate className="space-y-8">
        {formError && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-berry-200 bg-berry-50 px-4 py-3 text-sm text-berry-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formError}
          </div>
        )}

        <fieldset className="space-y-4">
          <legend className="eyebrow mb-3">About you</legend>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="First name" autoComplete="given-name" value={form.firstName} onChange={set('firstName')} error={errors.firstName} required />
            <Input label="Last name" autoComplete="family-name" value={form.lastName} onChange={set('lastName')} error={errors.lastName} required />
          </div>
          <Input label="Email" type="email" autoComplete="email" value={form.email} onChange={set('email')} error={errors.email} required />
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Mobile number" type="tel" inputMode="tel" autoComplete="tel" placeholder="0917 123 4567" value={form.phone} onChange={set('phone')} error={errors.phone} required />
            <Input label="Birthday" type="date" max={new Date().toISOString().slice(0, 10)} value={form.birthday} onChange={set('birthday')} error={errors.birthday} hint="Optional" />
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="eyebrow mb-3">Password</legend>
          <div>
            <PasswordInput label="Password" autoComplete="new-password" value={form.password} onChange={set('password')} error={errors.password} />
            {form.password && !errors.password && (
              <div className="mt-2 flex items-center gap-2" aria-live="polite">
                <div className="flex flex-1 gap-1">
                  {[1, 2, 3, 4].map((i) => (
                    <span key={i} className={`h-1 flex-1 rounded-full ${i <= strength ? (strength >= 3 ? 'bg-mint-500' : 'bg-amber-400') : 'bg-line'}`} />
                  ))}
                </div>
                <span className="text-xs text-ink-muted">{strengthLabel}</span>
              </div>
            )}
          </div>
          <PasswordInput label="Confirm password" autoComplete="new-password" value={form.confirmPassword} onChange={set('confirmPassword')} error={errors.confirmPassword} />
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="eyebrow mb-3">Delivery address · Quezon City</legend>
          <Input label="House no. and street" autoComplete="address-line1" value={form.street} onChange={set('street')} error={errors.street} required />
          <div className="grid gap-4 sm:grid-cols-[1fr_8rem]">
            <div>
              <label htmlFor="barangay" className="label">Barangay<span className="ml-0.5 text-berry-600">*</span></label>
              <select id="barangay" value={form.barangay} onChange={set('barangay')} className={`field ${errors.barangay ? 'field-error' : ''}`} aria-invalid={!!errors.barangay || undefined}>
                <option value="">Select…</option>
                {QC_BARANGAYS.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
              {errors.barangay && <p className="mt-1.5 text-[13px] text-berry-600">{errors.barangay}</p>}
            </div>
            <Input label="ZIP" inputMode="numeric" maxLength={4} autoComplete="postal-code" value={form.zipCode} onChange={set('zipCode')} error={errors.zipCode} required />
          </div>
        </fieldset>

        <div>
          <label className="flex items-start gap-3 text-sm text-ink-soft">
            <input type="checkbox" checked={form.agreeToTerms} onChange={set('agreeToTerms')} className="mt-0.5 h-4 w-4 rounded border-line accent-ink" />
            <span>
              I agree to the{' '}
              <button type="button" onClick={() => setTerms('terms')} className="font-medium text-ink underline underline-offset-4">Terms</button>{' '}
              and{' '}
              <button type="button" onClick={() => setTerms('privacy')} className="font-medium text-ink underline underline-offset-4">Privacy Policy</button>.
            </span>
          </label>
          {errors.agreeToTerms && <p className="mt-1.5 text-[13px] text-berry-600">{errors.agreeToTerms}</p>}
        </div>

        <Button type="submit" size="lg" fullWidth isLoading={isLoading}>Create account</Button>
      </form>
      <TermsModal isOpen={terms !== null} type={terms || 'terms'} onClose={() => setTerms(null)} />
    </AuthShell>
  );
};

export default Register;
