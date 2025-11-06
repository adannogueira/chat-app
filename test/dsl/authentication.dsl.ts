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
      expect(response.body.token).toBeTruthy();
    },
    toBeBadRequest() {
      expect(response.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
    },
    toBeConflict() {
      expect(response.body.statusCode).toBe(HttpStatus.CONFLICT);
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
    assert: (response: request.Response) => Readonly<{
        toBeAccountCreated(): void;
        toBeLoginSuccessful(): void;
        toBeBadRequest(): void;
        toBeConflict(): void;
    }>;
}>