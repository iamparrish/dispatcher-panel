import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PhoneCall, AlertCircle, Building2, Ambulance, Phone, Pill } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../components/StateViews';

type TabKind = 'hospitals' | 'ambulances' | 'contacts' | 'medicines';

const CITY_ANCHORS: Record<string, { lat: number; lng: number }> = {
  All: { lat: 21.225, lng: 81.48 },
  Raipur: { lat: 21.2514, lng: 81.6296 },
  Bhilai: { lat: 21.1938, lng: 81.3509 },
  Durg: { lat: 21.1904, lng: 81.2849 },
};

export function DirectoryPreviewPage({ defaultTab = 'hospitals' }: { defaultTab?: TabKind }) {
  const [tab, setTab] = useState<TabKind>(defaultTab);
  const [city, setCity] = useState<string>('All');
  const [queryText, setQueryText] = useState<string>('');

  const anchor = CITY_ANCHORS[city] ?? CITY_ANCHORS.All;

  const hospitalsQuery = useQuery({
    queryKey: ['dir-hospitals', city, queryText],
    enabled: tab === 'hospitals',
    queryFn: () => {
      const params = new URLSearchParams({
        lat: String(anchor.lat),
        lng: String(anchor.lng),
        sort: 'rank',
      });
      if (city !== 'All') params.set('city', city);
      if (queryText.trim()) params.set('q', queryText.trim());
      return apiFetch<{ count: number; items: any[] }>(`/api/hospitals?${params}`);
    },
  });

  const ambulancesQuery = useQuery({
    queryKey: ['dir-ambulances', city, queryText],
    enabled: tab === 'ambulances',
    queryFn: () => {
      const params = new URLSearchParams({
        lat: String(anchor.lat),
        lng: String(anchor.lng),
        includeOffline: 'true',
      });
      if (city !== 'All') params.set('city', city);
      if (queryText.trim()) params.set('q', queryText.trim());
      return apiFetch<{ count: number; items: any[] }>(`/api/ambulances?${params}`);
    },
  });

  const contactsQuery = useQuery({
    queryKey: ['dir-contacts', city, queryText],
    enabled: tab === 'contacts',
    queryFn: () => {
      const params = new URLSearchParams();
      if (city !== 'All') params.set('area', city);
      if (queryText.trim()) params.set('q', queryText.trim());
      return apiFetch<{ count: number; items: any[] }>(`/api/contacts?${params}`);
    },
  });

  const medicinesQuery = useQuery({
    queryKey: ['dir-medicines', queryText],
    enabled: tab === 'medicines',
    queryFn: () => {
      const params = new URLSearchParams();
      if (queryText.trim()) params.set('query', queryText.trim());
      return apiFetch<{ count: number; disclaimer: string; items: any[] }>(`/api/medicines?${params}`);
    },
  });

  const activeQuery =
    tab === 'hospitals'
      ? hospitalsQuery
      : tab === 'ambulances'
        ? ambulancesQuery
        : tab === 'contacts'
          ? contactsQuery
          : medicinesQuery;

  return (
    <div className="space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Verified Database Explorer</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Live PostgreSQL records for Raipur, Bhilai, Durg & national helplines. Straight-line Haversine distance only.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {(
            [
              { id: 'hospitals', label: 'Hospitals', Icon: Building2 },
              { id: 'ambulances', label: 'Ambulances', Icon: Ambulance },
              { id: 'contacts', label: 'Contacts', Icon: Phone },
              { id: 'medicines', label: 'Medicines', Icon: Pill },
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`btn-touch inline-flex items-center gap-2 px-4 py-2 rounded-xl font-semibold cursor-pointer border ${
                tab === id
                  ? 'bg-[#0F7C86] text-white border-[#0F7C86]'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)] text-[var(--text-primary)]'
              }`}
            >
              <Icon className="w-4 h-4" aria-hidden="true" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] flex flex-col sm:flex-row gap-3">
        <input
          type="search"
          value={queryText}
          onChange={(e) => setQueryText(e.target.value)}
          placeholder="Search name, city, area, supply or caution..."
          aria-label="Search directory"
          className="flex-1 min-h-[48px] px-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
        />
        {tab !== 'medicines' && (
          <select
            value={city}
            onChange={(e) => setCity(e.target.value)}
            aria-label="Filter by city"
            className="min-h-[48px] px-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] font-medium"
          >
            <option value="All">All Cities (Raipur-Bhilai-Durg)</option>
            <option value="Raipur">Raipur</option>
            <option value="Bhilai">Bhilai</option>
            <option value="Durg">Durg</option>
            <option value="Kumhari">Kumhari</option>
          </select>
        )}
      </div>

      {tab === 'medicines' && (
        <div className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 flex items-start gap-2.5">
          <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-sm font-medium">
            <strong>Safety Notice:</strong> In a serious injury, call <strong>112</strong> first. This
            knowledge base provides general educational information only, gives no doses, and entries
            remain marked <strong>Awaiting doctor or pharmacist review</strong> until approved.
          </div>
        </div>
      )}

      {activeQuery.isLoading && <LoadingState />}
      {activeQuery.isError && (
        <ErrorState
          message={activeQuery.error.message}
          onRetry={() => activeQuery.refetch()}
        />
      )}

      {activeQuery.data && activeQuery.data.items.length === 0 && (
        <EmptyState
          action={
            <button
              type="button"
              onClick={() => {
                setQueryText('');
                setCity('All');
              }}
              className="btn-touch px-4 py-2 rounded-xl bg-[#0F7C86] text-white font-semibold cursor-pointer"
            >
              Reset filters
            </button>
          }
        />
      )}

      {activeQuery.data && activeQuery.data.items.length > 0 && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {tab === 'hospitals' &&
            activeQuery.data.items.map((h) => (
              <article
                key={h.id}
                className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                    SAMPLE
                  </span>
                  <StatusBadge
                    tone={h.verificationStatus === 'VERIFIED' ? 'verified' : 'warning'}
                    label={h.verificationStatus.replace('_', ' ')}
                  />
                </div>
                <h2 className="font-bold text-lg">{h.name}</h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  {h.city} • {h.traumaLevel.replace('_', ' ')} •{' '}
                  {h.distanceKm !== null ? `${h.distanceKm.toFixed(1)} km straight-line` : ''}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">{h.ranking.reason}</p>
                <button
                  type="button"
                  disabled
                  title="Calling disabled for SAMPLE placeholder records"
                  className="btn-touch w-full rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold text-sm cursor-not-allowed px-3"
                >
                  Call Disabled ({h.phoneMain} — SAMPLE)
                </button>
              </article>
            ))}

          {tab === 'ambulances' &&
            activeQuery.data.items.map((a) => (
              <article
                key={a.id}
                className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                    SAMPLE • {a.category}
                  </span>
                  <StatusBadge
                    tone={
                      a.availability === 'AVAILABLE'
                        ? a.ranking.isStale
                          ? 'warning'
                          : 'verified'
                        : a.availability === 'BUSY'
                          ? 'warning'
                          : 'critical'
                    }
                    label={a.ranking.isStale ? 'STALE STATUS' : a.availability}
                    icon={a.availability === 'OFFLINE' ? 'offline' : undefined}
                  />
                </div>
                <h2 className="font-bold text-lg">{a.name}</h2>
                <p className="text-sm text-[var(--text-secondary)]">{a.areaCovered}</p>
                <p className="text-xs text-[var(--text-secondary)]">{a.ranking.reason}</p>
                <button
                  type="button"
                  disabled
                  className="btn-touch w-full rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold text-sm cursor-not-allowed px-3"
                >
                  Call Disabled ({a.phoneControl} — SAMPLE)
                </button>
              </article>
            ))}

          {tab === 'contacts' &&
            activeQuery.data.items.map((c) => (
              <article
                key={c.id}
                className={`p-5 rounded-2xl border shadow-sm space-y-2.5 ${
                  c.phonePrimary === '112'
                    ? 'bg-red-50 dark:bg-red-950/40 border-[#D93F45]'
                    : 'bg-[var(--bg-card)] border-[var(--border-subtle)]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold uppercase tracking-wide text-[#0F7C86] dark:text-teal-300">
                    {c.category} {c.isSample ? '• SAMPLE' : '• NATIONAL'}
                  </span>
                  <StatusBadge
                    tone={c.verificationStatus === 'VERIFIED' ? 'verified' : 'warning'}
                    label={c.verificationStatus.replace('_', ' ')}
                  />
                </div>
                <h2 className="font-bold text-lg">{c.organisation}</h2>
                <div className="text-2xl font-extrabold tracking-tight">{c.phonePrimary}</div>
                <p className="text-sm text-[var(--text-secondary)]">{c.note || c.areaCovered}</p>
                {c.isSample ? (
                  <button
                    type="button"
                    disabled
                    className="btn-touch w-full rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-semibold text-sm cursor-not-allowed px-3"
                  >
                    Calling Disabled (SAMPLE placeholder)
                  </button>
                ) : (
                  <a
                    href={`tel:${c.phonePrimary}`}
                    className={`btn-touch w-full inline-flex items-center justify-center gap-2 rounded-xl font-bold text-white ${
                      c.phonePrimary === '112'
                        ? 'bg-[#D93F45] hover:bg-[#c32f35]'
                        : 'bg-[#0F7C86] hover:bg-[#0c666f]'
                    }`}
                  >
                    <PhoneCall className="w-4 h-4" aria-hidden="true" />
                    <span>Call {c.phonePrimary}</span>
                  </a>
                )}
              </article>
            ))}

          {tab === 'medicines' &&
            activeQuery.data.items.map((m) => (
              <article
                key={m.id}
                className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase px-2 py-0.5 rounded bg-teal-50 text-teal-900 dark:bg-teal-950 dark:text-teal-200">
                    {m.category.replace('_', ' ')}
                  </span>
                  <StatusBadge
                    tone={m.reviewStatus === 'APPROVED' ? 'verified' : 'warning'}
                    label={
                      m.reviewStatus === 'APPROVED'
                        ? 'Reviewed'
                        : 'Awaiting doctor or pharmacist review'
                    }
                  />
                </div>
                <h2 className="font-bold text-lg">{m.name}</h2>
                <p className="text-sm text-[var(--text-secondary)]">{m.purpose}</p>
                <div className="text-xs p-2.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                  <strong>Cautions:</strong> {m.cautions}
                </div>
              </article>
            ))}
        </div>
      )}
    </div>
  );
}
