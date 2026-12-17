import { Router } from 'express';
import { z } from 'zod';
import {
  AmbulanceCategory,
  CaseSeverity,
  ContactCategory,
  Prisma,
  SpecialityType,
} from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { redactPii } from '../lib/logger.js';
import { aiEndpointLimiter } from '../middleware/rateLimit.js';
import { haversineDistanceKm } from '../utils/haversine.js';
import { rankAmbulance, rankHospital } from '../utils/ranking.js';
import { classifySourceTrust } from '../utils/sourceTrust.js';
import {
  detectUrgentSignals,
  isGeminiConfigured,
  parseSearchQueryWithGemini,
  summarizeGroundedResults,
} from '../services/geminiService.js';
import { FIRST_AID_GUIDES } from '../services/firstAidData.js';
import { fetchOsmNearbyHospitals, resolveIndianLocation } from '../services/indiaLocation.js';

export const searchRouter = Router();

const searchBodySchema = z.object({
  query: z.string().trim().min(1, 'Search query is required').max(300),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  preferredLanguage: z.enum(['en', 'hi']).optional(),
  includeSample: z.boolean().default(false),
});

searchRouter.post('/', aiEndpointLimiter, async (req, res, next) => {
  const startedAt = Date.now();
  try {
    const body = searchBodySchema.parse(req.body);
    const urgentSignals = detectUrgentSignals(body.query);

    // 1. Parse query into validated structured filters (Gemini with 5s timeout -> deterministic fallback)
    const { parsed, usedGemini, fallbackReason } = await parseSearchQueryWithGemini(
      body.query,
      body.preferredLanguage
    );

    // 2. Resolve city/area coordinates using Gemini coordinates first, then fallback location index
    let centerLat = body.lat;
    let centerLng = body.lng;
    let resolvedLocation = null;

    if (typeof parsed.approxLat === 'number' && typeof parsed.approxLng === 'number') {
      resolvedLocation = {
        query: parsed.city || body.query,
        displayName: parsed.city ? `${parsed.city}, India` : body.query,
        city: parsed.city || body.query,
        state: 'India',
        lat: parsed.approxLat,
        lng: parsed.approxLng,
        source: 'gemini-api',
      };
      centerLat = parsed.approxLat;
      centerLng = parsed.approxLng;
    } else if (parsed.city) {
      resolvedLocation = await resolveIndianLocation(parsed.city);
      if (resolvedLocation) {
        centerLat = resolvedLocation.lat;
        centerLng = resolvedLocation.lng;
      }
    } else if (parsed.intent === 'hospital' || parsed.intent === 'ambulance') {
      // Even if client passed default previous GPS coords, resolve the newly searched Indian city/area first
      const candidateLoc = await resolveIndianLocation(body.query);
      if (candidateLoc) {
        resolvedLocation = candidateLoc;
        centerLat = candidateLoc.lat;
        centerLng = candidateLoc.lng;
        parsed.city = candidateLoc.city;
      }
    }

    const hasCoords = centerLat !== undefined && centerLng !== undefined;
    const needsSet = new Set(parsed.needs.map((n) => n.toLowerCase()));

    let hospitals: any[] = [];
    let osmHospitals: any[] = [];
    let ambulances: any[] = [];
    let contacts: any[] = [];
    let medicines: any[] = [];
    let firstAidGuides = urgentSignals.matchedGuides;

    if (parsed.intent === 'hospital') {
      const specFilters: SpecialityType[] = [];
      if (needsSet.has('orthopaedic')) specFilters.push(SpecialityType.ORTHOPAEDIC);
      if (needsSet.has('neurosurgery')) specFilters.push(SpecialityType.NEUROSURGERY);

      const rawHospitals = await prisma.hospital.findMany({
        where: {
          deletedAt: null,
          ...(body.includeSample ? {} : { isSample: false }),
          ...(needsSet.has('icu') ? { hasIcu: true } : {}),
          ...(needsSet.has('ventilator') ? { hasVentilator: true } : {}),
          ...(needsSet.has('ct') ? { hasCt: true } : {}),
          ...(needsSet.has('blood_bank') ? { hasBloodBank: true } : {}),
          ...(needsSet.has('24x7') ? { open24x7: true } : {}),
          ...(needsSet.has('trauma') ? { traumaLevel: { not: 'NONE' } } : {}),
          ...(specFilters.length > 0
            ? { specialities: { some: { speciality: { in: specFilters } } } }
            : {}),
        },
        include: { specialities: true },
      });

      const cityFiltered = parsed.city
        ? rawHospitals.filter((h) => h.city.toLowerCase().includes(parsed.city!.toLowerCase()))
        : rawHospitals;

      const workingSet = cityFiltered.length > 0 ? cityFiltered : rawHospitals;

      hospitals = workingSet
        .map((h) => {
          const distanceKm = hasCoords
            ? haversineDistanceKm(centerLat!, centerLng!, h.lat, h.lng)
            : null;
          const ranking = rankHospital({
            traumaLevel: h.traumaLevel,
            icuFree: h.icuFree,
            erFree: h.erFree,
            hasBloodBank: h.hasBloodBank,
            specialities: h.specialities,
            verifiedOn: h.verifiedOn,
            verificationStatus: h.verificationStatus,
            distanceKm,
          });
          return {
            ...h,
            distanceKm,
            distanceNote: distanceKm !== null ? 'Straight-line distance (Haversine)' : null,
            ranking,
            sourceTrust: classifySourceTrust({ sourceUrl: h.sourceUrl, isSample: h.isSample }),
          };
        })
        .filter((h) => (hasCoords && h.distanceKm !== null ? h.distanceKm <= 80 : true))
        .sort((a, b) => b.ranking.finalRankScore - a.ranking.finalRankScore)
        .slice(0, 8);

      if (hasCoords) {
        osmHospitals = await fetchOsmNearbyHospitals(centerLat!, centerLng!, 8);
      }
    } else if (parsed.intent === 'ambulance') {
      const catFilter = needsSet.has('als')
        ? AmbulanceCategory.ALS
        : needsSet.has('bls')
          ? AmbulanceCategory.BLS
          : needsSet.has('neonatal')
            ? AmbulanceCategory.NEONATAL
            : undefined;

      const rawAmbulances = await prisma.ambulanceService.findMany({
        where: {
          deletedAt: null,
          ...(body.includeSample ? {} : { isSample: false }),
          ...(catFilter ? { category: catFilter } : {}),
        },
      });

      ambulances = rawAmbulances
        .map((a) => {
          const distanceKm = hasCoords
            ? haversineDistanceKm(centerLat!, centerLng!, a.baseLat, a.baseLng)
            : 0;
          const ranking = rankAmbulance(
            {
              category: a.category,
              availability: a.availability,
              availabilityUpdatedAt: a.availabilityUpdatedAt,
              verifiedOn: a.verifiedOn,
              verificationStatus: a.verificationStatus,
              distanceKm,
            },
            {
              severity: parsed.urgent ? CaseSeverity.CRITICAL : CaseSeverity.SERIOUS,
              isNewborn: needsSet.has('neonatal'),
              staleThresholdMinutes: env.STALE_AMBULANCE_MINUTES,
            }
          );
          return {
            ...a,
            distanceKm: hasCoords ? distanceKm : null,
            ranking,
          };
        })
        .filter((a) => !a.ranking.excluded)
        .sort((a, b) => b.ranking.score - a.ranking.score)
        .slice(0, 6);
    } else if (parsed.intent === 'contact') {
      const catMap: Record<string, ContactCategory> = {
        highway: ContactCategory.HIGHWAY,
        police: ContactCategory.POLICE,
        fire: ContactCategory.FIRE,
        blood_bank: ContactCategory.BLOOD_BANK,
      };
      const matchedCat = Object.keys(catMap).find((k) => needsSet.has(k));

      contacts = await prisma.emergencyContact.findMany({
        where: {
          deletedAt: null,
          ...(body.includeSample ? {} : { isSample: false }),
          OR: [
            { phonePrimary: '112' },
            {
              ...(matchedCat ? { category: catMap[matchedCat] } : {}),
              ...(parsed.city
                ? {
                    OR: [
                      { city: { contains: parsed.city, mode: 'insensitive' } },
                      { areaCovered: { contains: parsed.city, mode: 'insensitive' } },
                      { isNationalHelpline: true },
                    ],
                  }
                : {}),
            },
          ],
        },
        orderBy: [{ priority: 'asc' }],
        take: 10,
      });

      if (needsSet.has('blood_bank')) {
        const bbHospitals = await prisma.hospital.findMany({
          where: { deletedAt: null, hasBloodBank: true },
          include: { specialities: true },
          take: 5,
        });
        hospitals = bbHospitals.map((h) => ({
          ...h,
          distanceKm: hasCoords ? haversineDistanceKm(centerLat!, centerLng!, h.lat, h.lng) : null,
          ranking: rankHospital({
            traumaLevel: h.traumaLevel,
            icuFree: h.icuFree,
            erFree: h.erFree,
            hasBloodBank: h.hasBloodBank,
            specialities: h.specialities,
            verifiedOn: h.verifiedOn,
            verificationStatus: h.verificationStatus,
          }),
        }));
      }
    } else if (parsed.intent === 'medicine') {
      const words = body.query
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, ' ')
        .split(/\s+/)
        .filter((w) => w.length >= 3 && !['safe', 'after', 'accident', 'what', 'for', 'the', 'and'].includes(w));

      const allMeds = await prisma.medicine.findMany({ where: { deletedAt: null } });
      medicines = allMeds
        .filter((m) => {
          const hay = `${m.name} ${m.genericName} ${m.purpose} ${m.cautions}`.toLowerCase();
          return words.some((w) => hay.includes(w));
        })
        .slice(0, 6);
      if (medicines.length === 0) medicines = allMeds.slice(0, 4);
    } else if (parsed.intent === 'first_aid') {
      const matched = FIRST_AID_GUIDES.filter((g) =>
        g.keywords.some((kw) => body.query.toLowerCase().includes(kw))
      );
      firstAidGuides = matched.length > 0 ? matched : FIRST_AID_GUIDES;
    }

    // 3. Always ensure 112 contact is available for urgent/fallback
    if (contacts.length === 0) {
      contacts = await prisma.emergencyContact.findMany({
        where: { deletedAt: null, phonePrimary: { in: ['112', '108', '1033'] } },
        orderBy: [{ priority: 'asc' }],
      });
    }

    // 4. Prepare scrubbed data records for Gemini grounded summary
    const combinedHospitals = [
      ...hospitals.map((h) => ({
        name: h.name,
        city: h.city,
        distanceKm: h.distanceKm,
        phone: h.phoneMain,
        icuFree: h.icuFree,
        traumaLevel: h.traumaLevel,
        verifiedOn: h.verifiedOn,
        source: h.source,
      })),
      ...osmHospitals.map((oh) => ({
        name: oh.name,
        city: oh.city,
        distanceKm: oh.distanceKm,
        phone: oh.phone || 'Not listed on map',
        address: oh.address,
        source: oh.source,
      })),
    ];

    const primaryRecords =
      parsed.intent === 'hospital'
        ? combinedHospitals
        : parsed.intent === 'ambulance'
          ? ambulances.map((a) => ({
              name: a.name,
              category: a.category,
              availability: a.availability,
              distanceKm: a.distanceKm,
              phone: a.phoneControl,
              verifiedOn: a.verifiedOn,
              isSample: a.isSample,
            }))
          : parsed.intent === 'contact'
            ? contacts.map((c) => ({
                organisation: c.organisation,
                phonePrimary: c.phonePrimary,
                areaCovered: c.areaCovered,
                hours: c.hours,
              }))
            : parsed.intent === 'medicine'
              ? medicines.map((m) => ({
                  name: m.name,
                  category: m.category,
                  cautions: m.cautions,
                  reviewStatus: m.reviewStatus,
                }))
              : firstAidGuides.map((g) => ({
                  title: g.title,
                  steps: g.steps.slice(0, 3),
                  donts: g.donts,
                }));

    const { summary, usedGemini: summaryUsedGemini } = await summarizeGroundedResults({
      query: body.query,
      intent: parsed,
      records: primaryRecords,
    });

    // Smart suggestions (Gemini-provided + context-aware route suggestions)
    const suggestions: Array<{ label: string; route: string }> = [];
    if (parsed.suggestedFollowUp) {
      suggestions.push({ label: parsed.suggestedFollowUp, route: '/contacts' });
    }
    if (parsed.urgent || urgentSignals.isUrgent) {
      suggestions.push({ label: 'Open First-Aid Steps', route: '/first-aid' });
    }
    if (needsSet.has('highway') || parsed.intent === 'hospital') {
      suggestions.push({ label: 'Highway 1033 & Regional Contacts', route: '/contacts' });
    }
    if (parsed.intent === 'medicine') {
      suggestions.push({ label: 'Full Medicine & Supplies Safety Guide', route: '/medicines' });
    }

    const latencyMs = Date.now() - startedAt;
    const totalCount =
      hospitals.length + osmHospitals.length + ambulances.length + medicines.length + contacts.length;

    await prisma.searchLog.create({
      data: {
        queryText: redactPii(body.query),
        parsedFiltersJson: parsed as unknown as Prisma.InputJsonValue,
        resultsCount: totalCount,
        language: parsed.language,
        usedGemini: usedGemini || summaryUsedGemini,
        fallbackReason: fallbackReason ?? null,
        latencyMs,
      },
    });

    res.json({
      query: body.query,
      parsedIntent: parsed,
      geminiConfigured: isGeminiConfigured(),
      usedGemini: usedGemini || summaryUsedGemini,
      fallbackReason: usedGemini ? null : fallbackReason || 'ordinary-search',
      urgent112Banner: urgentSignals.isUrgent || parsed.urgent,
      urgentFirstAidGuides: firstAidGuides,
      asksDosingOrDiagnosis: urgentSignals.asksDosingOrDiagnosis,
      summary,
      summaryDisclaimer:
        'AI summaries are built only from verified database records below. Always confirm numbers and medical care directly.',
      resolvedLocation,
      hospitals,
      osmHospitals,
      ambulances,
      contacts,
      medicines,
      suggestions,
      latencyMs,
    });
  } catch (err) {
    next(err);
  }
});
