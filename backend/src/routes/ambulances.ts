import { Router } from 'express';
import { z } from 'zod';
import { AmbulanceAvailability, AmbulanceCategory, CaseSeverity } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { haversineDistanceKm } from '../utils/haversine.js';
import { rankAmbulance } from '../utils/ranking.js';

export const ambulancesRouter = Router();

const listQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius: z.coerce.number().positive().max(500).optional(),
  city: z.string().trim().optional(),
  category: z.nativeEnum(AmbulanceCategory).optional(),
  availability: z.nativeEnum(AmbulanceAvailability).optional(),
  severity: z.nativeEnum(CaseSeverity).default(CaseSeverity.SERIOUS),
  isNewborn: z.enum(['true', 'false']).default('false'),
  includeOffline: z.enum(['true', 'false']).default('false'),
  includeSample: z.enum(['true', 'false']).default('true'),
  q: z.string().trim().optional(),
  sort: z.enum(['rank', 'distance', 'verified']).default('rank'),
});

ambulancesRouter.get('/', async (req, res, next) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const hasCoords = query.lat !== undefined && query.lng !== undefined;
    const isNewborn = query.isNewborn === 'true';

    const services = await prisma.ambulanceService.findMany({
      where: {
        deletedAt: null,
        ...(query.includeSample === 'false' ? { isSample: false } : {}),
        ...(query.category ? { category: query.category } : {}),
        ...(query.availability ? { availability: query.availability } : {}),
        ...(query.city ? { cities: { has: query.city } } : {}),
        ...(query.q
          ? {
              OR: [
                { name: { contains: query.q, mode: 'insensitive' } },
                { areaCovered: { contains: query.q, mode: 'insensitive' } },
                { baseAddress: { contains: query.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
    });

    const items = services
      .map((a) => {
        const distanceKm = hasCoords
          ? haversineDistanceKm(query.lat!, query.lng!, a.baseLat, a.baseLng)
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
            severity: query.severity,
            isNewborn: isNewborn || query.category === AmbulanceCategory.NEONATAL,
            staleThresholdMinutes: env.STALE_AMBULANCE_MINUTES,
          }
        );
        return {
          ...a,
          distanceKm: hasCoords ? distanceKm : null,
          distanceNote: hasCoords ? 'Straight-line distance (Haversine)' : null,
          ranking,
        };
      })
      .filter((a) => {
        if (query.includeOffline !== 'true' && a.ranking.excluded) {
          return false;
        }
        if (hasCoords && query.radius && a.distanceKm !== null) {
          return a.distanceKm <= query.radius;
        }
        return true;
      });

    items.sort((a, b) => {
      if (query.sort === 'distance' && a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (query.sort === 'verified') {
        const tA = a.verifiedOn ? a.verifiedOn.getTime() : 0;
        const tB = b.verifiedOn ? b.verifiedOn.getTime() : 0;
        return tB - tA;
      }
      return b.ranking.score - a.ranking.score;
    });

    res.json({
      count: items.length,
      distanceMethod: 'Haversine straight-line distance (not road distance or arrival time)',
      staleThresholdMinutes: env.STALE_AMBULANCE_MINUTES,
      items,
    });
  } catch (err) {
    next(err);
  }
});

ambulancesRouter.get('/:id', async (req, res, next) => {
  try {
    const ambulance = await prisma.ambulanceService.findFirst({
      where: { id: req.params.id, deletedAt: null },
    });
    if (!ambulance) {
      res.status(404).json({ error: 'Ambulance service not found' });
      return;
    }
    res.json({ item: ambulance });
  } catch (err) {
    next(err);
  }
});
