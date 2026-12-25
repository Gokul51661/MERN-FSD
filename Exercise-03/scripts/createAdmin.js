require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../model/userSchema');
async function createAdmin() {
  const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_AGE } = process.env;
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD || !ADMIN_AGE) throw new Error('ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_AGE are required');
  await connectDB();
  try {
    if (await User.exists({ role: 'ADMIN' })) { console.log('An ADMIN already exists; no changes made.'); return; }
    await new User({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, age: Number(ADMIN_AGE), role: 'ADMIN' }).save();
    const envPath = path.resolve(process.cwd(), '.env');
    if (fs.existsSync(envPath)) fs.writeFileSync(envPath, fs.readFileSync(envPath, 'utf8').replace(/^\s*ADMIN_PASSWORD\s*=.*(?:\r?\n|$)/m, ''), 'utf8');
    console.log('Initial ADMIN created successfully. ADMIN_PASSWORD was removed from .env.');
  } finally { await mongoose.disconnect(); }
}
createAdmin().catch(async (error) => { console.error(`Admin creation failed: ${error.message}`); if (mongoose.connection.readyState !== 0) await mongoose.disconnect(); process.exitCode = 1; });
