import express from 'express';
import { queryAll, queryOne } from '../config/database.js';
import { requireAdmin } from '../middleware/auth.js';
import { getGoogleCalendarBlocks } from '../services/googleCalendar.js';

const router = express.Router();

/**
 * Phase 2 Ready: RFC 5545 iCal (.ics) Feed Export per Cabin
 * Includes both local blocks and synced Google Calendar blocks.
 */
router.get('/cabin/:id.ics', async (req, res) => {
  const cabinId = Number(req.params.id);
  const cabin = queryOne('SELECT id, slug, name_es FROM cabins WHERE id = ?', [cabinId]);
  if (!cabin) {
    return res.status(404).send('Cabin not found');
  }

  const today = new Date().toISOString().slice(0, 10);
  const blocked = queryAll(
    'SELECT date, reason, source FROM blocked_dates WHERE cabin_id = ? AND date >= ? ORDER BY date ASC',
    [cabinId, today]
  );

  const dateSet = new Set(blocked.map((r) => r.date));
  const gcal = await getGoogleCalendarBlocks();
  const gcalDates = gcal.byCabin.get(cabinId);
  if (gcalDates) {
    for (const dt of gcalDates.keys()) {
      if (dt >= today) dateSet.add(dt);
    }
  }
  const allDates = [...dateSet].sort();

  const dtStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//La Font Ecolodge//Availability Calendar//ES',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:La Font Ecolodge - ${cabin.name_es}`,
  ];

  for (const dateStr of allDates) {
    const startCompact = dateStr.replace(/-/g, '');
    const nextDay = new Date(`${dateStr}T00:00:00Z`);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);
    const endCompact = nextDay.toISOString().slice(0, 10).replace(/-/g, '');

    lines.push(
      'BEGIN:VEVENT',
      `UID:lafont-cabin-${cabin.id}-${startCompact}@lafontecolodge.com`,
      `DTSTAMP:${dtStamp}`,
      `DTSTART;VALUE=DATE:${startCompact}`,
      `DTEND;VALUE=DATE:${endCompact}`,
      `SUMMARY:No disponible - La Font Ecolodge`,
      'STATUS:CONFIRMED',
      'END:VEVENT'
    );
  }

  lines.push('END:VCALENDAR');

  res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
  res.setHeader('Content-Disposition', `inline; filename="lafont-${cabin.slug}.ics"`);
  return res.send(lines.join('\r\n'));
});

/**
 * Phase 2 Placeholder Status Endpoint (for Admin UI)
 */
router.get('/status', requireAdmin, (_req, res) => {
  const cabins = queryAll('SELECT id, slug, name_es, ical_import_url FROM cabins ORDER BY sort_order ASC');
  return res.json({
    mode: 'manual_with_ical_ready',
    cabins: cabins.map((c) => ({
      id: c.id,
      name: c.name_es,
      exportPath: `/api/ical/cabin/${c.id}.ics`,
      importUrlConfigured: Boolean(c.ical_import_url),
      icalImportUrl: c.ical_import_url || '',
    })),
  });
});

export default router;
