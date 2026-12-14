import { Router } from 'express';
import { z } from 'zod';
import { HospitalType, SpecialityType, TraumaLevel } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { haversineDistanceKm } from '../utils/haversine.js';
import { rankHospital } from '../utils/ranking.js';
import { classifySourceTrust } from '../utils/sourceTrust.js';

export const hospitalsRouter = Router();

const listQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radius: z.coerce.number().positive().max(500).optional(),
  city: z.string().trim().optional(),
  open24x7: z.enum(['true', 'false']).optional(),
  traumaLevel: z.nativeEnum(TraumaLevel).optional(),
  hasIcu: z.enum(['true', 'false']).optional(),
  hasVentilator: z.enum(['true', 'false']).optional(),
  hasCt: z.enum(['true', 'false']).optional(),
  hasBloodBank: z.enum(['true', 'false']).optional(),
  speciality: z.nativeEnum(SpecialityType).optional(),
  type: z.nativeEnum(HospitalType).optional(),
  scheme: z.string().trim().optional(),
  q: z.string().trim().optional(),
  includeSample: z.enum(['true', 'false']).default('true'),
  sort: z.enum(['rank', 'distance', 'readiness', 'verified']).default('rank'),
});

hospitalsRouter.get('/', async (req, res, next) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const hasCoords = query.lat !== undefined && query.lng !== undefined;

    const hospitals = await prisma.hospital.findMany({
      where: {
        deletedAt: null,
        ...(query.includeSample === 'false' ? { isSample: false } : {}),
        ...(query.city ? { city: { contains: query.city, mode: 'insensitive' } } : {}),
        ...(query.open24x7 ? { open24x7: query.open24x7 === 'true' } : {}),
        ...(query.traumaLevel ? { traumaLevel: query.traumaLevel } : {}),
        ...(query.hasIcu ? { hasIcu: query.hasIcu === 'true' } : {}),
        ...(query.hasVentilator ? { hasVentilator: query.hasVentilator === 'true' } : {}),
        ...(query.hasCt ? { hasCt: query.hasCt === 'true' } : {}),
        ...(query.hasBloodBank ? { hasBloodBank: query.hasBloodBank === 'true' } : {}),
        ...(query.type ? { type: query.type } : {}),
        ...(query.speciality
          ? { specialities: { some: { speciality: query.speciality } } }
          : {}),
        ...(query.q
          ? {
              OR: [
                { name: { contains: query.q, mode: 'insensitive' } },
                { city: { contains: query.q, mode: 'insensitive' } },
                { landmark: { contains: query.q, mode: 'insensitive' } },
                { address: { contains: query.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      include: {
        specialities: true,
      },
    });

    const filteredByScheme = query.scheme
      ? hospitals.filter((h) => {
          const s = query.scheme!.toLowerCase();
          if (s.includes('ayushman') && h.acceptsAyushman) return true;
          return h.acceptedSchemes.some((sch) => sch.toLowerCase().includes(s));
        })
      : hospitals;

    const enriched = filteredByScheme
      .map((h) => {
        const distanceKm = hasCoords
          ? haversineDistanceKm(query.lat!, query.lng!, h.lat, h.lng)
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
      .filter((h) => {
        if (hasCoords && query.radius && h.distanceKm !== null) {
          return h.distanceKm <= query.radius;
        }
        return true;
      });

    enriched.sort((a, b) => {
      if (query.sort === 'distance' && a.distanceKm !== null && b.distanceKm !== null) {
        return a.distanceKm - b.distanceKm;
      }
      if (query.sort === 'readiness') {
        return b.ranking.readinessScore - a.ranking.readinessScore;
      }
      if (query.sort === 'verified') {
        const tA = a.verifiedOn ? a.verifiedOn.getTime() : 0;
        const tB = b.verifiedOn ? b.verifiedOn.getTime() : 0;
        return tB - tA;
      }
      return b.ranking.finalRankScore - a.ranking.finalRankScore;
    });

    res.json({
      count: enriched.length,
      distanceMethod: 'Haversine straight-line distance (not road distance or arrival time)',
      items: enriched,
    });
  } catch (err) {
    next(err);
  }
});

hospitalsRouter.get('/:id', async (req, res, next) => {
  try {
    const hospital = await prisma.hospital.findFirst({
      where: { id: req.params.id, deletedAt: null },
      include: { specialities: true },
    });
    if (!hospital) {
      res.status(404).json({ error: 'Hospital not found' });
      return;
    }
    const ranking = rankHospital({
      traumaLevel: hospital.traumaLevel,
      icuFree: hospital.icuFree,
      erFree: hospital.erFree,
      hasBloodBank: hospital.hasBloodBank,
      specialities: hospital.specialities,
      verifiedOn: hospital.verifiedOn,
      verificationStatus: hospital.verificationStatus,
    });
    res.json({
      item: {
        ...hospital,
        ranking,
        sourceTrust: classifySourceTrust({
          sourceUrl: hospital.sourceUrl,
          isSample: hospital.isSample,
        }),
      },
    });
  } catch (err) {
    next(err);
  }
});
