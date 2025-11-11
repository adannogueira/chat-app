import { z } from 'zod';

export const envSchema = z.object({
  DATABASE_URL: z.url(),
  COOKIE_SECRET: z.string().min(5),
  SESSION_AGE: z.coerce.number().int().positive(),
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().int().positive().default(6379),
  LOKI_HOST: z.string().default('loki'),
  LOKI_PORT: z.coerce.number().int().positive().default(3100),
});

export type Env = z.infer<typeof envSchema>;