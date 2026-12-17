import React, { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  PhoneCall,
  Search,
  MapPin,
  Mic,
  MicOff,
  Building2,
  Ambulance,
  Phone,
  HeartPulse,
  Copy,
  Check,
  Navigation,
  ExternalLink,
  AlertTriangle,
  Sparkles,
  ArrowRight,
  Clock,
  ShieldCheck,
  Globe,
  Mail,
  HeartHandshake,
  Info,
  X,
  Compass,
  Bed,
  Accessibility,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingState, ErrorState } from '../components/StateViews';
import { SosHelperModal } from '../components/SosHelperModal';

interface OsmHospitalItem {
  id: string;
  name: string;
  address: string;
  city: string;
  district: string | null;
  state: string | null;
  postcode: string | null;
  lat: number;
  lng: number;
  distanceKm: number;
  bearing: string;
  phone: string | null;
  email: string | null;
  website: string | null;
  operator: string | null;
  operatorType: string | null;
  beds: string | null;
  wheelchair: string | null;
  openingHours: string | null;
  emergencyYes: boolean;
  osmUrl: string;
  source: string;
}

interface LocationSearchResponse {
  resolvedLocation: {
    query: string;
    displayName: string;
    city: string;
    state: string;
    lat: number;
    lng: number;
    source: string;
  } | null;
  unresolvedNotice?: string;
  hospitals: any[];
  osmHospitals: OsmHospitalItem[];
  ambulances: any[];
  contacts: any[];
}

interface SmartSearchResponse {
  query: string;
  parsedIntent: {
    intent: string;
    city: string | null;
    needs: string[];
    language: 'en' | 'hi';
    urgent: boolean;
  };
  usedGemini: boolean;
  geminiConfigured?: boolean;
  urgent112Banner: boolean;
  urgentFirstAidGuides: Array<{
    id: string;
    title: string;
    titleHi: string;
    steps: string[];
  }>;
  summary: string;
  resolvedLocation: {
    displayName: string;
    city: string;
    state: string;
    lat: number;
    lng: number;
  } | null;
  hospitals: any[];
  osmHospitals: OsmHospitalItem[];
  contacts: any[];
  medicines: any[];
  suggestions: Array<{ label: string; route: string }>;
}

const QUICK_INDIA_CITIES = [
  'Raipur',
  'Bhilai',
  'Durg',
  'Bilaspur',
  'Mumbai',
  'New Delhi',
  'Bengaluru',
  'Hyderabad',
  'Chennai',
  'Kolkata',
  'Pune',
  'Lucknow',
  'Jaipur',
  'Bhopal',
  'Patna',
  'Chandigarh',
];

const URGENT_CLIENT_WORDS = [
  'bleeding',
  'khoon',
  'unconscious',
  'behosh',
  'accident',
  'crash',
  'durghatna',
  'burn',
  'fracture',
  'head injury',
  'खून',
  'बेहोश',
  'दुर्घटना',
];

