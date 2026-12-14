import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import {
  CaseActionType,
  CaseSeverity,
  CaseSourceType,
  CaseStatus,
  Prisma,
  UserRole,
} from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { AuthenticatedRequest, requireAuth, requireRoles } from '../middleware/auth.js';
import { env } from '../config/env.js';
import { logger } from '../lib/logger.js';
import { haversineDistanceKm } from '../utils/haversine.js';
import { rankAmbulance, rankHospital } from '../utils/ranking.js';
import { classifySourceTrust } from '../utils/sourceTrust.js';
import { summarizeCaseForHandover } from '../services/geminiService.js';

export const dispatchRouter = Router();

dispatchRouter.use(requireAuth, requireRoles(UserRole.DISPATCHER, UserRole.ADMIN));

function generateTrackingCode(): string {
  return crypto
    .randomBytes(10)
    .toString('base64url')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 16)
    .toUpperCase();
}

function generateCaseCode(): string {
  const rand = crypto.randomInt(1000, 9999);
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `ACC-${rand}${suffix}`;
}

function isHospitalOver90Days(verifiedOn: Date | null): boolean {
  if (!verifiedOn) return true;
  const ageDays = (Date.now() - verifiedOn.getTime()) / (1000 * 60 * 60 * 24);
  return ageDays > 90;
}

const listCasesQuerySchema = z.object({
  status: z.nativeEnum(CaseStatus).optional(),
  severity: z.nativeEnum(CaseSeverity).optional(),
  q: z.string().trim().optional(),
  includeClosed: z.enum(['true', 'false']).default('true'),
});

