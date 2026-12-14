import {
  AmbulanceAvailability,
  AmbulanceCategory,
  CaseSeverity,
  SpecialityType,
  TraumaLevel,
  VerificationStatus,
} from '@prisma/client';

const MS_PER_DAY = 1000 * 60 * 60 * 24;
const MS_PER_MINUTE = 1000 * 60;

export function calculateDistanceScore(distanceKm: number): number {
  return Math.max(0, 1 - distanceKm / 50);
}

export function getDaysSince(date: Date | null | undefined, now = new Date()): number | null {
  if (!date) return null;
  return Math.max(0, Math.floor((now.getTime() - date.getTime()) / MS_PER_DAY));
}

/**
 * Freshness score:
 * - 1.0 under 30 days
 * - 0.6 from 30 to 90 days (inclusive)
 * - 0.2 when older than 90 days
 * - 0 when unverified
 */
export function calculateFreshnessScore(
  verifiedOn: Date | null | undefined,
  verificationStatus: VerificationStatus,
  now = new Date()
): number {
  if (verificationStatus === VerificationStatus.UNVERIFIED || !verifiedOn) {
    return 0;
  }
  const days = getDaysSince(verifiedOn, now);
  if (days === null) return 0;
  if (days < 30) return 1;
  if (days <= 90) return 0.6;
  return 0.2;
}

export function isAmbulanceAvailabilityStale(
  availabilityUpdatedAt: Date,
  staleThresholdMinutes: number,
  now = new Date()
): boolean {
  const ageMinutes = (now.getTime() - availabilityUpdatedAt.getTime()) / MS_PER_MINUTE;
  return ageMinutes > staleThresholdMinutes;
}

export interface AmbulanceRankInput {
  category: AmbulanceCategory;
  availability: AmbulanceAvailability;
  availabilityUpdatedAt: Date;
  verifiedOn: Date | null;
  verificationStatus: VerificationStatus;
  distanceKm: number;
}

export interface AmbulanceRankResult {
  excluded: boolean;
  excludeReason?: string;
  score: number;
  distanceKm: number;
  isStale: boolean;
  freshnessScore: number;
  categoryScore: number;
  availabilityScore: number;
  distanceScore: number;
  reason: string;
}

/**
 * Ambulance ranking formula:
 * 50% distance + 25% category match + 15% availability + 10% data freshness
 * - Offline ambulances are excluded.
 * - Neonatal ambulances are used ONLY for newborn cases.
 * - Serious/Critical: ALS=1, BLS=0.4, PATIENT_TRANSPORT=0
 * - Minor: ALS=0.7, BLS=1, PATIENT_TRANSPORT=0.5
 * - Available=1, Stale=0.4, Busy=0
 */
export function rankAmbulance(
  input: AmbulanceRankInput,
  options: {
    severity?: CaseSeverity;
    isNewborn?: boolean;
    staleThresholdMinutes?: number;
    now?: Date;
  } = {}
): AmbulanceRankResult {
  const now = options.now ?? new Date();
  const severity = options.severity ?? CaseSeverity.SERIOUS;
  const isNewborn = options.isNewborn ?? false;
  const staleThresholdMinutes = options.staleThresholdMinutes ?? 120;

  if (input.availability === AmbulanceAvailability.OFFLINE) {
    return {
      excluded: true,
      excludeReason: 'Offline',
      score: 0,
      distanceKm: input.distanceKm,
      isStale: false,
      freshnessScore: 0,
      categoryScore: 0,
      availabilityScore: 0,
      distanceScore: 0,
      reason: 'Excluded (Offline)',
    };
  }

  if (input.category === AmbulanceCategory.NEONATAL && !isNewborn) {
    return {
      excluded: true,
      excludeReason: 'Neonatal unit reserved for newborn cases',
      score: 0,
      distanceKm: input.distanceKm,
      isStale: false,
      freshnessScore: 0,
      categoryScore: 0,
      availabilityScore: 0,
      distanceScore: 0,
      reason: 'Excluded (Neonatal reserved for newborn cases)',
    };
  }

  const distanceScore = calculateDistanceScore(input.distanceKm);
  const freshnessScore = calculateFreshnessScore(input.verifiedOn, input.verificationStatus, now);

  let categoryScore = 0;
  if (input.category === AmbulanceCategory.NEONATAL) {
    categoryScore = isNewborn ? 1 : 0;
  } else if (severity === CaseSeverity.CRITICAL || severity === CaseSeverity.SERIOUS) {
    if (input.category === AmbulanceCategory.ALS) categoryScore = 1;
    else if (input.category === AmbulanceCategory.BLS) categoryScore = 0.4;
    else categoryScore = 0;
  } else {
    if (input.category === AmbulanceCategory.ALS) categoryScore = 0.7;
    else if (input.category === AmbulanceCategory.BLS) categoryScore = 1;
    else if (input.category === AmbulanceCategory.PATIENT_TRANSPORT) categoryScore = 0.5;
  }

  const isStale =
    input.availability === AmbulanceAvailability.AVAILABLE &&
    isAmbulanceAvailabilityStale(input.availabilityUpdatedAt, staleThresholdMinutes, now);

  let availabilityScore = 0;
  let availabilityLabel = 'Busy';
  if (input.availability === AmbulanceAvailability.AVAILABLE) {
    if (isStale) {
      availabilityScore = 0.4;
      availabilityLabel = 'Status may be stale';
    } else {
      availabilityScore = 1;
      availabilityLabel = 'Available';
    }
  }

  const score =
    Math.round(
      (0.5 * distanceScore + 0.25 * categoryScore + 0.15 * availabilityScore + 0.1 * freshnessScore) *
        1000
    ) / 1000;

  const days = getDaysSince(input.verifiedOn, now);
  const verifiedText =
    input.verificationStatus === VerificationStatus.UNVERIFIED || days === null
      ? 'unverified'
      : days === 0
        ? 'verified today'
        : `verified ${days} days ago`;

  const reason = `${input.category}, ${input.distanceKm.toFixed(1)} km straight-line, ${availabilityLabel}, ${verifiedText}`;

  return {
    excluded: false,
    score,
    distanceKm: input.distanceKm,
    isStale,
    freshnessScore,
    categoryScore,
    availabilityScore,
    distanceScore,
    reason,
  };
}

