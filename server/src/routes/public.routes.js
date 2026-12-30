import express from 'express';
import crypto from 'crypto';
import { z } from 'zod';
import { queryAll, queryOne, execute } from '../config/database.js';
import { bookingLimiter, getClientIp } from '../middleware/security.js';
import {
  sanitizeText,
  normalizeMediaUrl,
  isValidIsoDate,
  enumerateNights,
  generateReservationCode,
} from '../utils/sanitize.js';
import { getGoogleCalendarBlocks } from '../services/googleCalendar.js';
import { calculateStayPricing } from '../utils/pricing.js';

const router = express.Router();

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
  };
}

/**
 * Bootstrap endpoint: returns all public settings, CMS sections, and active cabins
 */
router.get('/bootstrap', (_req, res) => {
  const settingsRows = queryAll('SELECT key, value FROM site_settings');
  const settings = {};
  for (const r of settingsRows) settings[r.key] = r.value;

  const sectionRows = queryAll('SELECT section_key, content_json FROM cms_sections');
  const sections = {};
  for (const s of sectionRows) {
    try {
      sections[s.section_key] = deepNormalizeCmsUrls(JSON.parse(s.content_json));
    } catch {
      sections[s.section_key] = {};
    }
  }

  const cabins = queryAll(
    'SELECT * FROM cabins WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
  ).map(formatCabin);

  return res.json({ settings, sections, cabins });
});

/**
 * List active cabins, optionally filtered by check_in, check_out, and guests
 */
router.get('/cabins', async (req, res) => {
  const { check_in, check_out, guests } = req.query;
  let cabins = queryAll(
    'SELECT * FROM cabins WHERE is_active = 1 ORDER BY sort_order ASC, id ASC'
  ).map(formatCabin);

  if (guests && !Number.isNaN(Number(guests))) {
    const minGuests = Math.max(1, Math.min(20, Number(guests)));
    cabins = cabins.filter((c) => c.max_guests >= minGuests);
  }

  if (check_in && check_out && isValidIsoDate(check_in) && isValidIsoDate(check_out) && check_out > check_in) {
    const nights = enumerateNights(check_in, check_out);
    if (nights.length > 0) {
      const blockedRows = queryAll(
        `SELECT DISTINCT cabin_id FROM blocked_dates WHERE date >= ? AND date < ?`,
        [check_in, check_out]
      );
      const unavailableIds = new Set(blockedRows.map((b) => b.cabin_id));

      const gcal = await getGoogleCalendarBlocks();
      if (gcal.configured) {
        for (const cabin of cabins) {
          const gcalDates = gcal.byCabin.get(cabin.id);
          if (gcalDates && nights.some((dt) => gcalDates.has(dt))) {
            unavailableIds.add(cabin.id);
          }
        }
      }

      cabins = cabins.map((c) => ({
        ...c,
        isAvailableForDates: !unavailableIds.has(c.id),
      }));
    }
  }

  return res.json({ cabins });
});

/**
 * Single cabin details by slug or numeric ID
 */
router.get('/cabins/:slugOrId', (req, res) => {
  const param = req.params.slugOrId;
  const row = /^\d+$/.test(param)
    ? queryOne('SELECT * FROM cabins WHERE id = ? AND is_active = 1', [Number(param)])
    : queryOne('SELECT * FROM cabins WHERE slug = ? AND is_active = 1', [param]);

  if (!row) {
    return res.status(404).json({ error: 'Cabaña no encontrada.' });
  }
  return res.json({ cabin: formatCabin(row) });
});

/**
 * Blocked / unavailable dates for a cabin (for the interactive calendar)
 */
router.get('/cabins/:id/availability', async (req, res) => {
  const cabinId = Number(req.params.id);
  if (!Number.isInteger(cabinId) || cabinId <= 0) {
    return res.status(400).json({ error: 'ID de cabaña inválido.' });
  }

  const today = new Date().toISOString().slice(0, 10);
  const rows = queryAll(
    'SELECT date, source FROM blocked_dates WHERE cabin_id = ? AND date >= ? ORDER BY date ASC',
    [cabinId, today]
  );

  const dateSet = new Set(rows.map((r) => r.date));
  const gcal = await getGoogleCalendarBlocks();
  if (gcal.configured) {
    const gcalDates = gcal.byCabin.get(cabinId);
    if (gcalDates) {
      for (const dt of gcalDates.keys()) {
        if (dt >= today) dateSet.add(dt);
      }
    }
  }

  return res.json({
    cabinId,
    blockedDates: [...dateSet].sort(),
    googleCalendarSynced: Boolean(gcal.configured && !gcal.error),
  });
});

