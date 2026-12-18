// A few HTTP headers that make the API safer to use from browsers.
export function securityHeaders(req, res, next) {
  // Stop browsers from guessing a different content type than the one we send.
  res.set('X-Content-Type-Options', 'nosniff');
  // This API is never meant to be shown inside a frame.
  res.set('X-Frame-Options', 'DENY');
  res.set('Referrer-Policy', 'no-referrer');
  next();
}

// Admin and login responses contain personal data or tokens: never cache them.
export function noStore(req, res, next) {
  res.set('Cache-Control', 'no-store');
  next();
}
