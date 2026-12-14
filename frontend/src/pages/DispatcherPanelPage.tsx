import { useEffect, useMemo, useRef, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { io, Socket } from 'socket.io-client';
import {
  Activity,
  AlertTriangle,
  Ambulance,
  Building2,
  CheckCircle2,
  Clock,
  History,
  MapPin,
  PhoneCall,
  Pill,
  Plus,
  Printer,
  RefreshCw,
  Search,
  ShieldAlert,
  Sparkles,
  Volume2,
  VolumeX,
  Wifi,
  WifiOff,
  XCircle,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { apiFetch, ApiError } from '../lib/api';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { RoleSignInBox } from '../components/RoleSignInBox';
import { EmergencyMap, MapMarkerItem } from '../components/EmergencyMap';
import { RecordStatusBadge, SeverityBadge } from '../components/StatusBadge';
import { ErrorState, LoadingState } from '../components/StateViews';

type CaseStatusType = 'NEW' | 'AMBULANCE_CONTACTED' | 'ON_THE_WAY' | 'CLOSED';
type CaseSeverityType = 'CRITICAL' | 'SERIOUS' | 'MINOR';

interface CaseActionItem {
  id: string;
  actionType: string;
  targetType?: string | null;
  targetId?: string | null;
  details: string;
  answered?: boolean | null;
  createdAt: string;
  actor?: { id: string; name: string; role: string } | null;
}

interface DispatchCase {
  id: string;
  caseCode: string;
  trackingCode: string;
  sourceType: string;
  locationText: string;
  city: string | null;
  lat: number | null;
  lng: number | null;
  severity: CaseSeverityType;
  victimCount: number;
  isNewborn: boolean;
  visibleCondition: string | null;
  callerNote: string | null;
  callbackPhone: string | null;
  status: CaseStatusType;
  assignedAmbulanceId: string | null;
  assignedHospitalId: string | null;
  aiSummary: string | null;
  aiSummaryApproved: boolean;
  version: number;
  createdAt: string;
  updatedAt: string;
  closedAt: string | null;
  unassignedSeconds?: number;
  isUnassignedOver60s?: boolean;
  hospitalOver90Days?: boolean;
  assignedAmbulance?: any;
  assignedHospital?: any;
  actions: CaseActionItem[];
}

function playCriticalAlertBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(780, ctx.currentTime);
    osc.frequency.setValueAtTime(980, ctx.currentTime + 0.14);
    gain.gain.setValueAtTime(0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.35);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.36);
  } catch {
    // Audio playback may be blocked until user gesture
  }
}

const STATUS_STEPS: Array<{ key: CaseStatusType; labelEn: string; labelHi: string }> = [
  { key: 'NEW', labelEn: 'New', labelHi: 'नया' },
  { key: 'AMBULANCE_CONTACTED', labelEn: 'Ambulance Contacted', labelHi: 'एम्बुलेंस संपर्क' },
  { key: 'ON_THE_WAY', labelEn: 'On the Way', labelHi: 'रास्ते में' },
  { key: 'CLOSED', labelEn: 'Closed', labelHi: 'बंद' },
];

