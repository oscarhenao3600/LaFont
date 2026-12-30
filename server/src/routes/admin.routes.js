import express from 'express';
import fs from 'fs';
import path from 'path';
import { z } from 'zod';
import { env } from '../config/env.js';
import { queryAll, queryOne, execute, logAudit } from '../config/database.js';
import { requireAdmin } from '../middleware/auth.js';
import { getClientIp } from '../middleware/security.js';
import {
  uploadImageMiddleware,
  uploadMediaMiddleware,
  uploadChunkMiddleware,
  verifyImageMagicBytes,
  verifyMediaFile,
  inferMediaMime,
  generateSafeMediaFilename,
  MAX_VIDEO_BYTES,
} from '../middleware/upload.js';
import {
  sanitizeText,
  sanitizeUrl,
  normalizeMediaUrl,
  slugify,
  isValidIsoDate,
  enumerateNights,
  generateReservationCode,
} from '../utils/sanitize.js';
import {
  getGoogleCalendarBlocks,
  getGoogleCalendarConfig,
  invalidateGoogleCalendarCache,
  createGoogleCalendarEvent,
  deleteGoogleCalendarEvent,
} from '../services/googleCalendar.js';
import { calculateStayPricing } from '../utils/pricing.js';
import { optimizeUploadedVideo } from '../services/videoTranscoder.js';

const router = express.Router();

// All routes in this module require valid Administrator role
router.use(requireAdmin);

async function getMergedBlockedDatesForCabin(cabinId, { forceRefresh = false } = {}) {
  const localRows = queryAll(
    'SELECT * FROM blocked_dates WHERE cabin_id = ? ORDER BY date ASC',
    [cabinId]
  );
  const gcal = await getGoogleCalendarBlocks({ forceRefresh });
  const mergedMap = new Map();

  for (const row of localRows) {
    mergedMap.set(row.date, { ...row, readonly: false });
  }

  const gcalDates = gcal.byCabin.get(cabinId);
  if (gcalDates) {
    for (const [dt, entry] of gcalDates.entries()) {
      if (!mergedMap.has(dt)) {
        mergedMap.set(dt, entry);
      }
    }
  }

  const blockedDates = [...mergedMap.values()].sort((a, b) => a.date.localeCompare(b.date));
  return {
    blockedDates,
    googleCalendar: {
      configured: gcal.configured,
      fetchedAt: gcal.fetchedAt,
      error: gcal.error,
    },
  };
}

function formatCabin(row) {
  return {
    id: row.id,
    slug: row.slug,
    name_es: row.name_es,
    name_en: row.name_en,
    subtitle_es: row.subtitle_es,
    subtitle_en: row.subtitle_en,
    description_es: row.description_es,
    description_en: row.description_en,
    price_per_night: row.price_per_night,
    premium_price_per_night: Number(row.premium_price_per_night) || 0,
    max_guests: row.max_guests,
    size_sqm: row.size_sqm,
    bed_type_es: row.bed_type_es,
    bed_type_en: row.bed_type_en,
    view_es: row.view_es,
    view_en: row.view_en,
    amenities: JSON.parse(row.amenities_json || '[]'),
    images: JSON.parse(row.images_json || '[]').map((u) =>
      typeof u === 'string' ? normalizeMediaUrl(u) : u
    ),
    featured: Boolean(row.featured),
    is_active: Boolean(row.is_active),
    sort_order: row.sort_order,
    ical_import_url: row.ical_import_url || '',
    calendar_keywords: row.calendar_keywords || '',
    updated_at: row.updated_at,
  };
}

function getColombiaDateIso(offsetDays = 0) {
  const d = new Date(Date.now() + offsetDays * 24 * 60 * 60 * 1000);
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(d);
  } catch {
    return d.toISOString().slice(0, 10);
  }
}

function getVisitStats() {
  const today = getColombiaDateIso(0);
  const weekStart = getColombiaDateIso(-6); // Last 7 days including today
  const monthStart = `${today.slice(0, 7)}-01`;

  const todayCount =
    queryOne('SELECT COUNT(*) AS count FROM page_visits WHERE visit_date = ?', [today])?.count || 0;
  const weekCount =
    queryOne('SELECT COUNT(*) AS count FROM page_visits WHERE visit_date >= ?', [weekStart])
      ?.count || 0;
  const monthCount =
    queryOne('SELECT COUNT(*) AS count FROM page_visits WHERE visit_date >= ?', [monthStart])
      ?.count || 0;
  const totalCount = queryOne('SELECT COUNT(*) AS count FROM page_visits')?.count || 0;

  const topSources = queryAll(
    `SELECT source, COUNT(*) AS count
     FROM page_visits
     GROUP BY source
     ORDER BY count DESC
     LIMIT 6`
  );

  const lastResetRow = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'visits_last_reset_at',
  ]);

  return {
    today: todayCount,
    week: weekCount,
    month: monthCount,
    total: totalCount,
    lastResetAt: lastResetRow?.value || '',
    topSources,
  };
}

