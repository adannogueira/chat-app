import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import type { App } from 'supertest/types';
import { AppModule } from '@/app.module';
import { type DSL, dsl as createDSL } from './dsl/dsl';
import { faker } from '@faker-js/faker/locale/pt_BR';

describe('Message (e2e)', () => {
  let app: INestApplication<App>;
  let dsl: DSL;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    dsl = createDSL(app);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('sendMessage', () => {
    it('should send a message to a conversation', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const response = await dsl.message.sendMessage(
        {
          content: faker.lorem.sentence(),
          conversationId: conversationResponse.body.id,
        },
        sessionCookie,
      );

      dsl.message.assert(response).toBeMessageSent();
      expect(response.body.authorId).toBe(loginResponse.body.id);
      expect(response.body.conversationId).toBe(conversationResponse.body.id);
      expect(response.body.parentId).toBeNull();
      expect(response.body.isEdited).toBe(false);
    });

    it('should update conversation lastMessage when message is sent', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );
      const initialConv = await dsl.conversation.getConversation(
        conversationResponse.body.id,
        sessionCookie,
      );
      expect(initialConv.body.lastMessage).toBeNull();

      const messageResponse = await dsl.message.sendMessage(
        {
          content: faker.lorem.sentence(),
          conversationId: conversationResponse.body.id,
        },
        sessionCookie,
      );

      await new Promise((resolve) => setTimeout(resolve, 100));
      const updatedConv = await dsl.conversation.getConversation(
        conversationResponse.body.id,
        sessionCookie,
      );
      expect(updatedConv.body.lastMessage).not.toBeNull();
      expect(new Date(updatedConv.body.lastMessage!).getTime()).toBeGreaterThanOrEqual(
        new Date(messageResponse.body.createdAt).getTime() - 1000,
      );
    });

    it('should send a reply message', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const messageResponse = await dsl.message.sendMessage(
        {
          content: faker.lorem.sentence(),
          conversationId: conversationResponse.body.id,
        },
        sessionCookie,
      );

      const replyResponse = await dsl.message.sendMessage(
        {
          content: faker.lorem.sentence(),
          conversationId: conversationResponse.body.id,
          parentId: messageResponse.body.id,
        },
        sessionCookie,
      );

      dsl.message.assert(replyResponse).toBeMessageSent();
      expect(replyResponse.body.parentId).toBe(messageResponse.body.id);
    });

    it('should require authentication to send a message', async () => {
      const response = await dsl.message.sendMessage({
        content: faker.lorem.sentence(),
        conversationId: faker.string.uuid(),
      });

      dsl.message.assert(response).toBeUnauthorized();
    });

    it('should not send message to conversation user is not part of', async () => {
      const password = faker.internet.password({ length: 6 });
      const user1 = faker.internet.username();
      const user2 = faker.internet.username();
      await dsl.user.createUser({ username: user1, password, passwordConfirmation: password });
      await dsl.user.createUser({ username: user2, password, passwordConfirmation: password });

      const user1Login = await dsl.user.loginUser({ username: user1, password });
      const user1Cookie = user1Login.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        user1Cookie,
      );

      const user2Login = await dsl.user.loginUser({ username: user2, password });
      const user2Cookie = user2Login.headers['set-cookie'].join('; ');

      const response = await dsl.message.sendMessage(
        {
          content: faker.lorem.sentence(),
          conversationId: conversationResponse.body.id,
        },
        user2Cookie,
      );

      dsl.message.assert(response).toBeForbidden();
    });

    it('should not send message with empty content', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const response = await dsl.message.sendMessage(
        {
          content: '',
          conversationId: conversationResponse.body.id,
        },
        sessionCookie,
      );

      dsl.message.assert(response).toBeBadRequest();
    });

    it('should not send message exceeding 1000 characters', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const response = await dsl.message.sendMessage(
        {
          content: 'a'.repeat(1001),
          conversationId: conversationResponse.body.id,
        },
        sessionCookie,
      );

      dsl.message.assert(response).toBeBadRequest();
    });
  });

  describe('listMessages', () => {
    it('should list messages in a conversation', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      await dsl.message.sendMessage(
        { content: 'Message 1', conversationId: conversationResponse.body.id },
        sessionCookie,
      );
      await dsl.message.sendMessage(
        { content: 'Message 2', conversationId: conversationResponse.body.id },
        sessionCookie,
      );

      const response = await dsl.message.listMessages(
        conversationResponse.body.id,
        undefined,
        sessionCookie,
      );

      dsl.message.assert(response).toBeMessageListSuccessful(2);
      expect(response.body.hasMore).toBe(false);
      expect(response.body.nextCursor).toBeUndefined();
    });

    it('should paginate messages with cursor', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const messageIds: string[] = [];
      for (let i = 0; i < 5; i++) {
        const msgResponse = await dsl.message.sendMessage(
          { content: `Message ${i}`, conversationId: conversationResponse.body.id },
          sessionCookie,
        );
        messageIds.push(msgResponse.body.id);
      }

      const firstPageResponse = await dsl.message.listMessages(
        conversationResponse.body.id,
        { limit: 2 },
        sessionCookie,
      );

      dsl.message.assert(firstPageResponse).toBeMessageListSuccessful(2);
      expect(firstPageResponse.body.hasMore).toBe(true);
      expect(firstPageResponse.body.nextCursor).toBeDefined();

      const secondPageResponse = await dsl.message.listMessages(
        conversationResponse.body.id,
        { limit: 2, before: firstPageResponse.body.nextCursor },
        sessionCookie,
      );

      dsl.message.assert(secondPageResponse).toBeMessageListSuccessful(2);
      expect(secondPageResponse.body.hasMore).toBe(true);

      const thirdPageResponse = await dsl.message.listMessages(
        conversationResponse.body.id,
        { limit: 2, before: secondPageResponse.body.nextCursor },
        sessionCookie,
      );

      dsl.message.assert(thirdPageResponse).toBeMessageListSuccessful(1);
      expect(thirdPageResponse.body.hasMore).toBe(false);
      expect(thirdPageResponse.body.nextCursor).toBeUndefined();
    });

    it('should require authentication to list messages', async () => {
      const response = await dsl.message.listMessages(faker.string.uuid());

      dsl.message.assert(response).toBeUnauthorized();
    });

    it('should not list messages from conversation user is not part of', async () => {
      const password = faker.internet.password({ length: 6 });
      const user1 = faker.internet.username();
      const user2 = faker.internet.username();
      await dsl.user.createUser({ username: user1, password, passwordConfirmation: password });
      await dsl.user.createUser({ username: user2, password, passwordConfirmation: password });

      const user1Login = await dsl.user.loginUser({ username: user1, password });
      const user1Cookie = user1Login.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        user1Cookie,
      );

      const user2Login = await dsl.user.loginUser({ username: user2, password });
      const user2Cookie = user2Login.headers['set-cookie'].join('; ');

      const response = await dsl.message.listMessages(
        conversationResponse.body.id,
        undefined,
        user2Cookie,
      );

      dsl.message.assert(response).toBeForbidden();
    });
  });

  describe('listReplies', () => {
    it('should list replies to a message', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const messageResponse = await dsl.message.sendMessage(
        { content: 'Original message', conversationId: conversationResponse.body.id },
        sessionCookie,
      );

      await dsl.message.sendMessage(
        {
          content: 'Reply 1',
          conversationId: conversationResponse.body.id,
          parentId: messageResponse.body.id,
        },
        sessionCookie,
      );
      await dsl.message.sendMessage(
        {
          content: 'Reply 2',
          conversationId: conversationResponse.body.id,
          parentId: messageResponse.body.id,
        },
        sessionCookie,
      );

      const response = await dsl.message.listReplies(
        messageResponse.body.id,
        sessionCookie,
      );

      dsl.message.assert(response).toBeRepliesListSuccessful(2);
    });

    it('should require authentication to list replies', async () => {
      const response = await dsl.message.listReplies(faker.string.uuid());

      dsl.message.assert(response).toBeUnauthorized();
    });
  });

  describe('editMessage', () => {
    it('should allow author to edit their message', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const messageResponse = await dsl.message.sendMessage(
        { content: 'Original content', conversationId: conversationResponse.body.id },
        sessionCookie,
      );

      const response = await dsl.message.editMessage(
        messageResponse.body.id,
        'Edited content',
        sessionCookie,
      );

      dsl.message.assert(response).toBeMessageEdited();
      expect(response.body.content).toBe('Edited content');
    });

    it('should not allow non-author to edit message', async () => {
      const password = faker.internet.password({ length: 6 });
      const user1 = faker.internet.username();
      const user2 = faker.internet.username();
      await dsl.user.createUser({ username: user1, password, passwordConfirmation: password });
      const user2Response = await dsl.user.createUser({ 
        username: user2, 
        password, 
        passwordConfirmation: password,
      });

      const user1Login = await dsl.user.loginUser({ username: user1, password });
      const user1Cookie = user1Login.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [user2Response.body.id] },
        user1Cookie,
      );

      const messageResponse = await dsl.message.sendMessage(
        { content: 'Original content', conversationId: conversationResponse.body.id },
        user1Cookie,
      );

      const user2Login = await dsl.user.loginUser({ username: user2, password });
      const user2Cookie = user2Login.headers['set-cookie'].join('; ');

      const response = await dsl.message.editMessage(
        messageResponse.body.id,
        'Edited content',
        user2Cookie,
      );

      dsl.message.assert(response).toBeForbidden();
    });

    it('should require authentication to edit message', async () => {
      const response = await dsl.message.editMessage(
        faker.string.uuid(),
        'Edited content',
      );

      dsl.message.assert(response).toBeUnauthorized();
    });

    it('should not edit message with empty content', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const messageResponse = await dsl.message.sendMessage(
        { content: 'Original content', conversationId: conversationResponse.body.id },
        sessionCookie,
      );

      const response = await dsl.message.editMessage(
        messageResponse.body.id,
        '',
        sessionCookie,
      );

      dsl.message.assert(response).toBeBadRequest();
    });
  });

  describe('deleteMessage', () => {
    it('should allow author to delete their message', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const messageResponse = await dsl.message.sendMessage(
        { content: 'Message to delete', conversationId: conversationResponse.body.id },
        sessionCookie,
      );

      const response = await dsl.message.deleteMessage(
        messageResponse.body.id,
        sessionCookie,
      );

      dsl.message.assert(response).toBeMessageDeleted();
    });

    it('should not allow non-author to delete message', async () => {
      const password = faker.internet.password({ length: 6 });
      const user1 = faker.internet.username();
      const user2 = faker.internet.username();
      await dsl.user.createUser({ username: user1, password, passwordConfirmation: password });
      const user2Response = await dsl.user.createUser({ 
        username: user2, 
        password, 
        passwordConfirmation: password,
      });

      const user1Login = await dsl.user.loginUser({ username: user1, password });
      const user1Cookie = user1Login.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [user2Response.body.id] },
        user1Cookie,
      );

      const messageResponse = await dsl.message.sendMessage(
        { content: 'Message to delete', conversationId: conversationResponse.body.id },
        user1Cookie,
      );

      const user2Login = await dsl.user.loginUser({ username: user2, password });
      const user2Cookie = user2Login.headers['set-cookie'].join('; ');

      const response = await dsl.message.deleteMessage(
        messageResponse.body.id,
        user2Cookie,
      );

      dsl.message.assert(response).toBeForbidden();
    });

    it('should require authentication to delete message', async () => {
      const response = await dsl.message.deleteMessage(faker.string.uuid());

      dsl.message.assert(response).toBeUnauthorized();
    });

    it('should cascade delete replies when parent is deleted', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const conversationResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const messageResponse = await dsl.message.sendMessage(
        { content: 'Parent message', conversationId: conversationResponse.body.id },
        sessionCookie,
      );

      await dsl.message.sendMessage(
        {
          content: 'Reply message',
          conversationId: conversationResponse.body.id,
          parentId: messageResponse.body.id,
        },
        sessionCookie,
      );

      await dsl.message.deleteMessage(messageResponse.body.id, sessionCookie);

      const repliesResponse = await dsl.message.listReplies(
        messageResponse.body.id,
        sessionCookie,
      );

      dsl.message.assert(repliesResponse).toBeNotFound();
    });
  });
});
