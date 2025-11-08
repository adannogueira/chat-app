import { Injectable } from '@nestjs/common';
import { BadRequestError } from './errors/bad-request.error';
import { User } from '../domain/user';
import { UserExistsError } from './errors/user-exists.error';
import { UserNotFoundError } from './errors/user-not-found.error';
import { UserRepository } from '../infra/user.repository';

type CreateUser = {
  username: string;
  password: string;
  passwordConfirmation: string;
};

export type UserDTO = {
  id: string;
  username: string;
};

export type UserListItemDTO = {
  username: string;
  lastSeenAt: string;
};

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly userRepository: UserRepository,
  ) {}

  async createUser({ username, password, passwordConfirmation }: CreateUser): Promise<UserDTO> {
    const user = User.create(username, password);
    const passwordMatch = user.comparePassword(passwordConfirmation)
    if (!passwordMatch) throw new BadRequestError('Password and confirmation mismatch');
    const foundUser = await this.userRepository.getByUsername(username);
    if (foundUser.isOk()) throw new UserExistsError();
    const result = await this.userRepository.create(user);
    if (result.isError()) {
      throw result.unwrap();
    }
    const createdUser = result.unwrap();
    return { id: createdUser.id, username: createdUser.username };
  }

  async authenticateUser(username: string, plainPassword: string): Promise<UserDTO> {
    const result = await this.userRepository.getByUsername(username);
    if (result.isError()) {
      if (result.error instanceof UserNotFoundError) {
        throw new BadRequestError('Invalid credentials provided');
      }
      throw result.unwrap();
    }
    const foundUser = result.unwrap();
    const passwordMatch = foundUser.comparePassword(plainPassword);
    if (!passwordMatch) throw new BadRequestError('Invalid credentials provided');
    return { id: foundUser.id, username: foundUser.username };
  }

  async getUserById(id: string): Promise<UserDTO> {
    const result = await this.userRepository.getById(id);
    if (result.isError()) throw new UserNotFoundError();
    const user = result.unwrap();
    return { id: user.id, username: user.username };
  }

  async getUserByUsername(username: string): Promise<UserDTO> {
    const result = await this.userRepository.getByUsername(username);
    if (result.isError()) throw new UserNotFoundError();
    const user = result.unwrap();
    return { id: user.id, username: user.username };
  }

  async listUsers(params: {
    usernameQuery: string;
    currentUserId: string;
    page: number;
    limit: number;
  }): Promise<{ users: UserListItemDTO[]; page: number; limit: number }> {
    const offset = (params.page - 1) * params.limit;
    const result = await this.userRepository.listUsers({
      usernameQuery: params.usernameQuery,
      excludeUserId: params.currentUserId,
      limit: params.limit,
      offset,
    });
    if (result.isError()) throw result.unwrap();
    const users = result.unwrap();
    const userDTOs = users.map((user) => ({
      username: user.username,
      lastSeenAt: user.lastSeenAt.toISOString(),
    }));
    return { users: userDTOs, page: params.page, limit: params.limit };
  }
}