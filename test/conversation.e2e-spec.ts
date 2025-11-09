import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import type { App } from 'supertest/types';
import { AppModule } from '@/app.module';
import { type DSL, dsl as createDSL } from './dsl/dsl';
import { faker } from '@faker-js/faker/locale/pt_BR';

describe('Conversation (e2e)', () => {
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

  describe('createConversation', () => {
    it('should create a conversation and return its details', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const response = await dsl.conversation.createConversation(
        {
          name: faker.lorem.words(3),
          type: 'group',
          participants: [],
        },
        sessionCookie,
      );

      dsl.conversation.assert(response).toBeConversationCreated();
      expect(response.body.owner).toBe(loginResponse.body.id);
      expect(response.body.participants).toContain(loginResponse.body.id);
    });

    it('should require authentication to create a conversation', async () => {
      const response = await dsl.conversation.createConversation({
        name: faker.lorem.words(3),
        type: 'direct',
        participants: [],
      });

      dsl.conversation.assert(response).toBeUnauthorized();
    });

    it('should not create a conversation with invalid type', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const response = await dsl.conversation.createConversation(
        {
          name: faker.lorem.words(3),
          type: 'invalid' as any,
          participants: [],
        },
        sessionCookie,
      );

      dsl.conversation.assert(response).toBeBadRequest();
    });
  });

  describe('listConversations', () => {
    it('should list conversations for authenticated user', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');
      await dsl.conversation.createConversation(
        { name: 'Test Conversation 1', type: 'group', participants: [] },
        sessionCookie,
      );
      await dsl.conversation.createConversation(
        { name: 'Test Conversation 2', type: 'direct', participants: [] },
        sessionCookie,
      );

      const response = await dsl.conversation.listConversations(sessionCookie);

      dsl.conversation.assert(response).toBeConversationListSuccessful(2);
    });

    it('should list only conversations for a participant user', async () => {
      const password = faker.internet.password({ length: 6 });
      const username1 = faker.internet.username();
      const username2 = faker.internet.username();
      await Promise.all([username1, username2].map(async (username) => {
        await dsl.user.createUser({ username, password, passwordConfirmation: password });
        const userResponse = await dsl.user.loginUser({ username, password });
        const sessionCookie = userResponse.headers['set-cookie'].join('; ');
        await dsl.conversation.createConversation(
          { name: `${username} - Conversation`, type: 'group', participants: [] },
          sessionCookie,
        );
      }));

      const user1Login = await dsl.user.loginUser({ username: username1, password });
      const user1SessionCookie = user1Login.headers['set-cookie'].join('; ');
      const response = await dsl.conversation.listConversations(user1SessionCookie);

      dsl.conversation.assert(response).toBeConversationListSuccessful(1);
      expect(response.body.conversations[0].name).toBe(`${username1} - Conversation`);
    });

    it('should require authentication to list conversations', async () => {
      const response = await dsl.conversation.listConversations();

      dsl.conversation.assert(response).toBeUnauthorized();
    });
  });

  describe('getConversation', () => {
    it('should get conversation details for owner', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const createResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const response = await dsl.conversation.getConversation(
        createResponse.body.id,
        sessionCookie,
      );

      dsl.conversation.assert(response).toBeConversationRetrieved();
      expect(response.body.id).toBe(createResponse.body.id);
    });

    it('should get conversation details for participant', async () => {
      const password = faker.internet.password({ length: 6 });
      const owner = faker.internet.username();
      const participant = faker.internet.username();
      await dsl.user.createUser({ username: owner, password, passwordConfirmation: password });
      const participantResponse = await dsl.user.createUser({ username: participant, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username: owner, password });
      const ownerCookie = loginResponse.headers['set-cookie'].join('; ');
      const createResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [participantResponse.body.id] },
        ownerCookie,
      );
      const { headers } = await dsl.user.loginUser({ username: owner, password });
      const participantCookie = headers['set-cookie'].join('; ');

      const response = await dsl.conversation.getConversation(
        createResponse.body.id,
        participantCookie,
      );

      dsl.conversation.assert(response).toBeConversationRetrieved();
      expect(response.body.id).toBe(createResponse.body.id);
      expect(response.body.participants).toContain(participantResponse.body.id);
    });

    it('should not get conversation details for non participant', async () => {
      const password = faker.internet.password({ length: 6 });
      const owner = faker.internet.username();
      const nonParticipant = faker.internet.username();
      await dsl.user.createUser({ username: owner, password, passwordConfirmation: password });
      await dsl.user.createUser({ username: nonParticipant, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username: owner, password });
      const ownerCookie = loginResponse.headers['set-cookie'].join('; ');
      const createResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        ownerCookie,
      );
      const { headers } = await dsl.user.loginUser({ username: nonParticipant, password });
      const nonParticipantCookie = headers['set-cookie'].join('; ');

      const response = await dsl.conversation.getConversation(
        createResponse.body.id,
        nonParticipantCookie,
      );

      dsl.conversation.assert(response).toBeForbidden();
    });

    it('should require authentication to get conversation', async () => {
      const response = await dsl.conversation.getConversation(faker.string.uuid());

      dsl.conversation.assert(response).toBeUnauthorized();
    });
  });

  describe('addUserToConversation', () => {
    it('should add a user to conversation', async () => {
      const password = faker.internet.password({ length: 6 });
      const user1 = faker.internet.username();
      const user2 = faker.internet.username();
      await dsl.user.createUser({ username: user1, password, passwordConfirmation: password });
      const user2Response = await dsl.user.createUser({ 
        username: user2, 
        password, 
        passwordConfirmation: password,
      });
      const loginResponse = await dsl.user.loginUser({ username: user1, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');
      const createResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const response = await dsl.conversation.addUserToConversation(
        createResponse.body.id,
        user2Response.body.id,
        sessionCookie,
      );

      dsl.conversation.assert(response).toBeUserAdded();
      expect(response.body.participants).toContain(user2Response.body.id);
    });

    it('should not add user to conversation if not participant', async () => {
      const password = faker.internet.password({ length: 6 });
      const owner = faker.internet.username();
      const nonParticipant = faker.internet.username();
      await dsl.user.createUser({ username: owner, password, passwordConfirmation: password });
      const nonParticipantResponse = await dsl.user.createUser({ username: nonParticipant, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username: owner, password });
      const ownerCookie = loginResponse.headers['set-cookie'].join('; ');
      const createResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        ownerCookie,
      );
      const { headers } = await dsl.user.loginUser({ username: nonParticipant, password });
      const nonParticipantCookie = headers['set-cookie'].join('; ');

      const response = await dsl.conversation.addUserToConversation(
        createResponse.body.id,
        nonParticipantResponse.body.id,
        nonParticipantCookie,
      );

      dsl.conversation.assert(response).toBeForbidden();
    });

    it('should not add participant beyond limit of 2 for direct messages', async () => {
      const password = faker.internet.password({ length: 6 });
      const owner = faker.internet.username();
      await dsl.user.createUser({ username: owner, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username: owner, password });
      const ownerCookie = loginResponse.headers['set-cookie'].join('; ');
      const user1 = await dsl.user.createUser({ username: faker.internet.username(), password, passwordConfirmation: password });
      const user2 = await dsl.user.createUser({ username: faker.internet.username(), password, passwordConfirmation: password });

      const createResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'direct', participants: [user1.body.id] },
        ownerCookie,
      );

      const response = await dsl.conversation.addUserToConversation(
        createResponse.body.id,
        user2.body.id,
        ownerCookie,
      );

      dsl.conversation.assert(response).toBeBadRequest();
    });

    it('should require authentication to add user', async () => {
      const response = await dsl.conversation.addUserToConversation(
        faker.string.uuid(),
        faker.string.uuid(),
      );

      dsl.conversation.assert(response).toBeUnauthorized();
    });
  });

  describe('leaveConversation', () => {
    it('should allow participant to leave conversation', async () => {
      const password = faker.internet.password({ length: 6 });
      const owner = faker.internet.username();
      const participant = faker.internet.username();
      await dsl.user.createUser({ username: owner, password, passwordConfirmation: password });
      const participantResponse = await dsl.user.createUser({ username: participant, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username: owner, password });
      const ownerCookie = loginResponse.headers['set-cookie'].join('; ');
      const createResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [participantResponse.body.id] },
        ownerCookie,
      );
      const { headers } = await dsl.user.loginUser({ username: participant, password });
      const participantCookie = headers['set-cookie'].join('; ');

      const response = await dsl.conversation.leaveConversation(
        createResponse.body.id,
        participantCookie,
      );

      dsl.conversation.assert(response).toBeConversationLeft();
    });

    it('should not allow owner to leave conversation', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');
      const createResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const response = await dsl.conversation.leaveConversation(
        createResponse.body.id,
        sessionCookie,
      );

      dsl.conversation.assert(response).toBeForbidden();
    });

    it('should require authentication to leave conversation', async () => {
      const response = await dsl.conversation.leaveConversation(faker.string.uuid());

      dsl.conversation.assert(response).toBeUnauthorized();
    });
  });

  describe('deleteConversation', () => {
    it('should allow owner to delete conversation', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const createResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [] },
        sessionCookie,
      );

      const response = await dsl.conversation.deleteConversation(
        createResponse.body.id,
        sessionCookie,
      );

      dsl.conversation.assert(response).toBeConversationDeleted();
    });

    it('should not allow participant to delete conversation', async () => {
      const password = faker.internet.password({ length: 6 });
      const owner = faker.internet.username();
      const participant = faker.internet.username();
      await dsl.user.createUser({ username: owner, password, passwordConfirmation: password });
      const participantResponse = await dsl.user.createUser({ username: participant, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username: owner, password });
      const ownerCookie = loginResponse.headers['set-cookie'].join('; ');
      const createResponse = await dsl.conversation.createConversation(
        { name: 'Test Conversation', type: 'group', participants: [participantResponse.body.id] },
        ownerCookie,
      );
      const { headers } = await dsl.user.loginUser({ username: participant, password });
      const participantCookie = headers['set-cookie'].join('; ');

      const response = await dsl.conversation.deleteConversation(
        createResponse.body.id,
        participantCookie,
      );

      dsl.conversation.assert(response).toBeForbidden();
    });

    it('should require authentication to delete conversation', async () => {
      const response = await dsl.conversation.deleteConversation(faker.string.uuid());

      dsl.conversation.assert(response).toBeUnauthorized();
    });
  });
});
