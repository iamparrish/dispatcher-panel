import React, { useState } from 'react';
import { Flag, X, AlertTriangle } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { SuccessBanner } from './StateViews';

export type ReportEntityType = 'HOSPITAL' | 'AMBULANCE' | 'CONTACT' | 'MEDICINE';

export function ReportWrongInfoButton({
  entityType,
  entityId,
  entityName,
}: {
  entityType: ReportEntityType;
  entityId: string;
  entityName: string;
}) {
  const [open, setOpen] = useState(false);
  const [issue, setIssue] = useState('Wrong phone number or closed');
  const [details, setDetails] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await apiFetch<{ message: string }>('/api/report-issue', {
        method: 'POST',
        body: JSON.stringify({
          entityType,
          entityId,
          issue,
          details: details.trim() || undefined,
          websiteHoneypot: honeypot,
        }),
      });
      setSuccessMsg(res.message);
      setDetails('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not submit report');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setOpen(true);
          setSuccessMsg(null);
          setError(null);
        }}
        className="btn-touch inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] hover:border-[#0F7C86] text-sm font-semibold cursor-pointer"
      >
        <Flag className="w-4 h-4 text-amber-600" aria-hidden="true" />
        <span>Report wrong information</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="report-dialog-title"
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
        >
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 id="report-dialog-title" className="text-lg font-extrabold">
                  Report Wrong Information
                </h2>
                <p className="text-sm text-[var(--text-secondary)]">{entityName}</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close report dialog"
                className="p-2 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {successMsg ? (
              <div className="space-y-4">
                <SuccessBanner message={successMsg} />
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="btn-touch w-full rounded-xl bg-[#0F7C86] text-white font-bold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="p-3 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-300 text-sm text-red-900 dark:text-red-100 flex items-center gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{error}</span>
                  </div>
                )}

                <input
                  type="text"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  className="hidden"
                  aria-hidden="true"
                />

                <div>
                  <label htmlFor="report-issue-type" className="block text-sm font-semibold mb-1">
                    What is incorrect?
                  </label>
                  <select
                    id="report-issue-type"
                    value={issue}
                    onChange={(e) => setIssue(e.target.value)}
                    className="w-full min-h-[48px] px-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                  >
                    <option value="Wrong phone number or closed">Wrong phone number or not reachable</option>
                    <option value="Wrong address or map pin">Wrong address or map location</option>
                    <option value="Bed / ICU / facility details outdated">Bed / ICU / facility details outdated</option>
                    <option value="Availability status is wrong">Availability status is wrong</option>
                    <option value="Medical caution or source needs correction">Medical caution or source needs correction</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="report-details" className="block text-sm font-semibold mb-1">
                    Correct details or note (optional)
                  </label>
                  <textarea
                    id="report-details"
                    rows={3}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Share what needs to be updated (no personal info needed)..."
                    className="w-full p-3 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
                  />
                </div>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    className="btn-touch flex-1 rounded-xl border border-[var(--border-subtle)] font-semibold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn-touch flex-1 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold cursor-pointer disabled:opacity-60"
                  >
                    {submitting ? 'Sending...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
