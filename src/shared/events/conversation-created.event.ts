export class ConversationCreatedEvent {
  constructor(
    public readonly conversationId: string,
    public readonly name: string,
    public readonly type: string,
    public readonly owner: string,
    public readonly participants: string[],
  ) {}
}
