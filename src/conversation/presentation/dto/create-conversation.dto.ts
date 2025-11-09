import { ConversationType } from '@/conversation/domain/conversation';
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

export const createConversationInputSchema = z
  .object({
    name: z
      .string({ message: 'name should be a string' })
      .nonempty({ message: 'name should be informed' })
      .describe('Name of the conversation'),
    type: z
      .enum(ConversationType, { message: 'type should be either direct or group' })
      .describe('Type of conversation: direct or group'),
    participants: z
      .array(z.uuid())
      .default([])
      .describe('Array of user IDs to add as participants'),
  })
  .strict();

export const createConversationOutputSchema = z.object({
  id: z.uuid().describe("The conversation's identification"),
  name: z.string().describe("The conversation's name"),
  type: z.string().describe("The conversation's type"),
  participants: z.array(z.uuid()).describe('List of participant user IDs'),
  lastMessage: z.string().nullable().describe('Last message timestamp or null'),
  owner: z.uuid().describe('User ID of the conversation owner'),
});

export class CreateConversationInputDto extends createZodDto(createConversationInputSchema) {}
export class CreateConversationOutputDto extends createZodDto(createConversationOutputSchema) {}
