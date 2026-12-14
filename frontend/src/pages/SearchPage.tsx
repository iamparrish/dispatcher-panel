import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  MapPin,
  List,
  Map as MapIcon,
  SlidersHorizontal,
  Navigation,
  ExternalLink,
} from 'lucide-react';
import { apiFetch } from '../lib/api';
import { EmergencyMap, MapMarkerItem } from '../components/EmergencyMap';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../components/StateViews';

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'ambulances' ? 'ambulances' : 'hospitals';
  const initialQuery = searchParams.get('q') || 'Raipur';

  const [tab, setTab] = useState<'hospitals' | 'ambulances'>(initialTab);
  const [locationInput, setLocationInput] = useState(initialQuery);
  const [activeLocation, setActiveLocation] = useState(initialQuery);
  const [mobileView, setMobileView] = useState<'list' | 'map'>('list');

  // Filters
  const [radius, setRadius] = useState<string>('50');
  const [cityFilter, setCityFilter] = useState<string>('');
  const [open24x7, setOpen24x7] = useState<boolean>(false);
  const [traumaLevel, setTraumaLevel] = useState<string>('');
  const [hasIcu, setHasIcu] = useState<boolean>(false);
  const [hasVentilator, setHasVentilator] = useState<boolean>(false);
  const [hasCt, setHasCt] = useState<boolean>(false);
  const [hasBloodBank, setHasBloodBank] = useState<boolean>(false);
  const [speciality, setSpeciality] = useState<string>('');
  const [ownership, setOwnership] = useState<string>('');
  const [scheme, setScheme] = useState<string>('');
  const [ambCategory, setAmbCategory] = useState<string>('');
  const [ambAvailability, setAmbAvailability] = useState<string>('');
  const [includeSample, setIncludeSample] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<string>('rank');

  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [geoMsg, setGeoMsg] = useState<string | null>(null);

  // Resolve location (works for any Indian city/area/PIN!)
  const locQuery = useQuery({
    queryKey: ['search-location-resolve', activeLocation, gpsCoords?.lat, gpsCoords?.lng],
    queryFn: () => {
      const p = new URLSearchParams({ includeOsm: 'true', includeSample: String(includeSample) });
      if (gpsCoords && !activeLocation) {
        p.set('lat', String(gpsCoords.lat));
        p.set('lng', String(gpsCoords.lng));
      } else {
        p.set('q', activeLocation || 'Raipur');
      }
      return apiFetch<{
        resolvedLocation: { displayName: string; city: string; state: string; lat: number; lng: number } | null;
        osmHospitals: any[];
      }>(`/api/location/search?${p.toString()}`);
    },
  });

  const centerLat = locQuery.data?.resolvedLocation?.lat ?? gpsCoords?.lat ?? 21.2514;
  const centerLng = locQuery.data?.resolvedLocation?.lng ?? gpsCoords?.lng ?? 81.6296;

  useEffect(() => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set('tab', tab);
      if (activeLocation) next.set('q', activeLocation);
      return next;
    });
  }, [tab, activeLocation, setSearchParams]);

  const hospitalsQuery = useQuery({
    queryKey: [
      'filtered-hospitals',
      centerLat,
      centerLng,
      radius,
      cityFilter,
      open24x7,
      traumaLevel,
      hasIcu,
      hasVentilator,
      hasCt,
      hasBloodBank,
      speciality,
      ownership,
      scheme,
      includeSample,
      sortBy,
    ],
    enabled: tab === 'hospitals',
    queryFn: () => {
      const p = new URLSearchParams({
        lat: String(centerLat),
        lng: String(centerLng),
        includeSample: String(includeSample),
        sort: sortBy === 'readiness' || sortBy === 'distance' || sortBy === 'verified' ? sortBy : 'rank',
      });
      if (radius !== 'all') p.set('radius', radius);
      if (cityFilter) p.set('city', cityFilter);
      if (open24x7) p.set('open24x7', 'true');
      if (traumaLevel) p.set('traumaLevel', traumaLevel);
      if (hasIcu) p.set('hasIcu', 'true');
      if (hasVentilator) p.set('hasVentilator', 'true');
      if (hasCt) p.set('hasCt', 'true');
      if (hasBloodBank) p.set('hasBloodBank', 'true');
      if (speciality) p.set('speciality', speciality);
      if (ownership) p.set('type', ownership);
      if (scheme) p.set('scheme', scheme);
      return apiFetch<{ count: number; items: any[] }>(`/api/hospitals?${p.toString()}`);
    },
  });

  const ambulancesQuery = useQuery({
    queryKey: [
      'filtered-ambulances',
      centerLat,
      centerLng,
      radius,
      cityFilter,
      ambCategory,
      ambAvailability,
      includeSample,
      sortBy,
    ],
    enabled: tab === 'ambulances',
    queryFn: () => {
      const p = new URLSearchParams({
        lat: String(centerLat),
        lng: String(centerLng),
        includeSample: String(includeSample),
        includeOffline: ambAvailability === 'OFFLINE' ? 'true' : 'false',
        sort: sortBy === 'distance' || sortBy === 'verified' ? sortBy : 'rank',
      });
      if (radius !== 'all') p.set('radius', radius);
      if (cityFilter) p.set('city', cityFilter);
      if (ambCategory) p.set('category', ambCategory);
      if (ambAvailability) p.set('availability', ambAvailability);
      return apiFetch<{ count: number; items: any[] }>(`/api/ambulances?${p.toString()}`);
    },
  });

  const handleSubmitLocation = (e: React.FormEvent) => {
    e.preventDefault();
    setGeoMsg(null);
    setGpsCoords(null);
    setActiveLocation(locationInput.trim() || 'Raipur');
  };

  const handleGps = () => {
    if (!navigator.geolocation) {
      setGeoMsg('Geolocation unavailable. Please type your area or choose a city.');
      return;
    }
    setGeoMsg('Checking GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setActiveLocation('');
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoMsg('Using GPS coordinates.');
      },
      () => {
        setGeoMsg('Location permission denied. Type a city or area name instead.');
      },
      { timeout: 8000 }
    );
  };

  const clearFilters = () => {
    setRadius('all');
    setCityFilter('');
    setOpen24x7(false);
    setTraumaLevel('');
    setHasIcu(false);
    setHasVentilator(false);
    setHasCt(false);
    setHasBloodBank(false);
    setSpeciality('');
    setOwnership('');
    setScheme('');
    setAmbCategory('');
    setAmbAvailability('');
    setSortBy('rank');
  };

  const osmHospitals = tab === 'hospitals' ? locQuery.data?.osmHospitals ?? [] : [];
  const dbHospitals = hospitalsQuery.data?.items ?? [];
  const dbAmbulances = ambulancesQuery.data?.items ?? [];

  const markers: MapMarkerItem[] = [
    {
      id: 'search-center',
      title: locQuery.data?.resolvedLocation?.displayName || 'Search Centre',
      lat: centerLat,
      lng: centerLng,
      kind: 'user',
    },
    ...(tab === 'hospitals'
      ? [
          ...dbHospitals.map((h) => ({
            id: h.id,
            title: h.name,
            subtitle: `${h.traumaLevel.replace('_', ' ')} • ${h.city}`,
            lat: h.lat,
            lng: h.lng,
            kind: 'hospital' as const,
            detailPath: `/hospitals/${h.id}`,
            distanceKm: h.distanceKm,
          })),
          ...osmHospitals.map((oh) => ({
            id: oh.id,
            title: oh.name,
            subtitle: 'OpenStreetMap Public Listing',
            lat: oh.lat,
            lng: oh.lng,
            kind: 'osm-hospital' as const,
            distanceKm: oh.distanceKm,
          })),
        ]
      : dbAmbulances.map((a) => ({
          id: a.id,
          title: a.name,
          subtitle: `${a.category} • ${a.availability}`,
          lat: a.baseLat,
          lng: a.baseLng,
          kind: 'ambulance' as const,
          detailPath: `/ambulances/${a.id}`,
          distanceKm: a.distanceKm,
        }))),
  ];

  const activeQuery = tab === 'hospitals' ? hospitalsQuery : ambulancesQuery;

  return (
    <div className="space-y-5">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold">Search Hospitals & Ambulances Across India</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Straight-line distance computed via Haversine formula (not road distance or arrival time).
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => setTab('hospitals')}
            className={`btn-touch px-4 py-2 rounded-xl font-bold border cursor-pointer ${
              tab === 'hospitals'
                ? 'bg-[#0F7C86] text-white border-[#0F7C86]'
                : 'bg-[var(--bg-card)] border-[var(--border-subtle)]'
            }`}
          >
            Hospitals
          </button>
          <button
            type="button"
            onClick={() => setTab('ambulances')}
            className={`btn-touch px-4 py-2 rounded-xl font-bold border cursor-pointer ${
              tab === 'ambulances'
                ? 'bg-[#0F7C86] text-white border-[#0F7C86]'
                : 'bg-[var(--bg-card)] border-[var(--border-subtle)]'
            }`}
          >
            Ambulances
          </button>
        </div>
      </div>

      {/* Location Search & GPS Bar */}
      <form
        onSubmit={handleSubmitLocation}
        className="p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm flex flex-col sm:flex-row gap-2.5"
      >
        <div className="relative flex-1 flex items-center">
          <Search className="w-5 h-5 text-[var(--text-secondary)] absolute left-3.5" aria-hidden="true" />
          <input
            type="search"
            value={locationInput}
            onChange={(e) => setLocationInput(e.target.value)}
            placeholder="Type any Indian area, city, landmark or PIN code..."
            aria-label="Location or area in India"
            className="w-full min-h-[48px] pl-11 pr-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
          />
        </div>
        <button
          type="submit"
          className="btn-touch px-5 py-2.5 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold cursor-pointer"
        >
          Search Area
        </button>
        <button
          type="button"
          onClick={handleGps}
          className="btn-touch inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#0F7C86] text-[#0F7C86] dark:text-[#38BDF8] font-bold cursor-pointer"
        >
          <MapPin className="w-4 h-4" aria-hidden="true" />
          <span>Use GPS</span>
        </button>
      </form>
      {geoMsg && <div className="text-sm text-amber-700 dark:text-amber-300 font-medium">{geoMsg}</div>}

      {/* Filter Bar */}
      <details className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] p-4 shadow-sm" open>
        <summary className="font-bold flex items-center gap-2 cursor-pointer select-none">
          <SlidersHorizontal className="w-4 h-4 text-[#0F7C86]" aria-hidden="true" />
          <span>Filters & Sorting</span>
        </summary>
        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-sm">
          <select
            value={radius}
            onChange={(e) => setRadius(e.target.value)}
            aria-label="Distance radius"
            className="min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
          >
            <option value="5">Within 5 km</option>
            <option value="10">Within 10 km</option>
            <option value="25">Within 25 km</option>
            <option value="50">Within 50 km</option>
            <option value="100">Within 100 km</option>
            <option value="all">Any distance</option>
          </select>

          <select
            value={cityFilter}
            onChange={(e) => setCityFilter(e.target.value)}
            aria-label="City filter"
            className="min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
          >
            <option value="">All DB Cities</option>
            <option value="Raipur">Raipur</option>
            <option value="Bhilai">Bhilai</option>
            <option value="Durg">Durg</option>
            <option value="Kumhari">Kumhari</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            aria-label="Sort results by"
            className="min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
          >
            <option value="rank">Sort: Best Rank</option>
            <option value="distance">Sort: Nearest (Straight-line)</option>
            {tab === 'hospitals' && <option value="readiness">Sort: Highest Readiness</option>}
            <option value="verified">Sort: Latest Verified</option>
          </select>

          {tab === 'hospitals' ? (
            <>
              <select
                value={traumaLevel}
                onChange={(e) => setTraumaLevel(e.target.value)}
                aria-label="Trauma level"
                className="min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
              >
                <option value="">All Trauma Levels</option>
                <option value="LEVEL_1">Level 1 Trauma</option>
                <option value="LEVEL_2">Level 2 Trauma</option>
                <option value="LEVEL_3">Level 3 Trauma</option>
              </select>

              <select
                value={speciality}
                onChange={(e) => setSpeciality(e.target.value)}
                aria-label="Specialist"
                className="min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
              >
                <option value="">All Specialists</option>
                <option value="ORTHOPAEDIC">Orthopaedic</option>
                <option value="NEUROSURGERY">Neurosurgery</option>
                <option value="GENERAL_SURGERY">General Surgery</option>
                <option value="ANAESTHESIA">Anaesthesia</option>
                <option value="PAEDIATRICS">Paediatrics</option>
                <option value="BURNS">Burns</option>
              </select>

              <select
                value={ownership}
                onChange={(e) => setOwnership(e.target.value)}
                aria-label="Hospital ownership"
                className="min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
              >
                <option value="">Gov & Private (All)</option>
                <option value="GOVERNMENT">Government</option>
                <option value="MEDICAL_COLLEGE">Medical College</option>
                <option value="TRAUMA_CENTRE">Trauma Centre</option>
                <option value="PRIVATE">Private</option>
                <option value="TRUST">Trust / Charitable</option>
                <option value="CHC">Community Health Centre</option>
              </select>
            </>
          ) : (
            <>
              <select
                value={ambCategory}
                onChange={(e) => setAmbCategory(e.target.value)}
                aria-label="Ambulance category"
                className="min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
              >
                <option value="">All Ambulance Types</option>
                <option value="ALS">ALS (Advanced Life Support)</option>
                <option value="BLS">BLS (Basic Life Support)</option>
                <option value="NEONATAL">Neonatal (Newborn only)</option>
                <option value="PATIENT_TRANSPORT">Patient Transport</option>
              </select>

              <select
                value={ambAvailability}
                onChange={(e) => setAmbAvailability(e.target.value)}
                aria-label="Ambulance availability"
                className="min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
              >
                <option value="">Available & Busy</option>
                <option value="AVAILABLE">Available Only</option>
                <option value="BUSY">Busy</option>
                <option value="OFFLINE">Include Offline</option>
              </select>
            </>
          )}
        </div>

        {tab === 'hospitals' && (
          <div className="mt-3 flex flex-wrap gap-3 text-sm items-center">
            {[
              { label: '24x7 Casualty', val: open24x7, set: setOpen24x7 },
              { label: 'ICU', val: hasIcu, set: setHasIcu },
              { label: 'Ventilator', val: hasVentilator, set: setHasVentilator },
              { label: 'CT Scan', val: hasCt, set: setHasCt },
              { label: 'Blood Bank', val: hasBloodBank, set: setHasBloodBank },
            ].map((chk) => (
              <label
                key={chk.label}
                className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] cursor-pointer font-medium"
              >
                <input
                  type="checkbox"
                  checked={chk.val}
                  onChange={(e) => chk.set(e.target.checked)}
                  className="w-4 h-4 accent-[#0F7C86]"
                />
                <span>{chk.label}</span>
              </label>
            ))}

            <input
              type="text"
              value={scheme}
              onChange={(e) => setScheme(e.target.value)}
              placeholder="Scheme (e.g. Ayushman)"
              aria-label="Insurance scheme filter"
              className="min-h-[40px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
            />
            <label className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] cursor-pointer font-medium">
              <input
                type="checkbox"
                checked={includeSample}
                onChange={(e) => setIncludeSample(e.target.checked)}
                className="w-4 h-4 accent-[#0F7C86]"
              />
              <span>Include Demo Records</span>
            </label>
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm font-bold text-[#0F7C86] underline cursor-pointer px-2"
            >
              Reset all
            </button>
          </div>
        )}
      </details>

      {/* Mobile List / Map Switch */}
      <div className="lg:hidden flex rounded-xl overflow-hidden border border-[var(--border-subtle)] bg-[var(--bg-card)]">
        <button
          type="button"
          onClick={() => setMobileView('list')}
          className={`btn-touch flex-1 inline-flex items-center justify-center gap-2 font-bold cursor-pointer ${
            mobileView === 'list' ? 'bg-[#13253F] text-white' : ''
          }`}
        >
          <List className="w-4 h-4" aria-hidden="true" />
          <span>List View</span>
        </button>
        <button
          type="button"
          onClick={() => setMobileView('map')}
          className={`btn-touch flex-1 inline-flex items-center justify-center gap-2 font-bold cursor-pointer ${
            mobileView === 'map' ? 'bg-[#13253F] text-white' : ''
          }`}
        >
          <MapIcon className="w-4 h-4" aria-hidden="true" />
          <span>Map View</span>
        </button>
      </div>

      {/* Desktop Split View (Cards left, Map right) / Mobile Switched View */}
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        <div className={`lg:col-span-7 space-y-4 ${mobileView === 'map' ? 'hidden lg:block' : 'block'}`}>
          {activeQuery.isLoading && <LoadingState message="Searching records..." />}
          {activeQuery.isError && (
            <ErrorState message={activeQuery.error.message} onRetry={() => activeQuery.refetch()} />
          )}

          {/* OpenStreetMap Pan-India Results */}
          {tab === 'hospitals' && osmHospitals.length > 0 && (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between flex-wrap gap-2">
                <h2 className="font-extrabold text-base">
                  OpenStreetMap Public Hospitals near{' '}
                  {locQuery.data?.resolvedLocation?.city || activeLocation}
                </h2>
                <StatusBadge tone="info" label="OpenStreetMap Listing (Verify)" />
              </div>
              {osmHospitals.map((oh, idx) => (
                <article
                  key={oh.id}
                  className={`animate-fade-up stagger-${Math.min(idx + 1, 6)} card-elevated card-interactive p-4 rounded-2xl border-blue-300/70 dark:border-blue-800 flex flex-col sm:flex-row sm:items-center justify-between gap-3`}
                >
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-blue-700 dark:text-blue-300">
                      {oh.distanceKm.toFixed(1)} km straight-line • {oh.city} • OSM Public Map
                    </div>
                    <h3 className="font-bold text-lg">{oh.name}</h3>
                    <p className="text-sm text-[var(--text-secondary)]">{oh.address}</p>
                  </div>
                  <div className="flex gap-2 shrink-0">
                    <a
                      href={`https://www.openstreetmap.org/directions?to=${oh.lat}%2C${oh.lng}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-touch inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F7C86] text-white font-bold text-sm"
                    >
                      <Navigation className="w-4 h-4" aria-hidden="true" />
                      <span>Directions</span>
                    </a>
                    <a
                      href={oh.osmUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-touch inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-[var(--border-subtle)] text-sm font-semibold"
                    >
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}

          {/* PostgreSQL Database Results */}
          {activeQuery.data && activeQuery.data.items.length === 0 && osmHospitals.length === 0 && (
            <EmptyState
              action={
                <button
                  type="button"
                  onClick={clearFilters}
                  className="btn-touch px-4 py-2 rounded-xl bg-[#0F7C86] text-white font-bold cursor-pointer"
                >
                  Reset Filters
                </button>
              }
            />
          )}

          {tab === 'hospitals' &&
            dbHospitals.map((h, idx) => (
              <article
                key={h.id}
                className={`animate-fade-up stagger-${Math.min(idx + 1, 6)} card-elevated card-interactive p-5 rounded-2xl space-y-3`}
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    {h.isSample ? (
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200">
                        SAMPLE
                      </span>
                    ) : (
                      <span className="text-xs font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                        OFFICIAL PORTAL
                      </span>
                    )}
                    <span className="text-xs font-bold text-[var(--text-secondary)]">
                      {h.type.replace('_', ' ')} • {h.traumaLevel.replace('_', ' ')}
                    </span>
                  </div>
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
                        ? `${h.sourceTrust.tier === 'GOV_STATUTORY' ? 'Authorised Govt/AIIMS' : 'Official Portal'} (${h.sourceTrust.domain})`
                        : h.verificationStatus.replace('_', ' ')
                    }
                  />
                </div>
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                  <div>
                    <h3 className="font-bold text-lg">{h.name}</h3>
                    <p className="text-sm text-[var(--text-secondary)]">{h.address}</p>
                    <p className="text-xs text-[var(--text-secondary)] mt-1">{h.ranking.reason}</p>
                  </div>
                  {typeof h.distanceKm === 'number' && (
                    <div className="text-right shrink-0">
                      <div className="text-lg font-extrabold text-[#0F7C86] dark:text-[#38BDF8]">
                        {h.distanceKm.toFixed(1)} km
                      </div>
                      <div className="text-xs text-[var(--text-secondary)]">straight-line</div>
                    </div>
                  )}
                </div>
                <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
                  {!h.isSample && (
                    <a
                      href={`tel:${h.phoneEmergency || h.phoneMain}`}
                      className="btn-touch inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold text-sm"
                    >
                      <span>Call {h.phoneEmergency || h.phoneMain}</span>
                    </a>
                  )}
                  <Link
                    to={`/hospitals/${h.id}`}
                    className="btn-touch inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#13253F] hover:bg-[#1e3960] text-white font-bold text-sm"
                  >
                    Open Full Hospital Card
                  </Link>
                  <a
                    href={`https://www.openstreetmap.org/directions?to=${h.lat}%2C${h.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-touch inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[var(--border-subtle)] font-semibold text-sm"
                  >
                    <Navigation className="w-4 h-4" aria-hidden="true" />
                    <span>Directions</span>
                  </a>
                </div>
              </article>
            ))}

          {tab === 'ambulances' &&
            dbAmbulances.map((a) => (
              <article
                key={a.id}
                className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-3"
              >
                <div className="flex items-center justify-between gap-2 flex-wrap">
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
                <h3 className="font-bold text-lg">{a.name}</h3>
                <p className="text-sm text-[var(--text-secondary)]">
                  <strong>Coverage:</strong> {a.areaCovered} • <strong>Charges:</strong> {a.charges}
                </p>
                <p className="text-xs text-[var(--text-secondary)]">{a.ranking.reason}</p>
                <Link
                  to={`/ambulances/${a.id}`}
                  className="btn-touch inline-flex items-center justify-center px-4 py-2 rounded-xl bg-[#0F7C86] text-white font-bold text-sm"
                >
                  Open Ambulance Service Card
                </Link>
              </article>
            ))}
        </div>

        {/* Sticky Leaflet Map */}
        <div className={`lg:col-span-5 lg:sticky lg:top-24 ${mobileView === 'list' ? 'hidden lg:block' : 'block'}`}>
          <EmergencyMap center={[centerLat, centerLng]} markers={markers} heightClass="h-[460px]" />
          <p className="text-xs text-[var(--text-secondary)] mt-2">
            Map tiles &copy; OpenStreetMap contributors. Pins: Navy ★ = Searched area, Teal H = DB Hospital, Blue H+ = OSM Hospital, Red A = Ambulance Base.
          </p>
        </div>
      </div>
    </div>
  );
}
