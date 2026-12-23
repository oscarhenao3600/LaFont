import { env } from '../config/env.js';

/**
 * Validates whether an HTTP Origin header belongs to our configured allowlist
 * OR is a legitimate same-origin request matching the current Host / X-Forwarded-Host.
 */
export function isTrustedOrigin(origin, req) {
  if (!origin) return true;
  const normalized = String(origin).trim().replace(/\/+$/, '');
  if (!normalized) return true;

  const allowed = new Set([
    ...env.clientUrls,
    `http://localhost:${env.port}`,
    `http://127.0.0.1:${env.port}`,
  ]);
  if (allowed.has(normalized)) return true;

  // Allow true same-origin requests (e.g. https://lafontecolodge.com -> https://lafontecolodge.com/api/...)
  if (req) {
    try {
      const originUrl = new URL(normalized);
      const rawHost = String(req.get('x-forwarded-host') || req.get('host') || '')
        .split(',')[0]
        .trim()
        .toLowerCase();
      if (rawHost && originUrl.host.toLowerCase() === rawHost) {
        return true;
      }
    } catch {
      return false;
    }
  }

  return false;
}

/**
 * CSRF Protection for state-changing requests (POST, PUT, PATCH, DELETE):
 * 1. Validates Origin / Referer against trusted allowlist or same-origin host when present.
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
  if (origin && !isTrustedOrigin(origin, req)) {
    return res.status(403).json({ error: 'CSRF validation failed: untrusted origin' });
  }

  return next();
}
