import React, { useEffect, useState } from 'react';
import { PhoneCall, AlertTriangle, CheckCircle2, XCircle, ExternalLink, Search, Clock } from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { formatOfflineTimestamp, readOfflineSnapshot, saveOfflineSnapshot } from '../lib/offlineCache';

type FirstAidCategory = 'all' | 'bleeding-shock' | 'neuro-spine' | 'burns-eye' | 'airway-chest' | 'trauma-crush';

interface FirstAidCard {
  id: string;
  category: FirstAidCategory;
  title: string;
  subtitle: string;
  illustration: React.ReactNode;
  steps: string[];
  dos: string[];
  donts: string[];
  source: string;
  sourceUrl: string;
}

const FIRST_AID_CARDS: FirstAidCard[] = [
  {
    id: 'bleeding',
    category: 'bleeding-shock',
    title: 'Severe Bleeding',
    subtitle: 'Immediate direct pressure saves blood while ambulance arrives',
    illustration: (
      <svg viewBox="0 0 120 80" className="w-28 h-20 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="112" height="72" rx="12" fill="#FEF2F2" stroke="#FCA5A5" />
        <path d="M25 50 Q60 40 95 50" stroke="#13253F" strokeWidth="10" strokeLinecap="round" fill="none" />
        <rect x="46" y="34" width="28" height="18" rx="4" fill="#FFFFFF" stroke="#0F7C86" strokeWidth="2.5" />
        <path d="M60 12 L60 28 M53 21 L60 28 L67 21" stroke="#D93F45" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    ),
    steps: [
      'Ensure traffic safety and call 112 immediately.',
      'Wear disposable gloves (or use clean plastic barrier) if available.',
      'Place a sterile gauze pad or clean cloth firmly over the wound and press steadily.',
      'If blood soaks through, keep pressing and place another clean pad directly on top.',
      'Keep the victim lying flat and warm; talk calmly until medical help arrives.',
    ],
    dos: [
      'Apply firm, continuous direct pressure with a clean cloth or sterile pad.',
      'Add fresh pads on top if the first pad becomes soaked.',
      'Note the time of injury and keep the victim warm.',
    ],
    donts: [
      'Do NOT pull out glass, metal, or any object stuck in the wound.',
      'Do NOT remove the blood-soaked pad (this breaks new clots).',
      'Do NOT apply turmeric, toothpaste, ash, oil, or mud onto the wound.',
    ],
    source: 'Indian Red Cross First Aid Guidelines / WHO Basic Emergency Care',
    sourceUrl: 'https://www.indianredcross.org/',
  },
  {
    id: 'shock',
    category: 'bleeding-shock',
    title: 'Traumatic Shock & Suspected Internal Bleeding',
    subtitle: 'Pale, cold, sweaty skin or rapid breathing after impact is life-threatening',
    illustration: (
      <svg viewBox="0 0 120 80" className="w-28 h-20 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="112" height="72" rx="12" fill="#FFF7ED" stroke="#FDBA74" />
        <path d="M18 52 L98 52" stroke="#13253F" strokeWidth="4" strokeLinecap="round" />
        <circle cx="30" cy="41" r="8" fill="#13253F" />
        <path d="M40 44 L86 44" stroke="#0F7C86" strokeWidth="8" strokeLinecap="round" />
        <path d="M50 22 L62 22 L66 15 L70 29 L74 22 L86 22" stroke="#D93F45" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </svg>
    ),
    steps: [
      'Call 112 urgently — internal bleeding from chest/abdomen impact can worsen rapidly.',
      'Lay the victim flat on their back if there is NO suspected spine or neck injury.',
      'Loosen tight belts, collars, or scarves and cover with a blanket or jacket to retain warmth.',
      'Raise legs slightly ONLY if there is NO leg, hip, pelvis, or spinal injury.',
    ],
    dos: [
      'Keep the victim warm, flat, and reassured.',
      'Watch breathing and alertness every minute.',
    ],
    donts: [
      'Do NOT give water, tea, ORS, or food (they may need emergency surgery).',
      'Do NOT leave the person standing or walking.',
    ],
    source: 'WHO Basic Emergency Care / Red Cross Trauma Guidelines',
    sourceUrl: 'https://www.who.int/',
  },
  {
    id: 'burns',
    category: 'burns-eye',
    title: 'Burns & Scalds',
    subtitle: 'Cool with clean running water — never apply household pastes',
    illustration: (
      <svg viewBox="0 0 120 80" className="w-28 h-20 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="112" height="72" rx="12" fill="#EFF6FF" stroke="#93C5FD" />
        <path d="M35 16 Q35 30 28 38 A9 9 0 1 0 42 38 Q35 30 35 16 Z" fill="#0F7C86" />
        <path d="M60 18 Q60 32 53 40 A9 9 0 1 0 67 40 Q60 32 60 18 Z" fill="#38BDF8" />
        <path d="M85 16 Q85 30 78 38 A9 9 0 1 0 92 38 Q85 30 85 16 Z" fill="#0F7C86" />
        <rect x="24" y="56" width="72" height="10" rx="5" fill="#13253F" opacity="0.2" />
      </svg>
    ),
    steps: [
      'Move the person away from fire, fuel leaks, or electrical danger; call 112.',
      'Cool the burn under cool (not ice-cold) clean running water for up to 20 minutes.',
      'Gently remove non-sticking watches, belts, or rings before swelling starts.',
      'Cover loosely with a sterile non-stick burn dressing or clean cling film.',
    ],
    dos: [
      'Use cool running water for 15–20 minutes on thermal burns.',
      'Cover loosely with a clean non-stick dressing.',
      'Call 112 urgently for burns on face, airway, hands, or large areas.',
    ],
    donts: [
      'Do NOT apply butter, ghee, toothpaste, ink, oil, or ice.',
      'Do NOT burst blisters or peel off clothing stuck to burned skin.',
    ],
    source: 'WHO Burn Care & Indian Red Cross Manual',
    sourceUrl: 'https://www.who.int/',
  },
  {
    id: 'eye-injury',
    category: 'burns-eye',
    title: 'Eye Injury, Glass Dust & Chemical Splash',
    subtitle: 'Rinse chemical or dust gently — never rub or pull out embedded glass',
    illustration: (
      <svg viewBox="0 0 120 80" className="w-28 h-20 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="112" height="72" rx="12" fill="#ECFEFF" stroke="#67E8F9" />
        <path d="M24 40 Q60 18 96 40 Q60 62 24 40 Z" fill="#FFFFFF" stroke="#13253F" strokeWidth="3" />
        <circle cx="60" cy="40" r="10" fill="#0F7C86" />
        <circle cx="60" cy="40" r="4" fill="#13253F" />
        <path d="M88 18 Q94 26 88 32" stroke="#38BDF8" strokeWidth="3" strokeLinecap="round" fill="none" />
      </svg>
    ),
    steps: [
      'For battery acid, fuel, or chemical splash: flush immediately with clean saline or clean water for at least 15 minutes (tilt injured eye downward so fluid runs away from the healthy eye).',
      'If glass or metal is stuck in the eye, do NOT flush hard or try to remove it.',
      'Shield the injured eye gently with a clean paper cup or loose sterile pad without pressing.',
    ],
    dos: [
      'Irrigate dust/chemical splashes gently with 0.9% saline or clean water.',
      'Keep both eyes calm and still to reduce eye movement.',
    ],
    donts: [
      'Do NOT rub the eye or apply pressure onto the eyeball.',
      'Do NOT put ointments or OTC eye drops into a cut or punctured eye.',
    ],
    source: 'Indian Red Cross Eye Trauma Guidelines',
    sourceUrl: 'https://www.indianredcross.org/',
  },
  {
    id: 'fractures',
    category: 'trauma-crush',
    title: 'Fractures & Limb Injuries',
    subtitle: 'Support the limb as found and prevent movement',
    illustration: (
      <svg viewBox="0 0 120 80" className="w-28 h-20 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="112" height="72" rx="12" fill="#F0FDFA" stroke="#5EEAD4" />
        <path d="M22 44 L54 44 L94 34" stroke="#13253F" strokeWidth="9" strokeLinecap="round" fill="none" />
        <rect x="38" y="49" width="52" height="9" rx="3" fill="#0F7C86" />
        <path d="M48 34 L48 58 M76 31 L76 58" stroke="#D97706" strokeWidth="3" strokeDasharray="3 2" />
      </svg>
    ),
    steps: [
      'Call 112 and keep the injured person still.',
      'Control any bleeding around an open fracture using gentle pressure around the edges.',
      'Support the injured arm or leg above and below the injury with folded cloth or a padded splint.',
      'Check fingers or toes below the injury for warmth and normal colour.',
    ],
    dos: [
      'Support the limb gently in the exact position you found it.',
      'Immobilise using a triangular sling or padded board if trained.',
    ],
    donts: [
      'Do NOT try to straighten, pull, or push a bent bone back into place.',
      'Do NOT move the person unnecessarily if a hip, pelvis, or thigh fracture is suspected.',
    ],
    source: 'Indian Red Cross / Project Report Section 9.4',
    sourceUrl: 'https://www.indianredcross.org/',
  },
  {
    id: 'heat-crush',
    category: 'trauma-crush',
    title: 'Vehicle Entrapment & Highway Heat Exhaustion',
    subtitle: 'Summon hydraulic rescue (112/101) for trapped limbs and shade heat-stressed victims',
    illustration: (
      <svg viewBox="0 0 120 80" className="w-28 h-20 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="112" height="72" rx="12" fill="#FEFCE8" stroke="#FDE047" />
        <circle cx="32" cy="24" r="10" fill="#D97706" />
        <path d="M20 56 L100 56" stroke="#13253F" strokeWidth="6" strokeLinecap="round" />
        <rect x="52" y="34" width="38" height="18" rx="4" fill="#D93F45" />
      </svg>
    ),
    steps: [
      'If a victim is pinned or a limb is crushed under a vehicle, call 112 and Fire/Rescue (101) immediately and record the exact time of entrapment.',
      'Never lift an unstable vehicle without wheel chocks/jacks — shifting metal causes worse injury.',
      'For highway heat exhaustion: move alert person into shade, loosen clothing, and apply wet cloths to neck and armpits.',
    ],
    dos: [
      'Tell 112 dispatchers "extrication / hydraulic cutter needed" for trapped victims.',
      'Shade injured victims on sun-exposed highways while waiting for help.',
    ],
    donts: [
      'Do NOT yank or pull a trapped limb forcibly.',
      'Do NOT give oral fluids to a severely injured or drowsy crash victim.',
    ],
    source: 'NDMA Heatwave & Pre-Hospital Trauma Guidelines',
    sourceUrl: 'https://ndma.gov.in/',
  },
  {
    id: 'head-neck',
    category: 'neuro-spine',
    title: 'Head or Neck (Spinal) Injury',
    subtitle: 'Keep head, neck, and back completely still until trained rescue arrives',
    illustration: (
      <svg viewBox="0 0 120 80" className="w-28 h-20 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="112" height="72" rx="12" fill="#FEF3C7" stroke="#FCD34D" />
        <circle cx="38" cy="40" r="14" fill="#13253F" />
        <rect x="52" y="34" width="44" height="12" rx="6" fill="#13253F" />
        <path d="M32 20 L32 60" stroke="#D93F45" strokeWidth="3" strokeDasharray="4 3" />
        <rect x="46" y="29" width="8" height="22" rx="3" fill="#0F7C86" />
      </svg>
    ),
    steps: [
      'Call 112 immediately and tell them a head or spine injury is suspected.',
      'Ask the person to stay completely still; gently hold both sides of the head in line with the body.',
      'Leave a motorcycle helmet ON unless you are trained AND the person is not breathing.',
      'Only move the victim if there is immediate danger such as fire or oncoming traffic.',
    ],
    dos: [
      'Hold the head and neck steady with your hands without twisting.',
      'Keep the victim calm and note any drowsiness or vomiting to tell paramedics.',
    ],
    donts: [
      'Do NOT lift, sit up, or drag a person with suspected neck or back injury.',
      'Do NOT remove a helmet unless trained or required to clear a blocked airway.',
      'Do NOT twist the neck or place pillows under the head.',
    ],
    source: 'WHO Basic Emergency Care / Project Report Section 9.4',
    sourceUrl: 'https://www.who.int/',
  },
  {
    id: 'unconscious',
    category: 'neuro-spine',
    title: 'Unconsciousness & Breathing Check',
    subtitle: 'Check response and breathing — never give food or water',
    illustration: (
      <svg viewBox="0 0 120 80" className="w-28 h-20 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="112" height="72" rx="12" fill="#F1F5F9" stroke="#94A3B8" />
        <circle cx="30" cy="42" r="11" fill="#13253F" />
        <path d="M44 44 Q70 36 96 48" stroke="#13253F" strokeWidth="10" strokeLinecap="round" fill="none" />
        <path d="M18 18 L34 18 L38 12 L42 24 L46 18 L62 18" stroke="#D93F45" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </svg>
    ),
    steps: [
      'Tap the shoulders gently and shout: "Are you okay?" Call 112 on speakerphone.',
      'Look at the chest for 10 seconds to check if the person is breathing normally.',
      'If breathing normally and NO spine injury is suspected, roll gently onto their side (recovery position) to keep airway clear.',
      'If NOT breathing normally and you are trained, begin chest compressions (CPR) while 112 guides you.',
    ],
    dos: [
      'Keep the crowd back so the person gets fresh air.',
      'Monitor breathing continuously until ambulance staff take over.',
    ],
    donts: [
      'Do NOT splash water on the face or slap the person.',
      'Do NOT give water, tea, ORS, or any tablet/medicine to an unconscious or drowsy victim.',
      'Do NOT leave the victim alone.',
    ],
    source: 'Indian Red Cross / Project Report Section 9.4',
    sourceUrl: 'https://www.indianredcross.org/',
  },
  {
    id: 'seizure',
    category: 'neuro-spine',
    title: 'Seizures / Fits After Head Injury',
    subtitle: 'Protect the head from pavement — never force anything into the mouth',
    illustration: (
      <svg viewBox="0 0 120 80" className="w-28 h-20 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="112" height="72" rx="12" fill="#FAF5FF" stroke="#D8B4FE" />
        <circle cx="40" cy="42" r="12" fill="#13253F" />
        <rect x="24" y="54" width="32" height="8" rx="4" fill="#0F7C86" />
        <path d="M62 24 L74 34 L66 44 L80 54" stroke="#D93F45" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    ),
    steps: [
      'Call 112 immediately — a seizure after a head impact requires urgent hospital neuro care.',
      'Clear sharp stones, glass, or traffic hazards away and cushion the head with folded cloth.',
      'Check the watch and note how long the seizure lasts.',
      'When shaking stops, check breathing and place gently on their side if no spine injury.',
    ],
    dos: [
      'Cushion the head and protect privacy.',
      'Tell paramedics exact duration and whether the person woke up afterwards.',
    ],
    donts: [
      'Do NOT put spoons, keys, cloth, or fingers into the mouth.',
      'Do NOT hold down arms or legs during convulsions.',
    ],
    source: 'WHO Emergency Neurological Care',
    sourceUrl: 'https://www.who.int/',
  },
  {
    id: 'chest-injury',
    category: 'airway-chest',
    title: 'Chest Impact & Breathing Difficulty',
    subtitle: 'Steering-wheel or handlebar chest impacts need urgent trauma evaluation',
    illustration: (
      <svg viewBox="0 0 120 80" className="w-28 h-20 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="112" height="72" rx="12" fill="#FEF2F2" stroke="#FECACA" />
        <path d="M40 20 C30 34 30 56 46 60 L56 60 L56 26 Z" fill="#0F7C86" opacity="0.85" />
        <path d="M80 20 C90 34 90 56 74 60 L64 60 L64 26 Z" fill="#0F7C86" opacity="0.85" />
        <path d="M60 14 L60 58" stroke="#13253F" strokeWidth="4" strokeLinecap="round" />
      </svg>
    ),
    steps: [
      'Call 112 immediately for any severe chest pain, bruised chest, or shortness of breath.',
      'If fully conscious and NO spine injury is suspected, allow the victim to sit slightly upright leaning slightly toward the injured side.',
      'If an open wound on the chest is sucking/bubbling air, cover lightly with sterile dressing taped on 3 sides only.',
    ],
    dos: [
      'Monitor breathing rate and lip colour continuously.',
      'Let the awake victim rest in their most comfortable breathing position if spine is uninjured.',
    ],
    donts: [
      'Do NOT wrap tight bandages all the way around the chest (restricts breathing).',
      'Do NOT pull out any object embedded in the chest.',
    ],
    source: 'WHO Basic Emergency Care',
    sourceUrl: 'https://www.who.int/',
  },
  {
    id: 'choking',
    category: 'airway-chest',
    title: 'Choking / Blocked Airway',
    subtitle: 'Encourage coughing first; act immediately if silent or unable to breathe',
    illustration: (
      <svg viewBox="0 0 120 80" className="w-28 h-20 shrink-0" aria-hidden="true">
        <rect x="4" y="4" width="112" height="72" rx="12" fill="#F0F9FF" stroke="#BAE6FD" />
        <circle cx="48" cy="24" r="10" fill="#13253F" />
        <path d="M48 36 L48 64" stroke="#13253F" strokeWidth="10" strokeLinecap="round" />
        <path d="M78 28 L58 40 M66 24 L58 40 L72 44" stroke="#D93F45" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>
    ),
    steps: [
      'Ask: "Are you choking?" If they can cough loudly, encourage them to keep coughing.',
      'If unable to cough, speak, or breathe: call 112 and deliver up to 5 firm back blows between the shoulder blades with the heel of your hand.',
      'If still blocked and trained, perform up to 5 inward-and-upward abdominal thrusts (chest thrusts for pregnant victims).',
    ],
    dos: [
      'Call 112 immediately if airway fails to clear.',
      'Begin CPR if the choking victim collapses and stops breathing.',
    ],
    donts: [
      'Do NOT blindly poke fingers down the throat if you cannot clearly see the object.',
      'Do NOT give water to a choking person.',
    ],
    source: 'Indian Red Cross / Resuscitation Council Guidelines',
    sourceUrl: 'https://www.indianredcross.org/',
  },
];