/**
 * Dashboard Summary KPIs + Private Admin Visit Counter
 */
router.get('/dashboard', (_req, res) => {
  const today = new Date().toISOString().slice(0, 10);
  const cabinsCount = queryOne('SELECT COUNT(*) AS count FROM cabins WHERE is_active = 1')?.count || 0;
  const totalCabins = queryOne('SELECT COUNT(*) AS count FROM cabins')?.count || 0;
  const pendingReservations =
    queryOne("SELECT COUNT(*) AS count FROM reservations WHERE status = 'pending'")?.count || 0;
  const confirmedReservations =
    queryOne("SELECT COUNT(*) AS count FROM reservations WHERE status = 'confirmed'")?.count || 0;
  const upcomingBlockedDays =
    queryOne('SELECT COUNT(*) AS count FROM blocked_dates WHERE date >= ?', [today])?.count || 0;
  const estimatedConfirmedRevenue =
    queryOne("SELECT COALESCE(SUM(estimated_total), 0) AS total FROM reservations WHERE status = 'confirmed'")
      ?.total || 0;

  const recentReservations = queryAll(
    `SELECT r.*, c.name_es AS cabin_name_es, c.name_en AS cabin_name_en
     FROM reservations r
     LEFT JOIN cabins c ON c.id = r.cabin_id
     ORDER BY r.created_at DESC
     LIMIT 8`
  ).map((r) => ({ ...r, extras: JSON.parse(r.extras_json || '[]') }));

  return res.json({
    stats: {
      activeCabins: cabinsCount,
      totalCabins,
      pendingReservations,
      confirmedReservations,
      upcomingBlockedDays,
      estimatedConfirmedRevenue,
    },
    visits: getVisitStats(),
    recentReservations,
  });
});

/**
 * Reset Admin Visit Counter (for starting fresh campaign tracking)
 */
