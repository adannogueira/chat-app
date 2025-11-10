import { Injectable } from '@nestjs/common';
import { PassportSerializer } from '@nestjs/passport';
import { AuthenticationService, type UserDTO } from '../application/authentication.service';

@Injectable()
export class SessionSerializer extends PassportSerializer {
  constructor(private readonly authenticationService: AuthenticationService) {
    super();
  }
  serializeUser(user: UserDTO, done: Function) {
    done(null, user.id);
  }
  async deserializeUser(userId: string, done: Function) {
    try {
      const userDb = await this.authenticationService.getUserById(userId);
      return userDb ? done(null, userDb) : done(null, null);
    } catch (error) {
      return done(null, null);
    }
  }
}
