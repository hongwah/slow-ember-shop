import { Router } from 'express';
import { HttpError } from '../lib/httpError.js';
import { formatOrderNumber } from '../lib/format.js';
import { ORDER_STATUSES, parsePositiveInt, validateStatusInput } from '../lib/validation.js';

const MAX_ORDERS_LISTED = 200;

function toOrder(row) {
  return {
    id: row.id,
    number: formatOrderNumber(row.id),
    customer: {
      name: row.customer_name,
      email: row.customer_email,
      phone: row.customer_phone,
      address: row.shipping_address,
    },
    status: row.status,
    totalCents: row.total_cents,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items: row.items,
  };
}

// Every route in this file sits behind requireAdmin (see app.js).
export function createAdminRouter(pool) {
  const router = Router();

  // GET /api/admin/summary -> counts for the dashboard
  router.get('/summary', async (req, res) => {
    const { rows: [row] } = await pool.query(`
      SELECT
        COUNT(*)::int AS total_orders,
        COUNT(*) FILTER (WHERE status = 'pending')::int AS pending_orders,
        COALESCE(SUM(total_cents) FILTER (WHERE status <> 'cancelled'), 0)::int AS revenue_cents
      FROM orders
    `);

    res.json({
      summary: {
        totalOrders: row.total_orders,
        pendingOrders: row.pending_orders,
        revenueCents: row.revenue_cents,
      },
    });
  });

  // GET /api/admin/orders                -> newest orders first
  // GET /api/admin/orders?status=pending -> only one status
  router.get('/orders', async (req, res) => {
    const status = typeof req.query.status === 'string' ? req.query.status : undefined;
    if (status && !ORDER_STATUSES.includes(status)) {
      throw new HttpError(400, `status must be one of: ${ORDER_STATUSES.join(', ')}.`);
    }

    const params = [];
    let where = '';
    if (status) {
      params.push(status);
      where = `WHERE o.status = $${params.length}`;
    }
    params.push(MAX_ORDERS_LISTED);

    // json_agg collects each order's items into one JSON array,
    // so one query returns the orders and their items together.
    const { rows } = await pool.query(
      `SELECT
         o.id, o.customer_name, o.customer_email, o.customer_phone, o.shipping_address,
         o.status, o.total_cents, o.created_at, o.updated_at,
         COALESCE(
           json_agg(
             json_build_object(
               'productId', oi.product_id,
               'name', oi.product_name,
               'quantity', oi.quantity,
               'unitPriceCents', oi.unit_price_cents
             ) ORDER BY oi.id
           ) FILTER (WHERE oi.id IS NOT NULL),
           '[]'
         ) AS items
       FROM orders o
       LEFT JOIN order_items oi ON oi.order_id = o.id
       ${where}
       GROUP BY o.id
       ORDER BY o.created_at DESC
       LIMIT $${params.length}`,
      params
    );

    res.json({ orders: rows.map(toOrder) });
  });

  // PATCH /api/admin/orders/:id/status  Body: { status }
  router.patch('/orders/:id/status', async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (id === null) {
      throw new HttpError(404, 'Order not found.');
    }

    const { value, errors } = validateStatusInput(req.body);
    if (errors) {
      throw new HttpError(400, errors.status, errors);
    }

    const { rows } = await pool.query(
      `UPDATE orders SET status = $1, updated_at = now()
       WHERE id = $2
       RETURNING id, status, updated_at`,
      [value.status, id]
    );
    if (rows.length === 0) {
      throw new HttpError(404, 'Order not found.');
    }

    const [order] = rows;
    res.json({
      order: { id: order.id, number: formatOrderNumber(order.id), status: order.status, updatedAt: order.updated_at },
    });
  });

  return router;
}
