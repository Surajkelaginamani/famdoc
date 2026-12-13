import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { ActivityLog } from '../models/ActivityLog.js';
import {
  clearAuthCookie,
  normalizeMobile,
  requireAuth,
  setAuthCookie,
  signAuthToken,
} from '../middleware/auth.js';
import { createLoginLimiter } from '../middleware/rateLimit.js';

export function createAuthRouter() {
  const router = Router();
  const loginLimiter = createLoginLimiter();

  router.post('/login', loginLimiter, async (req, res, next) => {
    try {
      const mobile = normalizeMobile(req.body?.mobile);
      const password = String(req.body?.password || '');

      if (!mobile || !password) {
        return res.status(400).json({ error: 'Mobile number or password is not correct' });
      }

      const user = await User.findOne({ mobile }).populate('householdId', 'name');
      if (!user) {
        return res.status(401).json({ error: 'Mobile number or password is not correct' });
      }

      const matched = await bcrypt.compare(password, user.passwordHash);
      if (!matched) {
        return res.status(401).json({ error: 'Mobile number or password is not correct' });
      }

      const token = signAuthToken(user);
      setAuthCookie(res, token);

      return res.json({ user: user.toSafeJSON() });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/me', requireAuth, (req, res) => {
    return res.json({ user: req.user.toSafeJSON() });
  });

  router.post('/logout', (_req, res) => {
    clearAuthCookie(res);
    return res.json({ ok: true });
  });

  router.post('/change-password', requireAuth, async (req, res, next) => {
    try {
      const currentPassword = String(req.body?.currentPassword || '');
      const newPassword = String(req.body?.newPassword || '');

      if (newPassword.length < 8) {
        return res.status(400).json({ error: 'New password must be at least 8 characters long.' });
      }

      if (!req.user.mustChangePassword) {
        const validCurrent = await bcrypt.compare(currentPassword, req.user.passwordHash);
        if (!validCurrent) {
          return res.status(400).json({ error: 'Current password is not correct.' });
        }
      }

      req.user.passwordHash = await bcrypt.hash(newPassword, 12);
      req.user.mustChangePassword = false;
      await req.user.save();

      return res.json({ user: req.user.toSafeJSON(), message: 'Password updated successfully.' });
    } catch (err) {
      return next(err);
    }
  });

  router.patch('/language', requireAuth, async (req, res, next) => {
    try {
      const language = req.body?.language;
      if (!['en', 'kn'].includes(language)) {
        return res.status(400).json({ error: 'Language must be en or kn.' });
      }
      req.user.language = language;
      await req.user.save();
      return res.json({ user: req.user.toSafeJSON() });
    } catch (err) {
      return next(err);
    }
  });

  router.get('/activity', requireAuth, async (req, res, next) => {
    try {
      const logs = await ActivityLog.find({ userId: req.user._id })
        .sort({ timestamp: -1 })
        .limit(50)
        .lean();
      return res.json({ logs });
    } catch (err) {
      return next(err);
    }
  });

  return router;
}
