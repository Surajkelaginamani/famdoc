import cron from 'node-cron';
import { Document } from '../models/Document.js';
import { dispatchExpiryNotification } from '../utils/notifications.js';

export async function runExpiryReminderCheck() {
  const now = new Date();
  const thirtyDaysLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
  const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

  const expiringDocs = await Document.find({
    deletedAt: null,
    expiryDate: { $gte: now, $lte: thirtyDaysLater },
    $or: [{ lastReminderSentAt: null }, { lastReminderSentAt: { $lt: oneDayAgo } }],
  }).populate('ownerId', 'name mobile');

  let processed = 0;
  for (const doc of expiringDocs) {
    if (!doc.ownerId) continue;
    const daysRemaining = Math.max(0, Math.ceil((doc.expiryDate - now) / (1000 * 60 * 60 * 24)));
    await dispatchExpiryNotification({
      owner: doc.ownerId,
      doc,
      daysRemaining,
    });
    doc.lastReminderSentAt = now;
    await doc.save();
    processed += 1;
  }

  return { processed };
}

export function startExpiryReminderJob() {
  // Run daily at 8:00 AM server time
  return cron.schedule('0 8 * * *', async () => {
    try {
      const result = await runExpiryReminderCheck();
      console.log(`[ExpiryReminderJob] Checked expiring documents: ${result.processed} processed.`);
    } catch (err) {
      console.error('[ExpiryReminderJob] Error:', err.message);
    }
  });
}
