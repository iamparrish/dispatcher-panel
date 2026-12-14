import React, { useState } from 'react';
import { ShieldCheck, LogIn, AlertTriangle } from 'lucide-react';
import { useAuth, UserRole } from '../context/AuthContext';

const ROLE_DEFAULTS: Record<string, { label: string; email: string; pass: string }> = {
  DISPATCHER: {
    label: 'Dispatcher Control Room (Demo)',
    email: 'dispatcher@dispatcher-demo.invalid',
    pass: 'DispatchDemo@2026',
  },
  HOSPITAL: {
    label: 'Hospital Staff Portal (Demo)',
    email: 'hospital@dispatcher-demo.invalid',
    pass: 'HospitalDemo@2026',
  },
  AMBULANCE: {
    label: 'Ambulance Operator Portal (Demo)',
    email: 'ambulance@dispatcher-demo.invalid',
    pass: 'AmbulanceDemo@2026',
  },
  ADMIN: {
    label: 'Admin Verification Center (Demo)',
    email: 'admin@dispatcher-demo.invalid',
    pass: 'AdminDemo@2026',
  },
};

export function RoleSignInBox({
  title,
  subtitle,
  allowedRoles,
}: {
  title: string;
  subtitle: string;
  allowedRoles: UserRole[];
}) {
  const { user, login, logout } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      await login(email, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-xl mx-auto my-6 p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-md space-y-5">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 rounded-xl bg-[#13253F] text-white flex items-center justify-center shrink-0">
          <ShieldCheck className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-2xl font-extrabold">{title}</h1>
          <p className="text-sm text-[var(--text-secondary)]">{subtitle}</p>
        </div>
      </div>

      {user && !allowedRoles.includes(user.role) && (
        <div
          role="alert"
          className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-amber-900 dark:text-amber-100 text-sm space-y-2"
        >
          <div>
            Signed in as <strong>{user.name}</strong> ({user.role}), which does not have access to this workspace ({allowedRoles.join(' / ')} required).
          </div>
          <button
            type="button"
            onClick={() => logout()}
            className="btn-touch px-4 py-2 rounded-lg bg-amber-700 text-white text-xs font-bold cursor-pointer"
          >
            Sign out &amp; switch account
          </button>
        </div>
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
          <label htmlFor="gate-email" className="block text-sm font-semibold mb-1.5">
            Email address
          </label>
          <input
            id="gate-email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
            placeholder="staff@dispatcher-demo.invalid"
          />
        </div>
        <div>
          <label htmlFor="gate-password" className="block text-sm font-semibold mb-1.5">
            Password
          </label>
          <input
            id="gate-password"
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

      <div className="pt-3 border-t border-[var(--border-subtle)] space-y-2">
        <div className="text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
          Quick Fill Demo Account
        </div>
        <div className="grid sm:grid-cols-2 gap-2">
          {allowedRoles.map((r) => {
            const demo = ROLE_DEFAULTS[r];
            if (!demo) return null;
            return (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setEmail(demo.email);
                  setPassword(demo.pass);
                }}
                className="btn-touch text-left px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] hover:border-[#0F7C86] text-xs cursor-pointer"
              >
                <div className="font-bold text-[#0F7C86] dark:text-[#38BDF8]">{demo.label}</div>
                <div className="text-[var(--text-secondary)] truncate">{demo.email}</div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
