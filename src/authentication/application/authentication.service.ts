import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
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

@Injectable()
export class AuthenticationService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly jwtService: JwtService,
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

  async authenticateUser(username: string, plainPassword: string): Promise<UserDTO & { token: string }> {
    const user = User.create(username, plainPassword);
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
    const token = this.getJwtToken(user.id);
    return { id: foundUser.id, username: foundUser.username, token };
  }

  async getUserById(id: string): Promise<UserDTO> {
    const result = await this.userRepository.getById(id);
    if (result.isError()) throw new UserNotFoundError();
    const user = result.unwrap();
    return { id: user.id, username: user.username };
  }

  getJwtToken(userId: string): string {
    const payload = { userId };
    const token = this.jwtService.sign(payload);
    return token;
  }

  async getUserByUsername(username: string): Promise<UserDTO> {
    const result = await this.userRepository.getByUsername(username);
    if (result.isError()) throw new UserNotFoundError();
    const user = result.unwrap();
    return { id: user.id, username: user.username };
  }
}