import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { MessageCreatedEvent } from '@/shared/events/message-created.event';
import { ConversationService } from '@/conversation/application/conversation.service';

@Injectable()
export class ConversationLastMessageUpdaterListener {
  private readonly logger = new Logger(ConversationLastMessageUpdaterListener.name);

  constructor(private readonly conversationService: ConversationService) {}

  @OnEvent('message.created')
  async handleMessageCreated(event: MessageCreatedEvent) {
    this.logger.log(`Updating lastMessage for conversation ${event.conversationId}`);

    try {
      await this.conversationService.updateLastMessageTimestamp({
        conversationId: event.conversationId,
        timestamp: event.createdAt,
      });
      this.logger.log(`Updated lastMessage for conversation ${event.conversationId}`);
    } catch (error) {
      this.logger.error(`Failed to update conversation ${event.conversationId}`, error);
    }
  }
}
