export class MessageReplyEvent {
  constructor(
    public readonly messageId: string,
    public readonly conversationId: string,
    public readonly authorId: string,
    public readonly content: string,
    public readonly createdAt: Date,
    public readonly parentId: string,
  ) {}
}
