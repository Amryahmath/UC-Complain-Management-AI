import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import { UPLOAD } from '@uc/shared';
import { env } from '../lib/env.js';
import { ApiError } from '../lib/http.js';

const complaintDir = path.join(env.uploadDir, 'complaints');
fs.mkdirSync(complaintDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, complaintDir),
  filename: (req, file, cb) => {
    // Never trust the client filename on disk — it can carry path traversal or
    // a second extension. Keep only a sanitised extension and randomise the stem.
    const ext = path.extname(file.originalname).toLowerCase().slice(0, 5).replace(/[^a-z0-9.]/g, '');
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString('hex')}${ext || '.jpg'}`);
  },
});

export const uploadComplaintImages = multer({
  storage,
  limits: { fileSize: UPLOAD.MAX_FILE_BYTES, files: UPLOAD.MAX_FILES },
  fileFilter: (req, file, cb) => {
    if (!UPLOAD.ALLOWED_MIME.includes(file.mimetype)) {
      return cb(ApiError.badRequest('Only JPG, PNG and WebP images are allowed'));
    }
    cb(null, true);
  },
}).array('images', UPLOAD.MAX_FILES);

/** Public URL for a stored file, matching the /uploads static mount. */
export const publicUrl = (filename) => `/uploads/complaints/${filename}`;

/** Best-effort cleanup when a request fails after files have landed on disk. */
export async function removeFiles(files = []) {
  await Promise.all(
    files.map((file) => fs.promises.unlink(file.path).catch(() => {})),
  );
}
