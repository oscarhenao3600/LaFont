import dotenv from 'dotenv';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '../../.env') });
// Fallback to root .env if host platform writes environment variables to project root
dotenv.config({ path: path.resolve(__dirname, '../../../.env') });

const isProd = process.env.NODE_ENV === 'production';

function parseGoogleServiceAccount() {
  const rawJson = (process.env.GOOGLE_SERVICE_ACCOUNT_JSON || '').trim();
  if (rawJson) {
    try {
      const decoded = rawJson.startsWith('{')
        ? rawJson
        : Buffer.from(rawJson, 'base64').toString('utf8');
      const parsed = JSON.parse(decoded);
      if (parsed.client_email && parsed.private_key) {
        return {
          clientEmail: String(parsed.client_email).trim(),
          privateKey: String(parsed.private_key).replace(/\\n/g, '\n').trim(),
        };
      }
    } catch {
      console.warn('[GOOGLE_CALENDAR] Invalid GOOGLE_SERVICE_ACCOUNT_JSON format');
    }
  }

  const clientEmail = (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || '').trim();
  const privateKey = (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || '')
    .trim()
    .replace(/^["']|["']$/g, '')
    .replace(/\\n/g, '\n');

  if (clientEmail && privateKey) {
    return { clientEmail, privateKey };
  }
  return { clientEmail: '', privateKey: '' };
}

const googleServiceAccount = parseGoogleServiceAccount();

// Ensure strong JWT secret even in local dev
const jwtSecret =
  process.env.JWT_SECRET && process.env.JWT_SECRET.length >= 32
    ? process.env.JWT_SECRET
    : crypto.createHash('sha256').update(`la-font-local-dev-secret-${process.cwd()}`).digest('hex');

if (isProd && (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32)) {
  throw new Error('FATAL: JWT_SECRET must be set and at least 32 characters in production.');
}

const defaultClientUrls = isProd
  ? 'https://lafontecolodge.com,https://www.lafontecolodge.com'
  : 'http://localhost:5173,http://127.0.0.1:5173';

export const env = {
  port: Number(process.env.PORT) || 4000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd,
  trustProxy: Number(process.env.TRUST_PROXY) || 1,
  clientUrls: (process.env.CLIENT_URL || defaultClientUrls)
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean),
  jwtSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
  cookieSecure: process.env.COOKIE_SECURE === 'true' || isProd,
  adminEmail: process.env.ADMIN_EMAIL || 'admin@lafontecolodge.com',
  adminInitialPassword: process.env.ADMIN_INITIAL_PASSWORD || 'LaFont2026!Secure',
  dataDir: process.env.DATA_DIR ? path.resolve(process.env.DATA_DIR) : path.resolve(__dirname, '../../data'),
  uploadsDir: process.env.UPLOADS_DIR ? path.resolve(process.env.UPLOADS_DIR) : path.resolve(__dirname, '../../uploads'),
  googleCalendarId: (process.env.GOOGLE_CALENDAR_ID || '').trim(),
  googleServiceAccountEmail: googleServiceAccount.clientEmail,
  googleServiceAccountPrivateKey: googleServiceAccount.privateKey,
  googleCalendarTimeZone: (process.env.GOOGLE_CALENDAR_TIMEZONE || 'America/Bogota').trim(),
  googleCalendarCacheSeconds: Math.max(10, Number(process.env.GOOGLE_CALENDAR_CACHE_SECONDS) || 45),
};
