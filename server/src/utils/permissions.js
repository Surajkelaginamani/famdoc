import { AccessRequest } from '../models/AccessRequest.js';

export function canReadDocument(user, doc) {
  if (!user || !doc) return false;
  const userId = String(user._id);
  const docOwnerId = String(doc.ownerId?._id || doc.ownerId);

  if (doc.visibility === 'private') {
    // Strict rule: private documents are ONLY readable by their owner, never by admin or anyone else.
    return docOwnerId === userId;
  }

  if (doc.visibility === 'household') {
    const userHousehold = String(user.householdId?._id || user.householdId);
    const docHousehold = String(doc.householdId?._id || doc.householdId);
    return docOwnerId === userId || userHousehold === docHousehold;
  }

  if (doc.visibility === 'family') {
    return true;
  }

  return false;
}

export async function resolveDocumentAccessGrant(user, doc) {
  if (!user || !doc) return { allowed: false, grant: 'none', requestDoc: null };
  const userId = String(user._id);
  const docOwnerId = String(doc.ownerId?._id || doc.ownerId);

  if (docOwnerId === userId) {
    return { allowed: true, grant: 'owner', requestDoc: null };
  }

  if (doc.visibility === 'private' || !canReadDocument(user, doc)) {
    return { allowed: false, grant: 'none', requestDoc: null };
  }

  const requestDoc = await AccessRequest.findOne({
    documentId: doc._id,
    requesterId: user._id,
  });

  if (!requestDoc) {
    return { allowed: false, grant: 'none', requestDoc: null };
  }

  if (requestDoc.status === 'always' || requestDoc.status === 'once') {
    return { allowed: true, grant: requestDoc.status, requestDoc };
  }

  return { allowed: false, grant: requestDoc.status, requestDoc };
}

export function canModifyDocument(user, doc) {
  if (!user || !doc) return false;
  const userId = String(user._id);
  const docOwnerId = String(doc.ownerId?._id || doc.ownerId);
  return docOwnerId === userId;
}

export function canShareDocument(user, doc) {
  if (!user || !doc) return false;
  const userId = String(user._id);
  const docOwnerId = String(doc.ownerId?._id || doc.ownerId);

  if (doc.visibility === 'private') {
    return docOwnerId === userId;
  }

  return canReadDocument(user, doc);
}

export function buildAccessibleFilter(user, scope = 'all') {
  const userId = user._id;
  const householdId = user.householdId?._id || user.householdId;

  if (scope === 'mine') {
    return { ownerId: userId };
  }

  if (scope === 'family') {
    return {
      $or: [
        { visibility: 'family' },
        { visibility: 'household', householdId },
      ],
    };
  }

  return {
    $or: [
      { ownerId: userId },
      { visibility: 'household', householdId },
      { visibility: 'family' },
    ],
  };
}
