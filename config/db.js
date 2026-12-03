import mongoose from 'mongoose';

let connectionPromise;

export async function connectDatabase() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is not configured');
  }

  if (mongoose.connection.readyState === 1) {
    return;
  }

  if (!connectionPromise) {
    connectionPromise = mongoose.connect(process.env.MONGODB_URI)
      .then(() => {
        console.log(`MongoDB connected: ${mongoose.connection.host}`);
      })
      .finally(() => {
        connectionPromise = undefined;
      });
  }

  await connectionPromise;
}
