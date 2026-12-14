import { ShieldCheck, Database, Sparkles, Lock, AlertTriangle, ExternalLink, HeartHandshake } from 'lucide-react';

export function AboutPage() {
  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <section className="p-6 rounded-2xl bg-[#13253F] text-white shadow-md space-y-2">
        <h1 className="text-2xl sm:text-3xl font-extrabold">About Dispatcher Panel</h1>
        <p className="text-slate-200 text-base">
          A college major project prototype built to help road crash bystanders reach verified help
          under 30 seconds and support emergency dispatchers across Raipur, Bhilai, Durg, and India.
        </p>
      </section>

      <div className="grid md:grid-cols-2 gap-4">
        <section className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-2">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Database className="w-5 h-5 text-[#0F7C86]" aria-hidden="true" />
            <span>Data Sources & Verification</span>
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            All contact numbers, hospital capabilities, and ambulance statuses come from our
            structured PostgreSQL database, enriched with public OpenStreetMap map listings across
            India and official Government of India helplines (112, 108, 1033, etc.). Every record
            displays its source and verification date; records over 90 days old are flagged for
            re-verification.
          </p>
        </section>

        <section className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-2">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-[#0F7C86]" aria-hidden="true" />
            <span>How Gemini AI Is Used</span>
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            The Gemini API runs strictly on the backend server. It helps convert English, Hindi, and
            Hinglish questions into structured search filters and summarises retrieved records.{' '}
            <strong>
              Gemini never invents phone numbers, never diagnoses injuries, never gives drug doses,
              and never makes dispatch decisions.
            </strong>{' '}
            If AI is slow or unavailable, ordinary keyword search runs automatically.
          </p>
        </section>

        <section className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-2">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <Lock className="w-5 h-5 text-[#0F7C86]" aria-hidden="true" />
            <span>Privacy & Safety</span>
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            Public search and emergency contacts work without login. GPS coordinates are requested
            only with explicit user permission. Application logs automatically redact phone numbers,
            emails, and tokens. Public demo request tracking shows only request status and
            timestamps — never personal details.
          </p>
        </section>

        <section className="p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-sm space-y-2">
          <h2 className="text-lg font-extrabold flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" aria-hidden="true" />
            <span>Prototype Limitations</span>
          </h2>
          <p className="text-sm text-[var(--text-secondary)]">
            This system does not use live ambulance GPS hardware and does not replace official 112 /
            108 emergency centres. Distances are calculated as straight-line Haversine kilometres
            (not road driving distance or arrival time). Sample hospitals and ambulances are marked{' '}
            <strong>SAMPLE</strong> with non-dialable placeholder numbers.
          </p>
        </section>
      </div>

      {/* Good Samaritan Law Information */}
      <section className="p-6 rounded-2xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-300 dark:border-emerald-800 space-y-3">
        <h2 className="text-xl font-extrabold flex items-center gap-2 text-emerald-950 dark:text-emerald-100">
          <HeartHandshake className="w-6 h-6 text-emerald-700 dark:text-emerald-300" aria-hidden="true" />
          <span>Good Samaritan Protection in India</span>
        </h2>
        <p className="text-sm text-emerald-950 dark:text-emerald-100 leading-relaxed">
          Under <strong>Section 134A of the Motor Vehicles (Amendment) Act, 2019</strong> and the
          Ministry of Road Transport &amp; Highways (MoRTH) Good Samaritan Guidelines, a bystander who
          in good faith helps a road crash victim reach emergency medical care{' '}
          <strong>
            shall not be liable for any civil or criminal action for any injury or death resulting
            from negligence in acting or failing to act
          </strong>
          . Hospitals cannot detain Good Samaritans or demand registration fees from them, and police
          cannot compel them to reveal personal details.
        </p>
        <div className="flex flex-wrap gap-3">
          <a
            href="https://morth.nic.in/en/good-samaritan"
            target="_blank"
            rel="noopener noreferrer"
            className="btn-touch inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-sm"
          >
            <ShieldCheck className="w-4 h-4" aria-hidden="true" />
            <span>Official MoRTH Good Samaritan Page</span>
            <ExternalLink className="w-4 h-4" aria-hidden="true" />
          </a>
        </div>
      </section>
    </div>
  );
}
