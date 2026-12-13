import { ActivityLog } from '../models/ActivityLog.js';

export async function logActivity({ userId, documentId = null, action, documentTitle = '' }) {
  try {
    await ActivityLog.create({
      userId,
      documentId,
      action,
      documentTitle,
      timestamp: new Date(),
    });
  } catch (err) {
    // Never fail a user request if audit logging fails unexpectedly
    console.error('ActivityLog error:', err.message);
  }
}
