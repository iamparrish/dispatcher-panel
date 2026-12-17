import { useState } from 'react';
import { createPortal } from 'react-dom';
import { MessageSquare, Share2, Copy, MapPin, X, CheckCircle2, AlertTriangle } from 'lucide-react';

export function SosHelperModal({
  initialLocationText = '',
  initialCoords = null,
}: {
  initialLocationText?: string;
  initialCoords?: { lat: number; lng: number } | null;
}) {
  const [open, setOpen] = useState(false);
  const [locationText, setLocationText] = useState(initialLocationText);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(initialCoords);
  const [geoStatus, setGeoStatus] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const requestGps = () => {
    if (!navigator.geolocation) {
      setGeoStatus('Location is unavailable in this browser. Please type your landmark below.');
      return;
    }
    setGeoStatus('Requesting GPS location...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoStatus('GPS coordinates attached.');
      },
      () => {
        setGeoStatus('Location permission denied. Type your road/city landmark below.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const timestamp = new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  });

  const mapLink = coords
    ? `https://www.openstreetmap.org/?mlat=${coords.lat.toFixed(5)}&mlon=${coords.lng.toFixed(
        5
      )}#map=16/${coords.lat.toFixed(5)}/${coords.lng.toFixed(5)}`
    : 'Location coordinates not attached';

  const sosMessage = [
    'ROAD ACCIDENT EMERGENCY — PLEASE HELP',
    locationText ? `Landmark / Area: ${locationText}` : null,
    coords ? `Map Pin: ${mapLink}` : 'Map Pin: (Please attach or share live location)',
    `Time: ${timestamp}`,
    'Please call 112 (Emergency) or reach me immediately.',
  ]
    .filter(Boolean)
    .join('\n');

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(sosMessage)}`;
  const smsUrl = `sms:?body=${encodeURIComponent(sosMessage)}`;

  const copyMessage = async () => {
    try {
      await navigator.clipboard.writeText(sosMessage);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Fallback ignored
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          if (!coords && initialCoords) setCoords(initialCoords);
          if (!locationText && initialLocationText) setLocationText(initialLocationText);
        }}
        className="btn-touch inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold shadow-sm cursor-pointer"
      >
        <Share2 className="w-5 h-5" aria-hidden="true" />
        <span>SOS Message (WhatsApp / SMS)</span>
      </button>

      {open &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="sos-dialog-title"
            className="fixed inset-0 z-[100] bg-black/60 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-lg rounded-2xl bg-[var(--bg-card)] text-[var(--text-primary)] border border-[var(--border-subtle)] shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="sos-dialog-title" className="text-xl font-extrabold">
                  Prepare SOS Emergency Message
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">
                  Generates a message with your map location & time for family or local contacts.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close SOS helper"
                className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 text-sm flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <strong>Important:</strong> This prepares your message only.{' '}
                <strong>You must choose the recipient and press Send</strong> inside WhatsApp or
                your SMS app. Call <strong>112</strong> first in any crash.
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={requestGps}
                  className="btn-touch inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-semibold cursor-pointer"
                >
                  <MapPin className="w-4 h-4" aria-hidden="true" />
                  <span>{coords ? 'Refresh GPS Pin' : 'Attach My GPS Location'}</span>
                </button>
                {geoStatus && (
                  <span className="text-xs self-center text-[var(--text-secondary)]">{geoStatus}</span>
                )}
              </div>

              <div>
                <label htmlFor="sos-landmark" className="block text-sm font-semibold mb-1">
                  Landmark, Highway or Area Name
                </label>
                <input
                  id="sos-landmark"
                  type="text"
                  value={locationText}
                  onChange={(e) => setLocationText(e.target.value)}
                  placeholder="e.g. NH-53 near Kumhari Toll Plaza"
                  className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                />
              </div>

              <div>
                <div className="text-sm font-semibold mb-1">Preview Message</div>
                <pre className="whitespace-pre-wrap text-sm p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] font-sans">
                  {sosMessage}
                </pre>
              </div>
            </div>

            <div className="grid sm:grid-cols-3 gap-2.5 pt-1">
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-touch inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold"
              >
                <MessageSquare className="w-4 h-4" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <a
                href={smsUrl}
                className="btn-touch inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold"
              >
                <Share2 className="w-4 h-4" aria-hidden="true" />
                <span>SMS App</span>
              </a>
              <button
                type="button"
                onClick={copyMessage}
                className="btn-touch inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] font-bold cursor-pointer"
              >
                {copied ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" aria-hidden="true" />
                    <span>Copy Text</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
}
