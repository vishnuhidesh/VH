import bcrypt from 'bcryptjs';
import { connectDatabase, disconnectDatabase } from '../config/db.js';
import { User } from '../models/User.js';
import { SiteProfile } from '../models/SiteProfile.js';
import { logger } from '../config/logger.js';

/**
 * Safe one-time idempotent admin bootstrap script.
 * Does NOT overwrite an existing admin's password or seed demonstration content.
 * Run manually: npm --prefix backend run bootstrap:admin
 */
async function bootstrapAdmin() {
  const email = (process.env.ADMIN_BOOTSTRAP_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_BOOTSTRAP_PASSWORD || '';
  const name = (process.env.ADMIN_BOOTSTRAP_NAME || 'Vishnu Hidesh').trim();

  if (!email || !password || password.length < 12) {
    throw new Error(
      'Set ADMIN_BOOTSTRAP_EMAIL and ADMIN_BOOTSTRAP_PASSWORD (min 12 chars) before running bootstrap:admin.'
    );
  }

  await connectDatabase();

  const existing = await User.findOne({ email });
  if (existing) {
    logger.info('Admin bootstrap skipped: account already exists', { email });
  } else {
    const passwordHash = await bcrypt.hash(password, 12);
    await User.create({
      name,
      email,
      passwordHash,
      role: 'admin',
      isActive: true
    });
    logger.info('Initial administrator account created', { email });
  }

  // Ensure singleton site profile document exists without overwriting edits
  await SiteProfile.findOneAndUpdate(
    { singletonKey: 'primary' },
    { $setOnInsert: { singletonKey: 'primary', fullName: name } },
    { upsert: true }
  );

  await disconnectDatabase();
}

bootstrapAdmin().catch((err) => {
  logger.error('Admin bootstrap failed', { error: err.message });
  process.exit(1);
});
