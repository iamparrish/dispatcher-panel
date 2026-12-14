import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertOctagon, PhoneCall, MapPin, Send, ShieldCheck } from 'lucide-react';
import { apiFetch } from '../lib/api';

export function RequestHelpPage() {
  const challenge = useMemo(() => {
    const a = Math.floor(Math.random() * 6) + 2;
    const b = Math.floor(Math.random() * 6) + 2;
    return { a, b, expected: a + b };
  }, []);

  const [locationText, setLocationText] = useState('');
  const [city, setCity] = useState('Raipur');
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [victimCount, setVictimCount] = useState('1');
  const [visibleCondition, setVisibleCondition] = useState('');
  const [severity, setSeverity] = useState<'CRITICAL' | 'SERIOUS' | 'MINOR'>('SERIOUS');
  const [callbackPhone, setCallbackPhone] = useState('');
  const [humanAnswer, setHumanAnswer] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [geoMsg, setGeoMsg] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<{
    trackingCode: string;
    caseCode: string;
    status: string;
    warning: string;
  } | null>(null);

  const attachGps = () => {
    if (!navigator.geolocation) {
      setGeoMsg('Location unavailable in this browser. Please type the exact landmark.');
      return;
    }
    setGeoMsg('Getting GPS...');
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        setGeoMsg(
          `GPS attached (${pos.coords.latitude.toFixed(4)}, ${pos.coords.longitude.toFixed(4)})`
        );
      },
      () => setGeoMsg('Location permission denied. Type the landmark manually.'),
      { timeout: 8000 }
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = await apiFetch<{
        trackingCode: string;
        caseCode: string;
        status: string;
        warning: string;
      }>('/api/cases/demo-request', {
        method: 'POST',
        body: JSON.stringify({
          locationText,
          city,
          lat: coords?.lat,
          lng: coords?.lng,
          victimCount: Number(victimCount),
          visibleCondition,
          severity,
          callbackPhone,
          humanCheckAnswer: Number(humanAnswer),
          humanCheckExpected: challenge.expected,
          honeypot,
        }),
      });
      setSubmittedResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* LARGE PROTOTYPE WARNING BEFORE SUBMISSION */}
      <div
        role="alert"
        className="p-5 sm:p-6 rounded-2xl bg-[#D93F45] text-white shadow-lg space-y-3"
      >
        <div className="flex items-start gap-3">
          <AlertOctagon className="w-8 h-8 shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h1 className="text-xl sm:text-2xl font-extrabold uppercase tracking-tight">
              PROTOTYPE DEMO ONLY — DOES NOT SEND AN AMBULANCE
            </h1>
            <p className="text-base font-semibold">
              Submitting this form creates a demo case in the college dispatcher queue only. In a
              real emergency, you MUST call 112 immediately.
            </p>
          </div>
        </div>
        <a
          href="tel:112"
          className="btn-touch inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-white text-[#D93F45] font-extrabold text-lg"
        >
          <PhoneCall className="w-5 h-5" aria-hidden="true" />
          <span>CALL 112 RIGHT NOW</span>
        </a>
      </div>

      {submittedResult ? (
        <section className="p-6 rounded-2xl bg-[var(--bg-card)] border-2 border-[#0F7C86] shadow-sm space-y-5">
          <div className="flex items-center gap-2.5 text-emerald-700 dark:text-emerald-300">
            <ShieldCheck className="w-7 h-7 shrink-0" aria-hidden="true" />
            <h2 className="text-2xl font-extrabold">Demo Case Added to Dispatcher Queue</h2>
          </div>

          {/* LARGE PROTOTYPE WARNING AFTER SUBMISSION */}
          <div className="p-5 rounded-xl bg-red-50 dark:bg-red-950/60 border-2 border-[#D93F45] text-red-950 dark:text-red-100 space-y-2">
            <div className="text-lg font-extrabold">
              REMINDER: NO REAL AMBULANCE HAS BEEN DISPATCHED. YOU MUST CALL 112!
            </div>
            <p className="text-sm">{submittedResult.warning}</p>
          </div>

          <div className="p-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] space-y-2">
            <div className="text-sm text-[var(--text-secondary)]">Your Private Tracking Code:</div>
            <div className="text-2xl sm:text-3xl font-mono font-extrabold tracking-wider text-[#0F7C86] dark:text-[#38BDF8]">
              {submittedResult.trackingCode}
            </div>
            <p className="text-xs text-[var(--text-secondary)]">
              Save this code to view request status without exposing personal details.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Link
              to={`/track/${submittedResult.trackingCode}`}
              className="btn-touch inline-flex items-center justify-center px-5 py-3 rounded-xl bg-[#0F7C86] text-white font-bold"
            >
              Open Status Tracking Page →
            </Link>
            <a
              href="tel:112"
              className="btn-touch inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#D93F45] text-white font-extrabold"
            >
              <PhoneCall className="w-5 h-5" aria-hidden="true" />
              <span>Call 112</span>
            </a>
          </div>
        </section>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-4"
        >
          <h2 className="text-xl font-extrabold">Demo Crash Help Request Form</h2>

          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-300 text-red-900 dark:text-red-100 text-sm font-semibold"
            >
              {error}
            </div>
          )}

          {/* Honeypot */}
          <input
            type="text"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
            tabIndex={-1}
            autoComplete="off"
            className="hidden"
            aria-hidden="true"
          />

          <div className="space-y-2">
            <label htmlFor="req-location" className="block text-sm font-bold">
              Exact Location / Landmark / Highway Stretch *
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="req-location"
                type="text"
                required
                value={locationText}
                onChange={(e) => setLocationText(e.target.value)}
                placeholder="e.g. NH-53 near Kumhari Toll Plaza towards Bhilai"
                className="flex-1 min-h-[48px] px-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
              />
              <button
                type="button"
                onClick={attachGps}
                className="btn-touch inline-flex items-center justify-center gap-1.5 px-4 rounded-xl border border-[#0F7C86] text-[#0F7C86] dark:text-[#38BDF8] font-bold cursor-pointer"
              >
                <MapPin className="w-4 h-4" aria-hidden="true" />
                <span>GPS</span>
              </button>
            </div>
            {geoMsg && <div className="text-xs text-[var(--text-secondary)]">{geoMsg}</div>}
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="req-city" className="block text-sm font-bold mb-1">
                Nearest City
              </label>
              <input
                id="req-city"
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
              />
            </div>

            <div>
              <label htmlFor="req-victims" className="block text-sm font-bold mb-1">
                Number of Victims *
              </label>
              <input
                id="req-victims"
                type="number"
                min={1}
                max={50}
                required
                value={victimCount}
                onChange={(e) => setVictimCount(e.target.value)}
                className="w-full min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
              />
            </div>

            <div>
              <label htmlFor="req-severity" className="block text-sm font-bold mb-1">
                Estimated Severity
              </label>
              <select
                id="req-severity"
                value={severity}
                onChange={(e) => setSeverity(e.target.value as any)}
                className="w-full min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
              >
                <option value="CRITICAL">Critical (Unconscious / Heavy Bleeding)</option>
                <option value="SERIOUS">Serious (Fracture / Chest Pain)</option>
                <option value="MINOR">Minor (Alert / Small Cuts)</option>
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="req-condition" className="block text-sm font-bold mb-1">
              Visible Condition *
            </label>
            <textarea
              id="req-condition"
              required
              rows={3}
              value={visibleCondition}
              onChange={(e) => setVisibleCondition(e.target.value)}
              placeholder="e.g. Rider awake, bleeding on right leg, helmet on"
              className="w-full p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
            />
          </div>

          <div>
            <label htmlFor="req-phone" className="block text-sm font-bold mb-1">
              Callback Phone Number (Kept private — never shown on public tracking page) *
            </label>
            <input
              id="req-phone"
              type="tel"
              required
              value={callbackPhone}
              onChange={(e) => setCallbackPhone(e.target.value)}
              placeholder="+91 98XXXXXX10"
              className="w-full min-h-[48px] px-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]">
            <label htmlFor="req-human" className="block text-sm font-bold mb-1">
              Spam Protection Check: What is {challenge.a} + {challenge.b}? *
            </label>
            <input
              id="req-human"
              type="number"
              required
              value={humanAnswer}
              onChange={(e) => setHumanAnswer(e.target.value)}
              placeholder="Enter sum"
              className="w-36 min-h-[48px] px-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="btn-touch w-full inline-flex items-center justify-center gap-2 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-extrabold text-base cursor-pointer disabled:opacity-60"
          >
            <Send className="w-5 h-5" aria-hidden="true" />
            <span>{submitting ? 'Submitting Demo Request...' : 'Submit Demo Request'}</span>
          </button>
        </form>
      )}
    </div>
  );
}
