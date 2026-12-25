const mongoose = require('mongoose');

async function connectDB(uri = process.env.MONGO_URI) {
  if (!uri) {
    throw new Error('MONGO_URI environment variable is required');
  }

  await mongoose.connect(uri);
  return mongoose.connection;
}

module.exports = connectDB;
