import crypto from 'crypto';
import { env } from '../config/env.js';
import { queryAll, queryOne } from '../config/database.js';
import { enumerateNights, isValidIsoDate } from '../utils/sanitize.js';

const GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token';
const GOOGLE_CALENDAR_API_BASE = 'https://www.googleapis.com/calendar/v3';
const GOOGLE_CALENDAR_SCOPE = 'https://www.googleapis.com/auth/calendar';

const STOP_WORDS = new Set([
  'de', 'del', 'la', 'las', 'el', 'los', 'y', 'en', 'con', 'para', 'por',
  'una', 'uno', 'the', 'and', 'with', 'for', 'cabana', 'cabin', 'habitacion',
  'room', 'reserva', 'reservacion', 'booking', 'bloqueo', 'noche', 'noches',
  'lafont', 'font', 'ecolodge', 'hotel',
]);

const GLOBAL_BLOCK_KEYWORDS = [
  'todo el ecolodge',
  'ecolodge completo',
  'todas las cabanas',
  'bloqueo general',
  'mantenimiento general',
  'cerrado general',
  'full lodge',
  'all cabins',
];

/**
 * Matches AgentesWhatsapp rules: postponements & internal operational notes
 * (masaje, decoración, transporte, mascota, cortesía, debe) do NOT block a cabin.
 */
export function isPostponementEvent(summary = '', description = '') {
  const combined = normalizeForMatch(`${summary || ''} ${description || ''}`);
  if (!combined) return false;
  return /\b(aplazamiento|aplazad[oa]s?|reprogramacion|postergad[oa]s?)\b/i.test(combined);
}

export function isAuxiliaryCalendarNote(summary = '', description = '') {
  const s = String(summary || '').trim();
  if (!s) return false;
  if (isPostponementEvent(s, description)) return true;
  return /\bdebe\b|\bdecor|\bmasaje|\brelajante|\btransporte|\bmascota|\bcortes[ií]a/i.test(s);
}

let tokenCache = {
  accessToken: '',
  expiresAt: 0,
};

let eventsCache = {
  calendarId: '',
  fetchedAt: 0,
  events: [],
  lastError: null,
};

let inFlightFetch = null;

export function normalizeForMatch(str) {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapeRegExp(str) {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function containsWholePhrase(normalizedHaystack, normalizedNeedle) {
  if (!normalizedHaystack || !normalizedNeedle) return false;
  const regex = new RegExp(`(?:^|\\s)${escapeRegExp(normalizedNeedle)}(?:$|\\s)`);
  return regex.test(normalizedHaystack);
}

function toBase64Url(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

export function getGoogleCalendarConfig() {
  const dbCalendarId = queryOne('SELECT value FROM site_settings WHERE key = ?', ['google_calendar_id'])?.value?.trim();
  const dbUnmatched = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'google_calendar_unmatched_behavior',
  ])?.value?.trim();
  const dbWriteEnabled = queryOne('SELECT value FROM site_settings WHERE key = ?', [
    'google_calendar_write_enabled',
  ])?.value?.trim();

  const calendarId = env.googleCalendarId || dbCalendarId || '';
  const hasCredentials = Boolean(env.googleServiceAccountEmail && env.googleServiceAccountPrivateKey);
  const configured = Boolean(calendarId && hasCredentials);

  return {
    configured,
    hasCredentials,
    serviceAccountEmail: env.googleServiceAccountEmail || '',
    calendarId,
    calendarIdFromEnv: Boolean(env.googleCalendarId),
    timeZone: env.googleCalendarTimeZone || 'America/Bogota',
    cacheSeconds: env.googleCalendarCacheSeconds || 45,
    unmatchedBehavior: dbUnmatched === 'ignore' ? 'ignore' : 'block_all',
    writeEnabled: dbWriteEnabled !== 'false',
  };
}

export function invalidateGoogleCalendarCache() {
  eventsCache = {
    calendarId: '',
    fetchedAt: 0,
    events: [],
    lastError: null,
  };
}

async function getAccessToken() {
  const now = Date.now();
  if (tokenCache.accessToken && tokenCache.expiresAt - now > 120_000) {
    return tokenCache.accessToken;
  }

  if (!env.googleServiceAccountEmail || !env.googleServiceAccountPrivateKey) {
    throw new Error('Credenciales de cuenta de servicio de Google no configuradas.');
  }

  const iat = Math.floor(now / 1000);
  const exp = iat + 3600;
  const header = toBase64Url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const payload = toBase64Url(
    JSON.stringify({
      iss: env.googleServiceAccountEmail,
      scope: GOOGLE_CALENDAR_SCOPE,
      aud: GOOGLE_TOKEN_URL,
      iat,
      exp,
    })
  );

  const signingInput = `${header}.${payload}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(signingInput);
  signer.end();
  const signature = signer
    .sign(env.googleServiceAccountPrivateKey, 'base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');

  const assertion = `${signingInput}.${signature}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const res = await fetch(GOOGLE_TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
        assertion,
      }),
      signal: controller.signal,
    });

    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.access_token) {
      throw new Error(data.error_description || data.error || `Error OAuth2 Google (${res.status})`);
    }

    tokenCache = {
      accessToken: data.access_token,
      expiresAt: now + (Number(data.expires_in) || 3600) * 1000,
    };
    return tokenCache.accessToken;
  } finally {
    clearTimeout(timeout);
  }
}

