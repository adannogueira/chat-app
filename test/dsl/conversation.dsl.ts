import { HttpStatus, type INestApplication } from '@nestjs/common';
import request from 'supertest';

export const conversation: ConversationDSL = (app: INestApplication) => {
  return Object.freeze({
    async createConversation(
      data: { name: string; type: 'direct' | 'group'; participants: string[] },
      sessionCookie?: string,
    ) {
      return await request(app.getHttpServer())
        .post('/conversations')
        .set('Cookie', sessionCookie || '')
        .send({
          name: data.name,
          type: data.type,
          participants: data.participants,
        });
    },
    async listConversations(sessionCookie?: string) {
      return await request(app.getHttpServer())
        .get('/conversations')
        .set('Cookie', sessionCookie || '');
    },
    async getConversation(conversationId: string, sessionCookie?: string) {
      return await request(app.getHttpServer())
        .get(`/conversations/${conversationId}`)
        .set('Cookie', sessionCookie || '');
    },
    async addUserToConversation(
      conversationId: string,
      userId: string,
      sessionCookie?: string,
    ) {
      return await request(app.getHttpServer())
        .post(`/conversations/${conversationId}/participants`)
        .set('Cookie', sessionCookie || '')
        .send({ userId });
    },
    async leaveConversation(conversationId: string, sessionCookie?: string) {
      return await request(app.getHttpServer())
        .delete(`/conversations/${conversationId}/participants`)
        .set('Cookie', sessionCookie || '');
    },
    async deleteConversation(conversationId: string, sessionCookie?: string) {
      return await request(app.getHttpServer())
        .delete(`/conversations/${conversationId}`)
        .set('Cookie', sessionCookie || '');
    },
    assert,
  });
};

export function assert(response: request.Response) {
  return Object.freeze({
    toBeConversationCreated() {
      expect(response.statusCode).toBe(HttpStatus.CREATED);
      expect(response.body.id).toBeTruthy();
      expect(response.body.name).toBeTruthy();
      expect(response.body.type).toBeTruthy();
      expect(response.body.participants).toBeDefined();
      expect(Array.isArray(response.body.participants)).toBe(true);
      expect(response.body.owner).toBeTruthy();
    },
    toBeConversationListSuccessful(expectedCount?: number) {
      expect(response.statusCode).toBe(HttpStatus.OK);
      expect(response.body.conversations).toBeDefined();
      expect(Array.isArray(response.body.conversations)).toBe(true);
      if (expectedCount !== undefined) {
        expect(response.body.conversations.length).toBe(expectedCount);
      }
      
      for (const conv of response.body.conversations) {
        expect(conv.id).toBeDefined();
        expect(conv.name).toBeDefined();
        expect(conv.type).toBeDefined();
        expect(conv.participants).toBeDefined();
        expect(conv.owner).toBeDefined();
      }
    },
    toBeConversationRetrieved() {
      expect(response.statusCode).toBe(HttpStatus.OK);
      expect(response.body.id).toBeTruthy();
      expect(response.body.name).toBeTruthy();
      expect(response.body.type).toBeTruthy();
      expect(response.body.participants).toBeDefined();
      expect(response.body.owner).toBeTruthy();
    },
    toBeUserAdded() {
      expect(response.statusCode).toBe(HttpStatus.CREATED);
      expect(response.body.participants).toBeDefined();
      expect(Array.isArray(response.body.participants)).toBe(true);
    },
    toBeConversationLeft() {
      expect(response.statusCode).toBe(HttpStatus.OK);
      expect(response.body.message).toBeTruthy();
    },
    toBeConversationDeleted() {
      expect(response.statusCode).toBe(HttpStatus.OK);
      expect(response.body.message).toBeTruthy();
    },
    toBeBadRequest() {
      expect(response.body.statusCode).toBe(HttpStatus.BAD_REQUEST);
    },
    toBeUnauthorized() {
      expect([HttpStatus.UNAUTHORIZED, HttpStatus.FORBIDDEN]).toContain(response.body.statusCode);
    },
    toBeForbidden() {
      expect(response.body.statusCode).toBe(HttpStatus.FORBIDDEN);
    },
    toBeNotFound() {
      expect(response.body.statusCode).toBe(HttpStatus.NOT_FOUND);
    },
  });
}

type ConversationDSL = (app: INestApplication<any>) => Readonly<{
  createConversation(
    data: {
      name: string;
      type: 'direct' | 'group';
      participants: string[];
    },
    sessionCookie?: string,
  ): Promise<any>;
  listConversations(sessionCookie?: string): Promise<any>;
  getConversation(conversationId: string, sessionCookie?: string): Promise<any>;
  addUserToConversation(
    conversationId: string,
    userId: string,
    sessionCookie?: string,
  ): Promise<any>;
  leaveConversation(conversationId: string, sessionCookie?: string): Promise<any>;
  deleteConversation(conversationId: string, sessionCookie?: string): Promise<any>;
  assert: (response: request.Response) => Readonly<{
    toBeConversationCreated(): void;
    toBeConversationListSuccessful(expectedCount?: number): void;
    toBeConversationRetrieved(): void;
    toBeUserAdded(): void;
    toBeConversationLeft(): void;
    toBeConversationDeleted(): void;
    toBeBadRequest(): void;
    toBeUnauthorized(): void;
    toBeForbidden(): void;
    toBeNotFound(): void;
  }>;
}>;
