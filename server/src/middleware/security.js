import rateLimit from 'express-rate-limit';

export const generalApiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiadas solicitudes. Intenta de nuevo en unos minutos.' },
});

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados intentos de inicio de sesión. Espera 15 minutos.' },
});

export const bookingLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 25,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Has enviado varias solicitudes seguidas. Intenta nuevamente en unos minutos.' },
});

export function getClientIp(req) {
  const cfIp = req.headers['cf-connecting-ip'];
  if (typeof cfIp === 'string' && cfIp.trim()) return cfIp.trim();
  const forwarded = req.headers['x-forwarded-for'];
  if (typeof forwarded === 'string') return forwarded.split(',')[0].trim();
  return req.socket?.remoteAddress || req.ip || 'unknown';
}

export function safeErrorHandler(err, req, res, _next) {
  if (err?.code === 'LIMIT_FILE_SIZE') {
    return res
      .status(400)
      .json({ error: 'El archivo supera el tamaño máximo permitido (60 MB para videos cortos, 8 MB para imágenes).' });
  }
  if (err?.message && err.message.startsWith('UPLOAD_ERROR:')) {
    return res.status(400).json({ error: err.message.replace('UPLOAD_ERROR:', '').trim() });
  }
  console.error('[SERVER_ERROR]', err?.message || err);
  return res.status(500).json({ error: 'Error interno del servidor.' });
}