const reservationSchema = z.object({
  cabinId: z.number().int().positive(),
  checkIn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  checkOut: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  guestsCount: z.number().int().min(1).max(12),
  guestName: z.string().min(2).max(120),
  guestEmail: z.string().email().max(150),
  guestPhone: z.string().min(6).max(40),
  extras: z.array(z.string().max(60)).max(10).optional().default([]),
  specialRequests: z.string().max(600).optional().default(''),
  language: z.enum(['es', 'en']).optional().default('es'),
});

/**
 * Create a pending reservation request before redirecting the guest to La Font's WhatsApp
 */
router.post('/reservations', bookingLimiter, async (req, res) => {
  const parsed = reservationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: 'Por favor verifica todos los campos del formulario de reserva.',
      details: parsed.error.issues.map((i) => i.message),
    });
  }

  const data = parsed.data;
  if (!isValidIsoDate(data.checkIn) || !isValidIsoDate(data.checkOut)) {
    return res.status(400).json({ error: 'Fechas inválidas.' });
  }

  const today = new Date().toISOString().slice(0, 10);
  if (data.checkIn < today) {
    return res.status(400).json({ error: 'La fecha de llegada no puede ser en el pasado.' });
  }
  if (data.checkOut <= data.checkIn) {
    return res.status(400).json({ error: 'La fecha de salida debe ser posterior a la llegada.' });
  }

  const nightsList = enumerateNights(data.checkIn, data.checkOut);
  if (nightsList.length < 1 || nightsList.length > 30) {
    return res.status(400).json({ error: 'La estadía debe ser entre 1 y 30 noches.' });
  }

  const cabin = queryOne('SELECT * FROM cabins WHERE id = ? AND is_active = 1', [data.cabinId]);
  if (!cabin) {
    return res.status(404).json({ error: 'La cabaña seleccionada no está disponible.' });
  }

  if (data.guestsCount > cabin.max_guests) {
    return res.status(400).json({
      error: `Esta cabaña permite un máximo de ${cabin.max_guests} huéspedes.`,
    });
  }

  // Check for date conflicts against local blocked_dates AND live Google Calendar
  const conflicts = queryAll(
    'SELECT date FROM blocked_dates WHERE cabin_id = ? AND date >= ? AND date < ?',
    [cabin.id, data.checkIn, data.checkOut]
  );
  const conflictSet = new Set(conflicts.map((c) => c.date));

  try {
    const gcal = await getGoogleCalendarBlocks({ forceRefresh: false });
    const gcalDates = gcal.byCabin.get(cabin.id);
    if (gcalDates) {
      for (const dt of nightsList) {
        if (gcalDates.has(dt)) conflictSet.add(dt);
      }
    }
  } catch {
    // Non-blocking if Google Calendar temporarily unreachable
  }

  if (conflictSet.size > 0) {
    return res.status(409).json({
      error: 'Algunas de las fechas seleccionadas ya no están disponibles. Por favor elige otras fechas.',
      conflictingDates: [...conflictSet].sort(),
    });
  }

  // Calculate trusted total server-side (never trust client-supplied prices!)
  const expRow = queryOne('SELECT content_json FROM cms_sections WHERE section_key = ?', ['experiences']);
  const availableExtras = expRow ? JSON.parse(expRow.content_json).items || [] : [];
  const selectedExtras = availableExtras
    .filter((item) => data.extras.includes(item.id) && item.addable_to_booking && !item.coming_soon)
    .map((item) => ({
      id: item.id,
      name_es: item.name_es,
      name_en: item.name_en,
      price: Number(item.price) || 0,
    }));

  const extrasTotal = selectedExtras.reduce((sum, item) => sum + item.price, 0);
  const stayPricing = calculateStayPricing(
    data.checkIn,
    data.checkOut,
    cabin.price_per_night,
    cabin.premium_price_per_night
  );
  const accommodationTotal = stayPricing.accommodationTotal;
  const estimatedTotal = accommodationTotal + extrasTotal;

  const code = generateReservationCode();
  const cleanName = sanitizeText(data.guestName, 120);
  const cleanEmail = sanitizeText(data.guestEmail, 150).toLowerCase();
  const cleanPhone = sanitizeText(data.guestPhone, 40);
  const cleanNotes = sanitizeText(data.specialRequests, 600);

  execute(
    `INSERT INTO reservations (
      code, cabin_id, guest_name, guest_email, guest_phone,
      check_in, check_out, nights, guests_count, extras_json,
      estimated_total, special_requests, language, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')`,
    [
      code,
      cabin.id,
      cleanName,
      cleanEmail,
      cleanPhone,
      data.checkIn,
      data.checkOut,
      nightsList.length,
      data.guestsCount,
      JSON.stringify(selectedExtras),
      estimatedTotal,
      cleanNotes,
      data.language,
    ]
  );

  // Fetch WhatsApp settings so client immediately gets the latest number
  const waNumberRow = queryOne('SELECT value FROM site_settings WHERE key = ?', ['whatsapp_number']);
  const waGreetingRow = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    data.language === 'en' ? 'whatsapp_greeting_en' : 'whatsapp_greeting_es',
  ]);

  return res.status(201).json({
    reservation: {
      code,
      cabinId: cabin.id,
      cabinNameEs: cabin.name_es,
      cabinNameEn: cabin.name_en,
      checkIn: data.checkIn,
      checkOut: data.checkOut,
      nights: nightsList.length,
      standardNights: stayPricing.standardNights,
      premiumNights: stayPricing.premiumNights,
      standardRate: stayPricing.standardRate,
      premiumRate: stayPricing.premiumRate,
      guestsCount: data.guestsCount,
      guestName: cleanName,
      guestEmail: cleanEmail,
      guestPhone: cleanPhone,
      extras: selectedExtras,
      accommodationTotal,
      extrasTotal,
      estimatedTotal,
      specialRequests: cleanNotes,
      status: 'pending',
    },
    whatsapp: {
      number: waNumberRow?.value || '',
      greeting: waGreetingRow?.value || '',
    },
  });
});

