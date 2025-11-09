import type { INestApplication } from '@nestjs/common';
import { authentication } from './authentication.dsl';
import { conversation } from './conversation.dsl';
import { message } from './message.dsl';

export const dsl = (app: INestApplication) =>
  Object.freeze({
    user: authentication(app),
    conversation: conversation(app),
    message: message(app),
  });

export type DSL = ReturnType<typeof dsl>;