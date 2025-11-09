import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const addUserToConversationInputSchema = z
  .object({
    userId: z
      .uuid({ message: 'userId should be a valid UUID' })
      .describe('User ID to add to the conversation'),
  })
  .strict();

export const addUserToConversationOutputSchema = z.object({
  id: z.uuid().describe("The conversation's identification"),
  name: z.string().describe("The conversation's name"),
  type: z.string().describe("The conversation's type"),
  participants: z.array(z.uuid()).describe('List of participant user IDs'),
  lastMessage: z.string().nullable().describe('Last message timestamp or null'),
  owner: z.uuid().describe('User ID of the conversation owner'),
});

export class AddUserToConversationInputDto extends createZodDto(addUserToConversationInputSchema) {}
export class AddUserToConversationOutputDto extends createZodDto(addUserToConversationOutputSchema) {}
