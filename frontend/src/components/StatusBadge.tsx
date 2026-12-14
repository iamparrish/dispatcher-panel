import {
  CheckCircle2,
  AlertTriangle,
  AlertOctagon,
  Clock,
  Activity,
  Ban,
} from 'lucide-react';

export type BadgeTone = 'verified' | 'warning' | 'critical' | 'info' | 'neutral';

interface StatusBadgeProps {
  tone: BadgeTone;
  label: string;
  icon?: 'verified' | 'warning' | 'critical' | 'clock' | 'activity' | 'offline';
}

const TONE_CLASSES: Record<BadgeTone, string> = {
  verified:
    'bg-emerald-50 text-emerald-900 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-200 dark:border-emerald-700',
  warning:
    'bg-amber-50 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700',
  critical:
    'bg-red-50 text-red-900 border-red-300 dark:bg-red-950/60 dark:text-red-200 dark:border-red-700',
  info:
    'bg-teal-50 text-teal-900 border-teal-300 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-700',
  neutral:
    'bg-slate-100 text-slate-800 border-slate-300 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-600',
};

export function StatusBadge({ tone, label, icon }: StatusBadgeProps) {
  const IconComp =
    icon === 'warning'
      ? AlertTriangle
      : icon === 'critical'
        ? AlertOctagon
        : icon === 'clock'
          ? Clock
          : icon === 'activity'
            ? Activity
            : icon === 'offline'
              ? Ban
              : tone === 'warning'
                ? AlertTriangle
                : tone === 'critical'
                  ? AlertOctagon
                  : CheckCircle2;

  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-sm font-semibold border ${TONE_CLASSES[tone]}`}
    >
      <IconComp className="w-4 h-4 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}

export function SeverityBadge({ severity }: { severity: string }) {
  if (severity === 'CRITICAL') {
    return <StatusBadge tone="critical" icon="critical" label="Critical" />;
  }
  if (severity === 'SERIOUS') {
    return <StatusBadge tone="warning" icon="warning" label="Serious" />;
  }
  return <StatusBadge tone="info" icon="activity" label="Minor" />;
}

export function RecordStatusBadge({ status, label }: { status: string; label?: string }) {
  const text = label || status.replace(/_/g, ' ');
  if (status === 'VERIFIED' || status === 'AVAILABLE' || status === 'RESOLVED') {
    return <StatusBadge tone="verified" icon="verified" label={text} />;
  }
  if (status === 'NEEDS_RECHECK' || status === 'STALE' || status === 'BUSY' || status === 'OPEN') {
    return <StatusBadge tone="warning" icon="clock" label={text} />;
  }
  if (status === 'OFFLINE' || status === 'DISMISSED') {
    return <StatusBadge tone="neutral" icon="offline" label={text} />;
  }
  return <StatusBadge tone="critical" icon="warning" label={text} />;
}
