import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { generalApiLimiter } from './middleware/rateLimit.js';
import { errorHandler } from './middleware/errorHandler.js';
import { healthRouter } from './routes/health.js';
import { authRouter } from './routes/auth.js';
import { hospitalsRouter } from './routes/hospitals.js';
import { ambulancesRouter } from './routes/ambulances.js';
import { contactsRouter } from './routes/contacts.js';
import { medicinesRouter } from './routes/medicines.js';
import { locationRouter } from './routes/location.js';
import { reportsRouter } from './routes/reports.js';
import { publicCasesRouter } from './routes/cases.js';
import { searchRouter } from './routes/search.js';
import { dispatchRouter } from './routes/dispatch.js';
import { providerRouter } from './routes/provider.js';

export function createApp() {
  const app = express();

  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    })
  );

  app.use(
    cors({
      origin: env.CORS_ORIGIN.split(',').map((s) => s.trim()),
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser(env.COOKIE_SECRET));
  app.use('/api', generalApiLimiter);

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/hospitals', hospitalsRouter);
  app.use('/api/ambulances', ambulancesRouter);
  app.use('/api/contacts', contactsRouter);
  app.use('/api/medicines', medicinesRouter);
  app.use('/api/location', locationRouter);
  app.use('/api', reportsRouter);
  app.use('/api/cases', publicCasesRouter);
  app.use('/api/search', searchRouter);
  app.use('/api/dispatch', dispatchRouter);
  app.use('/api/provider', providerRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'API endpoint not found' });
  });

  app.use(errorHandler);
  return app;
}
