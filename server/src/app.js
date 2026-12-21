import { existsSync } from 'node:fs';
import path from 'node:path';
import express from 'express';
import cors from 'cors';
import { createProductsRouter } from './routes/products.js';
import { createOrdersRouter } from './routes/orders.js';
import { createAuthRouter } from './routes/auth.js';
import { createAdminRouter } from './routes/admin.js';
import { createRequireAdmin } from './middleware/requireAdmin.js';
import { createRateLimiter } from './middleware/rateLimit.js';
import { securityHeaders, noStore } from './middleware/security.js';
import { notFound, errorHandler } from './middleware/errors.js';

const FIFTEEN_MINUTES = 15 * 60 * 1000;

export function createApp({ pool, config }) {
  const app = express();

  app.disable('x-powered-by');
  // Hosts like Render put a proxy in front of the app. This tells Express to
  // read the visitor's real IP from that proxy, which the rate limiter needs.
  if (config.isProduction) {
    app.set('trust proxy', 1);
  }

  app.use(securityHeaders);

  // CORS: only the front-end addresses listed in CLIENT_ORIGIN may call this API from a browser.
  app.use(
    cors({
      origin(origin, callback) {
        // Requests without an Origin header (curl, server-to-server) are allowed.
        callback(null, !origin || config.clientOrigins.includes(origin));
      },
      methods: ['GET', 'POST', 'PATCH'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Read JSON request bodies, and refuse anything unusually large.
  app.use(express.json({ limit: '20kb' }));

  const loginLimiter = createRateLimiter({
    windowMs: FIFTEEN_MINUTES,
    max: 5,
    message: 'Too many login attempts. Please wait 15 minutes and try again.',
  });
  const orderLimiter = createRateLimiter({
    windowMs: FIFTEEN_MINUTES,
    max: 20,
    message: 'Too many orders from this network. Please try again later.',
  });
  const requireAdmin = createRequireAdmin(config.jwtSecret);

  app.get('/api/health', async (req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  });

  app.use('/api/products', createProductsRouter(pool));
  app.use('/api/orders', orderLimiter, createOrdersRouter(pool));
  app.use('/api/auth', noStore, createAuthRouter({ pool, jwtSecret: config.jwtSecret, loginLimiter }));
  app.use('/api/admin', noStore, requireAdmin, createAdminRouter(pool));

  // When the React app has been built (client/dist), this server hands it out too,
  // so the whole shop lives at one address. This is how the live demo runs.
  const indexFile = path.join(config.clientDistDir, 'index.html');
  if (existsSync(indexFile)) {
    // Vite puts a content hash in every file name under /assets, so browsers can keep them for a year.
    app.use('/assets', express.static(path.join(config.clientDistDir, 'assets'), { immutable: true, maxAge: '1y' }));
    app.use(express.static(config.clientDistDir, { index: false }));
    // Any other page address (/cart, /admin, ...) gets index.html, and React Router shows the right page.
    app.use((req, res, next) => {
      const isApi = req.path === '/api' || req.path.startsWith('/api/');
      if (req.method !== 'GET' || isApi || path.extname(req.path)) {
        return next();
      }
      res.set('Cache-Control', 'no-cache');
      res.sendFile(indexFile);
    });
  }

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
