import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { env } from './config/env.js';
import { initDatabase } from './config/database.js';
import { csrfProtection, isTrustedOrigin } from './middleware/csrf.js';
import { generalApiLimiter, safeErrorHandler } from './middleware/security.js';
import authRoutes from './routes/auth.routes.js';
import publicRoutes from './routes/public.routes.js';
import adminRoutes from './routes/admin.routes.js';
import icalRoutes from './routes/ical.routes.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function bootstrap() {
  await initDatabase();

  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', env.trustProxy);

  // Strict Security Headers (CSP, HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy)
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          scriptSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
          fontSrc: ["'self'", 'https://fonts.gstatic.com', 'data:'],
          imgSrc: ["'self'", 'data:', 'blob:', 'https:', ...(!env.isProd ? ['http:'] : [])],
          mediaSrc: ["'self'", 'data:', 'blob:', 'https:', ...(!env.isProd ? ['http:'] : [])],
          frameSrc: ["'self'", 'https://www.openstreetmap.org', 'https://maps.google.com', 'https://www.google.com'],
          connectSrc: ["'self'", ...env.clientUrls],
          objectSrc: ["'none'"],
          baseUri: ["'self'"],
          frameAncestors: ["'self'"],
        },
      },
      referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    })
  );

  // Strict CORS Policy (allows configured CLIENT_URL origins + true same-origin requests)
  app.use(
    cors((req, callback) => {
      const origin = req.get('Origin');
      if (isTrustedOrigin(origin, req)) {
        return callback(null, {
          origin: true,
          credentials: true,
          methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
          allowedHeaders: ['Content-Type', 'X-Requested-With'],
        });
      }
      return callback(new Error('Origin not allowed by CORS'));
    })
  );

  app.use(cookieParser());
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: false, limit: '1mb' }));

  // Static uploaded images & short videos served on BOTH /uploads and /api/uploads
  // (/api/uploads guarantees reverse proxies that only forward /api/* to Node always serve uploaded media,
  //  with byte-range streaming support and cross-browser MIME compatibility)
  const uploadsStaticMiddleware = express.static(env.uploadsDir, {
    dotfiles: 'deny',
    index: false,
    acceptRanges: true,
    fallthrough: true,
    setHeaders: (res, filePath) => {
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.setHeader('Accept-Ranges', 'bytes');
      res.setHeader('Cache-Control', 'public, max-age=604800');
      const lower = filePath.toLowerCase();
      if (lower.endsWith('.mp4') || lower.endsWith('.m4v') || lower.endsWith('.mov')) {
        res.setHeader('Content-Type', 'video/mp4');
      } else if (lower.endsWith('.webm')) {
        res.setHeader('Content-Type', 'video/webm');
      }
    },
  });

  app.use(['/uploads', '/api/uploads'], uploadsStaticMiddleware, (_req, res) => {
    res.status(404).json({ error: 'Archivo multimedia no encontrado.' });
  });

  // Healthcheck
  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'La Font Ecolodge API', timestamp: new Date().toISOString() });
  });

  // Apply Rate Limiting + CSRF Protection across API routes
  app.use('/api', generalApiLimiter);
  app.use('/api', csrfProtection);

  app.use('/api/auth', authRoutes);
  app.use('/api/public', publicRoutes);
  app.use('/api/admin', adminRoutes);
  app.use('/api/ical', icalRoutes);

  // Serve built React frontend in production if client/dist exists
  const clientDistDir = path.resolve(__dirname, '../../client/dist');
  if (fs.existsSync(clientDistDir)) {
    app.use(express.static(clientDistDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/uploads/')) return next();
      res.sendFile(path.join(clientDistDir, 'index.html'));
    });
  }

  app.use(safeErrorHandler);

  app.listen(env.port, () => {
    console.log(`🌿 La Font Ecolodge Secure API running on http://localhost:${env.port}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
