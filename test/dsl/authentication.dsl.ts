import { HttpStatus, type INestApplication } from '@nestjs/common';
import request from 'supertest'

export const authentication: AuthDSL = (app: INestApplication) => {
  return Object.freeze({
    async createUser(data: { username: string; password: string; passwordConfirmation: string }) {
      return await request(app.getHttpServer())
        .post('/auth/register')
        .send({
          username: data.username,
          password: data.password,
          passwordConfirmation: data.passwordConfirmation
        })
    },
    async loginUser(data: { username: string; password: string }) {
      return await request(app.getHttpServer())
        .post('/auth/login')
        .send({ username: data.username, password: data.password })
    },
    async listUsers(data: { username: string; page?: number; limit?: number }, sessionCookie?: string) {
      try {
        return await request(app.getHttpServer())
          .get('/auth/users')
          .set('Cookie', sessionCookie || '')
          .query({ 
            username: data.username, 
            ...(data.page && { page: data.page }),
            ...(data.limit && { limit: data.limit })
          });
      } catch (error) {
        console.error('Error in listUsers DSL:', error);
        throw error;
      }
    },
    assert,
  });
}

export function assert(response: request.Response) {
  return Object.freeze({
    toBeAccountCreated() {
      expect(response.body.id).toBeTruthy();
      expect(response.body.username).toBeTruthy();
    },
    toBeLoginSuccessful() {
      expect(response.body.id).toBeTruthy();
      expect(response.body.username).toBeTruthy();
      const cookies = response.headers['set-cookie'] as string[] | undefined;
      expect(cookies).toBeDefined();
      expect(cookies?.some((cookie: string) => cookie.includes('connect.sid'))).toBe(true);
    },
    toBeBadRequest() {
      expect(response.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
    },
    toBeConflict() {
      expect(response.body.statusCode).toBe(HttpStatus.CONFLICT);
    },
    toBeUnauthorized() {
      expect([HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN]).toContain(response.body.statusCode);
    },
    toBeUserListSuccessful(expectedCount?: number) {
      expect(response.statusCode).toBe(HttpStatus.OK);
      expect(response.body.users).toBeDefined();
      expect(Array.isArray(response.body.users)).toBe(true);
      if (expectedCount !== undefined) {
        expect(response.body.users.length).toBe(expectedCount);
      }
      expect(response.body.page).toBeDefined();
      expect(response.body.limit).toBeDefined();
      
      for (const user of response.body.users) {
        expect(user.username).toBeDefined();
        expect(user.lastSeenAt).toBeDefined();
        expect(user.id).toBeUndefined();
        expect(user.password).toBeUndefined();
      }
    },
  });
}

type AuthDSL = (app: INestApplication<any>) => Readonly<{
    createUser(data: {
        username: string;
        password: string;
        passwordConfirmation: string;
    }): Promise<any>;
    loginUser(data: {
        username: string;
        password: string;
    }): Promise<any>;
    listUsers(data: {
        username: string;
        page?: number;
        limit?: number;
    }, sessionCookie?: string): Promise<any>;
    assert: (response: request.Response) => Readonly<{
        toBeAccountCreated(): void;
        toBeLoginSuccessful(): void;
        toBeBadRequest(): void;
        toBeConflict(): void;
        toBeUnauthorized(): void;
        toBeUserListSuccessful(expectedCount?: number): void;
    }>;
}>