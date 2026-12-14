import React, { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Search, AlertTriangle, PhoneCall, MessageCircle, ExternalLink } from 'lucide-react';
import { apiFetch } from '../lib/api';
import { useLanguage } from '../context/LanguageContext';
import { StatusBadge } from '../components/StatusBadge';
import { LoadingState, ErrorState, EmptyState } from '../components/StateViews';
import { ReportWrongInfoButton } from '../components/ReportWrongInfoModal';

export function MedicinesPage() {
  const { lang } = useLanguage();
  const [category, setCategory] = useState<string>('');
  const [search, setSearch] = useState<string>('');
  const [selectedMed, setSelectedMed] = useState<any | null>(null);
  const [question, setQuestion] = useState('');
  const [answerState, setAnswerState] = useState<{
    answer: string;
    usedGemini: boolean;
    refusedDosing: boolean;
  } | null>(null);

  const query = useQuery({
    queryKey: ['medicines-guide', category, search],
    queryFn: () => {
      const p = new URLSearchParams();
      if (category) p.set('category', category);
      if (search.trim()) p.set('query', search.trim());
      return apiFetch<{ count: number; disclaimer: string; items: any[] }>(
        `/api/medicines?${p.toString()}`
      );
    },
  });

  const askMutation = useMutation({
    mutationFn: (payload: { medicineId: string; question: string; language: 'en' | 'hi' }) =>
      apiFetch<{ answer: string; usedGemini: boolean; refusedDosing: boolean }>(
        '/api/medicines/ask',
        {
          method: 'POST',
          body: JSON.stringify(payload),
        }
      ),
    onSuccess: (data) => setAnswerState(data),
  });

  const handleAskFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMed || !question.trim()) return;
    askMutation.mutate({
      medicineId: selectedMed.id,
      question: question.trim(),
      language: lang,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">Medicine & First-Aid Supplies Guide</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            First-aid supplies, OTC awareness, and hospital-only treatments from the project report.
          </p>
        </div>
        <a
          href="tel:112"
          className="btn-touch inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-[#D93F45] text-white font-extrabold shrink-0"
        >
          <PhoneCall className="w-5 h-5" aria-hidden="true" />
          <span>Call 112 First</span>
        </a>
      </div>

      {/* Mandatory Medical Notice */}
      <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 space-y-2">
        <div className="flex items-start gap-2.5 text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Safety First — Not Medical Advice:</strong> In a serious injury, call{' '}
            <strong>112</strong> first. This site does NOT prescribe or give doses. Dose and choice
            of medicine must come from a doctor or product label. Entries display{' '}
            <strong>"Awaiting doctor or pharmacist review"</strong> until formally approved.
          </div>
        </div>
      </div>

      {/* Category Overview & Storage Safety */}
      <div className="grid md:grid-cols-3 gap-3 text-sm">
        <div className="card-elevated p-4 rounded-2xl">
          <div className="font-extrabold text-[#0F7C86]">Category A: First-Aid Supplies (10)</div>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            Gauze, gloves, bandages, saline, burn dressings &amp; blankets safe for car/bike kits.
            Check expiry dates every 6 months.
          </p>
        </div>
        <div className="card-elevated p-4 rounded-2xl">
          <div className="font-extrabold text-amber-700 dark:text-amber-300">
            Category B: OTC Awareness (8)
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            General awareness for minor aches/scrapes only. Never give oral painkillers (like
            NSAIDs) when there is active bleeding or severe trauma.
          </p>
        </div>
        <div className="card-elevated p-4 rounded-2xl">
          <div className="font-extrabold text-[#D93F45]">
            Category C: Hospital-Only Care (12)
          </div>
          <p className="text-xs text-[var(--text-secondary)] mt-1">
            IV fluids, blood products, tranexamic acid, tetanus prophylaxis &amp; oxygen given only
            by trained clinicians — showing why reaching a hospital quickly matters.
          </p>
        </div>
      </div>

      {/* Category Tabs + Search */}
      <div className="flex flex-col md:flex-row gap-3">
        <div className="flex flex-wrap gap-2">
          {[
            { id: '', label: 'All (30)' },
            { id: 'SUPPLY', label: 'First-Aid Supplies' },
            { id: 'OTC', label: 'Over-the-Counter (Awareness)' },
            { id: 'HOSPITAL_ONLY', label: 'Hospital-Only Treatments' },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setCategory(tab.id)}
              className={`btn-touch px-4 py-2 rounded-xl font-bold border text-sm cursor-pointer ${
                category === tab.id
                  ? 'bg-[#0F7C86] text-white border-[#0F7C86]'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="relative flex-1 flex items-center">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search supply, medicine, or caution (e.g. ibuprofen, gauze, burn)..."
            aria-label="Search medicines and supplies"
            className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]"
          />
        </div>
      </div>

      {query.isLoading && <LoadingState message="Loading medicine & supplies entries..." />}
      {query.isError && <ErrorState message={query.error.message} onRetry={() => query.refetch()} />}
      {query.data && query.data.items.length === 0 && (
        <EmptyState
          action={
            <button
              type="button"
              onClick={() => {
                setCategory('');
                setSearch('');
              }}
              className="btn-touch px-4 py-2 rounded-xl bg-[#0F7C86] text-white font-bold cursor-pointer"
            >
              Reset Search
            </button>
          }
        />
      )}

      {/* Selected Entry Follow-up Question Panel */}
      {selectedMed && (
        <section
          aria-label="Follow-up question on selected medicine entry"
          className="p-5 rounded-2xl bg-[var(--bg-card)] border-2 border-[#0F7C86] shadow-md space-y-3"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="text-xs font-bold uppercase text-[#0F7C86] dark:text-[#38BDF8]">
                Follow-Up Questions (Answered strictly from this entry only)
              </div>
              <h2 className="text-lg font-extrabold">{selectedMed.name}</h2>
            </div>
            <button
              type="button"
              onClick={() => {
                setSelectedMed(null);
                setAnswerState(null);
                setQuestion('');
              }}
              className="text-sm font-bold underline cursor-pointer"
            >
              Close
            </button>
          </div>

          <form onSubmit={handleAskFollowUp} className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={`Ask about ${selectedMed.name} (e.g. "Why avoid when bleeding?" or "Where to buy?")`}
              aria-label="Follow-up question on selected entry"
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)]"
            />
            <button
              type="submit"
              disabled={askMutation.isPending}
              className="btn-touch px-5 rounded-xl bg-[#0F7C86] text-white font-bold cursor-pointer disabled:opacity-60"
            >
              {askMutation.isPending ? 'Checking Entry...' : 'Answer From Entry'}
            </button>
          </form>

          {askMutation.isError && (
            <ErrorState
              message={askMutation.error.message}
              onRetry={() => {
                if (selectedMed && question.trim()) {
                  askMutation.mutate({
                    medicineId: selectedMed.id,
                    question: question.trim(),
                    language: lang,
                  });
                }
              }}
            />
          )}

          {answerState && (
            <div className="p-4 rounded-xl bg-[var(--bg-page)] border border-[var(--border-subtle)] text-sm space-y-1.5">
              <div className="text-xs font-bold uppercase text-[#0F7C86] dark:text-[#38BDF8]">
                {answerState.usedGemini
                  ? 'Gemini Entry-Grounded Answer'
                  : 'Direct Entry-Grounded Answer'}
              </div>
              <p>{answerState.answer}</p>
            </div>
          )}
        </section>
      )}

      {query.data && query.data.items.length > 0 && (
        <div className="grid md:grid-cols-2 gap-4">
          {query.data.items.map((m) => (
            <article
              key={m.id}
              className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm flex flex-col justify-between gap-3"
            >
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span
                    className={`text-xs font-extrabold uppercase px-2.5 py-1 rounded-lg ${
                      m.category === 'HOSPITAL_ONLY'
                        ? 'bg-red-100 text-red-900 dark:bg-red-950 dark:text-red-200'
                        : 'bg-teal-50 text-teal-900 dark:bg-teal-950 dark:text-teal-200'
                    }`}
                  >
                    {m.category.replace('_', ' ')} • Rx: {m.prescriptionNeeded}
                  </span>
                  <StatusBadge
                    tone={m.reviewStatus === 'APPROVED' ? 'verified' : 'warning'}
                    label={
                      m.reviewStatus === 'APPROVED'
                        ? `Reviewed by ${m.reviewedBy}`
                        : 'Awaiting doctor or pharmacist review'
                    }
                  />
                </div>

                <div>
                  <h2 className="text-lg font-extrabold">{m.name}</h2>
                  <div className="text-xs text-[var(--text-secondary)]">{m.genericName}</div>
                </div>

                <p className="text-sm">{m.purpose}</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  <strong>When used:</strong> {m.whenUsed}
                </p>

                <div className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 text-xs space-y-1">
                  <div>
                    <strong>Key Cautions:</strong> {m.cautions}
                  </div>
                  <div>
                    <strong>Who Should Avoid:</strong> {m.whoShouldAvoid}
                  </div>
                </div>

                <div className="text-xs text-[var(--text-secondary)] space-y-0.5">
                  <div>
                    <strong>Where available:</strong> {m.whereToBuy}
                  </div>
                  <div className="flex items-center gap-1">
                    <span>
                      <strong>Source:</strong> {m.source}
                    </span>
                    {m.sourceUrl && (
                      <a
                        href={m.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#0F7C86] underline inline-flex items-center"
                      >
                        <ExternalLink className="w-3 h-3 ml-1" aria-hidden="true" />
                      </a>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 pt-2 border-t border-[var(--border-subtle)]">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedMed(m);
                    setAnswerState(null);
                    setQuestion('');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="btn-touch inline-flex items-center gap-1.5 px-4 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-bold text-sm cursor-pointer"
                >
                  <MessageCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Ask About This Entry</span>
                </button>
                <ReportWrongInfoButton entityType="MEDICINE" entityId={m.id} entityName={m.name} />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
