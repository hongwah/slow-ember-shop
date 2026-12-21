const SIX_HOURS = 6 * 60 * 60 * 1000;

// The live demo is public, so test orders (names, phone numbers, addresses) should not pile up.
// This deletes orders older than `days` when the server starts and every six hours after that.
// Their order items are deleted with them (ON DELETE CASCADE in schema.sql).
export function startOrderCleanup({ pool, days, intervalMs = SIX_HOURS, logger = console }) {
  if (!days) {
    return () => {};
  }

  async function deleteOldOrders() {
    try {
      const result = await pool.query(
        'DELETE FROM orders WHERE created_at < now() - make_interval(days => $1::int)',
        [days]
      );
      if (result.rowCount > 0) {
        logger.log(`Deleted ${result.rowCount} demo order(s) older than ${days} days.`);
      }
    } catch (error) {
      logger.error(`Order cleanup failed: ${error.message}`);
    }
  }

  deleteOldOrders();
  const timer = setInterval(deleteOldOrders, intervalMs);
  timer.unref(); // never keeps the process alive on its own

  return () => clearInterval(timer);
}