dispatchRouter.get('/cases', async (req, res, next) => {
  try {
    const query = listCasesQuerySchema.parse(req.query);
    const where: Prisma.CaseWhereInput = {
      ...(query.status ? { status: query.status } : {}),
      ...(query.severity ? { severity: query.severity } : {}),
      ...(query.includeClosed === 'false' && !query.status
        ? { status: { not: CaseStatus.CLOSED } }
        : {}),
      ...(query.q
        ? {
            OR: [
              { caseCode: { contains: query.q, mode: 'insensitive' } },
              { locationText: { contains: query.q, mode: 'insensitive' } },
              { city: { contains: query.q, mode: 'insensitive' } },
              { visibleCondition: { contains: query.q, mode: 'insensitive' } },
              { callerNote: { contains: query.q, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);

    const [cases, todayCases] = await Promise.all([
      prisma.case.findMany({
        where,
        include: {
          assignedDispatcher: { select: { id: true, name: true, role: true } },
          assignedAmbulance: {
            select: {
              id: true,
              name: true,
              category: true,
              availability: true,
              phoneControl: true,
              isSample: true,
            },
          },
          assignedHospital: {
            select: {
              id: true,
              name: true,
              city: true,
              traumaLevel: true,
              phoneMain: true,
              verifiedOn: true,
              isSample: true,
            },
          },
          actions: {
            orderBy: { createdAt: 'desc' },
            take: 10,
            include: { actor: { select: { id: true, name: true, role: true } } },
          },
        },
        orderBy: [{ createdAt: 'desc' }],
        take: 100,
      }),
      prisma.case.findMany({
        where: { createdAt: { gte: startOfToday } },
        include: {
          actions: {
            where: {
              actionType: { in: [CaseActionType.STATUS_CHANGE, CaseActionType.ASSIGNED_AMBULANCE] },
            },
            orderBy: { createdAt: 'asc' },
          },
        },
      }),
    ]);

    const nowMs = Date.now();
    const enrichedCases = cases.map((c) => {
      const isUnassigned = c.status === CaseStatus.NEW && !c.assignedAmbulanceId && !c.assignedHospitalId;
      const unassignedSeconds = Math.max(0, Math.floor((nowMs - c.createdAt.getTime()) / 1000));
      return {
        ...c,
        unassignedSeconds,
        isUnassignedOver60s: isUnassigned && unassignedSeconds >= 60,
        hospitalOver90Days: c.assignedHospital ? isHospitalOver90Days(c.assignedHospital.verifiedOn) : false,
      };
    });

    // Today's statistics
    let contactMinutesSum = 0;
    let contactMinutesCount = 0;
    for (const tc of todayCases) {
      const contactAct = tc.actions.find(
        (a) => a.actionType === CaseActionType.ASSIGNED_AMBULANCE || a.details.includes('AMBULANCE_CONTACTED')
      );
      if (contactAct) {
        contactMinutesSum += Math.max(0, (contactAct.createdAt.getTime() - tc.createdAt.getTime()) / 60000);
        contactMinutesCount += 1;
      }
    }

    const statsToday = {
      totalToday: todayCases.length,
      criticalCount: cases.filter((c) => c.severity === CaseSeverity.CRITICAL && c.status !== CaseStatus.CLOSED).length,
      newUnassignedCount: enrichedCases.filter((c) => c.status === CaseStatus.NEW).length,
      unassignedOver60sCount: enrichedCases.filter((c) => c.isUnassignedOver60s).length,
      activeCount: cases.filter((c) => c.status !== CaseStatus.CLOSED).length,
      closedTodayCount: todayCases.filter((c) => c.status === CaseStatus.CLOSED).length,
      avgMinutesToAmbulanceContact:
        contactMinutesCount > 0 ? Number((contactMinutesSum / contactMinutesCount).toFixed(1)) : null,
    };

    res.json({ count: enrichedCases.length, items: enrichedCases, statsToday });
  } catch (err) {
    next(err);
  }
});

dispatchRouter.get('/cases/:id', async (req, res, next) => {
  try {
    const caseRecord = await prisma.case.findUnique({
      where: { id: String(req.params.id) },
      include: {
        assignedDispatcher: { select: { id: true, name: true, role: true } },
        createdBy: { select: { id: true, name: true, role: true } },
        assignedAmbulance: true,
        assignedHospital: { include: { specialities: true } },
        actions: {
          orderBy: { createdAt: 'desc' },
          include: { actor: { select: { id: true, name: true, role: true } } },
        },
      },
    });

    if (!caseRecord) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }

    const refLat = caseRecord.lat ?? 21.2514;
    const refLng = caseRecord.lng ?? 81.6296;

    const [hospitals, ambulances] = await Promise.all([
      prisma.hospital.findMany({
        where: { deletedAt: null },
        include: { specialities: true },
      }),
      prisma.ambulanceService.findMany({
        where: { deletedAt: null },
      }),
    ]);

    const rankedHospitals = hospitals
      .map((h) => {
        const distanceKm = haversineDistanceKm(refLat, refLng, h.lat, h.lng);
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
          over90DaysOld: isHospitalOver90Days(h.verifiedOn),
          ranking,
          sourceTrust: classifySourceTrust({ sourceUrl: h.sourceUrl, isSample: h.isSample }),
        };
      })
      .sort((a, b) => b.ranking.finalRankScore - a.ranking.finalRankScore)
      .slice(0, 6);

    const rankedAmbulances = ambulances
      .map((a) => {
        const distanceKm = haversineDistanceKm(refLat, refLng, a.baseLat, a.baseLng);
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
            severity: caseRecord.severity,
            isNewborn: caseRecord.isNewborn,
            staleThresholdMinutes: env.STALE_AMBULANCE_MINUTES,
          }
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

    const nowMs = Date.now();
    const isUnassigned =
      caseRecord.status === CaseStatus.NEW &&
      !caseRecord.assignedAmbulanceId &&
      !caseRecord.assignedHospitalId;
    const unassignedSeconds = Math.max(0, Math.floor((nowMs - caseRecord.createdAt.getTime()) / 1000));

    res.json({
      caseRecord: {
        ...caseRecord,
        unassignedSeconds,
        isUnassignedOver60s: isUnassigned && unassignedSeconds >= 60,
        hospitalOver90Days: caseRecord.assignedHospital
          ? isHospitalOver90Days(caseRecord.assignedHospital.verifiedOn)
          : false,
      },
      referenceCoords: { lat: refLat, lng: refLng, fromCase: caseRecord.lat !== null && caseRecord.lng !== null },
      recommendedAmbulances: rankedAmbulances,
      recommendedHospitals: rankedHospitals,
    });
  } catch (err) {
    next(err);
  }
});

const createCaseSchema = z.object({
  locationText: z.string().trim().min(3, 'Location is required').max(300),
  city: z.string().trim().max(80).optional(),
  lat: z.number().min(-90).max(90).optional().nullable(),
  lng: z.number().min(-180).max(180).optional().nullable(),
  severity: z.nativeEnum(CaseSeverity).default(CaseSeverity.SERIOUS),
  victimCount: z.coerce.number().int().min(1).max(100).default(1),
  isNewborn: z.boolean().default(false),
  visibleCondition: z.string().trim().max(400).optional(),
  callerNote: z.string().trim().max(1000).optional(),
  callbackPhone: z.string().trim().max(30).optional(),
});

dispatchRouter.post('/cases', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = createCaseSchema.parse(req.body);
    const created = await prisma.case.create({
      data: {
        caseCode: generateCaseCode(),
        trackingCode: generateTrackingCode(),
        sourceType: CaseSourceType.DISPATCHER,
        createdById: req.user!.userId,
        assignedDispatcherId: req.user!.userId,
        locationText: data.locationText,
        city: data.city ?? null,
        lat: data.lat ?? null,
        lng: data.lng ?? null,
        severity: data.severity,
        victimCount: data.victimCount,
        isNewborn: data.isNewborn,
        visibleCondition: data.visibleCondition ?? null,
        callerNote: data.callerNote ?? null,
        callbackPhone: data.callbackPhone ?? null,
        actions: {
          create: {
            actorId: req.user!.userId,
            actionType: CaseActionType.CREATED,
            details: `Case created by ${req.user!.name} (${data.severity}, ${data.victimCount} victim(s)).`,
          },
        },
      },
      include: {
        actions: { include: { actor: { select: { id: true, name: true, role: true } } } },
      },
    });

    logger.info('Dispatcher case created', { caseId: created.id, caseCode: created.caseCode, severity: created.severity });

    const io = req.app.get('io');
    if (io) {
      io.emit('case:created', {
        id: created.id,
        caseCode: created.caseCode,
        severity: created.severity,
        status: created.status,
        locationText: created.locationText,
        createdAt: created.createdAt,
      });
    }

    res.status(201).json({ caseRecord: created });
  } catch (err) {
    next(err);
  }
});

const patchCaseSchema = z.object({
  version: z.number().int().min(1),
  locationText: z.string().trim().min(3).max(300).optional(),
  city: z.string().trim().max(80).nullable().optional(),
  lat: z.number().min(-90).max(90).nullable().optional(),
  lng: z.number().min(-180).max(180).nullable().optional(),
  severity: z.nativeEnum(CaseSeverity).optional(),
  victimCount: z.coerce.number().int().min(1).max(100).optional(),
  isNewborn: z.boolean().optional(),
  visibleCondition: z.string().trim().max(400).nullable().optional(),
  callerNote: z.string().trim().max(1500).nullable().optional(),
  callbackPhone: z.string().trim().max(30).nullable().optional(),
  status: z.nativeEnum(CaseStatus).optional(),
  assignedAmbulanceId: z.string().trim().nullable().optional(),
  assignedHospitalId: z.string().trim().nullable().optional(),
  aiSummary: z.string().trim().max(2000).nullable().optional(),
  aiSummaryApproved: z.boolean().optional(),
});

dispatchRouter.patch('/cases/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = patchCaseSchema.parse(req.body);
    const existing = await prisma.case.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }

    // Optimistic concurrency lock check — never silently overwrite simultaneous edits
    if (existing.version !== data.version) {
      res.status(409).json({
        error: 'Conflict: Another dispatcher modified this case while you were editing it. Reload the latest version before saving.',
        latestVersion: existing.version,
        latestCase: existing,
      });
      return;
    }

    const actionLogs: Array<{
      actorId: string;
      actionType: CaseActionType;
      targetType?: string;
      targetId?: string;
      details: string;
    }> = [];

    if (data.status && data.status !== existing.status) {
      actionLogs.push({
        actorId: req.user!.userId,
        actionType: CaseActionType.STATUS_CHANGE,
        details: `Status changed from ${existing.status} to ${data.status} by ${req.user!.name}.`,
      });
    }

    if (data.assignedAmbulanceId !== undefined && data.assignedAmbulanceId !== existing.assignedAmbulanceId) {
      let ambName = 'Unassigned';
      if (data.assignedAmbulanceId) {
        const amb = await prisma.ambulanceService.findUnique({ where: { id: data.assignedAmbulanceId } });
        ambName = amb ? amb.name : data.assignedAmbulanceId;
      }
      actionLogs.push({
        actorId: req.user!.userId,
        actionType: CaseActionType.ASSIGNED_AMBULANCE,
        targetType: 'AMBULANCE',
        targetId: data.assignedAmbulanceId ?? undefined,
        details: data.assignedAmbulanceId
          ? `Assigned ambulance: ${ambName} by ${req.user!.name}.`
          : `Cleared ambulance assignment by ${req.user!.name}.`,
      });
    }

    if (data.assignedHospitalId !== undefined && data.assignedHospitalId !== existing.assignedHospitalId) {
      let hosName = 'Unassigned';
      if (data.assignedHospitalId) {
        const hos = await prisma.hospital.findUnique({ where: { id: data.assignedHospitalId } });
        hosName = hos ? hos.name : data.assignedHospitalId;
      }
      actionLogs.push({
        actorId: req.user!.userId,
        actionType: CaseActionType.ASSIGNED_HOSPITAL,
        targetType: 'HOSPITAL',
        targetId: data.assignedHospitalId ?? undefined,
        details: data.assignedHospitalId
          ? `Assigned receiving hospital: ${hosName} by ${req.user!.name}.`
          : `Cleared hospital assignment by ${req.user!.name}.`,
      });
    }

    if (data.aiSummaryApproved === true && data.aiSummary) {
      actionLogs.push({
        actorId: req.user!.userId,
        actionType: CaseActionType.AI_SUMMARY,
        details: `Approved handover summary saved by ${req.user!.name}.`,
      });
    }

    const updated = await prisma.$transaction(async (tx) => {
      const nextClosedAt =
        data.status === CaseStatus.CLOSED
          ? existing.closedAt ?? new Date()
          : data.status
            ? null
            : existing.closedAt;

      const updatedResult = await tx.case.updateMany({
        where: { id: existing.id, version: data.version },
        data: {
          ...(data.locationText !== undefined ? { locationText: data.locationText } : {}),
          ...(data.city !== undefined ? { city: data.city } : {}),
          ...(data.lat !== undefined ? { lat: data.lat } : {}),
          ...(data.lng !== undefined ? { lng: data.lng } : {}),
          ...(data.severity !== undefined ? { severity: data.severity } : {}),
          ...(data.victimCount !== undefined ? { victimCount: data.victimCount } : {}),
          ...(data.isNewborn !== undefined ? { isNewborn: data.isNewborn } : {}),
          ...(data.visibleCondition !== undefined ? { visibleCondition: data.visibleCondition } : {}),
          ...(data.callerNote !== undefined ? { callerNote: data.callerNote } : {}),
          ...(data.callbackPhone !== undefined ? { callbackPhone: data.callbackPhone } : {}),
          ...(data.status !== undefined ? { status: data.status } : {}),
          ...(data.assignedAmbulanceId !== undefined ? { assignedAmbulanceId: data.assignedAmbulanceId } : {}),
          ...(data.assignedHospitalId !== undefined ? { assignedHospitalId: data.assignedHospitalId } : {}),
          ...(data.aiSummary !== undefined ? { aiSummary: data.aiSummary } : {}),
          ...(data.aiSummaryApproved !== undefined ? { aiSummaryApproved: data.aiSummaryApproved } : {}),
          assignedDispatcherId: existing.assignedDispatcherId ?? req.user!.userId,
          closedAt: nextClosedAt,
          version: { increment: 1 },
        },
      });

      if (updatedResult.count === 0) {
        return null;
      }

      if (actionLogs.length > 0) {
        await tx.caseAction.createMany({
          data: actionLogs.map((a) => ({ ...a, caseId: existing.id })),
        });
      }

      return tx.case.findUnique({
        where: { id: existing.id },
        include: {
          assignedDispatcher: { select: { id: true, name: true, role: true } },
          assignedAmbulance: true,
          assignedHospital: true,
          actions: {
            orderBy: { createdAt: 'desc' },
            include: { actor: { select: { id: true, name: true, role: true } } },
          },
        },
      });
    });

    if (!updated) {
      const latest = await prisma.case.findUnique({ where: { id: existing.id } });
      res.status(409).json({
        error: 'Conflict: Case was modified concurrently. Please reload.',
        latestVersion: latest?.version,
        latestCase: latest,
      });
      return;
    }

    const io = req.app.get('io');
    if (io) {
      io.emit('case:updated', {
        id: updated.id,
        caseCode: updated.caseCode,
        status: updated.status,
        severity: updated.severity,
        version: updated.version,
        updatedAt: updated.updatedAt,
      });
    }

    res.json({ caseRecord: updated });
  } catch (err) {
    next(err);
  }
});

