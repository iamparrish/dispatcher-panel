import { Router } from 'express';
import { z } from 'zod';
import { MedicineCategory } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { aiEndpointLimiter } from '../middleware/rateLimit.js';
import { answerMedicineEntryQuestion } from '../services/geminiService.js';
import { classifySourceTrust } from '../utils/sourceTrust.js';

export const medicinesRouter = Router();

const listQuerySchema = z.object({
  category: z.nativeEnum(MedicineCategory).optional(),
  query: z.string().trim().optional(),
});

medicinesRouter.get('/', async (req, res, next) => {
  try {
    const q = listQuerySchema.parse(req.query);
    const items = await prisma.medicine.findMany({
      where: {
        deletedAt: null,
        ...(q.category ? { category: q.category } : {}),
        ...(q.query
          ? {
              OR: [
                { name: { contains: q.query, mode: 'insensitive' } },
                { genericName: { contains: q.query, mode: 'insensitive' } },
                { purpose: { contains: q.query, mode: 'insensitive' } },
                { cautions: { contains: q.query, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    res.json({
      count: items.length,
      disclaimer:
        'Educational reference only — NOT medical advice or dosing instruction. In a serious injury, call 112 first.',
      items: items.map((m) => ({
        ...m,
        sourceTrust: classifySourceTrust({ sourceUrl: m.sourceUrl, isSample: false }),
      })),
    });
  } catch (err) {
    next(err);
  }
});

const askSchema = z.object({
  medicineId: z.string().min(1),
  question: z.string().trim().min(2, 'Please type a question').max(250),
  language: z.enum(['en', 'hi']).default('en'),
});

medicinesRouter.post('/ask', aiEndpointLimiter, async (req, res, next) => {
  try {
    const body = askSchema.parse(req.body);
    const entry = await prisma.medicine.findFirst({
      where: { id: body.medicineId, deletedAt: null },
    });

    if (!entry) {
      res.status(404).json({ error: 'Medicine or supply entry not found' });
      return;
    }

    const result = await answerMedicineEntryQuestion({
      entry: {
        name: entry.name,
        genericName: entry.genericName,
        category: entry.category,
        purpose: entry.purpose,
        whenUsed: entry.whenUsed,
        prescriptionNeeded: entry.prescriptionNeeded,
        cautions: entry.cautions,
        whoShouldAvoid: entry.whoShouldAvoid,
        whereToBuy: entry.whereToBuy,
        reviewStatus: entry.reviewStatus,
        source: entry.source,
      },
      question: body.question,
      language: body.language,
    });

    res.json({
      medicineId: entry.id,
      medicineName: entry.name,
      reviewStatus: entry.reviewStatus,
      ...result,
    });
  } catch (err) {
    next(err);
  }
});
