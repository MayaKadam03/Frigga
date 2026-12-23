process.env.USE_IN_MEMORY_DB = 'true';
process.env.AUTO_SEED_DEMO = 'true';

await import('./index.js');
