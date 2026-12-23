import multer from 'multer';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { env } from '../config/env.js';

const ALLOWED_IMAGE_MIME_MAP = {
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const ALLOWED_VIDEO_MIME_MAP = {
  'video/mp4': '.mp4',
  'video/x-m4v': '.mp4',
  'application/mp4': '.mp4',
  'video/webm': '.webm',
  'video/quicktime': '.mov',
};

const ALLOWED_MEDIA_MIME_MAP = {
  ...ALLOWED_IMAGE_MIME_MAP,
  ...ALLOWED_VIDEO_MIME_MAP,
};

const EXT_TO_MIME_MAP = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.m4v': 'video/mp4',
  '.webm': 'video/webm',
  '.mov': 'video/quicktime',
};

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024; // 8 MB
export const MAX_VIDEO_BYTES = 60 * 1024 * 1024; // 60 MB
export const MAX_CHUNK_BYTES = 2 * 1024 * 1024; // 2 MB max per chunk (client sends 750 KB)

export function inferMediaMime(rawMimetype, originalName = '') {
  const mime = String(rawMimetype || '')
    .toLowerCase()
    .split(';')[0]
    .trim();
  if (ALLOWED_MEDIA_MIME_MAP[mime]) {
    return mime;
  }
  if (!mime || mime === 'application/octet-stream') {
    const ext = path.extname(String(originalName || '')).toLowerCase();
    if (EXT_TO_MIME_MAP[ext]) {
      return EXT_TO_MIME_MAP[ext];
    }
  }
  return '';
}

export function getExtensionForMime(mime) {
  return ALLOWED_MEDIA_MIME_MAP[mime] || '.jpg';
}

export function generateSafeMediaFilename(mime) {
  const ext = getExtensionForMime(mime);
  return `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(env.uploadsDir, { recursive: true });
    cb(null, env.uploadsDir);
  },
  filename: (_req, file, cb) => {
    const effectiveMime = inferMediaMime(file.mimetype, file.originalname);
    cb(null, generateSafeMediaFilename(effectiveMime));
  },
});

export const uploadImageMiddleware = multer({
  storage,
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const effectiveMime = inferMediaMime(file.mimetype, file.originalname);
    if (!ALLOWED_IMAGE_MIME_MAP[effectiveMime]) {
      return cb(new Error('UPLOAD_ERROR: Solo se permiten imágenes JPG, PNG o WebP.'));
    }
    file.mimetype = effectiveMime;
    cb(null, true);
  },
});

export const uploadMediaMiddleware = multer({
  storage,
  limits: {
    fileSize: MAX_VIDEO_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const effectiveMime = inferMediaMime(file.mimetype, file.originalname);
    if (!ALLOWED_MEDIA_MIME_MAP[effectiveMime]) {
      return cb(
        new Error(
          'UPLOAD_ERROR: Formato no permitido. Usa imágenes (JPG, PNG, WebP) o videos cortos (MP4, WebM, MOV).'
        )
      );
    }
    file.mimetype = effectiveMime;
    cb(null, true);
  },
});

export const uploadChunkMiddleware = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_CHUNK_BYTES,
    files: 1,
  },
});

/**
 * Magic bytes verification to prevent spoofed file extensions / MIME types
 */
export function verifyImageMagicBytes(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buffer = Buffer.alloc(12);
    const bytesRead = fs.readSync(fd, buffer, 0, 12, 0);
    if (bytesRead < 12) return false;

    // JPEG: FF D8 FF
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    // PNG: 89 50 4E 47 0D 0A 1A 0A
    const isPng =
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47 &&
      buffer[4] === 0x0d &&
      buffer[5] === 0x0a &&
      buffer[6] === 0x1a &&
      buffer[7] === 0x0a;
    // WebP: RIFF....WEBP
    const isWebp =
      buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP';

    return isJpeg || isPng || isWebp;
  } finally {
    fs.closeSync(fd);
  }
}

export function verifyVideoMagicBytes(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buffer = Buffer.alloc(16);
    const bytesRead = fs.readSync(fd, buffer, 0, 16, 0);
    if (bytesRead < 12) return false;

    // ISO Base Media / MP4 / M4V / QuickTime MOV: box header at bytes 4..8
    const boxType = buffer.toString('ascii', 4, 8);
    const isIsoMp4OrMov = [
      'ftyp',
      'moov',
      'mdat',
      'wide',
      'free',
      'skip',
      'pnot',
      'styp',
      'uuid',
    ].includes(boxType);

    // WebM / Matroska EBML header: 1A 45 DF A3
    const isWebm =
      buffer[0] === 0x1a &&
      buffer[1] === 0x45 &&
      buffer[2] === 0xdf &&
      buffer[3] === 0xa3;

    return isIsoMp4OrMov || isWebm;
  } finally {
    fs.closeSync(fd);
  }
}

export function verifyMediaFile(filePath, mimetype, sizeBytes, originalName = '') {
  const effectiveMime = inferMediaMime(mimetype, originalName);

  if (ALLOWED_IMAGE_MIME_MAP[effectiveMime]) {
    if (sizeBytes > MAX_IMAGE_BYTES) {
      return { valid: false, error: 'Las imágenes no deben superar 8 MB.' };
    }
    return verifyImageMagicBytes(filePath)
      ? { valid: true, mediaType: 'image', mime: effectiveMime }
      : { valid: false, error: 'El archivo no corresponde a una imagen válida (JPG, PNG o WebP).' };
  }

  if (ALLOWED_VIDEO_MIME_MAP[effectiveMime]) {
    if (sizeBytes > MAX_VIDEO_BYTES) {
      return { valid: false, error: 'El video corto no debe superar 60 MB.' };
    }
    return verifyVideoMagicBytes(filePath)
      ? { valid: true, mediaType: 'video', mime: effectiveMime }
      : { valid: false, error: 'El archivo no corresponde a un video válido (MP4, WebM o MOV).' };
  }

  return { valid: false, error: 'Formato multimedia no soportado.' };
}

export function removeUploadedFileSafely(publicUrl) {
  if (
    typeof publicUrl !== 'string' ||
    (!publicUrl.startsWith('/uploads/') && !publicUrl.startsWith('/api/uploads/'))
  ) {
    return;
  }
  const filename = path.basename(publicUrl);
  const fullPath = path.resolve(env.uploadsDir, filename);
  if (fullPath.startsWith(env.uploadsDir) && fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}
