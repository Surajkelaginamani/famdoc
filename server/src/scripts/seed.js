import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { Household } from '../models/Household.js';
import { User } from '../models/User.js';

async function seed() {
  await connectDB();

  const adminMobile = process.env.SEED_ADMIN_MOBILE || '8010383695';
  const adminPassword = process.env.SEED_ADMIN_PASSWORD || 'Kelaginamani@Admin2026!';

  const mainHouse = await Household.findOneAndUpdate(
    { name: 'Kelaginamani Main House' },
    { $setOnInsert: { name: 'Kelaginamani Main House', description: 'Kelaginamani family home' } },
    { upsert: true, new: true }
  );

  const existing = await User.findOne({ mobile: adminMobile });
  if (!existing) {
    const passwordHash = await bcrypt.hash(adminPassword, 12);
    await User.create({
      name: 'Suraj Kelaginamani',
      mobile: adminMobile,
      passwordHash,
      householdId: mainHouse._id,
      role: 'admin',
      language: 'en',
      mustChangePassword: false,
    });
    console.log(`Created admin & member: Suraj Kelaginamani (${adminMobile})`);
  } else {
    console.log(`Already exists: ${existing.name} (${existing.mobile})`);
  }

  console.log('Seed completed successfully.');
  await disconnectDB();
}

seed().catch(async (err) => {
  console.error('Seed failed:', err);
  await disconnectDB();
  process.exit(1);
});
