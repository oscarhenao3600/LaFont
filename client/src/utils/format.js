export function formatCOP(amount) {
  const num = Number(amount) || 0;
  return new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatUSD(amountCOP, rate = 4100) {
  const usd = Math.round((Number(amountCOP) || 0) / (Number(rate) || 4100));
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(usd);
}

export function formatPrice(amountCOP, lang = 'es', usdRate = 4100) {
  if (lang === 'en') {
    return `${formatCOP(amountCOP)} (≈ ${formatUSD(amountCOP, usdRate)})`;
  }
  return formatCOP(amountCOP);
}

export function calculateNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 0;
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  const diff = Math.round((end - start) / (1000 * 60 * 60 * 24));
  return diff > 0 ? diff : 0;
}

export function formatHumanDate(isoDate, lang = 'es') {
  if (!isoDate) return '';
  const d = new Date(`${isoDate}T12:00:00Z`);
  return new Intl.DateTimeFormat(lang === 'en' ? 'en-US' : 'es-CO', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function getTodayIso() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysIso(isoDate, days) {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Normalizes media URLs (videos & images) across local dev, monolith Express,
 * and reverse-proxy production deployments where /api/* is routed to Node.js.
 */
export function resolveMediaUrl(rawUrl) {
  if (typeof rawUrl !== 'string') return '';
  let url = rawUrl.trim();
  if (!url) return '';

  url = url.replace(/^\/?public\//i, '/');

  if (/^(images|videos)\//i.test(url)) {
    url = `/${url}`;
  }

  if (url.startsWith('uploads/')) {
    url = `/api/${url}`;
  } else if (url.startsWith('/uploads/')) {
    url = `/api${url}`;
  }

  const apiBase = (import.meta.env?.VITE_API_BASE_URL || '').trim().replace(/\/$/, '');
  if (apiBase && url.startsWith('/api/')) {
    return `${apiBase}${url}`;
  }

  return url;
}
