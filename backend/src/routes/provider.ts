import { Router } from 'express';
import { z } from 'zod';
import {
  AmbulanceAvailability,
  EditActionType,
  EntityType,
  SpecialityType,
  UserRole,
  VerificationStatus,
} from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { env } from '../config/env.js';
import { AuthenticatedRequest, requireAuth, requireRoles } from '../middleware/auth.js';

export const providerRouter = Router();

providerRouter.use(
  requireAuth,
  requireRoles(UserRole.HOSPITAL, UserRole.AMBULANCE, UserRole.ADMIN)
);

function resolveTargetHospitalId(req: AuthenticatedRequest): string | null {
  if (req.user!.role === UserRole.HOSPITAL) {
    return req.user!.linkedEntityId;
  }
  if (req.user!.role === UserRole.ADMIN && typeof req.query.hospitalId === 'string') {
    return req.query.hospitalId;
  }
  return req.user!.linkedEntityId;
}

function resolveTargetAmbulanceId(req: AuthenticatedRequest): string | null {
  if (req.user!.role === UserRole.AMBULANCE) {
    return req.user!.linkedEntityId;
  }
  if (req.user!.role === UserRole.ADMIN && typeof req.query.ambulanceId === 'string') {
    return req.query.ambulanceId;
  }
  return req.user!.linkedEntityId;
}

providerRouter.get('/hospital', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (req.user!.role === UserRole.AMBULANCE) {
      res.status(403).json({ error: 'Ambulance providers cannot access hospital dashboards.' });
      return;
    }

    const targetId = resolveTargetHospitalId(req);
    if (!targetId) {
      res.status(404).json({ error: 'No hospital record is linked to this account.' });
      return;
    }

    const [hospital, history] = await Promise.all([
      prisma.hospital.findFirst({
        where: { id: targetId, deletedAt: null },
        include: { specialities: true },
      }),
      prisma.editHistory.findMany({
        where: { entityType: EntityType.HOSPITAL, entityId: targetId },
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: { actor: { select: { id: true, name: true, role: true } } },
      }),
    ]);

    if (!hospital) {
      res.status(404).json({ error: 'Linked hospital not found.' });
      return;
    }

    res.json({ hospital, editHistory: history });
  } catch (err) {
    next(err);
  }
});

const patchHospitalSchema = z.object({
  icuFree: z.coerce.number().int().min(0).max(500).nullable().optional(),
  erFree: z.coerce.number().int().min(0).max(500).nullable().optional(),
  open24x7: z.boolean().optional(),
  hasIcu: z.boolean().optional(),
  hasVentilator: z.boolean().optional(),
  hasOt: z.boolean().optional(),
  hasCt: z.boolean().optional(),
  hasBloodBank: z.boolean().optional(),
  hasOwnAmbulance: z.boolean().optional(),
  ownAmbulanceNumber: z.string().trim().max(40).nullable().optional(),
  acceptedSchemes: z.array(z.string().trim().min(1).max(60)).max(15).optional(),
  phoneMain: z.string().trim().min(3).max(40).optional(),
  phoneEmergency: z.string().trim().max(40).nullable().optional(),
  phoneAmbulance: z.string().trim().max(40).nullable().optional(),
  phoneBloodBank: z.string().trim().max(40).nullable().optional(),
  email: z.string().trim().max(120).nullable().optional(),
  website: z.string().trim().max(200).nullable().optional(),
  specialities: z
    .array(
      z.object({
        speciality: z.nativeEnum(SpecialityType),
        available24x7: z.boolean().default(false),
      })
    )
    .optional(),
});

