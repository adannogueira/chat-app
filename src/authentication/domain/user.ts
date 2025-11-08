import { compareSync, hashSync } from "bcrypt";
import { randomUUID } from "node:crypto";
import z from "zod";

export class User {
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
    readonly lastSeenAt: Date,
  ) {}

  static create(usernameData: string, plainPassword: string) {
    User.usernameSchema.parse(usernameData)
    const id = randomUUID()
    const password = User.createPassword(plainPassword);
    return new User(id, usernameData, password, new Date());
  }

  static from(id: string, username: string, hash: string, lastSeenAt: Date) {
    return new User(id, username, hash, lastSeenAt);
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