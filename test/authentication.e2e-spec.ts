import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModule } from '@nestjs/testing';
import type { App } from 'supertest/types';
import { AppModule } from '@/app.module';
import { type DSL, dsl as createDSL } from './dsl/dsl';
import { faker } from '@faker-js/faker/locale/pt_BR';

describe('Authentication (e2e)', () => {
  let app: INestApplication<App>;
  let dsl: DSL;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
    dsl = createDSL(app);
  });

  afterEach(async () => {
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
});