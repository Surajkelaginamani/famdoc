import { Router } from 'express';
import crypto from 'crypto';
import { Document } from '../models/Document.js';
import { ShareLink } from '../models/ShareLink.js';
import { requireAuth } from '../middleware/auth.js';
import { publicShareLimiter } from '../middleware/rateLimit.js';
import { canShareDocument, resolveDocumentAccessGrant } from '../utils/permissions.js';
import { logActivity } from '../utils/activity.js';
import { getSignedDownloadUrl } from '../config/storage.js';

const router = Router();

function getBaseUrl(req) {
  return `${req.protocol}://${req.get('host')}`;
}

// Create a 24-hour expiring share link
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

    const { grant } = await resolveDocumentAccessGrant(req.user, doc);
    if (!canShareDocument(req.user, doc) || (grant !== 'owner' && grant !== 'always')) {
      return res.status(403).json({
        error: 'Only the document owner or permanently approved family members can share this document.',
      });
    }

    const token = crypto.randomBytes(24).toString('base64url');
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000);

    const shareLink = await ShareLink.create({
      documentId: doc._id,
      token,
      expiresAt,
      createdBy: req.user._id,
    });

    await logActivity({
      userId: req.user._id,
      documentId: doc._id,
      action: 'share',
      documentTitle: doc.title,
    });

    return res.status(201).json({
      shareLink: {
        _id: shareLink._id,
        token: shareLink.token,
        expiresAt: shareLink.expiresAt,
        revoked: shareLink.revoked,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// List share links created by current user
router.get('/mine', requireAuth, async (req, res, next) => {
  try {
    const links = await ShareLink.find({ createdBy: req.user._id })
      .populate('documentId', 'title folder')
      .sort({ createdAt: -1 })
      .limit(30)
      .lean();
    return res.json({ links });
  } catch (err) {
    return next(err);
  }
});

// Revoke / turn off a share link
router.patch('/:id/revoke', requireAuth, async (req, res, next) => {
  try {
    const link = await ShareLink.findById(req.params.id).populate('documentId');
    if (!link) {
      return res.status(404).json({ error: 'Share link not found.' });
    }

    const isCreator = String(link.createdBy) === String(req.user._id);
    const isDocOwner = link.documentId && String(link.documentId.ownerId) === String(req.user._id);
    if (!isCreator && !isDocOwner) {
      return res.status(403).json({ error: 'You cannot turn off this share link.' });
    }

    link.revoked = true;
    await link.save();

    await logActivity({
      userId: req.user._id,
      documentId: link.documentId?._id || null,
      action: 'revoke_share',
      documentTitle: link.documentId?.title || '',
    });

    return res.json({ ok: true, link });
  } catch (err) {
    return next(err);
  }
});

// Public share metadata (no auth, rate-limited)
router.get('/public/:token', publicShareLimiter, async (req, res, next) => {
  try {
    const link = await ShareLink.findOne({ token: req.params.token }).populate('documentId');
    if (!link || link.revoked || link.expiresAt <= new Date()) {
      return res.status(410).json({ error: 'This share link has expired or been turned off.' });
    }

    const doc = link.documentId;
    if (!doc || doc.deletedAt) {
      return res.status(404).json({ error: 'This document is no longer available.' });
    }

    return res.json({
      document: {
        title: doc.title,
        folder: doc.folder,
        mimeType: doc.mimeType,
        size: doc.size,
        expiresAt: link.expiresAt,
      },
    });
  } catch (err) {
    return next(err);
  }
});

// Public share signed download URL (no auth, rate-limited)
router.get('/public/:token/download', publicShareLimiter, async (req, res, next) => {
  try {
    const link = await ShareLink.findOne({ token: req.params.token }).populate('documentId');
    if (!link || link.revoked || link.expiresAt <= new Date()) {
      return res.status(410).json({ error: 'This share link has expired or been turned off.' });
    }

    const doc = link.documentId;
    if (!doc || doc.deletedAt) {
      return res.status(404).json({ error: 'This document is no longer available.' });
    }

    const url = await getSignedDownloadUrl({
      key: doc.storageKey,
      filename: doc.originalFilename || doc.title,
      mimeType: doc.mimeType,
      download: true,
      baseUrl: getBaseUrl(req),
    });

    await logActivity({
      userId: link.createdBy,
      documentId: doc._id,
      action: 'public_download',
      documentTitle: doc.title,
    });

    return res.json({
      url,
      expiresInSeconds: 300,
    });
  } catch (err) {
    return next(err);
  }
});

export default router;