const CATEGORY_TABS: Array<{ id: FirstAidCategory; label: string }> = [
  { id: 'all', label: `All Cards (${FIRST_AID_CARDS.length})` },
  { id: 'bleeding-shock', label: 'Bleeding & Shock' },
  { id: 'neuro-spine', label: 'Head, Spine & Seizure' },
  { id: 'burns-eye', label: 'Burns & Eye' },
  { id: 'airway-chest', label: 'Chest & Choking' },
  { id: 'trauma-crush', label: 'Fractures & Crush' },
];

export function FirstAidPage() {
  const [category, setCategory] = useState<FirstAidCategory>('all');
  const [search, setSearch] = useState('');
  const [offlineUpdatedAt, setOfflineUpdatedAt] = useState<string | null>(
    () => readOfflineSnapshot('first_aid_guides')?.updatedAt ?? null
  );

  useEffect(() => {
    const snap = saveOfflineSnapshot('first_aid_guides', {
      version: FIRST_AID_CARDS.length,
    });
    setOfflineUpdatedAt(snap.updatedAt);
  }, []);

  const filtered = FIRST_AID_CARDS.filter((card) => {
    if (category !== 'all' && card.category !== category) return false;
    if (search.trim()) {
      const q = search.toLowerCase();
      const hay = `${card.title} ${card.subtitle} ${card.steps.join(' ')} ${card.dos.join(' ')} ${card.donts.join(' ')}`.toLowerCase();
      return hay.includes(q);
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold">
            Road Crash &amp; Emergency First-Aid Guide ({FIRST_AID_CARDS.length} Protocols)
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Clear, step-by-step Do and Do Not instructions while waiting for emergency responders.
          </p>
          <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-xs font-semibold text-[var(--text-secondary)]">
            <Clock className="w-3.5 h-3.5 text-[#0F7C86]" aria-hidden="true" />
            <span>Offline ready • Last updated: {formatOfflineTimestamp(offlineUpdatedAt)}</span>
          </div>
        </div>

        <a
          href="tel:112"
          className="btn-touch inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[#D93F45] hover:bg-[#c32f35] text-white font-extrabold shrink-0"
        >
          <PhoneCall className="w-5 h-5" aria-hidden="true" />
          <span>Call 112 First</span>
        </a>
      </div>

      {/* Medical Review & Disclaimer */}
      <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-700 text-amber-950 dark:text-amber-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-2.5 text-sm">
          <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-300 shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong>Not Medical Advice:</strong> Educational first-aid summary only. Always follow
            instructions from <strong>112</strong> operators or trained medical staff.
          </div>
        </div>
        <StatusBadge tone="warning" label="Awaiting doctor or pharmacist review" />
      </div>

      {/* Crash Scene Safety & Paramedic Handover Checklists */}
      <section className="grid md:grid-cols-3 gap-4">
        <div className="card-elevated p-5 rounded-2xl space-y-2">
          <h2 className="font-extrabold text-base text-[#13253F] dark:text-white">
            1. Crash Scene Safety First
          </h2>
          <ul className="text-sm text-[var(--text-secondary)] space-y-1">
            <li>• Park safely away from moving highway traffic and turn on hazard lights.</li>
            <li>• Switch off crashed vehicle ignition if safe to prevent fire.</li>
            <li>• Check for fuel leaks or fallen electric wires (call <strong>1912</strong> for live wires).</li>
            <li>• Keep bystanders back so the victim gets clear air.</li>
          </ul>
        </div>
        <div className="card-elevated p-5 rounded-2xl space-y-2 border-red-200 dark:border-red-900">
          <h2 className="font-extrabold text-base text-[#D93F45]">2. Red-Flag Warning Signs</h2>
          <ul className="text-sm text-[var(--text-secondary)] space-y-1">
            <li>• Pale, cold, clammy skin or rapid weak pulse (possible internal bleeding / shock).</li>
            <li>• Gurgling/noisy breathing or swelling around neck/face.</li>
            <li>• Confusion, slurred speech, vomiting, or uneven pupils after head impact.</li>
            <li>• Loss of feeling or movement in fingers or toes.</li>
          </ul>
        </div>
        <div className="card-elevated p-5 rounded-2xl space-y-2">
          <h2 className="font-extrabold text-base text-[#0F7C86] dark:text-[#38BDF8]">
            3. Handover Info for Ambulance
          </h2>
          <ul className="text-sm text-[var(--text-secondary)] space-y-1">
            <li>• Exact time of the crash and whether helmet/seatbelt was worn.</li>
            <li>• Whether the victim lost consciousness even briefly.</li>
            <li>• Any medical ID cards, allergies, or medicines the victim mentioned.</li>
            <li>• Total count of injured persons at the scene.</li>
          </ul>
        </div>
      </section>

      {/* Filter Tabs & Search */}
      <div className="flex flex-col lg:flex-row gap-3">
        <div className="flex flex-wrap gap-2">
          {CATEGORY_TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setCategory(t.id)}
              className={`btn-touch px-3.5 py-2 rounded-xl font-bold border text-sm cursor-pointer ${
                category === t.id
                  ? 'bg-[#0F7C86] text-white border-[#0F7C86]'
                  : 'bg-[var(--bg-card)] border-[var(--border-subtle)]'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div className="relative flex-1 flex items-center">
          <Search className="w-4 h-4 text-[var(--text-secondary)] absolute left-3.5" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter injury (e.g. shock, chest, eye, seizure, bleeding)..."
            aria-label="Filter first-aid cards"
            className="w-full min-h-[48px] pl-10 pr-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)]"
          />
        </div>
      </div>

      <div className="space-y-5">
        {filtered.map((card, idx) => (
          <article
            key={card.id}
            className={`animate-fade-up stagger-${Math.min(idx + 1, 6)} card-elevated p-5 sm:p-6 rounded-2xl space-y-4`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              {card.illustration}
              <div className="space-y-1">
                <h2 className="text-xl sm:text-2xl font-extrabold">{card.title}</h2>
                <p className="text-sm text-[var(--text-secondary)]">{card.subtitle}</p>
                <a
                  href={card.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F7C86] dark:text-[#38BDF8] underline"
                >
                  <span>Source: {card.source}</span>
                  <ExternalLink className="w-3 h-3" aria-hidden="true" />
                </a>
              </div>
            </div>

            <div>
              <h3 className="font-bold text-sm uppercase tracking-wide text-[var(--text-secondary)] mb-2">
                Step-by-Step Actions
              </h3>
              <ol className="space-y-2">
                {card.steps.map((step, sIdx) => (
                  <li key={sIdx} className="flex items-start gap-3 text-base">
                    <span className="w-7 h-7 rounded-full bg-[#13253F] text-white text-sm font-extrabold flex items-center justify-center shrink-0 mt-0.5">
                      {sIdx + 1}
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </div>

            <div className="grid md:grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-xl bg-emerald-50/80 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 space-y-2">
                <h3 className="font-extrabold text-emerald-900 dark:text-emerald-200 flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5" aria-hidden="true" />
                  <span>DO</span>
                </h3>
                <ul className="space-y-1.5 text-sm">
                  {card.dos.map((d, i) => (
                    <li key={i}>• {d}</li>
                  ))}
                </ul>
              </div>

              <div className="p-4 rounded-xl bg-red-50/80 dark:bg-red-950/30 border border-red-200 dark:border-red-800 space-y-2">
                <h3 className="font-extrabold text-red-900 dark:text-red-200 flex items-center gap-2">
                  <XCircle className="w-5 h-5" aria-hidden="true" />
                  <span>DO NOT</span>
                </h3>
                <ul className="space-y-1.5 text-sm">
                  {card.donts.map((d, i) => (
                    <li key={i}>• {d}</li>
                  ))}
                </ul>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
