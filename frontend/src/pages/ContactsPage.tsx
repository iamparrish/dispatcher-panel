import { useEffect, useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { PhoneCall, Mail, Copy, Check, Search, ShieldAlert, ExternalLink, WifiOff, Clock } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { formatOfflineTimestamp, readOfflineSnapshot, saveOfflineSnapshot } from '../lib/offlineCache';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../components/StateViews';
import { ReportWrongInfoButton } from '../components/ReportWrongInfoModal';

const CATEGORIES = [
  { id: '', label: 'All Categories' },
  { id: 'UNIFIED', label: '112 Unified' },
  { id: 'POLICE', label: 'Police' },
  { id: 'FIRE', label: 'Fire & Rescue' },
  { id: 'AMBULANCE', label: 'Ambulance' },
  { id: 'HIGHWAY', label: 'Highway (1033 / NHAI)' },
  { id: 'BLOOD_BANK', label: 'Blood Banks' },
  { id: 'TRAUMA', label: 'Trauma / Burn' },
  { id: 'POISON', label: 'Poison Help' },
  { id: 'DISASTER', label: 'Disaster / Rail' },
  { id: 'WOMEN', label: 'Women Helpline' },
  { id: 'CHILD', label: 'Childline' },
  { id: 'HEALTH', label: 'Health / Mental Health' },
  { id: 'TOURIST', label: 'Tourist' },
];

export function ContactsPage() {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [area, setArea] = useState('');
  const [includeSample, setIncludeSample] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [cachedSnapshot, setCachedSnapshot] = useState(() => readOfflineSnapshot<any[]>('contacts'));

  const contactsQuery = useQuery({
    queryKey: ['contacts-directory', search, category, area, includeSample],
    queryFn: async () => {
      const p = new URLSearchParams({ includeSample: String(includeSample) });
      if (search.trim()) p.set('q', search.trim());
      if (category) p.set('category', category);
      if (area) p.set('area', area);
      const data = await apiFetch<{ count: number; items: any[] }>(`/api/contacts?${p.toString()}`);
      // Save unfiltered baseline or latest snapshot for offline use
      if (!search.trim() && !category && !area) {
        const snap = saveOfflineSnapshot('contacts', data.items);
        setCachedSnapshot(snap);
      }
      return data;
    },
  });

  useEffect(() => {
    if (contactsQuery.data?.items && !cachedSnapshot) {
      setCachedSnapshot(saveOfflineSnapshot('contacts', contactsQuery.data.items));
    }
  }, [contactsQuery.data?.items, cachedSnapshot]);

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const usingOfflineFallback = Boolean((contactsQuery.isError || !navigator.onLine) && cachedSnapshot);
  const items = useMemo(() => {
    if (contactsQuery.data?.items) return contactsQuery.data.items;
    if (usingOfflineFallback && cachedSnapshot) {
      return cachedSnapshot.items.filter((c: any) => {
        if (!includeSample && c.isSample) return false;
        if (category && c.category !== category) return false;
        if (area && !`${c.areaCovered} ${c.city || ''}`.toLowerCase().includes(area.toLowerCase())) return false;
        if (search.trim()) {
          const hay = `${c.organisation} ${c.phonePrimary} ${c.areaCovered} ${c.note || ''}`.toLowerCase();
          if (!hay.includes(search.trim().toLowerCase())) return false;
        }
        return true;
      });
    }
    return [];
  }, [contactsQuery.data?.items, usingOfflineFallback, cachedSnapshot, includeSample, category, area, search]);

  const pinned112 = items.find((c: any) => c.phonePrimary === '112');
  const otherContacts = items.filter((c: any) => c.phonePrimary !== '112');

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Emergency Contacts Directory (India)</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Always available without login. Pan-India helplines &amp; regional Raipur-Bhilai-Durg desks.
          </p>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)]">
          <Clock className="w-3.5 h-3.5 text-[#0F7C86]" aria-hidden="true" />
          <span>Offline copy last updated: {formatOfflineTimestamp(cachedSnapshot?.updatedAt)}</span>
        </div>
      </div>

      {usingOfflineFallback && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-amber-950 dark:text-amber-100 text-sm flex items-center gap-2 font-semibold"
        >
          <WifiOff className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
          <span>
            Offline mode — Showing cached emergency contacts saved on{' '}
            {formatOfflineTimestamp(cachedSnapshot?.updatedAt)}.
          </span>
        </div>
      )}

      {/* Pinned 112 Card */}
      <section
        aria-label="National Unified Emergency 112"
        className="p-5 sm:p-6 rounded-2xl bg-[#13253F] text-white border-2 border-[#D93F45] shadow-lg space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-red-200">
              <ShieldAlert className="w-4 h-4" aria-hidden="true" />
              <span>Pinned Pan-India Primary Emergency Number</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-extrabold">
              112 — Unified Emergency (Police, Fire, Medical)
            </h2>
            <p className="text-sm text-slate-200 max-w-2xl">
              {pinned112?.note ||
                'Pan-India unified emergency number. Supreme Court May 2026 directive merges separate numbers (100, 101, 102, 108, 1033, 1091) into 112. Older numbers below may redirect or vary by state.'}
            </p>
          </div>
          <div className="flex flex-col sm:flex-row gap-2 shrink-0">
            <a
              href="tel:112"
              className="btn-touch inline-flex items-center justify-center gap-2 px-7 py-4 rounded-2xl bg-[#D93F45] hover:bg-[#c32f35] text-white text-xl font-extrabold"
            >
              <PhoneCall className="w-6 h-6" aria-hidden="true" />
              <span>Call 112</span>
            </a>
            <button
              type="button"
              onClick={() => handleCopy('pinned-112', '112')}
              className="btn-touch inline-flex items-center justify-center gap-1.5 px-4 py-3 rounded-2xl bg-white/10 hover:bg-white/20 text-white font-bold cursor-pointer"
            >
              {copiedId === 'pinned-112' ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
              <span>{copiedId === 'pinned-112' ? 'Copied' : 'Copy'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* Search & Filters */}
      <div className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm grid sm:grid-cols-3 gap-3">
        <div className="relative flex items-center">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search organisation, number, or note..."
            aria-label="Search emergency contacts"
            className="w-full min-h-[48px] pl-10 pr-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          aria-label="Filter by service category"
          className="min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
        >
          {CATEGORIES.map((c) => (
            <option key={c.id} value={c.id}>
              {c.label}
            </option>
          ))}
        </select>
        <select
          value={area}
          onChange={(e) => setArea(e.target.value)}
          aria-label="Filter by area"
          className="min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
        >
          <option value="">All Areas (National & Local)</option>
          <option value="Pan-India">Pan-India National</option>
          <option value="Raipur">Raipur</option>
          <option value="Bhilai">Bhilai</option>
          <option value="Durg">Durg</option>
          <option value="NH-53">NH-53 / Highway</option>
        </select>
        <label className="sm:col-span-3 inline-flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] cursor-pointer">
          <input
            type="checkbox"
            checked={includeSample}
            onChange={(e) => setIncludeSample(e.target.checked)}
            className="w-4 h-4 accent-[#0F7C86]"
          />
          <span>Include local demo placeholder desks (Raipur-Bhilai-Durg prototype)</span>
        </label>
      </div>

      {contactsQuery.isLoading && !cachedSnapshot && <LoadingState message="Loading emergency contacts..." />}
      {contactsQuery.isError && !cachedSnapshot && (
        <ErrorState message={contactsQuery.error.message} onRetry={() => contactsQuery.refetch()} />
      )}
      {(contactsQuery.data || usingOfflineFallback) && items.length === 0 && (
        <EmptyState
          action={
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setCategory('');
                setArea('');
              }}
              className="btn-touch px-4 py-2 rounded-xl bg-[#0F7C86] text-white font-bold cursor-pointer"
            >
              Reset Filters
            </button>
          }
        />
      )}

      {otherContacts.length > 0 && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {otherContacts.map((c, idx) => (
            <article
              key={c.id}
              className={`animate-fade-up stagger-${Math.min(idx + 1, 6)} card-elevated card-interactive p-5 rounded-2xl flex flex-col justify-between gap-3`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase text-[#0F7C86] dark:text-teal-300">
                    {c.category.replace('_', ' ')} • {c.isSample ? 'SAMPLE' : 'NATIONAL HELPLINE'}
                  </span>
                  <StatusBadge
                    tone={
                      c.sourceTrust?.isAuthorised
                        ? 'verified'
                        : c.verificationStatus === 'VERIFIED'
                          ? 'verified'
                          : 'warning'
                    }
                    label={
                      c.sourceTrust?.isAuthorised
                        ? `Authorised (${c.sourceTrust.domain})`
                        : c.verificationStatus === 'NEEDS_RECHECK'
                          ? 'Verify for state'
                          : c.verificationStatus.replace('_', ' ')
                    }
                  />
                </div>

                <h3 className="font-bold text-lg leading-snug">{c.organisation}</h3>
                <div className="text-2xl font-extrabold text-[var(--text-primary)]">
                  {c.phonePrimary}
                  {c.phoneAlt ? (
                    <span className="text-sm font-semibold text-[var(--text-secondary)] ml-2">
                      (Alt: {c.phoneAlt})
                    </span>
                  ) : null}
                </div>
                <div className="text-xs text-[var(--text-secondary)]">
                  <strong>Area:</strong> {c.areaCovered} • <strong>Hours:</strong> {c.hours}
                </div>
                {c.note && <p className="text-sm text-[var(--text-secondary)]">{c.note}</p>}
                {c.sourceUrl && !c.isSample && (
                  <a
                    href={c.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F7C86] dark:text-[#38BDF8] underline"
                  >
                    <span>Official Source</span>
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                )}
              </div>

              <div className="space-y-2 pt-2 border-t border-[var(--border-subtle)]">
                <div className="flex flex-wrap gap-2">
                  {c.isSample ? (
                    <button
                      type="button"
                      disabled
                      title="Calling disabled for SAMPLE placeholder records"
                      className="btn-touch flex-1 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-bold cursor-not-allowed px-3"
                    >
                      Call Disabled (SAMPLE)
                    </button>
                  ) : (
                    <a
                      href={`tel:${c.phonePrimary}`}
                      className="btn-touch flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold text-sm px-3"
                    >
                      <PhoneCall className="w-4 h-4" aria-hidden="true" />
                      <span>Call {c.phonePrimary}</span>
                    </a>
                  )}

                  {c.email && !c.isSample ? (
                    <a
                      href={`mailto:${c.email}`}
                      className="btn-touch inline-flex items-center justify-center gap-1 px-3 rounded-xl border border-[var(--border-subtle)] font-semibold text-sm"
                    >
                      <Mail className="w-4 h-4" aria-hidden="true" />
                      <span>Email</span>
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title={c.isSample ? 'Email disabled on SAMPLE records' : 'No email published'}
                      className="btn-touch px-3 rounded-xl border border-[var(--border-subtle)] text-slate-400 text-xs cursor-not-allowed"
                    >
                      <Mail className="w-4 h-4" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => handleCopy(c.id, c.phonePrimary)}
                    aria-label={`Copy ${c.phonePrimary}`}
                    className="btn-touch inline-flex items-center gap-1 px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] text-sm font-semibold cursor-pointer"
                  >
                    {copiedId === c.id ? (
                      <>
                        <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" aria-hidden="true" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                </div>

                <ReportWrongInfoButton
                  entityType="CONTACT"
                  entityId={c.id}
                  entityName={c.organisation}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
