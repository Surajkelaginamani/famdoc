import fs from 'fs/promises';
import path from 'path';
import { EJSON } from 'bson';
import { connectDB, disconnectDB } from '../config/db.js';
import { Household } from '../models/Household.js';
import { User } from '../models/User.js';
import { Document } from '../models/Document.js';
import { ShareLink } from '../models/ShareLink.js';
import { ActivityLog } from '../models/ActivityLog.js';

async function restore() {
  const backupPathArg = process.argv[2];
  if (!backupPathArg) {
    console.error('Usage: npm run restore -- <path-to-backup-folder>');
    process.exit(1);
  }

  const folder = path.resolve(backupPathArg);
  await connectDB();

  const collections = [
    ['households', Household],
    ['users', User],
    ['documents', Document],
    ['sharelinks', ShareLink],
    ['activitylogs', ActivityLog],
  ];

  for (const [name, Model] of collections) {
    const filePath = path.join(folder, `${name}.json`);
    const raw = await fs.readFile(filePath, 'utf8');
    const docs = EJSON.parse(raw);
    if (Array.isArray(docs) && docs.length > 0) {
      await Model.deleteMany({});
      await Model.insertMany(docs);
      console.log(`Restored ${docs.length} records into ${name}`);
    }
  }

  console.log('Restore completed successfully.');
  await disconnectDB();
}

restore().catch(async (err) => {
  console.error('Restore failed:', err);
  await disconnectDB();
  process.exit(1);
});
