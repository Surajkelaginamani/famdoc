import { Router } from 'express';
import { AccessRequest } from '../models/AccessRequest.js';
import { Document } from '../models/Document.js';
import { requireAuth } from '../middleware/auth.js';
import { canReadDocument } from '../utils/permissions.js';

const router = Router();

// Request access to view a household/family shared document
router.post('/', requireAuth, async (req, res, next) => {
  try {
    const { documentId } = req.body || {};
    if (!documentId) {
      return res.status(400).json({ error: 'Document ID is required.' });
    }

    const doc = await Document.findById(documentId);
    if (!doc || doc.deletedAt) {
      return res.status(404).json({ error: 'Document not found.' });
    }

    if (!canReadDocument(req.user, doc)) {
      return res.status(403).json({ error: 'You cannot request access to this document.' });
    }

    if (String(doc.ownerId) === String(req.user._id)) {
      return res.status(400).json({ error: 'You already own this document.' });
    }

    const existing = await AccessRequest.findOne({
      documentId: doc._id,
      requesterId: req.user._id,
    });

    if (existing && existing.status === 'always') {
      return res.json({ request: existing });
    }

    if (existing && existing.status === 'once') {
      return res.json({ request: existing });
    }

    const request = await AccessRequest.findOneAndUpdate(
      { documentId: doc._id, requesterId: req.user._id },
      {
        $set: {
          ownerId: doc.ownerId,
          status: 'pending',
          respondedAt: null,
        },
      },
      { upsert: true, new: true }
    );

    return res.status(201).json({ request });
  } catch (err) {
    return next(err);
  }
});

// List incoming pending access requests for the logged-in document owner
router.get('/incoming', requireAuth, async (req, res, next) => {
  try {
    const requests = await AccessRequest.find({
      ownerId: req.user._id,
      status: 'pending',
    })
      .populate('documentId', 'title folder visibility')
      .populate('requesterId', 'name mobile')
      .sort({ updatedAt: -1 })
      .lean();

    const validRequests = requests.filter((r) => r.documentId && r.requesterId);
    return res.json({ requests: validRequests });
  } catch (err) {
    return next(err);
  }
});

// Owner responds: allow once, allow always, or decline
router.patch('/:id/respond', requireAuth, async (req, res, next) => {
  try {
    const decision = req.body?.decision;
    if (!['once', 'always', 'denied'].includes(decision)) {
      return res.status(400).json({ error: 'Decision must be once, always, or denied.' });
    }

    const accessReq = await AccessRequest.findById(req.params.id);
    if (!accessReq) {
      return res.status(404).json({ error: 'Access request not found.' });
    }

    if (String(accessReq.ownerId) !== String(req.user._id)) {
      return res.status(403).json({ error: 'Only the document owner can approve or decline requests.' });
    }

    accessReq.status = decision;
    accessReq.respondedAt = new Date();
    await accessReq.save();

    return res.json({ request: accessReq });
  } catch (err) {
    return next(err);
  }
});

export default router;
