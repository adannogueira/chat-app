export class ConversationInvitedEvent {
  constructor(
    public readonly conversationId: string,
    public readonly userId: string,
    public readonly addedBy: string,
  ) {}
}
