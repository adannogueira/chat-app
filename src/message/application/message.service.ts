import { Injectable } from '@nestjs/common';
import { EventEmitter2 } from '@nestjs/event-emitter';
import { MessageRepository } from '../infra/message.repository';
import { Message } from '../domain/message';
import { ApplicationError } from '@/shared/application.error';
import { ConversationService } from '@/conversation/application/conversation.service';
import { DomainEventPublisher } from '@/messaging/application/domain-event-publisher.service';

export type MessageDTO = {
  id: string;
  content: string;
  authorId: string;
  conversationId: string;
  parentId: string | null;
  isEdited: boolean;
  createdAt: string;
  updatedAt: string;
};

@Injectable()
export class MessageService {
  constructor(
    private readonly messageRepository: MessageRepository,
    private readonly conversationService: ConversationService,
    private readonly domainEventPublisher: DomainEventPublisher,
  ) {}

  async sendMessage(data: {
    content: string;
    authorId: string;
    conversationId: string;
    parentId?: string;
  }): Promise<MessageDTO> {
    const conversation = await this.conversationService.getConversation({
      conversationId: data.conversationId,
      userId: data.authorId,
    });
    if (!conversation) {
      throw new ApplicationError({
        code: 403,
        message: 'You are not a participant of this conversation',
      });
    }
    if (data.parentId) {
      const parentResult = await this.messageRepository.getById(data.parentId);
      if (parentResult.isError()) throw parentResult.unwrap();
      const parentMessage = parentResult.unwrap();
      if (parentMessage.conversationId !== data.conversationId) {
        throw new ApplicationError({
          code: 400,
          message: 'Parent message does not belong to this conversation',
        });
      }
    }
    const message = Message.create(
      data.content,
      data.authorId,
      data.conversationId,
      data.parentId || null,
    );
    const result = await this.messageRepository.create(message);
    if (result.isError()) throw result.unwrap();
    const createdMessage = result.unwrap();
    
    const domainEvents = message.getEvents();
    this.domainEventPublisher.publish(domainEvents);
    message.clearEvents();

    return this.toDTO(createdMessage);
  }

  async editMessage(data: {
    messageId: string;
    content: string;
    userId: string;
  }): Promise<MessageDTO> {
    const result = await this.messageRepository.getById(data.messageId);
    if (result.isError()) throw result.unwrap();
    const message = result.unwrap();
    if (!message.canEdit(data.userId)) {
      throw new ApplicationError({
        code: 403,
        message: 'You can only edit your own messages',
      });
    }
    const editedMessage = message.edit(data.content, data.userId);
    const updateResult = await this.messageRepository.update(editedMessage);
    if (updateResult.isError()) throw updateResult.unwrap();
    
    const domainEvents = message.getEvents();
    this.domainEventPublisher.publish(domainEvents);
    message.clearEvents();
    
    return this.toDTO(updateResult.unwrap());
  }

  async deleteMessage(data: {
    messageId: string;
    userId: string;
  }): Promise<void> {
    const result = await this.messageRepository.getById(data.messageId);
    if (result.isError()) throw result.unwrap();
    const message = result.unwrap();
    if (!message.canDelete(data.userId)) {
      throw new ApplicationError({
        code: 403,
        message: 'You can only delete your own messages',
      });
    }
    
    message.markAsDeleted();
    const domainEvents = message.getEvents();
    this.domainEventPublisher.publish(domainEvents);
    message.clearEvents();
    
    const deleteResult = await this.messageRepository.delete(data.messageId);
    if (deleteResult.isError()) throw deleteResult.unwrap();
  }

  async listMessages(data: {
    conversationId: string;
    userId: string;
    limit?: number;
    before?: string;
    after?: string;
  }): Promise<{ messages: MessageDTO[]; hasMore: boolean; nextCursor?: string }> {
    const conversation = await this.conversationService.getConversation({
      conversationId: data.conversationId,
      userId: data.userId,
    });
    if (!conversation) {
      throw new ApplicationError({
        code: 403,
        message: 'You are not a participant of this conversation',
      });
    }
    const result = await this.messageRepository.listByConversationId(
      data.conversationId,
      data.limit || 50,
      data.before,
      data.after,
    );
    if (result.isError()) throw result.unwrap();
    const { messages, hasMore } = result.unwrap();
    const messageDTOs = messages.map((message) => this.toDTO(message));
    
    return {
      messages: messageDTOs,
      hasMore,
      nextCursor: hasMore && messageDTOs.length > 0 ? messageDTOs[messageDTOs.length - 1]!.id : undefined,
    };
  }

  async listReplies(data: {
    messageId: string;
    userId: string;
  }): Promise<MessageDTO[]> {
    const result = await this.messageRepository.getById(data.messageId);
    if (result.isError()) throw result.unwrap();
    const parentMessage = result.unwrap();
    const conversation = await this.conversationService.getConversation({
      conversationId: parentMessage.conversationId,
      userId: data.userId,
    });
    if (!conversation) {
      throw new ApplicationError({
        code: 403,
        message: 'You are not a participant of this conversation',
      });
    }
    const repliesResult = await this.messageRepository.listRepliesByParentId(data.messageId);
    if (repliesResult.isError()) throw repliesResult.unwrap();
    const replies = repliesResult.unwrap();
    return replies.map((reply) => this.toDTO(reply));
  }

  private toDTO(message: Message): MessageDTO {
    return {
      id: message.id,
      content: message.content,
      authorId: message.authorId,
      conversationId: message.conversationId,
      parentId: message.parentId,
      isEdited: message.isEdited,
      createdAt: message.createdAt.toISOString(),
      updatedAt: message.updatedAt.toISOString(),
    };
  }
}
