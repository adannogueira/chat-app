import { Module } from '@nestjs/common';
import { ConversationLastMessageUpdaterListener } from './listeners/conversation-last-message-updater.listener';
import { ConversationModule } from '@/conversation/conversation.module';

@Module({
  imports: [ConversationModule],
  providers: [ConversationLastMessageUpdaterListener],
})
export class MessagingModule {}
