import { loadConfig } from './src/config.js';
import { createPool } from './src/db.js';
import { createApp } from './src/app.js';
import { startOrderCleanup } from './src/orderCleanup.js';

let config;
try {
  config = loadConfig();
} catch (error) {
  console.error(`Cannot start the server: ${error.message}`);
  process.exit(1);
}

const pool = createPool(config.databaseUrl);
const app = createApp({ pool, config });

const server = app.listen(config.port, () => {
  console.log(`Slow Ember API running at http://localhost:${config.port}`);
});

const stopOrderCleanup = startOrderCleanup({ pool, days: config.orderRetentionDays });

// Close open connections cleanly when the process is stopped (Ctrl + C, or the host restarting the app).
async function shutdown() {
  stopOrderCleanup();
  server.close();
  await pool.end();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
