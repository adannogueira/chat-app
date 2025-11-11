import { Injectable } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';
import { MessageCreatedEvent } from '@/shared/events/message-created.event';
import { ConversationService } from '@/conversation/application/conversation.service';
import { LokiLoggerService } from '@/logger/loki-logger.service';

@Injectable()
export class ConversationLastMessageUpdaterListener {

  constructor(
    private readonly conversationService: ConversationService,
    private readonly logger: LokiLoggerService,
  ) {}

  @OnEvent('message.created')
  async handleMessageCreated(event: MessageCreatedEvent) {
    try {
      await this.conversationService.updateLastMessageTimestamp({
        conversationId: event.conversationId,
        timestamp: event.createdAt,
      });
    } catch (err) {
      const error = err instanceof Error ? err : new Error(String(err));
      this.logger.error(
        `Failed to update conversation ${event.conversationId}: ${error.message}`,
        error.stack,
        ConversationLastMessageUpdaterListener.name,
      );
    }
  }
}
