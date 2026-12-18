import { randomBytes } from 'node:crypto';
import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { HttpError } from '../lib/httpError.js';
import { validateLoginInput } from '../lib/validation.js';

const TOKEN_LIFETIME = '2h';

// When the email does not exist we still run bcrypt against this throwaway hash,
// so the response takes about as long either way. Otherwise an attacker could
// measure response times to find out which emails have admin accounts.
const DUMMY_HASH = bcrypt.hashSync(randomBytes(16).toString('hex'), 12);

export function createAuthRouter({ pool, jwtSecret, loginLimiter }) {
  const router = Router();

  // POST /api/auth/login  Body: { email, password }
  router.post('/login', loginLimiter, async (req, res) => {
    const { value, errors } = validateLoginInput(req.body);
    if (errors) {
      throw new HttpError(400, 'Please enter your email and password.', errors);
    }

    const { rows } = await pool.query(
      'SELECT id, email, password_hash FROM admins WHERE email = $1',
      [value.email]
    );
    const admin = rows[0];

    const passwordMatches = await bcrypt.compare(value.password, admin ? admin.password_hash : DUMMY_HASH);
    if (!admin || !passwordMatches) {
      // The same message for a wrong email or a wrong password,
      // so the response does not reveal which one was wrong.
      throw new HttpError(401, 'Invalid email or password.');
    }

    const token = jwt.sign({ email: admin.email }, jwtSecret, {
      subject: String(admin.id),
      expiresIn: TOKEN_LIFETIME,
      algorithm: 'HS256',
    });

    res.json({ token, admin: { email: admin.email } });
  });

  return router;
}
