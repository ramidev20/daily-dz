import cors from 'cors';
import express, { type ErrorRequestHandler } from 'express';
import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import { ZodError } from 'zod';
import { admin } from './routes/admin.js';
import { calculator } from './routes/calculator.js';
import { prices } from './routes/prices.js';

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
// Native apps ignore CORS; this is for the Expo web build and the admin panel.
// CORS_ORIGINS=http://localhost:8081,https://admin.example.dz
app.use(cors({ origin: (process.env.CORS_ORIGINS ?? 'http://localhost:8081').split(',') }));
app.use(express.json({ limit: '100kb' }));
app.use('/v1', rateLimit({ windowMs: 60_000, limit: 120 }));

app.get('/healthz', (_req, res) => res.json({ ok: true }));
app.use('/v1', prices);
app.use('/v1', calculator);
app.use('/v1/admin', admin);
// Routines / tasks / hydration CRUD mount here too (see docs/ARCHITECTURE.md §4).

// Express 5 forwards rejected promises from async handlers here.
const onError: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) return res.status(400).json({ error: 'validation', issues: err.issues });
  console.error(err);
  res.status(500).json({ error: 'internal' });
};
app.use(onError);

const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => console.log(`dz-routine api on :${port}`));