export function DispatcherPanelPage() {
  const { user, isLoading: authLoading } = useAuth();
  const { lang, toggleLang, t } = useLanguage();
  const queryClient = useQueryClient();

  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);
  const [queueSearch, setQueueSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [smartFacilityQuery, setSmartFacilityQuery] = useState('');
  const [soundMuted, setSoundMuted] = useState(false);
  const [clockText, setClockText] = useState(() => new Date().toLocaleTimeString('en-IN'));
  const [socketConnected, setSocketConnected] = useState(false);
  const [mobileSection, setMobileSection] = useState<'queue' | 'workspace' | 'options' | 'dock'>('workspace');
  const [dockTab, setDockTab] = useState<'contacts' | 'medicines' | 'history' | 'stats'>('contacts');
  const [showNewCaseForm, setShowNewCaseForm] = useState(false);
  const [showHandoverModal, setShowHandoverModal] = useState(false);
  const [conflictBanner, setConflictBanner] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Editable active case draft state
  const [editLocation, setEditLocation] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editLat, setEditLat] = useState<number | null>(null);
  const [editLng, setEditLng] = useState<number | null>(null);
  const [editSeverity, setEditSeverity] = useState<CaseSeverityType>('SERIOUS');
  const [editVictims, setEditVictims] = useState(1);
  const [editNewborn, setEditNewborn] = useState(false);
  const [editCondition, setEditCondition] = useState('');
  const [editNotes, setEditNotes] = useState('');
  const [editAiSummary, setEditAiSummary] = useState('');
  const [aiPiiNotice, setAiPiiNotice] = useState<string | null>(null);
  const [newTimelineNote, setNewTimelineNote] = useState('');

  // New Case form state
  const [newLoc, setNewLoc] = useState('');
  const [newCity, setNewCity] = useState('Raipur');
  const [newLat, setNewLat] = useState<string>('21.2514');
  const [newLng, setNewLng] = useState<string>('81.6296');
  const [newSeverity, setNewSeverity] = useState<CaseSeverityType>('CRITICAL');
  const [newVictims, setNewVictims] = useState(1);
  const [newIsNewborn, setNewIsNewborn] = useState(false);
  const [newCondition, setNewCondition] = useState('');
  const [newNote, setNewNote] = useState('');
  const [newPhone, setNewPhone] = useState('');

  // Pending call confirmation tracking
  const [pendingCallConfirm, setPendingCallConfirm] = useState<{
    targetType: 'HOSPITAL' | 'AMBULANCE' | 'CONTACT' | 'CALLER';
    targetId?: string;
    targetName: string;
    phone?: string;
  } | null>(null);

  const [contactsFilter, setContactsFilter] = useState('');
  const [medFilter, setMedFilter] = useState('');
  const seenCriticalIds = useRef<Set<string>>(new Set());

  const hasAccess = user && (user.role === 'DISPATCHER' || user.role === 'ADMIN');

  // Live clock tick
  useEffect(() => {
    const id = setInterval(() => {
      setClockText(
        new Date().toLocaleTimeString('en-IN', {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
          hour12: true,
        })
      );
    }, 1000);
    return () => clearInterval(id);
  }, []);

  // Socket.IO connection for live updates
  useEffect(() => {
    if (!hasAccess) return;
    const socketUrl = import.meta.env.VITE_API_URL || undefined;
    const socket: Socket = io(socketUrl, { withCredentials: true });

    socket.on('connect', () => setSocketConnected(true));
    socket.on('disconnect', () => setSocketConnected(false));
    socket.on('connect_error', () => setSocketConnected(false));

    socket.on('case:created', (payload: { id?: string; severity?: string }) => {
      if (payload?.severity === 'CRITICAL' && !soundMuted) {
        playCriticalAlertBeep();
      }
      queryClient.invalidateQueries({ queryKey: ['dispatch-cases'] });
    });

    socket.on('case:updated', (payload: { id?: string }) => {
      queryClient.invalidateQueries({ queryKey: ['dispatch-cases'] });
      if (payload?.id && payload.id === selectedCaseId) {
        queryClient.invalidateQueries({ queryKey: ['dispatch-case', payload.id] });
      }
    });

    socket.on('hospital:updated', () => {
      if (selectedCaseId) queryClient.invalidateQueries({ queryKey: ['dispatch-case', selectedCaseId] });
    });
    socket.on('ambulance:updated', () => {
      if (selectedCaseId) queryClient.invalidateQueries({ queryKey: ['dispatch-case', selectedCaseId] });
    });

    return () => {
      socket.disconnect();
    };
  }, [hasAccess, soundMuted, selectedCaseId, queryClient]);

  const casesQuery = useQuery({
    queryKey: ['dispatch-cases', statusFilter, severityFilter, queueSearch],
    enabled: Boolean(hasAccess),
    refetchInterval: 15_000,
    queryFn: () => {
      const p = new URLSearchParams();
      if (statusFilter !== 'ALL') p.set('status', statusFilter);
      if (severityFilter !== 'ALL') p.set('severity', severityFilter);
      if (queueSearch.trim()) p.set('q', queueSearch.trim());
      return apiFetch<{
        count: number;
        items: DispatchCase[];
        statsToday: {
          totalToday: number;
          criticalCount: number;
          newUnassignedCount: number;
          unassignedOver60sCount: number;
          activeCount: number;
          closedTodayCount: number;
          avgMinutesToAmbulanceContact: number | null;
        };
      }>(`/api/dispatch/cases?${p.toString()}`);
    },
  });

  // Auto-select first case
  useEffect(() => {
    const items = casesQuery.data?.items;
    if (!items || items.length === 0) return;
    if (!selectedCaseId || !items.some((c) => c.id === selectedCaseId)) {
      setSelectedCaseId(items[0].id);
    }
    for (const c of items) {
      if (c.severity === 'CRITICAL' && c.status === 'NEW' && !seenCriticalIds.current.has(c.id)) {
        seenCriticalIds.current.add(c.id);
      }
    }
  }, [casesQuery.data?.items, selectedCaseId]);

  const activeCaseQuery = useQuery({
    queryKey: ['dispatch-case', selectedCaseId],
    enabled: Boolean(hasAccess && selectedCaseId),
    queryFn: () =>
      apiFetch<{
        caseRecord: DispatchCase;
        referenceCoords: { lat: number; lng: number; fromCase: boolean };
        recommendedAmbulances: any[];
        recommendedHospitals: any[];
      }>(`/api/dispatch/cases/${selectedCaseId}`),
  });

  const activeCase = activeCaseQuery.data?.caseRecord ?? null;

  // Populate editor fields when activeCase changes
  useEffect(() => {
    if (!activeCase) return;
    setEditLocation(activeCase.locationText || '');
    setEditCity(activeCase.city || '');
    setEditLat(activeCase.lat);
    setEditLng(activeCase.lng);
    setEditSeverity(activeCase.severity);
    setEditVictims(activeCase.victimCount);
    setEditNewborn(activeCase.isNewborn);
    setEditCondition(activeCase.visibleCondition || '');
    setEditNotes(activeCase.callerNote || '');
    setEditAiSummary(activeCase.aiSummary || '');
    setConflictBanner(null);
  }, [activeCase?.id, activeCase?.version]);

  const contactsQuery = useQuery({
    queryKey: ['dispatch-contacts', contactsFilter],
    enabled: Boolean(hasAccess),
    queryFn: () => {
      const p = new URLSearchParams({ includeSample: 'true' });
      if (contactsFilter.trim()) p.set('q', contactsFilter.trim());
      return apiFetch<{ items: any[] }>(`/api/contacts?${p.toString()}`);
    },
  });

  const medicinesQuery = useQuery({
    queryKey: ['dispatch-medicines', medFilter],
    enabled: Boolean(hasAccess),
    queryFn: () => {
      const p = new URLSearchParams();
      if (medFilter.trim()) p.set('q', medFilter.trim());
      return apiFetch<{ items: any[] }>(`/api/medicines?${p.toString()}`);
    },
  });

  const smartSearchMutation = useMutation({
    mutationFn: (q: string) =>
      apiFetch<any>('/api/search', {
        method: 'POST',
        body: JSON.stringify({ query: q, preferredLanguage: lang, includeSample: true }),
      }),
  });

  const createCaseMutation = useMutation({
    mutationFn: (payload: Record<string, unknown>) =>
      apiFetch<{ caseRecord: DispatchCase }>('/api/dispatch/cases', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      setShowNewCaseForm(false);
      setNewLoc('');
      setNewCondition('');
      setNewNote('');
      setNewPhone('');
      setSelectedCaseId(res.caseRecord.id);
      setActionSuccess(`Created case ${res.caseRecord.caseCode}`);
      queryClient.invalidateQueries({ queryKey: ['dispatch-cases'] });
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : 'Failed to create case');
    },
  });

  const patchCaseMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      apiFetch<{ caseRecord: DispatchCase }>(`/api/dispatch/cases/${id}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      }),
    onSuccess: (res) => {
      setConflictBanner(null);
      setActionError(null);
      setActionSuccess(`Saved case ${res.caseRecord.caseCode} (v${res.caseRecord.version})`);
      queryClient.invalidateQueries({ queryKey: ['dispatch-cases'] });
      queryClient.invalidateQueries({ queryKey: ['dispatch-case', res.caseRecord.id] });
    },
    onError: (err) => {
      if (err instanceof ApiError && err.status === 409) {
        setConflictBanner(err.message);
      } else {
        setActionError(err instanceof Error ? err.message : 'Failed to save case');
      }
    },
  });

  const callMutation = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Record<string, unknown> }) =>
      apiFetch<{ action: CaseActionItem }>(`/api/dispatch/cases/${id}/calls`, {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    onSuccess: (_res, vars) => {
      queryClient.invalidateQueries({ queryKey: ['dispatch-case', vars.id] });
      queryClient.invalidateQueries({ queryKey: ['dispatch-cases'] });
    },
    onError: (err) => setActionError(err instanceof Error ? err.message : 'Call logging failed'),
  });

  const noteMutation = useMutation({
    mutationFn: ({ id, note }: { id: string; note: string }) =>
      apiFetch(`/api/dispatch/cases/${id}/notes`, {
        method: 'POST',
        body: JSON.stringify({ note }),
      }),
    onSuccess: (_res, vars) => {
      setNewTimelineNote('');
      queryClient.invalidateQueries({ queryKey: ['dispatch-case', vars.id] });
    },
    onError: (err) => setActionError(err instanceof Error ? err.message : 'Note save failed'),
  });

  const aiSummaryMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ draftSummary: string; usedGemini: boolean; piiRemovedNotice: string }>(
        `/api/dispatch/cases/${id}/ai-summary`,
        {
          method: 'POST',
          body: JSON.stringify({ language: lang }),
        }
      ),
    onSuccess: (res) => {
      setEditAiSummary(res.draftSummary);
      setAiPiiNotice(res.piiRemovedNotice);
    },
    onError: (err) => setActionError(err instanceof Error ? err.message : 'Gemini summary draft failed'),
  });

  const handleSaveDetails = (extra?: Record<string, unknown>) => {
    if (!activeCase) return;
    if (!socketConnected && !navigator.onLine) {
      setActionError('Connection dropped. Cannot safely save changes while offline.');
      return;
    }
    patchCaseMutation.mutate({
      id: activeCase.id,
      payload: {
        version: activeCase.version,
        locationText: editLocation,
        city: editCity || null,
        lat: editLat,
        lng: editLng,
        severity: editSeverity,
        victimCount: editVictims,
        isNewborn: editNewborn,
        visibleCondition: editCondition || null,
        callerNote: editNotes || null,
        ...extra,
      },
    });
  };

  const handleCallTrigger = (params: {
    targetType: 'HOSPITAL' | 'AMBULANCE' | 'CONTACT' | 'CALLER';
    targetId?: string;
    targetName: string;
    phone?: string;
    isSample?: boolean;
  }) => {
    if (!activeCase) return;
    callMutation.mutate({
      id: activeCase.id,
      payload: {
        mode: 'ATTEMPT',
        targetType: params.targetType,
        targetId: params.targetId,
        targetName: params.targetName,
        phone: params.phone,
      },
    });
    setPendingCallConfirm({
      targetType: params.targetType,
      targetId: params.targetId,
      targetName: params.targetName,
      phone: params.phone,
    });
    if (!params.isSample && params.phone && /^[0-9+\-\s]{3,20}$/.test(params.phone)) {
      window.location.href = `tel:${params.phone.replace(/\s+/g, '')}`;
    }
  };

  const mapMarkers: MapMarkerItem[] = useMemo(() => {
    const markers: MapMarkerItem[] = [];
    if (editLat !== null && editLng !== null) {
      markers.push({
        id: activeCase?.id || 'incident',
        title: `Incident: ${activeCase?.caseCode || 'Location'}`,
        subtitle: editLocation,
        lat: editLat,
        lng: editLng,
        kind: 'user',
      });
    }
    for (const a of activeCaseQuery.data?.recommendedAmbulances?.slice(0, 3) ?? []) {
      markers.push({
        id: a.id,
        title: a.name,
        subtitle: `${a.category} • ${a.availability} (${Math.round(a.ranking.score * 100)}%)`,
        lat: a.baseLat,
        lng: a.baseLng,
        kind: 'ambulance',
        distanceKm: a.distanceKm,
        detailPath: `/ambulances/${a.id}`,
      });
    }
    for (const h of activeCaseQuery.data?.recommendedHospitals?.slice(0, 3) ?? []) {
      markers.push({
        id: h.id,
        title: h.name,
        subtitle: `${h.traumaLevel} • Score ${Math.round(h.ranking.finalRankScore * 100)}%`,
        lat: h.lat,
        lng: h.lng,
        kind: 'hospital',
        distanceKm: h.distanceKm,
        detailPath: `/hospitals/${h.id}`,
      });
    }
    return markers;
  }, [activeCase?.id, activeCase?.caseCode, editLat, editLng, editLocation, activeCaseQuery.data]);

  if (authLoading) {
    return <LoadingState message="Checking dispatcher session..." />;
  }

  if (!hasAccess) {
    return (
      <RoleSignInBox
        title="Dispatcher Control Room Sign In"
        subtitle="Authorized Dispatchers & Admins manage live cases, ambulance assignments, and hospital handovers."
        allowedRoles={['DISPATCHER', 'ADMIN']}
      />
    );
  }

  const stats = casesQuery.data?.statsToday;
  const chartData = stats
    ? [
        { name: 'Today Total', value: stats.totalToday },
        { name: 'New', value: stats.newUnassignedCount },
        { name: 'Active', value: stats.activeCount },
        { name: 'Critical', value: stats.criticalCount },
        { name: 'Closed Today', value: stats.closedTodayCount },
      ]
    : [];

  return (
    <div className="space-y-4">
      {/* 1. DISPATCHER TOP CONTROL BAR */}
      <section
        aria-label="Dispatcher Top Command Bar"
        className="rounded-2xl bg-[#13253F] text-white p-3.5 sm:p-4 shadow-lg space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (smartFacilityQuery.trim()) smartSearchMutation.mutate(smartFacilityQuery.trim());
              }}
              className="flex items-center gap-2 flex-1 max-w-md"
            >
              <div className="relative flex-1">
                <Search className="w-4 h-4 text-slate-300 absolute left-3 top-3" aria-hidden="true" />
                <input
                  type="search"
                  value={smartFacilityQuery}
                  onChange={(e) => setSmartFacilityQuery(e.target.value)}
                  placeholder={t('Smart search hospital / city / trauma...', 'अस्पताल / शहर स्मार्ट खोज...')}
                  className="w-full min-h-[42px] pl-9 pr-3 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder:text-slate-300"
                />
              </div>
              <button
                type="submit"
                className="px-3.5 min-h-[42px] rounded-xl bg-[#0F7C86] hover:bg-[#0b666f] text-xs font-bold cursor-pointer"
              >
                {t('Lookup', 'खोजें')}
              </button>
            </form>

            {/* Quick-Call Emergency Strip */}
            <div className="flex flex-wrap items-center gap-1.5">
              {[
                { label: '112 Unified', num: '112', red: true },
                { label: '100 Police', num: '100' },
                { label: '101 Fire', num: '101' },
                { label: '108 Amb', num: '108' },
                { label: '1033 Hwy', num: '1033' },
              ].map((q) => (
                <a
                  key={q.num}
                  href={`tel:${q.num}`}
                  onClick={() => {
                    if (activeCase) {
                      callMutation.mutate({
                        id: activeCase.id,
                        payload: {
                          mode: 'ATTEMPT',
                          targetType: 'CONTACT',
                          targetName: q.label,
                          phone: q.num,
                        },
                      });
                    }
                  }}
                  className={`px-2.5 py-2 rounded-lg text-xs font-extrabold inline-flex items-center gap-1 ${
                    q.red
                      ? 'bg-[#D93F45] hover:bg-[#b83035] text-white'
                      : 'bg-white/10 hover:bg-white/20 text-slate-100'
                  }`}
                >
                  <PhoneCall className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{q.label}</span>
                </a>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="px-2.5 py-1.5 rounded-lg bg-white/10 font-semibold">
              {user.name}
            </span>
            <span className="px-2.5 py-1.5 rounded-lg bg-white/10 font-mono inline-flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-teal-300" aria-hidden="true" />
              <span>{clockText}</span>
            </span>
            <span
              className={`px-2.5 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 ${
                socketConnected ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/30' : 'bg-red-500/30 text-red-100 border border-red-400/50'
              }`}
            >
              {socketConnected ? <Wifi className="w-3.5 h-3.5" /> : <WifiOff className="w-3.5 h-3.5" />}
              <span>{socketConnected ? 'Live' : 'Disconnected'}</span>
            </span>
            <button
              type="button"
              onClick={() => setSoundMuted((m) => !m)}
              className={`px-2.5 py-1.5 rounded-lg font-bold inline-flex items-center gap-1 cursor-pointer ${
                soundMuted ? 'bg-slate-600 text-slate-200' : 'bg-amber-500/20 text-amber-200 border border-amber-400/30'
              }`}
              title="Toggle audible alert for new critical cases"
            >
              {soundMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
              <span>{soundMuted ? 'Muted' : 'Sound On'}</span>
            </button>
            <button
              type="button"
              onClick={toggleLang}
              className="px-2.5 py-1.5 rounded-lg bg-white/10 hover:bg-white/20 font-bold cursor-pointer"
            >
              {lang === 'en' ? 'हिंदी' : 'EN'}
            </button>
          </div>
        </div>

        {/* Smart Search Result Drawer */}
        {smartSearchMutation.data && (
          <div className="p-3 rounded-xl bg-white/10 border border-white/20 text-xs flex flex-wrap items-center justify-between gap-2">
            <div>
              <strong>Smart Search:</strong> {smartSearchMutation.data.summary}{' '}
              {smartSearchMutation.data.hospitals?.slice(0, 2).map((h: any) => `${h.name} (${h.phoneMain})`).join(' • ')}
            </div>
            <button
              type="button"
              onClick={() => smartSearchMutation.reset()}
              className="px-2 py-1 rounded bg-white/15 hover:bg-white/25 font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
        )}
      </section>

      {/* Connection dropped / 60s Unassigned global alerts */}
      {!socketConnected && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 text-red-900 dark:text-red-100 text-sm flex items-center gap-2 font-semibold"
        >
          <WifiOff className="w-5 h-5 text-[#D93F45] shrink-0" aria-hidden="true" />
          <span>
            Live connection dropped or reconnecting. Changes will not falsely mark as saved until verified with the server.
          </span>
        </div>
      )}

      {Boolean(stats?.unassignedOver60sCount && stats.unassignedOver60sCount > 0) && (
        <div
          role="alert"
          className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-400 text-amber-950 dark:text-amber-100 text-sm flex items-center gap-2 font-bold"
        >
          <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0" aria-hidden="true" />
          <span>
            ALERT: {stats!.unassignedOver60sCount} case(s) have remained unassigned for over 60 seconds!
          </span>
        </div>
      )}

      {actionError && (
        <div role="alert" className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-sm flex justify-between items-center">
          <span>{actionError}</span>
          <button type="button" onClick={() => setActionError(null)} className="text-xs font-bold underline cursor-pointer">
            Dismiss
          </button>
        </div>
      )}

      {actionSuccess && (
        <div role="status" className="p-3 rounded-xl bg-emerald-50 border border-emerald-300 text-emerald-900 text-sm flex justify-between items-center">
          <span>{actionSuccess}</span>
          <button type="button" onClick={() => setActionSuccess(null)} className="text-xs font-bold underline cursor-pointer">
            OK
          </button>
        </div>
      )}

      {/* Mobile View Switcher (< lg) */}
      <div className="lg:hidden grid grid-cols-4 gap-1.5 bg-[var(--bg-card)] p-1.5 rounded-xl border border-[var(--border-subtle)]">
        {[
          { k: 'queue', label: `Queue (${casesQuery.data?.count ?? 0})` },
          { k: 'workspace', label: 'Case & Map' },
          { k: 'options', label: 'Top 3 Match' },
          { k: 'dock', label: 'Tools/Stats' },
        ].map((tab) => (
          <button
            key={tab.k}
            type="button"
            onClick={() => setMobileSection(tab.k as any)}
            className={`min-h-[44px] rounded-lg text-xs font-bold cursor-pointer ${
              mobileSection === tab.k
                ? 'bg-[#0F7C86] text-white'
                : 'text-[var(--text-secondary)]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* 2. THREE-COLUMN CONTROL ROOM LAYOUT */}
      <div className="grid lg:grid-cols-12 gap-4 items-start">
        {/* LEFT COLUMN: LIVE CASE QUEUE */}
        <section
          aria-label="Live Case Queue"
          className={`lg:col-span-3 space-y-3 bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-3.5 ${
            mobileSection === 'queue' ? 'block' : 'hidden lg:block'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-extrabold text-base flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-[#D93F45]" aria-hidden="true" />
              <span>Live Queue ({casesQuery.data?.count ?? 0})</span>
            </h2>
            <button
              type="button"
              onClick={() => setShowNewCaseForm((v) => !v)}
              className="px-3 py-2 rounded-xl bg-[#D93F45] hover:bg-[#c02f35] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>New Case</span>
            </button>
          </div>

          {showNewCaseForm && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                createCaseMutation.mutate({
                  locationText: newLoc,
                  city: newCity || undefined,
                  lat: newLat ? Number(newLat) : null,
                  lng: newLng ? Number(newLng) : null,
                  severity: newSeverity,
                  victimCount: newVictims,
                  isNewborn: newIsNewborn,
                  visibleCondition: newCondition || undefined,
                  callerNote: newNote || undefined,
                  callbackPhone: newPhone || undefined,
                });
              }}
              className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] space-y-2.5 text-xs"
            >
              <div className="font-bold text-sm">Create Dispatcher Case</div>
              <input
                type="text"
                required
                value={newLoc}
                onChange={(e) => setNewLoc(e.target.value)}
                placeholder="Incident location / highway marker..."
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  value={newCity}
                  onChange={(e) => setNewCity(e.target.value)}
                  placeholder="City"
                  className="px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                />
                <select
                  value={newSeverity}
                  onChange={(e) => setNewSeverity(e.target.value as CaseSeverityType)}
                  className="px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                >
                  <option value="CRITICAL">CRITICAL</option>
                  <option value="SERIOUS">SERIOUS</option>
                  <option value="MINOR">MINOR</option>
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={1}
                  value={newVictims}
                  onChange={(e) => setNewVictims(Number(e.target.value) || 1)}
                  placeholder="Victims"
                  className="px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                />
                <input
                  type="text"
                  value={newPhone}
                  onChange={(e) => setNewPhone(e.target.value)}
                  placeholder="Callback phone"
                  className="px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="any"
                  value={newLat}
                  onChange={(e) => setNewLat(e.target.value)}
                  placeholder="Lat"
                  className="px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                />
                <input
                  type="number"
                  step="any"
                  value={newLng}
                  onChange={(e) => setNewLng(e.target.value)}
                  placeholder="Lng"
                  className="px-2.5 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                />
              </div>
              <input
                type="text"
                value={newCondition}
                onChange={(e) => setNewCondition(e.target.value)}
                placeholder="Visible condition / injury"
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]"
              />
              <textarea
                rows={2}
                value={newNote}
                onChange={(e) => setNewNote(e.target.value)}
                placeholder="Caller / operator notes"
                className="w-full px-3 py-2 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)]"
              />
              <label className="flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  checked={newIsNewborn}
                  onChange={(e) => setNewIsNewborn(e.target.checked)}
                />
                <span>Newborn / neonatal emergency</span>
              </label>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={createCaseMutation.isPending}
                  className="flex-1 py-2 rounded-lg bg-[#0F7C86] text-white font-bold cursor-pointer"
                >
                  Create Case
                </button>
                <button
                  type="button"
                  onClick={() => setShowNewCaseForm(false)}
                  className="px-3 py-2 rounded-lg border border-[var(--border-subtle)] font-semibold cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}

          {/* Filters */}
          <div className="space-y-2">
            <input
              type="search"
              value={queueSearch}
              onChange={(e) => setQueueSearch(e.target.value)}
              placeholder="Filter cases by code, city, note..."
              className="w-full min-h-[40px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                aria-label="Filter by status"
                className="min-h-[38px] px-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs font-semibold"
              >
                <option value="ALL">All Statuses</option>
                <option value="NEW">New</option>
                <option value="AMBULANCE_CONTACTED">Ambulance Contacted</option>
                <option value="ON_THE_WAY">On the Way</option>
                <option value="CLOSED">Closed</option>
              </select>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value)}
                aria-label="Filter by severity"
                className="min-h-[38px] px-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs font-semibold"
              >
                <option value="ALL">All Severities</option>
                <option value="CRITICAL">Critical</option>
                <option value="SERIOUS">Serious</option>
                <option value="MINOR">Minor</option>
              </select>
            </div>
          </div>

          {/* Queue list */}
          {casesQuery.isLoading ? (
            <LoadingState message="Loading live cases..." />
          ) : casesQuery.isError ? (
            <ErrorState message="Could not load case queue." onRetry={() => casesQuery.refetch()} />
          ) : (
            <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
              {casesQuery.data?.items.map((c) => {
                const selected = c.id === selectedCaseId;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setSelectedCaseId(c.id);
                      setMobileSection('workspace');
                    }}
                    className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer space-y-1.5 ${
                      selected
                        ? 'border-[#0F7C86] ring-2 ring-[#0F7C86]/30 bg-[#0F7C86]/5'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-page)] hover:border-[#0F7C86]/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-xs">{c.caseCode}</span>
                      <SeverityBadge severity={c.severity} />
                    </div>
                    <div className="text-xs font-semibold line-clamp-2">{c.locationText}</div>
                    <div className="flex flex-wrap items-center justify-between gap-1 text-[11px] text-[var(--text-secondary)]">
                      <span>{c.status.replace(/_/g, ' ')}</span>
                      <span>{c.victimCount} victim(s)</span>
                    </div>
                    {c.isUnassignedOver60s && (
                      <div className="px-2 py-1 rounded-md bg-amber-100 dark:bg-amber-900/50 text-amber-900 dark:text-amber-100 text-[11px] font-bold flex items-center gap-1">
                        <AlertTriangle className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                        <span>Unassigned &gt; 60s ({c.unassignedSeconds}s)</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </section>

        {/* CENTER COLUMN: MAP + CASE WORKSPACE */}
        <section
          aria-label="Active Case Workspace and Map"
          className={`lg:col-span-5 space-y-4 ${
            mobileSection === 'workspace' ? 'block' : 'hidden lg:block'
          }`}
        >
          {activeCaseQuery.isLoading && selectedCaseId ? (
            <LoadingState message="Loading selected case workspace..." />
          ) : !activeCase ? (
            <div className="p-8 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-center text-sm text-[var(--text-secondary)]">
              Select a case from the queue or click &ldquo;New Case&rdquo; to begin dispatching.
            </div>
          ) : (
            <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-4 space-y-4 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[var(--border-subtle)]">
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <h1 className="text-xl font-extrabold">{activeCase.caseCode}</h1>
                    <SeverityBadge severity={activeCase.severity} />
                    <span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 font-mono">
                      v{activeCase.version}
                    </span>
                  </div>
                  <div className="text-xs text-[var(--text-secondary)] mt-0.5">
                    Opened {new Date(activeCase.createdAt).toLocaleString()} • Tracking: {activeCase.trackingCode}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHandoverModal(true)}
                  className="btn-touch px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] hover:border-[#0F7C86] text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-4 h-4" aria-hidden="true" />
                  <span>Handover Sheet</span>
                </button>
              </div>

              {conflictBanner && (
                <div
                  role="alert"
                  className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-400 text-amber-950 dark:text-amber-100 text-xs flex flex-wrap items-center justify-between gap-2 font-semibold"
                >
                  <span>{conflictBanner}</span>
                  <button
                    type="button"
                    onClick={() => activeCaseQuery.refetch()}
                    className="px-3 py-1.5 rounded-lg bg-amber-700 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reload Latest</span>
                  </button>
                </div>
              )}

              {/* Hospital > 90 days warning */}
              {activeCase.hospitalOver90Days && (
                <div className="p-2.5 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 text-amber-900 dark:text-amber-100 text-xs font-semibold flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>Assigned hospital verification data is over 90 days old or unverified. Confirm availability by phone.</span>
                </div>
              )}

              {/* Interactive Map (Click to set incident coordinates) */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[var(--text-secondary)]">
                  <span className="font-semibold flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-[#0F7C86]" />
                    Click anywhere on the map to set crash location coordinates
                  </span>
                  <span className="font-mono">
                    {editLat !== null && editLng !== null ? `${editLat.toFixed(4)}, ${editLng.toFixed(4)}` : 'No pin set'}
                  </span>
                </div>
                <EmergencyMap
                  center={[editLat ?? 21.2514, editLng ?? 81.6296]}
                  markers={mapMarkers}
                  heightClass="h-[260px]"
                  zoom={12}
                  onMapClick={(lat, lng) => {
                    setEditLat(lat);
                    setEditLng(lng);
                  }}
                />
              </div>

              {/* Status Progression Bar */}
              <div className="space-y-1.5">
                <div className="text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
                  Case Progression
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {STATUS_STEPS.map((st) => {
                    const active = activeCase.status === st.key;
                    return (
                      <button
                        key={st.key}
                        type="button"
                        disabled={patchCaseMutation.isPending}
                        onClick={() => handleSaveDetails({ status: st.key })}
                        className={`min-h-[44px] px-2.5 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                          active
                            ? 'bg-[#13253F] text-white border-[#13253F] shadow-sm'
                            : 'bg-[var(--bg-page)] border-[var(--border-subtle)] hover:border-[#0F7C86]'
                        }`}
                      >
                        {lang === 'hi' ? st.labelHi : st.labelEn}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Incident Editable Details */}
              <div className="grid sm:grid-cols-2 gap-3 text-xs">
                <div className="sm:col-span-2">
                  <label className="font-semibold block mb-1">Location / Highway Marker</label>
                  <input
                    type="text"
                    value={editLocation}
                    onChange={(e) => setEditLocation(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                  />
                </div>
                <div>
                  <label className="font-semibold block mb-1">City</label>
                  <input
                    type="text"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="font-semibold block mb-1">Severity</label>
                    <select
                      value={editSeverity}
                      onChange={(e) => setEditSeverity(e.target.value as CaseSeverityType)}
                      className="w-full min-h-[42px] px-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                    >
                      <option value="CRITICAL">Critical</option>
                      <option value="SERIOUS">Serious</option>
                      <option value="MINOR">Minor</option>
                    </select>
                  </div>
                  <div>
                    <label className="font-semibold block mb-1">Victims</label>
                    <input
                      type="number"
                      min={1}
                      value={editVictims}
                      onChange={(e) => setEditVictims(Number(e.target.value) || 1)}
                      className="w-full min-h-[42px] px-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                    />
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <label className="font-semibold block mb-1">Visible Condition</label>
                  <input
                    type="text"
                    value={editCondition}
                    onChange={(e) => setEditCondition(e.target.value)}
                    className="w-full min-h-[42px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="font-semibold block mb-1">Operator Notes</label>
                  <textarea
                    rows={2}
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    className="w-full p-2.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                  />
                </div>
                <div className="sm:col-span-2 flex flex-wrap items-center justify-between gap-2">
                  <label className="inline-flex items-center gap-2 font-semibold">
                    <input
                      type="checkbox"
                      checked={editNewborn}
                      onChange={(e) => setEditNewborn(e.target.checked)}
                    />
                    <span>Newborn / Neonatal Case</span>
                  </label>
                  <button
                    type="button"
                    disabled={patchCaseMutation.isPending}
                    onClick={() => handleSaveDetails()}
                    className="btn-touch px-5 py-2.5 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold cursor-pointer"
                  >
                    {patchCaseMutation.isPending ? 'Saving...' : 'Save Case Details'}
                  </button>
                </div>
              </div>

              {/* Pending Call Answer Confirmation Prompt */}
              {pendingCallConfirm && (
                <div className="p-3 rounded-xl bg-teal-50 dark:bg-teal-950/40 border border-teal-300 text-xs space-y-2">
                  <div className="font-bold">
                    Call logged to {pendingCallConfirm.targetName}. Confirm call outcome:
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        callMutation.mutate({
                          id: activeCase.id,
                          payload: {
                            mode: 'CONFIRM',
                            ...pendingCallConfirm,
                            answered: true,
                          },
                        });
                        setPendingCallConfirm(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Answered</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        callMutation.mutate({
                          id: activeCase.id,
                          payload: {
                            mode: 'CONFIRM',
                            ...pendingCallConfirm,
                            answered: false,
                          },
                        });
                        setPendingCallConfirm(null);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-rose-600 text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>No Answer / Busy</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Gemini Case Summary (PII-scrubbed, requires explicit dispatcher approval) */}
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="font-bold text-xs flex items-center gap-1.5">
                    <Sparkles className="w-4 h-4 text-[#0F7C86]" />
                    <span>Gemini Handover Summary (Non-PII Draft)</span>
                  </div>
                  <button
                    type="button"
                    disabled={aiSummaryMutation.isPending}
                    onClick={() => aiSummaryMutation.mutate(activeCase.id)}
                    className="px-3 py-1.5 rounded-lg bg-[#13253F] text-white text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {aiSummaryMutation.isPending ? 'Drafting...' : 'Draft Summary with Gemini'}
                  </button>
                </div>
                {aiPiiNotice && <div className="text-[11px] text-[var(--text-secondary)]">{aiPiiNotice}</div>}
                <textarea
                  rows={3}
                  value={editAiSummary}
                  onChange={(e) => setEditAiSummary(e.target.value)}
                  placeholder="Click Draft Summary or type handover notes here, edit as needed, then approve..."
                  className="w-full p-2.5 rounded-lg bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs"
                />
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold">
                    {activeCase.aiSummaryApproved ? 'Approved & Saved' : 'Pending Dispatcher Approval'}
                  </span>
                  <button
                    type="button"
                    disabled={!editAiSummary.trim() || patchCaseMutation.isPending}
                    onClick={() =>
                      handleSaveDetails({
                        aiSummary: editAiSummary.trim(),
                        aiSummaryApproved: true,
                      })
                    }
                    className="px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                  >
                    Approve &amp; Save Summary
                  </button>
                </div>
              </div>

              {/* Add Timeline Note */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!newTimelineNote.trim()) return;
                  noteMutation.mutate({ id: activeCase.id, note: newTimelineNote.trim() });
                }}
                className="flex gap-2"
              >
                <input
                  type="text"
                  value={newTimelineNote}
                  onChange={(e) => setNewTimelineNote(e.target.value)}
                  placeholder="Add timestamped timeline note..."
                  className="flex-1 min-h-[42px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs"
                />
                <button
                  type="submit"
                  disabled={noteMutation.isPending}
                  className="px-4 min-h-[42px] rounded-xl bg-[#13253F] text-white text-xs font-bold cursor-pointer"
                >
                  Log Note
                </button>
              </form>
            </div>
          )}
        </section>

        {/* RIGHT COLUMN: TOP 3 AMBULANCES & TOP 3 HOSPITALS */}
        <section
          aria-label="Ranked Top 3 Ambulances and Hospitals"
          className={`lg:col-span-4 space-y-4 ${
            mobileSection === 'options' ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Top 3 Ranked Ambulances */}
          <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-sm flex items-center gap-1.5">
                <Ambulance className="w-4 h-4 text-[#D93F45]" />
                <span>Top 3 Ranked Ambulances</span>
              </h2>
              <span className="text-[11px] text-[var(--text-secondary)]">50% Dist • 25% Cat • 15% Avail • 10% Fresh</span>
            </div>

            <div className="space-y-2.5">
              {(activeCaseQuery.data?.recommendedAmbulances ?? []).slice(0, 3).map((a: any) => {
                const isAssigned = activeCase?.assignedAmbulanceId === a.id;
                return (
                  <div
                    key={a.id}
                    className={`p-3 rounded-xl border space-y-2 text-xs ${
                      isAssigned
                        ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-page)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-extrabold text-sm">{a.name}</div>
                        <div className="text-[var(--text-secondary)]">
                          {a.category} • {a.distanceKm?.toFixed(1)} km straight-line
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[#13253F] text-white font-bold">
                        {Math.round(a.ranking.score * 100)}%
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{a.ranking.reason}</div>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <RecordStatusBadge
                        status={a.ranking.isStale ? 'STALE' : a.availability}
                        label={a.ranking.isStale ? 'Stale' : a.availability}
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleCallTrigger({
                            targetType: 'AMBULANCE',
                            targetId: a.id,
                            targetName: a.name,
                            phone: a.phoneControl,
                            isSample: a.isSample,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#0F7C86] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>{a.isSample ? 'Log Call (Sample)' : `Call ${a.phoneControl}`}</span>
                      </button>
                      {activeCase && (
                        <button
                          type="button"
                          onClick={() =>
                            handleSaveDetails({
                              assignedAmbulanceId: a.id,
                              status: activeCase.status === 'NEW' ? 'AMBULANCE_CONTACTED' : activeCase.status,
                            })
                          }
                          className={`px-2.5 py-1.5 rounded-lg font-bold cursor-pointer ${
                            isAssigned
                              ? 'bg-emerald-600 text-white'
                              : 'border border-[#0F7C86] text-[#0F7C86] dark:text-[#38BDF8]'
                          }`}
                        >
                          {isAssigned ? 'Assigned' : 'Assign'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top 3 Ranked Hospitals */}
          <div className="bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-extrabold text-sm flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-[#0F7C86]" />
                <span>Top 3 Ranked Hospitals</span>
              </h2>
              <span className="text-[11px] text-[var(--text-secondary)]">50% Readiness • 50% Dist</span>
            </div>

            <div className="space-y-2.5">
              {(activeCaseQuery.data?.recommendedHospitals ?? []).slice(0, 3).map((h: any) => {
                const isAssigned = activeCase?.assignedHospitalId === h.id;
                return (
                  <div
                    key={h.id}
                    className={`p-3 rounded-xl border space-y-2 text-xs ${
                      isAssigned
                        ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/30'
                        : 'border-[var(--border-subtle)] bg-[var(--bg-page)]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="font-extrabold text-sm">{h.name}</div>
                        <div className="text-[var(--text-secondary)]">
                          {h.city} • {h.distanceKm?.toFixed(1)} km straight-line • {h.traumaLevel.replace('_', ' ')}
                        </div>
                      </div>
                      <span className="px-2 py-0.5 rounded-full bg-[#0F7C86] text-white font-bold">
                        {Math.round(h.ranking.finalRankScore * 100)}%
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--text-secondary)]">{h.ranking.reason}</div>
                    {h.over90DaysOld && (
                      <div className="px-2 py-1 rounded bg-amber-100 dark:bg-amber-950/50 text-amber-900 dark:text-amber-100 text-[11px] font-semibold">
                        Warning: Record verification &gt; 90 days old
                      </div>
                    )}
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      <button
                        type="button"
                        onClick={() =>
                          handleCallTrigger({
                            targetType: 'HOSPITAL',
                            targetId: h.id,
                            targetName: h.name,
                            phone: h.phoneEmergency || h.phoneMain,
                            isSample: h.isSample,
                          })
                        }
                        className="px-2.5 py-1.5 rounded-lg bg-[#0F7C86] text-white font-bold inline-flex items-center gap-1 cursor-pointer"
                      >
                        <PhoneCall className="w-3.5 h-3.5" />
                        <span>{h.isSample ? 'Log Call (Sample)' : `Call ${h.phoneEmergency || h.phoneMain}`}</span>
                      </button>
                      {activeCase && (
                        <button
                          type="button"
                          onClick={() => handleSaveDetails({ assignedHospitalId: h.id })}
                          className={`px-2.5 py-1.5 rounded-lg font-bold cursor-pointer ${
                            isAssigned
                              ? 'bg-emerald-600 text-white'
                              : 'border border-[#0F7C86] text-[#0F7C86] dark:text-[#38BDF8]'
                          }`}
                        >
                          {isAssigned ? 'Assigned' : 'Assign'}
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* 3. BOTTOM COMMAND DOCK TABS */}
      <section
        aria-label="Dispatcher Bottom Command Dock"
        className={`bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-4 space-y-4 ${
          mobileSection === 'dock' ? 'block' : 'hidden lg:block'
        }`}
      >
        <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-3">
          {[
            { id: 'contacts', label: 'Emergency Contacts', icon: PhoneCall },
            { id: 'medicines', label: 'Medicine Guidance', icon: Pill },
            { id: 'history', label: 'Timestamped Case History', icon: History },
            { id: 'stats', label: "Today's Statistics", icon: Activity },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setDockTab(tab.id as any)}
                className={`btn-touch px-4 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-2 cursor-pointer ${
                  dockTab === tab.id
                    ? 'bg-[#13253F] text-white'
                    : 'bg-[var(--bg-page)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {dockTab === 'contacts' && (
          <div className="space-y-3">
            <input
              type="search"
              value={contactsFilter}
              onChange={(e) => setContactsFilter(e.target.value)}
              placeholder="Search 112, Police, Highway, Blood Bank, Poison..."
              className="w-full max-w-md min-h-[42px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm"
            />
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {(contactsQuery.data?.items ?? []).slice(0, 12).map((c: any) => (
                <div key={c.id} className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs space-y-1.5">
                  <div className="font-bold">{c.organisation}</div>
                  <div className="text-[var(--text-secondary)]">{c.areaCovered} • {c.hours}</div>
                  <div className="flex items-center justify-between pt-1">
                    <span className="font-extrabold text-sm text-[#D93F45]">{c.phonePrimary}</span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCallTrigger({
                          targetType: 'CONTACT',
                          targetId: c.id,
                          targetName: c.organisation,
                          phone: c.phonePrimary,
                          isSample: c.isSample,
                        })
                      }
                      className="px-2.5 py-1 rounded-lg bg-[#0F7C86] text-white font-bold cursor-pointer"
                    >
                      {c.isSample ? 'Sample' : 'Call & Log'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {dockTab === 'medicines' && (
          <div className="space-y-3">
            <div className="text-xs font-semibold text-amber-800 dark:text-amber-200">
              Educational dispatcher reference only — not medical advice or prescription.
            </div>
            <input
              type="search"
              value={medFilter}
              onChange={(e) => setMedFilter(e.target.value)}
              placeholder="Filter medicine or supply entry..."
              className="w-full max-w-md min-h-[42px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm"
            />
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {(medicinesQuery.data?.items ?? []).slice(0, 9).map((m: any) => (
                <div key={m.id} className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs space-y-1">
                  <div className="font-bold text-sm">{m.name}</div>
                  <div className="text-[var(--text-secondary)]">{m.purpose}</div>
                  <div className="text-[11px] font-semibold text-amber-700 dark:text-amber-300">
                    Avoid: {m.whoShouldAvoid}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {dockTab === 'history' && (
          <div className="space-y-2 max-h-72 overflow-y-auto">
            {activeCase?.actions.length ? (
              activeCase.actions.map((a) => (
                <div
                  key={a.id}
                  className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-xs flex flex-wrap justify-between gap-2"
                >
                  <div>
                    <span className="font-extrabold text-[#0F7C86] dark:text-[#38BDF8] mr-2">
                      [{a.actionType}]
                    </span>
                    <span>{a.details}</span>
                  </div>
                  <div className="text-[var(--text-secondary)] font-mono">
                    {new Date(a.createdAt).toLocaleString('en-IN')}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-sm text-[var(--text-secondary)]">No recorded actions yet for this case.</div>
            )}
          </div>
        )}

        {dockTab === 'stats' && stats && (
          <div className="grid lg:grid-cols-2 gap-4 items-center">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-secondary)]">Cases Today</div>
                <div className="text-2xl font-extrabold">{stats.totalToday}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-secondary)]">Active Queue</div>
                <div className="text-2xl font-extrabold text-[#0F7C86]">{stats.activeCount}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-secondary)]">Critical Active</div>
                <div className="text-2xl font-extrabold text-[#D93F45]">{stats.criticalCount}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <div className="text-xs text-[var(--text-secondary)]">Closed Today</div>
                <div className="text-2xl font-extrabold text-emerald-600">{stats.closedTodayCount}</div>
              </div>
              <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] sm:col-span-2">
                <div className="text-xs text-[var(--text-secondary)]">Avg Time to Ambulance Contact</div>
                <div className="text-2xl font-extrabold">
                  {stats.avgMinutesToAmbulanceContact !== null
                    ? `${stats.avgMinutesToAmbulanceContact} min`
                    : 'N/A today'}
                </div>
              </div>
            </div>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 11 }} />
                  <Tooltip />
                  <Bar dataKey="value" fill="#0F7C86" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        )}
      </section>

      {/* Printable Handover Sheet Modal */}
      {showHandoverModal && activeCase && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto"
        >
          <div className="bg-white text-slate-900 max-w-2xl w-full rounded-2xl p-6 space-y-4 shadow-2xl">
            <div className="flex items-start justify-between border-b pb-3">
              <div>
                <h2 className="text-xl font-extrabold">Emergency Case Handover Sheet — {activeCase.caseCode}</h2>
                <p className="text-xs text-slate-600">
                  Generated {new Date().toLocaleString('en-IN')} • Dispatcher Panel Prototype
                </p>
              </div>
              <div className="flex gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3.5 py-2 rounded-xl bg-[#13253F] text-white text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>Print</span>
                </button>
                <button
                  type="button"
                  onClick={() => setShowHandoverModal(false)}
                  className="px-3.5 py-2 rounded-xl border border-slate-300 text-xs font-bold cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div><strong>Severity:</strong> {activeCase.severity}</div>
              <div><strong>Status:</strong> {activeCase.status}</div>
              <div><strong>Victims:</strong> {activeCase.victimCount} {activeCase.isNewborn ? '(Newborn)' : ''}</div>
              <div><strong>Location:</strong> {activeCase.locationText}</div>
              <div><strong>Condition:</strong> {activeCase.visibleCondition || 'Not recorded'}</div>
              <div><strong>Assigned Ambulance:</strong> {activeCase.assignedAmbulance?.name || 'Pending'}</div>
              <div className="col-span-2"><strong>Receiving Hospital:</strong> {activeCase.assignedHospital?.name || 'Pending'}</div>
            </div>
            <div className="p-3 rounded-xl bg-slate-100 text-sm">
              <strong>Approved Handover Summary:</strong>
              <p className="mt-1">{activeCase.aiSummary || 'No summary approved yet.'}</p>
            </div>
            <div className="space-y-1">
              <div className="font-bold text-sm">Timestamped Action Log</div>
              {activeCase.actions.map((a) => (
                <div key={a.id} className="text-xs border-b py-1 flex justify-between gap-2">
                  <span><strong>{a.actionType}:</strong> {a.details}</span>
                  <span className="font-mono shrink-0">{new Date(a.createdAt).toLocaleTimeString('en-IN')}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
