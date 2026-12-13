import { Router } from 'express';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';
import { Document, FOLDERS, VISIBILITIES } from '../models/Document.js';
import { ShareLink } from '../models/ShareLink.js';
import { User } from '../models/User.js';
import { AccessRequest } from '../models/AccessRequest.js';
import { requireAuth } from '../middleware/auth.js';
import { uploadMiddleware } from '../middleware/upload.js';
import { validateUploadedFile } from '../utils/fileValidation.js';
import { buildAccessibleFilter, canModifyDocument, resolveDocumentAccessGrant } from '../utils/permissions.js';
import { logActivity } from '../utils/activity.js';
import {
  deleteObject,
  getSignedDownloadUrl,
  readLocalObject,
  uploadObject,
  verifyLocalBlobSignature,
} from '../config/storage.js';

const router = Router();

function getBaseUrl(req) {
  return `${req.protocol}://${req.get('host')}`;
}

function escapeRegex(str) {
  return String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

// Signed local blob download route (used only when STORAGE_DRIVER=local in dev/test)
router.get('/local-blob', async (req, res) => {
  try {
    const { key, exp, filename, mimeType, download, sig } = req.query;
    const valid = verifyLocalBlobSignature({ key, exp, filename, download, sig });
    if (!valid) {
      return res.status(403).json({ error: 'Download link expired or invalid.' });
    }

    const buffer = await readLocalObject(String(key));
    const safeName = String(filename || 'document').replace(/["\\/\r\n]/g, '_');
    const disposition = download === '1' ? `attachment; filename="${safeName}"` : `inline; filename="${safeName}"`;

    res.setHeader('Content-Type', String(mimeType || 'application/octet-stream'));
    res.setHeader('Content-Disposition', disposition);
    res.setHeader('Cache-Control', 'no-store');
    return res.send(buffer);
  } catch {
    return res.status(404).json({ error: 'Document file not found.' });
  }
});

// Get expiring documents (within 30 days) for current user
router.get('/expiring', requireAuth, async (req, res, next) => {
  try {
    const now = new Date();
    const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

    const docs = await Document.find({
      ownerId: req.user._id,
      deletedAt: null,
      expiryDate: { $gte: now, $lte: thirtyDaysLater },
    })
      .sort({ expiryDate: 1 })
      .lean();

    const reminders = docs.map((doc) => ({
      ...doc,
      daysRemaining: Math.max(0, Math.ceil((new Date(doc.expiryDate) - now) / (1000 * 60 * 60 * 24))),
    }));

    return res.json({ reminders });
  } catch (err) {
    return next(err);
  }
});

// Upload document
router.post('/', requireAuth, uploadMiddleware.single('file'), async (req, res, next) => {
  try {
    const check = validateUploadedFile(req.file);
    if (!check.valid) {
      return res.status(400).json({ error: check.error });
    }

    const title = String(req.body?.title || '').trim() || path.parse(req.file.originalname).name || 'Untitled Document';
    const folder = FOLDERS.includes(req.body?.folder) ? req.body.folder : 'Other';
    const visibility = VISIBILITIES.includes(req.body?.visibility) ? req.body.visibility : 'private';

    let tags = [];
    if (req.body?.tags) {
      tags = String(req.body.tags)
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 15);
    }

    let expiryDate = null;
    if (req.body?.expiryDate) {
      const parsed = new Date(req.body.expiryDate);
      if (!Number.isNaN(parsed.getTime())) {
        expiryDate = parsed;
      }
    }

    const householdId = req.user.householdId?._id || req.user.householdId;
    const storageKey = `vault/${String(householdId)}/${uuidv4()}${check.extension}`;

    await uploadObject({
      key: storageKey,
      buffer: req.file.buffer,
      mimeType: check.mimeType,
    });

    const doc = await Document.create({
      title: title.slice(0, 160),
      folder,
      tags,
      ownerId: req.user._id,
      householdId,
      visibility,
      storageKey,
      originalFilename: req.file.originalname || `${title}${check.extension}`,
      mimeType: check.mimeType,
      size: req.file.size,
      expiryDate,
    });

    await logActivity({
      userId: req.user._id,
      documentId: doc._id,
      action: 'upload',
      documentTitle: doc.title,
    });

    const populated = await Document.findById(doc._id)
      .populate('ownerId', 'name mobile')
      .populate('householdId', 'name')
      .lean();

    return res.status(201).json({ document: populated });
  } catch (err) {
    return next(err);
  }
});

// List documents with scope, folder, visibility, search filters
router.get('/', requireAuth, async (req, res, next) => {
  try {
    const scope = String(req.query?.scope || 'all');
    const folder = String(req.query?.folder || '');
    const visibility = String(req.query?.visibility || '');
    const search = String(req.query?.search || '').trim();

    let baseFilter;
    if (scope === 'trash') {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
      baseFilter = {
        ownerId: req.user._id,
        deletedAt: { $ne: null, $gte: thirtyDaysAgo },
      };
    } else {
      baseFilter = {
        ...buildAccessibleFilter(req.user, scope),
        deletedAt: null,
      };
    }

    const query = { ...baseFilter };

    if (folder && FOLDERS.includes(folder)) {
      query.folder = folder;
    }

    if (visibility && VISIBILITIES.includes(visibility)) {
      query.visibility = visibility;
    }

    if (search) {
      const regex = new RegExp(escapeRegex(search), 'i');
      const matchingOwners = await User.find({ name: regex }).select('_id').lean();
      const ownerIds = matchingOwners.map((u) => u._id);

      query.$and = [
        ...(query.$and || []),
        {
          $or: [
            { title: regex },
            { folder: regex },
            { tags: regex },
            ...(ownerIds.length > 0 ? [{ ownerId: { $in: ownerIds } }] : []),
          ],
        },
      ];
    }

    const documentsRaw = await Document.find(query)
      .populate('ownerId', 'name mobile')
      .populate('householdId', 'name')
      .sort({ createdAt: -1 })
      .lean();

    const nonOwnedIds = documentsRaw
      .filter((d) => String(d.ownerId?._id || d.ownerId) !== String(req.user._id))
      .map((d) => d._id);

    const requestByDocId = {};
    if (nonOwnedIds.length > 0) {
      const reqs = await AccessRequest.find({
        requesterId: req.user._id,
        documentId: { $in: nonOwnedIds },
      }).lean();
      for (const r of reqs) {
        requestByDocId[String(r.documentId)] = r.status;
      }
    }

    const documents = documentsRaw.map((d) => {
      const isOwner = String(d.ownerId?._id || d.ownerId) === String(req.user._id);
      return {
        ...d,
        accessGrant: isOwner ? 'owner' : requestByDocId[String(d._id)] || 'none',
      };
    });

    // Folder counts for the active scope (ignoring folder filter so folder tiles always show totals)
    const countMatch = { ...baseFilter };
    const folderCountsRaw = await Document.aggregate([
      { $match: countMatch },
      { $group: { _id: '$folder', count: { $sum: 1 } } },
    ]);

    const folderCounts = {};
    for (const f of FOLDERS) folderCounts[f] = 0;
    for (const row of folderCountsRaw) {
      folderCounts[row._id] = row.count;
    }

    return res.json({ documents, folderCounts });
  } catch (err) {
    return next(err);
  }
});

// Get 5-minute signed download URL
router.get('/:id/download', requireAuth, async (req, res, next) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc || doc.deletedAt) {
      return res.status(404).json({ error: 'Document not found.' });
    }

    const { allowed, grant, requestDoc } = await resolveDocumentAccessGrant(req.user, doc);
    if (!allowed) {
      return res.status(403).json({
        error:
          doc.visibility === 'private'
            ? 'You do not have permission to open this document.'
            : 'Please request access from the document owner before opening this document.',
      });
    }

    const mode = req.query?.mode === 'view' ? 'view' : 'download';
    const url = await getSignedDownloadUrl({
      key: doc.storageKey,
      filename: doc.originalFilename || doc.title,
      mimeType: doc.mimeType,
      download: mode === 'download',
      baseUrl: getBaseUrl(req),
    });

    if (grant === 'once' && requestDoc) {
      requestDoc.status = 'used';
      await requestDoc.save();
    }

    await logActivity({
      userId: req.user._id,
      documentId: doc._id,
      action: mode,
      documentTitle: doc.title,
    });

    return res.json({
      url,
      expiresInSeconds: 300,
      mimeType: doc.mimeType,
      filename: doc.originalFilename || doc.title,
    });
  } catch (err) {
    return next(err);
  }
});

