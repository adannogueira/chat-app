import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import type { App } from 'supertest/types';
import { AppModule } from '@/app.module';
import { type DSL, dsl as createDSL } from './dsl/dsl';
import { faker } from '@faker-js/faker/locale/pt_BR';

describe('Authentication (e2e)', () => {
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

  describe('createUser', () => {
    it('should create a user and return its session token on success', async () => {
      const password = faker.internet.password({ length: 6 });
      const response = await dsl.user.createUser({
        username: faker.internet.username(),
        password,
        passwordConfirmation: password,
      });
      dsl.user.assert(response).toBeAccountCreated();
    });

    it('should not create a user with invalid username', async () => {
      const password = faker.internet.password({ length: 6 });
      const response = await dsl.user.createUser({
        username: 'a',
        password,
        passwordConfirmation: password,
      });
      dsl.user.assert(response).toBeBadRequest();
    });

    it('should not create an user with a password shorter than 6 characters', async () => {
      const password = faker.internet.password({ length: 5 });
      const response = await dsl.user.createUser({
        username: faker.internet.username(),
        password,
        passwordConfirmation: password,
      });
      dsl.user.assert(response).toBeBadRequest();
    });

    it("should not create a user if password doesn't match confirmation", async () => {
      const response = await dsl.user.createUser({
        username: faker.internet.username(),
        password: faker.internet.password({ length: 7 }),
        passwordConfirmation: faker.internet.password({ length: 6 }),
      });
      dsl.user.assert(response).toBeBadRequest();
    });

    it('should not create a user with an already registered username', async () => {
      const username = faker.internet.username();
      const password = faker.internet.password({ length: 6 });
      await dsl.user.createUser({
        username,
        password,
        passwordConfirmation: password,
      });
      const response = await dsl.user.createUser({
        username,
        password,
        passwordConfirmation: password,
      });
      dsl.user.assert(response).toBeConflict();
    });
  });

  describe('loginUser', () => {
    it('should login succesfully with correct credentials', async () => {
      const username = faker.internet.username();
      const password = faker.internet.password({ length: 6 });
      await dsl.user.createUser({
        username,
        password,
        passwordConfirmation: password,
      });
      const response = await dsl.user.loginUser({
        username,
        password,
      });
      dsl.user.assert(response).toBeLoginSuccessful();
    });

    it('should not login with incorrect password', async () => {
      const username = faker.internet.username();
      const password = faker.internet.password({ length: 6 });
      await dsl.user.createUser({
        username,
        password,
        passwordConfirmation: password,
      });
      const response = await dsl.user.loginUser({
        username,
        password: faker.internet.password({ length: 6 }),
      });
      dsl.user.assert(response).toBeBadRequest();
    });

    it('should not login with non existing user', async () => {
      const response = await dsl.user.loginUser({
        username: faker.internet.username(),
        password: faker.internet.password({ length: 6 }),
      });
      dsl.user.assert(response).toBeBadRequest();
    });
  });

  describe('listUsers', () => {
    it('should list users matching partial username query', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await Promise.all([
        username,
        faker.internet.username({ firstName: 'Zendaya' }),
        faker.internet.username({ firstName: 'Zendaya' })
      ].map(async (username) => {
        await dsl.user.createUser({ username, password, passwordConfirmation: password });
      }));
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const response = await dsl.user.listUsers({ username: 'zenday' }, sessionCookie);

      dsl.user.assert(response).toBeUserListSuccessful(2);
      expect(response.body.users.every((user: any) => user.username.startsWith('Zenday'))).toBeTruthy();
      expect(response.body.users[0].lastSeenAt).toBeDefined();
    });

    it('should not include current user in the list', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username({ firstName: 'test' });
      await Promise.all([username, `${username}2`].map(async (username) => {
        await dsl.user.createUser({ username, password, passwordConfirmation: password });
      }));
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const response = await dsl.user.listUsers({ username: 'test' }, sessionCookie);

      dsl.user.assert(response).toBeUserListSuccessful(1);
      expect(response.body.users[0].username).toBe(`${username}2`);
      expect(response.body.users.some((u: any) => u.username === username)).toBe(false);
    });

    it('should require authentication to list users', async () => {
      const response = await dsl.user.listUsers({ username: 'test' });
      
      dsl.user.assert(response).toBeUnauthorized();
    });

    it('should require at least 3 characters in username query', async () => {
      const password = faker.internet.password({ length: 6 });
      const username = faker.internet.username();
      await dsl.user.createUser({ username, password, passwordConfirmation: password });
      const loginResponse = await dsl.user.loginUser({ username, password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const response = await dsl.user.listUsers({ username: 'te' }, sessionCookie);

      dsl.user.assert(response).toBeBadRequest();
    });

    it('should support pagination', async () => {
      const password = faker.internet.password({ length: 6 });
      await Promise.all(Array.from({ length: 5 }, (_, i) => i + 1).map(async (i) => {
        return dsl.user.createUser({
          username: `user${i}`,
          password,
          passwordConfirmation: password,
        });
      }));
      const loginResponse = await dsl.user.loginUser({ username: 'user1', password });
      const sessionCookie = loginResponse.headers['set-cookie'].join('; ');

      const page1Response = await dsl.user.listUsers({ username: 'user', limit: 2, page: 1 }, sessionCookie);
      const page2Response = await dsl.user.listUsers({ username: 'user', limit: 2, page: 2 }, sessionCookie);

      dsl.user.assert(page1Response).toBeUserListSuccessful();
      dsl.user.assert(page2Response).toBeUserListSuccessful();
      expect(page1Response.body.users.length).toBe(2);
      expect(page2Response.body.users.length).toBe(2);
      expect(page1Response.body.page).toBe(1);
      expect(page2Response.body.page).toBe(2);
      expect(page1Response.body.limit).toBe(2);
      expect(page2Response.body.limit).toBe(2);
    });
  });
});