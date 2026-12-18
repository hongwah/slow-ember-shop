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

  const clientOrigins = (env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

  const port = Number.parseInt(env.PORT, 10);

  return {
    port: Number.isInteger(port) && port > 0 ? port : 3000,
    databaseUrl: env.DATABASE_URL.trim(),
    clientOrigins,
    jwtSecret,
    isProduction: env.NODE_ENV === 'production',
  };
}
