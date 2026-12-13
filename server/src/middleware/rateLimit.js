import rateLimit from 'express-rate-limit';
import { normalizeMobile } from './auth.js';

export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests. Please wait a few minutes and try again.' },
});

export function createLoginLimiter() {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    standardHeaders: true,
    legacyHeaders: false,
    skipSuccessfulRequests: true,
    keyGenerator: (req) => {
      const mobile = normalizeMobile(req.body?.mobile);
      return mobile ? `mobile:${mobile}` : `ip:${req.ip}`;
    },
    message: {
      error: 'Too many login attempts for this mobile number. Please wait 15 minutes and try again.',
    },
  });
}

export const publicShareLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many requests to this shared link. Please try again later.' },
});
