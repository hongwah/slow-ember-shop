import jwt from 'jsonwebtoken';
import { HttpError } from '../lib/httpError.js';

// Lets a request through only if it carries a valid admin token:
//   Authorization: Bearer <token>
export function createRequireAdmin(jwtSecret) {
  return function requireAdmin(req, res, next) {
    const [scheme, token] = (req.get('Authorization') ?? '').split(' ');
    if (scheme !== 'Bearer' || !token) {
      throw new HttpError(401, 'Please log in first.');
    }

    let payload;
    try {
      // Only accept the algorithm we sign with, so a forged token cannot switch it.
      payload = jwt.verify(token, jwtSecret, { algorithms: ['HS256'] });
    } catch {
      throw new HttpError(401, 'Your session has expired. Please log in again.');
    }

    req.admin = { id: Number(payload.sub), email: payload.email };
    next();
  };
}
