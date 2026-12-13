import fs from 'fs/promises';
import path from 'path';
import { EJSON } from 'bson';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import { Household } from '../models/Household.js';
import { User } from '../models/User.js';
import { Document } from '../models/Document.js';
import { ShareLink } from '../models/ShareLink.js';
import { ActivityLog } from '../models/ActivityLog.js';

export async function runBackup() {
  await connectDB();

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupFolder = path.join(env.backupDir, `backup-${timestamp}`);
  await fs.mkdir(backupFolder, { recursive: true });

  const collections = [
    ['households', Household],
    ['users', User],
    ['documents', Document],
    ['sharelinks', ShareLink],
    ['activitylogs', ActivityLog],
  ];

  for (const [name, Model] of collections) {
    const docs = await Model.find().lean();
    await fs.writeFile(path.join(backupFolder, `${name}.json`), EJSON.stringify(docs, null, 2), 'utf8');
  }

  console.log(`Backup written to ${backupFolder}`);
  await disconnectDB();
  return backupFolder;
}

if (process.argv[1] && process.argv[1].endsWith('backup.js')) {
  runBackup().catch(async (err) => {
    console.error('Backup failed:', err);
    await disconnectDB();
    process.exit(1);
  });
}
