import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const booleanFromEnv = z
  .string()
  .optional()
  .transform((value) => value === 'true' || value === '1');

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  MONGODB_URI: z.string().trim().optional().default(''),
  JWT_SECRET: z
    .string()
    .trim()
    .optional()
    .default(''),
  JWT_EXPIRES_IN: z.string().trim().default('7d'),
  CLIENT_ORIGIN: z.string().trim().default('http://localhost:5173'),
  USE_IN_MEMORY_DB: booleanFromEnv,
  AUTO_SEED_DEMO: booleanFromEnv,
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const data = parsed.data;

if (data.NODE_ENV === 'production') {
  if (!data.MONGODB_URI) {
    console.error('MONGODB_URI is required in production.');
    process.exit(1);
  }
  if (!data.JWT_SECRET || data.JWT_SECRET.length < 16) {
    console.error('JWT_SECRET (at least 16 characters) is required in production.');
    process.exit(1);
  }
}

export const env = {
  ...data,
  MONGODB_URI: data.MONGODB_URI || (data.USE_IN_MEMORY_DB ? '' : 'mongodb://127.0.0.1:27017/applytrack'),
  JWT_SECRET: data.JWT_SECRET || 'dev-only-insecure-secret-change-in-production',
  CLIENT_ORIGINS: data.CLIENT_ORIGIN.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
