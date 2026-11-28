const mongoose = require('mongoose');
require('dotenv').config();

let isConnected = false;

/**
 * Connects to MongoDB using MONGODB_URI or MONGO_URL from .env.
 */
async function connectDB() {
  const uri = (process.env.MONGODB_URI || process.env.MONGO_URL || '').trim();
  if (!uri) {
    isConnected = false;
    console.warn('⚠️ MONGODB_URI / MONGO_URL is not configured in server/.env.');
    return;
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000
    });
    isConnected = true;
    console.log('✅ Connected to MongoDB');
  } catch (err) {
    isConnected = false;
    console.warn('⚠️ MongoDB connection failed:', err.message);
  }

  mongoose.connection.on('connected', () => {
    isConnected = true;
  });

  mongoose.connection.on('disconnected', () => {
    isConnected = false;
  });
}

function isDBConnected() {
  return isConnected && mongoose.connection.readyState === 1;
}

module.exports = { connectDB, isDBConnected };
