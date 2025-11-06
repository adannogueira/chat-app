import { z } from 'zod';

export const envSchema = z.object({
  DATABASE_URL: z.url(),
  JWT_SECRET: z.string().min(3),
  JWT_EXPIRATION_TIME: z.coerce.number().int().gt(60)
});

export type Env = z.infer<typeof envSchema>;