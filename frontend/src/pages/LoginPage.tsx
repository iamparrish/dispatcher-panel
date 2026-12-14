import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ShieldCheck, LogIn, AlertTriangle } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { SuccessBanner } from '../components/StateViews';

const DEMO_ACCOUNTS = [
  {
    role: 'Dispatcher',
    email: 'dispatcher@dispatcher-demo.invalid',
    pass: 'DispatchDemo@2026',
  },
  {
    role: 'Hospital Staff',
    email: 'hospital@dispatcher-demo.invalid',
    pass: 'HospitalDemo@2026',
  },
  {
    role: 'Ambulance Provider',
    email: 'ambulance@dispatcher-demo.invalid',
    pass: 'AmbulanceDemo@2026',
  },
];

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const signedIn = await login(email, password);
      if (signedIn.role === 'DISPATCHER' || signedIn.role === 'ADMIN') navigate('/dispatcher');
      else navigate('/provider');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto space-y-6">
      <div className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#13253F] text-white flex items-center justify-center">
            <ShieldCheck className="w-6 h-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold">Staff & Provider Sign In</h1>
            <p className="text-sm text-[var(--text-secondary)]">
              Public emergency search never requires login.
            </p>
          </div>
        </div>

        {user && (
          <SuccessBanner
            message={`Signed in as ${user.name} (${user.role}).`}
          />
        )}

        {error && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 text-red-900 dark:text-red-100 flex items-center gap-2 text-sm font-medium"
          >
            <AlertTriangle className="w-4 h-4 text-[#D93F45] shrink-0" aria-hidden="true" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-sm font-semibold mb-1.5">
              Email address
            </label>
            <input
              id="login-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
              placeholder="dispatcher@dispatcher-demo.invalid"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-sm font-semibold mb-1.5">
              Password
            </label>
            <input
              id="login-password"
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
              placeholder="Enter password"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-touch w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold cursor-pointer disabled:opacity-60"
          >
            <LogIn className="w-5 h-5" aria-hidden="true" />
            <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
          </button>
        </form>

        <div className="border-t border-[var(--border-subtle)] pt-4 space-y-2">
          <div className="text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
            Demo Credentials (Prototype Testing Only)
          </div>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                onClick={() => {
                  setEmail(acc.email);
                  setPassword(acc.pass);
                }}
                className="btn-touch text-left px-3 py-2 rounded-xl bg-[var(--bg-page)] hover:border-[#0F7C86] border border-[var(--border-subtle)] text-xs cursor-pointer"
              >
                <div className="font-bold">{acc.role}</div>
                <div className="text-[var(--text-secondary)] truncate">{acc.email}</div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
