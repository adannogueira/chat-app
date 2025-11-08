import { Injectable } from '@nestjs/common';
import { PassportSerializer } from '@nestjs/passport';
import { AuthenticationService } from '../application/authentication.service';
import { User } from '../domain/user';

@Injectable()
export class SessionSerializer extends PassportSerializer {
  constructor(private readonly authenticationService: AuthenticationService) {
    super();
  }
  serializeUser(user: User, done: Function) {
    done(null, user);
  }
  async deserializeUser(user: User, done: Function) {
    const userDb = await this.authenticationService.getUserById(user.id);
    return userDb ? done(null, userDb) : done(null, null);
  }
}
