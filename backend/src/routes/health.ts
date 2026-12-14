import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

export const healthRouter = Router();

healthRouter.get('/', async (_req, res, next) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const [hospitals, ambulances, contacts, medicines, cases] = await Promise.all([
      prisma.hospital.count({ where: { deletedAt: null } }),
      prisma.ambulanceService.count({ where: { deletedAt: null } }),
      prisma.emergencyContact.count({ where: { deletedAt: null } }),
      prisma.medicine.count({ where: { deletedAt: null } }),
      prisma.case.count(),
    ]);

    res.json({
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
      counts: {
        hospitals,
        ambulances,
        contacts,
        medicines,
        cases,
      },
    });
  } catch (err) {
    next(err);
  }
});
