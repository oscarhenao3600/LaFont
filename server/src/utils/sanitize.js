/**
 * Utility helpers for strict input sanitization & safe date handling
 */

export function sanitizeText(value, maxLen = 2000) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .replace(/<\s*script[^>]*>[\s\S]*?<\s*\/\s*script\s*>/gi, '')
    .replace(/on\w+\s*=\s*["'][^"']*["']/gi, '')
    .replace(/javascript:/gi, '')
    .trim()
    .slice(0, maxLen);
}

export function normalizeMediaUrl(value) {
  if (typeof value !== 'string') return '';
  let trimmed = value.trim();
  if (!trimmed) return '';

  // Strip accidental "public/" prefix common in Vite/React manual paths
  trimmed = trimmed.replace(/^\/?public\//i, '/');

  // Add leading slash for known local asset folders if omitted
  if (/^(images|videos)\//i.test(trimmed)) {
    trimmed = `/${trimmed}`;
  }

  // Route uploaded files through /api/uploads/ so reverse proxies forwarding /api/* always reach Node
  if (trimmed.startsWith('uploads/')) {
    trimmed = `/api/${trimmed}`;
  } else if (trimmed.startsWith('/uploads/')) {
    trimmed = `/api${trimmed}`;
  }

  // Prepend https:// if user pasted a bare www. domain URL
  if (/^www\.[^\s<>"]+$/i.test(trimmed)) {
    trimmed = `https://${trimmed}`;
  }

  // Encode spaces in external http(s) URLs so valid CDN links with spaces are not silently dropped
  if (/^https?:\/\//i.test(trimmed)) {
    trimmed = trimmed.replace(/ /g, '%20');
  }

  return trimmed;
}

export function sanitizeUrl(value, maxLen = 1000) {
  if (typeof value !== 'string') return '';
  const trimmed = normalizeMediaUrl(value).slice(0, maxLen);
  if (!trimmed) return '';

  // Reject path traversal or backslashes on local paths
  if (trimmed.startsWith('/') && (trimmed.includes('..') || trimmed.includes('\\'))) {
    return '';
  }

  // Allow relative local paths (/images/..., /videos/..., /uploads/..., /api/uploads/...) or http(s) URLs only
  if (
    trimmed.startsWith('/images/') ||
    trimmed.startsWith('/videos/') ||
    trimmed.startsWith('/uploads/') ||
    trimmed.startsWith('/api/uploads/') ||
    /^https?:\/\/[^\s<>"]+$/i.test(trimmed)
  ) {
    return trimmed;
  }
  return '';
}

export function isValidIsoDate(str) {
  if (typeof str !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(str)) return false;
  const d = new Date(`${str}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === str;
}

export function enumerateNights(checkIn, checkOut) {
  const nights = [];
  const start = new Date(`${checkIn}T00:00:00Z`);
  const end = new Date(`${checkOut}T00:00:00Z`);
  const cur = new Date(start);
  while (cur < end) {
    nights.push(cur.toISOString().slice(0, 10));
    cur.setUTCDate(cur.getUTCDate() + 1);
    if (nights.length > 90) break;
  }
  return nights;
}

export function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80);
}

export function generateReservationCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `LF-${suffix}`;
}
