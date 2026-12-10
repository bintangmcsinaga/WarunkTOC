import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer: { getUri(): string; stop(): Promise<boolean> } | null = null;

export async function connectDatabase(customUri?: string): Promise<string> {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection.host;
  }

  let uri = customUri || env.mongodbUri;

  if (!customUri && env.useMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    uri = memoryServer.getUri();
    console.log('[DB] Running with mongodb-memory-server (in-memory dev/testing mode)');
  }

  await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 10000,
  });

  console.log(`[DB] Connected to MongoDB`);
  return uri;
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
