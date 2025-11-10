import { faker } from "@faker-js/faker/locale/pt_BR";
import { Message, MessageCreatedDomainEvent } from "./message";
import { randomUUID } from "node:crypto";

describe('Message', () => {
  describe('create', () => {
    it.each([
      ['null', null as unknown as string],
      ['empty', ''],
      ['whitespace only', '   '],
    ])('Does not allow creation with %s content', (_, content) => {
      const authorId = randomUUID();
      const conversationId = randomUUID();

      const tryMessageCreation = () => 
        Message.create(content, authorId, conversationId);

      expect(tryMessageCreation).toThrow();
    });

    it('Does not allow content longer than 1000 characters', () => {
      const content = 'a'.repeat(1001);
      const authorId = randomUUID();
      const conversationId = randomUUID();

      const tryMessageCreation = () => 
        Message.create(content, authorId, conversationId);

      expect(tryMessageCreation).toThrow('content should not exceed 1000 characters');
    });

    it.each([
      ['invalid authorId', 'invalid-uuid', randomUUID()],
      ['invalid conversationId', randomUUID(), 'invalid-uuid'],
    ])('Does not allow creation with %s', (_, authorId, conversationId) => {
      const content = faker.lorem.sentence();

      const tryMessageCreation = () => 
        Message.create(content, authorId, conversationId);

      expect(tryMessageCreation).toThrow();
    });

    it('Generates id and timestamps upon creation', () => {
      const content = faker.lorem.sentence();
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const beforeCreation = new Date();
      
      const message = Message.create(content, authorId, conversationId);
      const afterCreation = new Date();

      expect(message.id).toBeTruthy();
      expect(message.content).toBe(content);
      expect(message.authorId).toBe(authorId);
      expect(message.conversationId).toBe(conversationId);
      expect(message.isEdited).toBe(false);
      expect(message.parentId).toBeNull();
      expect(message.createdAt.getTime()).toBeGreaterThanOrEqual(beforeCreation.getTime());
      expect(message.createdAt.getTime()).toBeLessThanOrEqual(afterCreation.getTime());
      expect(message.updatedAt).toEqual(message.createdAt);
      
      const events = message.getEvents();
      expect(events).toHaveLength(1);
      expect(events[0]).toBeInstanceOf(MessageCreatedDomainEvent);
      expect(events[0]!.messageId).toBe(message.id);
      expect(events[0]!.conversationId).toBe(conversationId);
      expect(events[0]!.authorId).toBe(authorId);
      expect(events[0]!.content).toBe(content);
      expect(events[0]!.createdAt).toEqual(message.createdAt);
    });

    it('Creates message with valid content at maximum length', () => {
      const content = 'a'.repeat(1000);
      const authorId = randomUUID();
      const conversationId = randomUUID();
      
      const message = Message.create(content, authorId, conversationId);

      expect(message.content).toBe(content);
      expect(message.content.length).toBe(1000);
    });

    it('Creates a reply message with parentId', () => {
      const content = faker.lorem.sentence();
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const parentId = randomUUID();
      
      const message = Message.create(content, authorId, conversationId, parentId);

      expect(message.parentId).toBe(parentId);
      expect(message.isReply()).toBe(true);
    });

    it('Does not allow invalid parentId', () => {
      const content = faker.lorem.sentence();
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const invalidParentId = 'invalid-uuid';

      const tryMessageCreation = () => 
        Message.create(content, authorId, conversationId, invalidParentId);

      expect(tryMessageCreation).toThrow();
    });

    it('Creates a regular message without parentId', () => {
      const content = faker.lorem.sentence();
      const authorId = randomUUID();
      const conversationId = randomUUID();
      
      const message = Message.create(content, authorId, conversationId);

      expect(message.parentId).toBeNull();
      expect(message.isReply()).toBe(false);
    });
  });

  describe('from', () => {
    it('Recreates message from stored data', () => {
      const id = randomUUID();
      const content = faker.lorem.sentence();
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const createdAt = new Date('2024-01-01T00:00:00Z');
      const updatedAt = new Date('2024-01-02T00:00:00Z');
      const isEdited = true;
      const parentId = randomUUID();

      const message = Message.from(
        id,
        content,
        authorId,
        conversationId,
        createdAt,
        updatedAt,
        isEdited,
        parentId,
      );

      expect(message.id).toBe(id);
      expect(message.content).toBe(content);
      expect(message.authorId).toBe(authorId);
      expect(message.conversationId).toBe(conversationId);
      expect(message.createdAt).toEqual(createdAt);
      expect(message.updatedAt).toEqual(updatedAt);
      expect(message.isEdited).toBe(isEdited);
      expect(message.parentId).toBe(parentId);
    });

    it('Recreates message without parentId', () => {
      const id = randomUUID();
      const content = faker.lorem.sentence();
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const createdAt = new Date();
      const updatedAt = new Date();

      const message = Message.from(
        id,
        content,
        authorId,
        conversationId,
        createdAt,
        updatedAt,
        false,
        null,
      );

      expect(message.parentId).toBeNull();
      expect(message.isReply()).toBe(false);
      expect(message.isEdited).toBe(false);
    });
  });

  describe('edit', () => {
    it('Allows author to edit message content', () => {
      jest.useFakeTimers();
      const now = new Date('2025-11-09T00:00:00Z');
      jest.setSystemTime(now);
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const originalContent = faker.lorem.sentence();
      const newContent = faker.lorem.sentence();
      const message = Message.create(originalContent, authorId, conversationId);
      const originalUpdatedAt = message.updatedAt;
      jest.advanceTimersByTime(1000);

      const editedMessage = message.edit(newContent, authorId);

      expect(editedMessage.content).toBe(newContent);
      expect(editedMessage.isEdited).toBe(true);
      expect(editedMessage.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
      jest.useRealTimers();
    });

    it('Throws error when non-author tries to edit', () => {
      const authorId = randomUUID();
      const otherUserId = randomUUID();
      const conversationId = randomUUID();
      const content = faker.lorem.sentence();
      const message = Message.create(content, authorId, conversationId);

      const tryEdit = () => message.edit('New content', otherUserId);

      expect(tryEdit).toThrow('Only the author can edit this message');
      expect(message.content).toBe(content);
      expect(message.isEdited).toBe(false);
    });

    it('Does not mark as edited when content is unchanged', () => {
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const content = faker.lorem.sentence();
      const message = Message.create(content, authorId, conversationId);

      const editedMessage = message.edit(content, authorId);

      expect(editedMessage.isEdited).toBe(false);
      expect(editedMessage.content).toBe(content);
    });

    it('Does not allow editing with empty content', () => {
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const content = faker.lorem.sentence();
      const message = Message.create(content, authorId, conversationId);

      const tryEdit = () => message.edit('', authorId);

      expect(tryEdit).toThrow();
    });

    it('Does not allow editing with content exceeding 1000 characters', () => {
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const content = faker.lorem.sentence();
      const message = Message.create(content, authorId, conversationId);
      const longContent = 'a'.repeat(1001);

      const tryEdit = () => message.edit(longContent, authorId);

      expect(tryEdit).toThrow('content should not exceed 1000 characters');
    });

    it('Updates updatedAt timestamp when content changes', () => {
      jest.useFakeTimers();
      const now = new Date('2025-11-09T00:00:00Z');
      jest.setSystemTime(now);

      const authorId = randomUUID();
      const conversationId = randomUUID();
      const content = faker.lorem.sentence();
      const message = Message.create(content, authorId, conversationId);
      const originalUpdatedAt = message.updatedAt;
      jest.advanceTimersByTime(1000);

      const newContent = faker.lorem.sentence();
      const editedMessage = message.edit(newContent, authorId);

      expect(editedMessage.updatedAt.getTime()).toBeGreaterThan(originalUpdatedAt.getTime());
      jest.useRealTimers();
    });
  });

  describe('canEdit', () => {
    it('Returns true when user is the author', () => {
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const content = faker.lorem.sentence();
      const message = Message.create(content, authorId, conversationId);

      expect(message.canEdit(authorId)).toBe(true);
    });

    it('Returns false when user is not the author', () => {
      const authorId = randomUUID();
      const otherUserId = randomUUID();
      const conversationId = randomUUID();
      const content = faker.lorem.sentence();
      const message = Message.create(content, authorId, conversationId);

      expect(message.canEdit(otherUserId)).toBe(false);
    });
  });

  describe('canDelete', () => {
    it('Returns true when user is the author', () => {
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const content = faker.lorem.sentence();
      const message = Message.create(content, authorId, conversationId);

      expect(message.canDelete(authorId)).toBe(true);
    });

    it('Returns false when user is not the author', () => {
      const authorId = randomUUID();
      const otherUserId = randomUUID();
      const conversationId = randomUUID();
      const content = faker.lorem.sentence();
      const message = Message.create(content, authorId, conversationId);

      expect(message.canDelete(otherUserId)).toBe(false);
    });
  });

  describe('isReply', () => {
    it('Returns true when message has parentId', () => {
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const parentId = randomUUID();
      const content = faker.lorem.sentence();
      const message = Message.create(content, authorId, conversationId, parentId);

      expect(message.isReply()).toBe(true);
    });

    it('Returns false when message has no parentId', () => {
      const authorId = randomUUID();
      const conversationId = randomUUID();
      const content = faker.lorem.sentence();
      const message = Message.create(content, authorId, conversationId);

      expect(message.isReply()).toBe(false);
    });
  });
});
