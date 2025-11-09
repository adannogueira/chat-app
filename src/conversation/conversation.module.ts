import { Module } from '@nestjs/common';
import { ConversationRepository } from './infra/conversation.repository';
import { ConversationService } from './application/conversation.service';
import { ConversationController } from './presentation/controllers/conversation.controller';

@Module({
  providers: [ConversationRepository, ConversationService],
  controllers: [ConversationController],
  exports: [ConversationService],
})
export class ConversationModule {}
