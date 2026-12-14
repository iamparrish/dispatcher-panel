import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  AlertTriangle,
  Ambulance,
  BedDouble,
  Building2,
  CheckCircle2,
  Clock,
  PauseCircle,
  PowerOff,
  Save,
  ShieldCheck,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { RoleSignInBox } from '../components/RoleSignInBox';
import { LoadingState, ErrorState, SuccessBanner } from '../components/StateViews';
import { RecordStatusBadge } from '../components/StatusBadge';

const SPECIALITIES = [
  'ORTHOPAEDIC',
  'NEUROSURGERY',
  'GENERAL_SURGERY',
  'ANAESTHESIA',
  'PAEDIATRICS',
  'BURNS',
] as const;

export function ProviderDashboardPage() {
  const { user, isLoading: authLoading } = useAuth();
  const queryClient = useQueryClient();
  const [adminMode, setAdminMode] = useState<'HOSPITAL' | 'AMBULANCE'>('HOSPITAL');
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Hospital state
  const [icuFree, setIcuFree] = useState<string>('0');
  const [erFree, setErFree] = useState<string>('0');
  const [open24x7, setOpen24x7] = useState(true);
  const [hasIcu, setHasIcu] = useState(false);
  const [hasVentilator, setHasVentilator] = useState(false);
  const [hasOt, setHasOt] = useState(false);
  const [hasCt, setHasCt] = useState(false);
  const [hasBloodBank, setHasBloodBank] = useState(false);
  const [hasOwnAmbulance, setHasOwnAmbulance] = useState(false);
  const [phoneMain, setPhoneMain] = useState('');
  const [phoneEmergency, setPhoneEmergency] = useState('');
  const [email, setEmail] = useState('');
  const [website, setWebsite] = useState('');
  const [specMap, setSpecMap] = useState<Record<string, { enabled: boolean; available24x7: boolean }>>({});

  // Ambulance state
  const [availabilityNote, setAvailabilityNote] = useState('');
  const [areaCovered, setAreaCovered] = useState('');
  const [charges, setCharges] = useState('');
  const [workingHours, setWorkingHours] = useState('');
  const [phoneControl, setPhoneControl] = useState('');
  const [phoneDriver, setPhoneDriver] = useState('');
  const [ambEmail, setAmbEmail] = useState('');
  const [equipmentText, setEquipmentText] = useState('');

  const hasAccess =
    user && (user.role === 'HOSPITAL' || user.role === 'AMBULANCE' || user.role === 'ADMIN');

  const isHospitalView =
    user?.role === 'HOSPITAL' || (user?.role === 'ADMIN' && adminMode === 'HOSPITAL');
  const isAmbulanceView =
    user?.role === 'AMBULANCE' || (user?.role === 'ADMIN' && adminMode === 'AMBULANCE');

  const hospitalQuery = useQuery({
    queryKey: ['provider-hospital', user?.id],
    enabled: Boolean(hasAccess && isHospitalView && user?.linkedEntityId),
    queryFn: () => apiFetch<{ hospital: any; editHistory: any[] }>('/api/provider/hospital'),
  });

  const ambulanceQuery = useQuery({
    queryKey: ['provider-ambulance', user?.id],
    enabled: Boolean(hasAccess && isAmbulanceView && user?.linkedEntityId),
    queryFn: () =>
      apiFetch<{
        ambulance: any;
        staleThresholdMinutes: number;
        availabilityAgeMinutes: number;
        isStale: boolean;
        editHistory: any[];
      }>('/api/provider/ambulance'),
  });

  useEffect(() => {
    const h = hospitalQuery.data?.hospital;
    if (!h) return;
    setIcuFree(h.icuFree !== null && h.icuFree !== undefined ? String(h.icuFree) : '0');
    setErFree(h.erFree !== null && h.erFree !== undefined ? String(h.erFree) : '0');
    setOpen24x7(Boolean(h.open24x7));
    setHasIcu(Boolean(h.hasIcu));
    setHasVentilator(Boolean(h.hasVentilator));
    setHasOt(Boolean(h.hasOt));
    setHasCt(Boolean(h.hasCt));
    setHasBloodBank(Boolean(h.hasBloodBank));
    setHasOwnAmbulance(Boolean(h.hasOwnAmbulance));
    setPhoneMain(h.phoneMain || '');
    setPhoneEmergency(h.phoneEmergency || '');
    setEmail(h.email || '');
    setWebsite(h.website || '');
    const map: Record<string, { enabled: boolean; available24x7: boolean }> = {};
    for (const sp of SPECIALITIES) {
      const found = h.specialities?.find((s: any) => s.speciality === sp);
      map[sp] = { enabled: Boolean(found), available24x7: Boolean(found?.available24x7) };
    }
    setSpecMap(map);
  }, [hospitalQuery.data?.hospital]);

  useEffect(() => {
    const a = ambulanceQuery.data?.ambulance;
    if (!a) return;
    setAvailabilityNote(a.availabilityNote || '');
    setAreaCovered(a.areaCovered || '');
    setCharges(a.charges || '');
    setWorkingHours(a.workingHours || '');
    setPhoneControl(a.phoneControl || '');
    setPhoneDriver(a.phoneDriver || '');
    setAmbEmail(a.email || '');
    setEquipmentText((a.equipment || []).join(', '));
  }, [ambulanceQuery.data?.ambulance]);

  const updateHospitalMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch<{ message: string; reverificationQueued: boolean }>('/api/provider/hospital', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      setSaveError(null);
      setSaveMessage(res.message);
      queryClient.invalidateQueries({ queryKey: ['provider-hospital'] });
    },
    onError: (err) => setSaveError(err instanceof Error ? err.message : 'Save failed'),
  });

  const updateAmbulanceMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch<{ message: string; reverificationQueued: boolean }>('/api/provider/ambulance', {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      setSaveError(null);
      setSaveMessage(res.message);
      queryClient.invalidateQueries({ queryKey: ['provider-ambulance'] });
    },
    onError: (err) => setSaveError(err instanceof Error ? err.message : 'Update failed'),
  });

  if (authLoading) return <LoadingState message="Checking provider session..." />;

  if (!hasAccess) {
    return (
      <RoleSignInBox
        title="Hospital & Ambulance Provider Portal"
        subtitle="Authorized Hospital Staff and Ambulance Operators update beds, specialists, and live availability."
        allowedRoles={['HOSPITAL', 'AMBULANCE']}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#13253F] text-white p-5 rounded-2xl shadow-md">
        <div>
          <h1 className="text-2xl font-extrabold flex items-center gap-2">
            {isAmbulanceView ? <Ambulance className="w-6 h-6 text-[#38BDF8]" /> : <Building2 className="w-6 h-6 text-[#38BDF8]" />}
            <span>{isAmbulanceView ? 'Ambulance Operator Dashboard' : 'Hospital Capacity Dashboard'}</span>
          </h1>
          <p className="text-sm text-slate-200 mt-1">
            Signed in as <strong>{user.name}</strong> ({user.role}) — each provider can modify only its own linked record.
          </p>
        </div>

        {user.role === 'ADMIN' && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setAdminMode('HOSPITAL')}
              className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                adminMode === 'HOSPITAL' ? 'bg-[#0F7C86] text-white' : 'bg-white/10'
              }`}
            >
              Hospital View
            </button>
            <button
              type="button"
              onClick={() => setAdminMode('AMBULANCE')}
              className={`px-3 py-2 rounded-xl text-xs font-bold cursor-pointer ${
                adminMode === 'AMBULANCE' ? 'bg-[#0F7C86] text-white' : 'bg-white/10'
              }`}
            >
              Ambulance View
            </button>
          </div>
        )}
      </div>

      {!user.linkedEntityId && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-sm">
          This account has no linked hospital/ambulance entity. Ask an administrator to assign <code>linkedEntityId</code> in User Management.
        </div>
      )}

      {saveMessage && <SuccessBanner message={saveMessage} />}
      {saveError && (
        <div role="alert" className="p-4 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm">
          {saveError}
        </div>
      )}

      {/* HOSPITAL DASHBOARD */}
      {isHospitalView && user.linkedEntityId && (
        hospitalQuery.isLoading ? (
          <LoadingState message="Loading hospital profile..." />
        ) : hospitalQuery.isError ? (
          <ErrorState message="Could not load hospital record." onRetry={() => hospitalQuery.refetch()} />
        ) : hospitalQuery.data?.hospital ? (
          <div className="grid lg:grid-cols-3 gap-6">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const specialities = SPECIALITIES.filter((sp) => specMap[sp]?.enabled).map((sp) => ({
                  speciality: sp,
                  available24x7: Boolean(specMap[sp]?.available24x7),
                }));
                updateHospitalMutation.mutate({
                  icuFree: Number(icuFree),
                  erFree: Number(erFree),
                  open24x7,
                  hasIcu,
                  hasVentilator,
                  hasOt,
                  hasCt,
                  hasBloodBank,
                  hasOwnAmbulance,
                  phoneMain,
                  phoneEmergency: phoneEmergency || null,
                  email: email || null,
                  website: website || null,
                  specialities,
                });
              }}
              className="lg:col-span-2 bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-5 space-y-5 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                <div>
                  <h2 className="text-xl font-extrabold">{hospitalQuery.data.hospital.name}</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    {hospitalQuery.data.hospital.city} • Beds updated:{' '}
                    {hospitalQuery.data.hospital.bedsUpdatedAt
                      ? new Date(hospitalQuery.data.hospital.bedsUpdatedAt).toLocaleString('en-IN')
                      : 'Not recorded'}
                  </p>
                </div>
                <RecordStatusBadge status={hospitalQuery.data.hospital.verificationStatus} />
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="p-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                  <label className="font-bold text-sm flex items-center gap-2 mb-2">
                    <BedDouble className="w-4 h-4 text-[#0F7C86]" />
                    <span>Free ICU Beds</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={icuFree}
                    onChange={(e) => setIcuFree(e.target.value)}
                    className="w-full min-h-[48px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xl font-extrabold"
                  />
                </div>
                <div className="p-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                  <label className="font-bold text-sm flex items-center gap-2 mb-2">
                    <BedDouble className="w-4 h-4 text-[#D93F45]" />
                    <span>Free Emergency / ER Beds</span>
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={500}
                    value={erFree}
                    onChange={(e) => setErFree(e.target.value)}
                    className="w-full min-h-[48px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xl font-extrabold"
                  />
                </div>
              </div>

              <div>
                <div className="font-bold text-sm mb-2">Facilities Available</div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-sm">
                  {[
                    { label: '24x7 Open', val: open24x7, set: setOpen24x7 },
                    { label: 'ICU', val: hasIcu, set: setHasIcu },
                    { label: 'Ventilator', val: hasVentilator, set: setHasVentilator },
                    { label: 'Operation Theatre', val: hasOt, set: setHasOt },
                    { label: 'CT Scan', val: hasCt, set: setHasCt },
                    { label: 'Blood Bank', val: hasBloodBank, set: setHasBloodBank },
                    { label: 'Own Ambulance', val: hasOwnAmbulance, set: setHasOwnAmbulance },
                  ].map((f) => (
                    <label
                      key={f.label}
                      className="flex items-center gap-2 p-2.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] cursor-pointer font-semibold text-xs"
                    >
                      <input type="checkbox" checked={f.val} onChange={(e) => f.set(e.target.checked)} />
                      <span>{f.label}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-bold text-sm mb-2">Trauma &amp; Surgical Specialists</div>
                <div className="grid sm:grid-cols-2 gap-2.5">
                  {SPECIALITIES.map((sp) => (
                    <div
                      key={sp}
                      className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] flex items-center justify-between gap-2 text-xs"
                    >
                      <label className="flex items-center gap-2 font-bold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(specMap[sp]?.enabled)}
                          onChange={(e) =>
                            setSpecMap((prev) => ({
                              ...prev,
                              [sp]: { enabled: e.target.checked, available24x7: prev[sp]?.available24x7 ?? false },
                            }))
                          }
                        />
                        <span>{sp.replace('_', ' ')}</span>
                      </label>
                      {specMap[sp]?.enabled && (
                        <label className="flex items-center gap-1 text-[11px] font-semibold cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(specMap[sp]?.available24x7)}
                            onChange={(e) =>
                              setSpecMap((prev) => ({
                                ...prev,
                                [sp]: { enabled: true, available24x7: e.target.checked },
                              }))
                            }
                          />
                          <span>24x7</span>
                        </label>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-300 space-y-3">
                <div className="text-xs font-bold text-amber-900 dark:text-amber-100 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Contact Info (Changing phone or email automatically queues re-verification)</span>
                </div>
                <div className="grid sm:grid-cols-2 gap-3 text-sm">
                  <div>
                    <label className="text-xs font-semibold block mb-1">Main Phone</label>
                    <input
                      type="text"
                      value={phoneMain}
                      onChange={(e) => setPhoneMain(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Emergency Desk Phone</label>
                    <input
                      type="text"
                      value={phoneEmergency}
                      onChange={(e) => setPhoneEmergency(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Official Email</label>
                    <input
                      type="text"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Website</label>
                    <input
                      type="text"
                      value={website}
                      onChange={(e) => setWebsite(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={updateHospitalMutation.isPending}
                className="btn-touch px-6 py-3 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
              >
                <Save className="w-5 h-5" />
                <span>{updateHospitalMutation.isPending ? 'Saving...' : 'Save Hospital Updates'}</span>
              </button>
            </form>

            <aside className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-5 space-y-3">
              <h3 className="font-extrabold text-base flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-[#0F7C86]" />
                <span>Recent Edit History</span>
              </h3>
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto">
                {hospitalQuery.data.editHistory.length === 0 ? (
                  <p className="text-xs text-[var(--text-secondary)]">No edits logged yet.</p>
                ) : (
                  hospitalQuery.data.editHistory.map((e: any) => (
                    <div key={e.id} className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs space-y-1">
                      <div className="font-bold">{e.action}</div>
                      <div className="text-[var(--text-secondary)]">
                        By {e.actor?.name || 'System'} • {new Date(e.createdAt).toLocaleString('en-IN')}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </aside>
          </div>
        ) : null
      )}

      {/* AMBULANCE DASHBOARD */}
      {isAmbulanceView && user.linkedEntityId && (
        ambulanceQuery.isLoading ? (
          <LoadingState message="Loading ambulance service..." />
        ) : ambulanceQuery.isError ? (
          <ErrorState message="Could not load ambulance service." onRetry={() => ambulanceQuery.refetch()} />
        ) : ambulanceQuery.data?.ambulance ? (
          <div className="grid lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-5 space-y-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                <div>
                  <h2 className="text-xl font-extrabold">{ambulanceQuery.data.ambulance.name}</h2>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Category: {ambulanceQuery.data.ambulance.category} • Updated{' '}
                    {ambulanceQuery.data.availabilityAgeMinutes} min ago
                  </p>
                </div>
                <RecordStatusBadge
                  status={ambulanceQuery.data.isStale ? 'STALE' : ambulanceQuery.data.ambulance.availability}
                  label={
                    ambulanceQuery.data.isStale
                      ? `Stale (${ambulanceQuery.data.ambulance.availability})`
                      : ambulanceQuery.data.ambulance.availability
                  }
                />
              </div>

              {ambulanceQuery.data.isStale && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-xs font-semibold flex items-center gap-2">
                  <Clock className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Availability is marked STALE (older than {ambulanceQuery.data.staleThresholdMinutes} minutes). Tap a status button below to confirm live readiness.
                  </span>
                </div>
              )}

              {/* Large Status Buttons */}
              <div className="grid sm:grid-cols-3 gap-3">
                {[
                  {
                    status: 'AVAILABLE',
                    label: 'AVAILABLE',
                    sub: 'Ready for emergency dispatch',
                    icon: CheckCircle2,
                    activeCls: 'bg-emerald-600 text-white border-emerald-700 shadow-lg',
                    idleCls: 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-300 text-emerald-900 dark:text-emerald-100',
                  },
                  {
                    status: 'BUSY',
                    label: 'BUSY',
                    sub: 'Currently on a call / trip',
                    icon: PauseCircle,
                    activeCls: 'bg-amber-600 text-white border-amber-700 shadow-lg',
                    idleCls: 'bg-amber-50 dark:bg-amber-950/30 border-amber-300 text-amber-900 dark:text-amber-100',
                  },
                  {
                    status: 'OFFLINE',
                    label: 'OFFLINE',
                    sub: 'Excluded from active dispatch',
                    icon: PowerOff,
                    activeCls: 'bg-slate-700 text-white border-slate-800 shadow-lg',
                    idleCls: 'bg-slate-100 dark:bg-slate-800 border-slate-300 text-slate-800 dark:text-slate-100',
                  },
                ].map((btn) => {
                  const Icon = btn.icon;
                  const active = ambulanceQuery.data.ambulance.availability === btn.status;
                  return (
                    <button
                      key={btn.status}
                      type="button"
                      disabled={updateAmbulanceMutation.isPending}
                      onClick={() =>
                        updateAmbulanceMutation.mutate({
                          availability: btn.status,
                          availabilityNote,
                        })
                      }
                      className={`min-h-[96px] p-4 rounded-2xl border-2 text-left transition-all cursor-pointer space-y-1 ${
                        active ? btn.activeCls : btn.idleCls
                      }`}
                    >
                      <div className="flex items-center gap-2 font-extrabold text-lg">
                        <Icon className="w-6 h-6" />
                        <span>{btn.label}</span>
                      </div>
                      <div className="text-xs opacity-90">{btn.sub}</div>
                    </button>
                  );
                })}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  updateAmbulanceMutation.mutate({
                    availabilityNote: availabilityNote || null,
                    areaCovered,
                    charges,
                    workingHours,
                    phoneControl,
                    phoneDriver: phoneDriver || null,
                    email: ambEmail || null,
                    equipment: equipmentText
                      .split(',')
                      .map((s) => s.trim())
                      .filter(Boolean),
                  });
                }}
                className="space-y-4 text-sm pt-2 border-t border-[var(--border-subtle)]"
              >
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-semibold block mb-1">Status Note</label>
                    <input
                      type="text"
                      value={availabilityNote}
                      onChange={(e) => setAvailabilityNote(e.target.value)}
                      placeholder="e.g. Parked near NH-53 Kumhari toll"
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Service Area Covered</label>
                    <input
                      type="text"
                      value={areaCovered}
                      onChange={(e) => setAreaCovered(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Charges</label>
                    <input
                      type="text"
                      value={charges}
                      onChange={(e) => setCharges(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Working Hours</label>
                    <input
                      type="text"
                      value={workingHours}
                      onChange={(e) => setWorkingHours(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-xs font-semibold block mb-1">Equipment (comma separated)</label>
                    <input
                      type="text"
                      value={equipmentText}
                      onChange={(e) => setEquipmentText(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Control Phone (recheck on change)</label>
                    <input
                      type="text"
                      value={phoneControl}
                      onChange={(e) => setPhoneControl(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold block mb-1">Driver Phone</label>
                    <input
                      type="text"
                      value={phoneDriver}
                      onChange={(e) => setPhoneDriver(e.target.value)}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                    />
                  </div>
                </div>
                <button
                  type="submit"
                  disabled={updateAmbulanceMutation.isPending}
                  className="btn-touch px-6 py-3 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold inline-flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-5 h-5" />
                  <span>Save Ambulance Profile</span>
                </button>
              </form>
            </div>

            <aside className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-5 space-y-3">
              <h3 className="font-extrabold text-base">Ambulance Audit History</h3>
              <div className="space-y-2.5 max-h-[520px] overflow-y-auto">
                {ambulanceQuery.data.editHistory.map((e: any) => (
                  <div key={e.id} className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs space-y-1">
                    <div className="font-bold">{e.action}</div>
                    <div className="text-[var(--text-secondary)]">
                      By {e.actor?.name || 'Operator'} • {new Date(e.createdAt).toLocaleString('en-IN')}
                    </div>
                  </div>
                ))}
              </div>
            </aside>
          </div>
        ) : null
      )}
    </div>
  );
}
