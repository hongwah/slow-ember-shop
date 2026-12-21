import { fileURLToPath } from 'node:url';

const REQUIRED = ['DATABASE_URL', 'JWT_SECRET'];
const MIN_SECRET_LENGTH = 32;

// Reads settings from environment variables and stops early with a clear
// message if something important is missing or unsafe.
export function loadConfig(env = process.env) {
  const missing = REQUIRED.filter((key) => !env[key] || !env[key].trim());
  if (missing.length > 0) {
    throw new Error(
      `missing ${missing.join(', ')}. Copy .env.example to .env and fill in the values.`
    );
  }

  const jwtSecret = env.JWT_SECRET.trim();
  if (jwtSecret.length < MIN_SECRET_LENGTH) {
    throw new Error(`JWT_SECRET must be at least ${MIN_SECRET_LENGTH} characters long.`);
  }

  // On Render, RENDER_EXTERNAL_URL is the app's own public address (https://....onrender.com).
  const clientOrigins = (env.CLIENT_ORIGIN || env.RENDER_EXTERNAL_URL || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

  const port = Number.parseInt(env.PORT, 10);

  // Demo orders older than this many days are deleted automatically. Empty or 0 turns it off.
  const retentionDays = Number.parseInt(env.ORDER_RETENTION_DAYS, 10);

  return {
    port: Number.isInteger(port) && port > 0 ? port : 3000,
    databaseUrl: env.DATABASE_URL.trim(),
    clientOrigins,
    jwtSecret,
    isProduction: env.NODE_ENV === 'production',
    orderRetentionDays: Number.isInteger(retentionDays) && retentionDays > 0 ? retentionDays : 0,
    // Where the built React app is. If it exists, the server also serves the website.
    clientDistDir: env.CLIENT_DIST_DIR || fileURLToPath(new URL('../../client/dist', import.meta.url)),
  };
}
