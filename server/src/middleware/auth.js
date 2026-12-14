import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { queryOne } from '../config/database.js';

export const AUTH_COOKIE_NAME = 'lafont_admin_token';

export function signAdminToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role,
      name: user.name,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn, algorithm: 'HS256' }
  );
}

export function setAuthCookie(res, token) {
  res.cookie(AUTH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    path: '/',
    maxAge: 8 * 60 * 60 * 1000, // 8 hours
  });
}

export function clearAuthCookie(res) {
  res.clearCookie(AUTH_COOKIE_NAME, {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: 'lax',
    path: '/',
  });
}

export function requireAdmin(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  if (!token) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  try {
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: ['HS256'] });
    if (payload.role !== 'admin') {
      return res.status(403).json({ error: 'Forbidden: Administrator role required' });
    }
    const user = queryOne('SELECT id, email, name, role FROM users WHERE id = ?', [payload.sub]);
    if (!user || user.role !== 'admin') {
      clearAuthCookie(res);
      return res.status(401).json({ error: 'Session invalid' });
    }
    req.user = user;
    return next();
  } catch {
    clearAuthCookie(res);
    return res.status(401).json({ error: 'Session expired or invalid' });
  }
}
