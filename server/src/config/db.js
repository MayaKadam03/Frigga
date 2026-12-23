import mongoose from 'mongoose';

let memoryServer = null;

export async function connectDatabase({ uri, useInMemory = false } = {}) {
  mongoose.set('strictQuery', true);

  let targetUri = uri;

  if (useInMemory) {
    const os = await import('node:os');
    const path = await import('node:path');
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const cacheDir =
      process.env.MONGOMS_DOWNLOAD_DIR ||
      path.join(os.homedir(), '.cache', 'mongodb-binaries');
    memoryServer = await MongoMemoryServer.create({
      binary: {
        downloadDir: cacheDir,
      },
      instance: {
        dbName: 'applytrack',
      },
    });
    targetUri = memoryServer.getUri('applytrack');
  }

  if (!targetUri) {
    throw new Error('MONGODB_URI is not configured. Provide MONGODB_URI or enable USE_IN_MEMORY_DB=true.');
  }

  await mongoose.connect(targetUri, {
    serverSelectionTimeoutMS: 8000,
  });

  return {
    uri: targetUri,
    isInMemory: Boolean(useInMemory),
    dbName: mongoose.connection.name,
  };
}

export async function disconnectDatabase() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

export function getDatabaseStatus() {
  const states = {
    0: 'disconnected',
    1: 'connected',
    2: 'connecting',
    3: 'disconnecting',
  };
  return {
    state: states[mongoose.connection.readyState] || 'unknown',
    isInMemory: Boolean(memoryServer),
  };
}
