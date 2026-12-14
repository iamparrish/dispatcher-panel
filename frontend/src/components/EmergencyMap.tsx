import { useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Link } from 'react-router-dom';

export interface MapMarkerItem {
  id: string;
  title: string;
  subtitle?: string;
  lat: number;
  lng: number;
  kind: 'user' | 'hospital' | 'osm-hospital' | 'ambulance';
  detailPath?: string;
  distanceKm?: number | null;
}

function createPinIcon(color: string, label: string) {
  return L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="background:${color};color:#fff;width:30px;height:30px;border-radius:9999px;border:2.5px solid #fff;box-shadow:0 2px 6px rgba(0,0,0,0.35);display:flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;font-family:Inter,sans-serif;">${label}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  });
}

const ICONS = {
  user: createPinIcon('#13253F', '★'),
  hospital: createPinIcon('#0F7C86', 'H'),
  'osm-hospital': createPinIcon('#2563EB', 'H+'),
  ambulance: createPinIcon('#D93F45', 'A'),
};

function RecenterMap({ lat, lng }: { lat: number; lng: number }) {
  const map = useMap();
  useEffect(() => {
    map.setView([lat, lng], map.getZoom(), { animate: false });
  }, [lat, lng, map]);
  return null;
}

function MapClickHandler({ onMapClick }: { onMapClick?: (lat: number, lng: number) => void }) {
  useMapEvents({
    click(e) {
      if (onMapClick) {
        onMapClick(Number(e.latlng.lat.toFixed(6)), Number(e.latlng.lng.toFixed(6)));
      }
    },
  });
  return null;
}

export function EmergencyMap({
  center,
  markers,
  heightClass = 'h-[420px]',
  zoom = 12,
  onMapClick,
}: {
  center: [number, number];
  markers: MapMarkerItem[];
  heightClass?: string;
  zoom?: number;
  onMapClick?: (lat: number, lng: number) => void;
}) {
  return (
    <div className={`w-full ${heightClass} rounded-2xl overflow-hidden border border-[var(--border-subtle)] shadow-sm relative z-10`}>
      <MapContainer center={center} zoom={zoom} className="w-full h-full" scrollWheelZoom={false}>
        <RecenterMap lat={center[0]} lng={center[1]} />
        <MapClickHandler onMapClick={onMapClick} />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {markers.map((m) => (
          <Marker key={`${m.kind}-${m.id}`} position={[m.lat, m.lng]} icon={ICONS[m.kind]}>
            <Popup>
              <div className="min-w-[180px] space-y-1 text-slate-900">
                <div className="font-bold text-sm leading-snug">{m.title}</div>
                {m.subtitle && <div className="text-xs text-slate-600">{m.subtitle}</div>}
                {typeof m.distanceKm === 'number' && (
                  <div className="text-xs font-semibold text-teal-800">
                    {m.distanceKm.toFixed(1)} km straight-line
                  </div>
                )}
                <div className="pt-1 flex flex-wrap gap-2">
                  {m.detailPath && (
                    <Link
                      to={m.detailPath}
                      className="text-xs font-bold text-teal-700 underline"
                    >
                      View details
                    </Link>
                  )}
                  <a
                    href={`https://www.openstreetmap.org/directions?to=${m.lat}%2C${m.lng}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-bold text-slate-700 underline"
                  >
                    Directions
                  </a>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
}