// Update document details (owner only)
router.patch('/:id', requireAuth, async (req, res, next) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc || doc.deletedAt) {
      return res.status(404).json({ error: 'Document not found.' });
    }

    if (!canModifyDocument(req.user, doc)) {
      return res.status(403).json({ error: 'Only the document owner can edit this document.' });
    }

    if (typeof req.body?.title === 'string' && req.body.title.trim()) {
      doc.title = req.body.title.trim().slice(0, 160);
    }
    if (req.body?.folder && FOLDERS.includes(req.body.folder)) {
      doc.folder = req.body.folder;
    }
    if (req.body?.visibility && VISIBILITIES.includes(req.body.visibility)) {
      doc.visibility = req.body.visibility;
    }
    if (Array.isArray(req.body?.tags)) {
      doc.tags = req.body.tags.map((t) => String(t).trim()).filter(Boolean).slice(0, 15);
    } else if (typeof req.body?.tags === 'string') {
      doc.tags = req.body.tags
        .split(',')
        .map((t) => t.trim())
        .filter(Boolean)
        .slice(0, 15);
    }
    if (req.body?.expiryDate === null || req.body?.expiryDate === '') {
      doc.expiryDate = null;
    } else if (req.body?.expiryDate) {
      const parsed = new Date(req.body.expiryDate);
      if (!Number.isNaN(parsed.getTime())) {
        doc.expiryDate = parsed;
      }
    }

    await doc.save();

    await logActivity({
      userId: req.user._id,
      documentId: doc._id,
      action: 'update',
      documentTitle: doc.title,
    });

    const populated = await Document.findById(doc._id)
      .populate('ownerId', 'name mobile')
      .populate('householdId', 'name')
      .lean();

    return res.json({ document: populated });
  } catch (err) {
    return next(err);
  }
});

