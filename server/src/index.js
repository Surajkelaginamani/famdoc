import cron from 'node-cron';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { createApp } from './app.js';
import { startExpiryReminderJob } from './jobs/expiryReminderJob.js';
import { runBackup } from './scripts/backup.js';

async function start() {
  await connectDB();
  console.log('Connected to MongoDB');

  const app = createApp();
  app.listen(env.port, () => {
    console.log(`Kelaginamani Family Vault API listening on port ${env.port} (${env.nodeEnv})`);
  });

  startExpiryReminderJob();

  // Optional nightly MongoDB JSON backup at 2:00 AM if ENABLE_NIGHTLY_BACKUP=true
  if (process.env.ENABLE_NIGHTLY_BACKUP === 'true') {
    cron.schedule('0 2 * * *', async () => {
      try {
        await runBackup();
      } catch (err) {
        console.error('[NightlyBackup] Error:', err.message);
      }
    });
  }
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