function getColombiaDateIso(date = new Date()) {
  try {
    return new Intl.DateTimeFormat('en-CA', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
    }).format(date);
  } catch {
    return date.toISOString().slice(0, 10);
  }
}

function classifyTrafficSource(utmSource, referrer) {
  const rawUtm = sanitizeText(String(utmSource || ''), 60).toLowerCase();
  if (rawUtm) {
    if (rawUtm.includes('insta') || rawUtm === 'ig') return 'Instagram';
    if (rawUtm.includes('face') || rawUtm === 'fb') return 'Facebook';
    if (rawUtm.includes('tiktok')) return 'TikTok';
    if (rawUtm.includes('google')) return 'Google';
    if (rawUtm.includes('whatsapp') || rawUtm === 'wa') return 'WhatsApp';
    return rawUtm.charAt(0).toUpperCase() + rawUtm.slice(1);
  }

  const rawRef = String(referrer || '').trim();
  if (!rawRef) return 'Directo';
  try {
    const host = new URL(rawRef).hostname.toLowerCase();
    if (!host || host.includes('lafontecolodge.com') || host.includes('localhost')) return 'Directo';
    if (host.includes('instagram.com')) return 'Instagram';
    if (host.includes('facebook.com') || host.includes('fb.com')) return 'Facebook';
    if (host.includes('tiktok.com')) return 'TikTok';
    if (host.includes('google.')) return 'Google';
    if (host.includes('whatsapp.com') || host.includes('wa.me')) return 'WhatsApp';
    if (host.includes('booking.com')) return 'Booking.com';
    return host.replace(/^www\./, '').slice(0, 40);
  } catch {
    return 'Directo';
  }
}

/**
 * Lightweight anonymous public visit counter (excludes bots & admin routes; visible only in Admin Panel)
 */
router.post('/visit', (req, res) => {
  const ua = String(req.get('User-Agent') || '');
  if (/bot|crawl|spider|slurp|headless|lighthouse|preview/i.test(ua)) {
    return res.status(204).end();
  }

  const visitPath = sanitizeText(String(req.body?.path || '/'), 120) || '/';
  if (visitPath.startsWith('/admin')) {
    return res.status(204).end();
  }

  const visitDate = getColombiaDateIso();
  const source = classifyTrafficSource(req.body?.utmSource, req.body?.referrer);
  const visitorHash = crypto
    .createHash('sha256')
    .update(`${getClientIp(req)}|${ua}|${visitDate}`)
    .digest('hex')
    .slice(0, 24);

  try {
    execute(
      'INSERT INTO page_visits (visit_date, path, source, visitor_hash) VALUES (?, ?, ?, ?)',
      [visitDate, visitPath, source, visitorHash]
    );
  } catch {
    // Non-blocking analytics write
  }

  return res.status(204).end();
});

export default router;
