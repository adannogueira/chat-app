import { Module } from '@nestjs/common';
import { MessageRepository } from './infra/message.repository';
import { MessageService } from './application/message.service';
import { MessageController } from './presentation/controllers/message.controller';
import { ConversationModule } from '@/conversation/conversation.module';

@Module({
  imports: [ConversationModule],
  providers: [MessageRepository, MessageService],
  controllers: [MessageController],
  exports: [MessageService],
})
export class MessageModule {}
