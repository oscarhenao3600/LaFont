import express from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { queryOne, execute, logAudit } from '../config/database.js';
import { requireAdmin, signAdminToken, setAuthCookie, clearAuthCookie } from '../middleware/auth.js';
import { loginLimiter, getClientIp } from '../middleware/security.js';

const router = express.Router();

const loginSchema = z.object({
  email: z.string().email().max(120),
  password: z.string().min(6).max(128),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(6).max(128),
  newPassword: z
    .string()
    .min(10, 'La nueva contraseña debe tener al menos 10 caracteres.')
    .max(128)
    .regex(/[A-Z]/, 'Debe incluir al menos una letra mayúscula.')
    .regex(/[a-z]/, 'Debe incluir al menos una letra minúscula.')
    .regex(/[0-9]/, 'Debe incluir al menos un número.'),
});

router.post('/login', loginLimiter, async (req, res) => {
  const parsed = loginSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Credenciales inválidas.' });
  }

  const email = parsed.data.email.trim().toLowerCase();
  const { password } = parsed.data;
  const ip = getClientIp(req);

  const user = queryOne('SELECT * FROM users WHERE email = ?', [email]);
  if (!user) {
    logAudit(email, 'LOGIN_FAILED', 'Unknown email', ip);
    return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
  }

  // Account lockout check
  if (user.locked_until && new Date(user.locked_until) > new Date()) {
    return res.status(423).json({
      error: 'Cuenta temporalmente bloqueada por seguridad tras varios intentos fallidos. Intenta en 15 minutos.',
    });
  }

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) {
    const attempts = (user.failed_attempts || 0) + 1;
    const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
    execute(
      'UPDATE users SET failed_attempts = ?, locked_until = ?, updated_at = datetime("now") WHERE id = ?',
      [attempts >= 5 ? 0 : attempts, lockedUntil, user.id]
    );
    logAudit(email, 'LOGIN_FAILED', `Wrong password (attempt ${attempts})`, ip);
    return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
  }

  execute(
    'UPDATE users SET failed_attempts = 0, locked_until = NULL, updated_at = datetime("now") WHERE id = ?',
    [user.id]
  );

  const token = signAdminToken(user);
  setAuthCookie(res, token);
  logAudit(user.email, 'LOGIN_SUCCESS', 'Admin authenticated', ip);

  return res.json({
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    },
  });
});

router.post('/logout', (req, res) => {
  clearAuthCookie(res);
  return res.json({ ok: true });
});

router.get('/me', requireAdmin, (req, res) => {
  return res.json({ user: req.user });
});

router.post('/change-password', requireAdmin, async (req, res) => {
  const parsed = changePasswordSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Datos inválidos.' });
  }

  const { currentPassword, newPassword } = parsed.data;
  const user = queryOne('SELECT * FROM users WHERE id = ?', [req.user.id]);
  const valid = await bcrypt.compare(currentPassword, user.password_hash);
  if (!valid) {
    return res.status(400).json({ error: 'La contraseña actual es incorrecta.' });
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  execute('UPDATE users SET password_hash = ?, updated_at = datetime("now") WHERE id = ?', [
    newHash,
    user.id,
  ]);
  logAudit(user.email, 'PASSWORD_CHANGED', 'Admin updated password', getClientIp(req));

  return res.json({ ok: true, message: 'Contraseña actualizada con éxito.' });
});

export default router;
