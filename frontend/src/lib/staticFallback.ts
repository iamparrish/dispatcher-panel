const CITY_COORDS: Record<string, { city: string; state: string; lat: number; lng: number }> = {
  raipur: { city: 'Raipur', state: 'Chhattisgarh', lat: 21.2514, lng: 81.6296 },
  bhilai: { city: 'Bhilai', state: 'Chhattisgarh', lat: 21.1938, lng: 81.3509 },
  durg: { city: 'Durg', state: 'Chhattisgarh', lat: 21.1904, lng: 81.2849 },
  bilaspur: { city: 'Bilaspur', state: 'Chhattisgarh', lat: 22.0797, lng: 82.1409 },
  rajnandgaon: { city: 'Rajnandgaon', state: 'Chhattisgarh', lat: 21.0972, lng: 81.0289 },
  korba: { city: 'Korba', state: 'Chhattisgarh', lat: 22.3595, lng: 82.7501 },
  jagdalpur: { city: 'Jagdalpur', state: 'Chhattisgarh', lat: 19.0772, lng: 82.0218 },
  ambikapur: { city: 'Ambikapur', state: 'Chhattisgarh', lat: 23.1186, lng: 83.1956 },
  raigarh: { city: 'Raigarh', state: 'Chhattisgarh', lat: 21.8974, lng: 83.395 },
  delhi: { city: 'New Delhi', state: 'Delhi', lat: 28.6139, lng: 77.209 },
  'new delhi': { city: 'New Delhi', state: 'Delhi', lat: 28.6139, lng: 77.209 },
  mumbai: { city: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777 },
  bengaluru: { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  bangalore: { city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  hyderabad: { city: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867 },
  chennai: { city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  kolkata: { city: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  pune: { city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  lucknow: { city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  jaipur: { city: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  bhopal: { city: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126 },
  patna: { city: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376 },
  chandigarh: { city: 'Chandigarh', state: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  kochi: { city: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673 },
  varanasi: { city: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lng: 82.9739 },
  surat: { city: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311 },
  goa: { city: 'Goa', state: 'Goa', lat: 15.4622, lng: 73.8576 },
  dehradun: { city: 'Dehradun', state: 'Uttarakhand', lat: 30.3165, lng: 78.0322 },
  nagpur: { city: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882 },
  indore: { city: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  ahmedabad: { city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714 },
  jodhpur: { city: 'Jodhpur', state: 'Rajasthan', lat: 26.2389, lng: 73.0243 },
  udaipur: { city: 'Udaipur', state: 'Rajasthan', lat: 24.5854, lng: 73.7125 },
  kota: { city: 'Kota', state: 'Rajasthan', lat: 25.2138, lng: 75.8648 },
  kanpur: { city: 'Kanpur', state: 'Uttar Pradesh', lat: 26.4499, lng: 80.3319 },
  agra: { city: 'Agra', state: 'Uttar Pradesh', lat: 27.1767, lng: 78.0081 },
  prayagraj: { city: 'Prayagraj', state: 'Uttar Pradesh', lat: 25.4358, lng: 81.8463 },
  madurai: { city: 'Madurai', state: 'Tamil Nadu', lat: 9.9252, lng: 78.1198 },
  coimbatore: { city: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558 },
  vellore: { city: 'Vellore', state: 'Tamil Nadu', lat: 12.9165, lng: 79.1325 },
  puducherry: { city: 'Puducherry', state: 'Puducherry', lat: 11.9416, lng: 79.8083 },
  guwahati: { city: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362 },
  ranchi: { city: 'Ranchi', state: 'Jharkhand', lat: 23.3441, lng: 85.3096 },
  jamshedpur: { city: 'Jamshedpur', state: 'Jharkhand', lat: 22.8046, lng: 86.2029 },
  cuttack: { city: 'Cuttack', state: 'Odisha', lat: 20.4625, lng: 85.883 },
  bhubaneswar: { city: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lng: 85.8245 },
  visakhapatnam: { city: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185 },
  thiruvananthapuram: { city: 'Thiruvananthapuram', state: 'Kerala', lat: 8.5241, lng: 76.9366 },
  amritsar: { city: 'Amritsar', state: 'Punjab', lat: 31.634, lng: 74.8723 },
  ludhiana: { city: 'Ludhiana', state: 'Punjab', lat: 30.901, lng: 75.8573 },
  jammu: { city: 'Jammu', state: 'Jammu & Kashmir', lat: 32.7266, lng: 74.857 },
  shimla: { city: 'Shimla', state: 'Himachal Pradesh', lat: 31.1048, lng: 77.1734 },
  shillong: { city: 'Shillong', state: 'Meghalaya', lat: 25.5788, lng: 91.8933 },
  imphal: { city: 'Imphal', state: 'Manipur', lat: 24.817, lng: 93.9368 },
  gurugram: { city: 'Gurugram', state: 'Haryana', lat: 28.4595, lng: 77.0266 },
  noida: { city: 'Noida', state: 'Uttar Pradesh', lat: 28.5355, lng: 77.391 },
  rohtak: { city: 'Rohtak', state: 'Haryana', lat: 28.8955, lng: 76.6066 },
  raebareli: { city: 'Raebareli', state: 'Uttar Pradesh', lat: 26.2144, lng: 81.2528 },
  srinagar: { city: 'Srinagar', state: 'Jammu & Kashmir', lat: 34.0837, lng: 74.7973 },
  tirupati: { city: 'Tirupati', state: 'Andhra Pradesh', lat: 13.6288, lng: 79.4192 },
  faridabad: { city: 'Faridabad', state: 'Haryana', lat: 28.4089, lng: 77.3178 },
  mangaluru: { city: 'Mangaluru', state: 'Karnataka', lat: 12.9141, lng: 74.856 },
  mangalore: { city: 'Mangaluru', state: 'Karnataka', lat: 12.9141, lng: 74.856 },
  bikaner: { city: 'Bikaner', state: 'Rajasthan', lat: 28.0229, lng: 73.3119 },
};

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const staticCache: Record<string, any> = {};

async function loadStaticJson(file: 'hospitals' | 'ambulances' | 'contacts' | 'medicines') {
  if (staticCache[file]) return staticCache[file];
  const base = import.meta.env.BASE_URL || '/';
  const res = await fetch(`${base}static-api/${file}.json`);
  if (!res.ok) throw new Error('Static data unavailable');
  const data = await res.json();
  staticCache[file] = data;
  return data;
}

async function resolveLocationStatic(q: string) {
  const lower = q.trim().toLowerCase();
  for (const [key, loc] of Object.entries(CITY_COORDS)) {
    if (lower.includes(key)) {
      return { query: q, displayName: `${loc.city}, ${loc.state}, India`, ...loc, source: 'dictionary' };
    }
  }
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&countrycodes=in&format=jsonv2&limit=1&addressdetails=1`
    );
    if (res.ok) {
      const list = (await res.json()) as any[];
      if (list[0]) {
        return {
          query: q,
          displayName: list[0].display_name,
          city: list[0].address?.city || list[0].address?.town || list[0].address?.state_district || q,
          state: list[0].address?.state || 'India',
          lat: Number(list[0].lat),
          lng: Number(list[0].lon),
          source: 'nominatim',
        };
      }
    }
  } catch {
    // Offline or Nominatim unavailable
  }
  return null;
}

export async function tryStaticFallback<T>(path: string, init?: RequestInit): Promise<T | null> {
  const method = (init?.method || 'GET').toUpperCase();
  const [pathname, queryStr] = path.split('?');
  const params = new URLSearchParams(queryStr || '');

  if (method === 'GET' && pathname === '/api/hospitals') {
    const data = await loadStaticJson('hospitals');
    const includeSample = params.get('includeSample') !== 'false';
    const q = (params.get('q') || '').trim().toLowerCase();
    const city = (params.get('city') || '').trim().toLowerCase();
    const items = (data.items as any[]).filter((h) => {
      if (!includeSample && h.isSample) return false;
      if (city && !String(h.city || '').toLowerCase().includes(city)) return false;
      if (q && !`${h.name} ${h.city} ${h.address}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return { count: items.length, items } as T;
  }

  if (method === 'GET' && pathname.startsWith('/api/hospitals/')) {
    const id = pathname.replace('/api/hospitals/', '');
    const data = await loadStaticJson('hospitals');
    const item = (data.items as any[]).find((h) => h.id === id);
    if (!item) return null;
    return { hospital: item } as T;
  }

  if (method === 'GET' && pathname === '/api/ambulances') {
    const data = await loadStaticJson('ambulances');
    const includeSample = params.get('includeSample') !== 'false';
    const items = (data.items as any[]).filter((a) => includeSample || !a.isSample);
    return { count: items.length, items } as T;
  }

  if (method === 'GET' && pathname.startsWith('/api/ambulances/')) {
    const id = pathname.replace('/api/ambulances/', '');
    const data = await loadStaticJson('ambulances');
    const item = (data.items as any[]).find((a) => a.id === id);
    if (!item) return null;
    return { ambulance: item } as T;
  }

  if (method === 'GET' && pathname === '/api/contacts') {
    const data = await loadStaticJson('contacts');
    const includeSample = params.get('includeSample') !== 'false';
    const q = (params.get('q') || '').trim().toLowerCase();
    const category = params.get('category') || '';
    const area = (params.get('area') || '').toLowerCase();
    const items = (data.items as any[]).filter((c) => {
      if (!includeSample && c.isSample) return false;
      if (category && c.category !== category) return false;
      if (area && !`${c.areaCovered} ${c.city || ''}`.toLowerCase().includes(area)) return false;
      if (q && !`${c.organisation} ${c.phonePrimary} ${c.areaCovered} ${c.note || ''}`.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
    return { count: items.length, items } as T;
  }

  if (method === 'GET' && pathname === '/api/medicines') {
    const data = await loadStaticJson('medicines');
    const q = (params.get('q') || '').trim().toLowerCase();
    const category = params.get('category') || '';
    const items = (data.items as any[]).filter((m) => {
      if (category && m.category !== category) return false;
      if (q && !`${m.name} ${m.genericName} ${m.purpose}`.toLowerCase().includes(q)) return false;
      return true;
    });
    return { count: items.length, items } as T;
  }

  if (method === 'GET' && pathname === '/api/location/search') {
    const [hosData, ambData, conData] = await Promise.all([
      loadStaticJson('hospitals'),
      loadStaticJson('ambulances'),
      loadStaticJson('contacts'),
    ]);
    const includeSample = params.get('includeSample') === 'true';
    const q = params.get('q') || '';
    let lat = params.get('lat') ? Number(params.get('lat')) : null;
    let lng = params.get('lng') ? Number(params.get('lng')) : null;
    const resolved = q ? await resolveLocationStatic(q) : null;
    if (resolved) {
      lat = resolved.lat;
      lng = resolved.lng;
    }

    let hospitals = (hosData.items as any[])
      .filter((h) => includeSample || !h.isSample)
      .map((h) => ({
        ...h,
        distanceKm: lat !== null && lng !== null ? haversineKm(lat, lng, h.lat, h.lng) : null,
      }))
      .filter((h) => h.distanceKm === null || h.distanceKm <= 120);

    if (lat === null && q.trim()) {
      const ql = q.trim().toLowerCase();
      hospitals = hospitals.filter((h) =>
        `${h.name} ${h.city} ${h.district} ${h.address}`.toLowerCase().includes(ql)
      );
    }

    hospitals = hospitals
      .sort((a, b) => (a.distanceKm ?? 999) - (b.distanceKm ?? 999))
      .slice(0, 12);

    const ambulances = (ambData.items as any[])
      .filter((a) => includeSample || !a.isSample)
      .slice(0, 6);
    const contacts = (conData.items as any[]).filter((c) => includeSample || !c.isSample);

    return {
      resolvedLocation: resolved ?? (lat !== null && lng !== null ? { city: 'Current Location', state: 'India', lat, lng, displayName: `${lat.toFixed(4)}, ${lng.toFixed(4)}` } : null),
      hospitals,
      osmHospitals: [],
      ambulances,
      contacts,
    } as T;
  }

  if (method === 'POST' && pathname === '/api/search') {
    const body = init?.body ? JSON.parse(String(init.body)) : {};
    const query = String(body.query || '').trim();
    const lower = query.toLowerCase();
    const loc = await tryStaticFallback<any>(
      `/api/location/search?q=${encodeURIComponent(query)}&includeSample=${Boolean(body.includeSample)}`,
      { method: 'GET' }
    );

    const urgentWords = ['bleed', 'khoon', 'unconscious', 'behosh', 'accident', 'crash', 'burn', 'fracture', 'head injury'];
    const isUrgent = urgentWords.some((w) => lower.includes(w));
    const urgentFirstAidGuides = isUrgent
      ? [
          {
            id: 'bleeding',
            title: 'Control Severe Bleeding Immediately',
            titleHi: 'तेज़ रक्तस्राव तुरंत रोकें',
            steps: [
              'Call 112 immediately and ensure traffic safety around the victim.',
              'Press firmly over the bleeding wound using a sterile gauze pad or clean cloth.',
              'Do NOT remove blood-soaked cloth; add fresh cloth on top and keep pressing.',
            ],
          },
        ]
      : [];

    const wantsMedicine = /(medicine|tablet|paracetamol|ibuprofen|ors|gauze|bandage|antiseptic)/i.test(lower);
    let medicines: any[] = [];
    if (wantsMedicine) {
      const medRes = await tryStaticFallback<{ items: any[] }>(`/api/medicines?q=${encodeURIComponent(query)}`, {
        method: 'GET',
      });
      medicines = (medRes?.items ?? []).slice(0, 4);
    }

    const hospitals = loc?.hospitals ?? [];
    const topHospitalNames = hospitals
      .slice(0, 2)
      .map((h: any) =>
        typeof h.distanceKm === 'number' ? `${h.name} (${h.distanceKm.toFixed(1)} km)` : h.name
      )
      .join(', ');

    return {
      query,
      resolvedLocation: loc?.resolvedLocation ?? null,
      hospitals,
      osmHospitals: loc?.osmHospitals ?? [],
      ambulances: loc?.ambulances ?? [],
      contacts: loc?.contacts ?? [],
      medicines,
      suggestions: [],
      usedGemini: false,
      geminiConfigured: false,
      urgent112Banner: isUrgent,
      urgentFirstAidGuides,
      summary: topHospitalNames
        ? `Found ${hospitals.length} verified hospital(s) near ${loc?.resolvedLocation?.city || query}: ${topHospitalNames}. In an emergency, call 112 first.`
        : `Showing directory results for "${query}". In any real emergency, call 112 immediately.`,
      parsedIntent: {
        intent: wantsMedicine ? 'medicine' : 'hospital',
        city: loc?.resolvedLocation?.city || null,
        language: body.preferredLanguage === 'hi' ? 'hi' : 'en',
        urgent: isUrgent,
        needs: [],
      },
    } as T;
  }

  return null;
}
