import { Router } from 'express';
import { z } from 'zod';
import { ContactCategory } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { classifySourceTrust } from '../utils/sourceTrust.js';

export const contactsRouter = Router();

const listQuerySchema = z.object({
  category: z.nativeEnum(ContactCategory).optional(),
  area: z.string().trim().optional(),
  q: z.string().trim().optional(),
  includeSample: z.enum(['true', 'false']).default('true'),
});

contactsRouter.get('/', async (req, res, next) => {
  try {
    const query = listQuerySchema.parse(req.query);
    const items = await prisma.emergencyContact.findMany({
      where: {
        deletedAt: null,
        ...(query.includeSample === 'false' ? { isSample: false } : {}),
        ...(query.category ? { category: query.category } : {}),
        ...(query.area
          ? {
              OR: [
                { areaCovered: { contains: query.area, mode: 'insensitive' } },
                { city: { contains: query.area, mode: 'insensitive' } },
              ],
            }
          : {}),
        ...(query.q
          ? {
              OR: [
                { organisation: { contains: query.q, mode: 'insensitive' } },
                { phonePrimary: { contains: query.q, mode: 'insensitive' } },
                { areaCovered: { contains: query.q, mode: 'insensitive' } },
                { note: { contains: query.q, mode: 'insensitive' } },
              ],
            }
          : {}),
      },
      orderBy: [{ priority: 'asc' }, { organisation: 'asc' }],
    });

    res.json({
      count: items.length,
      items: items.map((c) => ({
        ...c,
        sourceTrust: classifySourceTrust({ sourceUrl: c.sourceUrl, isSample: c.isSample }),
      })),
    });
  } catch (err) {
    next(err);
  }
});
