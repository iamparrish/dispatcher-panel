import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { haversineDistanceKm } from '../utils/haversine.js';
import { rankAmbulance, rankHospital } from '../utils/ranking.js';
import { classifySourceTrust } from '../utils/sourceTrust.js';
import { env } from '../config/env.js';
import { fetchOsmNearbyHospitals, resolveIndianLocation } from '../services/indiaLocation.js';

export const locationRouter = Router();

const searchQuerySchema = z.object({
  q: z.string().trim().min(1).max(150).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  includeOsm: z.enum(['true', 'false']).default('true'),
  includeSample: z.enum(['true', 'false']).default('false'),
});

/**
 * Resolves any Indian city, area, landmark, or PIN code and returns:
 * 1. Resolved coordinates
 * 2. Nearest verified/SAMPLE hospitals from PostgreSQL
 * 3. Live OpenStreetMap hospitals in that Indian area (if available)
 * 4. Nearest available ambulances from PostgreSQL
 * 5. Pan-India & matching regional emergency contacts
 */
locationRouter.get('/search', async (req, res, next) => {
  try {
    const query = searchQuerySchema.parse(req.query);

    let resolved = null;
    let lat = query.lat;
    let lng = query.lng;

    if (query.q) {
      resolved = await resolveIndianLocation(query.q);
      if (resolved) {
        lat = resolved.lat;
        lng = resolved.lng;
      }
    }

    if (lat === undefined || lng === undefined) {
      // If location couldn't be resolved, still search contacts & hospitals by text!
      const text = query.q ?? '';
      const [hospitals, contacts] = await Promise.all([
        prisma.hospital.findMany({
          where: {
            deletedAt: null,
            OR: [
              { name: { contains: text, mode: 'insensitive' } },
              { city: { contains: text, mode: 'insensitive' } },
              { address: { contains: text, mode: 'insensitive' } },
            ],
          },
          include: { specialities: true },
          take: 10,
        }),
        prisma.emergencyContact.findMany({
          where: { deletedAt: null },
          orderBy: [{ priority: 'asc' }],
          take: 20,
        }),
      ]);

      res.json({
        resolvedLocation: null,
        unresolvedNotice:
          'Could not pinpoint that exact area on the map. Showing national emergency numbers and text matches.',
        hospitals: hospitals.map((h) => ({
          ...h,
          distanceKm: null,
          ranking: rankHospital({
            traumaLevel: h.traumaLevel,
            icuFree: h.icuFree,
            erFree: h.erFree,
            hasBloodBank: h.hasBloodBank,
            specialities: h.specialities,
            verifiedOn: h.verifiedOn,
            verificationStatus: h.verificationStatus,
          }),
        })),
        osmHospitals: [],
        ambulances: [],
        contacts,
      });
      return;
    }

    const [allHospitals, allAmbulances, contacts, osmHospitals] = await Promise.all([
      prisma.hospital.findMany({
        where: {
          deletedAt: null,
          ...(query.includeSample === 'false' ? { isSample: false } : {}),
        },
        include: { specialities: true },
      }),
      prisma.ambulanceService.findMany({
        where: {
          deletedAt: null,
          ...(query.includeSample === 'false' ? { isSample: false } : {}),
        },
      }),
      prisma.emergencyContact.findMany({
        where: {
          deletedAt: null,
          ...(query.includeSample === 'false' ? { isSample: false } : {}),
          OR: [
            { isNationalHelpline: true },
            ...(resolved?.city
              ? [
                  { city: { contains: resolved.city, mode: 'insensitive' as const } },
                  { areaCovered: { contains: resolved.city, mode: 'insensitive' as const } },
                ]
              : []),
          ],
        },
        orderBy: [{ priority: 'asc' }],
      }),
      query.includeOsm === 'true' ? fetchOsmNearbyHospitals(lat, lng, 12) : Promise.resolve([]),
    ]);

    const rankedHospitals = allHospitals
      .map((h) => {
        const distanceKm = haversineDistanceKm(lat!, lng!, h.lat, h.lng);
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
          distanceNote: 'Straight-line distance (Haversine)',
          ranking,
          sourceTrust: classifySourceTrust({ sourceUrl: h.sourceUrl, isSample: h.isSample }),
        };
      })
      .filter((h) => h.distanceKm <= 80)
      .sort((a, b) => a.distanceKm - b.distanceKm)
      .slice(0, 12);

    const rankedAmbulances = allAmbulances
      .map((a) => {
        const distanceKm = haversineDistanceKm(lat!, lng!, a.baseLat, a.baseLng);
        const ranking = rankAmbulance(
          {
            category: a.category,
            availability: a.availability,
            availabilityUpdatedAt: a.availabilityUpdatedAt,
            verifiedOn: a.verifiedOn,
            verificationStatus: a.verificationStatus,
            distanceKm,
          },
          { staleThresholdMinutes: env.STALE_AMBULANCE_MINUTES }
        );
        return {
          ...a,
          distanceKm,
          distanceNote: 'Straight-line distance (Haversine)',
          ranking,
        };
      })
      .filter((a) => !a.ranking.excluded)
      .sort((a, b) => b.ranking.score - a.ranking.score)
      .slice(0, 6);

    res.json({
      resolvedLocation: resolved ?? {
        query: `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
        displayName: `GPS Coordinates (${lat.toFixed(4)}, ${lng.toFixed(4)})`,
        city: 'Current Location',
        state: 'India',
        lat,
        lng,
        source: 'gps',
      },
      distanceMethod: 'Haversine straight-line distance (not road distance or arrival time)',
      hospitals: rankedHospitals,
      osmHospitals,
      ambulances: rankedAmbulances,
      contacts,
    });
  } catch (err) {
    next(err);
  }
});
