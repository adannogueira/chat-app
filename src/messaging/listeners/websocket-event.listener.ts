import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { MessageCreatedEvent } from '@/shared/events/message-created.event';
import { MessageReplyEvent } from '@/shared/events/message-reply.event';
import { MessageUpdatedEvent } from '@/shared/events/message-updated.event';
import { MessageDeletedEvent } from '@/shared/events/message-deleted.event';
import { ConversationCreatedEvent } from '@/shared/events/conversation-created.event';
import { ConversationInvitedEvent } from '@/shared/events/conversation-invited.event';
import { MessagingGateway } from '../gateway/messaging.gateway';
import { ConversationService } from '@/conversation/application/conversation.service';
import { LokiLoggerService } from '@/logger/loki-logger.service';

@Injectable()
export class WebSocketEventListener {

  constructor(
    private readonly messagingGateway: MessagingGateway,
    private readonly conversationService: ConversationService,
    private readonly logger: LokiLoggerService,
  ) {}

  @OnEvent('message.created')
  async handleMessageCreated(event: MessageCreatedEvent) {
    try {
      const conversation = await this.conversationService.getConversation({
        conversationId: event.conversationId,
        userId: event.authorId,
      });
      this.messagingGateway.emitToUsers(conversation.participants, 'message.created', {
        messageId: event.messageId,
        conversationId: event.conversationId,
        authorId: event.authorId,
        content: event.content,
        createdAt: event.createdAt.toISOString(),
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.logger.error(
        `Failed to broadcast message.created for message ${event.messageId}: ${error.message}`,
        error.stack,
        WebSocketEventListener.name,
      );
    }
  }

  @OnEvent('message.reply')
  async handleMessageReply(event: MessageReplyEvent) {
    try {
      const conversation = await this.conversationService.getConversation({
        conversationId: event.conversationId,
        userId: event.authorId,
      });
      this.messagingGateway.emitToUsers(conversation.participants, 'message.reply', {
        messageId: event.messageId,
        conversationId: event.conversationId,
        authorId: event.authorId,
        content: event.content,
        createdAt: event.createdAt.toISOString(),
        parentId: event.parentId,
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.logger.error(
        `Failed to broadcast message.reply for message ${event.messageId}: ${error.message}`,
        error.stack,
        WebSocketEventListener.name,
      );
    }
  }

  @OnEvent('message.updated')
  async handleMessageUpdated(event: MessageUpdatedEvent) {
    try {
      const conversation = await this.conversationService.getConversation({
        conversationId: event.conversationId,
        userId: event.authorId,
      });
      this.messagingGateway.emitToUsers(conversation.participants, 'message.updated', {
        messageId: event.messageId,
        conversationId: event.conversationId,
        authorId: event.authorId,
        content: event.content,
        updatedAt: event.updatedAt.toISOString(),
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.logger.error(
        `Failed to broadcast message.updated for message ${event.messageId}: ${error.message}`,
        error.stack,
        WebSocketEventListener.name,
      );
    }
  }

  @OnEvent('message.deleted')
  async handleMessageDeleted(event: MessageDeletedEvent) {
    try {
      const conversation = await this.conversationService.getConversation({
        conversationId: event.conversationId,
        userId: event.authorId,
      });
      this.messagingGateway.emitToUsers(conversation.participants, 'message.deleted', {
        messageId: event.messageId,
        conversationId: event.conversationId,
        authorId: event.authorId,
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.logger.error(
        `Failed to broadcast message.deleted for message ${event.messageId}: ${error.message}`,
        error.stack,
        WebSocketEventListener.name,
      );
    }
  }

  @OnEvent('conversation.created')
  async handleConversationCreated(event: ConversationCreatedEvent) {
    try {
      this.messagingGateway.emitToUsers(event.participants, 'conversation.created', {
        conversationId: event.conversationId,
        name: event.name,
        type: event.type,
        owner: event.owner,
        participants: event.participants,
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.logger.error(
        `Failed to broadcast conversation.created for conversation ${event.conversationId}: ${error.message}`,
        error.stack,
        WebSocketEventListener.name,
      );
    }
  }

  @OnEvent('conversation.invited')
  async handleConversationInvited(event: ConversationInvitedEvent) {
    try {
      this.messagingGateway.emitToUser(event.userId, 'conversation.invited', {
        conversationId: event.conversationId,
        userId: event.userId,
        addedBy: event.addedBy,
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.logger.error(
        `Failed to broadcast conversation.invited for user ${event.userId}: ${error.message}`,
        error.stack,
        WebSocketEventListener.name,
      );
    }
  }
}