function formatDateInTimeZone(isoDateTime, timeZone) {
  const date = new Date(isoDateTime);
  if (Number.isNaN(date.getTime())) return null;
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);

  const year = parts.find((p) => p.type === 'year')?.value;
  const month = parts.find((p) => p.type === 'month')?.value;
  const day = parts.find((p) => p.type === 'day')?.value;
  if (!year || !month || !day) return null;
  return `${year}-${month}-${day}`;
}

export function extractEventNights(event, timeZone = 'America/Bogota') {
  if (!event || event.status === 'cancelled' || event.transparency === 'transparent') {
    return [];
  }

  const start = event.start || {};
  const end = event.end || {};

  // All-day Google Calendar event: end.date is already exclusive (matches hotel check-out!)
  if (start.date && end.date && isValidIsoDate(start.date) && isValidIsoDate(end.date)) {
    if (end.date <= start.date) return [start.date];
    return enumerateNights(start.date, end.date);
  }

  // Timed event: convert start/end to ecolodge local timezone
  if (start.dateTime && end.dateTime) {
    const startLocal = formatDateInTimeZone(start.dateTime, timeZone);
    const endLocal = formatDateInTimeZone(end.dateTime, timeZone);
    if (!startLocal || !endLocal) return [];
    if (endLocal <= startLocal) return [startLocal];
    return enumerateNights(startLocal, endLocal);
  }

  return [];
}

/**
 * Build smart per-cabin matchers (custom keywords + full names + unique distinctive tokens)
 */
export function buildCabinMatchers(cabins) {
  // Count token frequency across cabins so we only auto-match distinctive tokens
  const tokenCounts = new Map();
  const cabinTokens = new Map();

  for (const cabin of cabins) {
    const tokens = new Set(
      normalizeForMatch(`${cabin.name_es || ''} ${cabin.name_en || ''}`)
        .split(' ')
        .filter((t) => t.length >= 4 && !STOP_WORDS.has(t))
    );
    cabinTokens.set(cabin.id, tokens);
    for (const t of tokens) {
      tokenCounts.set(t, (tokenCounts.get(t) || 0) + 1);
    }
  }

  return cabins.map((cabin) => {
    const customKeywords = String(cabin.calendar_keywords || '')
      .split(/[,;\n]+/)
      .map((k) => normalizeForMatch(k))
      .filter(Boolean);

    const exactNames = [
      normalizeForMatch(cabin.name_es),
      normalizeForMatch(cabin.name_en),
      normalizeForMatch(String(cabin.slug || '').replace(/-/g, ' ')),
    ].filter(Boolean);

    const distinctiveTokens = [...(cabinTokens.get(cabin.id) || [])].filter(
      (t) => tokenCounts.get(t) === 1
    );

    return {
      cabin,
      customKeywords,
      exactNames,
      distinctiveTokens,
    };
  });
}

