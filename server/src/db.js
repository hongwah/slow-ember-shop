import pg from 'pg';

const { Pool } = pg;

// A pool keeps a few database connections open and reuses them,
// instead of opening a new connection for every request.
export function createPool(databaseUrl) {
  const pool = new Pool({ connectionString: databaseUrl, max: 10 });

  pool.on('error', (error) => {
    console.error('Unexpected database error:', error.message);
  });

  return pool;
}
