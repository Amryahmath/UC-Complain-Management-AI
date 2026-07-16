import multer from 'multer';
import { ApiError } from '../lib/http.js';
import { isProd } from '../lib/env.js';

export function notFound(req, res) {
  res.status(404).json({ error: `Route not found: ${req.method} ${req.originalUrl}` });
}

// eslint-disable-next-line no-unused-vars -- Express identifies error handlers by arity.
export function errorHandler(err, req, res, next) {
  if (err instanceof ApiError) {
    return res.status(err.status).json({ error: err.message, details: err.details });
  }

  if (err instanceof multer.MulterError) {
    const message =
      err.code === 'LIMIT_FILE_SIZE'
        ? 'Image is too large (max 5MB)'
        : err.code === 'LIMIT_FILE_COUNT'
          ? 'Too many images (max 5)'
          : 'Image upload failed';
    return res.status(400).json({ error: message });
  }

  // Prisma unique-constraint violation.
  if (err.code === 'P2002') {
    const field = err.meta?.target?.[0] || 'value';
    return res.status(409).json({ error: `That ${field} is already in use` });
  }
  if (err.code === 'P2025') {
    return res.status(404).json({ error: 'Record not found' });
  }

  console.error('Unhandled error:', err);
  res.status(500).json({
    error: 'Something went wrong on our end',
    ...(isProd ? {} : { detail: err.message }),
  });
}
