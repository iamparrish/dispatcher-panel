export interface FirstAidGuide {
  id:
    | 'bleeding'
    | 'burns'
    | 'fractures'
    | 'head-neck'
    | 'unconscious'
    | 'shock'
    | 'chest-injury'
    | 'eye-injury'
    | 'choking'
    | 'seizure'
    | 'heat-crush';
  title: string;
  titleHi: string;
  keywords: string[];
  steps: string[];
  dos: string[];
  donts: string[];
  source: string;
}

export const FIRST_AID_GUIDES: FirstAidGuide[] = [
  {
    id: 'bleeding',
    title: 'Severe Bleeding',
    titleHi: 'गंभीर रक्तस्राव (खून बहना)',
    keywords: ['bleed', 'bleeding', 'blood', 'khoon', 'khun', 'cut', 'wound', 'खून', 'रक्तस्राव'],
    steps: [
      'Ensure road safety and call 112 immediately.',
      'Wear gloves if available and press firmly on the wound with sterile gauze or clean cloth.',
      'Do not remove blood-soaked pads; place fresh pads directly on top.',
      'Keep the victim lying down and warm until ambulance arrives.',
    ],
    dos: ['Apply firm direct pressure.', 'Add new pads on top of soaked pads.'],
    donts: ['Do not pull out embedded objects.', 'Do not apply turmeric, butter, or toothpaste.'],
    source: 'Indian Red Cross / WHO Basic Emergency Care',
  },
  {
    id: 'burns',
    title: 'Burns & Scalds',
    titleHi: 'जलना (बर्न्स)',
    keywords: ['burn', 'burns', 'fire', 'scald', 'jal', 'aag', 'आग', 'जलना'],
    steps: [
      'Move away from fire/fuel hazard and call 112.',
      'Cool the burn under cool running water for 15–20 minutes.',
      'Cover loosely with a sterile non-stick burn dressing or clean cling wrap.',
    ],
    dos: ['Cool with clean running water.', 'Remove non-sticking rings/watches early.'],
    donts: ['Do not apply butter, toothpaste, oil, or ice.', 'Do not pop blisters.'],
    source: 'WHO Burn Care Guidelines',
  },
  {
    id: 'fractures',
    title: 'Fractures & Limb Injuries',
    titleHi: 'हड्डी टूटना (फ्रैक्चर)',
    keywords: ['fracture', 'broken', 'bone', 'leg', 'arm', 'haddi', 'toot', 'हड्डी', 'फ्रैक्चर'],
    steps: [
      'Call 112 and keep the injured limb still.',
      'Support the limb gently in the exact position found using folded cloth or padded splint.',
      'Check fingers or toes for warmth and colour.',
    ],
    dos: ['Support the limb as found.', 'Immobilise gently if trained.'],
    donts: ['Do not try to straighten a deformed limb.'],
    source: 'Indian Red Cross First Aid Manual',
  },
  {
    id: 'head-neck',
    title: 'Head or Neck (Spinal) Injury',
    titleHi: 'सिर या गर्दन की चोट',
    keywords: ['head', 'neck', 'spine', 'spinal', 'helmet', 'sir', 'gardan', 'सिर', 'गर्दन'],
    steps: [
      'Call 112 immediately and report suspected head or neck injury.',
      'Hold the head and neck completely still in line with the body.',
      'Leave motorcycle helmet ON unless trained and airway is blocked.',
    ],
    dos: ['Keep head and neck still by hand.', 'Keep victim calm.'],
    donts: ['Do not move, lift, or twist a suspected spine injury unless immediate danger exists.'],
    source: 'WHO Basic Emergency Care',
  },
  {
    id: 'unconscious',
    title: 'Unconsciousness & Breathing Check',
    titleHi: 'बेहोशी और सांस की जांच',
    keywords: ['unconscious', 'faint', 'breathing', 'cpr', 'behosh', 'saans', 'बेहोश', 'सांस'],
    steps: [
      'Tap shoulders and ask loudly if okay; call 112 on speakerphone.',
      'Check chest rise for 10 seconds to confirm normal breathing.',
      'If breathing and no spine injury is suspected, place gently on side; if not breathing and trained, start CPR.',
    ],
    dos: ['Keep crowd back for fresh air.', 'Monitor breathing continuously.'],
    donts: ['Do not give water, food, or medicine to an unconscious or drowsy person.', 'Do not splash water.'],
    source: 'Indian Red Cross / Project Report Section 9.4',
  },
  {
    id: 'shock',
    title: 'Traumatic Shock & Suspected Internal Bleeding',
    titleHi: 'शॉक व अंदरूनी रक्तस्राव',
    keywords: ['shock', 'pale', 'cold', 'dizzy', 'internal', 'sweating', 'pulse'],
    steps: [
      'Call 112 urgently — shock after a crash is life-threatening even without external blood.',
      'Lay the victim flat on their back if there is no spine/neck injury.',
      'Loosen tight collars/belts and cover with an emergency blanket or jacket to prevent chilling.',
      'Only raise the legs slightly if there is NO leg, hip, pelvis, or spine injury.',
    ],
    dos: ['Keep victim warm and flat.', 'Monitor alertness and breathing every minute.'],
    donts: ['Do not give water, tea, or food (they may need urgent surgery).'],
    source: 'WHO Basic Emergency Care / Red Cross Trauma Guidelines',
  },
  {
    id: 'chest-injury',
    title: 'Chest Impact & Rib / Breathing Difficulty',
    titleHi: 'सीने की चोट व सांस में तकलीफ',
    keywords: ['chest', 'ribs', 'rib', 'breath', 'seena', 'सीने'],
    steps: [
      'Call 112 immediately for any steering-wheel chest impact or severe breathing pain.',
      'If fully awake and no spine injury is suspected, let the victim sit slightly upright leaning toward the injured side.',
      'If an open chest wound is bubbling air, cover lightly with clean sterile dressing taped on 3 sides.',
    ],
    dos: ['Watch breathing continuously.', 'Support painful rib side gently against chest.'],
    donts: ['Do not wrap tight bandages around the entire chest.', 'Do not pull out embedded objects.'],
    source: 'WHO Basic Emergency Care',
  },
  {
    id: 'eye-injury',
    title: 'Eye Injury, Glass Dust & Chemical Splash',
    titleHi: 'आंख में चोट या केमिकल/धूल',
    keywords: ['eye', 'eyes', 'glass', 'chemical', 'acid', 'aankh', 'आंख'],
    steps: [
      'For chemical/fuel splash, rinse immediately with clean saline or clean water for at least 15 minutes (tilting injured eye downward).',
      'If a particle/glass is embedded, do NOT wash forcefully or try to pull it out.',
      'Lightly cover the injured eye with a sterile pad or clean paper cup without pressing on the eyeball.',
    ],
    dos: ['Flush chemical/road dust gently with clean water or 0.9% saline.', 'Seek urgent eye emergency care.'],
    donts: ['Do not rub the eye.', 'Do not apply eye drops onto a cut or punctured eye.'],
    source: 'Indian Red Cross Eye Trauma Guidelines',
  },
  {
    id: 'choking',
    title: 'Choking / Blocked Airway',
    titleHi: 'गला रुंधना (दम घुटना)',
    keywords: ['choke', 'choking', 'airway', 'stuck', 'throat', 'गला'],
    steps: [
      'If the person can cough forcefully, encourage coughing and call 112.',
      'If unable to cough, speak, or breathe: stand behind/beside and give up to 5 firm back blows between shoulder blades.',
      'If still blocked and trained, give up to 5 abdominal thrusts (never on pregnant women or infants — use chest thrusts).',
    ],
    dos: ['Call 112 immediately if airway fails to clear.', 'Start CPR if victim becomes unresponsive.'],
    donts: ['Do not blindly sweep fingers into the throat if you cannot see the object.'],
    source: 'Indian Red Cross / Resuscitation Council Guidelines',
  },
  {
    id: 'seizure',
    title: 'Seizures / Fits After Head Injury',
    titleHi: 'सिर की चोट के बाद दौरे (फिट्स)',
    keywords: ['seizure', 'fit', 'fits', 'convulsion', 'daura', 'दौरा'],
    steps: [
      'Call 112 immediately — seizures after a road crash indicate serious brain trauma.',
      'Clear sharp objects, glass, or stones away from the person and cushion their head gently.',
      'Note the exact time the seizure starts and ends.',
      'Once shaking stops, check breathing and place gently on their side if no spine injury.',
    ],
    dos: ['Protect the head from hitting hard pavement.', 'Time the seizure for paramedics.'],
    donts: ['Do NOT put a spoon, cloth, or fingers in the mouth.', 'Do NOT hold down arms or legs forcefully.'],
    source: 'WHO Emergency Neurological Care',
  },
  {
    id: 'heat-crush',
    title: 'Highway Heat Exhaustion & Vehicle Entrapment',
    titleHi: 'हाईवे पर लू/गर्मी व वाहन में फंसना',
    keywords: ['heat', 'heatstroke', 'sun', 'crush', 'trapped', 'entrapment', 'loo', 'फंस'],
    steps: [
      'For trapped/crushed limbs under a vehicle, call 112 and Fire/Rescue (101) with hydraulic cutters — mark exact entrapment time.',
      'For highway heat exhaustion/heatstroke: move victim to shade, loosen outer clothing, and cool neck, armpits, and groin with wet cloth.',
      'Only give cool sips of water/ORS if the victim is 100% awake, alert, and NOT severely injured or nauseous.',
    ],
    dos: ['Call 112 + Fire 101 for vehicle entrapment.', 'Shade injured victims on hot Indian highways.'],
    donts: ['Do not pull a trapped limb forcibly without rescue equipment.', 'Do not give drinks to drowsy victims.'],
    source: 'NDMA Heatwave & Pre-Hospital Trauma Guidelines',
  },
];
