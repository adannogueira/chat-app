import type { Kysely } from 'kysely';
import type { DB } from 'kysely-codegen';
import { InjectKysely } from 'nestjs-kysely';
import { HttpStatus, Injectable } from '@nestjs/common';
import { User } from '../domain/user';
import { ApplicationError } from '@shared/application.error';
import { UserNotFoundError } from '../application/errors/user-not-found.error';
import { UserExistsError } from '../application/errors/user-exists.error';
import { Result } from '@/shared/lib/result';

@Injectable()
export class UserRepository {
  constructor(@InjectKysely() private readonly database: Kysely<DB>) {}

  async getByUsername(username: string) {
    const userData = await this.database
      .selectFrom('authentication.users')
      .where('username', '=', username)
      .select(['id', 'username', 'password'])
      .executeTakeFirst();
    if (!userData) return Result.fail(new UserNotFoundError());
    const user = User.from(userData.id, userData.username, userData.password);
    return Result.ok(user);
  }

  async getById(id: string) {
    const userData = await this.database
      .selectFrom('authentication.users')
      .where('id', '=', id)
      .select(['id', 'username', 'password'])
      .executeTakeFirst();
    if (!userData) return Result.fail(new UserNotFoundError());
    const user = User.from(userData.id, userData.username, userData.password);
    return Result.ok(user);
  }

  async create(data: User) {
    try {
      const existingUser = await this.getByUsername(data.username);
      if (existingUser.isOk()) return Result.fail(new UserExistsError());
      const userData = await this.database
        .insertInto('authentication.users')
        .values({
          id: data.id,
          username: data.username,
          password: data.password,
        })
        .returning(['id', 'username', 'password'])
        .executeTakeFirstOrThrow();
      const user = User.from(userData.id, userData.username, userData.password);
      return Result.ok(user);
    } catch (error) {
      return Result.fail(
        new ApplicationError({
          code: HttpStatus.INTERNAL_SERVER_ERROR,
          message: 'Internal server error occurred',
          originalError: error,
        }),
      );
    }
  }
}