import { useTheme } from '../context/ThemeContext';

/**
 * Subtle decorative dual-layer ECG heartbeat line placed cleanly between header and content,
 * never overlapping interactive text or buttons.
 */
export function HeartbeatLine() {
  const { reducedMotion } = useTheme();

  const ecgPath =
    'M0,12 L150,12 L162,12 L168,6 L174,18 L182,2 L190,22 L196,12 L208,12 L380,12 L392,12 L398,6 L404,18 L412,2 L420,22 L426,12 L438,12 L600,12';

  return (
    <div
      aria-hidden="true"
      className="w-full h-5 overflow-hidden bg-[#13253F]/5 dark:bg-[#0F7C86]/12 border-b border-[var(--border-subtle)] flex items-center"
    >
      <svg
        viewBox="0 0 600 24"
        preserveAspectRatio="none"
        className="w-full h-5 text-[#0F7C86] dark:text-[#38BDF8]"
      >
        <path
          d={ecgPath}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.22"
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d={ecgPath}
          fill="none"
          stroke="currentColor"
          strokeOpacity="0.88"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className={reducedMotion ? '' : 'ecg-animate'}
        />
      </svg>
    </div>
  );
}
