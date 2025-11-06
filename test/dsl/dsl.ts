import type { INestApplication } from '@nestjs/common';
import { authentication } from './authentication.dsl';

export const dsl = (app: INestApplication) =>
  Object.freeze({
    user: authentication(app),
  });

export type DSL = ReturnType<typeof dsl>;