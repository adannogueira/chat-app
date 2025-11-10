export class MessageUpdatedEvent {
  constructor(
    public readonly messageId: string,
    public readonly conversationId: string,
    public readonly authorId: string,
    public readonly content: string,
    public readonly updatedAt: Date,
  ) {}
}
