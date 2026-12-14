import React from 'react';
import { AlertTriangle, CheckCircle2, Inbox, Loader2, RefreshCw } from 'lucide-react';

export function LoadingState({ message = 'Loading emergency data...' }: { message?: string }) {
  return (
    <div
      role="status"
      aria-live="polite"
      className="space-y-4"
    >
      <div className="flex items-center justify-center gap-2.5 p-4 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm">
        <Loader2 className="w-5 h-5 animate-spin text-[#0F7C86]" aria-hidden="true" />
        <p className="font-semibold text-[var(--text-primary)]">{message}</p>
      </div>
      <div className="grid md:grid-cols-3 gap-4" aria-hidden="true">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] space-y-3"
          >
            <div className="h-5 w-28 rounded-lg skeleton-shimmer" />
            <div className="h-6 w-3/4 rounded-lg skeleton-shimmer" />
            <div className="h-4 w-full rounded-lg skeleton-shimmer" />
            <div className="h-11 w-full rounded-xl skeleton-shimmer mt-2" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ErrorState({
  title = 'Unable to load records',
  message,
  onRetry,
}: {
  title?: string;
  message: string;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="animate-fade-up p-6 rounded-2xl bg-red-50 dark:bg-red-950/40 border border-red-300 dark:border-red-800 text-red-950 dark:text-red-100 shadow-sm"
    >
      <div className="flex items-start gap-3">
        <AlertTriangle className="w-6 h-6 text-[#D93F45] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="flex-1">
          <h3 className="font-bold text-lg">{title}</h3>
          <p className="mt-1 text-base opacity-90">{message}</p>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="mt-4 btn-touch inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F7C86] hover:bg-[#0c666f] text-white font-semibold cursor-pointer"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Retry</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function EmptyState({
  title = 'No matching records found',
  description = 'Try clearing filters or selecting another city. In a real emergency, call 112 immediately.',
  action,
}: {
  title?: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="animate-fade-up p-8 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm text-center">
      <Inbox className="w-10 h-10 mx-auto text-[#0F7C86] mb-3" aria-hidden="true" />
      <h3 className="font-bold text-lg text-[var(--text-primary)]">{title}</h3>
      <p className="mt-1 text-base text-[var(--text-secondary)] max-w-md mx-auto">{description}</p>
      {action && <div className="mt-4 flex justify-center">{action}</div>}
    </div>
  );
}

export function SuccessBanner({ message }: { message: string }) {
  return (
    <div
      role="status"
      className="animate-fade-up flex items-center gap-2.5 p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-300 dark:border-emerald-700 text-emerald-950 dark:text-emerald-100 font-medium"
    >
      <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-300 shrink-0" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