router.post('/visits/reset', (req, res) => {
  const nowIso = new Date().toISOString();
  execute('DELETE FROM page_visits', [], false);
  execute(
    `INSERT INTO site_settings (key, value, updated_at)
     VALUES ('visits_last_reset_at', ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
    [nowIso]
  );
  logAudit(req.user.email, 'RESET_VISITS', 'Contador de visitas reiniciado a 0', getClientIp(req));
  return res.json({ ok: true, visits: getVisitStats() });
});

/**
 * Secure Image Upload (MIME + Magic Bytes validation)
 */
router.post('/upload', uploadImageMiddleware.single('image'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No se recibió ninguna imagen.' });
  }

  const validBytes = verifyImageMagicBytes(req.file.path);
  if (!validBytes) {
    fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'El archivo no corresponde a una imagen válida (JPG, PNG o WebP).' });
  }

  const url = `/api/uploads/${req.file.filename}`;
  logAudit(req.user.email, 'UPLOAD_IMAGE', url, getClientIp(req));
  return res.status(201).json({ url, filename: req.file.filename, mediaType: 'image' });
});

/**
 * Secure Image & Short Video (Reel / Hero background) Upload
 * Automatically optimizes uploaded videos (including iPhone HEVC/.mov) to web-ready H.264 MP4.
 */
router.post('/upload-media', uploadMediaMiddleware.single('media'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No se recibió ningún archivo multimedia.' });
  }

  const check = verifyMediaFile(
    req.file.path,
    req.file.mimetype,
    req.file.size,
    req.file.originalname
  );
  if (!check.valid) {
    try {
      fs.unlinkSync(req.file.path);
    } catch {
      // ignore cleanup error
    }
    return res.status(400).json({ error: check.error });
  }

  let finalFilename = req.file.filename;
  let optimized = false;
  if (check.mediaType === 'video') {
    const result = await optimizeUploadedVideo(req.file.path, env.uploadsDir);
    finalFilename = result.filename;
    optimized = result.converted;
  }

  const url = `/api/uploads/${finalFilename}`;
  logAudit(
    req.user.email,
    check.mediaType === 'video' ? 'UPLOAD_VIDEO' : 'UPLOAD_IMAGE',
    optimized ? `${url} (H.264 web)` : url,
    getClientIp(req)
  );
  return res.status(201).json({
    url,
    filename: finalFilename,
    mediaType: check.mediaType,
    optimized,
  });
});

/**
 * Chunked Media Upload (< 1 MB per request) so reverse proxies (Nginx / Hostinger / Cloudflare)
 * with strict default client_max_body_size never fail with HTTP 413 on 5-60 MB Hero/Reel videos.
 */
function pruneStaleChunks(chunksDir) {
  try {
    const cutoff = Date.now() - 60 * 60 * 1000; // 1 hour
    for (const entry of fs.readdirSync(chunksDir)) {
      if (!entry.endsWith('.part')) continue;
      const full = path.join(chunksDir, entry);
      const stat = fs.statSync(full);
      if (stat.mtimeMs < cutoff) {
        fs.unlinkSync(full);
      }
    }
  } catch {
    // non-blocking cleanup
  }
}

router.post('/upload-media/chunk', uploadChunkMiddleware.single('chunk'), async (req, res) => {
  const uploadId = String(req.body?.uploadId || '').trim();
  const chunkIndex = Number(req.body?.chunkIndex);
  const totalChunks = Number(req.body?.totalChunks);
  const rawMimeType = String(req.body?.mimeType || '');
  const fileName = String(req.body?.fileName || '');

  if (!/^[a-f0-9]{16,64}$/.test(uploadId)) {
    return res.status(400).json({ error: 'Identificador de subida inválido.' });
  }
  if (
    !Number.isInteger(chunkIndex) ||
    !Number.isInteger(totalChunks) ||
    totalChunks < 1 ||
    totalChunks > 120 ||
    chunkIndex < 0 ||
    chunkIndex >= totalChunks
  ) {
    return res.status(400).json({ error: 'Parámetros de fragmento inválidos.' });
  }
  if (!req.file || !req.file.buffer || req.file.buffer.length === 0) {
    return res.status(400).json({ error: 'No se recibió el fragmento del archivo.' });
  }

  const effectiveMime = inferMediaMime(rawMimeType, fileName);
  if (!effectiveMime) {
    return res.status(400).json({
      error:
        'Formato no permitido. Usa imágenes (JPG, PNG, WebP) o videos cortos (MP4, WebM, MOV).',
    });
  }

  const chunksDir = path.join(env.uploadsDir, '.chunks');
  fs.mkdirSync(chunksDir, { recursive: true });
  const partPath = path.join(chunksDir, `${uploadId}.part`);

  if (chunkIndex === 0) {
    pruneStaleChunks(chunksDir);
    fs.writeFileSync(partPath, req.file.buffer);
  } else {
    if (!fs.existsSync(partPath)) {
      return res.status(400).json({ error: 'Sesión de subida no encontrada o expirada. Intenta nuevamente.' });
    }
    const currentSize = fs.statSync(partPath).size;
    if (currentSize + req.file.buffer.length > MAX_VIDEO_BYTES) {
      try {
        fs.unlinkSync(partPath);
      } catch {
        // ignore
      }
      return res.status(400).json({ error: 'El archivo supera el tamaño máximo permitido (60 MB).' });
    }
    fs.appendFileSync(partPath, req.file.buffer);
  }

  if (chunkIndex < totalChunks - 1) {
    return res.status(200).json({ ok: true, chunkIndex, totalChunks });
  }

  // Final chunk arrived: verify total size + real magic bytes before publishing
  const finalSize = fs.statSync(partPath).size;
  const check = verifyMediaFile(partPath, effectiveMime, finalSize, fileName);
  if (!check.valid) {
    try {
      fs.unlinkSync(partPath);
    } catch {
      // ignore
    }
    return res.status(400).json({ error: check.error });
  }

  const assembledFilename = generateSafeMediaFilename(check.mime || effectiveMime);
  const assembledPath = path.join(env.uploadsDir, assembledFilename);
  fs.renameSync(partPath, assembledPath);

  let finalFilename = assembledFilename;
  let optimized = false;
  if (check.mediaType === 'video') {
    const result = await optimizeUploadedVideo(assembledPath, env.uploadsDir);
    finalFilename = result.filename;
    optimized = result.converted;
  }

  const url = `/api/uploads/${finalFilename}`;
  logAudit(
    req.user.email,
    check.mediaType === 'video' ? 'UPLOAD_VIDEO' : 'UPLOAD_IMAGE',
    optimized ? `${url} (H.264 web)` : url,
    getClientIp(req)
  );

  return res.status(201).json({
    url,
    filename: finalFilename,
    mediaType: check.mediaType,
    optimized,
  });
});

/**
 * Cabins CRUD
 */
router.get('/cabins', (_req, res) => {
  const rows = queryAll('SELECT * FROM cabins ORDER BY sort_order ASC, id ASC');
  return res.json({ cabins: rows.map(formatCabin) });
});

const cabinSchema = z.object({
  name_es: z.string().min(2).max(120),
  name_en: z.string().min(2).max(120),
  subtitle_es: z.string().max(240).optional().default(''),
  subtitle_en: z.string().max(240).optional().default(''),
  description_es: z.string().max(3000).optional().default(''),
  description_en: z.string().max(3000).optional().default(''),
  price_per_night: z.number().int().min(0).max(50000000),
  premium_price_per_night: z.number().int().min(0).max(50000000).optional().default(0),
  max_guests: z.number().int().min(1).max(20),
  size_sqm: z.number().int().min(10).max(1000).optional().default(65),
  bed_type_es: z.string().max(120).optional().default('1 Cama King'),
  bed_type_en: z.string().max(120).optional().default('1 King Bed'),
  view_es: z.string().max(160).optional().default('Vista a la montaña'),
  view_en: z.string().max(160).optional().default('Mountain view'),
  amenities: z
    .array(z.object({ es: z.string().max(100), en: z.string().max(100) }))
    .max(30)
    .optional()
    .default([]),
  images: z.array(z.string().max(1000)).max(20).optional().default([]),
  featured: z.boolean().optional().default(false),
  is_active: z.boolean().optional().default(true),
  sort_order: z.number().int().min(0).max(999).optional().default(0),
  ical_import_url: z.string().max(1000).optional().default(''),
  calendar_keywords: z.string().max(500).optional().default(''),
});

router.post('/cabins', (req, res) => {
  const parsed = cabinSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Datos de cabaña inválidos.', details: parsed.error.issues });
  }
  const d = parsed.data;
  const baseSlug = slugify(d.name_es) || `cabana-${Date.now()}`;
  const existingSlug = queryOne('SELECT id FROM cabins WHERE slug = ?', [baseSlug]);
  const slug = existingSlug ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

  const cleanImages = d.images.map((u) => sanitizeUrl(u)).filter(Boolean);
  const cleanAmenities = d.amenities
    .map((a) => ({ es: sanitizeText(a.es, 100), en: sanitizeText(a.en || a.es, 100) }))
    .filter((a) => a.es);

  const result = execute(
    `INSERT INTO cabins (
      slug, name_es, name_en, subtitle_es, subtitle_en, description_es, description_en,
      price_per_night, premium_price_per_night, max_guests, size_sqm, bed_type_es, bed_type_en, view_es, view_en,
      amenities_json, images_json, featured, is_active, sort_order, ical_import_url, calendar_keywords
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      slug,
      sanitizeText(d.name_es, 120),
      sanitizeText(d.name_en, 120),
      sanitizeText(d.subtitle_es, 240),
      sanitizeText(d.subtitle_en, 240),
      sanitizeText(d.description_es, 3000),
      sanitizeText(d.description_en, 3000),
      d.price_per_night,
      d.premium_price_per_night || 0,
      d.max_guests,
      d.size_sqm,
      sanitizeText(d.bed_type_es, 120),
      sanitizeText(d.bed_type_en, 120),
      sanitizeText(d.view_es, 160),
      sanitizeText(d.view_en, 160),
      JSON.stringify(cleanAmenities),
      JSON.stringify(cleanImages),
      d.featured ? 1 : 0,
      d.is_active ? 1 : 0,
      d.sort_order,
      sanitizeUrl(d.ical_import_url),
      sanitizeText(d.calendar_keywords, 500),
    ]
  );

  const created = queryOne('SELECT * FROM cabins WHERE id = ?', [result.lastInsertRowid]);
  logAudit(req.user.email, 'CREATE_CABIN', `${created.name_es} (#${created.id})`, getClientIp(req));
  return res.status(201).json({ cabin: formatCabin(created) });
});

