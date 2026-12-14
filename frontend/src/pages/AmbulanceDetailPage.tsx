import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Ambulance, Clock, ShieldCheck, Navigation, PhoneCall } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingState, ErrorState } from '../components/StateViews';
import { EmergencyMap } from '../components/EmergencyMap';
import { ReportWrongInfoButton } from '../components/ReportWrongInfoModal';

export function AmbulanceDetailPage() {
  const { id } = useParams<{ id: string }>();

  const query = useQuery({
    queryKey: ['ambulance-detail', id],
    enabled: Boolean(id),
    queryFn: () => apiFetch<{ item: any }>(`/api/ambulances/${id}`),
  });

  if (query.isLoading) return <LoadingState message="Loading ambulance service card..." />;
  if (query.isError) {
    return <ErrorState message={query.error.message} onRetry={() => query.refetch()} />;
  }

  const a = query.data?.item;
  if (!a) return <ErrorState message="Ambulance service not found." />;

  const ageMins = Math.round((Date.now() - new Date(a.availabilityUpdatedAt).getTime()) / 60000);
  const isStale = a.availability === 'AVAILABLE' && ageMins > 120;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/search?tab=ambulances"
          className="btn-touch inline-flex items-center gap-2 px-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] font-semibold"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Ambulances</span>
        </Link>

        <ReportWrongInfoButton entityType="AMBULANCE" entityId={a.id} entityName={a.name} />
      </div>

      <section className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {a.isSample && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 text-xs font-extrabold">
                SAMPLE PROTOTYPE SERVICE
              </span>
            )}
            <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs font-bold">
              {a.providerType.replace('_', ' ')} • {a.category}
            </span>
          </div>
          <StatusBadge
            tone={
              a.availability === 'AVAILABLE'
                ? isStale
                  ? 'warning'
                  : 'verified'
                : a.availability === 'BUSY'
                  ? 'warning'
                  : 'critical'
            }
            label={isStale ? 'AVAILABLE (STATUS MAY BE STALE)' : a.availability}
            icon={a.availability === 'OFFLINE' ? 'offline' : undefined}
          />
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold flex items-center gap-2.5">
          <Ambulance className="w-7 h-7 text-[#0F7C86] shrink-0" aria-hidden="true" />
          <span>{a.name}</span>
        </h1>
        <p className="text-[var(--text-secondary)]">
          <strong>Base Station:</strong> {a.baseAddress}
        </p>

        {a.availabilityNote && (
          <div className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm">
            <strong>Status Note:</strong> {a.availabilityNote} (Updated{' '}
            {new Date(a.availabilityUpdatedAt).toLocaleString('en-IN')})
          </div>
        )}
      </section>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          <section className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-3">
            <h2 className="text-lg font-extrabold">Service Details & Contacts</h2>
            <div className="grid sm:grid-cols-2 gap-3 text-sm">
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-secondary)]">Control Room Phone</div>
                <div className="font-bold mt-0.5">{a.phoneControl}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-secondary)]">Driver / Duty Phone</div>
                <div className="font-bold mt-0.5">{a.phoneDriver || 'Not listed'}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-secondary)]">Charges</div>
                <div className="font-bold mt-0.5">{a.charges}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-secondary)]">Working Hours</div>
                <div className="font-bold mt-0.5 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#0F7C86]" aria-hidden="true" />
                  <span>{a.workingHours}</span>
                </div>
              </div>
            </div>

            {a.isSample ? (
              <button
                type="button"
                disabled
                className="btn-touch w-full rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 font-bold cursor-not-allowed"
              >
                Calling Disabled (SAMPLE placeholder — Dial 112 or 108 in real emergency)
              </button>
            ) : (
              <a
                href={`tel:${a.phoneControl}`}
                className="btn-touch w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F7C86] text-white font-bold"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>Call {a.phoneControl}</span>
              </a>
            )}

            <div className="pt-2 space-y-2 text-sm">
              <div>
                <strong>Area Covered:</strong> {a.areaCovered}
              </div>
              <div>
                <strong>Equipment On Board:</strong>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {a.equipment.map((eq: string) => (
                    <span
                      key={eq}
                      className="px-3 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-xs font-semibold"
                    >
                      {eq}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          <section className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-2 text-sm">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0F7C86]" aria-hidden="true" />
              <span>Verification & Source</span>
            </h2>
            <div>
              <strong>Status:</strong> {a.verificationStatus.replace('_', ' ')}
            </div>
            <div>
              <strong>Verified On:</strong>{' '}
              {a.verifiedOn ? new Date(a.verifiedOn).toLocaleDateString('en-IN') : 'Unverified'}
            </div>
            <div>
              <strong>Source:</strong> {a.source}
            </div>
          </section>
        </div>

        <div className="lg:col-span-5 space-y-3">
          <EmergencyMap
            center={[a.baseLat, a.baseLng]}
            zoom={13}
            heightClass="h-[340px]"
            markers={[
              {
                id: a.id,
                title: a.name,
                subtitle: a.baseAddress,
                lat: a.baseLat,
                lng: a.baseLng,
                kind: 'ambulance',
              },
            ]}
          />
          <a
            href={`https://www.openstreetmap.org/directions?to=${a.baseLat}%2C${a.baseLng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-touch w-full inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] font-bold text-sm"
          >
            <Navigation className="w-4 h-4 text-[#0F7C86]" aria-hidden="true" />
            <span>Open Base Station in OpenStreetMap</span>
          </a>
        </div>
      </div>
    </div>
  );
}