// Soft delete (30-day restore window)
router.delete('/:id', requireAuth, async (req, res, next) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc || doc.deletedAt) {
      return res.status(404).json({ error: 'Document not found.' });
    }

    if (!canModifyDocument(req.user, doc)) {
      return res.status(403).json({ error: 'Only the document owner can delete this document.' });
    }

    doc.deletedAt = new Date();
    await doc.save();

    await logActivity({
      userId: req.user._id,
      documentId: doc._id,
      action: 'delete',
      documentTitle: doc.title,
    });

    return res.json({ ok: true, message: 'Moved to Trash. You can restore it within 30 days.' });
  } catch (err) {
    return next(err);
  }
});

// Restore soft-deleted document
router.post('/:id/restore', requireAuth, async (req, res, next) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc || !doc.deletedAt) {
      return res.status(404).json({ error: 'Deleted document not found.' });
    }

    if (!canModifyDocument(req.user, doc)) {
      return res.status(403).json({ error: 'Only the document owner can restore this document.' });
    }

    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    if (doc.deletedAt < thirtyDaysAgo) {
      return res.status(410).json({ error: 'The 30-day restore window has expired.' });
    }

    doc.deletedAt = null;
    await doc.save();

    await logActivity({
      userId: req.user._id,
      documentId: doc._id,
      action: 'restore',
      documentTitle: doc.title,
    });

    return res.json({ document: doc });
  } catch (err) {
    return next(err);
  }
});

// Permanent delete
router.delete('/:id/permanent', requireAuth, async (req, res, next) => {
  try {
    const doc = await Document.findById(req.params.id);
    if (!doc) {
      return res.status(404).json({ error: 'Document not found.' });
    }

    if (!canModifyDocument(req.user, doc)) {
      return res.status(403).json({ error: 'Only the document owner can delete this document.' });
    }

    await deleteObject(doc.storageKey);
    await ShareLink.deleteMany({ documentId: doc._id });
    await Document.deleteOne({ _id: doc._id });

    return res.json({ ok: true });
  } catch (err) {
    return next(err);
  }
});

export default router;
