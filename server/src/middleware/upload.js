import multer from 'multer';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { env } from '../config/env.js';

const ALLOWED_MIME_MAP = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(env.uploadsDir, { recursive: true });
    cb(null, env.uploadsDir);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_MAP[file.mimetype] || '.jpg';
    const randomName = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${ext}`;
    cb(null, randomName);
  },
});

export const uploadImageMiddleware = multer({
  storage,
  limits: {
    fileSize: 8 * 1024 * 1024, // 8 MB max
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_MIME_MAP[file.mimetype]) {
      return cb(new Error('UPLOAD_ERROR: Solo se permiten imágenes JPG, PNG o WebP.'));
    }
    cb(null, true);
  },
});

/**
 * Magic bytes verification to prevent spoofed file extensions / MIME types
 */
export function verifyImageMagicBytes(filePath) {
  const fd = fs.openSync(filePath, 'r');
  try {
    const buffer = Buffer.alloc(12);
    fs.readSync(fd, buffer, 0, 12, 0);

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

export function removeUploadedFileSafely(publicUrl) {
  if (typeof publicUrl !== 'string' || !publicUrl.startsWith('/uploads/')) return;
  const filename = path.basename(publicUrl);
  const fullPath = path.resolve(env.uploadsDir, filename);
  if (fullPath.startsWith(env.uploadsDir) && fs.existsSync(fullPath)) {
    fs.unlinkSync(fullPath);
  }
}
