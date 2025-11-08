import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

const listUsersInputSchema = z
  .object({
    username: z
      .string({ message: 'username should be a string' })
      .min(3, 'username query should be at least 3 characters')
      .describe('Partial username to search for'),
    page: z
      .string()
      .optional()
      .default('1')
      .transform((val) => Number.parseInt(val, 10))
      .pipe(z.number().int().positive())
      .describe('Page number for pagination'),
    limit: z
      .string()
      .optional()
      .default('10')
      .transform((val) => Number.parseInt(val, 10))
      .pipe(z.number().int().positive().max(100))
      .describe('Number of users per page (max 100)'),
  })
  .strict();

const userItemSchema = z.object({
  username: z.string().describe("The user's username"),
  lastSeenAt: z.iso.datetime().describe('When the user was last seen'),
});

const listUsersOutputSchema = z.object({
  users: z.array(userItemSchema).describe('List of users matching the query'),
  page: z.number().int().positive().describe('Current page number'),
  limit: z.number().int().positive().describe('Users per page'),
});

export class ListUsersInputDto extends createZodDto(listUsersInputSchema) {}
export class ListUsersOutputDto extends createZodDto(listUsersOutputSchema) {}