providerRouter.patch('/hospital', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (req.user!.role === UserRole.AMBULANCE) {
      res.status(403).json({ error: 'Ambulance providers cannot edit hospital records.' });
      return;
    }

    const targetId = resolveTargetHospitalId(req);
    if (!targetId) {
      res.status(403).json({ error: 'Account has no linked hospital entity.' });
      return;
    }

    // Strict ownership enforcement: HOSPITAL user may NEVER specify or alter another hospitalId
    const data = patchHospitalSchema.parse(req.body);
    const existing = await prisma.hospital.findFirst({
      where: { id: targetId, deletedAt: null },
      include: { specialities: true },
    });

    if (!existing) {
      res.status(404).json({ error: 'Hospital record not found.' });
      return;
    }

    const contactChanged =
      (data.phoneMain !== undefined && data.phoneMain !== existing.phoneMain) ||
      (data.phoneEmergency !== undefined && data.phoneEmergency !== existing.phoneEmergency) ||
      (data.phoneAmbulance !== undefined && data.phoneAmbulance !== existing.phoneAmbulance) ||
      (data.phoneBloodBank !== undefined && data.phoneBloodBank !== existing.phoneBloodBank) ||
      (data.email !== undefined && data.email !== existing.email);

    const bedsChanged =
      (data.icuFree !== undefined && data.icuFree !== existing.icuFree) ||
      (data.erFree !== undefined && data.erFree !== existing.erFree);

    const updated = await prisma.$transaction(async (tx) => {
      if (data.specialities !== undefined) {
        await tx.hospitalSpeciality.deleteMany({ where: { hospitalId: existing.id } });
        if (data.specialities.length > 0) {
          await tx.hospitalSpeciality.createMany({
            data: data.specialities.map((s) => ({
              hospitalId: existing.id,
              speciality: s.speciality,
              available24x7: s.available24x7,
            })),
          });
        }
      }

      const nextHospital = await tx.hospital.update({
        where: { id: existing.id },
        data: {
          ...(data.icuFree !== undefined ? { icuFree: data.icuFree } : {}),
          ...(data.erFree !== undefined ? { erFree: data.erFree } : {}),
          ...(bedsChanged ? { bedsUpdatedAt: new Date() } : {}),
          ...(data.open24x7 !== undefined ? { open24x7: data.open24x7 } : {}),
          ...(data.hasIcu !== undefined ? { hasIcu: data.hasIcu } : {}),
          ...(data.hasVentilator !== undefined ? { hasVentilator: data.hasVentilator } : {}),
          ...(data.hasOt !== undefined ? { hasOt: data.hasOt } : {}),
          ...(data.hasCt !== undefined ? { hasCt: data.hasCt } : {}),
          ...(data.hasBloodBank !== undefined ? { hasBloodBank: data.hasBloodBank } : {}),
          ...(data.hasOwnAmbulance !== undefined ? { hasOwnAmbulance: data.hasOwnAmbulance } : {}),
          ...(data.ownAmbulanceNumber !== undefined ? { ownAmbulanceNumber: data.ownAmbulanceNumber } : {}),
          ...(data.acceptedSchemes !== undefined ? { acceptedSchemes: data.acceptedSchemes } : {}),
          ...(data.phoneMain !== undefined ? { phoneMain: data.phoneMain } : {}),
          ...(data.phoneEmergency !== undefined ? { phoneEmergency: data.phoneEmergency } : {}),
          ...(data.phoneAmbulance !== undefined ? { phoneAmbulance: data.phoneAmbulance } : {}),
          ...(data.phoneBloodBank !== undefined ? { phoneBloodBank: data.phoneBloodBank } : {}),
          ...(data.email !== undefined ? { email: data.email } : {}),
          ...(data.website !== undefined ? { website: data.website } : {}),
          ...(contactChanged ? { verificationStatus: VerificationStatus.NEEDS_RECHECK } : {}),
        },
        include: { specialities: true },
      });

      await tx.editHistory.create({
        data: {
          entityType: EntityType.HOSPITAL,
          entityId: existing.id,
          action: EditActionType.UPDATE,
          actorId: req.user!.userId,
          changedFieldsJson: Object.keys(data),
          previousValuesJson: {
            icuFree: existing.icuFree,
            erFree: existing.erFree,
            phoneMain: existing.phoneMain,
            email: existing.email,
            verificationStatus: existing.verificationStatus,
          },
          newValuesJson: {
            icuFree: nextHospital.icuFree,
            erFree: nextHospital.erFree,
            phoneMain: nextHospital.phoneMain,
            email: nextHospital.email,
            verificationStatus: nextHospital.verificationStatus,
          },
        },
      });

      return nextHospital;
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('hospital:updated', { id: updated.id, name: updated.name, contactChanged });
    }

    res.json({
      hospital: updated,
      reverificationQueued: contactChanged,
      message: contactChanged
        ? 'Hospital updated. Because phone or email changed, it has been returned to the Admin Verification Queue.'
        : 'Hospital dashboard updated and saved.',
    });
  } catch (err) {
    next(err);
  }
});

