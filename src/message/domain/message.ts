import { randomUUID } from "node:crypto";
import z from "zod";

export class MessageCreatedDomainEvent {
  constructor(
    public readonly messageId: string,
    public readonly conversationId: string,
    public readonly authorId: string,
    public readonly content: string,
    public readonly createdAt: Date,
    public readonly parentId: string | null,
  ) {}
}

export class MessageUpdatedDomainEvent {
  constructor(
    public readonly messageId: string,
    public readonly conversationId: string,
    public readonly authorId: string,
    public readonly content: string,
    public readonly updatedAt: Date,
  ) {}
}

export class MessageDeletedDomainEvent {
  constructor(
    public readonly messageId: string,
    public readonly conversationId: string,
    public readonly authorId: string,
  ) {}
}

export class Message {
  private static readonly contentSchema = z
    .string({ message: 'content should be a string' })
    .trim()
    .min(1, { message: 'content should not be empty' })
    .max(1000, { message: 'content should not exceed 1000 characters' });

  private static readonly uuidSchema = z
    .uuid({ message: 'id should be a valid UUID' });

  private domainEvents: (MessageCreatedDomainEvent | MessageUpdatedDomainEvent | MessageDeletedDomainEvent)[] = [];

  private constructor(
    readonly id: string,
    private _content: string,
    readonly authorId: string,
    readonly conversationId: string,
    readonly createdAt: Date,
    private _updatedAt: Date,
    private _isEdited: boolean,
    readonly parentId: string | null,
  ) {}

  static create(
    content: string,
    authorId: string,
    conversationId: string,
    parentId: string | null = null,
  ): Message {
    const id = randomUUID();
    const now = new Date();
    const parsedContent = Message.contentSchema.parse(content);
    const message = new Message(
      id,
      parsedContent,
      Message.uuidSchema.parse(authorId),
      Message.uuidSchema.parse(conversationId),
      now,
      now,
      false,
      parentId ? Message.uuidSchema.parse(parentId) : null,
    );
    
    message.domainEvents.push(
      new MessageCreatedDomainEvent(id, conversationId, authorId, parsedContent, now, parentId)
    );
    
    return message;
  }

  static from(
    id: string,
    content: string,
    authorId: string,
    conversationId: string,
    createdAt: Date,
    updatedAt: Date,
    isEdited: boolean,
    parentId: string | null,
  ) {
    return new Message(id, content, authorId, conversationId, createdAt, updatedAt, isEdited, parentId);
  }

  edit(newContent: string, editorId: string): Message {
    if (this.authorId !== editorId) {
      throw new Error('Only the author can edit this message');
    }
    const parsedContent = Message.contentSchema.parse(newContent);
    if (this._content === parsedContent) {
      return this;
    }
    this._content = parsedContent;
    this._updatedAt = new Date();
    this._isEdited = true;
    
    this.domainEvents.push(
      new MessageUpdatedDomainEvent(this.id, this.conversationId, this.authorId, parsedContent, this._updatedAt)
    );
    
    return this;
  }

  markAsDeleted(): void {
    this.domainEvents.push(
      new MessageDeletedDomainEvent(this.id, this.conversationId, this.authorId)
    );
  }

  canEdit(userId: string): boolean {
    return this.authorId === userId;
  }

  canDelete(userId: string): boolean {
    return this.authorId === userId;
  }

  isReply(): boolean {
    return this.parentId !== null;
  }

  get content(): string {
    return this._content;
  }

  get updatedAt(): Date {
    return this._updatedAt;
  }

  get isEdited(): boolean {
    return this._isEdited;
  }

  getEvents(): readonly (MessageCreatedDomainEvent | MessageUpdatedDomainEvent | MessageDeletedDomainEvent)[] {
    return [...this.domainEvents];
  }

  clearEvents(): void {
    this.domainEvents = [];
  }
}
