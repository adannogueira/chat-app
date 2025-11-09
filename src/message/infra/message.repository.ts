import type { Kysely } from 'kysely';
import { InjectKysely } from 'nestjs-kysely';
import { HttpStatus, Injectable } from '@nestjs/common';
import { Message } from '../domain/message';
import { ApplicationError } from '@shared/application.error';
import { Result } from '@/shared/lib/result';
import { DB } from 'kysely-codegen';

@Injectable()
export class MessageRepository {
  constructor(@InjectKysely() private readonly database: Kysely<DB>) {}

  async getById(messageId: string) {
    const messageData = await this.database
      .selectFrom('messages')
      .where('id', '=', messageId)
      .select([
        'id',
        'content',
        'authorId',
        'conversationId',
        'parentId',
        'isEdited',
        'createdAt',
        'updatedAt',
      ])
      .executeTakeFirst();
    
    if (!messageData) {
      return Result.fail(
        new ApplicationError({
          code: HttpStatus.NOT_FOUND,
          message: 'Message not found',
        }),
      );
    }

    const message = Message.from(
      messageData.id,
      messageData.content,
      messageData.authorId,
      messageData.conversationId,
      messageData.createdAt,
      messageData.updatedAt,
      messageData.isEdited,
      messageData.parentId,
    );

    return Result.ok(message);
  }

  async create(data: Message) {
    try {
      const messageData = await this.database
        .insertInto('messages')
        .values({
          id: data.id,
          content: data.content,
          authorId: data.authorId,
          conversationId: data.conversationId,
          parentId: data.parentId,
          isEdited: data.isEdited,
          createdAt: data.createdAt,
          updatedAt: data.updatedAt,
        })
        .returning([
          'id',
          'content',
          'authorId',
          'conversationId',
          'parentId',
          'isEdited',
          'createdAt',
          'updatedAt',
        ])
        .executeTakeFirstOrThrow();

      const message = Message.from(
        messageData.id,
        messageData.content,
        messageData.authorId,
        messageData.conversationId,
        messageData.createdAt,
        messageData.updatedAt,
        messageData.isEdited,
        messageData.parentId,
      );

      return Result.ok(message);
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

  async update(data: Message) {
    try {
      const messageData = await this.database
        .updateTable('messages')
        .set({
          content: data.content,
          isEdited: data.isEdited,
          updatedAt: data.updatedAt,
        })
        .where('id', '=', data.id)
        .returning([
          'id',
          'content',
          'authorId',
          'conversationId',
          'parentId',
          'isEdited',
          'createdAt',
          'updatedAt',
        ])
        .executeTakeFirst();

      if (!messageData) {
        return Result.fail(
          new ApplicationError({
            code: HttpStatus.NOT_FOUND,
            message: 'Message not found',
          }),
        );
      }

      const message = Message.from(
        messageData.id,
        messageData.content,
        messageData.authorId,
        messageData.conversationId,
        messageData.createdAt,
        messageData.updatedAt,
        messageData.isEdited,
        messageData.parentId,
      );

      return Result.ok(message);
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

  async delete(messageId: string) {
    try {
      await this.database
        .deleteFrom('messages')
        .where('id', '=', messageId)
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

  async listByConversationId(
    conversationId: string,
    limit: number = 50,
    before?: string,
    after?: string,
  ) {
    try {
      let query = this.database
        .selectFrom('messages')
        .where('conversationId', '=', conversationId)
        .where('parentId', 'is', null)
        .select([
          'id',
          'content',
          'authorId',
          'conversationId',
          'parentId',
          'isEdited',
          'createdAt',
          'updatedAt',
        ]);
      if (before) {
        const beforeMessage = await this.database
          .selectFrom('messages')
          .where('id', '=', before)
          .select('createdAt')
          .executeTakeFirst();
        if (beforeMessage) {
          query = query.where('createdAt', '<', beforeMessage.createdAt);
        }
      }

      if (after) {
        const afterMessage = await this.database
          .selectFrom('messages')
          .where('id', '=', after)
          .select('createdAt')
          .executeTakeFirst();
        if (afterMessage) {
          query = query.where('createdAt', '>', afterMessage.createdAt);
        }
      }
      const messagesData = await query
        .orderBy('createdAt', 'desc')
        .limit(limit + 1)
        .execute();

      const hasMore = messagesData.length > limit;
      const messagesToReturn = hasMore ? messagesData.slice(0, limit) : messagesData;
      const messages = messagesToReturn.map((messageData) =>
        Message.from(
          messageData.id,
          messageData.content,
          messageData.authorId,
          messageData.conversationId,
          messageData.createdAt,
          messageData.updatedAt,
          messageData.isEdited,
          messageData.parentId,
        ),
      );

      return Result.ok({ messages, hasMore });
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

  async listRepliesByParentId(parentId: string) {
    try {
      const messagesData = await this.database
        .selectFrom('messages')
        .where('parentId', '=', parentId)
        .select([
          'id',
          'content',
          'authorId',
          'conversationId',
          'parentId',
          'isEdited',
          'createdAt',
          'updatedAt',
        ])
        .orderBy('createdAt', 'asc')
        .execute();

      const messages = messagesData.map((messageData) =>
        Message.from(
          messageData.id,
          messageData.content,
          messageData.authorId,
          messageData.conversationId,
          messageData.createdAt,
          messageData.updatedAt,
          messageData.isEdited,
          messageData.parentId,
        ),
      );

      return Result.ok(messages);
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
