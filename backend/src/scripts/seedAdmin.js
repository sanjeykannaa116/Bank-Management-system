'use strict';

// One-time bootstrap: creates the first ADMIN only if no ADMIN exists. Credentials come from env, never code.
// Usage: BMS_ADMIN_EMAIL=... BMS_ADMIN_PASSWORD=... npm run seed:admin
const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const { mongoUri } = require('../config/env');
const { User, AuditLog } = require('../models');
const { parseSeedEnv } = require('../services/seedAdmin');

async function main() {
  const { error, value } = parseSeedEnv(process.env);
  if (error) throw new Error(error);
  await mongoose.connect(mongoUri);
  try {
    const passwordHash = await bcrypt.hash(value.password, 12);
    // Atomic upsert keyed on role: an existing admin is returned untouched and nothing is inserted.
    const existing = await User.findOneAndUpdate(
      { role: 'ADMIN' },
      { $setOnInsert: { name: value.name, email: value.email, passwordHash, role: 'ADMIN' } },
      { upsert: true, new: false, runValidators: true },
    );
    if (existing) { console.log('An ADMIN already exists; nothing changed.'); return; }
    const admin = await User.findOne({ role: 'ADMIN', email: value.email });
    await AuditLog.create({ actor: admin._id, action: 'ADMIN_SEEDED', target: String(admin._id), meta: { via: 'seed-script' } });
    console.log(`Created first ADMIN ${value.email}. Enable MFA after first login.`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((e) => { console.error(`seed:admin failed: ${e.message}`); process.exitCode = 1; });