export function matchEventToCabins(event, matchers, unmatchedBehavior = 'block_all') {
  const allCabinIds = matchers.map((m) => m.cabin.id);
  if (allCabinIds.length === 0) return { cabinIds: [], matchReason: 'no_cabins' };

  // 0. Ignore auxiliary operational notes & postponements (same rule as AgentesWhatsapp)
  if (isAuxiliaryCalendarNote(event?.summary, event?.description)) {
    return { cabinIds: [], matchReason: 'auxiliary_note' };
  }

  // 1. Exact metadata match (events created by La Font Admin)
  const metaCabinId = Number(event?.extendedProperties?.private?.lafontCabinId);
  if (metaCabinId && allCabinIds.includes(metaCabinId)) {
    return { cabinIds: [metaCabinId], matchReason: 'metadata' };
  }

  const summaryNorm = normalizeForMatch(event?.summary || '');
  const descriptionNorm = normalizeForMatch(event?.description || '');
  const combinedNorm = `${summaryNorm} ${descriptionNorm}`.trim();

  // 2. Explicit global / whole-lodge block keywords
  if (GLOBAL_BLOCK_KEYWORDS.some((kw) => containsWholePhrase(combinedNorm, kw))) {
    return { cabinIds: allCabinIds, matchReason: 'global_keyword' };
  }

  // Helper to run tiered matching on a text field (summary first, then description)
  const findMatchesInText = (text) => {
    if (!text) return null;

    // Tier A: custom keywords configured by admin
    const byCustom = matchers
      .filter((m) => m.customKeywords.some((kw) => containsWholePhrase(text, kw)))
      .map((m) => m.cabin.id);
    if (byCustom.length > 0) return { cabinIds: byCustom, matchReason: 'custom_keyword' };

    // Tier B: full cabin name (ES/EN/slug)
    const byFullName = matchers
      .filter((m) => m.exactNames.some((nm) => containsWholePhrase(text, nm)))
      .map((m) => m.cabin.id);
    if (byFullName.length > 0) return { cabinIds: byFullName, matchReason: 'cabin_name' };

    // Tier C: unique distinctive word from cabin name (e.g. "Bosque", "Mirador", "Deluxe")
    const byToken = matchers
      .filter((m) => m.distinctiveTokens.some((tok) => containsWholePhrase(text, tok)))
      .map((m) => m.cabin.id);
    if (byToken.length > 0) return { cabinIds: byToken, matchReason: 'distinctive_token' };

    return null;
  };

  const summaryMatch = findMatchesInText(summaryNorm);
  if (summaryMatch) return summaryMatch;

  const descriptionMatch = findMatchesInText(descriptionNorm);
  if (descriptionMatch) return descriptionMatch;

  if (unmatchedBehavior === 'block_all') {
    return { cabinIds: allCabinIds, matchReason: 'unmatched_block_all' };
  }

  return { cabinIds: [], matchReason: 'unmatched' };
}

