import { createApp } from './app.js';
import { connectDatabase, disconnectDatabase } from './config/db.js';
import { env } from './config/env.js';
import { seedDemoData } from './scripts/seed.js';

async function bootstrap() {
  const dbInfo = await connectDatabase({
    uri: env.MONGODB_URI,
    useInMemory: env.USE_IN_MEMORY_DB,
  });

  console.log(
    `[DB] Connected to ${dbInfo.isInMemory ? 'in-memory MongoDB' : dbInfo.dbName} (${dbInfo.dbName})`,
  );

  if (dbInfo.isInMemory && env.AUTO_SEED_DEMO) {
    const result = await seedDemoData();
    console.log(`[Seed] Ready — demo account ${result.email} (${result.applicationsCount} applications)`);
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`[API] ApplyTrack server listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async (signal) => {
    console.log(`\n[API] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10000).unref();
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

bootstrap().catch((error) => {
  console.error('[Startup Failed]', error.message);
  process.exit(1);
});
