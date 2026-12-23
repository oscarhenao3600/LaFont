import { spawn } from 'child_process';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { verifyVideoMagicBytes } from '../middleware/upload.js';

let cachedFfmpegPath = undefined;

async function resolveFfmpegPath() {
  if (cachedFfmpegPath !== undefined) return cachedFfmpegPath;

  const envPath = (process.env.FFMPEG_PATH || '').trim();
  if (envPath && fs.existsSync(envPath)) {
    cachedFfmpegPath = envPath;
    return cachedFfmpegPath;
  }

  try {
    const mod = await import('ffmpeg-static');
    const candidate = mod?.default || '';
    if (candidate && fs.existsSync(candidate)) {
      cachedFfmpegPath = candidate;
      return cachedFfmpegPath;
    }
  } catch {
    // ffmpeg-static not installed or unavailable on this host
  }

  cachedFfmpegPath = '';
  return cachedFfmpegPath;
}

/**
 * Automatically transcodes any uploaded video (including iPhone .mov / HEVC H.265 / 10-bit HDR / 4K)
 * into a lightweight, universally playable MP4 (H.264 Main yuv420p + AAC + faststart).
 * Gracefully falls back to the original verified file if FFmpeg is unavailable or fails.
 */
export async function optimizeUploadedVideo(inputPath, uploadsDir) {
  const originalFilename = path.basename(inputPath);
  const ffmpegBin = await resolveFfmpegPath();

  if (!ffmpegBin) {
    console.warn('[VIDEO_TRANSCODE] FFmpeg binary unavailable; keeping original uploaded video.');
    return { filename: originalFilename, converted: false };
  }

  const outputFilename = `${Date.now()}-${crypto.randomBytes(12).toString('hex')}.mp4`;
  const outputPath = path.join(uploadsDir, outputFilename);

  const args = [
    '-y',
    '-i',
    inputPath,
    '-c:v',
    'libx264',
    '-preset',
    'veryfast',
    '-profile:v',
    'main',
    '-level',
    '4.0',
    '-pix_fmt',
    'yuv420p',
    '-crf',
    '24',
    '-vf',
    "scale=w='min(1920,iw)':h='min(1920,ih)':force_original_aspect_ratio=decrease:force_divisible_by=2",
    '-c:a',
    'aac',
    '-b:a',
    '128k',
    '-ac',
    '2',
    '-movflags',
    '+faststart',
    '-max_muxing_queue_size',
    '1024',
    outputPath,
  ];

  const TIMEOUT_MS = 120_000;

  try {
    await new Promise((resolve, reject) => {
      const child = spawn(ffmpegBin, args, {
        stdio: ['ignore', 'ignore', 'pipe'],
        windowsHide: true,
      });

      let stderrTail = '';
      child.stderr.on('data', (chunk) => {
        stderrTail = (stderrTail + chunk.toString('utf8')).slice(-1500);
      });

      const timer = setTimeout(() => {
        try {
          child.kill('SIGKILL');
        } catch {
          // ignore
        }
        reject(new Error('FFmpeg transcoding timed out'));
      }, TIMEOUT_MS);

      child.on('error', (err) => {
        clearTimeout(timer);
        reject(err);
      });

      child.on('close', (code) => {
        clearTimeout(timer);
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`FFmpeg exited with code ${code}: ${stderrTail.slice(-300)}`));
        }
      });
    });

    const stats = fs.existsSync(outputPath) ? fs.statSync(outputPath) : null;
    if (!stats || stats.size < 1024 || !verifyVideoMagicBytes(outputPath)) {
      throw new Error('Transcoded MP4 failed integrity validation');
    }

    try {
      if (fs.existsSync(inputPath) && inputPath !== outputPath) {
        fs.unlinkSync(inputPath);
      }
    } catch {
      // non-blocking cleanup
    }

    return { filename: outputFilename, converted: true };
  } catch (err) {
    console.warn('[VIDEO_TRANSCODE] Fallback to original video:', err?.message || err);
    try {
      if (fs.existsSync(outputPath)) {
        fs.unlinkSync(outputPath);
      }
    } catch {
      // ignore cleanup error
    }
    return { filename: originalFilename, converted: false };
  }
}
