export class MessageDeletedEvent {
  constructor(
    public readonly messageId: string,
    public readonly conversationId: string,
    public readonly authorId: string,
  ) {}
}
