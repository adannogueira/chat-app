import { Module } from '@nestjs/common';
import { ConversationLastMessageUpdaterListener } from './listeners/conversation-last-message-updater.listener';
import { WebSocketEventListener } from './listeners/websocket-event.listener';
import { ConversationModule } from '@/conversation/conversation.module';
import { MessagingGateway } from './gateway/messaging.gateway';
import { AuthenticationModule } from '@/authentication/auth.module';
import { LoggerModule } from '@/logger/logger.module';

@Module({
  imports: [ConversationModule, AuthenticationModule, LoggerModule],
  providers: [
    ConversationLastMessageUpdaterListener,
    WebSocketEventListener,
    MessagingGateway,
  ],
})
export class MessagingModule {}