router.put('/cabins/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = queryOne('SELECT * FROM cabins WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Cabaña no encontrada.' });

  const parsed = cabinSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Datos de cabaña inválidos.', details: parsed.error.issues });
  }
  const d = parsed.data;
  const cleanImages = d.images.map((u) => sanitizeUrl(u)).filter(Boolean);
  const cleanAmenities = d.amenities
    .map((a) => ({ es: sanitizeText(a.es, 100), en: sanitizeText(a.en || a.es, 100) }))
    .filter((a) => a.es);

  execute(
    `UPDATE cabins SET
      name_es = ?, name_en = ?, subtitle_es = ?, subtitle_en = ?,
      description_es = ?, description_en = ?, price_per_night = ?, premium_price_per_night = ?,
      max_guests = ?, size_sqm = ?, bed_type_es = ?, bed_type_en = ?,
      view_es = ?, view_en = ?, amenities_json = ?, images_json = ?,
      featured = ?, is_active = ?, sort_order = ?, ical_import_url = ?, calendar_keywords = ?,
      updated_at = datetime('now')
     WHERE id = ?`,
    [
      sanitizeText(d.name_es, 120),
      sanitizeText(d.name_en, 120),
      sanitizeText(d.subtitle_es, 240),
      sanitizeText(d.subtitle_en, 240),
      sanitizeText(d.description_es, 3000),
      sanitizeText(d.description_en, 3000),
      d.price_per_night,
      d.premium_price_per_night || 0,
      d.max_guests,
      d.size_sqm,
      sanitizeText(d.bed_type_es, 120),
      sanitizeText(d.bed_type_en, 120),
      sanitizeText(d.view_es, 160),
      sanitizeText(d.view_en, 160),
      JSON.stringify(cleanAmenities),
      JSON.stringify(cleanImages),
      d.featured ? 1 : 0,
      d.is_active ? 1 : 0,
      d.sort_order,
      sanitizeUrl(d.ical_import_url),
      sanitizeText(d.calendar_keywords, 500),
      id,
    ]
  );

  const updated = queryOne('SELECT * FROM cabins WHERE id = ?', [id]);
  logAudit(req.user.email, 'UPDATE_CABIN', `${updated.name_es} (#${id})`, getClientIp(req));
  return res.json({ cabin: formatCabin(updated) });
});

