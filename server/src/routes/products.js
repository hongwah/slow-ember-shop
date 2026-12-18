import { Router } from 'express';
import { HttpError } from '../lib/httpError.js';
import { ROAST_GROUPS, isValidSlug } from '../lib/validation.js';

const PRODUCT_COLUMNS = `
  id, slug, name_en, name_zh, origin, process, roast_level, roast_group,
  tasting_notes, description, price_cents, weight_grams, bag_color, bag_ink
`;

// Database columns use snake_case; the JSON we send uses camelCase.
function toProduct(row) {
  return {
    id: row.id,
    slug: row.slug,
    nameEn: row.name_en,
    nameZh: row.name_zh,
    origin: row.origin,
    process: row.process,
    roastLevel: row.roast_level,
    roastGroup: row.roast_group,
    tastingNotes: row.tasting_notes,
    description: row.description,
    priceCents: row.price_cents,
    weightGrams: row.weight_grams,
    bagColor: row.bag_color,
    bagInk: row.bag_ink,
  };
}

export function createProductsRouter(pool) {
  const router = Router();

  // GET /api/products            -> all coffees on sale
  // GET /api/products?roast=dark -> only one roast group
  router.get('/', async (req, res) => {
    const roast = typeof req.query.roast === 'string' ? req.query.roast : undefined;
    if (roast && !ROAST_GROUPS.includes(roast)) {
      throw new HttpError(400, `roast must be one of: ${ROAST_GROUPS.join(', ')}.`);
    }

    // Values are always passed as parameters ($1), never pasted into the SQL text.
    // This is what protects the query from SQL injection.
    const params = [];
    let where = 'WHERE is_active = TRUE';
    if (roast) {
      params.push(roast);
      where += ` AND roast_group = $${params.length}`;
    }

    const { rows } = await pool.query(
      `SELECT ${PRODUCT_COLUMNS} FROM products ${where} ORDER BY roast_level, id`,
      params
    );
    res.json({ products: rows.map(toProduct) });
  });

  // GET /api/products/:slug -> one coffee, e.g. /api/products/morning-mist
  router.get('/:slug', async (req, res) => {
    const { slug } = req.params;
    if (!isValidSlug(slug)) {
      throw new HttpError(404, 'Product not found.');
    }

    const { rows } = await pool.query(
      `SELECT ${PRODUCT_COLUMNS} FROM products WHERE slug = $1 AND is_active = TRUE`,
      [slug]
    );
    if (rows.length === 0) {
      throw new HttpError(404, 'Product not found.');
    }
    res.json({ product: toProduct(rows[0]) });
  });

  return router;
}
