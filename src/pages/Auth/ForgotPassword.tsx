import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowLeft } from 'lucide-react';
import { toast } from 'react-toastify';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import AuthShell from '../../components/layout/AuthShell';
import PasswordInput from './PasswordInput';
import api from '../../utils/api';

type Step = 'email' | 'code' | 'password';
const RESEND_SECONDS = 60;

const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [cooldown, setCooldown] = useState(0);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  const run = async (fn: () => Promise<void>) => {
    setError('');
    setIsLoading(true);
    try {
      await fn();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setIsLoading(false);
    }
  };

  const sendCode = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter the email you signed up with');
    run(async () => {
      await api.post('/auth/forgot-password', { email: email.trim() });
      setStep('code');
      setCode('');
      setCooldown(RESEND_SECONDS);
    });
  };

  const verifyCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{6}$/.test(code)) return setError('The code is 6 digits');
    run(async () => {
      const res = await api.post('/auth/verify-otp', { email: email.trim(), otp: code });
      setResetToken(res.data.token);
      setStep('password');
    });
  };

  const savePassword = (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) return setError('Use at least 8 characters');
    if (password !== confirm) return setError('Passwords don’t match');
    run(async () => {
      await api.post('/auth/reset-password', { password }, { headers: { Authorization: `Bearer ${resetToken}` } });
      toast.success('Password updated. Sign in with your new password.');
      navigate('/login', { replace: true });
    });
  };

  const titles: Record<Step, [string, React.ReactNode]> = {
    email: ['Reset your password', 'We’ll email you a 6-digit code.'],
    code: ['Check your email', <>We sent a code to <strong className="font-medium text-ink">{email}</strong>. It expires in 5 minutes.</>],
    password: ['Choose a new password', 'Make it at least 8 characters.'],
  };

  return (
    <AuthShell title={titles[step][0]} subtitle={titles[step][1]}>
      <ol className="mb-6 flex gap-1.5" aria-label="Progress">
        {(['email', 'code', 'password'] as Step[]).map((s, i) => (
          <li key={s} className={`h-1 flex-1 rounded-full ${['email', 'code', 'password'].indexOf(step) >= i ? 'bg-ink' : 'bg-line'}`} />
        ))}
      </ol>

      {error && (
        <div role="alert" className="mb-5 flex items-start gap-2.5 rounded-xl border border-berry-200 bg-berry-50 px-4 py-3 text-sm text-berry-800">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      {step === 'email' && (
        <form onSubmit={sendCode} noValidate className="space-y-5">
          <Input label="Email" type="email" autoComplete="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} />
          <Button type="submit" size="lg" fullWidth isLoading={isLoading}>Send code</Button>
        </form>
      )}

      {step === 'code' && (
        <form onSubmit={verifyCode} noValidate className="space-y-5">
          <div>
            <label htmlFor="otp" className="label">6-digit code</label>
            <input
              id="otp"
              autoFocus
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              className="field price text-center text-2xl tracking-[0.6em]"
              placeholder="••••••"
            />
          </div>
          <Button type="submit" size="lg" fullWidth isLoading={isLoading} disabled={code.length !== 6}>Verify code</Button>
          <p className="text-center text-sm text-ink-muted">
            Didn’t get it?{' '}
            {cooldown > 0 ? (
              <span className="price">Resend in {cooldown}s</span>
            ) : (
              <button type="button" onClick={() => sendCode()} className="font-medium text-ink underline underline-offset-4">Send a new code</button>
            )}
          </p>
        </form>
      )}

      {step === 'password' && (
        <form onSubmit={savePassword} noValidate className="space-y-5">
          <PasswordInput label="New password" autoComplete="new-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} />
          <PasswordInput label="Confirm new password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          <Button type="submit" size="lg" fullWidth isLoading={isLoading}>Update password</Button>
        </form>
      )}

      <Link to="/login" className="mt-8 inline-flex items-center gap-1.5 text-sm text-ink-soft hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Back to sign in
      </Link>
    </AuthShell>
  );
};

export default ForgotPassword;
