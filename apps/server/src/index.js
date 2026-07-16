import fs from 'node:fs';
import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './lib/env.js';
import { notFound, errorHandler } from './middleware/error.js';
import routes from './routes/index.js';

const app = express();

// Behind a reverse proxy in production the rate limiter needs the real client IP.
app.set('trust proxy', 1);

app.use(
  helmet({
    // Uploaded images are served from this origin and rendered by the Vite app
    // on a different port, so the default same-origin policy would block them.
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  }),
);
app.use(cors({ origin: env.clientUrl, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.use(
  '/api',
  rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: 'Too many requests. Please slow down and try again shortly.' },
  }),
);

// Local image storage. Swapping this for S3 later means replacing the upload
// middleware and this static mount; nothing else reads from disk.
fs.mkdirSync(env.uploadDir, { recursive: true });
app.use('/uploads', express.static(env.uploadDir, { maxAge: '7d' }));

app.get('/api/health', (req, res) => res.json({ ok: true, env: env.nodeEnv }));
app.use('/api', routes);

app.use(notFound);
app.use(errorHandler);

app.listen(env.port, () => {
  console.log(`UC Kinniya API listening on http://localhost:${env.port}`);
  if (!env.geminiApiKey) console.warn('GEMINI_API_KEY is not set — AI triage will use the rule-based fallback.');
  if (!env.smtp.host) console.warn('SMTP_HOST is not set — emails will be logged to the console.');
});
