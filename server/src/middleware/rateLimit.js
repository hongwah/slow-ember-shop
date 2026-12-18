// A small in-memory rate limiter: each IP address may make `max` requests
// per `windowMs` milliseconds. Used to slow down password guessing and spam.
// Note: the counts reset when the server restarts, and are not shared
// between several server instances. That is enough for this project.
export function createRateLimiter({ windowMs, max, message }) {
  const hits = new Map();

  function removeExpired(now) {
    for (const [key, entry] of hits) {
      if (entry.resetAt <= now) {
        hits.delete(key);
      }
    }
  }

  return function rateLimit(req, res, next) {
    const now = Date.now();
    if (hits.size > 1000) {
      removeExpired(now);
    }

    const key = req.ip ?? 'unknown';
    let entry = hits.get(key);
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs };
      hits.set(key, entry);
    }

    entry.count += 1;
    if (entry.count > max) {
      res.set('Retry-After', String(Math.ceil((entry.resetAt - now) / 1000)));
      res.status(429).json({ error: message });
      return;
    }

    next();
  };
}
