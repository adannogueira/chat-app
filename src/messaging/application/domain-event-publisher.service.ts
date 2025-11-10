import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import {
  MessageCreatedDomainEvent,
  MessageUpdatedDomainEvent,
  MessageDeletedDomainEvent,
} from '@/message/domain/message';
import {
  ConversationCreatedDomainEvent,
  UserAddedToConversationDomainEvent,
} from '@/conversation/domain/conversation';
import { MessageCreatedEvent } from '@/shared/events/message-created.event';
import { MessageReplyEvent } from '@/shared/events/message-reply.event';
import { MessageUpdatedEvent } from '@/shared/events/message-updated.event';
import { MessageDeletedEvent } from '@/shared/events/message-deleted.event';
import { ConversationCreatedEvent } from '@/shared/events/conversation-created.event';
import { ConversationInvitedEvent } from '@/shared/events/conversation-invited.event';

type DomainEvent =
  | MessageCreatedDomainEvent
  | MessageUpdatedDomainEvent
  | MessageDeletedDomainEvent
  | ConversationCreatedDomainEvent
  | UserAddedToConversationDomainEvent;

@Injectable()
export class DomainEventPublisher {
  constructor(private readonly eventEmitter: EventEmitter2) {}

  publish(domainEvents: readonly DomainEvent[]): void {
    for (const domainEvent of domainEvents) {
      if (domainEvent instanceof MessageCreatedDomainEvent) {
        this.publishMessageCreatedEvent(domainEvent);
        continue;
      } 
      if (domainEvent instanceof MessageUpdatedDomainEvent) {
        this.publishMessageUpdatedEvent(domainEvent);
        continue;
      } 
      if (domainEvent instanceof MessageDeletedDomainEvent) {
        this.publishMessageDeletedEvent(domainEvent);
        continue;
      } 
      if (domainEvent instanceof ConversationCreatedDomainEvent) {
        this.publishConversationCreatedEvent(domainEvent);
        continue;
      } 
      if (domainEvent instanceof UserAddedToConversationDomainEvent) {
        this.publishUserAddedToConversationEvent(domainEvent);
        continue;
      }
    }
  }

  private publishMessageCreatedEvent(domainEvent: MessageCreatedDomainEvent): void {
    if (domainEvent.parentId) {
      const integrationEvent = new MessageReplyEvent(
        domainEvent.messageId,
        domainEvent.conversationId,
        domainEvent.authorId,
        domainEvent.content,
        domainEvent.createdAt,
        domainEvent.parentId,
      );
      this.eventEmitter.emit('message.reply', integrationEvent);
    } 
    const integrationEvent = new MessageCreatedEvent(
      domainEvent.messageId,
      domainEvent.conversationId,
      domainEvent.authorId,
      domainEvent.content,
      domainEvent.createdAt,
    );
    this.eventEmitter.emit('message.created', integrationEvent);
  }

  private publishMessageUpdatedEvent(domainEvent: MessageUpdatedDomainEvent): void {
    const integrationEvent = new MessageUpdatedEvent(
      domainEvent.messageId,
      domainEvent.conversationId,
      domainEvent.authorId,
      domainEvent.content,
      domainEvent.updatedAt,
    );
    this.eventEmitter.emit('message.updated', integrationEvent);
  }

  private publishMessageDeletedEvent(domainEvent: MessageDeletedDomainEvent): void {
    const integrationEvent = new MessageDeletedEvent(
      domainEvent.messageId,
      domainEvent.conversationId,
      domainEvent.authorId,
    );
    this.eventEmitter.emit('message.deleted', integrationEvent);
  }

  private publishConversationCreatedEvent(domainEvent: ConversationCreatedDomainEvent): void {
    const integrationEvent = new ConversationCreatedEvent(
      domainEvent.conversationId,
      domainEvent.name,
      domainEvent.type,
      domainEvent.owner,
      domainEvent.participants,
    );
    this.eventEmitter.emit('conversation.created', integrationEvent);
  }

  private publishUserAddedToConversationEvent(domainEvent: UserAddedToConversationDomainEvent): void {
    const integrationEvent = new ConversationInvitedEvent(
      domainEvent.conversationId,
      domainEvent.userId,
      domainEvent.addedBy,
    );
    this.eventEmitter.emit('conversation.invited', integrationEvent);
  }
}
