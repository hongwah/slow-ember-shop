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

  app.use(notFound);
  app.use(errorHandler);

  return app;
}
