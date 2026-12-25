require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../model/userSchema');

async function createAdmin() {
  const name = process.env.ADMIN_NAME;
  const email = process.env.ADMIN_EMAIL;
  const password = process.env.ADMIN_PASSWORD;
  const age = Number(process.env.ADMIN_AGE);

  if (!process.env.MONGO_URI) {
    throw new Error('MONGO_URI is required');
  }

  await connectDB(process.env.MONGO_URI);

  const existingAdmin = await User.findOne({ role: 'ADMIN' });
  if (existingAdmin) {
    console.log(`ADMIN account already exists: ${existingAdmin.email}`);
    return;
  }

  if (!name || !email || !password || Number.isNaN(age)) {
    throw new Error(
      'ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD, and ADMIN_AGE are required to create the initial ADMIN'
    );
  }

  const existingEmail = await User.findOne({
    email: String(email).toLowerCase().trim(),
  });
  if (existingEmail) {
    throw new Error(`A user already exists with email: ${existingEmail.email}`);
  }

  const admin = new User({
    name,
    email,
    password,
    age,
    role: 'ADMIN',
  });

  await admin.save();
  console.log(`ADMIN account created successfully: ${admin.email}`);
  console.log('Reminder: remove ADMIN_PASSWORD from your environment now.');
}

createAdmin()
  .catch((error) => {
    console.error(`Admin creation failed: ${error.message}`);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close();
    }
  });
