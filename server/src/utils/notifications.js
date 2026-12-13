import { env } from '../config/env.js';

export async function dispatchExpiryNotification({ owner, doc, daysRemaining }) {
  // In-app reminders are always queried directly on the Home screen.
  // If the owner later configures WHATSAPP_WEBHOOK_URL, send an automated alert too.
  if (!env.whatsappWebhookUrl) {
    return { sent: false, channel: 'in-app' };
  }

  try {
    const res = await fetch(env.whatsappWebhookUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        mobile: owner.mobile,
        name: owner.name,
        documentTitle: doc.title,
        folder: doc.folder,
        expiryDate: doc.expiryDate,
        daysRemaining,
        message: `Namaskara ${owner.name}, your document "${doc.title}" (${doc.folder}) expires in ${daysRemaining} day(s). Please check Kelaginamani Family Vault.`,
      }),
    });
    return { sent: res.ok, channel: 'webhook' };
  } catch (err) {
    console.error('External notification dispatch failed:', err.message);
    return { sent: false, channel: 'webhook', error: err.message };
  }
}
