import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const sendMessageInputSchema = z
  .object({
    content: z
      .string({ message: 'content should be a string' })
      .trim()
      .min(1, { message: 'content should not be empty' })
      .max(1000, { message: 'content should not exceed 1000 characters' })
      .describe('Message content'),
    conversationId: z
      .uuid({ message: 'conversationId should be a valid UUID' })
      .describe('Conversation ID'),
    parentId: z
      .uuid({ message: 'parentId should be a valid UUID' })
      .optional()
      .describe('Parent message ID for replies'),
  })
  .strict();

export const sendMessageOutputSchema = z.object({
  id: z.uuid().describe("The message's identification"),
  content: z.string().describe("The message's content"),
  authorId: z.uuid().describe('Author user ID'),
  conversationId: z.uuid().describe('Conversation ID'),
  parentId: z.uuid().nullable().describe('Parent message ID or null'),
  isEdited: z.boolean().describe('Whether the message has been edited'),
  createdAt: z.string().describe('Creation timestamp'),
  updatedAt: z.string().describe('Last update timestamp'),
});

export class SendMessageInputDto extends createZodDto(sendMessageInputSchema) {}
export class SendMessageOutputDto extends createZodDto(sendMessageOutputSchema) {}
