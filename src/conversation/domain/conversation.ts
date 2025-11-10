import { randomUUID } from "node:crypto";
import z from "zod";

export enum ConversationType {
  DIRECT = 'direct',
  GROUP = 'group',
}

export class ConversationCreatedDomainEvent {
  constructor(
    public readonly conversationId: string,
    public readonly name: string,
    public readonly type: ConversationType,
    public readonly owner: string,
    public readonly participants: string[],
  ) {}
}

export class UserAddedToConversationDomainEvent {
  constructor(
    public readonly conversationId: string,
    public readonly userId: string,
    public readonly addedBy: string,
  ) {}
}

export class Conversation {
  private static readonly nameSchema = z
    .string({ message: 'name should be a string' })
    .nonempty({ message: 'name should be informed' });
  
  private static readonly typeSchema = z.enum(ConversationType, {
    message: 'type should be either direct or group',
  });

  private domainEvents: (ConversationCreatedDomainEvent | UserAddedToConversationDomainEvent)[] = [];

  private constructor(
    readonly id: string,
    readonly name: string,
    readonly type: ConversationType,
    private _participants: Set<string>,
    private _lastMessage: Date | null,
    readonly owner: string,
  ) {}

  static create(name: string, type: ConversationType, owner: string, participants: string[]) {
    Conversation.nameSchema.parse(name);
    Conversation.typeSchema.parse(type);
    const id = randomUUID();
    const uniqueParticipants = new Set([owner, ...participants]);
    const conversation = new Conversation(id, name, type, new Set([]), null, owner);
    uniqueParticipants.forEach((participant) => conversation.addParticipant(participant));
    
    conversation.domainEvents.push(
      new ConversationCreatedDomainEvent(id, name, type, owner, Array.from(uniqueParticipants))
    );
    
    return conversation;
  }

  static from(
    id: string,
    name: string,
    type: ConversationType,
    participants: string[],
    lastMessage: Date | null,
    owner: string,
  ) {
    const uniqueParticipants = new Set(participants);
    uniqueParticipants.add(owner);
    return new Conversation(id, name, type, uniqueParticipants, lastMessage, owner);
  }

  addParticipant(userId: string, addedBy?: string): Conversation {
    if (this._participants.has(userId)) return this;
    if (this.isFull()) throw new Error('Cannot add participant: conversation is full');
    this._participants.add(userId);
    
    if (addedBy) {
      this.domainEvents.push(
        new UserAddedToConversationDomainEvent(this.id, userId, addedBy)
      );
    }
    
    return this;
  }

  removeParticipant(userId: string): Conversation {
    if (!this._participants.has(userId)) return this;
    if (this.isOwner(userId)) {
      throw new Error('Owner cannot leave the conversation');
    }
    this._participants.delete(userId);
    return this;
  }

  updateLastMessage(messageTimestamp: Date): Conversation {
    this._lastMessage = messageTimestamp;
    return this;
  }

  canLeave(userId: string): boolean {
    return !this.isOwner(userId) && this.isParticipant(userId);
  }

  isParticipant(userId: string): boolean {
    return this._participants.has(userId);
  }

  isOwner(userId: string): boolean {
    return this.owner === userId;
  }

  isFull(): boolean {
    return this.type === ConversationType.DIRECT ? this._participants.size >= 2 : this._participants.size >= 10;
  }

  get participants(): string[] {
    return Array.from(this._participants);
  }

  get lastMessage(): Date | null {
    return this._lastMessage;
  }

  getEvents(): readonly (ConversationCreatedDomainEvent | UserAddedToConversationDomainEvent)[] {
    return [...this.domainEvents];
  }

  clearEvents(): void {
    this.domainEvents = [];
  }
}
