import { faker } from "@faker-js/faker/locale/pt_BR";
import { Conversation, ConversationType } from "./conversation";
import { randomUUID } from "node:crypto";

describe('Conversation', () => {
  describe('create', () => {
    it.each([
      ['null', null as unknown as string],
      ['empty', '']
    ])('Does not allow creation with %s name', (_, name) => {
      const owner = randomUUID();

      const tryConversationCreation = () => 
        Conversation.create(name, ConversationType.GROUP, owner, []);

      expect(tryConversationCreation).toThrow();
    });

    it.each([
      ['invalid string', 'invalid' as unknown as ConversationType],
      ['null', null as unknown as ConversationType],
      ['undefined', undefined as unknown as ConversationType],
    ])('Does not allow creation with %s type', (_, type) => {
      const name = faker.lorem.words(3);
      const owner = randomUUID();

      const tryConversationCreation = () => 
        Conversation.create(name, type, owner, []);

      expect(tryConversationCreation).toThrow();
    });

    it('Generates id upon creation', () => {
      const name = faker.lorem.words(3);
      const owner = randomUUID();
      
      const conversation = Conversation.create(name, ConversationType.GROUP, owner, []);

      expect(conversation.name).toBe(name);
      expect(conversation.type).toBe(ConversationType.GROUP);
      expect(conversation.owner).toBe(owner);
      expect(conversation.id).toBeTruthy();
      expect(conversation.lastMessage).toBeNull();
    });

    it('Ensures owner is always included in participants', () => {
      const name = faker.lorem.words(3);
      const owner = randomUUID();
      
      const conversation = Conversation.create(name, ConversationType.DIRECT, owner, []);

      expect(conversation.participants).toContain(owner);
      expect(conversation.participants.length).toBe(1);
    });

    it('Adds additional participants along with owner', () => {
      const name = faker.lorem.words(3);
      const owner = randomUUID();
      const participant1 = randomUUID();
      const participant2 = randomUUID();
      
      const conversation = Conversation.create(
        name, 
        ConversationType.GROUP, 
        owner, 
        [participant1, participant2]
      );

      expect(conversation.participants).toContain(owner);
      expect(conversation.participants).toContain(participant1);
      expect(conversation.participants).toContain(participant2);
      expect(conversation.participants.length).toBe(3);
    });

    it('Ensures participants are unique', () => {
      const name = faker.lorem.words(3);
      const owner = randomUUID();
      const participant = randomUUID();
      
      const conversation = Conversation.create(
        name, 
        ConversationType.GROUP, 
        owner, 
        [participant, participant, owner]
      );

      expect(conversation.participants.length).toBe(2);
      expect(conversation.participants).toContain(owner);
      expect(conversation.participants).toContain(participant);
    });

    it('Creates direct conversation type', () => {
      const name = faker.lorem.words(2);
      const owner = randomUUID();
      
      const conversation = Conversation.create(name, ConversationType.DIRECT, owner, []);

      expect(conversation.type).toBe(ConversationType.DIRECT);
    });

    it('Creates group conversation type', () => {
      const name = faker.lorem.words(3);
      const owner = randomUUID();
      
      const conversation = Conversation.create(name, ConversationType.GROUP, owner, []);

      expect(conversation.type).toBe(ConversationType.GROUP);
    });
  });

  describe('from', () => {
    it('Recreates conversation from stored data', () => {
      const id = randomUUID();
      const name = faker.lorem.words(3);
      const type = ConversationType.GROUP;
      const owner = randomUUID();
      const participant1 = randomUUID();
      const participant2 = randomUUID();
      const participants = [participant1, participant2];
      const lastMessage = new Date();

      const conversation = Conversation.from(id, name, type, participants, lastMessage, owner);

      expect(conversation.id).toBe(id);
      expect(conversation.name).toBe(name);
      expect(conversation.type).toBe(type);
      expect(conversation.owner).toBe(owner);
      expect(conversation.lastMessage).toEqual(lastMessage);
      expect(conversation.participants).toContain(participant1);
      expect(conversation.participants).toContain(participant2);
      expect(conversation.participants).toContain(owner);
    });

    it('Recreates conversation with null lastMessage', () => {
      const id = randomUUID();
      const name = faker.lorem.words(3);
      const owner = randomUUID();

      const conversation = Conversation.from(
        id, 
        name, 
        ConversationType.DIRECT, 
        [], 
        null, 
        owner
      );

      expect(conversation.lastMessage).toBeNull();
    });

    it('Ensures owner is included in participants even if not in array', () => {
      const id = randomUUID();
      const name = faker.lorem.words(3);
      const owner = randomUUID();
      const participant = randomUUID();

      const conversation = Conversation.from(
        id, 
        name, 
        ConversationType.GROUP, 
        [participant], 
        null, 
        owner
      );

      expect(conversation.participants).toContain(owner);
      expect(conversation.participants).toContain(participant);
      expect(conversation.participants.length).toBe(2);
    });
  });

  describe('addParticipant', () => {
    it('Adds a new participant to the conversation', () => {
      const owner = randomUUID();
      const newParticipant = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        []
      );

      conversation.addParticipant(newParticipant);

      expect(conversation.participants).toContain(newParticipant);
      expect(conversation.participants.length).toBe(2);
    });

    it('Does not add duplicate participants', () => {
      const owner = randomUUID();
      const participant = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        [participant]
      );

      conversation.addParticipant(participant);

      expect(conversation.participants.length).toBe(2);
      expect(conversation.participants.filter(p => p === participant).length).toBe(1);
    });

    it('Throws error when adding participant to full direct conversation', () => {
      const owner = randomUUID();
      const participant1 = randomUUID();
      const participant2 = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(2), 
        ConversationType.DIRECT, 
        owner, 
        [participant1]
      );

      const addParticipant = () => conversation.addParticipant(participant2);

      expect(addParticipant).toThrow('Cannot add participant: conversation is full');
    });

    it('Throws error when adding participant to full group conversation', () => {
      const owner = randomUUID();
      const participants = Array.from({ length: 9 }, () => randomUUID());
      const newParticipant = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        participants
      );

      const addParticipant = () => conversation.addParticipant(newParticipant);

      expect(addParticipant).toThrow('Cannot add participant: conversation is full');
      expect(conversation.participants.length).toBe(10);
    });
  });

  describe('removeParticipant', () => {
    it('Removes a participant from the conversation', () => {
      const owner = randomUUID();
      const participant = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        [participant]
      );

      const updated = conversation.removeParticipant(participant);

      expect(updated.participants).not.toContain(participant);
      expect(updated.participants.length).toBe(1);
      expect(updated.participants).toContain(owner);
    });

    it('Throws error when trying to remove the owner from participants', () => {
      const owner = randomUUID();
      const participant = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        [participant]
      );

      const removeOwner = () => conversation.removeParticipant(owner);

      expect(removeOwner).toThrow('Owner cannot leave the conversation');
      expect(conversation.participants).toContain(owner);
      expect(conversation.owner).toBe(owner);
    });
  });

  describe('isParticipant', () => {
    it('Returns true when user is a participant', () => {
      const owner = randomUUID();
      const participant = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        [participant]
      );

      expect(conversation.isParticipant(participant)).toBe(true);
      expect(conversation.isParticipant(owner)).toBe(true);
    });

    it('Returns false when user is not a participant', () => {
      const owner = randomUUID();
      const nonParticipant = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        []
      );

      expect(conversation.isParticipant(nonParticipant)).toBe(false);
    });
  });

  describe('isOwner', () => {
    it('Returns true when user is the owner', () => {
      const owner = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        []
      );

      expect(conversation.isOwner(owner)).toBe(true);
    });

    it('Returns false when user is not the owner', () => {
      const owner = randomUUID();
      const otherUser = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        [otherUser]
      );

      expect(conversation.isOwner(otherUser)).toBe(false);
    });
  });

  describe('isFull', () => {
    it('Returns false for direct conversation with 1 participant', () => {
      const owner = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(2), 
        ConversationType.DIRECT, 
        owner, 
        []
      );

      expect(conversation.isFull()).toBe(false);
    });

    it('Returns true for direct conversation with 2 participants', () => {
      const owner = randomUUID();
      const participant = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(2), 
        ConversationType.DIRECT, 
        owner, 
        [participant]
      );

      expect(conversation.isFull()).toBe(true);
    });

    it('Returns false for group conversation with less than 10 participants', () => {
      const owner = randomUUID();
      const participants = Array.from({ length: 5 }, () => randomUUID());
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        participants
      );

      expect(conversation.isFull()).toBe(false);
      expect(conversation.participants.length).toBe(6);
    });

    it('Returns true for group conversation with 10 participants', () => {
      const owner = randomUUID();
      const participants = Array.from({ length: 9 }, () => randomUUID());
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        participants
      );

      expect(conversation.isFull()).toBe(true);
      expect(conversation.participants.length).toBe(10);
    });
  });

  describe('participants getter', () => {
    it('Returns array of participant IDs', () => {
      const owner = randomUUID();
      const participant1 = randomUUID();
      const participant2 = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        [participant1, participant2]
      );

      const participants = conversation.participants;

      expect(Array.isArray(participants)).toBe(true);
      expect(participants).toContain(owner);
      expect(participants).toContain(participant1);
      expect(participants).toContain(participant2);
      expect(participants.length).toBe(3);
    });

    it('Returns empty array plus owner when no additional participants', () => {
      const owner = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        []
      );

      const participants = conversation.participants;

      expect(participants.length).toBe(1);
      expect(participants).toContain(owner);
    });
  });

  describe('canLeave', () => {
    it('Returns false when user is the owner', () => {
      const owner = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        []
      );

      expect(conversation.canLeave(owner)).toBe(false);
    });

    it('Returns true when user is a participant but not the owner', () => {
      const owner = randomUUID();
      const participant = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        [participant]
      );

      expect(conversation.canLeave(participant)).toBe(true);
    });

    it('Returns false when user is not a participant', () => {
      const owner = randomUUID();
      const nonParticipant = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3), 
        ConversationType.GROUP, 
        owner, 
        []
      );

      expect(conversation.canLeave(nonParticipant)).toBe(false);
    });
  });

  describe('updateLastMessage', () => {
    it('Updates the lastMessage timestamp', () => {
      const owner = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3),
        ConversationType.GROUP,
        owner,
        [],
      );

      expect(conversation.lastMessage).toBeNull();

      const messageTimestamp = new Date('2025-11-09T12:00:00Z');
      const updatedConversation = conversation.updateLastMessage(messageTimestamp);

      expect(updatedConversation.lastMessage).toEqual(messageTimestamp);
    });

    it('Can update lastMessage multiple times', () => {
      const owner = randomUUID();
      const conversation = Conversation.create(
        faker.lorem.words(3),
        ConversationType.GROUP,
        owner,
        [],
      );

      const firstMessage = new Date('2025-11-09T12:00:00Z');
      const secondMessage = new Date('2025-11-09T13:00:00Z');

      conversation.updateLastMessage(firstMessage);
      expect(conversation.lastMessage).toEqual(firstMessage);

      conversation.updateLastMessage(secondMessage);
      expect(conversation.lastMessage).toEqual(secondMessage);
    });
  });
});
