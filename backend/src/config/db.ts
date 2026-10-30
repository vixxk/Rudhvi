import mongoose from 'mongoose';
import { env } from './env';

export const connectDB = async (): Promise<typeof mongoose | null> => {
  if (!env.MONGODB_URI) {
    console.warn('⚠️ MONGODB_URI is not defined. Running in resilient mode with memory fallback.');
    return null;
  }

  try {
    const conn = await mongoose.connect(env.MONGODB_URI, {
      serverSelectionTimeoutMS: 3000, // Quick timeout to prevent blocking startup
    });
    console.log(`✅ MongoDB Connected: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.warn('⚠️ MongoDB Atlas connection unavailable. Running in resilient mode with memory fallback:', (error as Error).message);
    return null;
  }
};
