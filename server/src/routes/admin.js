import { Router } from 'express';
import crypto from 'crypto';
import bcrypt from 'bcryptjs';
import { Household } from '../models/Household.js';
import { User } from '../models/User.js';
import { Document } from '../models/Document.js';
import { normalizeMobile, requireAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(requireAuth, requireRole('admin'));

function generateTemporaryPassword() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = 'Kfv-';
  for (let i = 0; i < 8; i += 1) {
    const idx = crypto.randomInt(0, chars.length);
    code += chars[idx];
    if (i === 3) code += '-';
  }
  return code;
}

// Overview: households, members, and aggregate storage per household (NEVER exposes private documents)
router.get('/overview', async (_req, res, next) => {
  try {
    const [households, users, storageAgg] = await Promise.all([
      Household.find().sort({ createdAt: 1 }).lean(),
      User.find()
        .select('_id name mobile householdId role language mustChangePassword createdAt')
        .populate('householdId', 'name')
        .sort({ createdAt: 1 })
        .lean(),
      Document.aggregate([
        { $match: { deletedAt: null } },
        {
          $group: {
            _id: '$householdId',
            totalBytes: { $sum: '$size' },
            documentCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const storageByHousehold = {};
    for (const row of storageAgg) {
      storageByHousehold[String(row._id)] = {
        totalBytes: row.totalBytes,
        documentCount: row.documentCount,
      };
    }

    const enrichedHouseholds = households.map((h) => ({
      ...h,
      storageBytes: storageByHousehold[String(h._id)]?.totalBytes || 0,
      documentCount: storageByHousehold[String(h._id)]?.documentCount || 0,
      memberCount: users.filter((u) => String(u.householdId?._id || u.householdId) === String(h._id)).length,
    }));

    return res.json({
      households: enrichedHouseholds,
      users,
    });
  } catch (err) {
    return next(err);
  }
});

// Add household
router.post('/households', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const description = String(req.body?.description || '').trim();

    if (!name) {
      return res.status(400).json({ error: 'Household name is required.' });
    }

    const household = await Household.create({ name, description });
    return res.status(201).json({ household });
  } catch (err) {
    return next(err);
  }
});

// Add family member
router.post('/users', async (req, res, next) => {
  try {
    const name = String(req.body?.name || '').trim();
    const mobile = normalizeMobile(req.body?.mobile);
    const householdId = req.body?.householdId;
    const role = ['admin', 'head', 'member'].includes(req.body?.role) ? req.body.role : 'member';
    const rawPassword = String(req.body?.password || '').trim();

    if (!name || !mobile || mobile.length < 10 || !householdId) {
      return res.status(400).json({ error: 'Name, valid mobile number, and household are required.' });
    }

    const household = await Household.findById(householdId);
    if (!household) {
      return res.status(404).json({ error: 'Selected household does not exist.' });
    }

    if (rawPassword && rawPassword.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters long.' });
    }

    const temporaryPassword = rawPassword || generateTemporaryPassword();
    const passwordHash = await bcrypt.hash(temporaryPassword, 12);

    const user = await User.create({
      name,
      mobile,
      passwordHash,
      householdId,
      role,
      mustChangePassword: true,
    });

    const populated = await User.findById(user._id)
      .select('_id name mobile householdId role language mustChangePassword createdAt')
      .populate('householdId', 'name')
      .lean();

    return res.status(201).json({
      user: populated,
      temporaryPassword,
    });
  } catch (err) {
    return next(err);
  }
});

// Reset member password (generates temporary password that must be changed at first login)
router.post('/users/:id/reset-password', async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Member not found.' });
    }

    const temporaryPassword = generateTemporaryPassword();
    user.passwordHash = await bcrypt.hash(temporaryPassword, 12);
    user.mustChangePassword = true;
    await user.save();

    return res.json({
      ok: true,
      temporaryPassword,
      user: user.toSafeJSON(),
    });
  } catch (err) {
    return next(err);
  }
});

// Delete a member account (cannot delete your own admin account)
router.delete('/users/:id', async (req, res, next) => {
  try {
    if (String(req.params.id) === String(req.user._id)) {
      return res.status(400).json({ error: 'You cannot delete your own active admin account.' });
    }

    const user = await User.findById(req.params.id);
    if (!user) {
      return res.status(404).json({ error: 'Member not found.' });
    }

    await User.deleteOne({ _id: user._id });
    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
