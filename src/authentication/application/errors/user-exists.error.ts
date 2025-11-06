import { HttpStatus } from '@nestjs/common';
import { ApplicationError } from '@shared/application.error';

export class UserExistsError extends ApplicationError {
  constructor() {
    super({
      code: HttpStatus.CONFLICT,
      message: 'User already exists',
    });
  }
}