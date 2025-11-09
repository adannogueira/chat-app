import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const listMessagesInputSchema = z
  .object({
    limit: z
      .string()
      .optional()
      .default('50')
      .transform((val) => parseInt(val, 10))
      .refine((val) => val > 0 && val <= 100, {
        message: 'limit should be between 1 and 100',
      })
      .describe('Maximum number of messages to return'),
    before: z
      .uuid({ message: 'before should be a valid UUID' })
      .optional()
      .describe('Get messages before this message ID (cursor)'),
    after: z
      .uuid({ message: 'after should be a valid UUID' })
      .optional()
      .describe('Get messages after this message ID (cursor)'),
  })
  .strict();

export const listMessagesOutputSchema = z.object({
  messages: z.array(
    z.object({
      id: z.uuid().describe("The message's identification"),
      content: z.string().describe("The message's content"),
      authorId: z.uuid().describe('Author user ID'),
      conversationId: z.uuid().describe('Conversation ID'),
      parentId: z.uuid().nullable().describe('Parent message ID or null'),
      isEdited: z.boolean().describe('Whether the message has been edited'),
      createdAt: z.string().describe('Creation timestamp'),
      updatedAt: z.string().describe('Last update timestamp'),
    }),
  ),
  hasMore: z.boolean().describe('Whether there are more messages available'),
  nextCursor: z.uuid().optional().describe('Cursor for the next page of messages'),
});

export class ListMessagesInputDto extends createZodDto(listMessagesInputSchema) {}
export class ListMessagesOutputDto extends createZodDto(listMessagesOutputSchema) {}
