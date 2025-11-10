import { Injectable } from '@nestjs/common';
import { ConversationRepository } from '../infra/conversation.repository';
import { Conversation, ConversationType } from '../domain/conversation';
import { ApplicationError } from '@/shared/application.error';
import { DomainEventPublisher } from '@/messaging/application/domain-event-publisher.service';

export type ConversationDTO = {
  id: string;
  name: string;
  type: string;
  participants: string[];
  lastMessage: string | null;
  owner: string;
};

@Injectable()
export class ConversationService {
  constructor(
    private readonly conversationRepository: ConversationRepository,
    private readonly domainEventPublisher: DomainEventPublisher,
  ) {}

  async createConversation(data: {
    name: string;
    type: ConversationType;
    owner: string;
    participants: string[];
  }): Promise<ConversationDTO> {
    const conversation = Conversation.create(data.name, data.type, data.owner, data.participants);
    const result = await this.conversationRepository.create(conversation);
    if (result.isError()) throw result.unwrap();
    const createdConversation = result.unwrap();
    
    const domainEvents = conversation.getEvents();
    this.domainEventPublisher.publish(domainEvents);
    conversation.clearEvents();
    
    return this.toDTO(createdConversation);
  }

  async addUserToConversation(data: {
    conversationId: string;
    userId: string;
    requestingUserId: string;
  }): Promise<ConversationDTO> {
    const result = await this.conversationRepository.getById(data.conversationId);
    if (result.isError()) throw result.unwrap();
    const conversation = result.unwrap();
    if (!conversation.isParticipant(data.requestingUserId)) {
      throw new ApplicationError({
        code: 403,
        message: 'You are not a participant of this conversation',
      });
    }
    if (conversation.isFull()) {
      throw new ApplicationError({
        code: 400,
        message: 'Conversation has reached maximum number of participants',
      });
    }
    const updatedConversation = conversation.addParticipant(data.userId, data.requestingUserId);
    const updateResult = await this.conversationRepository.update(updatedConversation);
    if (updateResult.isError()) throw updateResult.unwrap();
    
    const domainEvents = conversation.getEvents();
    this.domainEventPublisher.publish(domainEvents);
    conversation.clearEvents();
    
    return this.toDTO(updateResult.unwrap());
  }

  async leaveConversation(data: {
    conversationId: string;
    userId: string;
  }): Promise<void> {
    const result = await this.conversationRepository.getById(data.conversationId);
    if (result.isError()) throw result.unwrap();
    const conversation = result.unwrap();
    if (!conversation.isParticipant(data.userId)) {
      throw new ApplicationError({
        code: 403,
        message: 'You are not a participant of this conversation',
      });
    }
    if (!conversation.canLeave(data.userId)) {
      throw new ApplicationError({
        code: 403,
        message: 'Owner cannot leave the conversation',
      });
    }
    const updatedConversation = conversation.removeParticipant(data.userId);
    const updateResult = await this.conversationRepository.update(updatedConversation);
    if (updateResult.isError()) throw updateResult.unwrap();
  }

  async deleteConversation(data: {
    conversationId: string;
    userId: string;
  }): Promise<void> {
    const result = await this.conversationRepository.getById(data.conversationId);
    if (result.isError()) throw result.unwrap();
    const conversation = result.unwrap();
    if (!conversation.isOwner(data.userId)) {
      throw new ApplicationError({
        code: 403,
        message: 'Only the owner can delete this conversation',
      });
    }
    const deleteResult = await this.conversationRepository.delete(data.conversationId);
    if (deleteResult.isError()) throw deleteResult.unwrap();
  }

  async getConversation(data: {
    conversationId: string;
    userId: string;
  }): Promise<ConversationDTO> {
    const result = await this.conversationRepository.getById(data.conversationId);
    if (result.isError()) throw result.unwrap();
    const conversation = result.unwrap();
    if (!conversation.isParticipant(data.userId)) {
      throw new ApplicationError({
        code: 403,
        message: 'You are not a participant of this conversation',
      });
    }
    return this.toDTO(conversation);
  }

  async listConversations(userId: string): Promise<ConversationDTO[]> {
    const result = await this.conversationRepository.listByUserId(userId);
    if (result.isError()) throw result.unwrap();
    const conversations = result.unwrap();
    return conversations.map((conversation) => this.toDTO(conversation));
  }

  async updateLastMessageTimestamp(data: {
    conversationId: string;
    timestamp: Date;
  }): Promise<void> {
    const result = await this.conversationRepository.getById(data.conversationId);
    if (result.isError()) throw result.unwrap();
    
    const conversation = result.unwrap();
    const updatedConversation = conversation.updateLastMessage(data.timestamp);
    
    const updateResult = await this.conversationRepository.update(updatedConversation);
    if (updateResult.isError()) throw updateResult.unwrap();
  }

  private toDTO(conversation: Conversation): ConversationDTO {
    return {
      id: conversation.id,
      name: conversation.name,
      type: conversation.type,
      participants: conversation.participants,
      lastMessage: conversation.lastMessage ? conversation.lastMessage.toISOString() : null,
      owner: conversation.owner,
    };
  }
}