router.delete('/cabins/:id', (req, res) => {
  const id = Number(req.params.id);
  const existing = queryOne('SELECT * FROM cabins WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Cabaña no encontrada.' });

  execute('DELETE FROM cabins WHERE id = ?', [id]);
  logAudit(req.user.email, 'DELETE_CABIN', `${existing.name_es} (#${id})`, getClientIp(req));
  return res.json({ ok: true });
});

/**
 * Availability & Manual Blocked Dates per Cabin (merged with live Google Calendar)
 */
router.get('/cabins/:id/blocked-dates', async (req, res) => {
  const cabinId = Number(req.params.id);
  const forceRefresh = req.query.refresh === '1';
  const result = await getMergedBlockedDatesForCabin(cabinId, { forceRefresh });
  return res.json(result);
});

router.post('/cabins/:id/blocked-dates', async (req, res) => {
  const cabinId = Number(req.params.id);
  const cabin = queryOne('SELECT id, name_es FROM cabins WHERE id = ?', [cabinId]);
  if (!cabin) return res.status(404).json({ error: 'Cabaña no encontrada.' });

  const { dates, startDate, endDate, reason = 'Bloqueo manual', source = 'manual' } = req.body || {};
  let dateList = [];

  if (Array.isArray(dates) && dates.length > 0) {
    dateList = dates.filter(isValidIsoDate);
  } else if (isValidIsoDate(startDate) && isValidIsoDate(endDate)) {
    if (endDate === startDate) {
      dateList = [startDate];
    } else if (endDate > startDate) {
      // Include endDate for range blocking in admin calendar
      const d = new Date(`${endDate}T00:00:00Z`);
      d.setUTCDate(d.getUTCDate() + 1);
      dateList = enumerateNights(startDate, d.toISOString().slice(0, 10));
    }
  }

  if (dateList.length === 0) {
    return res.status(400).json({ error: 'Debes seleccionar al menos una fecha válida.' });
  }

  const cleanReason = sanitizeText(reason, 200);
  const cleanSource = ['manual', 'booking_com', 'reservation'].includes(source) ? source : 'manual';

  for (const dt of dateList) {
    execute(
      `INSERT INTO blocked_dates (cabin_id, date, source, reason)
       VALUES (?, ?, ?, ?)
       ON CONFLICT(cabin_id, date) DO UPDATE SET source = excluded.source, reason = excluded.reason`,
      [cabinId, dt, cleanSource, cleanReason],
      false
    );
  }
  execute('SELECT 1', [], true); // persist once

  logAudit(
    req.user.email,
    'BLOCK_DATES',
    `${cabin.name_es}: ${dateList.length} fecha(s) bloqueada(s) (${cleanReason})`,
    getClientIp(req)
  );

  const result = await getMergedBlockedDatesForCabin(cabinId);
  return res.json(result);
});

router.delete('/cabins/:id/blocked-dates', async (req, res) => {
  const cabinId = Number(req.params.id);
  const { dates } = req.body || {};
  if (!Array.isArray(dates) || dates.length === 0) {
    return res.status(400).json({ error: 'Indica las fechas a desbloquear.' });
  }

  const validDates = dates.filter(isValidIsoDate);
  for (const dt of validDates) {
    execute('DELETE FROM blocked_dates WHERE cabin_id = ? AND date = ?', [cabinId, dt], false);
  }
  execute('SELECT 1', [], true);

  logAudit(req.user.email, 'UNBLOCK_DATES', `Cabin #${cabinId}: ${validDates.join(', ')}`, getClientIp(req));
  const result = await getMergedBlockedDatesForCabin(cabinId);
  return res.json(result);
});

/**
 * Reservations Management (WhatsApp requests + Manual creation)
 */
router.get('/reservations', (req, res) => {
  const { status } = req.query;
  const validStatuses = ['pending', 'confirmed', 'cancelled'];
  const rows =
    status && validStatuses.includes(status)
      ? queryAll(
          `SELECT r.*, c.name_es AS cabin_name_es, c.name_en AS cabin_name_en
           FROM reservations r
           LEFT JOIN cabins c ON c.id = r.cabin_id
           WHERE r.status = ?
           ORDER BY r.created_at DESC`,
          [status]
        )
      : queryAll(
          `SELECT r.*, c.name_es AS cabin_name_es, c.name_en AS cabin_name_en
           FROM reservations r
           LEFT JOIN cabins c ON c.id = r.cabin_id
           ORDER BY r.created_at DESC`
        );

  return res.json({
    reservations: rows.map((r) => ({ ...r, extras: JSON.parse(r.extras_json || '[]') })),
  });
});

