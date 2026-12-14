import { Router } from 'express';
import crypto from 'node:crypto';
import { z } from 'zod';
import { CaseActionType, CaseSeverity, CaseSourceType } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { publicSubmissionLimiter } from '../middleware/rateLimit.js';
import { logger } from '../lib/logger.js';

export const publicCasesRouter = Router();

const demoHelpSchema = z.object({
  locationText: z.string().trim().min(3, 'Location is required').max(300),
  city: z.string().trim().max(80).optional(),
  lat: z.number().min(-90).max(90).optional(),
  lng: z.number().min(-180).max(180).optional(),
  victimCount: z.coerce.number().int().min(1).max(50).default(1),
  visibleCondition: z.string().trim().min(3, 'Please describe visible condition').max(400),
  severity: z.nativeEnum(CaseSeverity).default(CaseSeverity.SERIOUS),
  callbackPhone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s]{7,16}$/, 'Enter a valid callback phone number'),
  humanCheckAnswer: z.coerce.number().int(),
  humanCheckExpected: z.coerce.number().int(),
  honeypot: z.string().optional(),
});

function generateTrackingCode(): string {
  // Hard-to-guess 16-char uppercase alphanumeric token (80+ bits entropy)
  return crypto.randomBytes(10).toString('base64url').replace(/[^A-Za-z0-9]/g, '').slice(0, 16).toUpperCase();
}

function generateCaseCode(): string {
  const rand = crypto.randomInt(1000, 9999);
  const suffix = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `ACC-${rand}${suffix}`;
}

publicCasesRouter.post('/demo-request', publicSubmissionLimiter, async (req, res, next) => {
  try {
    const data = demoHelpSchema.parse(req.body);

    // Spam & automated submission protection
    if (data.honeypot && data.honeypot.trim().length > 0) {
      res.status(400).json({ error: 'Submission rejected.' });
      return;
    }
    if (data.humanCheckAnswer !== data.humanCheckExpected) {
      res.status(400).json({ error: 'Verification math answer was incorrect. Please try again.' });
      return;
    }

    const trackingCode = generateTrackingCode();
    const caseCode = generateCaseCode();

    const created = await prisma.case.create({
      data: {
        caseCode,
        trackingCode,
        sourceType: CaseSourceType.PUBLIC_DEMO,
        locationText: data.locationText,
        city: data.city ?? null,
        lat: data.lat ?? null,
        lng: data.lng ?? null,
        victimCount: data.victimCount,
        visibleCondition: data.visibleCondition,
        severity: data.severity,
        callbackPhone: data.callbackPhone,
        callerNote: `Public Demo Request: ${data.visibleCondition} (${data.victimCount} victim(s))`,
        actions: {
          create: {
            actionType: CaseActionType.CREATED,
            details: 'Submitted via public Demo Request Help form (Prototype only — does not dispatch real ambulance).',
          },
        },
      },
    });

    // Log without personal identifiers
    logger.info('Public demo request created', {
      caseId: created.id,
      caseCode: created.caseCode,
      severity: created.severity,
    });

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

    res.status(201).json({
      trackingCode: created.trackingCode,
      caseCode: created.caseCode,
      status: created.status,
      createdAt: created.createdAt,
      warning:
        'PROTOTYPE NOTICE: This demo request was logged to the prototype dispatcher queue ONLY. It does NOT dispatch a real ambulance. You MUST call 112 immediately.',
    });
  } catch (err) {
    next(err);
  }
});

/**
 * Public tracking endpoint: reveals ONLY the request status and non-PII timestamps.
 * Never exposes callbackPhone, callerNote, locationText, or victim details.
 */
publicCasesRouter.get('/track/:code', async (req, res, next) => {
  try {
    const code = req.params.code.trim().toUpperCase();
    if (code.length < 8) {
      res.status(400).json({ error: 'Invalid tracking code format.' });
      return;
    }

    const found = await prisma.case.findUnique({
      where: { trackingCode: code },
      select: {
        status: true,
        severity: true,
        createdAt: true,
        updatedAt: true,
        closedAt: true,
      },
    });

    if (!found) {
      res.status(404).json({ error: 'No request found for this tracking code.' });
      return;
    }

    res.json({
      status: found.status,
      severity: found.severity,
      createdAt: found.createdAt,
      updatedAt: found.updatedAt,
      closedAt: found.closedAt,
      privacyNotice: 'For your privacy, only request status and timestamps are displayed publicly.',
    });
  } catch (err) {
    next(err);
  }
});
