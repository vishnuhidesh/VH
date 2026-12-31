import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { AppError } from '../utils/errors.js';

const ALLOWED_MIME_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp']
]);

export function ensureUploadDir() {
  if (!fs.existsSync(env.uploadDir)) {
    fs.mkdirSync(env.uploadDir, { recursive: true });
  }
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    try {
      ensureUploadDir();
      cb(null, env.uploadDir);
    } catch (err) {
      cb(err);
    }
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TYPES.get(file.mimetype);
    if (!ext) {
      return cb(new AppError('Only JPEG, PNG, and WebP images are permitted.', 400));
    }
    const name = `${Date.now()}-${crypto.randomUUID()}${ext}`;
    return cb(null, name);
  }
});

export const imageUpload = multer({
  storage,
  limits: {
    fileSize: env.maxUploadSizeMb * 1024 * 1024,
    files: 1
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const allowedExts = ['.jpg', '.jpeg', '.png', '.webp'];
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !allowedExts.includes(ext)) {
      return cb(
        new AppError('Unsupported file type. Upload PNG, JPEG, or WebP images only (SVG is disallowed).', 400)
      );
    }
    return cb(null, true);
  }
});