providerRouter.get('/ambulance', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (req.user!.role === UserRole.HOSPITAL) {
      res.status(403).json({ error: 'Hospital staff cannot access ambulance dashboards.' });
      return;
    }

    const targetId = resolveTargetAmbulanceId(req);
    if (!targetId) {
      res.status(404).json({ error: 'No ambulance service is linked to this account.' });
      return;
    }

    const [ambulance, history] = await Promise.all([
      prisma.ambulanceService.findFirst({ where: { id: targetId, deletedAt: null } }),
      prisma.editHistory.findMany({
        where: { entityType: EntityType.AMBULANCE, entityId: targetId },
        orderBy: { createdAt: 'desc' },
        take: 15,
        include: { actor: { select: { id: true, name: true, role: true } } },
      }),
    ]);

    if (!ambulance) {
      res.status(404).json({ error: 'Linked ambulance service not found.' });
      return;
    }

    const ageMinutes = Math.floor((Date.now() - ambulance.availabilityUpdatedAt.getTime()) / 60000);
    const isStale = ageMinutes > env.STALE_AMBULANCE_MINUTES;

    res.json({
      ambulance,
      staleThresholdMinutes: env.STALE_AMBULANCE_MINUTES,
      availabilityAgeMinutes: ageMinutes,
      isStale,
      editHistory: history,
    });
  } catch (err) {
    next(err);
  }
});

const patchAmbulanceSchema = z.object({
  availability: z.nativeEnum(AmbulanceAvailability).optional(),
  availabilityNote: z.string().trim().max(250).nullable().optional(),
  equipment: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
  areaCovered: z.string().trim().min(2).max(200).optional(),
  charges: z.string().trim().min(2).max(160).optional(),
  workingHours: z.string().trim().min(2).max(100).optional(),
  phoneControl: z.string().trim().min(3).max(40).optional(),
  phoneDriver: z.string().trim().max(40).nullable().optional(),
  email: z.string().trim().max(120).nullable().optional(),
  website: z.string().trim().max(200).nullable().optional(),
});

providerRouter.patch('/ambulance', async (req: AuthenticatedRequest, res, next) => {
  try {
    if (req.user!.role === UserRole.HOSPITAL) {
      res.status(403).json({ error: 'Hospital staff cannot edit ambulance records.' });
      return;
    }

    const targetId = resolveTargetAmbulanceId(req);
    if (!targetId) {
      res.status(403).json({ error: 'Account has no linked ambulance entity.' });
      return;
    }

    const data = patchAmbulanceSchema.parse(req.body);
    const existing = await prisma.ambulanceService.findFirst({
      where: { id: targetId, deletedAt: null },
    });

    if (!existing) {
      res.status(404).json({ error: 'Ambulance record not found.' });
      return;
    }

    const contactChanged =
      (data.phoneControl !== undefined && data.phoneControl !== existing.phoneControl) ||
      (data.phoneDriver !== undefined && data.phoneDriver !== existing.phoneDriver) ||
      (data.email !== undefined && data.email !== existing.email);

    const updated = await prisma.$transaction(async (tx) => {
      const nextAmb = await tx.ambulanceService.update({
        where: { id: existing.id },
        data: {
          ...(data.availability !== undefined ? { availability: data.availability } : {}),
          ...(data.availabilityNote !== undefined ? { availabilityNote: data.availabilityNote } : {}),
          ...(data.availability !== undefined || data.availabilityNote !== undefined
            ? { availabilityUpdatedAt: new Date() }
            : {}),
          ...(data.equipment !== undefined ? { equipment: data.equipment } : {}),
          ...(data.areaCovered !== undefined ? { areaCovered: data.areaCovered } : {}),
          ...(data.charges !== undefined ? { charges: data.charges } : {}),
          ...(data.workingHours !== undefined ? { workingHours: data.workingHours } : {}),
          ...(data.phoneControl !== undefined ? { phoneControl: data.phoneControl } : {}),
          ...(data.phoneDriver !== undefined ? { phoneDriver: data.phoneDriver } : {}),
          ...(data.email !== undefined ? { email: data.email } : {}),
          ...(data.website !== undefined ? { website: data.website } : {}),
          ...(contactChanged ? { verificationStatus: VerificationStatus.NEEDS_RECHECK } : {}),
        },
      });

      await tx.editHistory.create({
        data: {
          entityType: EntityType.AMBULANCE,
          entityId: existing.id,
          action: EditActionType.UPDATE,
          actorId: req.user!.userId,
          changedFieldsJson: Object.keys(data),
          previousValuesJson: {
            availability: existing.availability,
            phoneControl: existing.phoneControl,
            email: existing.email,
            verificationStatus: existing.verificationStatus,
          },
          newValuesJson: {
            availability: nextAmb.availability,
            phoneControl: nextAmb.phoneControl,
            email: nextAmb.email,
            verificationStatus: nextAmb.verificationStatus,
          },
        },
      });

      return nextAmb;
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('ambulance:updated', { id: updated.id, availability: updated.availability, contactChanged });
    }

    res.json({
      ambulance: updated,
      reverificationQueued: contactChanged,
      message: contactChanged
        ? 'Ambulance updated and queued for Admin re-verification due to contact change.'
        : `Ambulance availability updated to ${updated.availability}.`,
    });
  } catch (err) {
    next(err);
  }
});
