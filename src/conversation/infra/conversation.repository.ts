import type { Kysely } from 'kysely';
import type { DB } from 'kysely-codegen';
import { InjectKysely } from 'nestjs-kysely';
import { HttpStatus, Injectable } from '@nestjs/common';
import { Conversation, ConversationType } from '../domain/conversation';
import { ApplicationError } from '@/shared/application.error';
import { Result } from '@/shared/lib/result';

@Injectable()
export class ConversationRepository {
  constructor(@InjectKysely() private readonly database: Kysely<DB>) {}

  async getById(conversationId: string) {
    const conversationData = await this.database
      .selectFrom('conversations')
      .where('id', '=', conversationId)
      .select(['id', 'name', 'type', 'participants', 'lastMessage', 'owner'])
      .executeTakeFirst();
    
    if (!conversationData) {
      return Result.fail(
        new ApplicationError({
          code: HttpStatus.NOT_FOUND,
          message: 'Conversation not found',
        }),
      );
    }

    const conversation = Conversation.from(
      conversationData.id,
      conversationData.name,
      conversationData.type as ConversationType,
      conversationData.participants as string[],
      conversationData.lastMessage,
      conversationData.owner,
    );

    return Result.ok(conversation);
  }

  async create(data: Conversation) {
    try {
      const conversationData = await this.database
        .insertInto('conversations')
        .values({
          id: data.id,
          name: data.name,
          type: data.type,
          participants: JSON.stringify(data.participants),
          lastMessage: data.lastMessage,
          owner: data.owner,
        })
        .returning(['id', 'name', 'type', 'participants', 'lastMessage', 'owner'])
        .executeTakeFirstOrThrow();

      const conversation = Conversation.from(
        conversationData.id,
        conversationData.name,
        conversationData.type as ConversationType,
        conversationData.participants as string[],
        conversationData.lastMessage,
        conversationData.owner,
      );

      return Result.ok(conversation);
    } catch (error) {
      return Result.fail(
        new ApplicationError({
          code: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Internal server error occurred',
          originalError: error,
        }),
      );
    }
  }

  async update(data: Conversation) {
    try {
      const conversationData = await this.database
        .updateTable('conversations')
        .set({
          name: data.name,
          type: data.type,
          participants: JSON.stringify(data.participants),
          lastMessage: data.lastMessage,
        })
        .where('id', '=', data.id)
        .returning(['id', 'name', 'type', 'participants', 'lastMessage', 'owner'])
        .executeTakeFirst();

      if (!conversationData) {
        return Result.fail(
          new ApplicationError({
            code: HttpStatus.NOT_FOUND,
            message: 'Conversation not found',
          }),
        );
      }

      const conversation = Conversation.from(
        conversationData.id,
        conversationData.name,
        conversationData.type as ConversationType,
        conversationData.participants as string[],
        conversationData.lastMessage,
        conversationData.owner,
      );

      return Result.ok(conversation);
    } catch (error) {
      return Result.fail(
        new ApplicationError({
          code: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Internal server error occurred',
          originalError: error,
        }),
      );
    }
  }

  async delete(conversationId: string) {
    try {
      await this.database
        .deleteFrom('conversations')
        .where('id', '=', conversationId)
        .executeTakeFirst();

      return Result.ok(true);
    } catch (error) {
      return Result.fail(
        new ApplicationError({
          code: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Internal server error occurred',
          originalError: error,
        }),
      );
    }
  }

  async listByUserId(userId: string) {
    try {
      const conversationsData = await this.database
        .selectFrom('conversations')
        .where('participants', '@>', JSON.stringify([userId]))
        .select(['id', 'name', 'type', 'participants', 'lastMessage', 'owner'])
        .orderBy('lastMessage', 'desc')
        .execute();

      const conversations = conversationsData.map((conversationData) =>
        Conversation.from(
          conversationData.id,
          conversationData.name,
          conversationData.type as ConversationType,
          conversationData.participants as string[],
          conversationData.lastMessage,
          conversationData.owner,
        ),
      );

      return Result.ok(conversations);
    } catch (error) {
      return Result.fail(
        new ApplicationError({
          code: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Internal server error occurred',
          originalError: error,
        }),
      );
    }
  }
}