export interface HospitalRankInput {
  traumaLevel: TraumaLevel;
  icuFree: number | null;
  erFree: number | null;
  hasBloodBank: boolean;
  specialities: Array<{ speciality: SpecialityType; available24x7?: boolean }>;
  verifiedOn: Date | null;
  verificationStatus: VerificationStatus;
  distanceKm?: number | null;
}

export interface HospitalReadinessResult {
  readinessScore: number;
  finalRankScore: number;
  traumaScore: number;
  bedsScore: number;
  specialistsScore: number;
  bloodScore: number;
  freshnessScore: number;
  distanceScore: number | null;
  reason: string;
}

const TRAUMA_CORE_SPECIALITIES: SpecialityType[] = [
  SpecialityType.ORTHOPAEDIC,
  SpecialityType.NEUROSURGERY,
  SpecialityType.GENERAL_SURGERY,
  SpecialityType.ANAESTHESIA,
];

/**
 * Hospital readiness formula:
 * 30% trauma level + 25% beds + 20% specialists + 15% blood availability + 10% freshness
 * Final rank (when distance available): 50% readiness + 50% distance score.
 * Never treats missing information as available.
 */
export function rankHospital(input: HospitalRankInput, now = new Date()): HospitalReadinessResult {
  const traumaScoreMap: Record<TraumaLevel, number> = {
    LEVEL_1: 1,
    LEVEL_2: 0.75,
    LEVEL_3: 0.5,
    NONE: 0.2,
  };
  const traumaScore = traumaScoreMap[input.traumaLevel] ?? 0.2;

  // Missing bed counts (null) are treated as 0 (never assumed available)
  const freeBeds = (input.icuFree ?? 0) + (input.erFree ?? 0);
  const bedsScore = Math.min(1, Math.max(0, freeBeds / 10));

  const availableSpecSet = new Set(input.specialities.map((s) => s.speciality));
  const matchedCoreSpecs = TRAUMA_CORE_SPECIALITIES.filter((spec) => availableSpecSet.has(spec)).length;
  const specialistsScore = matchedCoreSpecs / TRAUMA_CORE_SPECIALITIES.length;

  const bloodScore = input.hasBloodBank ? 1 : 0;
  const freshnessScore = calculateFreshnessScore(input.verifiedOn, input.verificationStatus, now);

  const readinessScore =
    Math.round(
      (0.3 * traumaScore +
        0.25 * bedsScore +
        0.2 * specialistsScore +
        0.15 * bloodScore +
        0.1 * freshnessScore) *
        1000
    ) / 1000;

  const distanceScore =
    typeof input.distanceKm === 'number' ? calculateDistanceScore(input.distanceKm) : null;

  const finalRankScore =
    distanceScore !== null
      ? Math.round((0.5 * readinessScore + 0.5 * distanceScore) * 1000) / 1000
      : readinessScore;

  const traumaLabel =
    input.traumaLevel === TraumaLevel.NONE ? 'No trauma unit' : input.traumaLevel.replace('_', ' ');
  const bedsLabel =
    input.icuFree === null && input.erFree === null
      ? 'beds not reported'
      : `${input.icuFree ?? 0} ICU / ${input.erFree ?? 0} ER free`;
  const distPart =
    typeof input.distanceKm === 'number' ? `${input.distanceKm.toFixed(1)} km straight-line, ` : '';
  const days = getDaysSince(input.verifiedOn, now);
  const verPart =
    input.verificationStatus === VerificationStatus.UNVERIFIED || days === null
      ? 'unverified'
      : `verified ${days}d ago`;

  const reason = `${distPart}${traumaLabel}, ${bedsLabel}, ${matchedCoreSpecs}/4 core specialists, ${
    input.hasBloodBank ? 'blood bank' : 'no blood bank'
  }, ${verPart}`;

  return {
    readinessScore,
    finalRankScore,
    traumaScore,
    bedsScore,
    specialistsScore,
    bloodScore,
    freshnessScore,
    distanceScore,
    reason,
  };
}
