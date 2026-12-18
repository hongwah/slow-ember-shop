import { Router } from 'express';
import { HttpError } from '../lib/httpError.js';
import { formatOrderNumber } from '../lib/format.js';
import { validateOrderInput } from '../lib/validation.js';

export function createOrdersRouter(pool) {
  const router = Router();

  // POST /api/orders
  // Body: { customer: { name, email, phone, address }, items: [{ productId, quantity }] }
  //
  // There is deliberately no public "GET /api/orders/:id": order ids are simple numbers,
  // so anyone could guess them and read other customers' names and addresses.
  // Only a logged-in admin can list orders (see admin.js).
  router.post('/', async (req, res) => {
    const { value, errors } = validateOrderInput(req.body);
    if (errors) {
      throw new HttpError(400, 'Please check your order details.', errors);
    }

    const { customer, items } = value;
    const productIds = items.map((item) => item.productId);

    // A transaction: either the order and all its items are saved, or nothing is.
    const client = await pool.connect();
    try {
      await client.query('BEGIN');

      // Prices always come from the database, never from the browser,
      // so nobody can change the price by editing the request.
      const { rows: products } = await client.query(
        'SELECT id, name_en, price_cents FROM products WHERE id = ANY($1::int[]) AND is_active = TRUE',
        [productIds]
      );
      if (products.length !== productIds.length) {
        throw new HttpError(400, 'Some items in your cart are no longer available. Please review your cart.');
      }

      const productsById = new Map(products.map((product) => [product.id, product]));
      const lines = items.map((item) => {
        const product = productsById.get(item.productId);
        return {
          productId: product.id,
          name: product.name_en,
          quantity: item.quantity,
          unitPriceCents: product.price_cents,
          lineTotalCents: product.price_cents * item.quantity,
        };
      });
      const totalCents = lines.reduce((sum, line) => sum + line.lineTotalCents, 0);

      const { rows: [order] } = await client.query(
        `INSERT INTO orders (customer_name, customer_email, customer_phone, shipping_address, total_cents)
         VALUES ($1, $2, $3, $4, $5)
         RETURNING id, status, created_at`,
        [customer.name, customer.email, customer.phone, customer.address, totalCents]
      );

      for (const line of lines) {
        // The product name is copied into the order, so old orders still show
        // what was bought even if the product is renamed later.
        await client.query(
          `INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price_cents)
           VALUES ($1, $2, $3, $4, $5)`,
          [order.id, line.productId, line.name, line.quantity, line.unitPriceCents]
        );
      }

      await client.query('COMMIT');

      res.status(201).json({
        order: {
          id: order.id,
          number: formatOrderNumber(order.id),
          status: order.status,
          totalCents,
          createdAt: order.created_at,
          items: lines,
        },
      });
    } catch (error) {
      await client.query('ROLLBACK').catch(() => {});
      throw error;
    } finally {
      client.release();
    }
  });

  return router;
}
