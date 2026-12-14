import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useParams } from 'react-router-dom';
import { Lock, Search, PhoneCall } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingState, ErrorState } from '../components/StateViews';

const STATUS_LABELS: Record<string, { label: string; tone: 'critical' | 'warning' | 'info' | 'verified' }> = {
  NEW: { label: 'New (In Dispatcher Queue)', tone: 'critical' },
  AMBULANCE_CONTACTED: { label: 'Ambulance Contacted', tone: 'warning' },
  ON_THE_WAY: { label: 'On the Way', tone: 'info' },
  CLOSED: { label: 'Closed / Handover Done', tone: 'verified' },
};

export function TrackRequestPage() {
  const { code } = useParams<{ code?: string }>();
  const navigate = useNavigate();
  const [inputCode, setInputCode] = useState(code || '');

  const query = useQuery({
    queryKey: ['track-request', code],
    enabled: Boolean(code && code.length >= 8),
    queryFn: () =>
      apiFetch<{
        status: string;
        severity: string;
        createdAt: string;
        updatedAt: string;
        closedAt: string | null;
        privacyNotice: string;
      }>(`/api/cases/track/${encodeURIComponent(code!)}`),
    refetchInterval: 15_000,
  });

  const handleLookup = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = inputCode.trim().toUpperCase();
    if (cleaned) {
      navigate(`/track/${cleaned}`);
    }
  };

  const statusMeta = query.data ? STATUS_LABELS[query.data.status] ?? { label: query.data.status, tone: 'info' as const } : null;

  return (
    <div className="max-w-xl mx-auto space-y-6">
      <div className="p-5 rounded-2xl bg-[#13253F] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-extrabold">Demo Request Status Tracker</h1>
          <p className="text-sm text-slate-200">
            Prototype tracker only. Call 112 in any real emergency.
          </p>
        </div>
        <a
          href="tel:112"
          className="btn-touch inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#D93F45] text-white font-extrabold shrink-0"
        >
          <PhoneCall className="w-4 h-4" aria-hidden="true" />
          <span>112</span>
        </a>
      </div>

      <form
        onSubmit={handleLookup}
        className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] flex gap-2"
      >
        <input
          type="text"
          value={inputCode}
          onChange={(e) => setInputCode(e.target.value)}
          placeholder="Enter your 16-character tracking code..."
          aria-label="Tracking code"
          className="flex-1 min-h-[48px] px-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] font-mono uppercase"
        />
        <button
          type="submit"
          className="btn-touch inline-flex items-center gap-1.5 px-5 rounded-xl bg-[#0F7C86] text-white font-bold cursor-pointer"
        >
          <Search className="w-4 h-4" aria-hidden="true" />
          <span>Track</span>
        </button>
      </form>

      {code && query.isLoading && <LoadingState message="Checking request status..." />}
      {code && query.isError && (
        <ErrorState message={query.error.message} onRetry={() => query.refetch()} />
      )}

      {query.data && statusMeta && (
        <section className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <span className="font-mono font-bold text-sm text-[var(--text-secondary)]">
              Code: {code}
            </span>
            <StatusBadge tone={statusMeta.tone} label={statusMeta.label} />
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
              <div className="text-xs text-[var(--text-secondary)]">Submitted</div>
              <div className="font-bold mt-0.5">
                {new Date(query.data.createdAt).toLocaleString('en-IN')}
              </div>
            </div>
            <div className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
              <div className="text-xs text-[var(--text-secondary)]">Last Updated</div>
              <div className="font-bold mt-0.5">
                {new Date(query.data.updatedAt).toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-200 dark:border-teal-800 text-xs flex items-center gap-2">
            <Lock className="w-4 h-4 text-[#0F7C86] shrink-0" aria-hidden="true" />
            <span>{query.data.privacyNotice}</span>
          </div>
        </section>
      )}
    </div>
  );
}
