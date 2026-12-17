import { haversineDistanceKm } from '../utils/haversine.js';

export interface ResolvedLocation {
  query: string;
  displayName: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
  source: 'local-directory' | 'openstreetmap-nominatim';
}

export interface OsmHospitalListing {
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
  osmType: string;
  osmUrl: string;
  source: string;
}

function calculateCompassBearing(lat1: number, lng1: number, lat2: number, lng2: number): string {
  const toRad = (d: number) => (d * Math.PI) / 180;
  const toDeg = (r: number) => (r * 180) / Math.PI;
  const dLng = toRad(lng2 - lng1);
  const y = Math.sin(dLng) * Math.cos(toRad(lat2));
  const x =
    Math.cos(toRad(lat1)) * Math.sin(toRad(lat2)) -
    Math.sin(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.cos(dLng);
  const brng = (toDeg(Math.atan2(y, x)) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  return dirs[Math.round(brng / 45) % 8];
}

const KNOWN_INDIAN_PLACES: Array<{
  keys: string[];
  displayName: string;
  city: string;
  state: string;
  lat: number;
  lng: number;
}> = [
  { keys: ['raipur', '492001', 'pandri', 'telibandha', 'tatibandh', 'pachpedi'], displayName: 'Raipur, Chhattisgarh', city: 'Raipur', state: 'Chhattisgarh', lat: 21.2514, lng: 81.6296 },
  { keys: ['bhilai', 'supela', 'sector 9', 'power house', 'nehru nagar', 'charoda', 'risali', '490001', '490006', '490009', '490023'], displayName: 'Bhilai, Durg District, Chhattisgarh', city: 'Bhilai', state: 'Chhattisgarh', lat: 21.1938, lng: 81.3509 },
  { keys: ['durg', 'pulgaon', 'padmanabhpur', '491001'], displayName: 'Durg, Chhattisgarh', city: 'Durg', state: 'Chhattisgarh', lat: 21.1904, lng: 81.2849 },
  { keys: ['kumhari', '490042'], displayName: 'Kumhari (NH-53 Corridor), Chhattisgarh', city: 'Kumhari', state: 'Chhattisgarh', lat: 21.2584, lng: 81.5142 },
  { keys: ['naya raipur', 'atal nagar', 'nava raipur', '492101'], displayName: 'Nava Raipur Atal Nagar, Chhattisgarh', city: 'Raipur', state: 'Chhattisgarh', lat: 21.1631, lng: 81.7715 },
  { keys: ['mandir hasaud'], displayName: 'Mandir Hasaud (NH-53), Raipur, Chhattisgarh', city: 'Raipur', state: 'Chhattisgarh', lat: 21.2392, lng: 81.8024 },
  { keys: ['siltara', '493111'], displayName: 'Siltara (NH-30), Raipur, Chhattisgarh', city: 'Raipur', state: 'Chhattisgarh', lat: 21.3512, lng: 81.6538 },
  { keys: ['abhanpur', '493661'], displayName: 'Abhanpur (NH-30), Raipur, Chhattisgarh', city: 'Raipur', state: 'Chhattisgarh', lat: 21.0598, lng: 81.7445 },
  { keys: ['bilaspur'], displayName: 'Bilaspur, Chhattisgarh', city: 'Bilaspur', state: 'Chhattisgarh', lat: 22.0797, lng: 82.1409 },
  { keys: ['delhi', 'new delhi', 'connaught place'], displayName: 'New Delhi, Delhi', city: 'New Delhi', state: 'Delhi', lat: 28.6139, lng: 77.209 },
  { keys: ['mumbai', 'andheri', 'bandra', 'dadar'], displayName: 'Mumbai, Maharashtra', city: 'Mumbai', state: 'Maharashtra', lat: 19.076, lng: 72.8777 },
  { keys: ['bengaluru', 'bangalore', 'koramangala', 'indiranagar'], displayName: 'Bengaluru, Karnataka', city: 'Bengaluru', state: 'Karnataka', lat: 12.9716, lng: 77.5946 },
  { keys: ['hyderabad', 'banjara hills', 'secunderabad'], displayName: 'Hyderabad, Telangana', city: 'Hyderabad', state: 'Telangana', lat: 17.385, lng: 78.4867 },
  { keys: ['chennai'], displayName: 'Chennai, Tamil Nadu', city: 'Chennai', state: 'Tamil Nadu', lat: 13.0827, lng: 80.2707 },
  { keys: ['kolkata'], displayName: 'Kolkata, West Bengal', city: 'Kolkata', state: 'West Bengal', lat: 22.5726, lng: 88.3639 },
  { keys: ['pune'], displayName: 'Pune, Maharashtra', city: 'Pune', state: 'Maharashtra', lat: 18.5204, lng: 73.8567 },
  { keys: ['nagpur'], displayName: 'Nagpur, Maharashtra', city: 'Nagpur', state: 'Maharashtra', lat: 21.1458, lng: 79.0882 },
  { keys: ['bhopal'], displayName: 'Bhopal, Madhya Pradesh', city: 'Bhopal', state: 'Madhya Pradesh', lat: 23.2599, lng: 77.4126 },
  { keys: ['indore'], displayName: 'Indore, Madhya Pradesh', city: 'Indore', state: 'Madhya Pradesh', lat: 22.7196, lng: 75.8577 },
  { keys: ['lucknow'], displayName: 'Lucknow, Uttar Pradesh', city: 'Lucknow', state: 'Uttar Pradesh', lat: 26.8467, lng: 80.9462 },
  { keys: ['jaipur'], displayName: 'Jaipur, Rajasthan', city: 'Jaipur', state: 'Rajasthan', lat: 26.9124, lng: 75.7873 },
  { keys: ['ahmedabad'], displayName: 'Ahmedabad, Gujarat', city: 'Ahmedabad', state: 'Gujarat', lat: 23.0225, lng: 72.5714 },
  { keys: ['patna'], displayName: 'Patna, Bihar', city: 'Patna', state: 'Bihar', lat: 25.5941, lng: 85.1376 },
  { keys: ['bhubaneswar'], displayName: 'Bhubaneswar, Odisha', city: 'Bhubaneswar', state: 'Odisha', lat: 20.2961, lng: 85.8245 },
  { keys: ['chandigarh'], displayName: 'Chandigarh', city: 'Chandigarh', state: 'Chandigarh', lat: 30.7333, lng: 76.7794 },
  { keys: ['guwahati'], displayName: 'Guwahati, Assam', city: 'Guwahati', state: 'Assam', lat: 26.1445, lng: 91.7362 },
  { keys: ['jodhpur'], displayName: 'Jodhpur, Rajasthan', city: 'Jodhpur', state: 'Rajasthan', lat: 26.2389, lng: 73.0243 },
  { keys: ['rishikesh'], displayName: 'Rishikesh, Uttarakhand', city: 'Rishikesh', state: 'Uttarakhand', lat: 30.0869, lng: 78.2676 },
  { keys: ['mangalagiri', 'guntur', 'vijayawada'], displayName: 'Mangalagiri / Vijayawada, Andhra Pradesh', city: 'Mangalagiri', state: 'Andhra Pradesh', lat: 16.4307, lng: 80.5522 },
  { keys: ['kalyani'], displayName: 'Kalyani, West Bengal', city: 'Kalyani', state: 'West Bengal', lat: 22.9751, lng: 88.4345 },
  { keys: ['gorakhpur'], displayName: 'Gorakhpur, Uttar Pradesh', city: 'Gorakhpur', state: 'Uttar Pradesh', lat: 26.7606, lng: 83.3732 },
  { keys: ['bathinda'], displayName: 'Bathinda, Punjab', city: 'Bathinda', state: 'Punjab', lat: 30.211, lng: 74.9455 },
  { keys: ['deoghar'], displayName: 'Deoghar, Jharkhand', city: 'Deoghar', state: 'Jharkhand', lat: 24.4852, lng: 86.6948 },
  { keys: ['rajkot'], displayName: 'Rajkot, Gujarat', city: 'Rajkot', state: 'Gujarat', lat: 22.3039, lng: 70.8022 },
  { keys: ['gurugram', 'gurgaon'], displayName: 'Gurugram, Haryana', city: 'Gurugram', state: 'Haryana', lat: 28.4595, lng: 77.0266 },
  { keys: ['vellore'], displayName: 'Vellore, Tamil Nadu', city: 'Vellore', state: 'Tamil Nadu', lat: 12.9165, lng: 79.1325 },
  { keys: ['cuttack'], displayName: 'Cuttack, Odisha', city: 'Cuttack', state: 'Odisha', lat: 20.4625, lng: 85.883 },
  { keys: ['ranchi'], displayName: 'Ranchi, Jharkhand', city: 'Ranchi', state: 'Jharkhand', lat: 23.3441, lng: 85.3096 },
  { keys: ['jammu', 'vijaypur'], displayName: 'Jammu, Jammu & Kashmir', city: 'Jammu', state: 'Jammu & Kashmir', lat: 32.7266, lng: 74.857 },
  { keys: ['puducherry', 'pondicherry'], displayName: 'Puducherry', city: 'Puducherry', state: 'Puducherry', lat: 11.9416, lng: 79.8083 },
  { keys: ['shimla'], displayName: 'Shimla, Himachal Pradesh', city: 'Shimla', state: 'Himachal Pradesh', lat: 31.1048, lng: 77.1734 },
  { keys: ['visakhapatnam', 'vizag'], displayName: 'Visakhapatnam, Andhra Pradesh', city: 'Visakhapatnam', state: 'Andhra Pradesh', lat: 17.6868, lng: 83.2185 },
  { keys: ['thiruvananthapuram', 'trivandrum'], displayName: 'Thiruvananthapuram, Kerala', city: 'Thiruvananthapuram', state: 'Kerala', lat: 8.5241, lng: 76.9366 },
  { keys: ['shillong'], displayName: 'Shillong, Meghalaya', city: 'Shillong', state: 'Meghalaya', lat: 25.5788, lng: 91.8933 },
  { keys: ['imphal'], displayName: 'Imphal, Manipur', city: 'Imphal', state: 'Manipur', lat: 24.817, lng: 93.9368 },
  { keys: ['jagdalpur', 'bastar'], displayName: 'Jagdalpur (Bastar), Chhattisgarh', city: 'Jagdalpur', state: 'Chhattisgarh', lat: 19.0771, lng: 82.0209 },
  { keys: ['ambikapur', 'surguja'], displayName: 'Ambikapur (Surguja), Chhattisgarh', city: 'Ambikapur', state: 'Chhattisgarh', lat: 23.1186, lng: 83.1954 },
  { keys: ['raigarh'], displayName: 'Raigarh, Chhattisgarh', city: 'Raigarh', state: 'Chhattisgarh', lat: 21.8974, lng: 83.395 },
  { keys: ['rajnandgaon'], displayName: 'Rajnandgaon, Chhattisgarh', city: 'Rajnandgaon', state: 'Chhattisgarh', lat: 21.097, lng: 81.031 },
  { keys: ['korba'], displayName: 'Korba, Chhattisgarh', city: 'Korba', state: 'Chhattisgarh', lat: 22.3595, lng: 82.7501 },
  { keys: ['mahasamund'], displayName: 'Mahasamund, Chhattisgarh', city: 'Mahasamund', state: 'Chhattisgarh', lat: 21.1066, lng: 82.0992 },
  { keys: ['kanker'], displayName: 'Kanker, Chhattisgarh', city: 'Kanker', state: 'Chhattisgarh', lat: 20.2719, lng: 81.4932 },
  { keys: ['dhamtari'], displayName: 'Dhamtari, Chhattisgarh', city: 'Dhamtari', state: 'Chhattisgarh', lat: 20.7072, lng: 81.5498 },
  { keys: ['madurai'], displayName: 'Madurai, Tamil Nadu', city: 'Madurai', state: 'Tamil Nadu', lat: 9.9252, lng: 78.1198 },
  { keys: ['varanasi', 'banaras'], displayName: 'Varanasi, Uttar Pradesh', city: 'Varanasi', state: 'Uttar Pradesh', lat: 25.3176, lng: 82.9739 },
  { keys: ['kochi', 'cochin', 'ernakulam'], displayName: 'Kochi, Kerala', city: 'Kochi', state: 'Kerala', lat: 9.9312, lng: 76.2673 },
  { keys: ['coimbatore'], displayName: 'Coimbatore, Tamil Nadu', city: 'Coimbatore', state: 'Tamil Nadu', lat: 11.0168, lng: 76.9558 },
  { keys: ['surat'], displayName: 'Surat, Gujarat', city: 'Surat', state: 'Gujarat', lat: 21.1702, lng: 72.8311 },
  { keys: ['vadodara', 'baroda'], displayName: 'Vadodara, Gujarat', city: 'Vadodara', state: 'Gujarat', lat: 22.3072, lng: 73.1812 },
  { keys: ['aurangabad', 'sambhajinagar'], displayName: 'Chhatrapati Sambhajinagar (Aurangabad), Maharashtra', city: 'Aurangabad', state: 'Maharashtra', lat: 19.8762, lng: 75.3433 },
  { keys: ['jamshedpur'], displayName: 'Jamshedpur, Jharkhand', city: 'Jamshedpur', state: 'Jharkhand', lat: 22.8046, lng: 86.2029 },
  { keys: ['kanpur'], displayName: 'Kanpur, Uttar Pradesh', city: 'Kanpur', state: 'Uttar Pradesh', lat: 26.4499, lng: 80.3319 },
  { keys: ['agra'], displayName: 'Agra, Uttar Pradesh', city: 'Agra', state: 'Uttar Pradesh', lat: 27.1767, lng: 78.0081 },
  { keys: ['prayagraj', 'allahabad'], displayName: 'Prayagraj, Uttar Pradesh', city: 'Prayagraj', state: 'Uttar Pradesh', lat: 25.4358, lng: 81.8463 },
  { keys: ['amritsar'], displayName: 'Amritsar, Punjab', city: 'Amritsar', state: 'Punjab', lat: 31.634, lng: 74.8723 },
  { keys: ['goa', 'panaji', 'bambolim'], displayName: 'Goa', city: 'Goa', state: 'Goa', lat: 15.4628, lng: 73.8568 },
  { keys: ['udaipur'], displayName: 'Udaipur, Rajasthan', city: 'Udaipur', state: 'Rajasthan', lat: 24.5854, lng: 73.7125 },
  { keys: ['kota'], displayName: 'Kota, Rajasthan', city: 'Kota', state: 'Rajasthan', lat: 25.2138, lng: 75.8648 },
  { keys: ['dibrugarh'], displayName: 'Dibrugarh, Assam', city: 'Dibrugarh', state: 'Assam', lat: 27.4728, lng: 94.912 },
  { keys: ['mysuru', 'mysore'], displayName: 'Mysuru, Karnataka', city: 'Mysuru', state: 'Karnataka', lat: 12.2958, lng: 76.6394 },
  { keys: ['manipal', 'udupi'], displayName: 'Manipal, Karnataka', city: 'Manipal', state: 'Karnataka', lat: 13.3525, lng: 74.7868 },
  { keys: ['burla', 'sambalpur'], displayName: 'Burla / Sambalpur, Odisha', city: 'Burla', state: 'Odisha', lat: 21.5008, lng: 83.8698 },
  { keys: ['berhampur', 'brahmapur'], displayName: 'Berhampur, Odisha', city: 'Berhampur', state: 'Odisha', lat: 19.315, lng: 84.7941 },
  { keys: ['ludhiana'], displayName: 'Ludhiana, Punjab', city: 'Ludhiana', state: 'Punjab', lat: 30.901, lng: 75.8573 },
  { keys: ['patiala'], displayName: 'Patiala, Punjab', city: 'Patiala', state: 'Punjab', lat: 30.3398, lng: 76.3869 },
  { keys: ['dehradun'], displayName: 'Dehradun, Uttarakhand', city: 'Dehradun', state: 'Uttarakhand', lat: 30.3165, lng: 78.0322 },
  { keys: ['agartala'], displayName: 'Agartala, Tripura', city: 'Agartala', state: 'Tripura', lat: 23.8315, lng: 91.2868 },
  { keys: ['gangtok'], displayName: 'Gangtok, Sikkim', city: 'Gangtok', state: 'Sikkim', lat: 27.3314, lng: 88.6138 },
  { keys: ['rohtak'], displayName: 'Rohtak, Haryana', city: 'Rohtak', state: 'Haryana', lat: 28.8955, lng: 76.6066 },
  { keys: ['raebareli', 'rae bareli'], displayName: 'Raebareli, Uttar Pradesh', city: 'Raebareli', state: 'Uttar Pradesh', lat: 26.2144, lng: 81.2528 },
  { keys: ['srinagar', 'soura'], displayName: 'Srinagar, Jammu & Kashmir', city: 'Srinagar', state: 'Jammu & Kashmir', lat: 34.0837, lng: 74.7973 },
  { keys: ['tirupati'], displayName: 'Tirupati, Andhra Pradesh', city: 'Tirupati', state: 'Andhra Pradesh', lat: 13.6288, lng: 79.4192 },
  { keys: ['faridabad'], displayName: 'Faridabad, Haryana', city: 'Faridabad', state: 'Haryana', lat: 28.4089, lng: 77.3178 },
  { keys: ['mangaluru', 'mangalore'], displayName: 'Mangaluru (Mangalore), Karnataka', city: 'Mangaluru', state: 'Karnataka', lat: 12.9141, lng: 74.856 },
  { keys: ['bikaner'], displayName: 'Bikaner, Rajasthan', city: 'Bikaner', state: 'Rajasthan', lat: 28.0229, lng: 73.3119 },
];

const geocodeCache = new Map<string, { value: ResolvedLocation | null; expiresAt: number }>();
const osmHospitalCache = new Map<string, { value: OsmHospitalListing[]; expiresAt: number }>();
const CACHE_TTL_MS = 1000 * 60 * 15;

const NOMINATIM_HEADERS = {
  'User-Agent': 'DispatcherPanelEmergencyProject/1.0 (college-major-project)',
  Accept: 'application/json',
};

export function matchLocalIndianPlace(query: string): ResolvedLocation | null {
  const clean = query.trim();
  if (!clean) return null;
  const lower = clean.toLowerCase();
  const exact = KNOWN_INDIAN_PLACES.find((p) => p.keys.some((k) => lower === k));
  const matched =
    exact ||
    KNOWN_INDIAN_PLACES.find((p) =>
      p.keys.some((k) => k.length >= 3 && new RegExp(`\\b${k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'i').test(lower))
    );
  if (!matched) return null;
  return {
    query: clean,
    displayName: matched.displayName,
    city: matched.city,
    state: matched.state,
    lat: matched.lat,
    lng: matched.lng,
    source: 'local-directory',
  };
}

export async function resolveIndianLocation(query: string): Promise<ResolvedLocation | null> {
  const clean = query.trim();
  if (!clean) return null;

  const lower = clean.toLowerCase();
  const cached = geocodeCache.get(lower);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const exactKnown = KNOWN_INDIAN_PLACES.find((p) => p.keys.some((k) => lower === k));
  if (exactKnown) {
    const resolved: ResolvedLocation = {
      query: clean,
      displayName: exactKnown.displayName,
      city: exactKnown.city,
      state: exactKnown.state,
      lat: exactKnown.lat,
      lng: exactKnown.lng,
      source: 'local-directory',
    };
    geocodeCache.set(lower, { value: resolved, expiresAt: Date.now() + CACHE_TTL_MS });
    return resolved;
  }

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4000);
    const url = `https://nominatim.openstreetmap.org/search?countrycodes=in&format=jsonv2&addressdetails=1&limit=1&q=${encodeURIComponent(
      clean
    )}`;
    const res = await fetch(url, {
      headers: NOMINATIM_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (res.ok) {
      const json = (await res.json()) as Array<{
        lat: string;
        lon: string;
        display_name: string;
        address?: {
          city?: string;
          town?: string;
          village?: string;
          state_district?: string;
          state?: string;
        };
      }>;
      if (json.length > 0) {
        const hit = json[0];
        const lat = Number.parseFloat(hit.lat);
        const lng = Number.parseFloat(hit.lon);
        const city =
          hit.address?.city ||
          hit.address?.town ||
          hit.address?.village ||
          hit.address?.state_district ||
          clean;
        const state = hit.address?.state || 'India';
        const resolved: ResolvedLocation = {
          query: clean,
          displayName: hit.display_name,
          city,
          state,
          lat,
          lng,
          source: 'openstreetmap-nominatim',
        };
        geocodeCache.set(lower, { value: resolved, expiresAt: Date.now() + CACHE_TTL_MS });
        return resolved;
      }
    }
  } catch {
    // Fall through to partial known match
  }

  const partialKnown = KNOWN_INDIAN_PLACES.find((p) => p.keys.some((k) => lower.includes(k)));
  if (partialKnown) {
    const resolved: ResolvedLocation = {
      query: clean,
      displayName: partialKnown.displayName,
      city: partialKnown.city,
      state: partialKnown.state,
      lat: partialKnown.lat,
      lng: partialKnown.lng,
      source: 'local-directory',
    };
    geocodeCache.set(lower, { value: resolved, expiresAt: Date.now() + CACHE_TTL_MS });
    return resolved;
  }

  return null;
}

export async function fetchOsmNearbyHospitals(
  lat: number,
  lng: number,
  limit = 12
): Promise<OsmHospitalListing[]> {
  const cacheKey = `v2:${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = osmHospitalCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const delta = 0.14;
  const viewbox = `${(lng - delta).toFixed(4)},${(lat + delta).toFixed(4)},${(lng + delta).toFixed(
    4
  )},${(lat - delta).toFixed(4)}`;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 4500);
    const url = `https://nominatim.openstreetmap.org/search?countrycodes=in&format=jsonv2&extratags=1&addressdetails=1&bounded=1&viewbox=${encodeURIComponent(
      viewbox
    )}&limit=${limit + 6}&q=hospital`;
    const res = await fetch(url, {
      headers: NOMINATIM_HEADERS,
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!res.ok) return [];

    const data = (await res.json()) as Array<{
      osm_type: string;
      osm_id: number;
      lat: string;
      lon: string;
      name?: string;
      display_name: string;
      extratags?: Record<string, string>;
      address?: {
        city?: string;
        town?: string;
        state_district?: string;
        state?: string;
        postcode?: string;
        suburb?: string;
      };
    }>;

    const seenNames = new Set<string>();
    const listings: OsmHospitalListing[] = [];

    for (const item of data) {
      const title = item.name?.trim() || item.display_name.split(',')[0].trim();
      if (!title || title.toLowerCase() === 'hospital' || title.toLowerCase() === 'clinic') {
        continue;
      }
      const norm = title.toLowerCase();
      if (seenNames.has(norm)) continue;
      seenNames.add(norm);

      const itemLat = Number.parseFloat(item.lat);
      const itemLng = Number.parseFloat(item.lon);
      const phone =
        item.extratags?.phone ||
        item.extratags?.['contact:phone'] ||
        item.extratags?.['contact:mobile'] ||
        null;
      const email = item.extratags?.email || item.extratags?.['contact:email'] || null;
      const website = item.extratags?.website || item.extratags?.['contact:website'] || null;

      listings.push({
        id: `osm-${item.osm_type}-${item.osm_id}`,
        name: title,
        address: item.display_name,
        city:
          item.address?.city ||
          item.address?.town ||
          item.address?.suburb ||
          item.address?.state_district ||
          'India',
        district: item.address?.state_district || null,
        state: item.address?.state || null,
        postcode: item.address?.postcode || null,
        lat: itemLat,
        lng: itemLng,
        distanceKm: haversineDistanceKm(lat, lng, itemLat, itemLng),
        bearing: calculateCompassBearing(lat, lng, itemLat, itemLng),
        phone,
        email,
        website,
        operator: item.extratags?.operator || null,
        operatorType: item.extratags?.['operator:type'] || null,
        beds: item.extratags?.beds || null,
        wheelchair: item.extratags?.wheelchair || null,
        openingHours: item.extratags?.opening_hours || null,
        emergencyYes: item.extratags?.emergency === 'yes',
        osmType: item.osm_type,
        osmUrl: `https://www.openstreetmap.org/${item.osm_type}/${item.osm_id}`,
        source: 'OpenStreetMap Public Listing (Verify before calling)',
      });
    }

    const sorted = listings.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, limit);
    osmHospitalCache.set(cacheKey, { value: sorted, expiresAt: Date.now() + CACHE_TTL_MS });
    return sorted;
  } catch {
    return [];
  }
}
