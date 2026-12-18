// Creates the tables, adds the products, and creates the admin account.
// Run with: npm run db:setup   (safe to run again; it updates instead of duplicating)
import { readFile } from 'node:fs/promises';
import bcrypt from 'bcryptjs';
import pg from 'pg';
import { products } from './products.js';

const MIN_PASSWORD_LENGTH = 12;
const MAX_PASSWORD_LENGTH = 72;

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;

if (!DATABASE_URL) {
  console.error('DATABASE_URL is missing. Copy .env.example to .env and fill it in.');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: DATABASE_URL });

try {
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await pool.query(schema);
  console.log('Tables are ready.');

  for (const product of products) {
    await pool.query(
      `INSERT INTO products
         (slug, name_en, name_zh, origin, process, roast_level, roast_group,
          tasting_notes, description, price_cents, weight_grams, bag_color, bag_ink)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
       ON CONFLICT (slug) DO UPDATE SET
         name_en = EXCLUDED.name_en,
         name_zh = EXCLUDED.name_zh,
         origin = EXCLUDED.origin,
         process = EXCLUDED.process,
         roast_level = EXCLUDED.roast_level,
         roast_group = EXCLUDED.roast_group,
         tasting_notes = EXCLUDED.tasting_notes,
         description = EXCLUDED.description,
         price_cents = EXCLUDED.price_cents,
         weight_grams = EXCLUDED.weight_grams,
         bag_color = EXCLUDED.bag_color,
         bag_ink = EXCLUDED.bag_ink`,
      [
        product.slug,
        product.nameEn,
        product.nameZh,
        product.origin,
        product.process,
        product.roastLevel,
        product.roastGroup,
        product.tastingNotes,
        product.description,
        product.priceCents,
        product.weightGrams,
        product.bagColor,
        product.bagInk,
      ]
    );
  }
  console.log(`Products are ready (${products.length}).`);

  if (ADMIN_EMAIL && ADMIN_PASSWORD) {
    if (ADMIN_PASSWORD.length < MIN_PASSWORD_LENGTH || ADMIN_PASSWORD.length > MAX_PASSWORD_LENGTH) {
      throw new Error(
        `ADMIN_PASSWORD must be ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_LENGTH} characters long.`
      );
    }

    // Only the bcrypt hash is stored. The real password never goes into the database.
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    await pool.query(
      `INSERT INTO admins (email, password_hash) VALUES ($1, $2)
       ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
      [ADMIN_EMAIL.trim().toLowerCase(), passwordHash]
    );
    console.log(`Admin account is ready: ${ADMIN_EMAIL.trim().toLowerCase()}`);
  } else {
    console.warn('ADMIN_EMAIL or ADMIN_PASSWORD is not set, so no admin account was created.');
  }

  console.log('Database setup finished.');
} catch (error) {
  console.error(`Database setup failed: ${error.message}`);
  process.exitCode = 1;
} finally {
  await pool.end();
}
