import { HttpStatus, type INestApplication } from '@nestjs/common';
import request from 'supertest';

export const message: MessageDSL = (app: INestApplication) => {
  return Object.freeze({
    async sendMessage(
      data: { content: string; conversationId: string; parentId?: string },
      sessionCookie?: string,
    ) {
      return await request(app.getHttpServer())
        .post('/messages')
        .set('Cookie', sessionCookie || '')
        .send({
          content: data.content,
          conversationId: data.conversationId,
          parentId: data.parentId,
        });
    },
    async listMessages(
      conversationId: string,
      query?: { limit?: number; before?: string; after?: string },
      sessionCookie?: string,
    ) {
      let url = `/messages/conversation/${conversationId}`;
      const params = new URLSearchParams();
      if (query?.limit) params.append('limit', query.limit.toString());
      if (query?.before) params.append('before', query.before);
      if (query?.after) params.append('after', query.after);
      if (params.toString()) url += `?${params.toString()}`;

      return await request(app.getHttpServer())
        .get(url)
        .set('Cookie', sessionCookie || '');
    },
    async listReplies(messageId: string, sessionCookie?: string) {
      return await request(app.getHttpServer())
        .get(`/messages/${messageId}/replies`)
        .set('Cookie', sessionCookie || '');
    },
    async editMessage(
      messageId: string,
      content: string,
      sessionCookie?: string,
    ) {
      return await request(app.getHttpServer())
        .put(`/messages/${messageId}`)
        .set('Cookie', sessionCookie || '')
        .send({ content });
    },
    async deleteMessage(messageId: string, sessionCookie?: string) {
      return await request(app.getHttpServer())
        .delete(`/messages/${messageId}`)
        .set('Cookie', sessionCookie || '');
    },
    assert,
  });
};

export function assert(response: request.Response) {
  return Object.freeze({
    toBeMessageSent() {
      expect(response.statusCode).toBe(HttpStatus.CREATED);
      expect(response.body.id).toBeTruthy();
      expect(response.body.content).toBeTruthy();
      expect(response.body.authorId).toBeTruthy();
      expect(response.body.conversationId).toBeTruthy();
      expect(response.body.isEdited).toBeDefined();
      expect(response.body.createdAt).toBeTruthy();
      expect(response.body.updatedAt).toBeTruthy();
    },
    toBeMessageListSuccessful(expectedCount?: number) {
      expect(response.statusCode).toBe(HttpStatus.OK);
      expect(response.body.messages).toBeDefined();
      expect(Array.isArray(response.body.messages)).toBe(true);
      if (expectedCount !== undefined) {
        expect(response.body.messages.length).toBe(expectedCount);
      }
      
      for (const msg of response.body.messages) {
        expect(msg.id).toBeDefined();
        expect(msg.content).toBeDefined();
        expect(msg.authorId).toBeDefined();
        expect(msg.conversationId).toBeDefined();
        expect(msg.isEdited).toBeDefined();
        expect(msg.createdAt).toBeDefined();
        expect(msg.updatedAt).toBeDefined();
      }
    },
    toBeRepliesListSuccessful(expectedCount?: number) {
      expect(response.statusCode).toBe(HttpStatus.OK);
      expect(response.body.replies).toBeDefined();
      expect(Array.isArray(response.body.replies)).toBe(true);
      if (expectedCount !== undefined) {
        expect(response.body.replies.length).toBe(expectedCount);
      }
      
      for (const reply of response.body.replies) {
        expect(reply.id).toBeDefined();
        expect(reply.content).toBeDefined();
        expect(reply.authorId).toBeDefined();
        expect(reply.conversationId).toBeDefined();
        expect(reply.parentId).toBeDefined();
        expect(reply.isEdited).toBeDefined();
        expect(reply.createdAt).toBeDefined();
        expect(reply.updatedAt).toBeDefined();
      }
    },
    toBeMessageEdited() {
      expect(response.statusCode).toBe(HttpStatus.OK);
      expect(response.body.id).toBeTruthy();
      expect(response.body.content).toBeTruthy();
      expect(response.body.isEdited).toBe(true);
      expect(response.body.updatedAt).toBeTruthy();
    },
    toBeMessageDeleted() {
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

type MessageDSL = (app: INestApplication<any>) => Readonly<{
  sendMessage(
    data: {
      content: string;
      conversationId: string;
      parentId?: string;
    },
    sessionCookie?: string,
  ): Promise<any>;
  listMessages(
    conversationId: string,
    query?: { limit?: number; before?: string; after?: string },
    sessionCookie?: string,
  ): Promise<any>;
  listReplies(messageId: string, sessionCookie?: string): Promise<any>;
  editMessage(
    messageId: string,
    content: string,
    sessionCookie?: string,
  ): Promise<any>;
  deleteMessage(messageId: string, sessionCookie?: string): Promise<any>;
  assert: (response: request.Response) => Readonly<{
    toBeMessageSent(): void;
    toBeMessageListSuccessful(expectedCount?: number): void;
    toBeRepliesListSuccessful(expectedCount?: number): void;
    toBeMessageEdited(): void;
    toBeMessageDeleted(): void;
    toBeBadRequest(): void;
    toBeUnauthorized(): void;
    toBeForbidden(): void;
    toBeNotFound(): void;
  }>;
}>;