router.patch('/reservations/:id', async (req, res) => {
  const id = Number(req.params.id);
  const reservation = queryOne('SELECT * FROM reservations WHERE id = ?', [id]);
  if (!reservation) return res.status(404).json({ error: 'Reserva no encontrada.' });

  const { status, admin_notes } = req.body || {};
  const nextStatus = ['pending', 'confirmed', 'cancelled'].includes(status)
    ? status
    : reservation.status;
  const nextNotes =
    typeof admin_notes === 'string' ? sanitizeText(admin_notes, 500) : reservation.admin_notes;

  let nextGoogleEventId = reservation.google_event_id || '';

  // When confirming a reservation, automatically block those cabin dates and sync to Google Calendar!
  if (nextStatus === 'confirmed' && reservation.status !== 'confirmed') {
    const nights = enumerateNights(reservation.check_in, reservation.check_out);
    const conflicts = queryAll(
      'SELECT date FROM blocked_dates WHERE cabin_id = ? AND date >= ? AND date < ? AND (reservation_id IS NULL OR reservation_id != ?)',
      [reservation.cabin_id, reservation.check_in, reservation.check_out, reservation.id]
    );
    if (conflicts.length > 0) {
      return res.status(409).json({
        error: `No se puede confirmar porque las fechas ${conflicts.map((c) => c.date).join(', ')} ya están bloqueadas.`,
      });
    }
    for (const dt of nights) {
      execute(
        `INSERT OR REPLACE INTO blocked_dates (cabin_id, date, source, reason, reservation_id)
         VALUES (?, ?, 'reservation', ?, ?)`,
        [reservation.cabin_id, dt, `Reserva ${reservation.code} - ${reservation.guest_name}`, reservation.id],
        false
      );
    }

    if (!nextGoogleEventId) {
      const cabin = queryOne('SELECT id, name_es FROM cabins WHERE id = ?', [reservation.cabin_id]);
      if (cabin) {
        const createdEventId = await createGoogleCalendarEvent({
          cabin,
          reservation: { ...reservation, admin_notes: nextNotes },
        });
        if (createdEventId) nextGoogleEventId = createdEventId;
      }
    }
  }

  // When cancelling or reverting to pending, release dates tied to this reservation and remove Google Calendar event
  if (nextStatus !== 'confirmed' && reservation.status === 'confirmed') {
    execute('DELETE FROM blocked_dates WHERE reservation_id = ?', [reservation.id], false);
    if (nextGoogleEventId) {
      await deleteGoogleCalendarEvent(nextGoogleEventId);
      nextGoogleEventId = '';
    }
  }

  execute(
    'UPDATE reservations SET status = ?, admin_notes = ?, google_event_id = ?, updated_at = datetime("now") WHERE id = ?',
    [nextStatus, nextNotes, nextGoogleEventId, id]
  );

  logAudit(
    req.user.email,
    'UPDATE_RESERVATION',
    `${reservation.code}: ${reservation.status} -> ${nextStatus}`,
    getClientIp(req)
  );

  const updated = queryOne(
    `SELECT r.*, c.name_es AS cabin_name_es, c.name_en AS cabin_name_en
     FROM reservations r LEFT JOIN cabins c ON c.id = r.cabin_id WHERE r.id = ?`,
    [id]
  );
  return res.json({
    reservation: { ...updated, extras: JSON.parse(updated.extras_json || '[]') },
  });
});

router.post('/reservations/manual', async (req, res) => {
  const { cabinId, guestName, guestEmail = '', guestPhone = '', checkIn, checkOut, guestsCount = 2, adminNotes = '' } =
    req.body || {};
  const cabin = queryOne('SELECT * FROM cabins WHERE id = ?', [Number(cabinId)]);
  if (!cabin) return res.status(404).json({ error: 'Cabaña no encontrada.' });
  if (!isValidIsoDate(checkIn) || !isValidIsoDate(checkOut) || checkOut <= checkIn) {
    return res.status(400).json({ error: 'Rango de fechas inválido.' });
  }

  const nights = enumerateNights(checkIn, checkOut);
  const conflicts = queryAll(
    'SELECT date FROM blocked_dates WHERE cabin_id = ? AND date >= ? AND date < ?',
    [cabin.id, checkIn, checkOut]
  );
  if (conflicts.length > 0) {
    return res.status(409).json({
      error: `Fechas en conflicto: ${conflicts.map((c) => c.date).join(', ')}`,
    });
  }

  const code = generateReservationCode();
  const cleanName = sanitizeText(guestName || 'Reserva directa', 120);
  const cleanEmail = sanitizeText(guestEmail, 150);
  const cleanPhone = sanitizeText(guestPhone, 40);
  const cleanNotes = sanitizeText(adminNotes, 400);
  const total = calculateStayPricing(
    checkIn,
    checkOut,
    cabin.price_per_night,
    cabin.premium_price_per_night
  ).accommodationTotal;

  const googleEventId =
    (await createGoogleCalendarEvent({
      cabin,
      reservation: {
        code,
        guest_name: cleanName,
        guest_email: cleanEmail,
        guest_phone: cleanPhone,
        check_in: checkIn,
        check_out: checkOut,
        guests_count: Math.max(1, Number(guestsCount) || 2),
        admin_notes: cleanNotes,
      },
    })) || '';

  const ins = execute(
    `INSERT INTO reservations (
      code, cabin_id, guest_name, guest_email, guest_phone,
      check_in, check_out, nights, guests_count, extras_json,
      estimated_total, special_requests, language, status, admin_notes, google_event_id
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, '[]', ?, '', 'es', 'confirmed', ?, ?)`,
    [
      code,
      cabin.id,
      cleanName,
      cleanEmail,
      cleanPhone,
      checkIn,
      checkOut,
      nights.length,
      Math.max(1, Number(guestsCount) || 2),
      total,
      cleanNotes,
      googleEventId,
    ],
    false
  );

  for (const dt of nights) {
    execute(
      `INSERT OR REPLACE INTO blocked_dates (cabin_id, date, source, reason, reservation_id)
       VALUES (?, ?, 'reservation', ?, ?)`,
      [cabin.id, dt, `Reserva ${code} - ${cleanName}`, ins.lastInsertRowid],
      false
    );
  }
  execute('SELECT 1', [], true);

  logAudit(req.user.email, 'CREATE_MANUAL_RESERVATION', `${code} (${cabin.name_es})`, getClientIp(req));
  return res.status(201).json({ ok: true, code, googleEventId });
});

