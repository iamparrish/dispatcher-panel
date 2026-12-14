import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  PhoneCall,
  Mail,
  Globe,
  Navigation,
  Clock,
  ShieldCheck,
  Bed,
  Ambulance,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingState, ErrorState } from '../components/StateViews';
import { EmergencyMap } from '../components/EmergencyMap';
import { ReportWrongInfoButton } from '../components/ReportWrongInfoModal';

export function HospitalDetailPage() {
  const { id } = useParams<{ id: string }>();

  const query = useQuery({
    queryKey: ['hospital-detail', id],
    enabled: Boolean(id),
    queryFn: () => apiFetch<{ item: any }>(`/api/hospitals/${id}`),
  });

  if (query.isLoading) return <LoadingState message="Loading hospital capability card..." />;
  if (query.isError) {
    return <ErrorState message={query.error.message} onRetry={() => query.refetch()} />;
  }

  const h = query.data?.item;
  if (!h) return <ErrorState message="Hospital record not found." />;

  const renderCallRow = (label: string, num: string | null) => {
    if (!num) return null;
    if (h.isSample) {
      return (
        <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
          <div>
            <div className="text-xs font-semibold text-[var(--text-secondary)]">{label}</div>
            <div className="font-bold">{num}</div>
          </div>
          <button
            type="button"
            disabled
            title="Calling disabled for SAMPLE placeholder records. Dial 112 in an emergency."
            className="btn-touch px-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-400 text-xs font-bold cursor-not-allowed"
          >
            Disabled (SAMPLE)
          </button>
        </div>
      );
    }
    return (
      <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
        <div>
          <div className="text-xs font-semibold text-[var(--text-secondary)]">{label}</div>
          <div className="font-bold">{num}</div>
        </div>
        <a
          href={`tel:${num}`}
          className="btn-touch inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#0F7C86] text-white font-bold text-sm"
        >
          <PhoneCall className="w-4 h-4" aria-hidden="true" />
          <span>Call</span>
        </a>
      </div>
    );
  };

  const facilityItem = (label: string, available: boolean) => (
    <div className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm font-medium">
      {available ? (
        <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
      ) : (
        <XCircle className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
      )}
      <span>{label}</span>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/search"
          className="btn-touch inline-flex items-center gap-2 px-4 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] font-semibold"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back to Search</span>
        </Link>

        <ReportWrongInfoButton entityType="HOSPITAL" entityId={h.id} entityName={h.name} />
      </div>

      {/* Header Card */}
      <section className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            {h.isSample && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 text-xs font-extrabold">
                SAMPLE PROTOTYPE RECORD
              </span>
            )}
            <span className="px-2.5 py-1 rounded-lg bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs font-bold">
              {h.type.replace('_', ' ')} • {h.traumaLevel.replace('_', ' ')}
            </span>
          </div>
          <StatusBadge
            tone={h.verificationStatus === 'VERIFIED' ? 'verified' : 'warning'}
            label={h.verificationStatus.replace('_', ' ')}
          />
        </div>

        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">{h.name}</h1>
          <p className="text-[var(--text-secondary)] mt-1">
            {h.address} {h.landmark ? `(${h.landmark})` : ''}
          </p>
        </div>

        {h.isSample && (
          <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-sm text-amber-950 dark:text-amber-100">
            This is a seeded <strong>SAMPLE</strong> prototype hospital with non-dialable placeholder
            contacts. Calling and email buttons are disabled. In a real emergency, call{' '}
            <strong>112</strong>.
          </div>
        )}

        <div className="flex flex-wrap gap-3">
          <a
            href={`https://www.openstreetmap.org/directions?to=${h.lat}%2C${h.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-touch inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold"
          >
            <Navigation className="w-4 h-4" aria-hidden="true" />
            <span>Get Directions (OpenStreetMap)</span>
          </a>
          <a
            href={`https://www.google.com/maps/dir/?api=1&destination=${h.lat},${h.lng}`}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-touch inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] font-bold"
          >
            <Navigation className="w-4 h-4" aria-hidden="true" />
            <span>Google Maps Directions</span>
          </a>
        </div>
      </section>

      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-7 space-y-5">
          {/* Phone Numbers & Contact */}
          <section className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-3">
            <h2 className="text-lg font-extrabold">Contact Numbers & Official Links</h2>
            <div className="grid sm:grid-cols-2 gap-3">
              {renderCallRow('Main Desk', h.phoneMain)}
              {renderCallRow('Emergency / Casualty Desk', h.phoneEmergency)}
              {renderCallRow('Hospital Ambulance Desk', h.phoneAmbulance)}
              {renderCallRow('Blood Bank Desk', h.phoneBloodBank)}
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-1">
              <div className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-secondary)]">Email</div>
                  <div className="text-sm font-bold truncate">{h.email || 'Not available'}</div>
                </div>
                {h.isSample || !h.email ? (
                  <button
                    type="button"
                    disabled
                    className="btn-touch px-3 rounded-xl bg-slate-200 dark:bg-slate-800 text-slate-500 text-xs font-bold cursor-not-allowed"
                  >
                    {h.isSample ? 'Disabled (SAMPLE)' : 'N/A'}
                  </button>
                ) : (
                  <a
                    href={`mailto:${h.email}`}
                    className="btn-touch inline-flex items-center gap-1 px-3 rounded-xl bg-[#0F7C86] text-white text-xs font-bold"
                  >
                    <Mail className="w-4 h-4" aria-hidden="true" />
                    <span>Email</span>
                  </a>
                )}
              </div>

              <div className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[var(--text-secondary)]">Website</div>
                  {h.website && !h.isSample ? (
                    <a
                      href={h.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-sm font-bold text-[#0F7C86] dark:text-[#38BDF8] underline truncate block"
                    >
                      {h.website}
                    </a>
                  ) : (
                    <div className="text-sm font-bold truncate">{h.website || 'Not available'}</div>
                  )}
                </div>
                <Globe className="w-5 h-5 text-[var(--text-secondary)] shrink-0" aria-hidden="true" />
              </div>
            </div>
          </section>

          {/* Beds & Working Hours */}
          <section className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-3">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <Bed className="w-5 h-5 text-[#0F7C86]" aria-hidden="true" />
              <span>Free Beds & Operating Hours</span>
            </h2>
            <div className="grid sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-secondary)]">ICU Beds Free</div>
                <div className="text-2xl font-extrabold text-[#0F7C86] dark:text-[#38BDF8]">
                  {h.icuFree !== null ? h.icuFree : 'Not reported'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-secondary)]">Emergency / ER Beds Free</div>
                <div className="text-2xl font-extrabold text-[#0F7C86] dark:text-[#38BDF8]">
                  {h.erFree !== null ? h.erFree : 'Not reported'}
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-secondary)]">Casualty Hours</div>
                <div className="font-bold text-sm mt-1 flex items-center gap-1.5">
                  <Clock className="w-4 h-4 text-[#0F7C86]" aria-hidden="true" />
                  <span>{h.open24x7 ? 'Open 24x7' : h.opdTimings || 'Check hours'}</span>
                </div>
              </div>
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Beds last updated:{' '}
              {h.bedsUpdatedAt ? new Date(h.bedsUpdatedAt).toLocaleString('en-IN') : 'Not reported'}
            </p>
          </section>

          {/* Facilities & Specialists */}
          <section className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-4">
            <h2 className="text-lg font-extrabold">Facilities & Trauma Specialists</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {facilityItem('24x7 Casualty', h.open24x7)}
              {facilityItem('ICU', h.hasIcu)}
              {facilityItem('Ventilator', h.hasVentilator)}
              {facilityItem('Operation Theatre', h.hasOt)}
              {facilityItem('CT Scan', h.hasCt)}
              {facilityItem('Blood Bank on Site', h.hasBloodBank)}
            </div>

            <div>
              <h3 className="font-bold text-sm mb-2">Available Specialists</h3>
              {h.specialities.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">No specialists listed.</p>
              ) : (
                <div className="flex flex-wrap gap-2">
                  {h.specialities.map((s: any) => (
                    <span
                      key={s.id}
                      className="px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/60 border border-teal-200 dark:border-teal-800 text-sm font-semibold"
                    >
                      {s.speciality.replace('_', ' ')} ({s.available24x7 ? '24x7' : 'On call / OPD'})
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="grid sm:grid-cols-2 gap-3 pt-2 border-t border-[var(--border-subtle)] text-sm">
              <div>
                <strong>Accepted Schemes:</strong>{' '}
                {h.acceptedSchemes?.length > 0 ? h.acceptedSchemes.join(', ') : 'None listed'}
              </div>
              <div className="flex items-center gap-1.5">
                <Ambulance className="w-4 h-4 text-[#0F7C86]" aria-hidden="true" />
                <span>
                  <strong>Own Ambulance:</strong>{' '}
                  {h.hasOwnAmbulance ? `Yes (${h.ownAmbulanceNumber || 'On site'})` : 'No'}
                </span>
              </div>
            </div>
          </section>
        </div>

        {/* Map + Verification & Readiness */}
        <div className="lg:col-span-5 space-y-5">
          <EmergencyMap
            center={[h.lat, h.lng]}
            zoom={14}
            heightClass="h-[320px]"
            markers={[
              {
                id: h.id,
                title: h.name,
                subtitle: h.address,
                lat: h.lat,
                lng: h.lng,
                kind: 'hospital',
              },
            ]}
          />

          <section className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-3 text-sm">
            <h2 className="text-lg font-extrabold flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-[#0F7C86]" aria-hidden="true" />
              <span>Readiness & Data Verification</span>
            </h2>
            <div>
              <strong>Readiness Score:</strong> {Math.round(h.ranking.readinessScore * 100)}%
            </div>
            <p className="text-xs text-[var(--text-secondary)]">{h.ranking.reason}</p>
            <div className="pt-2 border-t border-[var(--border-subtle)] space-y-1.5">
              <div>
                <strong>Authorisation Check:</strong>{' '}
                <span
                  className={
                    h.sourceTrust?.isAuthorised
                      ? 'font-bold text-emerald-700 dark:text-emerald-300'
                      : 'font-bold text-amber-700 dark:text-amber-300'
                  }
                >
                  {h.sourceTrust?.label || 'Unverified'}
                </span>
              </div>
              {h.sourceTrust?.explanation && (
                <p className="text-xs text-[var(--text-secondary)]">{h.sourceTrust.explanation}</p>
              )}
              <div>
                <strong>Source:</strong> {h.source}
                {h.sourceUrl && !h.isSample && (
                  <>
                    {' '}
                    (
                    <a
                      href={h.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#0F7C86] dark:text-[#38BDF8] underline font-semibold"
                    >
                      {h.sourceTrust?.domain || h.sourceUrl}
                    </a>
                    )
                  </>
                )}
              </div>
              <div>
                <strong>Verified By:</strong> {h.verifiedBy || 'Unverified'}
              </div>
              <div>
                <strong>Verified On:</strong>{' '}
                {h.verifiedOn ? new Date(h.verifiedOn).toLocaleDateString('en-IN') : 'Not yet verified'}
              </div>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
