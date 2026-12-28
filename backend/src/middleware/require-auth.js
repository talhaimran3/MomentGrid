import jwt from 'jsonwebtoken';
import { readCookie } from '../utils/cookies.js';

const COOKIE_NAME = 'mg_session';

export function requireAuth(req, res, next) {
  const secret = process.env.JWT_SECRET;
  const allowedEmail = process.env.GOOGLE_ALLOWED_EMAIL?.trim().toLowerCase();

  if (!secret || secret.length < 32 || !allowedEmail) {
    return res.status(503).json({ error: 'Application authentication is not configured.' });
  }

  const token = readCookie(req, COOKIE_NAME);
  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }

  try {
    const session = jwt.verify(token, secret, {
      issuer: 'momentgrid',
      audience: 'momentgrid-app'
    });

    if (
      session.sub !== 'owner' ||
      typeof session.email !== 'string' ||
      session.email.toLowerCase() !== allowedEmail
    ) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    req.user = { email: session.email };
    next();
  } catch {
    return res.status(401).json({ error: 'Authentication required.' });
  }
}
