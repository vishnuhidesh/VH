import { useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../lib/api';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login({ email, password });
      const fallback = user.role === 'admin' ? '/admin' : '/profile';
      navigate(location.state?.from || fallback, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="editorial-container flex justify-center py-20">
      <div className="w-full max-w-md border border-ink bg-ivory-soft p-8 sm:p-10">
        <p className="mono-eyebrow text-burgundy">// Access</p>
        <h1 className="mt-2 font-serif text-3xl font-black text-ink">Sign In</h1>
        <p className="mt-1.5 text-sm text-ink-soft">
          Track lab completions, learning paths, or manage publications.
        </p>

        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          <div>
            <label className="editorial-label" htmlFor="login-email">Email Address</label>
            <input
              id="login-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="editorial-input"
              placeholder="you@domain.com"
            />
          </div>
          <div>
            <div className="flex items-center justify-between">
              <label className="editorial-label" htmlFor="login-password">Password</label>
              <Link to="/forgot-password" className="font-mono text-[10px] text-burgundy hover:underline">
                Forgot?
              </Link>
            </div>
            <input
              id="login-password"
              type="password"
              required
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="editorial-input"
            />
          </div>

          {error && (
            <p className="border-l-2 border-burgundy bg-burgundy/10 px-3 py-2 font-mono text-xs text-burgundy">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full py-3">
            {busy ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <p className="mt-6 border-t border-ivory-line pt-5 text-center font-sans text-xs text-ink-muted">
          New learner?{' '}
          <Link to="/register" className="font-semibold text-burgundy hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}

export function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await register({ name, email, password });
      navigate('/profile', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="editorial-container flex justify-center py-20">
      <div className="w-full max-w-md border border-ink bg-ivory-soft p-8 sm:p-10">
        <p className="mono-eyebrow text-burgundy">// Learner Registration</p>
        <h1 className="mt-2 font-serif text-3xl font-black text-ink">Create Account</h1>
        <p className="mt-1.5 text-sm text-ink-soft">
          Save progress across hands-on labs and learning paths.
        </p>

        <form onSubmit={onSubmit} className="mt-7 space-y-4">
          <div>
            <label className="editorial-label" htmlFor="reg-name">Full Name</label>
            <input
              id="reg-name"
              type="text"
              required
              minLength={2}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="editorial-input"
            />
          </div>
          <div>
            <label className="editorial-label" htmlFor="reg-email">Email Address</label>
            <input
              id="reg-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="editorial-input"
            />
          </div>
          <div>
            <label className="editorial-label" htmlFor="reg-password">Password</label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="editorial-input"
              placeholder="Min 8 chars, include letters & numbers"
            />
          </div>

          {error && (
            <p className="border-l-2 border-burgundy bg-burgundy/10 px-3 py-2 font-mono text-xs text-burgundy">
              {error}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-primary w-full py-3">
            {busy ? 'Creating...' : 'Create Account'}
          </button>
        </form>

        <p className="mt-6 border-t border-ivory-line pt-5 text-center font-sans text-xs text-ink-muted">
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-burgundy hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const data = await api.post('/auth/forgot-password', { email });
      setMessage(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="editorial-container flex justify-center py-20">
      <div className="w-full max-w-md border border-ink bg-ivory-soft p-8 sm:p-10">
        <p className="mono-eyebrow text-burgundy">// Account Recovery</p>
        <h1 className="mt-2 font-serif text-3xl font-black text-ink">Forgot Password</h1>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="editorial-label">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="editorial-input"
            />
          </div>
          {message && <p className="font-mono text-xs text-ink-soft">{message}</p>}
          {error && <p className="font-mono text-xs text-burgundy">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full py-3">
            {busy ? 'Sending...' : 'Request Reset Link'}
          </button>
        </form>
        <Link to="/login" className="mt-5 block text-center font-mono text-xs text-burgundy hover:underline">
          Return to Sign In
        </Link>
      </div>
    </div>
  );
}

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const data = await api.post('/auth/reset-password', { token, password });
      setMessage(data.message);
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="editorial-container flex justify-center py-20">
      <div className="w-full max-w-md border border-ink bg-ivory-soft p-8 sm:p-10">
        <p className="mono-eyebrow text-burgundy">// Account Recovery</p>
        <h1 className="mt-2 font-serif text-3xl font-black text-ink">Reset Password</h1>
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label className="editorial-label">Reset Token</label>
            <input
              type="text"
              required
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className="editorial-input font-mono text-xs"
            />
          </div>
          <div>
            <label className="editorial-label">New Password</label>
            <input
              type="password"
              required
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="editorial-input"
            />
          </div>
          {message && <p className="font-mono text-xs text-ink-soft">{message}</p>}
          {error && <p className="font-mono text-xs text-burgundy">{error}</p>}
          <button type="submit" disabled={busy} className="btn-primary w-full py-3">
            {busy ? 'Resetting...' : 'Update Password'}
          </button>
        </form>
      </div>
    </div>
  );
}
