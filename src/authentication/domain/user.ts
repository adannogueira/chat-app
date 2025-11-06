import { compareSync, hashSync } from "bcrypt";
import { randomUUID } from "node:crypto";
import z from "zod";

export class User {
  private static readonly idSchema = z.uuid('id should be an UUID').nonempty({message: 'id should be a string' });
  private static readonly usernameSchema = z
    .string({ message: 'username should be a string' })
    .nonempty({ message: 'username should be informed' })
  private static readonly passwordSchema = z
    .string({ message: 'password should be a string' })
    .min(6, 'password should be at least 6 characters long')
    .describe('Strong password containing at least 6 characters');

  private constructor(
    readonly id: string,
    readonly username: string,
    readonly password: string,
  ) {}

  static create(usernameData: string, plainPassword: string) {
    User.usernameSchema.parse(usernameData)
    const id = randomUUID()
    const password = User.createPassword(plainPassword);
    return new User(id, usernameData, password);
  }

  static from(id: string, username: string, hash: string) {
    return new User(
      User.idSchema.parse(id),
      User.usernameSchema.parse(username),
      User.passwordSchema.parse(hash)
    );
  }

  comparePassword(plainPassword: string) {
    return compareSync(plainPassword, this.password);
  }

  private static createPassword(plainPassword: string) {
    const password = User.passwordSchema.parse(plainPassword);
    const hash = hashSync(password, 10);
    return hash;
  }
}