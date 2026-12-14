import { Router } from 'express';
import { z } from 'zod';
import { EntityType } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { publicSubmissionLimiter } from '../middleware/rateLimit.js';

export const reportsRouter = Router();

const reportIssueSchema = z.object({
  entityType: z.nativeEnum(EntityType),
  entityId: z.string().min(1).max(120),
  issue: z.string().trim().min(4, 'Please describe the issue').max(200),
  details: z.string().trim().max(1000).optional(),
  websiteHoneypot: z.string().optional(),
});

reportsRouter.post('/report-issue', publicSubmissionLimiter, async (req, res, next) => {
  try {
    const body = reportIssueSchema.parse(req.body);
    if (body.websiteHoneypot && body.websiteHoneypot.trim().length > 0) {
      res.status(400).json({ error: 'Invalid submission' });
      return;
    }

    const created = await prisma.infoReport.create({
      data: {
        entityType: body.entityType,
        entityId: body.entityId,
        issue: body.issue,
        details: body.details ?? null,
      },
    });

    res.status(201).json({
      id: created.id,
      status: created.status,
      message: 'Thank you. Your correction report has been added to the verification queue.',
    });
  } catch (err) {
    next(err);
  }
});