router.delete('/reservations/:id', async (req, res) => {
  const id = Number(req.params.id);
  const existing = queryOne('SELECT code, google_event_id FROM reservations WHERE id = ?', [id]);
  if (!existing) return res.status(404).json({ error: 'Reserva no encontrada.' });
  if (existing.google_event_id) {
    await deleteGoogleCalendarEvent(existing.google_event_id);
  }
  execute('DELETE FROM blocked_dates WHERE reservation_id = ?', [id], false);
  execute('DELETE FROM reservations WHERE id = ?', [id]);
  logAudit(req.user.email, 'DELETE_RESERVATION', existing.code, getClientIp(req));
  return res.json({ ok: true });
});

/**
 * CMS Sections Editor
 */
function deepNormalizeCmsUrls(val) {
  if (Array.isArray(val)) return val.map(deepNormalizeCmsUrls);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if ((k.endsWith('_url') || k === 'url') && typeof v === 'string') {
        out[k] = normalizeMediaUrl(v);
      } else if (k === 'images' && Array.isArray(v)) {
        out[k] = v.map((item) =>
          typeof item === 'string' ? normalizeMediaUrl(item) : deepNormalizeCmsUrls(item)
        );
      } else {
        out[k] = deepNormalizeCmsUrls(v);
      }
    }
    return out;
  }
  return val;
}

router.get('/sections', (_req, res) => {
  const rows = queryAll('SELECT section_key, content_json, updated_at FROM cms_sections');
  const sections = {};
  for (const r of rows) {
    sections[r.section_key] = deepNormalizeCmsUrls(JSON.parse(r.content_json || '{}'));
  }
  return res.json({ sections });
});

const ALLOWED_SECTIONS = new Set([
  'hero',
  'philosophy',
  'cabins',
  'gastronomy',
  'experiences',
  'gallery',
  'reviews',
  'policies',
]);

function deepSanitizeCms(val) {
  if (typeof val === 'string') return sanitizeText(val, 8000);
  if (typeof val === 'number' || typeof val === 'boolean') return val;
  if (Array.isArray(val)) return val.slice(0, 60).map(deepSanitizeCms);
  if (val && typeof val === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(val)) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      if (k.endsWith('_url') || k === 'url') {
        out[k] = sanitizeUrl(v);
      } else if (k === 'images' && Array.isArray(v)) {
        out[k] = v
          .slice(0, 40)
          .map((item) => (typeof item === 'string' ? sanitizeUrl(item) : deepSanitizeCms(item)))
          .filter((item) => (typeof item === 'string' ? Boolean(item) : Boolean(item && item.url)));
      } else {
        out[k] = deepSanitizeCms(v);
      }
    }
    return out;
  }
  return '';
}

router.put('/sections/:key', (req, res) => {
  const { key } = req.params;
  if (!ALLOWED_SECTIONS.has(key)) {
    return res.status(400).json({ error: 'Sección CMS no permitida.' });
  }
  const cleanPayload = deepSanitizeCms(req.body);
  execute(
    `INSERT INTO cms_sections (section_key, content_json, updated_at)
     VALUES (?, ?, datetime('now'))
     ON CONFLICT(section_key) DO UPDATE SET content_json = excluded.content_json, updated_at = datetime('now')`,
    [key, JSON.stringify(cleanPayload)]
  );
  logAudit(req.user.email, 'UPDATE_CMS_SECTION', key, getClientIp(req));
  return res.json({ section: cleanPayload });
});

/**
 * Site Settings (WhatsApp Number, Greeting, Contact Info, Booking iCal future config)
 */