const callLogSchema = z.object({
  mode: z.enum(['ATTEMPT', 'CONFIRM']),
  targetType: z.enum(['HOSPITAL', 'AMBULANCE', 'CONTACT', 'CALLER']),
  targetId: z.string().trim().max(120).optional(),
  targetName: z.string().trim().min(1).max(160),
  phone: z.string().trim().max(40).optional(),
  answered: z.boolean().optional(),
  note: z.string().trim().max(300).optional(),
});

dispatchRouter.post('/cases/:id/calls', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = callLogSchema.parse(req.body);
    const existing = await prisma.case.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }

    const actionType =
      data.mode === 'ATTEMPT' ? CaseActionType.CALL_ATTEMPT : CaseActionType.CALL_CONFIRMED;

    const details =
      data.mode === 'ATTEMPT'
        ? `Call initiated to ${data.targetName}${data.phone ? ` (${data.phone})` : ''}${data.note ? ` — ${data.note}` : ''}.`
        : `Call outcome to ${data.targetName}: ${data.answered ? 'ANSWERED' : 'NO ANSWER / BUSY'}${data.note ? ` — ${data.note}` : ''}.`;

    const action = await prisma.caseAction.create({
      data: {
        caseId: existing.id,
        actorId: req.user!.userId,
        actionType,
        targetType: data.targetType,
        targetId: data.targetId ?? null,
        answered: data.mode === 'CONFIRM' ? Boolean(data.answered) : null,
        details,
      },
      include: { actor: { select: { id: true, name: true, role: true } } },
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('case:updated', {
        id: existing.id,
        caseCode: existing.caseCode,
        actionId: action.id,
      });
    }

    res.status(201).json({ action });
  } catch (err) {
    next(err);
  }
});

