function addDaysYmd(ymd, days) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + days, 12, 0, 0));
  return dt.toISOString().slice(0, 10);
}

function getEasterSundayYmd(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

function moveToNextMondayYmd(ymd) {
  const [y, m, d] = ymd.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d, 12, 0, 0));
  const dow = dt.getUTCDay();
  if (dow === 1) return ymd;
  return addDaysYmd(ymd, dow === 0 ? 1 : 8 - dow);
}

const holidayCache = new Map();

export function getColombianHolidaysForYear(year) {
  if (holidayCache.has(year)) return holidayCache.get(year);
  const y = String(year).padStart(4, '0');
  const holidays = new Set([
    `${y}-01-01`,
    `${y}-05-01`,
    `${y}-07-20`,
    `${y}-08-07`,
    `${y}-12-08`,
    `${y}-12-25`,
  ]);

  const emilianiFixed = [
    `${y}-01-06`,
    `${y}-03-19`,
    `${y}-06-29`,
    `${y}-08-15`,
    `${y}-10-12`,
    `${y}-11-01`,
    `${y}-11-11`,
  ];
  for (const dt of emilianiFixed) holidays.add(moveToNextMondayYmd(dt));

  const easter = getEasterSundayYmd(year);
  holidays.add(addDaysYmd(easter, -3));
  holidays.add(addDaysYmd(easter, -2));
  holidays.add(addDaysYmd(easter, 43));
  holidays.add(addDaysYmd(easter, 64));
  holidays.add(addDaysYmd(easter, 71));

  holidayCache.set(year, holidays);
  return holidays;
}

export function isColombianHoliday(ymd) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  return getColombianHolidaysForYear(Number(ymd.slice(0, 4))).has(ymd);
}

/**
 * Experiencia Premium nights in Colombia:
 * - Friday to Saturday (dow === 5)
 * - Saturday to Sunday (dow === 6)
 * - Sunday to Monday (dow === 0) ONLY when that Monday is a Colombian public holiday
 */
export function isPremiumNight(ymd) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return false;
  const [y, m, d] = ymd.split('-').map(Number);
  const dow = new Date(Date.UTC(y, m - 1, d, 12, 0, 0)).getUTCDay();
  if (dow === 5 || dow === 6) return true;
  if (dow === 0 && isColombianHoliday(addDaysYmd(ymd, 1))) return true;
  return false;
}

export function calculateStayPricing(checkIn, checkOut, pricePerNight, premiumPricePerNight = 0) {
  const standardRate = Math.max(0, Number(pricePerNight) || 0);
  const premiumRate = Math.max(0, Number(premiumPricePerNight) || 0);
  const hasPremium = premiumRate > 0;

  if (!checkIn || !checkOut || checkOut <= checkIn) {
    return {
      nights: 0,
      standardNights: 0,
      premiumNights: 0,
      standardRate,
      premiumRate,
      accommodationTotal: 0,
    };
  }

  let cursor = checkIn;
  let nights = 0;
  let standardNights = 0;
  let premiumNights = 0;

  while (cursor < checkOut && nights < 90) {
    if (hasPremium && isPremiumNight(cursor)) {
      premiumNights += 1;
    } else {
      standardNights += 1;
    }
    nights += 1;
    cursor = addDaysYmd(cursor, 1);
  }

  return {
    nights,
    standardNights,
    premiumNights,
    standardRate,
    premiumRate,
    accommodationTotal: standardNights * standardRate + premiumNights * premiumRate,
  };
}
