import mongoose from 'mongoose';

let listenersRegistered = false;

/**
 * Connect to MongoDB using Mongoose and DATABASE_URL.
 */
export async function connectDatabase(uri = process.env.DATABASE_URL) {
  if (!uri) {
    throw new Error('DATABASE_URL environment variable is required to connect to MongoDB.');
  }

  if (!listenersRegistered) {
    mongoose.connection.on('error', (err) => {
      console.error('[MongoDB] Connection error:', err.message);
    });
    mongoose.connection.on('disconnected', () => {
      console.warn('[MongoDB] Disconnected.');
    });
    listenersRegistered = true;
  }

  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  await mongoose.connect(uri);
  return mongoose.connection;
}

/**
 * Gracefully close the active Mongoose connection.
 */
export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}
