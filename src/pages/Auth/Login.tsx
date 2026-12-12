import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { AlertCircle } from 'lucide-react';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import AuthShell from '../../components/layout/AuthShell';
import PasswordInput from './PasswordInput';
import { useAuth } from '../../contexts/AuthContext';

const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [formError, setFormError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const { login, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // Only follow same-site paths to avoid open redirects.
  const next = params.get('next')?.startsWith('/') && !params.get('next')?.startsWith('//') ? params.get('next')! : null;

  useEffect(() => {
    if (isAuthenticated && user) navigate(user.role === 'admin' ? '/admin' : next || '/dashboard', { replace: true });
  }, [isAuthenticated, user, navigate, next]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const errs: typeof fieldErrors = {};
    if (!email.trim()) errs.email = 'Enter your email';
    else if (!/^\S+@\S+\.\S+$/.test(email.trim())) errs.email = 'That doesn’t look like an email address';
    if (!password) errs.password = 'Enter your password';
    setFieldErrors(errs);
    setFormError('');
    if (Object.keys(errs).length) return;

    setIsLoading(true);
    try {
      const path = await login(email.trim(), password);
      navigate(path === '/dashboard' && next ? next : path, { replace: true });
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not sign in');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <AuthShell title="Welcome back" subtitle={<>New here? <Link to="/register" className="font-medium text-ink underline underline-offset-4">Create an account</Link></>}>
      <form onSubmit={handleSubmit} className="space-y-5" noValidate>
        {formError && (
          <div role="alert" className="flex items-start gap-2.5 rounded-xl border border-berry-200 bg-berry-50 px-4 py-3 text-sm text-berry-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" /> {formError}
          </div>
        )}
        <Input
          label="Email"
          type="email"
          autoComplete="email"
          value={email}
          onChange={(e) => { setEmail(e.target.value); setFieldErrors((f) => ({ ...f, email: undefined })); }}
          error={fieldErrors.email}
          autoFocus
        />
        <div>
          <PasswordInput
            label="Password"
            autoComplete="current-password"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setFieldErrors((f) => ({ ...f, password: undefined })); }}
            error={fieldErrors.password}
          />
          <Link to="/forgot-password" className="mt-2 inline-block text-sm text-ink-soft underline-offset-4 hover:text-ink hover:underline">
            Forgot your password?
          </Link>
        </div>
        <Button type="submit" size="lg" fullWidth isLoading={isLoading}>Sign in</Button>
      </form>
    </AuthShell>
  );
};

export default Login;