const noteSchema = z.object({
  note: z.string().trim().min(2, 'Note cannot be empty').max(600),
});

dispatchRouter.post('/cases/:id/notes', async (req: AuthenticatedRequest, res, next) => {
  try {
    const data = noteSchema.parse(req.body);
    const existing = await prisma.case.findUnique({ where: { id: String(req.params.id) } });
    if (!existing) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }

    const action = await prisma.caseAction.create({
      data: {
        caseId: existing.id,
        actorId: req.user!.userId,
        actionType: CaseActionType.NOTE,
        details: data.note,
      },
      include: { actor: { select: { id: true, name: true, role: true } } },
    });

    const io = req.app.get('io');
    if (io) {
      io.emit('case:updated', { id: existing.id, caseCode: existing.caseCode, actionId: action.id });
    }

    res.status(201).json({ action });
  } catch (err) {
    next(err);
  }
});

dispatchRouter.post('/cases/:id/ai-summary', async (req: AuthenticatedRequest, res, next) => {
  try {
    const language = req.body?.language === 'hi' ? 'hi' : 'en';
    const caseRecord = await prisma.case.findUnique({
      where: { id: String(req.params.id) },
      include: {
        assignedAmbulance: { select: { name: true } },
        assignedHospital: { select: { name: true } },
        actions: { orderBy: { createdAt: 'desc' }, take: 10 },
      },
    });
    if (!caseRecord) {
      res.status(404).json({ error: 'Case not found' });
      return;
    }

    const result = await summarizeCaseForHandover({
      caseCode: caseRecord.caseCode,
      severity: caseRecord.severity,
      victimCount: caseRecord.victimCount,
      isNewborn: caseRecord.isNewborn,
      city: caseRecord.city,
      locationText: caseRecord.locationText,
      visibleCondition: caseRecord.visibleCondition,
      callerNote: caseRecord.callerNote,
      recentActions: caseRecord.actions.map((a) => ({
        actionType: a.actionType,
        details: a.details,
        createdAt: a.createdAt.toISOString(),
      })),
      assignedAmbulanceName: caseRecord.assignedAmbulance?.name ?? null,
      assignedHospitalName: caseRecord.assignedHospital?.name ?? null,
      language,
    });

    res.json({
      draftSummary: result.draftSummary,
      usedGemini: result.usedGemini,
      piiRemovedNotice: 'Personal identifiers (phone numbers, emails, IDs, names) were scrubbed before generating this draft. Dispatcher must edit or approve before saving.',
    });
  } catch (err) {
    next(err);
  }
});
