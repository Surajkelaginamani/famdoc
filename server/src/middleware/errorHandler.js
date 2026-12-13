import multer from 'multer';
import { env } from '../config/env.js';

export function errorHandler(err, _req, res, _next) {
  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'File is larger than 25 MB limit.' });
    }
    return res.status(400).json({ error: 'File upload failed. Please try again.' });
  }

  if (err?.name === 'ValidationError') {
    const first = Object.values(err.errors || {})[0];
    return res.status(400).json({ error: first?.message || 'Invalid input provided.' });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({ error: 'Invalid identifier format.' });
  }

  if (err?.code === 11000) {
    return res.status(409).json({ error: 'A record with this value already exists.' });
  }

  if (!env.isTest) {
    console.error('Unhandled error:', err);
  }

  return res.status(err?.status || 500).json({
    error: err?.publicMessage || 'Something went wrong. Please try again.',
  });
}
