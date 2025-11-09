import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const listRepliesOutputSchema = z.object({
  replies: z.array(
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
});

export class ListRepliesOutputDto extends createZodDto(listRepliesOutputSchema) {}