const SOCIAL_URL_KEYS = new Set([
  'instagram_url',
  'facebook_url',
  'tiktok_url',
  'youtube_url',
  'tripadvisor_url',
  'booking_url',
]);

function normalizeSocialUrl(key, rawValue) {
  const val = String(rawValue || '').trim();
  if (!val) return '';

  // Support @handle shortcuts for convenience in Admin
  if (val.startsWith('@')) {
    const handle = val.slice(1).replace(/[^\w.-]/g, '');
    if (!handle) return '';
    if (key === 'instagram_url') return `https://www.instagram.com/${handle}`;
    if (key === 'tiktok_url') return `https://www.tiktok.com/@${handle}`;
    if (key === 'youtube_url') return `https://www.youtube.com/@${handle}`;
    if (key === 'facebook_url') return `https://www.facebook.com/${handle}`;
  }

  const withProtocol = /^https?:\/\//i.test(val) ? val : `https://${val}`;
  return sanitizeUrl(withProtocol);
}

const ALLOWED_SETTINGS = new Set([
  'brand_name',
  'tagline_es',
  'tagline_en',
  'whatsapp_number',
  'whatsapp_greeting_es',
  'whatsapp_greeting_en',
  'contact_email',
  'contact_phone',
  'address_es',
  'address_en',
  'instagram_url',
  'facebook_url',
  'tiktok_url',
  'youtube_url',
  'tripadvisor_url',
  'booking_url',
  'check_in_time',
  'check_out_time',
  'currency',
  'usd_exchange_rate',
  'booking_score',
  'google_score',
  'booking_reviews_count',
  'google_reviews_count',
  'map_lat',
  'map_lng',
  'ical_auto_sync_enabled',
  'google_calendar_id',
  'google_calendar_unmatched_behavior',
  'google_calendar_write_enabled',
]);

router.get('/settings', (_req, res) => {
  const rows = queryAll('SELECT key, value FROM site_settings');
  const settings = {};
  for (const r of rows) settings[r.key] = r.value;
  return res.json({ settings });
});

router.put('/settings', (req, res) => {
  const updates = req.body || {};
  const updatedKeys = [];
  for (const [key, value] of Object.entries(updates)) {
    if (!ALLOWED_SETTINGS.has(key)) continue;
    let cleanValue = sanitizeText(String(value ?? ''), 600);
    if (key === 'whatsapp_number') {
      cleanValue = cleanValue.replace(/[^\d]/g, '').slice(0, 20);
    } else if (SOCIAL_URL_KEYS.has(key)) {
      cleanValue = normalizeSocialUrl(key, cleanValue);
    }
    execute(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES (?, ?, datetime('now'))
       ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`,
      [key, cleanValue],
      false
    );
    updatedKeys.push(key);
  }
  execute('SELECT 1', [], true);
  if (
    updatedKeys.includes('google_calendar_id') ||
    updatedKeys.includes('google_calendar_unmatched_behavior') ||
    updatedKeys.includes('google_calendar_write_enabled')
  ) {
    invalidateGoogleCalendarCache();
  }
  logAudit(req.user.email, 'UPDATE_SETTINGS', updatedKeys.join(', '), getClientIp(req));

  const rows = queryAll('SELECT key, value FROM site_settings');
  const settings = {};
  for (const r of rows) settings[r.key] = r.value;
  return res.json({ settings });
});

/**
 * Google Calendar API Status & Live Manual Sync / Diagnostics
 */
router.get('/google-calendar/status', async (_req, res) => {
  const config = getGoogleCalendarConfig();
  const data = await getGoogleCalendarBlocks({ forceRefresh: false });
  return res.json({
    config,
    fetchedAt: data.fetchedAt,
    error: data.error,
    events: data.eventsSummary.slice(0, 50),
  });
});

router.post('/google-calendar/sync', async (req, res) => {
  const config = getGoogleCalendarConfig();
  if (!config.configured) {
    return res.status(400).json({
      error: !config.hasCredentials
        ? 'Faltan las credenciales de Cuenta de Servicio (GOOGLE_SERVICE_ACCOUNT_JSON) en las variables de entorno del servidor.'
        : 'Falta configurar el ID del calendario de Google (GOOGLE_CALENDAR_ID).',
      config,
    });
  }

  const data = await getGoogleCalendarBlocks({ forceRefresh: true });
  logAudit(
    req.user.email,
    'GOOGLE_CALENDAR_SYNC',
    data.error ? `Error: ${data.error}` : `${data.eventsSummary.length} evento(s) sincronizado(s)`,
    getClientIp(req)
  );

  return res.json({
    ok: !data.error,
    config,
    fetchedAt: data.fetchedAt,
    error: data.error,
    events: data.eventsSummary.slice(0, 50),
  });
});

/**
 * Security Audit Log
 */
router.get('/audit-logs', (_req, res) => {
  const logs = queryAll('SELECT * FROM audit_logs ORDER BY id DESC LIMIT 50');
  return res.json({ logs });
});

export default router;