export function HomePage() {
  const { t, lang } = useLanguage();

  const [areaInput, setAreaInput] = useState('');
  const [activeSearchQuery, setActiveSearchQuery] = useState<string>('Raipur');
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMessage, setGeoMessage] = useState<string | null>(null);
  const [voiceActive, setVoiceActive] = useState(false);
  const [voiceMessage, setVoiceMessage] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [smartResult, setSmartResult] = useState<SmartSearchResponse | null>(null);
  const [selectedOsmHospital, setSelectedOsmHospital] = useState<OsmHospitalItem | null>(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean((window as any).SpeechRecognition || (window as any).webkitSpeechRecognition);

  const clientUrgentMatch = URGENT_CLIENT_WORDS.some((w) =>
    areaInput.toLowerCase().includes(w)
  );

  const locationQuery = useQuery({
    queryKey: ['home-location-search', activeSearchQuery, gpsCoords?.lat, gpsCoords?.lng],
    enabled: !smartResult,
    queryFn: () => {
      const params = new URLSearchParams({ includeOsm: 'true', includeSample: 'false' });
      if (gpsCoords && !activeSearchQuery) {
        params.set('lat', String(gpsCoords.lat));
        params.set('lng', String(gpsCoords.lng));
      } else {
        params.set('q', activeSearchQuery || 'Raipur');
      }
      return apiFetch<LocationSearchResponse>(`/api/location/search?${params.toString()}`);
    },
  });

  const smartSearchMutation = useMutation({
    mutationFn: (q: string) =>
      apiFetch<SmartSearchResponse>('/api/search', {
        method: 'POST',
        body: JSON.stringify({
          query: q,
          lat: gpsCoords?.lat,
          lng: gpsCoords?.lng,
          preferredLanguage: lang,
          includeSample: false,
        }),
      }),
    onSuccess: (data) => {
      setSmartResult(data);
      if (data.resolvedLocation) {
        setGpsCoords({
          lat: data.resolvedLocation.lat,
          lng: data.resolvedLocation.lng,
        });
      }
    },
  });

  const contactsQuery = useQuery({
    queryKey: ['home-essential-contacts'],
    queryFn: () => apiFetch<{ count: number; items: any[] }>('/api/contacts?includeSample=false'),
  });

  useEffect(() => {
    if (locationQuery.data?.resolvedLocation) {
      setGpsCoords({
        lat: locationQuery.data.resolvedLocation.lat,
        lng: locationQuery.data.resolvedLocation.lng,
      });
    }
  }, [locationQuery.data?.resolvedLocation]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = areaInput.trim() || resolvedLoc?.city || activeSearchQuery || 'Raipur';
    if (!areaInput.trim()) {
      setAreaInput(cleaned);
    }
    setGeoMessage(null);
    smartSearchMutation.mutate(cleaned);
  };

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoMessage('Location is unavailable on this device. Please type your city or area name.');
      return;
    }
    setGeoMessage('Checking GPS location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setSmartResult(null);
        setActiveSearchQuery('');
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoMessage('Location found. Showing hospitals near your GPS coordinates.');
      },
      () => {
        setGeoMessage('Location permission denied. Type your area, city, or PIN code above.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleVoiceInput = () => {
    const SpeechRec = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceMessage('Voice input is unavailable in this browser. Please type your location.');
      return;
    }
    try {
      const rec = new SpeechRec();
      rec.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      setVoiceActive(true);
      setVoiceMessage('Listening...');
      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || '';
        setAreaInput(transcript);
        if (transcript.trim()) {
          smartSearchMutation.mutate(transcript.trim());
        }
        setVoiceActive(false);
        setVoiceMessage(null);
      };
      rec.onerror = () => {
        setVoiceActive(false);
        setVoiceMessage('Could not capture voice. Please type your location.');
      };
      rec.onend = () => setVoiceActive(false);
      rec.start();
    } catch {
      setVoiceActive(false);
      setVoiceMessage('Voice input unavailable. Please type your location.');
    }
  };

  const copyPhone = async (id: string, num: string) => {
    try {
      await navigator.clipboard.writeText(num);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const nationalHelplines =
    contactsQuery.data?.items.filter((c) => !c.isSample).slice(0, 12) ?? [];

  const activeData = smartResult ?? locationQuery.data;
  const resolvedLoc = activeData?.resolvedLocation ?? null;
  const dbHospitals = activeData?.hospitals?.slice(0, 9) ?? [];
  const osmHospitals = activeData?.osmHospitals?.slice(0, 6) ?? [];

  return (
    <div className="space-y-8">
      {/* 1. HERO EMERGENCY COMMAND BANNER */}
      <section
        aria-labelledby="emergency-112-title"
        className="animate-fade-up hero-command-bg rounded-3xl text-white p-6 sm:p-8 shadow-xl relative overflow-hidden"
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 border border-white/15 text-xs font-bold tracking-wide uppercase text-teal-100">
              <span className="w-2 h-2 rounded-full bg-emerald-400 live-dot-pulse" aria-hidden="true" />
              <ShieldCheck className="w-4 h-4 text-emerald-300" aria-hidden="true" />
              <span>{t('Pan-India Road Crash & Emergency Portal', 'पूरे भारत के लिए आपातकालीन सहायता')}</span>
            </div>
            <h1 id="emergency-112-title" className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-[1.12]">
              {t('Instant Emergency Help & ', 'तुरंत आपातकालीन मदद और ')}
              <span className="bg-gradient-to-r from-teal-300 via-sky-200 to-emerald-300 bg-clip-text text-transparent">
                {t('Verified Hospitals Across India', 'पूरे भारत के प्रमाणित अस्पताल')}
              </span>
            </h1>
            <p className="text-slate-200 text-base sm:text-lg">
              {t(
                'Call 112 immediately in a crash. Type any city, area, or PIN code below to locate nearby hospitals, directions, and official Indian helplines.',
                'दुर्घटना में तुरंत 112 पर कॉल करें। नजदीकी अस्पताल, दिशा-निर्देश और सरकारी हेल्पलाइन देखने के लिए नीचे अपना शहर या क्षेत्र लिखें।'
              )}
            </p>
            <div className="flex flex-wrap gap-3 pt-1">
              <SosHelperModal
                initialLocationText={resolvedLoc?.displayName || activeSearchQuery}
                initialCoords={gpsCoords}
              />
              <Link
                to="/request-help"
                className="btn-touch inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold text-sm"
              >
                <span>{t('Demo Request Form', 'डेमो सहायता फॉर्म')}</span>
              </Link>
            </div>
          </div>

          <a
            href="tel:112"
            className="emergency-beacon btn-touch flex items-center justify-center gap-3.5 px-8 py-6 rounded-2xl bg-[#D93F45] hover:bg-[#c32f35] text-white text-2xl font-extrabold shadow-2xl shrink-0"
          >
            <PhoneCall className="w-8 h-8" aria-hidden="true" />
            <div className="text-left">
              <div className="leading-none">CALL 112</div>
              <div className="text-xs font-semibold text-red-100 mt-1">
                {t('Police • Ambulance • Fire', 'पुलिस • एम्बुलेंस • दमकल')}
              </div>
            </div>
          </a>
        </div>
      </section>

      {/* 2. SLEEK UNIFIED INDIA LOCATION + GEMINI SEARCH CARD */}
      <section
        aria-labelledby="india-location-search-title"
        className="animate-fade-up stagger-1 card-elevated rounded-2xl p-5 sm:p-6 -mt-4 space-y-4"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 id="india-location-search-title" className="text-xl font-extrabold">
              {t('Find Nearby Hospitals & Emergency Help', 'नजदीकी अस्पताल और सहायता खोजें')}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {t(
                'Just type your area, city, or PIN code anywhere in India (English, Hindi, or Hinglish).',
                'भारत में कहीं भी अपना क्षेत्र, शहर या पिन कोड लिखें।'
              )}
            </p>
          </div>
          <Link
            to={`/search?q=${encodeURIComponent(resolvedLoc?.city || areaInput.trim() || activeSearchQuery)}`}
            className="inline-flex items-center gap-1.5 text-sm font-bold text-[#0F7C86] dark:text-[#38BDF8] hover:underline shrink-0"
          >
            <span>{t('Map & Advanced Filters', 'नक्शा व फ़िल्टर')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <form onSubmit={handleSearchSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 flex items-center">
            <Search
              className="w-5 h-5 text-[var(--text-secondary)] absolute left-4 pointer-events-none"
              aria-hidden="true"
            />
            <input
              type="search"
              value={areaInput}
              onChange={(e) => setAreaInput(e.target.value)}
              aria-label="Type your location, area, city, or PIN code in India"
              placeholder={t(
                'Type area or city (e.g. Supela Bhilai, Andheri Mumbai, Connaught Place Delhi, 492001)...',
                'क्षेत्र या शहर लिखें (जैसे सुपेला भिलाई, रायपुर, मुंबई, दिल्ली)...'
              )}
              className="w-full min-h-[54px] pl-12 pr-12 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-base font-medium"
            />
            <button
              type="button"
              onClick={handleVoiceInput}
              aria-label={speechSupported ? 'Voice search' : 'Voice search unavailable'}
              title={speechSupported ? 'Speak your location' : 'Voice input unavailable in this browser'}
              className={`absolute right-2.5 p-2 rounded-lg cursor-pointer ${
                voiceActive
                  ? 'bg-[#D93F45] text-white'
                  : 'text-[var(--text-secondary)] hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              {speechSupported ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
            </button>
          </div>

          <button
            type="submit"
            disabled={smartSearchMutation.isPending}
            className="btn-touch px-7 py-3 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold cursor-pointer shrink-0 shadow-sm disabled:opacity-60"
          >
            {smartSearchMutation.isPending
              ? t('Searching...', 'खोज रहे हैं...')
              : t('Search', 'खोजें')}
          </button>

          <button
            type="button"
            onClick={handleUseMyLocation}
            className="btn-touch inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[#0F7C86] text-[#0F7C86] dark:text-[#38BDF8] font-bold hover:bg-teal-50 dark:hover:bg-teal-950/40 cursor-pointer shrink-0"
          >
            <MapPin className="w-5 h-5" aria-hidden="true" />
            <span>{t('Near Me', 'मेरा स्थान')}</span>
          </button>
        </form>

        {(geoMessage || voiceMessage) && (
          <div className="text-sm font-medium text-amber-800 dark:text-amber-200 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{geoMessage || voiceMessage}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-[var(--text-secondary)]">
            {t('Cities:', 'शहर:')}
          </span>
          {QUICK_INDIA_CITIES.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => {
                setAreaInput(city);
                setSmartResult(null);
                setGeoMessage(null);
                setActiveSearchQuery(city);
              }}
              className={`px-3.5 py-1.5 rounded-full text-sm font-semibold border cursor-pointer transition-colors ${
                (resolvedLoc?.city || activeSearchQuery).toLowerCase() === city.toLowerCase()
                  ? 'bg-[#13253F] text-white border-[#13253F]'
                  : 'bg-[var(--bg-page)] border-[var(--border-subtle)] hover:border-[#0F7C86]'
              }`}
            >
              {city}
            </button>
          ))}
        </div>
      </section>

      {/* Instant Urgent Alert Banner when urgent keywords appear */}
      {(clientUrgentMatch || smartResult?.urgent112Banner) && (
        <section
          role="alert"
          className="animate-fade-up p-5 rounded-2xl bg-red-50 dark:bg-red-950/50 border-2 border-[#D93F45] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 font-extrabold text-lg text-[#D93F45] dark:text-red-300">
              <AlertTriangle className="w-6 h-6 shrink-0" aria-hidden="true" />
              <span>Urgent Emergency Detected — Call 112 Immediately</span>
            </div>
            <div className="flex gap-2">
              <a
                href="tel:112"
                className="btn-touch inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#D93F45] text-white font-extrabold text-sm"
              >
                <PhoneCall className="w-4 h-4" aria-hidden="true" />
                <span>Call 112</span>
              </a>
              <Link
                to="/first-aid"
                className="btn-touch inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#13253F] text-white font-bold text-sm"
              >
                <HeartPulse className="w-4 h-4" aria-hidden="true" />
                <span>First-Aid Steps</span>
              </Link>
            </div>
          </div>
          {smartResult?.urgentFirstAidGuides && smartResult.urgentFirstAidGuides.length > 0 && (
            <div className="grid sm:grid-cols-2 gap-3">
              {smartResult.urgentFirstAidGuides.slice(0, 2).map((g) => (
                <div
                  key={g.id}
                  className="p-3.5 rounded-xl bg-white dark:bg-[#132033] border border-red-200 dark:border-red-800 text-sm space-y-1.5"
                >
                  <div className="font-extrabold">{lang === 'hi' ? g.titleHi : g.title}</div>
                  <ol className="list-decimal pl-5 space-y-0.5">
                    {(g.steps ?? []).slice(0, 3).map((s, idx) => (
                      <li key={idx}>{s}</li>
                    ))}
                  </ol>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Gemini Summary Card when smart search was invoked */}
      {smartResult && (
        <section
          aria-label="Search Summary"
          className="animate-fade-up card-elevated rounded-2xl p-5 border-l-4 border-l-[#0F7C86] space-y-2.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 font-extrabold text-base">
              <Sparkles className="w-5 h-5 text-[#0F7C86]" aria-hidden="true" />
              <span>{smartResult.usedGemini ? 'Gemini AI Summary' : 'Search Summary'}</span>
            </div>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <StatusBadge tone="info" label={`Intent: ${smartResult.parsedIntent?.intent ?? 'hospital'}`} icon="activity" />
              {smartResult.parsedIntent?.city && (
                <StatusBadge tone="verified" label={smartResult.parsedIntent.city} />
              )}
            </div>
          </div>
          <p className="text-base leading-relaxed">{smartResult.summary}</p>
          {(smartResult.medicines ?? []).length > 0 && (
            <div className="grid sm:grid-cols-2 gap-3 pt-2">
              {(smartResult.medicines ?? []).map((m) => (
                <div
                  key={m.id}
                  className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] space-y-1"
                >
                  <div className="font-bold text-sm">{m.name}</div>
                  <p className="text-xs text-[var(--text-secondary)]">{m.cautions}</p>
                  <Link to="/medicines" className="text-xs font-bold text-[#0F7C86] underline">
                    Open in Medicine Guide →
                  </Link>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* 3. FOUR CLEAN EMERGENCY SHORTCUTS */}
      <section aria-label={t('Emergency shortcuts', 'आपातकालीन शॉर्टकट')}>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          {[
            {
              to: `/search?tab=hospitals&q=${encodeURIComponent(resolvedLoc?.city || activeSearchQuery)}`,
              title: t('Hospitals', 'अस्पताल'),
              sub: t('All India + Map', 'भारत भर में + नक्शा'),
              Icon: Building2,
              accent: 'bg-teal-50 dark:bg-teal-950/60 text-[#0F7C86] dark:text-teal-300',
            },
            {
              to: `/search?tab=ambulances&q=${encodeURIComponent(resolvedLoc?.city || activeSearchQuery)}`,
              title: t('Ambulance', 'एम्बुलेंस'),
              sub: t('108 & Local Services', '108 और स्थानीय सेवा'),
              Icon: Ambulance,
              accent: 'bg-red-50 dark:bg-red-950/60 text-[#D93F45]',
            },
            {
              to: '/contacts',
              title: t('Emergency Numbers', 'आपातकालीन नंबर'),
              sub: t('All Official Helplines', 'सभी राष्ट्रीय हेल्पलाइन'),
              Icon: Phone,
              accent: 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300',
            },
            {
              to: '/first-aid',
              title: t('First Aid Guide', 'प्राथमिक उपचार'),
              sub: t('Do & Do Not Steps', 'जरूरी प्राथमिक कदम'),
              Icon: HeartPulse,
              accent: 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300',
            },
          ].map(({ to, title, sub, Icon, accent }, idx) => (
            <Link
              key={title}
              to={to}
              className={`animate-fade-up stagger-${idx + 1} card-elevated card-interactive btn-touch p-4 sm:p-5 rounded-2xl flex items-center gap-3.5 group`}
            >
              <div className={`w-12 h-12 rounded-xl ${accent} flex items-center justify-center shrink-0 transition-transform group-hover:scale-105`}>
                <Icon className="w-6 h-6" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="font-extrabold text-base truncate group-hover:text-[#0F7C86] transition-colors">
                  {title}
                </div>
                <div className="text-xs sm:text-sm text-[var(--text-secondary)] truncate">{sub}</div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. HOSPITALS NEAR SEARCHED INDIAN LOCATION (RICH DETAILS) */}
      <section aria-labelledby="nearest-results-heading" className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 id="nearest-results-heading" className="text-2xl font-extrabold tracking-tight">
              {resolvedLoc
                ? `Hospitals near ${resolvedLoc.city}`
                : 'Hospitals Near Your Location'}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {resolvedLoc?.displayName
                ? `${resolvedLoc.displayName} • Straight-line Haversine distance & compass direction (not road travel time)`
                : 'Straight-line Haversine distance (not road travel time)'}
            </p>
          </div>
          <Link
            to={`/search?q=${encodeURIComponent(resolvedLoc?.city || activeSearchQuery)}`}
            className="btn-touch inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#13253F] hover:bg-[#1b3459] text-white font-bold text-sm"
          >
            <span>View Map &amp; Filters</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        {(locationQuery.isLoading || smartSearchMutation.isPending) && (
          <LoadingState message="Finding hospitals and facility details in this area..." />
        )}
        {(locationQuery.isError || smartSearchMutation.isError) && (
          <ErrorState
            message={
              smartSearchMutation.error?.message ||
              locationQuery.error?.message ||
              'Search failed'
            }
            onRetry={() => {
              if (smartSearchMutation.isError && areaInput.trim()) {
                smartSearchMutation.mutate(areaInput.trim());
              } else {
                locationQuery.refetch();
              }
            }}
          />
        )}

        {activeData && (
          <div className="space-y-6">
            {/* Verified Official Hospitals with Phone, Email, Website & Capabilities */}
            {dbHospitals.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h3 className="text-lg font-extrabold flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" aria-hidden="true" />
                    <span>Verified Hospitals with Official Contact &amp; Trauma Details</span>
                  </h3>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {dbHospitals.map((h, idx) => (
                    <article
                      key={h.id}
                      className={`animate-fade-up stagger-${Math.min(idx + 1, 6)} card-elevated card-interactive p-5 rounded-2xl flex flex-col justify-between gap-4 border-t-4 border-t-[#0F7C86]`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[#0F7C86] dark:text-teal-200 text-xs font-extrabold">
                            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {typeof h.distanceKm === 'number'
                                ? `${h.distanceKm.toFixed(1)} km straight-line`
                                : h.city}
                            </span>
                          </span>
                          <StatusBadge
                            tone={
                              h.sourceTrust?.isAuthorised
                                ? 'verified'
                                : h.verificationStatus === 'VERIFIED'
                                  ? 'verified'
                                  : 'warning'
                            }
                            label={
                              h.sourceTrust?.isAuthorised
                                ? h.sourceTrust.tier === 'GOV_STATUTORY'
                                  ? 'Authorised Govt / AIIMS'
                                  : 'Official Hospital Portal'
                                : (h.verificationStatus || 'VERIFIED').replace('_', ' ')
                            }
                          />
                        </div>

                        <h4 className="font-extrabold text-lg leading-snug">{h.name}</h4>
                        <p className="text-sm text-[var(--text-secondary)]">{h.address}</p>
                        {h.sourceTrust?.domain && !h.isSample && (
                          <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                            Source verified: {h.sourceTrust.domain}
                          </div>
                        )}

                        <div className="flex flex-wrap gap-1.5 text-xs">
                          <span className="px-2 py-0.5 rounded bg-[#13253F] text-white font-bold">
                            {(h.traumaLevel || 'NONE').replace('_', ' ')}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-[var(--bg-page)] border border-[var(--border-subtle)] font-semibold">
                            {(h.type || 'HOSPITAL').replace('_', ' ')}
                          </span>
                          {h.hasIcu && (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 font-bold">
                              ICU
                            </span>
                          )}
                          {h.hasCt && (
                            <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 font-bold">
                              CT Scan
                            </span>
                          )}
                          {h.hasBloodBank && (
                            <span className="px-2 py-0.5 rounded bg-red-50 dark:bg-red-950/60 text-[#D93F45] font-bold">
                              Blood Bank
                            </span>
                          )}
                          {h.acceptsAyushman && (
                            <span className="px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950/60 text-[#0F7C86] dark:text-teal-200 font-bold">
                              Ayushman Bharat
                            </span>
                          )}
                        </div>

                        <div className="text-xs text-[var(--text-secondary)] space-y-1 pt-1">
                          <div>
                            <strong>Emergency / Main:</strong>{' '}
                            {h.phoneEmergency || h.phoneMain}
                            {h.phoneEmergency && h.phoneMain !== h.phoneEmergency
                              ? ` • ${h.phoneMain}`
                              : ''}
                          </div>
                          {h.email && (
                            <div className="truncate">
                              <strong>Email:</strong> {h.email}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
                        <div className="flex flex-wrap gap-2">
                          <a
                            href={`tel:${h.phoneEmergency || h.phoneMain}`}
                            className="btn-touch flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white text-sm font-bold"
                          >
                            <PhoneCall className="w-4 h-4" aria-hidden="true" />
                            <span>Call</span>
                          </a>
                          {h.email && (
                            <a
                              href={`mailto:${h.email}`}
                              className="btn-touch inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[var(--border-subtle)] text-sm font-semibold hover:border-[#0F7C86]"
                              aria-label={`Email ${h.name}`}
                            >
                              <Mail className="w-4 h-4" aria-hidden="true" />
                            </a>
                          )}
                          {h.website && (
                            <a
                              href={h.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="btn-touch inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[var(--border-subtle)] text-sm font-semibold hover:border-[#0F7C86]"
                              aria-label={`Official website for ${h.name}`}
                            >
                              <Globe className="w-4 h-4" aria-hidden="true" />
                            </a>
                          )}
                          <Link
                            to={`/hospitals/${h.id}`}
                            className="btn-touch flex-1 inline-flex items-center justify-center rounded-xl bg-[#13253F] hover:bg-[#1c375e] text-white font-bold text-sm px-3"
                          >
                            Full Details →
                          </Link>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}

            {/* OpenStreetMap Local Hospitals */}
            {osmHospitals.length > 0 && (
              <div className="space-y-3">
                <h3 className="text-lg font-extrabold flex items-center gap-2">
                  <MapPin className="w-5 h-5 text-[#0F7C86]" aria-hidden="true" />
                  <span>More Nearby Hospitals on OpenStreetMap ({resolvedLoc?.city || 'India'})</span>
                </h3>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {osmHospitals.map((oh, idx) => (
                    <article
                      key={oh.id}
                      className={`animate-fade-up stagger-${Math.min(idx + 1, 6)} card-elevated card-interactive p-5 rounded-2xl flex flex-col justify-between gap-4`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 dark:bg-teal-950/60 text-[#0F7C86] dark:text-teal-200 text-xs font-extrabold">
                            <Compass className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>
                              {oh.distanceKm.toFixed(1)} km {oh.bearing} (straight-line)
                            </span>
                          </span>
                          {oh.emergencyYes && (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 text-xs font-bold">
                              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                              <span>Emergency Desk</span>
                            </span>
                          )}
                        </div>

                        <h4 className="font-extrabold text-lg leading-snug">{oh.name}</h4>
                        <p className="text-sm text-[var(--text-secondary)] line-clamp-2">{oh.address}</p>

                        <div className="flex flex-wrap gap-1.5 text-xs">
                          {oh.postcode && (
                            <span className="px-2 py-0.5 rounded bg-[var(--bg-page)] border border-[var(--border-subtle)] font-medium">
                              PIN: {oh.postcode}
                            </span>
                          )}
                          {oh.operatorType && (
                            <span className="px-2 py-0.5 rounded bg-[var(--bg-page)] border border-[var(--border-subtle)] font-medium capitalize">
                              {oh.operatorType}
                            </span>
                          )}
                          {oh.beds && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-page)] border border-[var(--border-subtle)] font-medium">
                              <Bed className="w-3 h-3" aria-hidden="true" />
                              <span>{oh.beds} beds</span>
                            </span>
                          )}
                          {oh.wheelchair === 'yes' && (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--bg-page)] border border-[var(--border-subtle)] font-medium">
                              <Accessibility className="w-3 h-3" aria-hidden="true" />
                              <span>Wheelchair</span>
                            </span>
                          )}
                        </div>

                        {oh.openingHours && (
                          <div className="text-xs text-[var(--text-secondary)]">
                            <strong>Hours:</strong> {oh.openingHours}
                          </div>
                        )}
                      </div>

                      <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
                        <div className="flex flex-wrap gap-2">
                          {oh.phone && (
                            <a
                              href={`tel:${oh.phone}`}
                              className="btn-touch inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white text-sm font-bold"
                            >
                              <PhoneCall className="w-4 h-4" aria-hidden="true" />
                              <span>Call</span>
                            </a>
                          )}
                          <a
                            href={`https://www.openstreetmap.org/directions?to=${oh.lat}%2C${oh.lng}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="btn-touch flex-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#13253F] hover:bg-[#1d365a] text-white text-sm font-bold"
                          >
                            <Navigation className="w-4 h-4" aria-hidden="true" />
                            <span>Directions</span>
                          </a>
                          <button
                            type="button"
                            onClick={() => setSelectedOsmHospital(oh)}
                            className="btn-touch inline-flex items-center justify-center gap-1 px-3 py-2 rounded-xl border border-[var(--border-subtle)] text-sm font-semibold hover:border-[#0F7C86] cursor-pointer"
                          >
                            <Info className="w-4 h-4" aria-hidden="true" />
                            <span>Details</span>
                          </button>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* 5. PAN-INDIA ESSENTIAL EMERGENCY CONTACTS GRID (12 OFFICIAL NUMBERS) */}
      <section
        aria-labelledby="essential-contacts-heading"
        className="card-elevated rounded-2xl p-6 space-y-5"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 id="essential-contacts-heading" className="text-2xl font-extrabold tracking-tight">
              {t('Pan-India Emergency & Crisis Helplines', 'पूरे भारत के आपातकालीन व सहायता नंबर')}
            </h2>
            <p className="text-sm text-[var(--text-secondary)]">
              {t(
                'Official national numbers across India for medical, highway, police, fire, railway, power hazards, women & child rescue.',
                'चिकित्सा, हाईवे, पुलिस, दमकल, रेलवे, बिजली खतरा व महिला-बाल सहायता के आधिकारिक राष्ट्रीय नंबर।'
              )}
            </p>
          </div>
          <Link
            to="/contacts"
            className="btn-touch inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold text-sm"
          >
            <span>{t('View Complete Directory', 'पूरी निर्देशिका देखें')}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {nationalHelplines.map((c) => (
            <div
              key={c.id}
              className={`p-4 rounded-2xl border flex flex-col justify-between gap-3 ${
                c.phonePrimary === '112'
                  ? 'bg-red-50/90 dark:bg-red-950/40 border-[#D93F45]'
                  : 'bg-[var(--bg-page)] border-[var(--border-subtle)]'
              }`}
            >
              <div className="space-y-1">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-xs font-extrabold uppercase tracking-wide text-[#0F7C86] dark:text-teal-300">
                    {c.category.replace('_', ' ')}
                  </span>
                  <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                    {c.hours}
                  </span>
                </div>
                <div className="font-bold text-sm leading-snug line-clamp-2">{c.organisation}</div>
                <div className="text-3xl font-extrabold tracking-tight">{c.phonePrimary}</div>
                <p className="text-xs text-[var(--text-secondary)] line-clamp-2">{c.note}</p>
              </div>
              <div className="flex gap-2">
                <a
                  href={`tel:${c.phonePrimary}`}
                  className={`btn-touch flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl font-bold text-white text-sm ${
                    c.phonePrimary === '112'
                      ? 'bg-[#D93F45] hover:bg-[#c32f35]'
                      : 'bg-[#0F7C86] hover:bg-[#0c666f]'
                  }`}
                >
                  <PhoneCall className="w-4 h-4" aria-hidden="true" />
                  <span>Call</span>
                </a>
                <button
                  type="button"
                  onClick={() => copyPhone(c.id, c.phonePrimary)}
                  aria-label={`Copy ${c.phonePrimary}`}
                  className="btn-touch px-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] cursor-pointer hover:border-[#0F7C86]"
                >
                  {copiedId === c.id ? (
                    <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  ) : (
                    <Copy className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 6. GOLDEN HOUR CALL SCRIPT & GOOD SAMARITAN LEGAL PROTECTION */}
      <section className="grid lg:grid-cols-2 gap-5">
        <div className="card-elevated rounded-2xl p-6 space-y-3">
          <h2 className="text-xl font-extrabold flex items-center gap-2">
            <PhoneCall className="w-5 h-5 text-[#D93F45]" aria-hidden="true" />
            <span>{t('What to Tell 112 in 15 Seconds', '112 कॉल पर 15 सेकंड में क्या बताएं')}</span>
          </h2>
          <ol className="space-y-2.5 text-sm">
            <li className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#13253F] text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                1
              </span>
              <span>
                <strong>Exact Location:</strong> Highway number (e.g. NH-53), nearest milestone,
                toll plaza, flyover, or shop landmark + direction of travel.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#13253F] text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                2
              </span>
              <span>
                <strong>Victims &amp; Vehicles:</strong> How many people are hurt, whether anyone
                is trapped, and if fuel or electric wires (dial 1912) are leaking/fallen.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#13253F] text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                3
              </span>
              <span>
                <strong>Condition:</strong> Whether victims are awake, breathing, or bleeding
                heavily. Stay on speakerphone while applying direct pressure if safe.
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="w-6 h-6 rounded-full bg-[#13253F] text-white text-xs font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                4
              </span>
              <span>
                <strong>Callback Number:</strong> Keep your phone free for the ambulance driver.
              </span>
            </li>
          </ol>
        </div>

        <div className="card-elevated rounded-2xl p-6 bg-emerald-50/60 dark:bg-emerald-950/25 border-emerald-200 dark:border-emerald-800 space-y-3">
          <h2 className="text-xl font-extrabold flex items-center gap-2 text-emerald-950 dark:text-emerald-100">
            <HeartHandshake className="w-6 h-6 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
            <span>Good Samaritan Law Protection (India)</span>
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Under <strong>Section 134A of the Motor Vehicles (Amendment) Act, 2019</strong>, any
            bystander who helps a road crash victim in good faith is legally protected:
          </p>
          <ul className="space-y-2 text-sm">
            <li>• <strong>No civil or criminal liability</strong> for acting in good faith to save a life.</li>
            <li>• <strong>Police cannot force you</strong> to reveal your name, address, or remain at the hospital.</li>
            <li>• <strong>Hospitals cannot demand fees</strong> or registration money from a Good Samaritan.</li>
          </ul>
          <Link
            to="/about"
            className="inline-flex items-center gap-1 text-sm font-bold text-emerald-800 dark:text-emerald-300 underline"
          >
            <span>Read official MoRTH Good Samaritan link &amp; privacy details →</span>
          </Link>
        </div>
      </section>

      {/* Hospital Quick Detail Drawer / Modal */}
      {selectedOsmHospital && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="osm-modal-title"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="animate-fade-up w-full max-w-lg rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-xs font-extrabold uppercase text-[#0F7C86]">
                  OpenStreetMap Hospital Information
                </div>
                <h2 id="osm-modal-title" className="text-xl font-extrabold mt-0.5">
                  {selectedOsmHospital.name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedOsmHospital(null)}
                aria-label="Close hospital details"
                className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                <strong>Full Address:</strong> {selectedOsmHospital.address}
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <div className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                  <div className="text-xs text-[var(--text-secondary)]">Distance &amp; Bearing</div>
                  <div className="font-bold">
                    {selectedOsmHospital.distanceKm.toFixed(2)} km {selectedOsmHospital.bearing}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
                  <div className="text-xs text-[var(--text-secondary)]">GPS Coordinates</div>
                  <div className="font-mono text-xs font-bold mt-0.5">
                    {selectedOsmHospital.lat.toFixed(5)}, {selectedOsmHospital.lng.toFixed(5)}
                  </div>
                </div>
              </div>

              {(selectedOsmHospital.operator ||
                selectedOsmHospital.beds ||
                selectedOsmHospital.openingHours ||
                selectedOsmHospital.phone ||
                selectedOsmHospital.email ||
                selectedOsmHospital.website) && (
                <div className="p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] space-y-1">
                  {selectedOsmHospital.operator && (
                    <div>
                      <strong>Operator:</strong> {selectedOsmHospital.operator}
                    </div>
                  )}
                  {selectedOsmHospital.beds && (
                    <div>
                      <strong>Listed Beds:</strong> {selectedOsmHospital.beds}
                    </div>
                  )}
                  {selectedOsmHospital.openingHours && (
                    <div>
                      <strong>Opening Hours:</strong> {selectedOsmHospital.openingHours}
                    </div>
                  )}
                  {selectedOsmHospital.phone && (
                    <div>
                      <strong>Phone:</strong> {selectedOsmHospital.phone}
                    </div>
                  )}
                  {selectedOsmHospital.email && (
                    <div className="flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{selectedOsmHospital.email}</span>
                    </div>
                  )}
                  {selectedOsmHospital.website && (
                    <a
                      href={selectedOsmHospital.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[#0F7C86] underline font-semibold"
                    >
                      <Globe className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Hospital Website</span>
                    </a>
                  )}
                </div>
              )}

              <p className="text-xs text-[var(--text-secondary)]">
                Source: {selectedOsmHospital.source}. Straight-line distance is computed with the
                Haversine formula and is not road driving time. In a critical crash, dial 112.
              </p>
            </div>

            <div className="flex flex-wrap gap-2 pt-2">
              <a
                href={`https://www.openstreetmap.org/directions?to=${selectedOsmHospital.lat}%2C${selectedOsmHospital.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-touch flex-1 inline-flex items-center justify-center gap-1.5 px-4 rounded-xl bg-[#0F7C86] text-white font-bold text-sm"
              >
                <Navigation className="w-4 h-4" aria-hidden="true" />
                <span>OpenStreetMap Route</span>
              </a>
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${selectedOsmHospital.lat},${selectedOsmHospital.lng}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-touch flex-1 inline-flex items-center justify-center gap-1.5 px-4 rounded-xl bg-[#13253F] text-white font-bold text-sm"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
                <span>Google Maps Route</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
