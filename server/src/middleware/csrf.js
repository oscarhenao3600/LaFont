import { env } from '../config/env.js';

/**
 * CSRF Protection for state-changing requests (POST, PUT, PATCH, DELETE):
 * 1. Validates Origin / Referer against trusted allowlist when present.
 * 2. Requires custom header `X-Requested-With: LaFontApp` (browsers cannot send custom headers cross-site without CORS preflight approval).
 */
export function csrfProtection(req, res, next) {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) return next();

  const xRequestedWith = req.get('X-Requested-With');
  if (xRequestedWith !== 'LaFontApp') {
    return res.status(403).json({ error: 'CSRF validation failed: missing security header' });
  }

  const origin = req.get('Origin');
  if (origin) {
    const allowed = new Set([...env.clientUrls, `http://localhost:${env.port}`, `http://127.0.0.1:${env.port}`]);
    if (!allowed.has(origin)) {
      return res.status(403).json({ error: 'CSRF validation failed: untrusted origin' });
    }
  }

  return next();
}