async function fetchRawEventsFromGoogle(calendarId, { forceRefresh = false } = {}) {
  const cfg = getGoogleCalendarConfig();
  const now = Date.now();
  const ttlMs = (cfg.cacheSeconds || 45) * 1000;

  if (
    !forceRefresh &&
    eventsCache.calendarId === calendarId &&
    eventsCache.fetchedAt > 0 &&
    now - eventsCache.fetchedAt < ttlMs
  ) {
    return eventsCache.events;
  }

  if (inFlightFetch && !forceRefresh) {
    return inFlightFetch;
  }

  const run = (async () => {
    const accessToken = await getAccessToken();

    const startWindow = new Date();
    startWindow.setUTCDate(startWindow.getUTCDate() - 1);
    const endWindow = new Date();
    endWindow.setUTCMonth(endWindow.getUTCMonth() + 18);

    const allItems = [];
    let pageToken = '';

    for (let page = 0; page < 5; page++) {
      const params = new URLSearchParams({
        singleEvents: 'true',
        orderBy: 'startTime',
        timeMin: startWindow.toISOString(),
        timeMax: endWindow.toISOString(),
        maxResults: '2500',
      });
      if (pageToken) params.set('pageToken', pageToken);

      const url = `${GOOGLE_CALENDAR_API_BASE}/calendars/${encodeURIComponent(calendarId)}/events?${params.toString()}`;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);

      let res;
      let data;
      try {
        res = await fetch(url, {
          headers: { Authorization: `Bearer ${accessToken}` },
          signal: controller.signal,
        });
        data = await res.json().catch(() => ({}));
      } finally {
        clearTimeout(timeout);
      }

      if (!res.ok) {
        const msg = data?.error?.message || `Google Calendar API error (${res.status})`;
        throw new Error(msg);
      }

      if (Array.isArray(data.items)) {
        allItems.push(...data.items);
      }
      if (!data.nextPageToken) break;
      pageToken = data.nextPageToken;
    }

    eventsCache = {
      calendarId,
      fetchedAt: Date.now(),
      events: allItems,
      lastError: null,
    };
    return allItems;
  })();

  inFlightFetch = run;
  try {
    return await run;
  } catch (err) {
    eventsCache.lastError = err.message || 'Error consultando Google Calendar';
    console.warn('[GOOGLE_CALENDAR] Sync error:', eventsCache.lastError);
    if (!forceRefresh && eventsCache.calendarId === calendarId && eventsCache.events.length > 0) {
      return eventsCache.events;
    }
    if (forceRefresh) throw err;
    return [];
  } finally {
    if (inFlightFetch === run) inFlightFetch = null;
  }
}

/**
 * Returns live blocked dates from Google Calendar mapped per cabin ID.
 * Never throws on public paths unless forceRefresh=true (used by admin test endpoint).
 */
export async function getGoogleCalendarBlocks({ forceRefresh = false } = {}) {
  const cfg = getGoogleCalendarConfig();
  if (!cfg.configured) {
    return {
      configured: false,
      byCabin: new Map(),
      eventsSummary: [],
      fetchedAt: null,
      error: null,
    };
  }

  const cabins = queryAll('SELECT id, slug, name_es, name_en, calendar_keywords, is_active FROM cabins');
  const matchers = buildCabinMatchers(cabins);
  const cabinNameMap = new Map(cabins.map((c) => [c.id, c.name_es]));

  const today = formatDateInTimeZone(new Date().toISOString(), cfg.timeZone) || new Date().toISOString().slice(0, 10);

  let rawEvents = [];
  let error = null;
  try {
    rawEvents = await fetchRawEventsFromGoogle(cfg.calendarId, { forceRefresh });
  } catch (err) {
    error = err.message;
    if (forceRefresh) {
      return {
        configured: true,
        byCabin: new Map(),
        eventsSummary: [],
        fetchedAt: eventsCache.fetchedAt || null,
        error,
      };
    }
  }

  const byCabin = new Map();
  const eventsSummary = [];

  for (const event of rawEvents) {
    const nights = extractEventNights(event, cfg.timeZone).filter((d) => d >= today);
    if (nights.length === 0) continue;

    const { cabinIds, matchReason } = matchEventToCabins(event, matchers, cfg.unmatchedBehavior);
    const summary = (event.summary || 'Evento sin título').trim();

    eventsSummary.push({
      id: event.id,
      summary,
      startDate: nights[0],
      nightsCount: nights.length,
      dates: nights,
      matchedCabinIds: cabinIds,
      matchedCabinNames: cabinIds.map((id) => cabinNameMap.get(id)).filter(Boolean),
      matchReason,
    });

    for (const cabinId of cabinIds) {
      if (!byCabin.has(cabinId)) byCabin.set(cabinId, new Map());
      const cabinDateMap = byCabin.get(cabinId);
      for (const dt of nights) {
        if (!cabinDateMap.has(dt)) {
          cabinDateMap.set(dt, {
            id: `gcal-${cabinId}-${dt}`,
            cabin_id: cabinId,
            date: dt,
            source: 'google_calendar',
            reason: `Google Calendar: ${summary}`,
            google_event_id: event.id,
            readonly: true,
          });
        }
      }
    }
  }

  return {
    configured: true,
    byCabin,
    eventsSummary,
    fetchedAt: eventsCache.fetchedAt || Date.now(),
    error: error || eventsCache.lastError,
  };
}

