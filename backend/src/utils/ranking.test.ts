import { describe, it, expect } from 'vitest';
import {
  AmbulanceAvailability,
  AmbulanceCategory,
  CaseSeverity,
  SpecialityType,
  TraumaLevel,
  VerificationStatus,
} from '@prisma/client';
import { haversineDistanceKm } from './haversine.js';
import {
  calculateDistanceScore,
  calculateFreshnessScore,
  rankAmbulance,
  rankHospital,
} from './ranking.js';

describe('Haversine straight-line distance', () => {
  it('returns 0 km for identical coordinates', () => {
    expect(haversineDistanceKm(21.2514, 81.6296, 21.2514, 81.6296)).toBe(0);
  });

  it('calculates realistic straight-line distance between Raipur and Bhilai (~28-31 km)', () => {
    const dist = haversineDistanceKm(21.2514, 81.6296, 21.1938, 81.3509);
    expect(dist).toBeGreaterThan(27);
    expect(dist).toBeLessThan(32);
  });
});

describe('Freshness and Distance scores', () => {
  const now = new Date('2026-12-14T12:00:00Z');

  it('never drops distance score below zero', () => {
    expect(calculateDistanceScore(0)).toBe(1);
    expect(calculateDistanceScore(25)).toBe(0.5);
    expect(calculateDistanceScore(50)).toBe(0);
    expect(calculateDistanceScore(120)).toBe(0);
  });

  it('scores freshness accurately across thresholds', () => {
    const daysAgo = (d: number) => new Date(now.getTime() - d * 86400000);
    expect(calculateFreshnessScore(daysAgo(10), VerificationStatus.VERIFIED, now)).toBe(1);
    expect(calculateFreshnessScore(daysAgo(30), VerificationStatus.NEEDS_RECHECK, now)).toBe(0.6);
    expect(calculateFreshnessScore(daysAgo(90), VerificationStatus.NEEDS_RECHECK, now)).toBe(0.6);
    expect(calculateFreshnessScore(daysAgo(95), VerificationStatus.NEEDS_RECHECK, now)).toBe(0.2);
    expect(calculateFreshnessScore(null, VerificationStatus.UNVERIFIED, now)).toBe(0);
  });
});

describe('Ambulance ranking formula', () => {
  const now = new Date('2026-12-14T12:00:00Z');
  const tenDaysAgo = new Date(now.getTime() - 10 * 86400000);
  const fiveMinsAgo = new Date(now.getTime() - 5 * 60000);
  const threeHoursAgo = new Date(now.getTime() - 180 * 60000);

  it('excludes offline ambulances and non-newborn neonatal units', () => {
    const offline = rankAmbulance(
      {
        category: AmbulanceCategory.ALS,
        availability: AmbulanceAvailability.OFFLINE,
        availabilityUpdatedAt: fiveMinsAgo,
        verifiedOn: tenDaysAgo,
        verificationStatus: VerificationStatus.VERIFIED,
        distanceKm: 2,
      },
      { now }
    );
    expect(offline.excluded).toBe(true);

    const neonatalForAdult = rankAmbulance(
      {
        category: AmbulanceCategory.NEONATAL,
        availability: AmbulanceAvailability.AVAILABLE,
        availabilityUpdatedAt: fiveMinsAgo,
        verifiedOn: tenDaysAgo,
        verificationStatus: VerificationStatus.VERIFIED,
        distanceKm: 2,
      },
      { isNewborn: false, now }
    );
    expect(neonatalForAdult.excluded).toBe(true);

    const neonatalForNewborn = rankAmbulance(
      {
        category: AmbulanceCategory.NEONATAL,
        availability: AmbulanceAvailability.AVAILABLE,
        availabilityUpdatedAt: fiveMinsAgo,
        verifiedOn: tenDaysAgo,
        verificationStatus: VerificationStatus.VERIFIED,
        distanceKm: 0,
      },
      { isNewborn: true, now }
    );
    expect(neonatalForNewborn.excluded).toBe(false);
    expect(neonatalForNewborn.score).toBe(1);
  });

  it('computes exact weights 50% distance, 25% category, 15% availability (with stale), 10% freshness', () => {
    // Critical case, 10km (distScore=0.8), ALS (cat=1.0), stale available (avail=0.4), <30d (fresh=1.0)
    // Expected: 0.5*0.8 + 0.25*1 + 0.15*0.4 + 0.1*1 = 0.4 + 0.25 + 0.06 + 0.1 = 0.81
    const res = rankAmbulance(
      {
        category: AmbulanceCategory.ALS,
        availability: AmbulanceAvailability.AVAILABLE,
        availabilityUpdatedAt: threeHoursAgo,
        verifiedOn: tenDaysAgo,
        verificationStatus: VerificationStatus.VERIFIED,
        distanceKm: 10,
      },
      { severity: CaseSeverity.CRITICAL, staleThresholdMinutes: 120, now }
    );
    expect(res.isStale).toBe(true);
    expect(res.score).toBe(0.81);
  });
});

describe('Hospital readiness and final rank formula', () => {
  const now = new Date('2026-12-14T12:00:00Z');
  const tenDaysAgo = new Date(now.getTime() - 10 * 86400000);

  it('treats missing beds as 0 and calculates exact readiness + 50/50 distance rank', () => {
    // LEVEL_1 (1.0), missing beds (0), 2/4 core specs (0.5), blood bank (1.0), verified 10d (1.0)
    // readiness = 0.30*1 + 0.25*0 + 0.20*0.5 + 0.15*1 + 0.10*1 = 0.30 + 0 + 0.10 + 0.15 + 0.10 = 0.65
    // distance 10km => distScore = 0.8 => final = 0.5*0.65 + 0.5*0.8 = 0.325 + 0.4 = 0.725
    const res = rankHospital(
      {
        traumaLevel: TraumaLevel.LEVEL_1,
        icuFree: null,
        erFree: null,
        hasBloodBank: true,
        specialities: [
          { speciality: SpecialityType.ORTHOPAEDIC },
          { speciality: SpecialityType.ANAESTHESIA },
        ],
        verifiedOn: tenDaysAgo,
        verificationStatus: VerificationStatus.VERIFIED,
        distanceKm: 10,
      },
      now
    );
    expect(res.bedsScore).toBe(0);
    expect(res.readinessScore).toBe(0.65);
    expect(res.finalRankScore).toBe(0.725);
  });
});
