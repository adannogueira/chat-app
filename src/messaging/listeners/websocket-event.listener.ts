import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { MessageCreatedEvent } from '@/shared/events/message-created.event';
import { MessageReplyEvent } from '@/shared/events/message-reply.event';
import { MessageUpdatedEvent } from '@/shared/events/message-updated.event';
import { MessageDeletedEvent } from '@/shared/events/message-deleted.event';
import { ConversationCreatedEvent } from '@/shared/events/conversation-created.event';
import { ConversationInvitedEvent } from '@/shared/events/conversation-invited.event';
import { MessagingGateway } from '../gateway/messaging.gateway';
import { ConversationService } from '@/conversation/application/conversation.service';

@Injectable()
export class WebSocketEventListener {
  private readonly logger = new Logger(WebSocketEventListener.name);

  constructor(
    private readonly messagingGateway: MessagingGateway,
    private readonly conversationService: ConversationService,
  ) {}

  @OnEvent('message.created')
  async handleMessageCreated(event: MessageCreatedEvent) {
    this.logger.log(`Broadcasting message.created for message ${event.messageId}`);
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
    } catch (error) {
      this.logger.error(`Failed to broadcast message.created for message ${event.messageId}`, error);
    }
  }

  @OnEvent('message.reply')
  async handleMessageReply(event: MessageReplyEvent) {
    this.logger.log(`Broadcasting message.reply for message ${event.messageId}`);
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
    } catch (error) {
      this.logger.error(`Failed to broadcast message.reply for message ${event.messageId}`, error);
    }
  }

  @OnEvent('message.updated')
  async handleMessageUpdated(event: MessageUpdatedEvent) {
    this.logger.log(`Broadcasting message.updated for message ${event.messageId}`);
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
    } catch (error) {
      this.logger.error(`Failed to broadcast message.updated for message ${event.messageId}`, error);
    }
  }

  @OnEvent('message.deleted')
  async handleMessageDeleted(event: MessageDeletedEvent) {
    this.logger.log(`Broadcasting message.deleted for message ${event.messageId}`);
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
    } catch (error) {
      this.logger.error(`Failed to broadcast message.deleted for message ${event.messageId}`, error);
    }
  }

  @OnEvent('conversation.created')
  async handleConversationCreated(event: ConversationCreatedEvent) {
    this.logger.log(`Broadcasting conversation.created for conversation ${event.conversationId}`);
    try {
      this.messagingGateway.emitToUsers(event.participants, 'conversation.created', {
        conversationId: event.conversationId,
        name: event.name,
        type: event.type,
        owner: event.owner,
        participants: event.participants,
      });
    } catch (error) {
      this.logger.error(`Failed to broadcast conversation.created for conversation ${event.conversationId}`, error);
    }
  }

  @OnEvent('conversation.invited')
  async handleConversationInvited(event: ConversationInvitedEvent) {
    this.logger.log(`Broadcasting conversation.invited for user ${event.userId} to conversation ${event.conversationId}`);
    try {
      this.messagingGateway.emitToUser(event.userId, 'conversation.invited', {
        conversationId: event.conversationId,
        userId: event.userId,
        addedBy: event.addedBy,
      });
    } catch (error) {
      this.logger.error(`Failed to broadcast conversation.invited for user ${event.userId}`, error);
    }
  }
}
