import { HttpStatus } from '@nestjs/common';
import { ApplicationError } from '@shared/application.error';

export class UserNotFoundError extends ApplicationError {
  constructor() {
    super({
      code: HttpStatus.NOT_FOUND,
      message: 'User not found',
    });
  }
}