/**
 * Two-way sync: Create an event in Google Calendar when an admin confirms or creates a reservation.
 */
export async function createGoogleCalendarEvent({ cabin, reservation }) {
  const cfg = getGoogleCalendarConfig();
  if (!cfg.configured || !cfg.writeEnabled) return null;

  try {
    const accessToken = await getAccessToken();
    const url = `${GOOGLE_CALENDAR_API_BASE}/calendars/${encodeURIComponent(cfg.calendarId)}/events`;

    const descriptionLines = [
      `Código de reserva: ${reservation.code}`,
      `Cabaña: ${cabin.name_es}`,
      `Huésped: ${reservation.guest_name}`,
      reservation.guest_phone ? `Teléfono / WhatsApp: ${reservation.guest_phone}` : null,
      reservation.guest_email ? `Correo: ${reservation.guest_email}` : null,
      `Huéspedes: ${reservation.guests_count || 2}`,
      reservation.special_requests ? `Solicitudes: ${reservation.special_requests}` : null,
      reservation.admin_notes ? `Notas admin: ${reservation.admin_notes}` : null,
    ].filter(Boolean);

    const body = {
      summary: `Reserva: ${cabin.name_es} - ${reservation.guest_name} (${reservation.code})`,
      description: descriptionLines.join('\n'),
      start: {
        dateTime: `${reservation.check_in}T15:00:00-05:00`,
        timeZone: cfg.timeZone || 'America/Bogota',
      },
      end: {
        dateTime: `${reservation.check_out}T12:00:00-05:00`,
        timeZone: cfg.timeZone || 'America/Bogota',
      },
      transparency: 'opaque',
      extendedProperties: {
        private: {
          lafontCabinId: String(cabin.id),
          lafontReservationCode: String(reservation.code),
        },
      },
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.id) {
        console.warn('[GOOGLE_CALENDAR] Could not create event:', data?.error?.message || res.status);
        return null;
      }

      invalidateGoogleCalendarCache();
      return data.id;
    } finally {
      clearTimeout(timeout);
    }
  } catch (err) {
    console.warn('[GOOGLE_CALENDAR] Create event exception:', err.message);
    return null;
  }
}

/**
 * Two-way sync: Delete an event from Google Calendar when a reservation is cancelled or deleted.
 */
export async function deleteGoogleCalendarEvent(googleEventId) {
  const cfg = getGoogleCalendarConfig();
  if (!cfg.configured || !cfg.writeEnabled || !googleEventId) return false;

  try {
    const accessToken = await getAccessToken();
    const url = `${GOOGLE_CALENDAR_API_BASE}/calendars/${encodeURIComponent(cfg.calendarId)}/events/${encodeURIComponent(googleEventId)}`;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(url, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: controller.signal,
      });
      if (res.ok || res.status === 404 || res.status === 410) {
        invalidateGoogleCalendarCache();
        return true;
      }
      console.warn('[GOOGLE_CALENDAR] Could not delete event:', res.status);
      return false;
    } finally {
      clearTimeout(timeout);
    }
  } catch (err) {
    console.warn('[GOOGLE_CALENDAR] Delete event exception:', err.message);
    return false;
  }
}
